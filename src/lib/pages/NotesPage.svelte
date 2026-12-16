<script lang="ts">
  import { onMount } from "svelte";
  import { get } from "svelte/store";
  import { pushState } from "$app/navigation";
  import { page } from "$app/state";
  import Icon from "../components/Icon.svelte";
  import type { NoteItem } from "../types";
  import { addNote, deleteNote, listNotes, updateNote } from "../api";
  import { firstLine, formatRelative, plural } from "../format";
  import { dataVersion } from "../sync";
  import { now } from "../clock";
  import { clearDraft, isDirty, noteDraft, writeDraft } from "../drafts";
  import { humanizeError, type ErrorContext } from "../errors";
  import Notice from "../components/Notice.svelte";

  interface Props {
    focusNoteId?: number | null;
  }

  let { focusNoteId = null }: Props = $props();

  // A draft survives tab switches, the back gesture, and cold starts.
  const initial = get(noteDraft);
  let focusHandled = false;

  let notes = $state<NoteItem[]>([]);
  let query = $state("");
  let selectedId = $state<number | null>(initial?.noteId ?? null);
  let text = $state(initial?.content ?? "");
  let baseline = $state(initial?.baseline ?? "");
  let editing = $state(!!initial);
  let composing = $state(initial?.composing ?? false);
  let restored = $state(!!initial);
  let error = $state("");
  let errorContext = $state<ErrorContext>("notes");
  let loading = $state(true);
  let saving = $state(false);
  let confirmDelete = $state(false);
  let pending = $state<
    null | { kind: "new" } | { kind: "open"; note: NoteItem }
  >(null);
  let keepButton = $state<HTMLButtonElement | null>(null);

  let filtered = $derived(
    notes.filter((note) =>
      note.content.toLowerCase().includes(query.trim().toLowerCase())
    )
  );
  let selected = $derived(notes.find((note) => note.id === selectedId) ?? null);
  let draftPreview = $derived($noteDraft);
  let unsavedDraft = $derived(isDirty(draftPreview));
  let dirty = $derived(editing && text.trim() !== baseline.trim());
  let friendly = $derived(
    error ? humanizeError(error, errorContext) : null
  );

  async function load(preserve?: number | null) {
    try {
      notes = await listNotes();
      if (!focusHandled && focusNoteId != null) {
        focusHandled = true;
        if (!editing) {
          const targetNote = notes.find((note) => note.id === focusNoteId);
          if (targetNote) {
            error = "";
            beginOpen(targetNote);
            return;
          }
        }
      }
      const target = preserve !== undefined ? preserve : selectedId;
      if (editing) {
        // Keep the open editor intact; only drop a note that vanished remotely.
        if (selectedId !== null && !notes.some((note) => note.id === selectedId)) {
          selectedId = null;
          composing = true;
          confirmDelete = false;
        }
      } else {
        selectedId =
          target !== null && notes.some((note) => note.id === target)
            ? target
            : notes[0]?.id ?? null;
        text = notes.find((note) => note.id === selectedId)?.content ?? "";
        baseline = text;
      }
      error = "";
    } catch (err) {
      errorContext = "notesLoad";
      error = err instanceof Error ? err.message : String(err);
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if ($dataVersion >= 0) void load();
  });

  // Persist on every edit; clearing when the text matches the saved body.
  $effect(() => {
    if (!editing) return;
    if (!text.trim() || text.trim() === baseline.trim()) {
      if (get(noteDraft)) clearDraft();
      return;
    }
    writeDraft({ noteId: selectedId, composing, baseline, content: text });
  });

  let pushed = false;

  function pushEditorHistory() {
    if (pushed) return;
    try {
      if ((page.state as { kbNoteEditor?: boolean } | null)?.kbNoteEditor) {
        pushed = true;
        return;
      }
      pushState("", { kbNoteEditor: true });
      pushed = true;
    } catch {
      pushed = false;
    }
  }

  function closeEditor() {
    editing = false;
    composing = false;
    restored = false;
    pending = null;
    confirmDelete = false;
    error = "";
    if (pushed) {
      pushed = false;
      // Drop the guard entry so back does not need a second press later.
      history.back();
    }
  }

  onMount(() => {
    if (editing) pushEditorHistory();
    const onPop = () => {
      if (!editing) return;
      // Back closes the editor; the draft stays recoverable in the list.
      pushed = false;
      editing = false;
      composing = false;
      restored = false;
      pending = null;
      confirmDelete = false;
      error = "";
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  });

  function beginOpen(note: NoteItem) {
    selectedId = note.id;
    text = note.content;
    baseline = note.content;
    editing = true;
    composing = false;
    restored = false;
    pending = null;
    confirmDelete = false;
    error = "";
    pushEditorHistory();
  }

  function beginNew() {
    selectedId = null;
    text = "";
    baseline = "";
    editing = true;
    composing = true;
    restored = false;
    pending = null;
    confirmDelete = false;
    error = "";
    pushEditorHistory();
  }

  function open(note: NoteItem) {
    const draft = get(noteDraft);
    if (
      isDirty(draft) &&
      draft?.noteId === note.id &&
      !draft.composing
    ) {
      resumeDraft();
      return;
    }
    if ((editing && dirty) || isDirty(draft)) {
      pending = { kind: "open", note };
      return;
    }
    beginOpen(note);
  }

  function startNew() {
    if (dirty || unsavedDraft) {
      pending = { kind: "new" };
      return;
    }
    beginNew();
  }

  function keepEditing() {
    pending = null;
  }

  $effect(() => {
    if (pending) keepButton?.focus();
  });

  function discardPending() {
    const action = pending;
    pending = null;
    confirmDelete = false;
    clearDraft();
    if (action?.kind === "open") beginOpen(action.note);
    else if (action?.kind === "new") beginNew();
  }

  function resumeDraft() {
    const draft = get(noteDraft);
    if (!draft) return;
    selectedId = draft.noteId;
    text = draft.content;
    baseline = draft.baseline;
    composing = draft.composing;
    editing = true;
    restored = true;
    pending = null;
    confirmDelete = false;
    error = "";
    pushEditorHistory();
  }

  function discardDraft() {
    clearDraft();
  }

  function cancel() {
    clearDraft();
    closeEditor();
  }

  async function save() {
    const value = text.trim();
    if (!value) {
      errorContext = "notes";
      error = "Note cannot be empty.";
      return;
    }
    saving = true;
    errorContext = "notes";
    error = "";
    try {
      if (composing) {
        const created = await addNote(value);
        clearDraft();
        closeEditor();
        await load(created.id);
      } else if (selected) {
        await updateNote(selected.id, value);
        clearDraft();
        closeEditor();
        await load(selected.id);
      } else {
        error = "This note is still loading. Try again in a moment.";
      }
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      saving = false;
    }
  }

  function remove() {
    if (!selected) return;
    confirmDelete = true;
  }

  async function removeConfirmed() {
    if (!selected) return;
    saving = true;
    errorContext = "notesDelete";
    error = "";
    try {
      await deleteNote(selected.id);
      confirmDelete = false;
      clearDraft();
      closeEditor();
      await load(null);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      saving = false;
    }
  }
</script>

<div class="page-head">
  <div>
    <h1 class="page-title">Notes</h1>
    <p class="page-desc">{plural(notes.length, "note")} on this phone</p>
  </div>
  <button class="btn btn-primary" type="button" onclick={startNew}>
    <Icon name="plus" size={14} /> New note
  </button>
</div>

{#if friendly && !editing}
  <div class="page-notice">
    <Notice
      title={friendly.title}
      detail={friendly.detail}
      raw={friendly.raw}
      actionLabel={friendly.action === "retry" ? "Try again" : undefined}
      onaction={friendly.action === "retry" ? () => load() : undefined}
    />
  </div>
{/if}

{#if pending}
  <section class="card confirm" aria-live="assertive">
    <div class="confirm-title">Unsaved changes</div>
    <p class="confirm-copy">
      {#if pending.kind === "open"}
        “{firstLine(text, 48)}” hasn’t been saved. Opening “{firstLine(pending.note.content, 48)}” will discard it.
      {:else}
        “{firstLine(text, 48)}” hasn’t been saved. Starting a new note will discard it.
      {/if}
    </p>
    <div class="editor-actions">
      <button class="btn" type="button" onclick={keepEditing} bind:this={keepButton}>
        Keep editing
      </button>
      <button class="btn btn-ghost danger" type="button" onclick={discardPending}>
        {pending.kind === "new" ? "Discard and start new" : "Discard and open note"}
      </button>
    </div>
  </section>
{/if}

{#if loading}
  <div class="empty">Loading notes…</div>
{:else if editing}
  <section class="card editor">
    <div class="editor-head">
      <div class="editor-flags">
        <span class="badge">{composing ? "new note" : "editing"}</span>
        {#if restored}<span class="badge amber">draft restored</span>{/if}
      </div>
      {#if selected}<time>{formatRelative(selected.updated_at, $now)}</time>{/if}
    </div>
    <textarea
      class="note-input"
      bind:value={text}
      placeholder="Write a note…"
      aria-label="Note content"
    ></textarea>
    {#if friendly}
      <Notice
        title={friendly.title}
        detail={friendly.detail}
        raw={friendly.raw}
      />
    {/if}
    {#if confirmDelete}
      <section class="confirm delete-confirm" aria-live="assertive">
        <div class="confirm-title">Delete this note?</div>
        <p class="confirm-copy">
          “{firstLine(text, 48)}” will be removed from this phone and any synced
          devices. This can’t be undone.
        </p>
        <div class="editor-actions">
          <button class="btn btn-ghost danger" type="button" onclick={removeConfirmed} disabled={saving}>
            Delete note
          </button>
          <button class="btn" type="button" onclick={() => (confirmDelete = false)} disabled={saving}>
            Keep note
          </button>
        </div>
      </section>
    {/if}
    <div class="editor-actions">
      <button class="btn btn-ghost" type="button" onclick={cancel} disabled={saving}>
        Cancel
      </button>
      {#if selected && !composing && !confirmDelete}
        <button class="btn btn-ghost danger" type="button" onclick={remove} disabled={saving}>
          <Icon name="trash" size={15} /> Delete
        </button>
      {/if}
      <button class="btn btn-primary grow" type="button" onclick={save} disabled={saving}>
        {saving ? "Saving…" : "Save note"}
      </button>
    </div>
  </section>
{:else}
  {#if draftPreview && unsavedDraft}
    <div class="draft card">
      <div class="draft-main">
        <span class="draft-tag">Draft</span>
        <div class="note-copy">
          <div class="note-title">{firstLine(draftPreview.content, 48)}</div>
          <div class="note-meta">
            Not saved yet · {formatRelative(Math.floor(draftPreview.updatedAt / 1000), $now)}
          </div>
        </div>
      </div>
      <div class="draft-actions">
        <button class="btn btn-ghost" type="button" onclick={discardDraft}>
          Discard
        </button>
        <button class="btn btn-primary" type="button" onclick={resumeDraft}>
          Resume
        </button>
      </div>
    </div>
  {/if}

  <div class="search">
    <input
      class="input"
      bind:value={query}
      placeholder="Search notes"
      aria-label="Search notes"
    />
  </div>

  {#if filtered.length === 0}
    <div class="card empty">
      {notes.length === 0
        ? "No notes yet. Tap New note to start."
        : "No matches. Try a different search."}
    </div>
  {:else}
    <div class="note-rows">
      {#each filtered as note (note.id)}
        <button class="note-row" type="button" onclick={() => open(note)}>
          <span class="note-text">{firstLine(note.content)}</span>
          <time>{formatRelative(note.updated_at, $now)}</time>
          <span class="chevron" aria-hidden="true"><Icon name="chevron" size={18} /></span>
        </button>
      {/each}
    </div>
  {/if}
{/if}

<style>
  .editor {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .editor-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .editor-flags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .editor-head time {
    color: var(--muted);
    font-size: 0.75rem;
    flex: none;
  }

  .note-input {
    width: 100%;
    min-height: 260px;
    resize: vertical;
    border-radius: var(--radius-control);
    border: 1px solid var(--control-line);
    background: var(--surface-input);
    color: var(--ink);
    padding: 13px;
    font-size: 1rem;
    line-height: 1.6;
    outline: none;
  }

  .note-input:focus {
    border-color: var(--signal);
    box-shadow: 0 0 0 3px var(--focus-halo);
  }

  .editor-actions {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .editor-actions .grow {
    flex: 1;
  }

  .danger {
    color: var(--red);
  }

  .confirm {
    margin-bottom: var(--space-3);
    border-color: var(--signal-line);
    background: var(--signal-soft);
  }

  .page-notice {
    margin-bottom: var(--space-3);
  }

  .confirm-title {
    font-size: 0.875rem;
    font-weight: 700;
  }

  .confirm-copy {
    margin: 4px 0 0;
    color: var(--soft);
    font-size: 0.8125rem;
    line-height: 1.5;
  }

  .confirm .editor-actions {
    margin-top: 11px;
    flex-wrap: wrap;
  }

  .editor > .confirm {
    margin-bottom: 0;
  }

  .delete-confirm {
    border-color: var(--danger-line);
    background: var(--danger-soft);
  }

  .draft {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--space-3);
    border-color: var(--signal-line);
    background: var(--signal-soft);
  }

  .draft-main {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    min-width: 0;
  }

  .draft-tag {
    flex: none;
    border: 1px solid var(--signal-line);
    background: var(--signal-soft);
    color: var(--signal);
    border-radius: var(--radius-badge);
    padding: 3px 7px;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .draft-actions {
    display: flex;
    gap: 6px;
    flex: none;
  }

  .draft-actions .btn {
    padding: 0 14px;
    font-size: 0.875rem;
  }

  .search {
    margin-bottom: var(--space-3);
  }

  .note-rows {
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--line);
  }

  .note-row {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 48px;
    padding: 0 2px;
    border: 0;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 0.875rem;
    text-align: left;
    cursor: pointer;
  }

  .note-row:hover {
    background: var(--surface-hover);
  }

  .note-text {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    line-height: 1.35;
  }

  .note-row time {
    color: var(--muted);
    font-size: 0.8125rem;
    white-space: nowrap;
    flex: none;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }

  .note-copy {
    min-width: 0;
  }

  .note-title {
    font-size: 0.875rem;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .note-meta {
    color: var(--muted);
    font-size: 0.8125rem;
    margin-top: 3px;
  }

  .chevron {
    display: inline-flex;
    color: var(--muted);
    flex: none;
  }
</style>
