<script lang="ts">
  import Icon from "../components/Icon.svelte";
  import type { NoteItem, ReminderItem } from "../types";
  import { addNote, addReminder, listNotes, listReminders, previewReminder } from "../api";
  import { firstLine, formatClock, formatRelative } from "../format";
  import { resyncReminders } from "../notifications";
  import { dataVersion, syncStatus } from "../sync";

  interface Props {
    onNavigate: (tab: "notes" | "reminders" | "settings") => void;
  }

  let { onNavigate }: Props = $props();

  let notes = $state<NoteItem[]>([]);
  let reminders = $state<ReminderItem[]>([]);
  let input = $state("");
  let busy = $state(false);
  let error = $state("");
  let saved = $state("");
  let loading = $state(true);

  let nextReminder = $derived(
    reminders
      .filter((reminder) => reminder.status !== "dismissed")
      .sort((a, b) => a.due_at - b.due_at)[0] ?? null
  );
  let recentNotes = $derived(notes.slice(0, 3));
  let dateLabel = $derived(
    new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric",
    })
  );

  async function load() {
    try {
      [notes, reminders] = await Promise.all([listNotes(), listReminders()]);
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

  function isParserMessage(message: string): boolean {
    return (
      message.startsWith("Format:") ||
      message.startsWith("Add a reminder title") ||
      message.startsWith("Enter a time")
    );
  }

  async function capture(event: SubmitEvent) {
    event.preventDefault();
    const value = input.trim();
    if (!value || busy) return;
    busy = true;
    error = "";
    saved = "";
    try {
      let preview;
      try {
        preview = await previewReminder(value);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (!isParserMessage(message)) throw err;
        await addNote(value);
        input = "";
        saved = "Saved as a note";
        await load();
        return;
      }
      await addReminder(value);
      input = "";
      saved = `Reminder · ${preview.formatted_due}`;
      await load();
      await resyncReminders(reminders);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function quickAddNote() {
    const value = input.trim();
    if (!value || busy) return;
    busy = true;
    error = "";
    try {
      await addNote(value);
      input = "";
      saved = "Saved as a note";
      await load();
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }
</script>

<div class="page-head">
  <div>
    <div class="eyebrow">KUROBAR MOBILE</div>
    <h1 class="page-title">Today</h1>
    <p class="page-desc">{dateLabel} · local-first</p>
  </div>
  <span class="badge green">on device</span>
</div>

{#if error}
  <div class="error">{error}</div>
{/if}

<form class="card capture" onsubmit={capture}>
  <div class="capture-head">
    <span class="capture-mark"><Icon name="plus" size={15} /></span>
    <div>
      <div class="capture-title">One line in.</div>
      <div class="capture-hint">“20m laundry” or anything else becomes a note.</div>
    </div>
  </div>
  <div class="row">
    <input
      class="input"
      bind:value={input}
      placeholder="What’s on your mind?"
      disabled={busy}
      aria-label="Quick capture"
    />
    <button class="btn btn-primary" type="submit" disabled={busy || !input.trim()}>
      {busy ? "…" : "Add"}
    </button>
  </div>
  {#if input.trim()}
    <button class="text-action" type="button" onclick={quickAddNote} disabled={busy}>
      Save as a note instead
    </button>
  {/if}
  {#if saved}<p class="saved">{saved}</p>{/if}
</form>

<section class="metrics">
  <button class="metric card" type="button" onclick={() => onNavigate("notes")}>
    <span class="metric-value">{notes.length}</span>
    <span class="metric-label">notes</span>
  </button>
  <button class="metric card" type="button" onclick={() => onNavigate("reminders")}>
    <span class="metric-value">{reminders.length}</span>
    <span class="metric-label">reminders</span>
  </button>
  <button class="metric card" type="button" onclick={() => onNavigate("settings")}>
    <span class="metric-value">{loading ? "…" : "local"}</span>
    <span class="metric-label">data</span>
  </button>
</section>

<section class="card">
  <div class="card-head">
    <div>
      <div class="eyebrow">NEXT REMINDER</div>
      <div class="card-title">Don’t miss it</div>
    </div>
    <span class="badge" class:amber={nextReminder?.status === "due"}>
      {nextReminder ? (nextReminder.status === "due" ? "due" : "scheduled") : "clear"}
    </span>
  </div>
  {#if nextReminder}
    <div class="next-reminder">
      <span class="clock"><Icon name="clock" size={18} /></span>
      <div>
        <div class="next-title">{nextReminder.title}</div>
        <div class="next-meta">
          {formatClock(nextReminder.due_at)} · {formatRelative(nextReminder.due_at)}
        </div>
      </div>
    </div>
  {:else}
    <div class="empty">No active reminders. Add one above.</div>
  {/if}
</section>

<section class="card">
  <div class="card-head">
    <div>
      <div class="eyebrow">RECENT NOTES</div>
      <div class="card-title">Captured</div>
    </div>
    <button class="text-action" type="button" onclick={() => onNavigate("notes")}>
      View all
    </button>
  </div>
  {#if recentNotes.length === 0}
    <div class="empty">Nothing captured yet.</div>
  {:else}
    <ul class="note-list">
      {#each recentNotes as note (note.id)}
        <li>
          <span>{firstLine(note.content)}</span>
          <time>{formatRelative(note.updated_at)}</time>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="card sync-teaser">
  <div>
    <div class="eyebrow">SYNC</div>
    <div class="card-title">
      {$syncStatus.paired
        ? $syncStatus.connected
          ? "Synced with desktop"
          : "Paired · offline"
        : "Standalone for now"}
    </div>
    <p class="sync-copy">
      {#if $syncStatus.paired}
        {$syncStatus.pending_outbox} queued · {$syncStatus.last_sync_at
          ? `last sync ${formatRelative($syncStatus.last_sync_at)}`
          : "waiting for first sync"}. The relay sees only ciphertext.
      {:else}
        Pair with your desktop to carry notes and reminders between the notch and this
        app.
      {/if}
    </p>
  </div>
  <button class="btn btn-ghost sync-action" type="button" onclick={() => onNavigate("settings")}>
    {$syncStatus.paired ? "Manage" : "Pair"}
  </button>
</section>

<style>
  .capture {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .capture-head {
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }

  .capture-mark {
    width: 30px;
    height: 30px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    background: rgba(140, 124, 255, 0.14);
    color: #b9afff;
    flex: none;
  }

  .capture-title {
    font-size: 14px;
    font-weight: 700;
  }

  .capture-hint {
    color: var(--muted);
    font-size: 11px;
    line-height: 1.45;
    margin-top: 2px;
  }

  .text-action {
    align-self: flex-start;
    border: 0;
    background: transparent;
    color: #b9afff;
    font-size: 11px;
    font-weight: 700;
    padding: 0;
    cursor: pointer;
  }

  .saved {
    margin: 0;
    color: var(--green);
    font-size: 11px;
    font-weight: 600;
  }

  .metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .metric {
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    text-align: left;
    cursor: pointer;
    color: var(--ink);
  }

  .metric-value {
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.03em;
  }

  .metric-label {
    color: var(--muted);
    font-size: 10px;
    font-weight: 600;
  }

  .card-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
  }

  .card-title {
    font-size: 15px;
    font-weight: 700;
    margin-top: 3px;
  }

  .next-reminder {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 11px;
    border-radius: 13px;
    background: rgba(0, 0, 0, 0.18);
    border: 1px solid var(--line);
  }

  .clock {
    width: 34px;
    height: 34px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    background: rgba(255, 207, 112, 0.1);
    color: var(--amber);
    flex: none;
  }

  .next-title {
    font-size: 14px;
    font-weight: 700;
  }

  .next-meta {
    color: var(--muted);
    font-size: 11px;
    margin-top: 2px;
  }

  .note-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .note-list li {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font-size: 12px;
    padding: 9px 11px;
    border-radius: 11px;
    background: rgba(0, 0, 0, 0.16);
    border: 1px solid var(--line);
  }

  .note-list time {
    color: var(--muted);
    font-size: 10px;
    white-space: nowrap;
  }

  .sync-teaser {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .sync-copy {
    margin: 5px 0 0;
    color: var(--muted);
    font-size: 11px;
    line-height: 1.5;
    max-width: 32ch;
  }

  .sync-action {
    height: 34px;
    padding: 0 12px;
    font-size: 11px;
    flex: none;
  }
</style>
