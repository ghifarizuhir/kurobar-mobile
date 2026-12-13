<script lang="ts">
  import Icon from "../components/Icon.svelte";
  import type { NoteItem } from "../types";
  import { addNote, deleteNote, listNotes, updateNote } from "../api";
  import { firstLine, formatRelative } from "../format";
  import { dataVersion } from "../sync";

  let notes = $state<NoteItem[]>([]);
  let query = $state("");
  let selectedId = $state<number | null>(null);
  let draft = $state("");
  let editing = $state(false);
  let composing = $state(false);
  let error = $state("");
  let loading = $state(true);
  let saving = $state(false);

  let filtered = $derived(
    notes.filter((note) =>
      note.content.toLowerCase().includes(query.trim().toLowerCase())
    )
  );
  let selected = $derived(notes.find((note) => note.id === selectedId) ?? null);

  async function load(preserve?: number | null) {
    try {
      notes = await listNotes();
      const target = preserve !== undefined ? preserve : selectedId;
      if (target && notes.some((note) => note.id === target)) {
        selectedId = target;
      } else {
        selectedId = notes[0]?.id ?? null;
      }
      const current = notes.find((note) => note.id === selectedId);
      if (!editing && !composing) draft = current?.content ?? "";
      error = "";
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if ($dataVersion >= 0) void load();
  });

  function open(note: NoteItem) {
    selectedId = note.id;
    draft = note.content;
    editing = true;
    composing = false;
    error = "";
  }

  function startNew() {
    selectedId = null;
    draft = "";
    editing = true;
    composing = true;
    error = "";
  }

  function cancel() {
    editing = false;
    composing = false;
    error = "";
    draft = selected?.content ?? "";
  }

  async function save() {
    const value = draft.trim();
    if (!value) {
      error = "Note cannot be empty.";
      return;
    }
    saving = true;
    error = "";
    try {
      if (composing) {
        const created = await addNote(value);
        editing = false;
        composing = false;
        await load(created.id);
      } else if (selected) {
        await updateNote(selected.id, value);
        editing = false;
        await load(selected.id);
      }
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      saving = false;
    }
  }

  async function remove() {
    if (!selected) return;
    if (!confirm("Delete this note?")) return;
    saving = true;
    try {
      await deleteNote(selected.id);
      editing = false;
      selectingAfterDelete();
      await load(null);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      saving = false;
    }
  }

  function selectingAfterDelete() {
    selectedId = null;
    composing = false;
  }
</script>

<div class="page-head">
  <div>
    <div class="eyebrow">CAPTURE</div>
    <h1 class="page-title">Notes</h1>
    <p class="page-desc">{notes.length} saved on this device</p>
  </div>
  <button class="btn btn-primary" type="button" onclick={startNew}>
    <Icon name="plus" size={14} /> New
  </button>
</div>

{#if error}
  <div class="error">{error}</div>
{/if}

{#if loading}
  <div class="empty">Loading notes…</div>
{:else if editing}
  <section class="card editor">
    <div class="editor-head">
      <span class="badge">{composing ? "new note" : "editing"}</span>
      {#if selected}<time>{formatRelative(selected.updated_at)}</time>{/if}
    </div>
    <textarea
      class="note-input"
      bind:value={draft}
      placeholder="Write something worth keeping…"
      aria-label="Note content"
    ></textarea>
    <div class="editor-actions">
      <button class="btn btn-ghost" type="button" onclick={cancel} disabled={saving}>
        Cancel
      </button>
      {#if selected && !composing}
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
      {notes.length === 0 ? "No notes yet. Add your first one." : "No matches."}
    </div>
  {:else}
    <div class="note-rows">
      {#each filtered as note (note.id)}
        <button class="note-row card" type="button" onclick={() => open(note)}>
          <div class="note-copy">
            <div class="note-title">{firstLine(note.content, 72)}</div>
            <div class="note-meta">
              {formatRelative(note.updated_at)} · {note.content.length} chars
            </div>
          </div>
          <span class="chevron">›</span>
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
  }

  .editor-head time {
    color: var(--muted);
    font-size: 10px;
  }

  .note-input {
    width: 100%;
    min-height: 260px;
    resize: vertical;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: rgba(0, 0, 0, 0.24);
    color: var(--ink);
    padding: 13px;
    font-size: 15px;
    line-height: 1.6;
    outline: none;
  }

  .note-input:focus {
    border-color: rgba(155, 140, 255, 0.7);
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

  .search {
    margin-bottom: 10px;
  }

  .note-rows {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .note-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    text-align: left;
    color: var(--ink);
    cursor: pointer;
    padding: 13px 14px;
  }

  .note-copy {
    min-width: 0;
  }

  .note-title {
    font-size: 14px;
    font-weight: 650;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .note-meta {
    color: var(--muted);
    font-size: 10px;
    margin-top: 3px;
  }

  .chevron {
    color: var(--muted);
    font-size: 22px;
    line-height: 1;
    flex: none;
  }
</style>
