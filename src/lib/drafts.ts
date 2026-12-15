import { writable } from "svelte/store";

/**
 * A note body that exists only on this phone until the user saves it.
 * Kept in localStorage so a tab switch, the Android back gesture, or a cold
 * start can never destroy authored text.
 */
export interface NoteDraft {
  /** Note being edited, or null while composing a new one. */
  noteId: number | null;
  composing: boolean;
  /** Saved body the draft diverged from; empty for a new note. */
  baseline: string;
  content: string;
  /** Milliseconds since epoch, used to age out stale drafts. */
  updatedAt: number;
}

const STORAGE_KEY = "kurobar.note-draft.v1";
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 14;

export const noteDraft = writable<NoteDraft | null>(readDraft());

function readDraft(): NoteDraft | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isDraft(parsed)) return null;
    if (!parsed.content.trim()) return null;
    if (Date.now() - parsed.updatedAt > MAX_AGE_MS) return null;
    return parsed;
  } catch {
    // Private mode, quota, or a half-written value: start clean.
    return null;
  }
}

function isDraft(value: unknown): value is NoteDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Partial<NoteDraft>;
  return (
    typeof draft.content === "string" &&
    typeof draft.baseline === "string" &&
    typeof draft.updatedAt === "number" &&
    typeof draft.composing === "boolean" &&
    (draft.noteId === null || typeof draft.noteId === "number")
  );
}

/** Persist a draft without dropping the original timestamp when nothing changed. */
export function writeDraft(draft: Omit<NoteDraft, "updatedAt">): void {
  const current = readDraft();
  const unchanged =
    current &&
    current.content === draft.content &&
    current.noteId === draft.noteId &&
    current.composing === draft.composing &&
    current.baseline === draft.baseline;
  if (unchanged) return;

  const value: NoteDraft = { ...draft, updatedAt: Date.now() };
  noteDraft.set(value);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // The in-memory draft still protects this session.
  }
}

export function clearDraft(): void {
  noteDraft.set(null);
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing else to clear.
  }
}

export function isDirty(draft: NoteDraft | null): boolean {
  return !!draft && draft.content.trim() !== draft.baseline.trim();
}

/**
 * One-line capture text on Home. Kept separate from the note editor draft so
 * switching tabs or an Android back gesture cannot discard a half-typed entry.
 */
const CAPTURE_KEY = "kurobar.capture-draft.v1";

export const captureDraft = writable<string>(readCaptureDraft());

function readCaptureDraft(): string {
  if (typeof localStorage === "undefined") return "";
  try {
    const raw = localStorage.getItem(CAPTURE_KEY);
    if (!raw) return "";
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return "";
    const value = parsed as { content?: unknown; updatedAt?: unknown };
    if (typeof value.content !== "string" || !value.content.trim()) return "";
    if (typeof value.updatedAt !== "number") return "";
    if (Date.now() - value.updatedAt > MAX_AGE_MS) return "";
    return value.content;
  } catch {
    return "";
  }
}

export function writeCaptureDraft(content: string): void {
  if (!content.trim()) {
    clearCaptureDraft();
    return;
  }
  if (readCaptureDraft() === content) return;
  captureDraft.set(content);
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(
      CAPTURE_KEY,
      JSON.stringify({ content, updatedAt: Date.now() })
    );
  } catch {
    // The in-memory store still protects this session.
  }
}

export function clearCaptureDraft(): void {
  captureDraft.set("");
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(CAPTURE_KEY);
  } catch {
    // Nothing else to clear.
  }
}
