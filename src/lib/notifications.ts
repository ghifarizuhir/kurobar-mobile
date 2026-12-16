import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
  cancelAll,
  Schedule,
} from "@tauri-apps/plugin-notification";
import type { ReminderItem } from "./types";

const MAX_ID = 2_147_483_647;

export type NotificationPermission = "granted" | "prompt" | "blocked";

const ASKED_KEY = "kurobar.notif-asked.v1";

function markAsked(): void {
  try {
    localStorage.setItem(ASKED_KEY, "1");
  } catch {
    // Without storage we re-ask; the OS still answers honestly.
  }
}

function hasAsked(): boolean {
  try {
    return localStorage.getItem(ASKED_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * The plugin only reports a boolean, so "asked before and still not granted"
 * is the only honest signal that Android has stopped showing the dialog.
 */
export async function permissionState(): Promise<NotificationPermission> {
  try {
    if (await isPermissionGranted()) return "granted";
    return hasAsked() ? "blocked" : "prompt";
  } catch {
    return "blocked";
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  try {
    if (await isPermissionGranted()) {
      markAsked();
      return "granted";
    }
    markAsked();
    const result = await requestPermission();
    return result === "granted" ? "granted" : "blocked";
  } catch {
    markAsked();
    return "blocked";
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  return (await requestNotificationPermission()) === "granted";
}

function notificationId(id: number): number {
  return ((id % MAX_ID) + MAX_ID) % MAX_ID;
}

/**
 * Cancel this app's scheduled notifications and schedule every future active
 * reminder. Due-in-the-past reminders are left to the in-app list; Android
 * exact alarms are best-effort.
 *
 * Calls are serialized: a pull-triggered reschedule and a page load can race,
 * and `cancelAll` from the second call must not wipe the first call's alarms.
 */
export function resyncReminders(reminders: ReminderItem[]): Promise<number> {
  queue = queue.then(
    () => reschedule(reminders),
    () => reschedule(reminders)
  );
  return queue;
}

let queue: Promise<number> = Promise.resolve(0);

async function reschedule(reminders: ReminderItem[]): Promise<number> {
  if (!(await isPermissionGranted())) return 0;
  await cancelAll();
  const now = Date.now();
  let scheduled = 0;
  for (const reminder of reminders) {
    if (reminder.status !== "active") continue;
    const at = new Date(reminder.due_at * 1000);
    if (at.getTime() <= now + 1000) continue;
    try {
      sendNotification({
        id: notificationId(reminder.id),
        title: "KuroBar reminder",
        body: reminder.title,
        schedule: Schedule.at(at, false, true),
      });
      scheduled += 1;
    } catch {
      // A single failed schedule must not break the reminder list.
    }
  }
  return scheduled;
}

export async function scheduleTestNotification(seconds = 10): Promise<void> {
  if (!(await ensureNotificationPermission())) {
    throw new Error("Notification permission was not granted.");
  }
  const at = new Date(Date.now() + seconds * 1000);
  sendNotification({
    id: 424242,
    title: "KuroBar test notification",
    body: "If you can see this, notifications are working.",
    schedule: Schedule.at(at, false, true),
  });
}
