import { writable } from "svelte/store";
import { listen } from "@tauri-apps/api/event";
import type { SyncStatus } from "./types";
import { listReminders, syncStatus as fetchSyncStatus } from "./api";
import { resyncReminders } from "./notifications";

export const syncStatus = writable<SyncStatus>({
  paired: false,
  connected: false,
  relay_url: null,
  space_id: null,
  device_id: null,
  device_name: null,
  cursor: 0,
  pending_outbox: 0,
  last_sync_at: null,
  error: null,
  protection: null,
});

/**
 * Bumped whenever a pull applied remote changes. Pages re-read their data and
 * reminders re-schedule their local notifications.
 */
export const dataVersion = writable(0);

let started = false;

export async function startSyncBridge(): Promise<void> {
  if (started) return;
  started = true;

  try {
    await listen<SyncStatus>("sync-status", (event) => {
      syncStatus.set(event.payload);
    });
    await listen("sync-paired", () => {
      void refreshSyncStatus();
    });
    await listen("sync-updated", () => {
      dataVersion.update((value) => value + 1);
      void refreshNotifications();
    });
  } catch {
    // The browser preview has no Tauri event bridge; the store stays local.
  }

  await refreshSyncStatus();
}

export async function refreshSyncStatus(): Promise<SyncStatus | null> {
  try {
    const status = await fetchSyncStatus();
    syncStatus.set(status);
    return status;
  } catch {
    return null;
  }
}

async function refreshNotifications(): Promise<void> {
  try {
    const reminders = await listReminders();
    await resyncReminders(reminders);
  } catch {
    // Notifications are best-effort; a failed reschedule must not break sync.
  }
}
