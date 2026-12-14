/**
 * Turns backend strings into the one sentence a person can act on.
 *
 * The Rust side returns plain strings ("relay error 502: ...", SQLite
 * messages). Those are useful in a diagnostics report and useless in a red
 * banner, so every surface maps them here and keeps the raw text behind
 * "Details".
 */

export type ErrorContext =
  | "notes"
  | "capture"
  | "reminders"
  | "sync"
  | "pairing"
  | "devices"
  | "diagnostics"
  | "notifications";

export type ErrorAction = "retry" | "pair";

export interface FriendlyError {
  title: string;
  detail: string;
  raw: string;
  action?: ErrorAction;
}

const CONTEXT_TITLE: Record<ErrorContext, string> = {
  notes: "Couldn’t save this note",
  capture: "Couldn’t save that",
  reminders: "Couldn’t update reminders",
  sync: "Sync didn’t finish",
  pairing: "Pairing didn’t finish",
  devices: "Couldn’t load devices",
  diagnostics: "Couldn’t read crash reports",
  notifications: "Couldn’t schedule notifications",
};

export function humanizeError(
  error: unknown,
  context: ErrorContext = "notes"
): FriendlyError {
  const raw =
    error instanceof Error ? error.message : String(error ?? "").trim();
  const text = raw.toLowerCase();
  const fallback: FriendlyError = {
    title: CONTEXT_TITLE[context],
    detail: "Try again. If it keeps happening, open Diagnostics in Settings.",
    raw,
    action: "retry",
  };

  if (!text) return { ...fallback, detail: "Try again in a moment." };

  if (text.includes("reading 'invoke'") || text.includes("__tauri")) {
    return {
      title: "KuroBar can’t reach the phone’s storage",
      detail: "Reopen the app. A browser preview has no access to on-device data.",
      raw,
    };
  }

  if (text.includes("revoked")) {
    return {
      title: "This phone was removed from the desktop",
      detail: "Pair again with a fresh link from Hub → Devices & Sync.",
      raw,
      action: "pair",
    };
  }

  if (text.includes("already paired")) {
    return {
      title: "This phone is already paired",
      detail: "Unpair it first if you want to pair it again.",
      raw,
    };
  }

  if (text.includes("cannot revoke the current device")) {
    return {
      title: "You can’t revoke this phone from itself",
      detail: "Revoke it from another paired device instead.",
      raw,
    };
  }

  if (
    (text.includes("pairing") && text.includes("expired")) ||
    text.includes("pairing not found") ||
    text.includes("unknown pairing")
  ) {
    return {
      title: "That pairing link expired",
      detail: "Create a fresh link on the desktop and paste it here.",
      raw,
      action: "retry",
    };
  }

  if (
    text.includes("pairing uri") ||
    text.includes("pairing link") ||
    text.includes("empty fields")
  ) {
    return {
      title: "That isn’t a pairing link",
      detail: "Paste the whole kurobar://pair?… link from the desktop.",
      raw,
    };
  }

  if (text.includes("not paired") || text.includes("unpaired")) {
    return {
      title: "This phone isn’t paired",
      detail: "Pair with your desktop to sync notes and reminders.",
      raw,
      action: "pair",
    };
  }

  if (text.includes("relay error")) {
    if (/\b(401|403)\b/.test(text)) {
      return {
        title: "The relay rejected this phone",
        detail: "Pair again to refresh the keys it holds.",
        raw,
        action: "pair",
      };
    }
    if (/\b429\b/.test(text)) {
      return {
        title: "The relay is rate limiting",
        detail: "Wait a minute, then try again.",
        raw,
        action: "retry",
      };
    }
    if (/\b5\d\d\b/.test(text)) {
      return {
        title: "The relay is having trouble",
        detail: "Your changes stay queued on this phone. Try again shortly.",
        raw,
        action: "retry",
      };
    }
    return {
      title: "The relay refused the request",
      detail: "Try again. If it persists, check the relay’s address on the desktop.",
      raw,
      action: "retry",
    };
  }

  if (
    text.includes("error sending request") ||
    text.includes("connection refused") ||
    text.includes("dns") ||
    text.includes("network") ||
    text.includes("unreachable")
  ) {
    return {
      title: "Can’t reach the relay",
      detail: "Check this phone’s connection. Queued changes stay on the phone.",
      raw,
      action: "retry",
    };
  }

  if (text.includes("timed out") || text.includes("timeout")) {
    return {
      title: "The relay took too long",
      detail: "Try again in a moment.",
      raw,
      action: "retry",
    };
  }

  if (text.includes("no such table") || text.includes("database is locked")) {
    return {
      title: "KuroBar couldn’t read its local database",
      detail: "Your data stays on the phone. Reopen the app, then try again.",
      raw,
      action: "retry",
    };
  }

  if (text.includes("cannot be empty")) {
    return {
      title: "This note is empty",
      detail: "Write something before saving, or cancel to discard it.",
      raw,
    };
  }

  if (
    text.startsWith("format:") ||
    text.includes("add a reminder title") ||
    text.includes("enter a time")
  ) {
    return {
      title: "KuroBar couldn’t read that time",
      detail: "Try “20m laundry” or “14:30 call Alex”.",
      raw,
    };
  }

  if (text.includes("notification permission")) {
    return {
      title: "Notifications are off",
      detail: "Allow notifications first, then schedule a test.",
      raw,
    };
  }

  return fallback;
}
