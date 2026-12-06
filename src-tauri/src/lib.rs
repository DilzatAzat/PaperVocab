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
use std::{thread, time::Duration};
use tauri::{Manager, State};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
mod backup;
mod capture;
mod platform;
mod popup;
mod translation;

use platform::DEFAULT_SHORTCUT;
const DEFAULT_TARGET_LANGUAGE: &str = "中文";
const KEYRING_SERVICE: &str = "PaperVocab";
const KEYRING_USER: &str = "translation-api-key";

struct AppState {
    db: Mutex<Connection>,
    capture_busy: AtomicBool,
    popup: Mutex<PopupState>,
    client: Client,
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
}

#[derive(Debug, Serialize)]
struct Encounter {
    id: i64,
    word_id: i64,
    original: String,
    seen_at: String,
    source_sentence: Option<String>,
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
    let columns = connection
        .prepare("PRAGMA table_info(words)")
        .and_then(|mut q| {
            q.query_map([], |r| r.get::<_, String>(1))?
                .collect::<rusqlite::Result<Vec<_>>>()
        })
        .map_err(|e| e.to_string())?;
    for (column, definition) in [
        ("translation_language", "TEXT NOT NULL DEFAULT '中文'"),
        ("translation_generation", "INTEGER NOT NULL DEFAULT 0"),
        ("translation_message", "TEXT"),
    ] {
        if !columns.iter().any(|name| name == column) {
            connection
                .execute(
                    &format!("ALTER TABLE words ADD COLUMN {column} {definition}"),
                    [],
                )
                .map_err(|e| e.to_string())?;
        }
    }
    migrate_settings(connection)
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
    })
}

const WORD_COLUMNS: &str =
    "w.id,w.original,w.normalized_key,w.part_of_speech,w.meaning_zh,w.explanation_zh,
    w.example_en,w.translation_language,w.translation_generation,w.translation_status,
    w.first_seen_at,w.last_seen_at,w.encounter_count,w.translation_message";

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

impl AppState {
    fn api_key(&self) -> Result<Option<String>, String> {
        let mut cache = self.api_key_cache.lock().map_err(|_| "凭据缓存不可用")?;
        if let Some(value) = cache.as_ref() {
            return Ok(value.clone());
        }
        let value = match credential_entry()?.get_password() {
            Ok(value) => Some(value),
            Err(keyring::Error::NoEntry) => None,
            Err(error) => return Err(format!("系统凭据库读取失败，请解锁或授权后重试：{error}")),
        };
        *cache = Some(value.clone());
        Ok(value)
    }

    fn write_key(&self, key: Option<&str>) -> Result<(), String> {
        let mut cache = self.api_key_cache.lock().map_err(|_| "凭据缓存不可用")?;
        let entry = credential_entry()?;
        match key {
            Some(value) => entry.set_password(value),
            None => match entry.delete_credential() {
                Err(keyring::Error::NoEntry) => Ok(()),
                result => result,
            },
        }
        .map_err(|e| format!("系统凭据库写入失败：{e}"))?;
        *cache = Some(key.map(str::to_owned));
        Ok(())
    }
}

fn recover_pending(db: &Connection) -> Result<usize, String> {
    db.execute(
        "UPDATE words SET translation_status='failed', translation_message='上次翻译未完成，可点击重试' WHERE translation_status='pending'",
        [],
    )
    .map_err(|e| e.to_string())
}

fn upsert_word(
    connection: &Connection,
    original: &str,
    sentence: Option<&str>,
    target_language: &str,
) -> Result<Word, String> {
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
    tx.execute(
        "INSERT INTO words (original,normalized_key,first_seen_at,last_seen_at,encounter_count,translation_language) VALUES (?1,?2,?3,?3,1,?4) ON CONFLICT(normalized_key) DO UPDATE SET last_seen_at=?3, encounter_count=encounter_count+1, deleted_at=NULL, translation_status=CASE WHEN words.translation_language=?4 THEN words.translation_status ELSE 'pending' END, translation_language=?4",
        params![original, key, timestamp, normalize_target_language(target_language)]
    ).map_err(|e| e.to_string())?;
    let word_id: i64 = tx
        .query_row(
            "SELECT id FROM words WHERE normalized_key=?1",
            [&key],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;
    tx.execute(
        "INSERT INTO encounters (word_id,original,seen_at,source_sentence) VALUES (?1,?2,?3,?4)",
        params![
            word_id,
            original,
            timestamp,
            sentence.filter(|s| !s.is_empty())
        ],
    )
    .map_err(|e| e.to_string())?;
    let word = find_word(&tx, word_id)?;
    tx.commit().map_err(|e| e.to_string())?;
    Ok(word)
}

fn translate_word(state: &AppState, word: &mut Word) -> Result<Word, String> {
    let (base, model, target, key) = {
        // Pair endpoint and key from the same configuration, without holding the
        // SQLite lock during Keychain access or the network request.
        let _change = state.settings_change.lock().map_err(|_| "设置状态不可用")?;
        let (base, model, target) = {
            let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
            let target = get_target_language(&db);
            let count=db.execute("UPDATE words SET translation_generation=translation_generation+1,translation_status='pending',translation_message=NULL WHERE id=?1 AND translation_language=?2 AND deleted_at IS NULL",params![word.id,target]).map_err(|e|e.to_string())?;
            if count == 0 {
                return Err("该单词已删除或目标语言已改变".into());
            }
            *word = find_word(&db, word.id)?;
            (
                get_setting(&db, "api_base_url", "https://api.openai.com/v1"),
                get_setting(&db, "model", "gpt-4o-mini"),
                target,
            )
        };
        (
            base,
            model,
            target,
            state.api_key()?.ok_or("尚未配置 API 密钥，请先打开设置")?,
        )
    };
    let parsed = translation::request(&state.client, &base, &model, &key, &target, &word.original)?;
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    if get_target_language(&db) != target {
        return Err("目标语言已改变，请重新翻译".into());
    }
    let updated=db.execute("UPDATE words SET part_of_speech=?1,meaning_zh=?2,explanation_zh=?3,example_en=?4,translation_status='translated' WHERE id=?5 AND translation_language=?6 AND translation_generation=?7 AND deleted_at IS NULL",params![parsed.part_of_speech,parsed.meaning,parsed.explanation,parsed.example,word.id,target,word.translation_generation]).map_err(|e|e.to_string())?;
    if updated == 0 {
        return Err("该翻译已被更新的请求取代".into());
    }
    find_word(&db, word.id)
}

fn finish_translation(
    app: &tauri::AppHandle,
    mut word: Word,
    event: CaptureEvent,
) -> Result<(), String> {
    let state = app.state::<AppState>();
    match translate_word(&state, &mut word) {
        Ok(updated) => {
            popup::publish(app, event.update("translated", Some(&updated), None));
            Ok(())
        }
        Err(message) => {
            let updated = {
                let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
                let status = if get_target_language(&db) != word.translation_language {
                    "stale"
                } else {
                    "failed"
                };
                let changed=db.execute("UPDATE words SET translation_status=?1 WHERE id=?2 AND translation_language=?3 AND translation_generation=?4 AND translation_status IN ('pending','stale') AND deleted_at IS NULL",
                    params![status,word.id,word.translation_language,word.translation_generation]).map_err(|e|e.to_string())?;
                if changed > 0 {
                    Some(find_word(&db, word.id)?)
                } else {
                    None
                }
            };
            if let Some(current) = updated {
                popup::publish(
                    app,
                    event.update("failed", Some(&current), Some(message.clone())),
                );
            }
            Err(message)
        }
    }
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
        event.source_app = selection.source_app;
        event.source_title = selection.source_title;
        let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
        upsert_word(&db, &selection.text, None, &get_target_language(&db))
    });
    match result {
        Ok(word) => {
            event = event.update("saved", Some(&word), None);
            popup::publish(&app, event.clone());
            if word.translation_status == "translated" {
                popup::publish(&app, event.update("translated", Some(&word), None));
            } else {
                popup::publish(&app, event.update("loading", Some(&word), None));
                state.capture_busy.store(false, Ordering::SeqCst);
                let _ = finish_translation(&app, word, event);
                return;
            }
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
    let mut statement = db.prepare("SELECT e.id,e.word_id,e.original,e.seen_at,e.source_sentence FROM encounters e WHERE (?1 IS NULL OR date(e.seen_at,'localtime')=?1) ORDER BY e.seen_at DESC").map_err(|e| e.to_string())?;
    let rows = statement
        .query_map([date.filter(|s| !s.is_empty())], |row| {
            Ok(Encounter {
                id: row.get(0)?,
                word_id: row.get(1)?,
                original: row.get(2)?,
                seen_at: row.get(3)?,
                source_sentence: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())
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
            "SELECT {WORD_COLUMNS} {DUE_FROM} ORDER BY w.last_seen_at DESC"
        ))
        .map_err(|e| e.to_string())?;
    let rows = statement
        .query_map([], row_to_word)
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
fn add_manual_word(
    app: tauri::AppHandle,
    state: State<'_, AppState>,
    original: String,
    sentence: Option<String>,
) -> Result<Word, String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    let target_language = get_target_language(&db);
    let word = upsert_word(&db, &original, sentence.as_deref(), &target_language)?;
    drop(db);
    if word.translation_status != "translated" {
        let event = state
            .popup
            .lock()
            .map_err(|_| "浮窗状态不可用")?
            .begin(false);
        let current = word.clone();
        thread::spawn(move || {
            let _ = finish_translation(&app, current, event);
        });
    }
    Ok(word)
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
    let days = match rating.as_str() {
        "unknown" => 1,
        "familiar" => 3,
        "known" => 7,
        _ => return Err("无效的复习选项".into()),
    };
    let reviewed_at = now();
    let due_at =
        (Utc::now() + chrono::Duration::days(days)).to_rfc3339_opts(SecondsFormat::Secs, true);
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    db.execute(
        "INSERT INTO reviews (word_id,rating,reviewed_at,due_at) VALUES (?1,?2,?3,?4)",
        params![word_id, rating, reviewed_at, due_at],
    )
    .map_err(|e| e.to_string())?;
    Ok(Review {
        id: db.last_insert_rowid(),
        word_id,
        rating,
        reviewed_at,
        due_at,
    })
}

fn settings_snapshot(state: &AppState, has_api_key: bool) -> Result<Settings, String> {
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    Ok(Settings {
        api_base_url: get_setting(&db, "api_base_url", "https://api.openai.com/v1"),
        model: get_setting(&db, "model", "gpt-4o-mini"),
        target_language: get_target_language(&db),
        shortcut: get_setting(&db, "shortcut", DEFAULT_SHORTCUT),
        has_api_key,
        shortcut_error: Some(get_setting(&db, "shortcut_error", "")).filter(|s| !s.is_empty()),
    })
}

#[tauri::command]
async fn get_settings(app: tauri::AppHandle) -> Result<Settings, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let _change = state.settings_change.lock().map_err(|_| "设置状态不可用")?;
        settings_snapshot(&state, state.api_key()?.is_some())
    })
    .await
    .map_err(|e| e.to_string())?
}

fn store_settings(db: &Connection, settings: &Settings) -> Result<(), String> {
    let tx = db.unchecked_transaction().map_err(|e| e.to_string())?;
    for (key, value) in [
        ("api_base_url", &settings.api_base_url),
        ("model", &settings.model),
        ("target_language", &settings.target_language),
        ("shortcut", &settings.shortcut),
    ] {
        tx.execute("INSERT INTO settings(key,value) VALUES (?1,?2) ON CONFLICT(key) DO UPDATE SET value=?2",params![key,value]).map_err(|e|e.to_string())?;
    }
    set_shortcut_error(&tx, settings.shortcut_error.as_deref())?;
    tx.commit().map_err(|e| e.to_string())
}

impl AppState {
    fn persist_settings(&self, settings: &Settings) -> Result<(), String> {
        let db = self.db.lock().map_err(|_| "数据库锁定失败")?;
        store_settings(&db, settings)
    }
}

#[tauri::command]
async fn save_settings(
    app: tauri::AppHandle,
    base_url: String,
    model: String,
    target_language: String,
    api_key_value: Option<String>,
    shortcut: String,
) -> Result<Settings, String> {
    translation::endpoint(&base_url, &model)?;
    let shortcut = shortcut.trim().to_uppercase();
    shortcut
        .parse::<tauri_plugin_global_shortcut::Shortcut>()
        .map_err(|e| format!("无效快捷键：{e}"))?;
    let language = normalize_target_language(&target_language).to_string();
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<AppState>();
        let _change = state.settings_change.lock().map_err(|_| "设置状态不可用")?;
        let old_key = state.api_key()?;
        let old = settings_snapshot(&state, old_key.is_some())?;
        let key = api_key_value
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty() && Some(*s) != old_key.as_deref());
        let next = Settings {
            api_base_url: base_url.trim().into(),
            model: model.trim().into(),
            target_language: language,
            shortcut,
            has_api_key: key.is_some() || old.has_api_key,
            shortcut_error: None,
        };
        let manager = app.global_shortcut();
        let mut wrote_key = false;
        let mut registered = false;
        let mut unregistered = false;
        state.persist_settings(&next)?;
        let result = (|| -> Result<(), String> {
            if let Some(value) = key {
                state.write_key(Some(value))?;
                wrote_key = true;
            }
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
            if old.target_language != next.target_language {
                let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
                mark_stale_for_language(&db, &next.target_language)?;
            }
            Ok(())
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
            if wrote_key {
                if let Err(e) = state.write_key(old_key.as_deref()) {
                    failures.push(format!("恢复旧密钥失败：{e}"));
                }
            }
            if let Err(e) = state.persist_settings(&old) {
                failures.push(format!("恢复旧设置失败：{e}"));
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
    let word = {
        let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
        let language = get_target_language(&db);
        db.execute(
            "UPDATE words SET translation_language=?1, translation_status='pending', translation_message=NULL
             WHERE id=?2 AND deleted_at IS NULL AND translation_status IN ('pending','failed','stale','error')",
            params![language, word_id]
        ).map_err(|e| e.to_string())?;
        find_word(&db, word_id)?
    };
    let event = state
        .popup
        .lock()
        .map_err(|_| "浮窗状态不可用")?
        .for_retry(word_id);
    popup::publish(app, event.update("loading", Some(&word), None));
    finish_translation(app, word, event)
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
                client: Client::builder().timeout(Duration::from_secs(20)).build()?,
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
        let pending = upsert_word(&db, "pending", None, "中文").unwrap();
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
            api_base_url: "http://localhost".into(),
            model: "m".into(),
            target_language: "English".into(),
            shortcut: DEFAULT_SHORTCUT.into(),
            has_api_key: false,
            shortcut_error: None,
        };
        assert!(store_settings(&db, &next).is_err());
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
