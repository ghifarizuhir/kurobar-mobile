<script lang="ts">
  import Icon from "../components/Icon.svelte";
  import type { NoteItem, ParsedReminder, ReminderItem } from "../types";
  import { addNote, addReminder, listNotes, listReminders, notchCommand, previewReminder } from "../api";
  import { firstLine, formatClock, formatRelative } from "../format";
  import { resyncReminders } from "../notifications";
  import { dataVersion, syncStatus } from "../sync";
  import { remoteStatus } from "../remote";
  import { humanizeError } from "../errors";
  import Notice from "../components/Notice.svelte";

  interface Props {
    onNavigate: (tab: "notes" | "reminders" | "settings") => void;
  }

  let { onNavigate }: Props = $props();

  let notes = $state<NoteItem[]>([]);
  let reminders = $state<ReminderItem[]>([]);
  let input = $state("");
  let busy = $state(false);
  let loadError = $state("");
  let captureError = $state("");
  let liveError = $state("");
  let saved = $state("");
  let loading = $state(true);
  let verdict = $state<"idle" | "checking" | "reminder" | "note">("idle");
  let preview = $state<ParsedReminder | null>(null);
  let previewRequest = 0;
  let liveOpen = $state(false);
  let syncLabel = $derived(
    $syncStatus.paired ? ($syncStatus.connected ? "synced" : "paired") : "local"
  );

  let loadFriendly = $derived(loadError ? humanizeError(loadError, "notes") : null);
  let captureFriendly = $derived(
    captureError ? humanizeError(captureError, "capture") : null
  );
  let liveFriendly = $derived(liveError ? humanizeError(liveError, "sync") : null);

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

  let clock = $state(Date.now());
  $effect(() => {
    const timer = setInterval(() => (clock = Date.now()), 1000);
    return () => clearInterval(timer);
  });

  let live = $derived($remoteStatus);
  let liveStale = $derived(live ? Math.floor(clock / 1000) - live.updated_at > 8 : true);
  let livePosition = $derived.by(() => {
    if (!live?.media.has_media) return 0;
    const elapsed = live.media.playing
      ? Math.max(0, Math.floor(clock / 1000) - live.updated_at)
      : 0;
    const position = live.media.position_secs + elapsed;
    return live.media.duration_secs > 0
      ? Math.min(live.media.duration_secs, position)
      : position;
  });
  let liveProgress = $derived(
    live && live.media.duration_secs > 0
      ? Math.min(100, (livePosition / live.media.duration_secs) * 100)
      : 0
  );

  function formatDuration(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return `${minutes}:${rest.toString().padStart(2, "0")}`;
  }

  async function command(action: string, options?: { percent?: number }) {
    liveError = "";
    try {
      await notchCommand(action, options);
    } catch (err) {
      liveError = err instanceof Error ? err.message : String(err);
    }
  }

  function previewVolume(event: Event) {
    const percent = Number((event.currentTarget as HTMLInputElement).value);
    remoteStatus.update((current) =>
      current
        ? { ...current, volume: { ...current.volume, percent, muted: false } }
        : current
    );
  }

  async function commitVolume(event: Event) {
    const percent = Number((event.currentTarget as HTMLInputElement).value);
    await command("set_volume", { percent });
  }

  async function load() {
    try {
      [notes, reminders] = await Promise.all([listNotes(), listReminders()]);
      loadError = "";
    } catch (err) {
      loadError = err instanceof Error ? err.message : String(err);
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if ($dataVersion >= 0) void load();
  });

  // Classify while typing so the button never commits to something the user
  // cannot see. The request id drops out-of-order previews.
  $effect(() => {
    const value = input.trim();
    const request = ++previewRequest;
    preview = null;
    if (!value) {
      verdict = "idle";
      return;
    }
    // A new line invalidates the previous save confirmation.
    saved = "";
    verdict = "checking";
    const timer = setTimeout(async () => {
      try {
        const parsed = await previewReminder(value);
        if (request !== previewRequest) return;
        preview = parsed;
        verdict = "reminder";
      } catch (err) {
        if (request !== previewRequest) return;
        const message = err instanceof Error ? err.message : String(err);
        if (isParserMessage(message)) {
          verdict = "note";
          return;
        }
        verdict = "idle";
        captureError = message;
      }
    }, 220);
    return () => clearTimeout(timer);
  });

  let submitLabel = $derived(
    verdict === "reminder" ? "Add reminder" : verdict === "note" ? "Add note" : "Add"
  );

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
    captureError = "";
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
      captureError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function quickAddNote() {
    const value = input.trim();
    if (!value || busy) return;
    busy = true;
    captureError = "";
    try {
      await addNote(value);
      input = "";
      saved = "Saved as a note";
      await load();
    } catch (err) {
      captureError = err instanceof Error ? err.message : String(err);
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
  <span class="badge" class:green={!loadError} class:amber={!!loadError}>
    {loadError ? "needs a retry" : "on device"}
  </span>
</div>

{#if loadFriendly}
  <div class="page-notice">
    <Notice
      title={loadFriendly.title}
      detail={loadFriendly.detail}
      raw={loadFriendly.raw}
      actionLabel={loadFriendly.action === "retry" ? "Try again" : undefined}
      onaction={loadFriendly.action === "retry" ? () => load() : undefined}
    />
  </div>
{/if}

<form class="card capture" onsubmit={capture}>
  <div class="capture-head">
    <span class="capture-mark"><Icon name="plus" size={15} /></span>
    <div>
      <div class="capture-title">One line in.</div>
      <div class="capture-hint">
        “20m laundry” becomes a reminder. Anything else becomes a note.
      </div>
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
      {busy ? "…" : submitLabel}
    </button>
  </div>
  {#if input.trim()}
    <div class="verdict" aria-live="polite">
      <div class="verdict-row">
        {#if verdict === "checking"}
          <span class="verdict-text">
            <Icon name="clock" size={13} /> Checking for a time…
          </span>
        {:else if verdict === "reminder" && preview}
          <span class="verdict-text reminder">
            <Icon name="clock" size={13} /> Reminder · {preview.formatted_due}
          </span>
          <button class="text-action" type="button" onclick={quickAddNote} disabled={busy}>
            Save as note instead
          </button>
        {:else if verdict === "note"}
          <span class="verdict-text">
            <Icon name="notes" size={13} /> No time found — this will be a note.
          </span>
        {:else}
          <span class="verdict-text">Couldn’t check this one.</span>
        {/if}
      </div>
      {#if verdict === "note"}
        <p class="verdict-hint">
          Add a time like “20m” or “14:30” to make it a reminder.
        </p>
      {/if}
    </div>
  {/if}
  {#if saved}<p class="saved">{saved}</p>{/if}
  {#if captureFriendly}
    <Notice
      title={captureFriendly.title}
      detail={captureFriendly.detail}
      raw={captureFriendly.raw}
    />
  {/if}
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
    <span class="metric-value">{loading ? "…" : syncLabel}</span>
    <span class="metric-label">sync</span>
  </button>
</section>

{#if nextReminder}
  <section class="card next-card">
    <div class="card-head">
      <div>
        <div class="eyebrow">NEXT REMINDER</div>
        <div class="card-title">Don’t miss it</div>
      </div>
      <span class="badge" class:amber={nextReminder.status === "due"}>
        {nextReminder.status === "due" ? "due" : "scheduled"}
      </span>
    </div>
    <button class="next-reminder" type="button" onclick={() => onNavigate("reminders")}>
      <span class="clock"><Icon name="clock" size={18} /></span>
      <span class="next-copy">
        <span class="next-title">{nextReminder.title}</span>
        <span class="next-meta">
          {formatClock(nextReminder.due_at)} · {formatRelative(nextReminder.due_at)}
        </span>
      </span>
      <span class="next-chevron" aria-hidden="true">›</span>
    </button>
  </section>
{:else}
  <section class="card next-empty">
    <span class="badge">clear</span>
    <p>No active reminders. Add one above.</p>
  </section>
{/if}

<section class="card live-card" class:offline={liveStale}>
  <div class="card-head">
    <div>
      <div class="eyebrow">LIVE FROM DESKTOP</div>
      <div class="card-title">{live ? live.device_name : "Desktop offline"}</div>
    </div>
    <span class="badge" class:green={live && !liveStale}>
      {live ? (liveStale ? "stale" : "live") : "not connected"}
    </span>
  </div>

  {#if live}
    {#if live.media.has_media}
      <div class="live-row">
        <div class="live-row-copy">
          <div class="track-title">{live.media.title || "Unknown track"}</div>
          <div class="track-meta">
            {live.media.artist || live.media.source_app || "Media"}
          </div>
        </div>
        <button
          class="control primary compact"
          type="button"
          aria-label={live.media.playing ? "Pause desktop media" : "Play desktop media"}
          onclick={() => command("play_pause")}
          disabled={liveStale}
        >
          <Icon name={live.media.playing ? "pause" : "play"} size={20} />
        </button>
      </div>
      <button
        class="text-action live-toggle"
        type="button"
        aria-expanded={liveOpen}
        onclick={() => (liveOpen = !liveOpen)}
      >
        {liveOpen ? "Hide desktop controls" : "More desktop controls"}
      </button>
      {#if liveOpen}
        <div class="progress"><span style={`width: ${liveProgress}%`}></span></div>
        <div class="progress-meta">
          <span>{formatDuration(livePosition)}</span>
          <span>{formatDuration(live.media.duration_secs)}</span>
        </div>
        <div class="controls">
          <button
            class="control"
            type="button"
            aria-label="Previous track"
            onclick={() => command("prev")}
            disabled={liveStale}
          >
            <Icon name="prev" size={20} />
          </button>
          <button
            class="control"
            type="button"
            aria-label="Next track"
            onclick={() => command("next")}
            disabled={liveStale}
          >
            <Icon name="next" size={20} />
          </button>
        </div>

        <div class="volume">
          <button
            class="control small"
            type="button"
            aria-label={live.volume.muted ? "Unmute desktop" : "Mute desktop"}
            onclick={() => command("toggle_mute")}
            disabled={liveStale}
          >
            <Icon name={live.volume.muted ? "volume_off" : "volume"} size={18} />
          </button>
          <input
            class="volume-range"
            type="range"
            min="0"
            max="100"
            value={live.volume.percent}
            oninput={previewVolume}
            onchange={commitVolume}
            disabled={liveStale}
            aria-label="Desktop volume"
          />
          <span class="volume-value">
            {live.volume.muted ? "muted" : `${live.volume.percent}%`}
          </span>
        </div>
      {/if}
    {:else}
      <p class="live-empty">Nothing playing on the desktop.</p>
    {/if}

    {#if liveStale}
      <p class="live-hint">
        Last update {formatRelative(live.updated_at)}. Commands may fail until the desktop is back.
      </p>
    {/if}
  {:else}
    <p class="live-hint">
      Open KuroBar on your desktop. Status appears here when both devices share a relay.
    </p>
  {/if}

  {#if liveFriendly}
    <div class="live-notice">
      <Notice
        title={liveFriendly.title}
        detail={liveFriendly.detail}
        raw={liveFriendly.raw}
      />
    </div>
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
          <button class="note-link" type="button" onclick={() => onNavigate("notes")}>
            <span>{firstLine(note.content)}</span>
            <time>{formatRelative(note.updated_at)}</time>
          </button>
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
    font-size: 0.875rem;
    font-weight: 700;
  }

  .capture-hint {
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.45;
    margin-top: 2px;
  }

  .verdict {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .verdict-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    min-width: 0;
  }

  .verdict-text {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--muted);
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.4;
  }

  .verdict-text.reminder {
    color: #cfc8ff;
  }

  .verdict-hint {
    margin: 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.45;
  }

  .text-action {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    border: 0;
    background: transparent;
    color: #b9afff;
    font-size: 0.8125rem;
    font-weight: 700;
    padding: 0;
    cursor: pointer;
  }

  .saved {
    margin: 0;
    color: var(--green);
    font-size: 0.8125rem;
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
    font-size: 1.25rem;
    font-weight: 800;
    letter-spacing: -0.03em;
  }

  .metric-label {
    color: var(--muted);
    font-size: 0.75rem;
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
    font-size: 0.9375rem;
    font-weight: 700;
    margin-top: 3px;
  }

  .next-reminder {
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    padding: 11px;
    border-radius: 13px;
    background: rgba(0, 0, 0, 0.18);
    border: 1px solid var(--line);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .next-chevron {
    color: var(--muted);
    font-size: 1.25rem;
    line-height: 1;
    flex: none;
  }

  .next-empty {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 13px 16px;
  }

  .next-empty p {
    margin: 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.45;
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
    font-size: 0.875rem;
    font-weight: 700;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
    line-height: 1.35;
  }

  .next-copy {
    min-width: 0;
    flex: 1;
  }

  .next-meta {
    display: block;
    color: var(--muted);
    font-size: 0.8125rem;
    margin-top: 2px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
    border-radius: 11px;
    background: rgba(0, 0, 0, 0.16);
    border: 1px solid var(--line);
  }

  .note-link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    min-height: 44px;
    padding: 9px 11px;
    border: 0;
    border-radius: inherit;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 0.8125rem;
    text-align: left;
    cursor: pointer;
  }

  .note-link > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .note-link time {
    color: var(--muted);
    font-size: 0.75rem;
    white-space: nowrap;
    flex: none;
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
    font-size: 0.8125rem;
    line-height: 1.5;
    max-width: 32ch;
  }

  .sync-action {
    height: 44px;
    padding: 0 14px;
    font-size: 0.875rem;
    flex: none;
  }

  .live-card {
    margin-bottom: 10px;
  }

  .live-card.offline {
    border-color: rgba(255, 207, 112, 0.22);
  }

  .page-notice {
    margin-bottom: 10px;
  }

  .live-notice {
    margin-top: 11px;
  }

  .live-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 12px;
  }

  .live-row-copy {
    min-width: 0;
    flex: 1;
  }

  .live-toggle {
    margin-top: 2px;
  }

  .track-title {
    font-size: 0.9375rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .track-meta {
    color: var(--muted);
    font-size: 0.8125rem;
    margin-top: 2px;
  }

  .progress {
    height: 4px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    margin-top: 12px;
    overflow: hidden;
  }

  .progress span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, #8c7cff, #31c8ff);
    transition: width 0.25s linear;
  }

  .progress-meta {
    display: flex;
    justify-content: space-between;
    color: var(--muted);
    font-size: 0.75rem;
    margin-top: 5px;
  }

  .controls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    margin-top: 10px;
  }

  .control {
    width: 44px;
    height: 44px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--surface-strong);
    color: var(--soft);
    display: grid;
    place-items: center;
    cursor: pointer;
  }

  .control.primary {
    width: 54px;
    height: 54px;
    background: var(--primary-grad);
    border-color: transparent;
    color: #fff;
    box-shadow: 0 8px 24px rgba(109, 93, 252, 0.35);
  }

  .control.small {
    width: 44px;
    height: 44px;
  }

  .control.compact {
    width: 48px;
    height: 48px;
    flex: none;
    box-shadow: 0 8px 24px rgba(101, 85, 230, 0.3);
  }

  .control:disabled {
    opacity: 0.45;
  }

  .volume {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 12px;
  }

  .volume-range {
    flex: 1;
    height: 44px;
    accent-color: #8c7cff;
  }

  .volume-value {
    color: var(--muted);
    font-size: 0.8125rem;
    min-width: 40px;
    text-align: right;
  }

  .live-empty {
    margin: 12px 0 0;
    color: var(--muted);
    font-size: 0.8125rem;
  }

  .live-hint {
    margin: 10px 0 0;
    color: var(--muted);
    font-size: 0.75rem;
    line-height: 1.5;
  }
</style>
