import { invoke } from "@tauri-apps/api/core";
import type {
  CrashReport,
  DeviceView,
  JoinStart,
  NoteItem,
  ParsedReminder,
  ReminderItem,
  RemoteStatus,
  ScanOutcome,
  SyncReport,
  SyncStatus,
} from "./types";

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

export async function crashReports(): Promise<CrashReport[]> {
  return invoke<CrashReport[]>("crash_reports");
}

export async function clearCrashReports(): Promise<void> {
  await invoke("crash_clear");
}

export async function syncStatus(): Promise<SyncStatus> {
  return invoke<SyncStatus>("sync_status");
}

export async function syncPairJoin(uri: string): Promise<JoinStart> {
  return invoke<JoinStart>("sync_pair_join", { uri });
}

export async function syncPairCancel(): Promise<void> {
  await invoke("sync_pair_cancel");
}

export async function qrScan(): Promise<ScanOutcome> {
  return invoke<ScanOutcome>("qr_scan");
}

export async function syncNow(): Promise<SyncReport> {
  return invoke<SyncReport>("sync_now");
}

export async function syncDevices(): Promise<DeviceView[]> {
  return invoke<DeviceView[]>("sync_devices");
}

export async function syncRevokeDevice(deviceId: string): Promise<void> {
  await invoke("sync_revoke_device", { deviceId });
}

export async function syncUnpair(): Promise<void> {
  await invoke("sync_unpair");
}

export async function notchStatus(): Promise<RemoteStatus | null> {
  return invoke<RemoteStatus | null>("notch_status");
}

export async function notchCommand(
  action: string,
  options: { percent?: number; positionSecs?: number } = {}
): Promise<void> {
  await invoke("notch_command", {
    action,
    percent: options.percent ?? null,
    positionSecs: options.positionSecs ?? null,
  });
}
