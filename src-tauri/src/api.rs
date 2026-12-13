use crate::StorageState;
use kurobar_store::{
    add_note_item_db, add_reminder_db, delete_note_item_db, dismiss_reminder_db, list_notes_db,
    list_reminders_db, now_unix, parse_reminder_input, snooze_reminder_db, update_note_item_db,
    NoteItem, ParsedReminder, ReminderItem,
};
use tauri::State;

#[tauri::command]
pub fn list_notes(state: State<'_, StorageState>) -> Result<Vec<NoteItem>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    list_notes_db(&conn)
}

#[tauri::command]
pub fn add_note_item(
    state: State<'_, StorageState>,
    content: String,
) -> Result<NoteItem, String> {
    let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
    add_note_item_db(&mut conn, &content, now_unix())
}

#[tauri::command]
pub fn update_note_item(
    state: State<'_, StorageState>,
    id: i64,
    content: String,
) -> Result<NoteItem, String> {
    let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
    update_note_item_db(&mut conn, id, &content, now_unix())
}

#[tauri::command]
pub fn delete_note_item(state: State<'_, StorageState>, id: i64) -> Result<(), String> {
    let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
    delete_note_item_db(&mut conn, id, now_unix())
}

#[tauri::command]
pub fn list_reminders(state: State<'_, StorageState>) -> Result<Vec<ReminderItem>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    list_reminders_db(&conn, now_unix())
}

#[tauri::command]
pub fn parse_reminder_preview(input: String) -> Result<ParsedReminder, String> {
    parse_reminder_input(&input, now_unix())
}

#[tauri::command]
pub fn add_reminder(
    state: State<'_, StorageState>,
    input: String,
) -> Result<ReminderItem, String> {
    let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
    add_reminder_db(&mut conn, &input, now_unix())
}

#[tauri::command]
pub fn snooze_reminder(state: State<'_, StorageState>, id: i64) -> Result<(), String> {
    let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
    snooze_reminder_db(&mut conn, id, 10, now_unix())
}

#[tauri::command]
pub fn dismiss_reminder(state: State<'_, StorageState>, id: i64) -> Result<(), String> {
    let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
    dismiss_reminder_db(&mut conn, id, now_unix())
}
