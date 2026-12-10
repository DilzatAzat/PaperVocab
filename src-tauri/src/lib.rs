use chrono::{SecondsFormat, Utc};
use keyring::Entry;
use popup::{CaptureEvent, PopupState};
use reqwest::blocking::Client;
use rusqlite::{params, Connection};
use serde::Serialize;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Mutex,
};
use std::thread;
use tauri::{Manager, State};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
mod autostart;
mod backup;
mod capture;
mod exports;
mod fsrs;
mod lexicon;
mod platform;
mod popup;
mod sources;
mod translation;
mod updater;

use platform::DEFAULT_SHORTCUT;
use translation::ApiProtocol;
const DEFAULT_TARGET_LANGUAGE: &str = "中文";
const KEYRING_SERVICE: &str = "PaperVocab";
const KEYRING_USER: &str = "translation-api-key";

struct AppState {
    db: Mutex<Connection>,
    capture_busy: AtomicBool,
    popup: Mutex<PopupState>,
    client: Client,
    credentials: Box<dyn CredentialStore>,
    api_key_cache: Mutex<Option<Option<String>>>,
    settings_change: Mutex<()>,
}

#[derive(Debug, Serialize, Clone)]
struct Word {
    id: i64,
    original: String,
    normalized_key: String,
    part_of_speech: Option<String>,
    meaning_zh: Option<String>,
    explanation_zh: Option<String>,
    example_en: Option<String>,
    translation_language: String,
    translation_generation: i64,
    translation_status: String,
    first_seen_at: String,
    last_seen_at: String,
    encounter_count: i64,
    #[serde(skip_serializing_if = "Option::is_none")]
    translation_message: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    translation_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    dictionary_pos: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    dictionary_meaning: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    latest_source_app: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    latest_source_title: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    latest_sentence: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    distinct_sources: Option<i64>,
    latest_source_path: Option<String>,
    latest_source_page: Option<i64>,
    fsrs_stability: Option<f64>,
    fsrs_difficulty: Option<f64>,
    #[serde(skip)]
    fsrs_state: i64,
    fsrs_reps: i64,
    fsrs_lapses: i64,
    review_intervals: Option<fsrs::ReviewIntervals>,
}

#[derive(Clone, Debug, Serialize)]
struct Encounter {
    source_path: Option<String>,
    source_page: Option<i64>,
    id: i64,
    word_id: i64,
    original: String,
    seen_at: String,
    source_sentence: Option<String>,
    source_app: Option<String>,
    source_title: Option<String>,
    context_meaning: Option<String>,
    capture_method: Option<String>,
}

#[derive(Debug, Serialize)]
struct Review {
    id: i64,
    word_id: i64,
    rating: String,
    reviewed_at: String,
    due_at: String,
}

#[derive(Debug, Serialize)]
struct Settings {
    obsidian_vault_dir: Option<String>,
    api_protocol: String,
    api_base_url: String,
    model: String,
    target_language: String,
    shortcut: String,
    has_api_key: bool,
    shortcut_error: Option<String>,
}

fn now() -> String {
    Utc::now().to_rfc3339_opts(SecondsFormat::Secs, true)
}

fn normalize(value: &str) -> (String, String) {
    let original = value.split_whitespace().collect::<Vec<_>>().join(" ");
    let key = if original.chars().count() >= 2
        && original.chars().count() <= 16
        && original
            .chars()
            .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || matches!(c, '.' | '_' | '-'))
    {
        original.clone()
    } else {
        original.to_lowercase()
    };
    (original, key)
}

fn init_schema(connection: &Connection) -> Result<(), String> {
    connection
        .execute_batch(
            r#"
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS words (
        id INTEGER PRIMARY KEY,
        original TEXT NOT NULL,
        normalized_key TEXT NOT NULL UNIQUE,
        part_of_speech TEXT,
        meaning_zh TEXT,
        explanation_zh TEXT,
        example_en TEXT,
        translation_status TEXT NOT NULL DEFAULT 'pending',
        translation_language TEXT NOT NULL DEFAULT '中文',
        translation_generation INTEGER NOT NULL DEFAULT 0,
        translation_message TEXT,
        first_seen_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        encounter_count INTEGER NOT NULL DEFAULT 0,
        deleted_at TEXT
      );
      CREATE TABLE IF NOT EXISTS encounters (
        id INTEGER PRIMARY KEY,
        word_id INTEGER NOT NULL REFERENCES words(id),
        original TEXT NOT NULL,
        seen_at TEXT NOT NULL,
        source_sentence TEXT
      );
      CREATE TABLE IF NOT EXISTS reviews (
        id INTEGER PRIMARY KEY,
        word_id INTEGER NOT NULL REFERENCES words(id),
        rating TEXT NOT NULL,
        reviewed_at TEXT NOT NULL,
        due_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS reviews_latest ON reviews(word_id,reviewed_at DESC,id DESC);
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    "#,
        )
        .map_err(|e| e.to_string())?;
    let tx = connection
        .unchecked_transaction()
        .map_err(|e| e.to_string())?;
    for (table, fields) in [
        (
            "words",
            &[
                ("translation_language", "TEXT NOT NULL DEFAULT '中文'"),
                ("translation_generation", "INTEGER NOT NULL DEFAULT 0"),
                ("translation_message", "TEXT"),
                ("translation_source", "TEXT"),
                ("fsrs_stability", "REAL"),
                ("fsrs_difficulty", "REAL"),
                ("fsrs_state", "INTEGER NOT NULL DEFAULT 0"),
                ("fsrs_reps", "INTEGER NOT NULL DEFAULT 0"),
                ("fsrs_lapses", "INTEGER NOT NULL DEFAULT 0"),
                ("dictionary_pos", "TEXT"),
                ("dictionary_meaning", "TEXT"),
            ][..],
        ),
        (
            "encounters",
            &[
                ("source_path", "TEXT"),
                ("source_page", "INTEGER"),
                ("source_app", "TEXT"),
                ("source_title", "TEXT"),
                ("context_meaning", "TEXT"),
                ("capture_method", "TEXT"),
                ("context_generation", "INTEGER NOT NULL DEFAULT 0"),
            ][..],
        ),
    ] {
        let columns = tx
            .prepare(&format!("PRAGMA table_info({table})"))
            .and_then(|mut q| {
                q.query_map([], |r| r.get::<_, String>(1))?
                    .collect::<rusqlite::Result<Vec<_>>>()
            })
            .map_err(|e| e.to_string())?;
        for &(column, definition) in fields {
            if !columns.iter().any(|c| c == column) {
                tx.execute(
                    &format!("ALTER TABLE {table} ADD COLUMN {column} {definition}"),
                    [],
                )
                .map_err(|e| e.to_string())?;
            }
        }
    }
    tx.execute_batch("CREATE INDEX IF NOT EXISTS encounters_latest ON encounters(word_id,seen_at DESC,id DESC);
                      CREATE INDEX IF NOT EXISTS encounters_sources ON encounters(word_id,source_title);").map_err(|e|e.to_string())?;
    let legacy_ids = tx.prepare("SELECT w.id FROM words w WHERE fsrs_reps=0 AND EXISTS (SELECT 1 FROM reviews WHERE word_id=w.id)").and_then(|mut q| q.query_map([], |r|r.get(0))?.collect::<rusqlite::Result<Vec<i64>>>()).map_err(|e|e.to_string())?;
    for id in legacy_ids {
        fsrs::replay(&tx, id)?;
    }
    migrate_settings(&tx)?;
    tx.commit().map_err(|e| e.to_string())
}

fn row_to_word(row: &rusqlite::Row<'_>) -> rusqlite::Result<Word> {
    Ok(Word {
        id: row.get(0)?,
        original: row.get(1)?,
        normalized_key: row.get(2)?,
        part_of_speech: row.get(3)?,
        meaning_zh: row.get(4)?,
        explanation_zh: row.get(5)?,
        example_en: row.get(6)?,
        translation_language: row.get(7)?,
        translation_generation: row.get(8)?,
        translation_status: row.get(9)?,
        first_seen_at: row.get(10)?,
        last_seen_at: row.get(11)?,
        encounter_count: row.get(12)?,
        translation_message: row.get(13)?,
        translation_source: row.get(14)?,
        dictionary_pos: row.get(15)?,
        dictionary_meaning: row.get(16)?,
        latest_source_app: row.get(17)?,
        latest_source_title: row.get(18)?,
        latest_sentence: row.get(19)?,
        distinct_sources: row.get(20)?,
        latest_source_path: row.get(21)?,
        latest_source_page: row.get(22)?,
        fsrs_stability: row.get(23)?,
        fsrs_difficulty: row.get(24)?,
        fsrs_state: row.get(25)?,
        fsrs_reps: row.get(26)?,
        fsrs_lapses: row.get(27)?,
        review_intervals: None,
    })
}

const WORD_COLUMNS: &str =
    "w.id,w.original,w.normalized_key,w.part_of_speech,w.meaning_zh,w.explanation_zh,
    w.example_en,w.translation_language,w.translation_generation,w.translation_status,
    w.first_seen_at,w.last_seen_at,w.encounter_count,w.translation_message,w.translation_source,w.dictionary_pos,w.dictionary_meaning,
    (SELECT source_app FROM encounters WHERE word_id=w.id ORDER BY seen_at DESC,id DESC LIMIT 1),
    (SELECT source_title FROM encounters WHERE word_id=w.id ORDER BY seen_at DESC,id DESC LIMIT 1),
    (SELECT source_sentence FROM encounters WHERE word_id=w.id ORDER BY seen_at DESC,id DESC LIMIT 1),
    (SELECT COUNT(DISTINCT source_title) FROM encounters WHERE word_id=w.id AND trim(source_title)<>''),
    (SELECT source_path FROM encounters WHERE word_id=w.id ORDER BY seen_at DESC,id DESC LIMIT 1),
    (SELECT source_page FROM encounters WHERE word_id=w.id ORDER BY seen_at DESC,id DESC LIMIT 1),
    w.fsrs_stability,w.fsrs_difficulty,w.fsrs_state,w.fsrs_reps,w.fsrs_lapses";

fn find_word(connection: &Connection, id: i64) -> Result<Word, String> {
    connection
        .query_row(
            &format!("SELECT {WORD_COLUMNS} FROM words w WHERE w.id=?1"),
            [id],
            row_to_word,
        )
        .map_err(|e| e.to_string())
}

fn get_setting(connection: &Connection, key: &str, fallback: &str) -> String {
    connection
        .query_row("SELECT value FROM settings WHERE key=?1", [key], |row| {
            row.get(0)
        })
        .unwrap_or_else(|_| fallback.to_string())
}

fn normalize_target_language(value: &str) -> &'static str {
    match value.trim() {
        "中文" | "Chinese" => "中文",
        "English" | "英语" => "English",
        "Deutsch" | "German" | "德语" => "Deutsch",
        "Français" | "French" | "法语" => "Français",
        "日本語" | "Japanese" | "日语" => "日本語",
        _ => DEFAULT_TARGET_LANGUAGE,
    }
}

fn get_target_language(connection: &Connection) -> String {
    normalize_target_language(&get_setting(
        connection,
        "target_language",
        &get_setting(connection, "domain", DEFAULT_TARGET_LANGUAGE),
    ))
    .to_string()
}

fn migrate_settings(connection: &Connection) -> Result<(), String> {
    let legacy = get_setting(connection, "domain", DEFAULT_TARGET_LANGUAGE);
    connection
        .execute(
            "INSERT OR IGNORE INTO settings(key,value) VALUES ('target_language',?1)",
            [normalize_target_language(&legacy)],
        )
        .map(|_| ())
        .map_err(|e| e.to_string())
}

fn mark_stale_for_language(connection: &Connection, target_language: &str) -> Result<(), String> {
    connection
        .execute(
            "UPDATE words SET translation_status='stale' WHERE translation_status='translated' AND translation_language<>?1",
            [normalize_target_language(target_language)],
        )
        .map(|_| ())
        .map_err(|e| e.to_string())
}

fn set_shortcut_error(connection: &Connection, error: Option<&str>) -> Result<(), String> {
    match error {
        Some(value) => connection
            .execute(
                "INSERT INTO settings(key,value) VALUES ('shortcut_error',?1) ON CONFLICT(key) DO UPDATE SET value=?1",
                [value],
            )
            .map(|_| ())
            .map_err(|e| e.to_string()),
        None => connection
            .execute("DELETE FROM settings WHERE key='shortcut_error'", [])
            .map(|_| ())
            .map_err(|e| e.to_string()),
    }
}

fn credential_entry() -> Result<Entry, String> {
    Entry::new(KEYRING_SERVICE, KEYRING_USER).map_err(|e| format!("无法打开系统凭据库：{e}"))
}

trait CredentialStore: Send + Sync {
    fn read(&self) -> Result<Option<String>, String>;
    fn write(&self, value: &str) -> Result<(), String>;
}

struct SystemCredentials;

impl CredentialStore for SystemCredentials {
    fn read(&self) -> Result<Option<String>, String> {
        match credential_entry()?.get_password() {
            Ok(value) => Ok(Some(value)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(error) => Err(format!("系统凭据库读取失败，请解锁或授权后重试：{error}")),
        }
    }

    fn write(&self, value: &str) -> Result<(), String> {
        // keyring's macOS setter fetches the old password before updating.
        // SecItemAdd / SecItemUpdate replaces it without requesting its contents.
        #[cfg(target_os = "macos")]
        let result = security_framework::passwords::set_generic_password(
            KEYRING_SERVICE,
            KEYRING_USER,
            value.as_bytes(),
        );
        #[cfg(target_os = "windows")]
        let result = credential_entry()?.set_password(value);
        result.map_err(|e| format!("系统凭据库写入失败：{e}"))
    }
}

fn stored_key_presence(db: &Connection) -> Option<bool> {
    match get_setting(db, "has_api_key", "").as_str() {
        "1" => Some(true),
        "0" => Some(false),
        _ => None,
    }
}

fn store_key_presence(db: &Connection, present: bool) -> Result<(), String> {
    db.execute(
        "INSERT INTO settings(key,value) VALUES ('has_api_key',?1) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        [if present { "1" } else { "0" }],
    ).map(|_| ()).map_err(|e| e.to_string())
}

impl AppState {
    fn api_key(&self) -> Result<Option<String>, String> {
        let mut cache = self.api_key_cache.lock().map_err(|_| "凭据缓存不可用")?;
        if let Some(value) = cache.as_ref() {
            return Ok(value.clone());
        }
        let value = self.credentials.read()?;
        let db = self.db.lock().map_err(|_| "数据库锁定失败")?;
        store_key_presence(&db, value.is_some())?;
        *cache = Some(value.clone());
        Ok(value)
    }
}

fn recover_pending(db: &Connection) -> Result<usize, String> {
    // A crash during the cloud upgrade must not hide an already saved offline definition.
    db.execute("UPDATE words SET
        translation_status=CASE WHEN dictionary_meaning IS NULL THEN 'failed' ELSE 'translated' END,
        translation_source=CASE WHEN dictionary_meaning IS NULL THEN translation_source ELSE 'dictionary' END,
        meaning_zh=COALESCE(dictionary_meaning,meaning_zh),part_of_speech=COALESCE(dictionary_pos,part_of_speech),
        translation_message=CASE WHEN dictionary_meaning IS NULL THEN '上次翻译未完成，可点击重试' ELSE '上次云端翻译未完成，当前显示离线词典释义' END
        WHERE translation_status='pending'",[]).map_err(|e|e.to_string())
}

#[cfg(test)]
fn upsert_word(
    db: &Connection,
    original: &str,
    sentence: Option<&str>,
    language: &str,
) -> Result<Word, String> {
    save_encounter(
        db,
        &capture::Selection::manual(original.to_owned(), sentence.map(str::to_owned), None),
        language,
    )
    .map(|job| job.word)
}

struct TranslationJob {
    word: Word,
    encounter_id: Option<i64>,
    sentence: Option<String>,
}

fn save_encounter(
    connection: &Connection,
    selection: &capture::Selection,
    target_language: &str,
) -> Result<TranslationJob, String> {
    let original = &selection.text;
    let sentence = selection
        .source_sentence
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());
    if original.len() > 4096 || original.contains('\0') {
        return Err("选词上限为 4096 字节，且不能包含空字符".into());
    }
    if sentence.is_some_and(|s| s.len() > 16384 || s.contains('\0')) {
        return Err("原句过长或含无效字符".into());
    }
    let (original, key) = normalize(original);
    if original.is_empty() {
        return Err("单词不能为空".into());
    }
    if key.len() > 4096 {
        return Err("规范化后的词条超过 4096 字节".into());
    }
    let tx = connection
        .unchecked_transaction()
        .map_err(|e| e.to_string())?;
    let timestamp = now();
    let target = normalize_target_language(target_language);
    let (pos, meaning) = lexicon::lookup(&original, target).unzip();
    tx.execute(
        "INSERT INTO words (original,normalized_key,first_seen_at,last_seen_at,encounter_count,translation_language,dictionary_pos,dictionary_meaning,translation_generation)
         VALUES (?1,?2,?3,?3,1,?4,?5,?6,1) ON CONFLICT(normalized_key) DO UPDATE SET
         last_seen_at=?3, encounter_count=encounter_count+1, deleted_at=NULL, translation_status='pending',
         translation_language=?4,dictionary_pos=?5,dictionary_meaning=?6,translation_generation=translation_generation+1,translation_message=NULL,
         translation_source=NULL,part_of_speech=NULL,meaning_zh=NULL,explanation_zh=NULL,example_en=NULL",
        params![original,key,timestamp,target,pos,meaning]).map_err(|e|e.to_string())?;
    let (word_id, generation): (i64, i64) = tx
        .query_row(
            "SELECT id,translation_generation FROM words WHERE normalized_key=?1",
            [&key],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .map_err(|e| e.to_string())?;
    tx.execute(
        "INSERT INTO encounters (word_id,original,seen_at,source_sentence,source_app,source_title,capture_method,context_generation,source_path,source_page)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)",params![word_id,original,timestamp,sentence,selection.source_app,selection.source_title,selection.capture_method,generation,selection.source_path,selection.source_page]
    ).map_err(|e|e.to_string())?;
    let encounter_id = tx.last_insert_rowid();
    let word = find_word(&tx, word_id)?;
    tx.commit().map_err(|e| e.to_string())?;
    Ok(TranslationJob {
        word,
        encounter_id: Some(encounter_id),
        sentence: sentence.map(str::to_owned),
    })
}

struct CloudSettings {
    protocol: ApiProtocol,
    base: String,
    model: String,
    key: String,
}

fn cloud_settings(state: &AppState) -> Result<Option<CloudSettings>, String> {
    let _change = state.settings_change.lock().map_err(|_| "设置状态不可用")?;
    if state
        .api_key_cache
        .lock()
        .map_err(|_| "凭据缓存不可用")?
        .is_none()
    {
        let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
        if stored_key_presence(&db) == Some(false) {
            return Ok(None);
        }
    }
    let Some(key) = state.api_key()?.filter(|k| !k.trim().is_empty()) else {
        return Ok(None);
    };
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    Ok(Some(CloudSettings {
        protocol: ApiProtocol::parse(&get_setting(&db, "api_protocol", "openai"))?,
        base: get_setting(&db, "api_base_url", "https://api.openai.com/v1"),
        model: get_setting(&db, "model", "gpt-4o-mini"),
        key,
    }))
}

fn translate_job(
    state: &AppState,
    job: &TranslationJob,
    cloud: Result<Option<CloudSettings>, String>,
) -> Result<Option<Word>, String> {
    let word = &job.word;
    let response = cloud.and_then(|settings| {
        settings
            .map(|c| {
                translation::request(
                    &state.client,
                    &c,
                    &word.translation_language,
                    &word.original,
                    job.sentence.as_deref(),
                )
            })
            .transpose()
    });
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    let tx = db.unchecked_transaction().map_err(|e| e.to_string())?;
    if get_target_language(&tx) != word.translation_language {
        tx.execute(
            "UPDATE words SET translation_status='stale' WHERE id=?1 AND translation_generation=?2",
            params![word.id, word.translation_generation],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        return Ok(None);
    }
    let (source, pos, meaning, explanation, example, message) = match response {
        Ok(Some(parsed)) => {
            tx.execute("UPDATE encounters SET context_meaning=?1 WHERE id=?2 AND word_id=?3 AND context_generation=?4",params![parsed.meaning,job.encounter_id,word.id,word.translation_generation]).map_err(|e|e.to_string())?;
            (
                Some("llm"),
                Some(parsed.part_of_speech),
                Some(parsed.meaning),
                parsed.explanation,
                parsed.example,
                None,
            )
        }
        result => {
            let hit = word.dictionary_meaning.is_some();
            let message = match (hit, result.err()) {
                (true, Some(_)) => Some("云端语境释义暂时失败，当前显示离线词典释义".into()),
                (true, None) => None,
                (false, Some(err)) => Some(err),
                (false, None) => Some("离线词库未收录；配置 API 密钥后可获取论文语境释义".into()),
            };
            (
                hit.then_some("dictionary"),
                word.dictionary_pos.clone(),
                word.dictionary_meaning.clone(),
                None,
                None,
                message,
            )
        }
    };
    let status = if meaning.is_some() {
        "translated"
    } else {
        "failed"
    };
    let changed=tx.execute("UPDATE words SET part_of_speech=?1,meaning_zh=?2,explanation_zh=?3,example_en=?4,translation_source=?5,translation_status=?6,translation_message=?7 WHERE id=?8 AND translation_generation=?9 AND deleted_at IS NULL",params![pos,meaning,explanation,example,source,status,message,word.id,word.translation_generation]).map_err(|e|e.to_string())?;
    let updated = (changed > 0).then(|| find_word(&tx, word.id)).transpose()?;
    tx.commit().map_err(|e| e.to_string())?;
    Ok(updated)
}

fn finish_translation(
    app: &tauri::AppHandle,
    job: TranslationJob,
    event: CaptureEvent,
    cloud: Result<Option<CloudSettings>, String>,
) -> Result<Word, String> {
    let state = app.state::<AppState>();
    let Some(updated) = translate_job(&state, &job, cloud)? else {
        return Err("该翻译已被更新的请求取代".into());
    };
    let status = if updated.translation_status == "translated" {
        "translated"
    } else {
        "failed"
    };
    popup::publish(
        app,
        event.update(status, Some(&updated), updated.translation_message.clone()),
    );
    Ok(updated)
}

fn process_capture(app: tauri::AppHandle) {
    let state = app.state::<AppState>();
    if state.capture_busy.swap(true, Ordering::SeqCst) {
        return;
    }
    let mut event = state.popup.lock().expect("popup state").begin(true);
    // Bind the source before scheduling any native presentation.
    let source = capture::foreground();
    popup::publish(&app, event.clone());
    let result = source.and_then(capture::selection).and_then(|selection| {
        event.source_app.clone_from(&selection.source_app);
        event.source_title.clone_from(&selection.source_title);
        event.source_path.clone_from(&selection.source_path);
        event.source_page = selection.source_page;
        event.source_sentence.clone_from(&selection.source_sentence);
        let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
        save_encounter(&db, &selection, &get_target_language(&db))
    });
    match result {
        Ok(job) => {
            event = event.update("saved", Some(&job.word), None);
            popup::publish(&app, event.clone());
            state.capture_busy.store(false, Ordering::SeqCst);
            let cloud = cloud_settings(&state);
            if matches!(cloud, Ok(Some(_))) {
                popup::publish(&app, event.update("loading", Some(&job.word), None));
            }
            let _ = finish_translation(&app, job, event, cloud);
            return;
        }
        Err(message) => popup::publish(&app, event.update("failed", None, Some(message))),
    }
    state.capture_busy.store(false, Ordering::SeqCst);
}

#[tauri::command]
fn list_words(
    state: State<'_, AppState>,
    search: Option<String>,
    date: Option<String>,
) -> Result<Vec<Word>, String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    let mut statement = db.prepare(&format!("SELECT {WORD_COLUMNS} FROM words w
        WHERE w.deleted_at IS NULL AND (?1 IS NULL OR w.original LIKE '%' || ?1 || '%' OR w.meaning_zh LIKE '%' || ?1 || '%')
        AND (?2 IS NULL OR date(w.first_seen_at,'localtime')=?2) ORDER BY w.last_seen_at DESC")).map_err(|e| e.to_string())?;
    let rows = statement
        .query_map(
            params![
                search.filter(|s| !s.is_empty()),
                date.filter(|s| !s.is_empty())
            ],
            row_to_word,
        )
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn list_encounters(
    state: State<'_, AppState>,
    date: Option<String>,
) -> Result<Vec<Encounter>, String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    encounter_rows(&db, None, date.as_deref().filter(|d| !d.is_empty()), -1)
}

fn encounter_rows(
    db: &Connection,
    word_id: Option<i64>,
    date: Option<&str>,
    limit: i64,
) -> Result<Vec<Encounter>, String> {
    let filter = if word_id.is_some() {
        "e.word_id=?1"
    } else {
        "?1 IS NULL"
    };
    let mut q=db.prepare(&format!("SELECT e.id,e.word_id,e.original,e.seen_at,e.source_sentence,e.source_app,e.source_title,e.context_meaning,e.capture_method,e.source_path,e.source_page FROM encounters e
        WHERE {filter} AND (?2 IS NULL OR date(e.seen_at,'localtime')=?2) ORDER BY e.seen_at DESC,e.id DESC LIMIT ?3")).map_err(|e|e.to_string())?;
    let rows = q
        .query_map(params![word_id, date, limit], |r| {
            Ok(Encounter {
                id: r.get(0)?,
                word_id: r.get(1)?,
                original: r.get(2)?,
                seen_at: r.get(3)?,
                source_sentence: r.get(4)?,
                source_app: r.get(5)?,
                source_title: r.get(6)?,
                context_meaning: r.get(7)?,
                capture_method: r.get(8)?,
                source_path: r.get(9)?,
                source_page: r.get(10)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<_>>()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn list_word_encounters(
    state: State<'_, AppState>,
    word_id: i64,
) -> Result<Vec<Encounter>, String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    encounter_rows(&db, Some(word_id), None, -1)
}

#[tauri::command]
fn list_due_reviews(
    state: State<'_, AppState>,
    _date: Option<String>,
) -> Result<Vec<Word>, String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    due_words(&db)
}

const DUE_FROM: &str = "FROM words w LEFT JOIN reviews r ON r.id=(SELECT id FROM reviews WHERE word_id=w.id ORDER BY reviewed_at DESC,id DESC LIMIT 1) WHERE w.deleted_at IS NULL AND (r.id IS NULL OR datetime(r.due_at)<=datetime('now'))";
fn due_words(db: &Connection) -> Result<Vec<Word>, String> {
    let mut statement = db
        .prepare(&format!(
            "SELECT {WORD_COLUMNS},unixepoch(r.reviewed_at) {DUE_FROM} ORDER BY w.last_seen_at DESC"
        ))
        .map_err(|e| e.to_string())?;
    let time = Utc::now().timestamp();
    let rows = statement
        .query_map([], |r| {
            let mut word = row_to_word(r)?;
            let last = r.get::<_, Option<i64>>(28)?.unwrap_or(time);
            word.review_intervals = Some(word.memory().intervals((time - last) / 86400));
            Ok(word)
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())
}

#[derive(Serialize)]
struct LibraryStats {
    total_words: i64,
    due_reviews: i64,
}

#[tauri::command]
fn get_library_stats(state: State<'_, AppState>) -> Result<LibraryStats, String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    db.query_row(&format!("SELECT (SELECT count(*) FROM words WHERE deleted_at IS NULL), (SELECT count(*) {DUE_FROM})"),[],|r|Ok(LibraryStats{total_words:r.get(0)?,due_reviews:r.get(1)?})).map_err(|e|e.to_string())
}

#[tauri::command]
async fn add_manual_word(
    app: tauri::AppHandle,
    original: String,
    sentence: Option<String>,
    source_title: Option<String>,
) -> Result<Word, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let job = {
            let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
            save_encounter(
                &db,
                &capture::Selection::manual(original, sentence, source_title),
                &get_target_language(&db),
            )?
        };
        let event = state
            .popup
            .lock()
            .map_err(|_| "浮窗状态不可用")?
            .begin(false)
            .update("saved", Some(&job.word), None);
        popup::publish(&app, event.clone());
        let cloud = cloud_settings(&state);
        if matches!(cloud, Ok(Some(_))) {
            let pending = job.word.clone();
            thread::spawn(move || {
                let _ = finish_translation(&app, job, event, cloud);
            });
            Ok(pending)
        } else {
            finish_translation(&app, job, event, cloud)
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
fn delete_word(state: State<'_, AppState>, id: i64) -> Result<(), String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    db.execute(
        "UPDATE words SET deleted_at=?1 WHERE id=?2",
        params![now(), id],
    )
    .map(|_| ())
    .map_err(|e| e.to_string())
}

#[tauri::command]
fn undo_delete(state: State<'_, AppState>, id: i64) -> Result<(), String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    db.execute("UPDATE words SET deleted_at=NULL WHERE id=?1", [id])
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn save_review(state: State<'_, AppState>, word_id: i64, rating: String) -> Result<Review, String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    record_review(&db, word_id, rating, Utc::now())
}

impl Word {
    fn memory(&self) -> fsrs::Memory {
        fsrs::Memory {
            stability: self.fsrs_stability,
            difficulty: self.fsrs_difficulty,
            state: self.fsrs_state,
            reps: self.fsrs_reps,
            lapses: self.fsrs_lapses,
        }
    }
}

fn record_review(
    db: &Connection,
    word_id: i64,
    rating: String,
    time: chrono::DateTime<Utc>,
) -> Result<Review, String> {
    let grade = fsrs::Rating::parse(&rating)?;
    let tx = db.unchecked_transaction().map_err(|e| e.to_string())?;
    let word = find_word(&tx, word_id)?;
    let last: Option<i64> = tx
        .query_row(
            "SELECT unixepoch(max(reviewed_at)) FROM reviews WHERE word_id=?1",
            [word_id],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    let (next, minutes) = word.memory().advance(
        grade,
        (time.timestamp() - last.unwrap_or(time.timestamp())) / 86400,
    );
    let reviewed_at = time.to_rfc3339_opts(SecondsFormat::Secs, true);
    let due_at =
        (time + chrono::Duration::minutes(minutes)).to_rfc3339_opts(SecondsFormat::Secs, true);
    tx.execute(
        "INSERT INTO reviews(word_id,rating,reviewed_at,due_at) VALUES(?1,?2,?3,?4)",
        params![word_id, rating, reviewed_at, due_at],
    )
    .map_err(|e| e.to_string())?;
    let id = tx.last_insert_rowid();
    next.store(&tx, word_id).map_err(|e| e.to_string())?;
    tx.commit().map_err(|e| e.to_string())?;
    Ok(Review {
        id,
        word_id,
        rating,
        reviewed_at,
        due_at,
    })
}

fn settings_snapshot(state: &AppState) -> Result<Settings, String> {
    let cache = state.api_key_cache.lock().map_err(|_| "凭据缓存不可用")?;
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    Ok(Settings {
        obsidian_vault_dir: Some(get_setting(&db, "obsidian_vault_dir", ""))
            .filter(|s| !s.is_empty()),
        api_protocol: get_setting(&db, "api_protocol", "openai"),
        api_base_url: get_setting(&db, "api_base_url", "https://api.openai.com/v1"),
        model: get_setting(&db, "model", "gpt-4o-mini"),
        target_language: get_target_language(&db),
        shortcut: get_setting(&db, "shortcut", DEFAULT_SHORTCUT),
        has_api_key: cache
            .as_ref()
            .map(Option::is_some)
            .unwrap_or_else(|| get_setting(&db, "has_api_key", "0") == "1"),
        shortcut_error: Some(get_setting(&db, "shortcut_error", "")).filter(|s| !s.is_empty()),
    })
}

#[tauri::command]
async fn get_settings(app: tauri::AppHandle) -> Result<Settings, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let _change = state.settings_change.lock().map_err(|_| "设置状态不可用")?;
        settings_snapshot(&state)
    })
    .await
    .map_err(|e| e.to_string())?
}

fn store_settings(tx: &rusqlite::Transaction<'_>, settings: &Settings) -> Result<(), String> {
    for (key, value) in [
        ("api_protocol", &settings.api_protocol),
        ("api_base_url", &settings.api_base_url),
        ("model", &settings.model),
        ("target_language", &settings.target_language),
        ("shortcut", &settings.shortcut),
    ] {
        tx.execute("INSERT INTO settings(key,value) VALUES (?1,?2) ON CONFLICT(key) DO UPDATE SET value=?2",params![key,value]).map_err(|e|e.to_string())?;
    }
    set_shortcut_error(tx, settings.shortcut_error.as_deref())
}

impl AppState {
    fn persist_settings(
        &self,
        old: &Settings,
        next: &mut Settings,
        key: Option<&str>,
    ) -> Result<(), String> {
        if key.is_none() {
            let needs_confirmation = {
                let db = self.db.lock().map_err(|_| "数据库锁定失败")?;
                get_setting(&db, "has_api_key", "").is_empty()
            };
            let switched = !translation::same_provider(old, &next.api_base_url, &next.api_protocol);
            let has_key = if old.has_api_key {
                true
            } else if needs_confirmation || switched {
                // A legacy or stale marker must not rebind an existing credential.
                self.api_key()?.is_some()
            } else {
                false
            };
            if switched && has_key {
                return Err("切换服务商或协议时请重新填写对应的 API 密钥".into());
            }
        }
        let mut cache = self.api_key_cache.lock().map_err(|_| "凭据缓存不可用")?;
        let db = self.db.lock().map_err(|_| "数据库锁定失败")?;
        let tx = db.unchecked_transaction().map_err(|e| e.to_string())?;
        store_settings(&tx, next)?;
        if old.target_language != next.target_language {
            mark_stale_for_language(&tx, &next.target_language)?;
        }

        if let Some(value) = key {
            // Finish all other fallible edits before replacing the credential.
            store_key_presence(&tx, true)?;
            self.credentials.write(value)?;
            *cache = Some(Some(value.to_owned()));
            next.has_api_key = true;
        } else if let Some(value) = cache.as_ref() {
            next.has_api_key = value.is_some();
        }
        if let Err(error) = tx.commit() {
            // A credential write may already have succeeded. Reconcile on next use.
            *cache = None;
            return Err(error.to_string());
        }
        Ok(())
    }
}

#[tauri::command]
async fn save_settings(
    app: tauri::AppHandle,
    base_url: String,
    model: String,
    target_language: String,
    api_key_value: Option<String>,
    api_protocol: Option<String>,
    shortcut: String,
) -> Result<Settings, String> {
    let api_protocol = api_protocol.unwrap_or_else(|| "openai".into());
    translation::endpoint(ApiProtocol::parse(&api_protocol)?, &base_url, &model)?;
    let shortcut = shortcut.trim().to_uppercase();
    shortcut
        .parse::<tauri_plugin_global_shortcut::Shortcut>()
        .map_err(|e| format!("无效快捷键：{e}"))?;
    let language = normalize_target_language(&target_language).to_string();
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let _change = state.settings_change.lock().map_err(|_| "设置状态不可用")?;
        let old = settings_snapshot(&state)?;
        let key = api_key_value
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty());
        let mut next = Settings {
            obsidian_vault_dir: old.obsidian_vault_dir.clone(),
            api_protocol,
            api_base_url: base_url.trim().into(),
            model: model.trim().into(),
            target_language: language,
            shortcut,
            has_api_key: old.has_api_key,
            shortcut_error: None,
        };
        let manager = app.global_shortcut();
        let mut registered = false;
        let mut unregistered = false;
        let result = (|| -> Result<(), String> {
            if old.shortcut != next.shortcut || old.shortcut_error.is_some() {
                manager
                    .register(next.shortcut.as_str())
                    .map_err(|e| format!("快捷键注册失败：{e}"))?;
                registered = true;
            }
            if old.shortcut != next.shortcut && old.shortcut_error.is_none() {
                manager
                    .unregister(old.shortcut.as_str())
                    .map_err(|e| format!("旧快捷键注销失败：{e}"))?;
                unregistered = true;
            }
            state.persist_settings(&old, &mut next, key)
        })();
        if let Err(error) = result {
            let mut failures = vec![error];
            if registered {
                if let Err(e) = manager.unregister(next.shortcut.as_str()) {
                    failures.push(format!("撤销新快捷键失败：{e}"));
                }
            }
            if unregistered {
                if let Err(e) = manager.register(old.shortcut.as_str()) {
                    failures.push(format!("恢复旧快捷键失败：{e}"));
                }
            }
            return Err(failures.join("；"));
        }
        Ok(next)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn retry_translation(app: tauri::AppHandle, word_id: i64) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || retry_word(&app, word_id))
        .await
        .map_err(|e| e.to_string())?
}

fn retry_word(app: &tauri::AppHandle, word_id: i64) -> Result<(), String> {
    let state = app.state::<AppState>();
    let job = {
        let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
        let tx = db.unchecked_transaction().map_err(|e| e.to_string())?;
        let language = get_target_language(&tx);
        let original = find_word(&tx, word_id)?.original;
        let (pos, meaning) = lexicon::lookup(&original, &language).unzip();
        if tx.execute("UPDATE words SET translation_language=?1,dictionary_pos=?2,dictionary_meaning=?3,translation_status='pending',translation_generation=translation_generation+1,translation_message=NULL WHERE id=?4 AND deleted_at IS NULL",params![language,pos,meaning,word_id]).map_err(|e|e.to_string())?==0{return Err("该单词已删除".into())}
        let word = find_word(&tx, word_id)?;
        let last = encounter_rows(&tx, Some(word_id), None, 1)?.pop();
        let encounter_id = last.as_ref().map(|e| e.id);
        tx.execute(
            "UPDATE encounters SET context_generation=?1 WHERE id=?2",
            params![word.translation_generation, encounter_id],
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
        TranslationJob {
            word,
            encounter_id,
            sentence: last.and_then(|e| e.source_sentence),
        }
    };
    let mut event = state
        .popup
        .lock()
        .map_err(|_| "浮窗状态不可用")?
        .for_retry(word_id);
    event.source_path.clone_from(&job.word.latest_source_path);
    event.source_page = job.word.latest_source_page;
    event.source_sentence.clone_from(&job.sentence);
    event.source_title.clone_from(&job.word.latest_source_title);
    event.source_app.clone_from(&job.word.latest_source_app);
    popup::publish(app, event.update("loading", Some(&job.word), None));
    let updated = finish_translation(app, job, event, cloud_settings(&state))?;
    if updated.translation_status == "failed" {
        return Err(updated.translation_message.unwrap_or_default());
    }
    Ok(())
}

#[tauri::command]
fn export_json(state: State<'_, AppState>) -> Result<String, String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    backup::export(&db)
}

#[tauri::command]
fn import_json(state: State<'_, AppState>, data: String) -> Result<(), String> {
    let mut db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    backup::import(&mut db, &data)
}

#[tauri::command]
fn get_platform_info() -> platform::PlatformInfo {
    #[cfg(target_os = "macos")]
    let granted = capture::accessibility_granted();
    #[cfg(not(target_os = "macos"))]
    let granted = true;
    platform::PlatformInfo::for_os(std::env::consts::OS, granted)
}

#[tauri::command]
fn request_capture_permission(
    window: tauri::WebviewWindow,
) -> Result<platform::PlatformInfo, String> {
    platform::require_main_label(window.label())?;
    #[cfg(target_os = "macos")]
    {
        capture::request_accessibility();
        Ok(get_platform_info())
    }
    #[cfg(not(target_os = "macos"))]
    Err("当前系统无需辅助功能授权".into())
}

#[tauri::command]
fn open_capture_permission_settings(window: tauri::WebviewWindow) -> Result<(), String> {
    platform::require_main_label(window.label())?;
    #[cfg(target_os = "macos")]
    {
        // A fixed URL and executable: never accept a shell command or URL from IPC.
        let status = std::process::Command::new("/usr/bin/open")
            .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility")
            .status()
            .map_err(|_| "无法打开系统设置，请手动进入隐私与安全性 → 辅助功能")?;
        if status.success() {
            Ok(())
        } else {
            Err("无法打开系统设置，请手动进入隐私与安全性 → 辅助功能".into())
        }
    }
    #[cfg(not(target_os = "macos"))]
    Err("当前系统无需辅助功能授权".into())
}

fn show_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn register_shortcut(app: &tauri::AppHandle, shortcut: &str) -> Result<(), String> {
    app.global_shortcut()
        .register(shortcut)
        .map_err(|e| e.to_string())
}

#[cfg(target_os = "macos")]
fn tray_template(icon: &tauri::image::Image<'_>) -> tauri::image::Image<'static> {
    // Extract the light P from the opaque dark tile. AppKit tints only the alpha mask.
    let mut rgba = icon.rgba().to_vec();
    for pixel in rgba.as_chunks_mut::<4>().0 {
        let opacity = u16::from(pixel[0].min(pixel[1]).min(pixel[2]).saturating_sub(96));
        pixel[3] = (u16::from(pixel[3]) * opacity / 159) as u8;
        pixel[..3].fill(0);
    }
    tauri::image::Image::new_owned(rgba, icon.width(), icon.height())
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_main_window(app);
        }))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        let app = app.clone();
                        thread::spawn(move || process_capture(app));
                    }
                })
                .build(),
        )
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_menu(tauri::menu::Menu::default(app.handle())?)?;
            let path = app.path().app_data_dir().map_err(|e| e.to_string())?;
            std::fs::create_dir_all(&path).map_err(|e| e.to_string())?;
            let connection =
                Connection::open(path.join("papervocab.sqlite3")).map_err(|e| e.to_string())?;
            init_schema(&connection)?;
            recover_pending(&connection)?;
            app.manage(AppState {
                db: Mutex::new(connection),
                popup: Mutex::default(),
                client: translation::client_builder().build()?,
                credentials: Box::new(SystemCredentials),
                api_key_cache: Mutex::new(None),
                settings_change: Mutex::new(()),
                capture_busy: AtomicBool::new(false),
            });
            let configured_shortcut = {
                let state = app.state::<AppState>();
                let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
                get_setting(&db, "shortcut", DEFAULT_SHORTCUT)
            };
            let state = app.state::<AppState>();
            if let Err(error) = register_shortcut(app.handle(), configured_shortcut.as_str()) {
                let message = format!("快捷键注册失败：{}。请在设置中更换快捷键。", error);
                let db = state.db.lock().map_err(|e| e.to_string())?;
                set_shortcut_error(&db, Some(&message))?;
            } else {
                let db = state.db.lock().map_err(|e| e.to_string())?;
                set_shortcut_error(&db, None)?;
            }
            let menu = tauri::menu::MenuBuilder::new(app)
                .text("show", "打开 PaperVocab")
                .text("quit", "退出")
                .build()?;
            let icon = app.default_window_icon().ok_or("缺少应用图标")?;
            let tray = tauri::tray::TrayIconBuilder::new();
            #[cfg(target_os = "macos")]
            let tray = tray.icon(tray_template(icon)).icon_as_template(true);
            #[cfg(target_os = "windows")]
            let tray = tray.icon(icon.clone());
            let _tray = tray
                .menu(&menu)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "show" => show_main_window(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .build(app)?;
            if autostart::launched_in_background() {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.hide();
                }
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            list_words,
            list_encounters,
            list_word_encounters,
            exports::export_markdown,
            sources::open_encounter_source,
            sources::pick_directory,
            sources::open_external_url,
            autostart::get_autostart,
            autostart::set_autostart,
            updater::check_for_updates,
            exports::sync_obsidian_vault,
            exports::export_anki_apkg,
            list_due_reviews,
            add_manual_word,
            delete_word,
            undo_delete,
            save_review,
            get_settings,
            get_platform_info,
            request_capture_permission,
            open_capture_permission_settings,
            popup::show_capture_window,
            popup::dismiss_capture_popup,
            popup::start_capture_drag,
            popup::get_latest_capture,
            popup::open_main_window,
            translation::test_api_connection,
            get_library_stats,
            save_settings,
            retry_translation,
            export_json,
            import_json
        ])
        .build(tauri::generate_context!())
        .expect("error while building PaperVocab")
        .run(|_app, _event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = _event {
                show_main_window(_app);
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn database() -> Connection {
        let db = Connection::open_in_memory().unwrap();
        init_schema(&db).unwrap();
        db
    }

    #[test]
    fn latest_review_overrides_longer_older_interval() {
        let db = database();
        let word = upsert_word(&db, "robust", None, "中文").unwrap();
        db.execute("INSERT INTO reviews(word_id,rating,reviewed_at,due_at) VALUES (?1,'known',datetime('now','-2 days'),datetime('now','+5 days')), (?1,'unknown',datetime('now','-1 day'),datetime('now'))",[word.id]).unwrap();
        assert_eq!(due_words(&db).unwrap()[0].id, word.id);
        db.execute("INSERT INTO reviews(word_id,rating,reviewed_at,due_at) VALUES (?1,'known',datetime('now','-1 day'),datetime('now','+6 days'))",[word.id]).unwrap();
        assert!(due_words(&db).unwrap().is_empty());
    }

    #[test]
    fn startup_recovers_only_interrupted_jobs() {
        let db = database();
        let pending = upsert_word(&db, "unlistedpendingterm", None, "中文").unwrap();
        let ready = upsert_word(&db, "ready", None, "中文").unwrap();
        db.execute(
            "UPDATE words SET translation_status='translated' WHERE id=?1",
            [ready.id],
        )
        .unwrap();
        assert_eq!(recover_pending(&db).unwrap(), 1);
        assert_eq!(recover_pending(&db).unwrap(), 0);
        assert_eq!(
            find_word(&db, pending.id)
                .unwrap()
                .translation_message
                .as_deref(),
            Some("上次翻译未完成，可点击重试")
        );
        assert_eq!(
            find_word(&db, pending.id).unwrap().translation_status,
            "failed"
        );
        assert_eq!(
            find_word(&db, ready.id).unwrap().translation_status,
            "translated"
        );
    }

    #[test]
    fn rejects_unexportable_text_before_creating_encounters() {
        let db = database();
        assert!(upsert_word(&db, &"词".repeat(1366), None, "中文").is_err());
        assert!(upsert_word(&db, &"İ".repeat(2048), None, "中文").is_err());
        assert!(upsert_word(&db, "word", Some(&"x".repeat(16385)), "中文").is_err());
        assert!(upsert_word(&db, &"a".repeat(4096), None, "中文").is_ok());
        assert!(backup::export(&db).is_ok());
        assert_eq!(
            db.query_row("SELECT COUNT(*) FROM words", [], |r| r.get::<_, i64>(0))
                .unwrap(),
            1
        );
    }

    #[test]
    fn failed_encounter_rolls_back_insert_and_counter_update() {
        let db = database();
        let word = upsert_word(&db, "existing", None, "中文").unwrap();
        db.execute_batch("CREATE TRIGGER interrupt_encounter BEFORE INSERT ON encounters BEGIN SELECT RAISE(ABORT,'write failure'); END;").unwrap();
        assert!(upsert_word(&db, "existing", None, "中文").is_err());
        assert!(upsert_word(&db, "new", None, "中文").is_err());
        assert_eq!(find_word(&db, word.id).unwrap().encounter_count, 1);
        assert_eq!(
            db.query_row("SELECT COUNT(*) FROM words", [], |r| r.get::<_, i64>(0))
                .unwrap(),
            1
        );
    }

    #[test]
    fn settings_write_rolls_back_all_fields_on_sql_error() {
        let db = database();
        db.execute_batch("CREATE TRIGGER fail_model BEFORE INSERT ON settings WHEN NEW.key='model' BEGIN SELECT RAISE(ABORT,'write failure'); END;").unwrap();
        let next = Settings {
            obsidian_vault_dir: None,
            api_protocol: "openai".into(),
            api_base_url: "http://localhost".into(),
            model: "m".into(),
            target_language: "English".into(),
            shortcut: DEFAULT_SHORTCUT.into(),
            has_api_key: false,
            shortcut_error: None,
        };
        {
            let tx = db.unchecked_transaction().unwrap();
            assert!(store_settings(&tx, &next).is_err());
        }
        assert_eq!(get_setting(&db, "api_base_url", "unset"), "unset");
        assert_eq!(get_target_language(&db), "中文");
    }

    #[test]
    fn target_language_normalization_is_conservative() {
        assert_eq!(normalize_target_language("English"), "English");
        assert_eq!(normalize_target_language("德语"), "Deutsch");
        assert_eq!(normalize_target_language("not-supported"), "中文");
    }

    #[test]
    fn legacy_domain_setting_migrates_to_default_language() {
        let db = database();
        db.execute("DELETE FROM settings WHERE key='target_language'", [])
            .unwrap();
        db.execute(
            "INSERT INTO settings(key,value) VALUES('domain','人工智能')",
            [],
        )
        .unwrap();
        migrate_settings(&db).unwrap();
        let language: String = db
            .query_row(
                "SELECT value FROM settings WHERE key='target_language'",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(language, "中文");
    }

    #[test]
    fn changing_language_marks_existing_translation_stale_on_next_save() {
        let db = database();
        let word = upsert_word(&db, "Robust", None, "中文").unwrap();
        db.execute(
            "UPDATE words SET translation_status='translated',translation_language='中文' WHERE id=?1",
            [word.id],
        )
        .unwrap();
        db.execute(
            "UPDATE settings SET value='English' WHERE key='target_language'",
            [],
        )
        .unwrap();
        mark_stale_for_language(&db, "English").unwrap();
        let status: String = db
            .query_row("SELECT translation_status FROM words", [], |row| row.get(0))
            .unwrap();
        assert_eq!(status, "stale");
        let next = upsert_word(&db, "Robust", None, "English").unwrap();
        assert_eq!(next.translation_status, "pending");
    }

    #[test]
    fn older_translation_generation_cannot_overwrite_new_request() {
        let db = database();
        let word = upsert_word(&db, "Robust", None, "中文").unwrap();
        let first_generation = word.translation_generation + 1;
        db.execute(
            "UPDATE words SET translation_generation=?1,translation_status='pending' WHERE id=?2",
            params![first_generation, word.id],
        )
        .unwrap();
        let second_generation = first_generation + 1;
        db.execute(
            "UPDATE words SET translation_generation=?1 WHERE id=?2",
            params![second_generation, word.id],
        )
        .unwrap();
        let changed = db
            .execute(
                "UPDATE words SET meaning_zh='old',translation_status='translated' WHERE id=?1 AND translation_generation=?2 AND translation_status IN ('pending','stale')",
                params![word.id, first_generation],
            )
            .unwrap();
        assert_eq!(changed, 0);
        let status: String = db
            .query_row("SELECT translation_status FROM words", [], |row| row.get(0))
            .unwrap();
        assert_eq!(status, "pending");
    }

    #[test]
    fn translation_accepts_legacy_json_field_aliases() {
        let parsed: translation::Translation = serde_json::from_str(
            r#"{"part_of_speech":"noun","meaning_zh":"含义","explanation_zh":"解释","example_en":"example"}"#,
        )
        .unwrap();
        assert_eq!(parsed.meaning, "含义");
        assert_eq!(parsed.example.as_deref(), Some("example"));
    }
}

#[cfg(test)]
mod settings_tests;
#[cfg(test)]
mod translation_tests;
