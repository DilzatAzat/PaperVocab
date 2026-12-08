//! Export a snapshot of active words; release the application DB lock before encoding.
mod anki;
mod markdown;
mod zip;
use crate::{encounter_rows, row_to_word, AppState, Encounter, Word, WORD_COLUMNS};
use rusqlite::Connection;
use tauri::Manager;

struct Item {
    word: Word,
    encounters: Vec<Encounter>,
}
fn items(db: &Connection) -> Result<Vec<Item>, String> {
    let tx = db.unchecked_transaction().map_err(|e| e.to_string())?;
    let mut q = tx
        .prepare(&format!(
            "SELECT {WORD_COLUMNS} FROM words w WHERE deleted_at IS NULL ORDER BY normalized_key"
        ))
        .map_err(|e| e.to_string())?;
    let mut items = Vec::new();
    for word in q.query_map([], row_to_word).map_err(|e| e.to_string())? {
        let word = word.map_err(|e| e.to_string())?;
        let encounters = encounter_rows(&tx, Some(word.id), None, -1)?;
        items.push(Item { word, encounters });
    }
    drop(q);
    tx.commit().map_err(|e| e.to_string())?;
    Ok(items)
}
fn snapshot(app: &tauri::AppHandle) -> Result<Vec<Item>, String> {
    let state = app.state::<AppState>();
    let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
    items(&db)
}
#[tauri::command]
pub(crate) async fn export_markdown(app: tauri::AppHandle) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || Ok(markdown::render(&snapshot(&app)?)))
        .await
        .map_err(|e| e.to_string())?
}
#[tauri::command]
pub(crate) async fn export_anki_apkg(app: tauri::AppHandle) -> Result<Vec<u8>, String> {
    tauri::async_runtime::spawn_blocking(move || anki::package(&snapshot(&app)?))
        .await
        .map_err(|e| e.to_string())?
}

#[derive(serde::Serialize)]
pub(crate) struct ObsidianSyncResult {
    file_path: String,
    word_count: usize,
    paper_count: usize,
}

#[tauri::command]
pub(crate) async fn sync_obsidian_vault(
    window: tauri::WebviewWindow,
    vault_dir: String,
) -> Result<ObsidianSyncResult, String> {
    crate::platform::require_main_label(window.label())?;
    tauri::async_runtime::spawn_blocking(move || {
        let dir = crate::sources::local_path(std::path::Path::new(&vault_dir))?;
        let state = window.state::<AppState>();
        let db = state.db.lock().map_err(|_| "数据库锁定失败")?;
        sync_glossary(&db, &dir)
    })
    .await
    .map_err(|e| e.to_string())?
}

fn sync_glossary(db: &Connection, dir: &std::path::Path) -> Result<ObsidianSyncResult, String> {
    use std::{
        collections::BTreeSet,
        fs,
        io::{ErrorKind, Write},
        sync::atomic::{AtomicU64, Ordering},
    };
    if !dir.is_dir() {
        return Err("请选择存在的 Obsidian 仓库目录".into());
    }
    let path = dir.join("PaperVocab Glossary.md");
    let existing = match fs::symlink_metadata(&path) {
        Ok(meta) if meta.is_file() => fs::read_to_string(&path).map_err(|e| e.to_string())?,
        Ok(_) => return Err("目标必须是普通 Markdown 文件".into()),
        Err(e) if e.kind() == ErrorKind::NotFound => String::new(),
        Err(e) => return Err(e.to_string()),
    };
    let items = items(db)?;
    let merged = markdown::merge_markdown(&existing, &markdown::render(&items));
    if merged != existing {
        static NEXT: AtomicU64 = AtomicU64::new(0);
        let (temp, mut file) = loop {
            let temp = dir.join(format!(
                ".papervocab-{}-{}.tmp",
                std::process::id(),
                NEXT.fetch_add(1, Ordering::Relaxed)
            ));
            match fs::File::create_new(&temp) {
                Ok(f) => break (temp, f),
                Err(e) if e.kind() == ErrorKind::AlreadyExists => continue,
                Err(e) => return Err(e.to_string()),
            }
        };
        let written = file
            .write_all(merged.as_bytes())
            .and_then(|_| file.sync_all());
        drop(file);
        if let Err(e) = written.and_then(|_| fs::rename(&temp, &path)) {
            let _ = fs::remove_file(temp);
            return Err(e.to_string());
        }
    }
    let dir = dir.to_str().ok_or("目录不是有效的 Unicode 路径")?;
    db.execute("INSERT INTO settings(key,value) VALUES ('obsidian_vault_dir',?1) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[dir]).map_err(|e|e.to_string())?;
    let paper_count = items
        .iter()
        .flat_map(|i| &i.encounters)
        .filter_map(|e| e.source_title.as_deref())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .collect::<BTreeSet<_>>()
        .len();
    Ok(ObsidianSyncResult {
        file_path: path.to_string_lossy().into_owned(),
        word_count: items.len(),
        paper_count,
    })
}
