<script lang="ts">
  import { get } from "svelte/store";
  import Icon from "../components/Icon.svelte";
  import VectorBot from "../components/VectorBot.svelte";
  import type { NoteItem, ParsedReminder, ReminderItem } from "../types";
  import {
    addNote,
    addReminder,
    deleteNote,
    listNotes,
    listReminders,
    notchCommand,
    previewReminder,
  } from "../api";
  import { firstLine, formatClock, formatRelative, plural } from "../format";
  import { now } from "../clock";
  import { resyncReminders } from "../notifications";
  import { dataVersion, syncState, syncStatus } from "../sync";
  import { remoteStatus } from "../remote";
  import { humanizeError } from "../errors";
  import { captureDraft, clearCaptureDraft, writeCaptureDraft } from "../drafts";
  import Notice from "../components/Notice.svelte";

  interface Props {
    onNavigate: (tab: "notes" | "reminders" | "settings", noteId?: number) => void;
  }

  let { onNavigate }: Props = $props();

  let notes = $state<NoteItem[]>([]);
  let reminders = $state<ReminderItem[]>([]);
  let input = $state(get(captureDraft));
  let busy = $state(false);
  let loading = $state(true);
  let loadError = $state("");
  let captureError = $state("");
  let liveError = $state("");
  let saved = $state("");
  let savedUndo = $state<{ id: number; content: string } | null>(null);
  let verdict = $state<"idle" | "checking" | "reminder" | "note">("idle");
  let preview = $state<ParsedReminder | null>(null);
  let previewRequest = 0;
  let liveOpen = $state(false);
  let captureRawOpen = $state(false);
  let liveRawOpen = $state(false);
  let lastCommand = $state<{ action: string; options?: { percent?: number } } | null>(null);
  let sheetClose = $state<HTMLButtonElement | null>(null);
  let controlsSheet = $state<HTMLDivElement | null>(null);

  let loadFriendly = $derived(loadError ? humanizeError(loadError, "home") : null);
  let captureFriendly = $derived(
    captureError ? humanizeError(captureError, "capture") : null
  );
  let liveFriendly = $derived(
    liveError ? humanizeError(liveError, "controls") : null
  );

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
  let liveStale = $derived(live ? Math.floor(clock / 1000) - live.updated_at > 15 : true);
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

  let syncKind = $derived(syncState($syncStatus));
  let syncNeedsAttention = $derived(syncKind !== "synced");
  let syncTitle = $derived.by(() => {
    switch (syncKind) {
      case "revoked":
        return "This phone was removed";
      case "local":
        return "Pair with your desktop";
      case "offline":
        return "Can’t sync right now";
      case "pending":
        return "Syncing changes";
      default:
        return "Synced with desktop";
    }
  });
  let syncDetail = $derived.by(() => {
    const status = $syncStatus;
    const relative = status.last_sync_at
      ? formatRelative(status.last_sync_at, $now)
      : "";
    const waiting = status.pending_outbox;
    const last = status.last_sync_at
      ? `Last synced ${relative}.`
      : "Not synced yet.";
    switch (syncKind) {
      case "revoked":
        return "Pair again from Settings to resume sync.";
      case "local":
        return "Notes and reminders stay on this phone until you pair.";
      case "offline":
        return waiting > 0
          ? `${plural(waiting, "change")} waiting. ${last}`
          : last;
      case "pending":
        return `${plural(waiting, "change")} waiting.`;
      default:
        return status.last_sync_at
          ? `Last synced ${relative}.`
          : "Connected. Nothing waiting.";
    }
  });
  let syncActionLabel = $derived(
    syncKind === "local"
      ? "Pair"
      : syncKind === "revoked"
        ? "Pair again"
        : "Sync settings"
  );

  function formatDuration(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return `${minutes}:${rest.toString().padStart(2, "0")}`;
  }

  function formatElapsed(ts: number, nowMs: number): string {
    const past = Math.max(0, Math.floor(nowMs / 1000) - ts);
    if (past < 60) return `${past}s ago`;
    return formatRelative(ts, nowMs);
  }

  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return {
      destroy() {
        node.remove();
      },
    };
  }

  async function command(action: string, options?: { percent?: number }) {
    liveError = "";
    liveRawOpen = false;
    lastCommand = { action, options };
    try {
      await notchCommand(action, options);
    } catch (err) {
      liveError = err instanceof Error ? err.message : String(err);
    }
  }

  function retryCommand() {
    if (lastCommand) void command(lastCommand.action, lastCommand.options);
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

  $effect(() => {
    writeCaptureDraft(input);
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
    savedUndo = null;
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
    busy
      ? "Saving…"
      : verdict === "checking"
        ? "Checking…"
        : verdict === "reminder"
          ? "Add reminder"
          : verdict === "note"
            ? "Add note"
            : input.trim()
              ? "Try again"
              : "Add"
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
    captureRawOpen = false;
    saved = "";
    savedUndo = null;
    try {
      let parsed;
      try {
        parsed = await previewReminder(value);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (!isParserMessage(message)) throw err;
        const created = await addNote(value);
        input = "";
        clearCaptureDraft();
        saved = "Saved as a note";
        savedUndo = { id: created.id, content: value };
        await load();
        return;
      }
      await addReminder(value);
      input = "";
      clearCaptureDraft();
      saved = `Reminder set for ${parsed.formatted_due}`;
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
    captureRawOpen = false;
    saved = "";
    savedUndo = null;
    try {
      const created = await addNote(value);
      input = "";
      clearCaptureDraft();
      saved = "Saved as a note";
      savedUndo = { id: created.id, content: value };
      await load();
    } catch (err) {
      captureError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function undoCapture() {
    const pending = savedUndo;
    if (!pending || busy) return;
    busy = true;
    captureError = "";
    captureRawOpen = false;
    try {
      await deleteNote(pending.id);
      saved = "";
      savedUndo = null;
      input = pending.content;
      await load();
    } catch (err) {
      captureError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  function closeControls() {
    liveOpen = false;
  }

  // The desktop controls open as a modal sheet: focus stays inside, the page
  // behind is inert and scroll-locked, Escape closes, and focus returns.
  $effect(() => {
    if (!liveOpen) return;
    const shell = document.querySelector<HTMLElement>(".shell");
    const previousOverflow = document.body.style.overflow;
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    shell?.setAttribute("inert", "");
    shell?.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "hidden";
    sheetClose?.focus();

    const focusableItems = (): HTMLElement[] => {
      if (!controlsSheet) return [];
      return Array.from(
        controlsSheet.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        liveOpen = false;
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusableItems();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const activeEl =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (event.shiftKey) {
        if (!activeEl || activeEl === first || !controlsSheet?.contains(activeEl)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!activeEl || activeEl === last || !controlsSheet?.contains(activeEl)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      shell?.removeAttribute("inert");
      shell?.removeAttribute("aria-hidden");
      document.body.style.overflow = previousOverflow;
      const trigger = document.querySelector<HTMLButtonElement>(
        'button[aria-controls="desktop-controls"]'
      );
      const target =
        previousFocus && previousFocus !== document.body ? previousFocus : trigger;
      target?.focus?.();
    };
  });
</script>

<div class="page-head">
  <div>
    <h1 class="page-title">Today</h1>
    <p class="page-desc">{dateLabel}</p>
  </div>
  <div class="bot-chip" aria-hidden="true">
    <VectorBot size={36} />
  </div>
</div>

<div class="home" class:has-sync={syncNeedsAttention}>
  {#if loadFriendly}
    <Notice
      title={loadFriendly.title}
      detail={loadFriendly.detail}
      raw={loadFriendly.raw}
      actionLabel={loadFriendly.action === "retry" ? "Try again" : undefined}
      onaction={loadFriendly.action === "retry" ? () => load() : undefined}
    />
  {/if}

  <form class="capture" onsubmit={capture}>
    <div class="capture-head">
      <h2 class="capture-title">Add a note or reminder</h2>
    </div>
    <div class="row">
      <input
        class="input capture-input"
        bind:value={input}
        placeholder="“20m follow up”"
        disabled={busy}
        aria-label="Note or reminder"
      />
      <button
        class="btn btn-primary capture-submit"
        type="submit"
        disabled={busy || !input.trim() || verdict === "checking"}
      >
        {submitLabel}
      </button>
    </div>
    <div class="capture-status" role="status" aria-live="polite">
      {#if input.trim()}
        <div class="verdict-row">
          {#if verdict === "checking"}
            <span class="verdict-text">
              <Icon name="clock" size={14} />
              <span class="verdict-copy nowrap">Checking…</span>
            </span>
          {:else if verdict === "reminder" && preview}
            <span class="verdict-text reminder">
              <Icon name="clock" size={14} />
              <span class="verdict-copy nowrap">Reminder at {preview.formatted_due}</span>
            </span>
            <button class="text-action" type="button" onclick={quickAddNote} disabled={busy}>
              Save as note
            </button>
          {:else if verdict === "note"}
            <span class="verdict-text">
              <Icon name="notes" size={14} />
              <span class="verdict-copy">No time found. Saves as a note. Try “20m” to make it a reminder.</span>
            </span>
          {:else}
            <span class="verdict-text">
              <span class="verdict-copy">Couldn’t check for a time. You can still save it as a note.</span>
            </span>
            <button class="text-action" type="button" onclick={quickAddNote} disabled={busy}>
              Save as note
            </button>
          {/if}
        </div>
      {:else if saved}
        <div class="saved-row">
          <span class="saved">{saved}</span>
          {#if savedUndo}
            <button class="text-action" type="button" onclick={undoCapture} disabled={busy}>
              Undo
            </button>
          {/if}
        </div>
      {:else}
        <p class="capture-hint">Include a time for a reminder; anything else saves as a note.</p>
      {/if}
    </div>
    {#if captureFriendly}
      <div class="capture-error" role="alert">
        <div class="capture-error-head">
          <span class="capture-error-title">{captureFriendly.title}</span>
          {#if captureFriendly.raw}
            <button
              class="text-action capture-details"
              type="button"
              aria-expanded={captureRawOpen}
              onclick={() => (captureRawOpen = !captureRawOpen)}
            >
              {captureRawOpen ? "Hide details" : "Details"}
            </button>
          {/if}
        </div>
        <span class="capture-error-detail">{captureFriendly.detail}</span>
        {#if captureRawOpen}
          <pre class="capture-raw">{captureFriendly.raw}</pre>
        {/if}
      </div>
    {/if}
  </form>

  {#if syncNeedsAttention}
    <section
      class="sync-banner"
      class:warn={syncKind !== "local"}
      class:local={syncKind === "local"}
      aria-live="polite"
    >
      <div class="sync-copy">
        <h2 class="sync-title">{syncTitle}</h2>
        <p class="sync-detail">{syncDetail}</p>
      </div>
      <button
        class="btn btn-ghost sync-action"
        type="button"
        onclick={() => onNavigate("settings")}
      >
        {syncActionLabel}
      </button>
    </section>
  {/if}

  <section class="band today-band" aria-label="Today">
    {#if loading}
      <section class="next-block" aria-busy="true">
        <h2 class="section-label">Up next</h2>
        <div class="next-skeleton" aria-hidden="true">
          <span class="skeleton-line short"></span>
          <span class="skeleton-line"></span>
        </div>
        <span class="sr-only">Loading reminders…</span>
      </section>
    {:else if nextReminder}
      <section class="next-block">
        <h2 class="section-label">Up next</h2>
        <button
          class="next-surface"
          type="button"
          onclick={() => onNavigate("reminders")}
        >
          <span class="next-icon">
            <Icon name="clock" size={20} />
          </span>
          <span class="next-copy">
            <span class="next-title">{nextReminder.title}</span>
            <span class="next-meta">
              {formatClock(nextReminder.due_at)} · {formatRelative(nextReminder.due_at, $now)}
            </span>
          </span>
          {#if nextReminder.status === "due"}
            <span class="badge amber">overdue</span>
          {/if}
          <span class="next-chevron" aria-hidden="true">
            <Icon name="chevron" size={18} />
          </span>
        </button>
      </section>
    {:else}
      <section class="next-block">
        <h2 class="section-label">Up next</h2>
        <p class="empty-line">Nothing scheduled.</p>
      </section>
    {/if}

    <section class="notes-block">
      <div class="section-head">
        <h2 class="section-label">Recent notes</h2>
        <button class="text-action" type="button" onclick={() => onNavigate("notes")}>
          All notes
        </button>
      </div>
      {#if loading}
        <div class="skeleton-list" aria-hidden="true">
          <span class="skeleton-row"></span>
          <span class="skeleton-row"></span>
          <span class="skeleton-row"></span>
        </div>
        <span class="sr-only">Loading notes…</span>
      {:else if recentNotes.length === 0}
        <p class="empty-line">No notes yet.</p>
      {:else}
        <ul class="note-list">
          {#each recentNotes as note (note.id)}
            <li>
              <button
                class="note-link"
                type="button"
                onclick={() => onNavigate("notes", note.id)}
              >
                <span class="note-text">{firstLine(note.content)}</span>
                <time>{formatRelative(note.updated_at, $now)}</time>
                <span class="note-chevron" aria-hidden="true">
                  <Icon name="chevron" size={18} />
                </span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  </section>

  {#if live}
    <section class="band device-band" aria-label="Desktop">
      <div class="device-strip">
        <div class="device-main">
          <div class="device-top">
            <h2 class="device-name">{live.device_name}</h2>
            <span class="status" class:ok={!liveStale} class:warn={liveStale} aria-live="polite">
              <span class="status-dot" aria-hidden="true"></span>
              {liveStale ? "offline" : "live"}
            </span>
          </div>
          {#if live.media.has_media}
            <div class="track-title">{live.media.title || "Unknown track"}</div>
            <div class="track-meta">
              {#if liveStale}
                Updated {formatElapsed(live.updated_at, $now)} · controls unavailable
              {:else}
                {live.media.artist || live.media.source_app || "Media"}
              {/if}
            </div>
          {:else}
            <p class="device-empty">Nothing playing on the desktop.</p>
          {/if}
        </div>
        <div class="device-actions">
          {#if live.media.has_media}
            <button
              class="control compact"
              type="button"
              aria-label={live.media.playing ? "Pause desktop media" : "Play desktop media"}
              onclick={() => command("play_pause")}
              disabled={liveStale}
            >
              <Icon name={live.media.playing ? "pause" : "play"} size={20} />
            </button>
          {/if}
          <button
            class="control compact control-label"
            type="button"
            aria-label={liveOpen ? "Hide desktop controls" : "Show desktop controls"}
            aria-expanded={liveOpen}
            aria-controls="desktop-controls"
            onclick={() => (liveOpen = !liveOpen)}
          >
            <Icon name="equalizer" size={16} />
            <span>Controls</span>
          </button>
        </div>
      </div>
      {#if liveFriendly && !liveOpen}
        <Notice
          title={liveFriendly.title}
          detail={liveFriendly.detail}
          raw={liveFriendly.raw}
          actionLabel={liveFriendly.action === "retry" ? "Try again" : undefined}
          onaction={liveFriendly.action === "retry" ? retryCommand : undefined}
        />
      {/if}
    </section>
  {/if}

  {#if liveOpen && live}
    <div class="controls-layer" use:portal>
      <div class="sheet-backdrop" aria-hidden="true" onclick={closeControls}></div>
      <div
        class="controls-sheet"
        id="desktop-controls"
        bind:this={controlsSheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="desktop-controls-title"
      >
        <div class="sheet-head">
          <div class="sheet-copy">
            <div class="sheet-device">{live.device_name}</div>
            <div class="sheet-track" id="desktop-controls-title">
              {live.media.has_media ? (live.media.title || "Unknown track") : "Desktop controls"}
            </div>
            {#if live.media.has_media}
              <div class="track-meta">
                {live.media.artist || live.media.source_app || "Media"}
              </div>
            {/if}
          </div>
          <button
            class="control small"
            bind:this={sheetClose}
            type="button"
            aria-label="Close desktop controls"
            onclick={closeControls}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {#if liveFriendly}
          <div class="sheet-error" role="alert">
            <div class="sheet-error-copy">
              <span class="sheet-error-title">{liveFriendly.title}</span>
              {#if liveFriendly.detail}
                <span class="sheet-error-detail">{liveFriendly.detail}</span>
              {/if}
            </div>
            {#if liveFriendly.action === "retry"}
              <button class="btn btn-ghost sheet-retry" type="button" onclick={retryCommand}>
                Try again
              </button>
            {/if}
            {#if liveFriendly.raw}
              <button
                class="text-action sheet-details"
                type="button"
                aria-expanded={liveRawOpen}
                onclick={() => (liveRawOpen = !liveRawOpen)}
              >
                {liveRawOpen ? "Hide details" : "Details"}
              </button>
              {#if liveRawOpen}
                <pre class="capture-raw sheet-raw">{liveFriendly.raw}</pre>
              {/if}
            {/if}
          </div>
        {/if}

        {#if live.media.has_media}
          <div
            class="progress"
            role="progressbar"
            aria-label="Playback position"
            aria-valuemin={0}
            aria-valuemax={live.media.duration_secs}
            aria-valuenow={Math.round(livePosition)}
          >
            <span style={`width: ${liveProgress}%`}></span>
          </div>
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
              class="control play-main"
              type="button"
              aria-label={live.media.playing ? "Pause desktop media" : "Play desktop media"}
              onclick={() => command("play_pause")}
              disabled={liveStale}
            >
              <Icon name={live.media.playing ? "pause" : "play"} size={22} />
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
        {:else}
          <p class="device-empty sheet-empty">Nothing playing on the desktop.</p>
        {/if}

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
        {#if liveStale}
          <p class="live-hint">
            Last update {formatElapsed(live.updated_at, $now)}. Controls may not work until
            the desktop reconnects.
          </p>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .home {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .home.has-sync {
    gap: var(--space-4);
  }

  .bot-chip {
    width: 52px;
    height: 42px;
    border-radius: 16px;
    border: 1px solid var(--line);
    background: var(--surface);
    display: grid;
    place-items: center;
    flex: none;
  }

  .band {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .device-band {
    gap: var(--space-2);
  }

  .capture {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--surface);
  }

  .capture-head {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .capture-title {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: -0.015em;
  }

  .capture-status {
    display: flex;
    align-items: center;
    min-height: 44px;
  }

  .capture-hint {
    margin: 0;
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.4;
    text-wrap: pretty;
  }

  .capture-input {
    height: 46px;
  }

  .capture-submit {
    min-width: 84px;
    height: 46px;
    padding: 0 18px;
    flex: none;
  }

  .capture-error {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 2px;
    padding-top: var(--space-2);
    border-top: 1px solid var(--danger-line);
  }

  .capture-error-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .capture-error-title {
    flex: 1;
    min-width: 0;
    color: var(--red);
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .capture-error-detail {
    color: var(--soft);
    font-size: 0.8125rem;
    line-height: 1.45;
    text-wrap: pretty;
  }

  .capture-details {
    flex: none;
  }

  .capture-raw {
    margin: var(--space-1) 0 0;
    padding: var(--space-2);
    border-radius: var(--radius-badge);
    background: var(--surface-input);
    color: var(--soft);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    line-height: 1.45;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .verdict-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    flex-wrap: nowrap;
    min-width: 0;
    width: 100%;
  }

  .verdict-row .text-action {
    flex: none;
  }

  .verdict-text {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    flex: 1 1 auto;
    color: var(--muted);
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.4;
  }

  .verdict-copy {
    min-width: 0;
    text-wrap: pretty;
  }

  .verdict-copy.nowrap {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .verdict-text.reminder {
    color: var(--signal);
  }

  .text-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    min-height: 44px;
    border: 0;
    background: transparent;
    color: var(--ink);
    font-size: 0.8125rem;
    font-weight: 600;
    padding: 0;
    cursor: pointer;
  }

  .text-action:hover:not(:disabled) {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .text-action:disabled {
    color: var(--muted);
    opacity: 0.55;
    cursor: not-allowed;
  }

  .saved-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
  }

  .saved {
    margin: 0;
    color: var(--green);
    font-size: 0.875rem;
    font-weight: 600;
  }

  .section-label {
    margin: 0;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--soft);
    line-height: 1.35;
  }

  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    height: 32px;
  }

  .section-head .text-action {
    margin: -6px 0;
  }

  .next-block {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .next-surface {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    padding: var(--space-3);
    border-radius: var(--radius);
    border: 1px solid var(--line);
    background: var(--surface);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .next-surface:hover {
    background: var(--surface-hover);
    border-color: var(--line-strong);
  }

  .next-icon {
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    color: var(--muted);
    flex: none;
  }

  .next-copy {
    min-width: 0;
    flex: 1;
  }

  .next-title {
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
  }

  .next-meta {
    display: block;
    margin-top: 3px;
    color: var(--muted);
    font-size: 0.8125rem;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.01em;
  }

  .next-chevron {
    display: inline-flex;
    color: var(--muted);
    flex: none;
  }

  .empty-line {
    margin: 0;
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.5;
    padding: 4px 0;
  }

  .next-skeleton {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px 14px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--surface);
  }

  .skeleton-line {
    display: block;
    height: 11px;
    width: 62%;
    border-radius: var(--radius-badge);
    background: var(--line);
  }

  .skeleton-line.short {
    width: 36%;
  }

  .skeleton-list {
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--line);
  }

  .skeleton-row {
    display: block;
    height: 48px;
    border-bottom: 1px solid var(--line);
    background: var(--skeleton);
  }

  .notes-block {
    display: flex;
    flex-direction: column;
  }

  .note-list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--line);
  }

  .note-list li {
    border-bottom: 1px solid var(--line);
  }

  .note-link {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    min-height: 48px;
    padding: 0 var(--space-1);
    border: 0;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 0.875rem;
    text-align: left;
    cursor: pointer;
  }

  .note-link:hover {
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

  .note-link time {
    color: var(--muted);
    font-size: 0.8125rem;
    white-space: nowrap;
    flex: none;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }

  .note-chevron {
    display: inline-flex;
    color: var(--muted);
    flex: none;
  }

  .device-strip {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: 14px 14px 14px 16px;
    border: 1px solid #0b0b0d;
    border-radius: var(--radius);
    background: #0b0b0d;
    color: #ffffff;
  }

  .device-main {
    min-width: 0;
    flex: 1;
  }

  .device-top {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }

  .device-name {
    margin: 0;
    font-size: 0.75rem;
    font-weight: 700;
    color: #a1a1aa;
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .status {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.6875rem;
    font-weight: 700;
    color: #a1a1aa;
    background: #18181b;
    padding: 2px 8px;
    border-radius: 999px;
    flex: none;
  }

  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: #71717a;
  }

  .status.ok {
    color: #34d399;
  }

  .status.ok .status-dot {
    background: #34d399;
  }

  .status.warn {
    color: #ffb454;
  }

  .status.warn .status-dot {
    background: #ffb454;
  }

  .track-title {
    margin-top: 3px;
    font-size: 0.875rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.3;
  }

  .track-meta {
    color: #a1a1aa;
    font-size: 0.75rem;
    margin-top: 1px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.35;
  }

  .device-empty {
    margin: 4px 0 0;
    color: #a1a1aa;
    font-size: 0.8125rem;
    line-height: 1.4;
  }

  .sheet-empty {
    margin: 14px 0 0;
  }

  .device-actions {
    display: flex;
    gap: 8px;
    flex: none;
  }

  .control {
    width: 44px;
    height: 44px;
    border-radius: 999px;
    border: 0;
    background: #ffffff;
    color: #111111;
    display: grid;
    place-items: center;
    cursor: pointer;
  }

  .control:hover:not(:disabled) {
    background: #e4e4e7;
  }

  .control-label {
    width: auto;
    padding: 0 12px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.75rem;
    font-weight: 700;
    border-radius: 999px;
    background: #27272a;
    color: #ffffff;
  }

  .control-label:hover:not(:disabled) {
    background: #3f3f46;
  }

  .control:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .control.small,
  .control.compact {
    width: 44px;
    height: 44px;
  }

  .control.compact.control-label {
    width: auto;
  }

  .live-hint {
    margin: 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.5;
    text-wrap: pretty;
  }

  .controls-layer {
    position: relative;
    z-index: 30;
  }

  .sheet-backdrop {
    position: fixed;
    inset: 0;
    z-index: 30;
    background: var(--backdrop);
  }

  .controls-sheet {
    position: fixed;
    left: 50%;
    bottom: 0;
    transform: translateX(-50%);
    z-index: 40;
    width: min(100%, 560px);
    max-height: calc(100dvh - 24px);
    overflow-y: auto;
    padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
    border: 1px solid var(--line);
    border-bottom: 0;
    border-radius: var(--radius) var(--radius) 0 0;
    background: var(--surface);
    box-shadow: var(--shadow-sheet);
    overscroll-behavior: contain;
  }

  .controls-sheet .control {
    background: var(--surface-strong);
    color: var(--ink);
    border: 1px solid var(--line);
  }

  .controls-sheet .control:hover:not(:disabled) {
    background: var(--surface-hover-strong);
  }

  .sheet-error {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin-top: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--danger-line);
    border-radius: var(--radius-control);
    background: var(--danger-soft);
  }

  .sheet-error-copy {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    flex: 1 1 180px;
  }

  .sheet-error-title {
    color: var(--red);
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .sheet-error-detail {
    color: var(--soft);
    font-size: 0.75rem;
    line-height: 1.4;
  }

  .sheet-retry {
    height: 44px;
    padding: 0 12px;
    flex: none;
  }

  .sheet-details {
    min-height: 44px;
  }

  .sheet-raw {
    flex-basis: 100%;
  }

  .sheet-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .sheet-copy {
    min-width: 0;
    flex: 1;
  }

  .sheet-device {
    color: var(--muted);
    font-size: 0.75rem;
    font-weight: 600;
  }

  .sheet-track {
    margin-top: 2px;
    font-size: 1rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .progress {
    height: 4px;
    border-radius: 999px;
    background: var(--line);
    margin-top: 14px;
    overflow: hidden;
  }

  .progress span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--ink);
    transition: width 0.25s linear;
  }

  .progress-meta {
    display: flex;
    justify-content: space-between;
    color: var(--muted);
    font-size: 0.75rem;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    margin-top: 6px;
  }

  .controls {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    margin-top: var(--space-3);
  }

  .controls-sheet .play-main {
    width: 52px;
    height: 52px;
    background: var(--ink);
    color: #ffffff;
    border: 0;
  }

  .controls-sheet .play-main:hover:not(:disabled) {
    background: #27272a;
  }

  .volume {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-top: var(--space-3);
  }

  .volume-range {
    flex: 1;
    height: 44px;
    accent-color: var(--ink);
  }

  .volume-value {
    color: var(--muted);
    font-size: 0.8125rem;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    min-width: 44px;
    text-align: right;
  }

  .sync-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-3);
    border: 1px solid var(--line);
    border-radius: var(--radius-control);
    background: var(--surface);
  }

  .sync-banner.warn {
    border-color: var(--signal-line);
    background: var(--signal-soft);
  }

  .sync-banner.local {
    background: transparent;
  }

  .sync-copy {
    min-width: 0;
    flex: 1;
  }

  .sync-title {
    margin: 0;
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.3;
  }

  .sync-detail {
    margin: 1px 0 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.35;
    text-wrap: pretty;
  }

  .sync-action {
    flex: none;
  }

  @media (max-width: 340px) {
    .sync-banner {
      flex-wrap: wrap;
    }
  }
</style>
