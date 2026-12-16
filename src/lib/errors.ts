/**
 * Turns backend strings into the one sentence a person can act on.
 *
 * The Rust side returns plain strings ("relay error 502: ...", SQLite
 * messages). Those are useful in a diagnostics report and useless in a red
 * banner, so every surface maps them here and keeps the raw text behind
 * "Details".
 */

export type ErrorContext =
  | "home"
  | "notes"
  | "notesLoad"
  | "notesDelete"
  | "capture"
  | "reminders"
  | "remindersLoad"
  | "reminderAdd"
  | "sync"
  | "pairing"
  | "devices"
  | "localData"
  | "diagnostics"
  | "notifications"
  | "controls";

export type ErrorAction = "retry" | "pair";

export interface FriendlyError {
  title: string;
  detail: string;
  raw: string;
  action?: ErrorAction;
}

const CONTEXT_TITLE: Record<ErrorContext, string> = {
  home: "Couldn’t load your notes and reminders",
  notes: "Couldn’t save this note",
  notesLoad: "Couldn’t load your notes",
  notesDelete: "Couldn’t delete this note",
  capture: "Couldn’t save that note or reminder",
  reminders: "Couldn’t update this reminder",
  remindersLoad: "Couldn’t load reminders",
  reminderAdd: "Couldn’t add this reminder",
  sync: "Sync didn’t finish",
  pairing: "Pairing didn’t finish",
  devices: "Couldn’t load devices",
  localData: "Couldn’t load local data",
  diagnostics: "Couldn’t read crash reports",
  notifications: "Couldn’t schedule notifications",
  controls: "Couldn’t control the desktop",
};

function fallbackDetail(context: ErrorContext): string {
  switch (context) {
    case "controls":
      return "Try again. If it keeps happening, reconnect the desktop app.";
    case "home":
    case "notesLoad":
    case "remindersLoad":
    case "localData":
      return "Try again. If it keeps happening, reopen the app.";
    default:
      return "Try again. If it keeps happening, open Settings → Advanced for recovery and crash reports.";
  }
}

export function humanizeError(
  error: unknown,
  context: ErrorContext = "notes"
): FriendlyError {
  const raw =
    error instanceof Error ? error.message : String(error ?? "").trim();
  const text = raw.toLowerCase();
  const fallback: FriendlyError = {
    title: CONTEXT_TITLE[context],
    detail: fallbackDetail(context),
    raw,
    action: "retry",
  };

  if (!text) return { ...fallback, detail: "Try again in a moment." };

  if (text.includes("reading 'invoke'") || text.includes("__tauri")) {
    return {
      title: "KuroBar can’t use this phone’s storage",
      detail: "Reopen the app, then try again.",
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
      detail: "Unpair this phone first if you want to pair it again.",
      raw,
    };
  }

  if (text.includes("cannot revoke the current device")) {
    return {
      title: "You can’t remove the phone you’re using",
      detail: "Remove it from another paired device instead.",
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
      detail: "Paste the full pairing link from your desktop.",
      raw,
    };
  }

  if (text.includes("not paired") || text.includes("unpaired")) {
    return {
      title: "This phone isn’t paired",
      detail:
        context === "controls"
          ? "Pair with your desktop to control it."
          : "Pair with your desktop to sync notes and reminders.",
      raw,
      action: "pair",
    };
  }

  if (text.includes("desktop is offline")) {
    return {
      title: "Your desktop is offline",
      detail: "Reconnect the desktop app, then try again.",
      raw,
      action: "retry",
    };
  }

  if (text.includes("relay error")) {
    if (/\b(401|403)\b/.test(text)) {
      return {
        title: "Your sync server rejected this phone",
        detail: "Pair again to refresh access.",
        raw,
        action: "pair",
      };
    }
    if (/\b429\b/.test(text)) {
      return {
        title: "Too many sync attempts",
        detail: "Wait a minute, then try again.",
        raw,
        action: "retry",
      };
    }
    if (/\b5\d\d\b/.test(text)) {
      return {
        title: "Sync is temporarily unavailable",
        detail: "Your changes are saved on this phone. Try again shortly.",
        raw,
        action: "retry",
      };
    }
    return {
      title: "Sync couldn’t complete",
      detail:
        "Try again. If it keeps happening, check the sync server on your desktop.",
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
      title: "Can’t reach your sync server",
      detail: "Check this phone’s connection. Changes are saved on this phone.",
      raw,
      action: "retry",
    };
  }

  if (text.includes("timed out") || text.includes("timeout")) {
    return {
      title: "Sync is taking too long",
      detail: "Try again in a moment.",
      raw,
      action: "retry",
    };
  }

  if (text.includes("no such table") || text.includes("database is locked")) {
    return {
      title: "KuroBar couldn’t open your notes and reminders",
      detail: "Your data stays on this phone. Reopen the app, then try again.",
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
      detail: "Try “20m follow up” or “14:30 call Alex”.",
      raw,
    };
  }

  if (text.includes("notification permission")) {
    return {
      title: "Notifications are off",
      detail: "Allow notifications first, then send a test.",
      raw,
    };
  }

  return fallback;
}
