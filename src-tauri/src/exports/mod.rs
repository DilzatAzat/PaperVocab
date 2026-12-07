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
