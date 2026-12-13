import { invoke } from "@tauri-apps/api/core";
import type { NoteItem, ParsedReminder, ReminderItem } from "./types";

export async function listNotes(): Promise<NoteItem[]> {
  return invoke<NoteItem[]>("list_notes");
}

export async function addNote(content: string): Promise<NoteItem> {
  return invoke<NoteItem>("add_note_item", { content });
}

export async function updateNote(id: number, content: string): Promise<NoteItem> {
  return invoke<NoteItem>("update_note_item", { id, content });
}

export async function deleteNote(id: number): Promise<void> {
  await invoke("delete_note_item", { id });
}

export async function listReminders(): Promise<ReminderItem[]> {
  return invoke<ReminderItem[]>("list_reminders");
}

export async function previewReminder(input: string): Promise<ParsedReminder> {
  return invoke<ParsedReminder>("parse_reminder_preview", { input });
}

export async function addReminder(input: string): Promise<ReminderItem> {
  return invoke<ReminderItem>("add_reminder", { input });
}

export async function snoozeReminder(id: number): Promise<void> {
  await invoke("snooze_reminder", { id });
}

export async function dismissReminder(id: number): Promise<void> {
  await invoke("dismiss_reminder", { id });
}
