<script lang="ts">
  import { onMount } from "svelte";
  import {
    ensureNotificationPermission,
    permissionState,
    scheduleTestNotification,
    type NotificationPermission,
  } from "../notifications";
  import { listNotes, listReminders } from "../api";

  let permission = $state<NotificationPermission>("prompt");
  let noteCount = $state(0);
  let reminderCount = $state(0);
  let message = $state("");
  let error = $state("");
  let busy = $state(false);

  async function load() {
    permission = await permissionState();
    try {
      [noteCount, reminderCount] = await Promise.all([
        listNotes().then((notes) => notes.length),
        listReminders().then((items) => items.length),
      ]);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
  }

  onMount(() => {
    void load();
  });

  async function enable() {
    const granted = await ensureNotificationPermission();
    permission = granted ? "granted" : "denied";
    message = granted ? "Notifications enabled" : "";
  }

  async function test() {
    busy = true;
    error = "";
    message = "";
    try {
      await scheduleTestNotification(10);
      message = "Test notification scheduled in 10 seconds. Close the app to verify.";
      permission = "granted";
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }
</script>

<div class="page-head">
  <div>
    <div class="eyebrow">LOCAL</div>
    <h1 class="page-title">Settings</h1>
    <p class="page-desc">This device, its data, and what comes next.</p>
  </div>
</div>

{#if error}
  <div class="error">{error}</div>
{/if}

<section class="card section">
  <div class="section-head">
    <div>
      <div class="section-title">Notifications</div>
      <div class="section-hint">Reminders can alert you while the app is closed.</div>
    </div>
    <span class="badge" class:green={permission === "granted"}>
      {permission === "granted" ? "enabled" : permission === "denied" ? "blocked" : "off"}
    </span>
  </div>
  <div class="row actions">
    {#if permission !== "granted"}
      <button class="btn btn-primary" type="button" onclick={enable}>Enable notifications</button>
    {/if}
    <button class="btn" type="button" onclick={test} disabled={busy}>
      {busy ? "Scheduling…" : "Test in 10s"}
    </button>
  </div>
  {#if message}<p class="saved">{message}</p>{/if}
</section>

<section class="card section">
  <div class="section-head">
    <div>
      <div class="section-title">Local data</div>
      <div class="section-hint">Stored in SQLite on this device. No account required.</div>
    </div>
    <span class="badge green">on device</span>
  </div>
  <div class="stats">
    <div>
      <div class="stat-value">{noteCount}</div>
      <div class="stat-label">notes</div>
    </div>
    <div>
      <div class="stat-value">{reminderCount}</div>
      <div class="stat-label">reminders</div>
    </div>
    <div>
      <div class="stat-value">0600</div>
      <div class="stat-label">sync keys later</div>
    </div>
  </div>
</section>

<section class="card section">
  <div class="section-head">
    <div>
      <div class="section-title">Devices & sync</div>
      <div class="section-hint">
        Pairing with your desktop and the encrypted relay arrives in the next update.
      </div>
    </div>
    <span class="badge">not paired</span>
  </div>
  <div class="placeholder">
    <div class="placeholder-orb"></div>
    <p>
      For now this phone is a standalone capture surface. When pairing lands, your
      notes and reminders will follow you between the notch and this app.
    </p>
  </div>
</section>

<section class="card section">
  <div class="section-head">
    <div>
      <div class="section-title">About</div>
      <div class="section-hint">KuroBar Mobile · iteration 4 shell</div>
    </div>
    <span class="badge">v0.1</span>
  </div>
  <p class="about">
    Built with Tauri v2, Svelte 5, and the shared KuroBar SQLite store. The notch
    live mirror and remote media controls are planned after sync.
  </p>
</section>

<style>
  .section {
    margin-bottom: 10px;
  }

  .section-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .section-title {
    font-size: 14px;
    font-weight: 700;
  }

  .section-hint {
    color: var(--muted);
    font-size: 11px;
    line-height: 1.45;
    margin-top: 3px;
    max-width: 34ch;
  }

  .actions {
    margin-top: 13px;
  }

  .saved {
    margin: 10px 0 0;
    color: var(--green);
    font-size: 11px;
    line-height: 1.5;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-top: 14px;
  }

  .stats > div {
    border: 1px solid var(--line);
    background: rgba(0, 0, 0, 0.16);
    border-radius: 12px;
    padding: 11px;
  }

  .stat-value {
    font-size: 19px;
    font-weight: 800;
    letter-spacing: -0.03em;
  }

  .stat-label {
    color: var(--muted);
    font-size: 10px;
    margin-top: 2px;
  }

  .placeholder {
    margin-top: 13px;
    border: 1px dashed rgba(255, 255, 255, 0.14);
    border-radius: 13px;
    padding: 14px;
    display: flex;
    gap: 11px;
    align-items: flex-start;
  }

  .placeholder-orb {
    width: 30px;
    height: 30px;
    border-radius: 999px;
    background:
      radial-gradient(circle at 35% 30%, #c6bcff, #6d5dfc 45%, transparent 70%),
      rgba(109, 93, 252, 0.2);
    box-shadow: 0 0 24px rgba(109, 93, 252, 0.4);
    flex: none;
  }

  .placeholder p,
  .about {
    margin: 0;
    color: var(--muted);
    font-size: 11px;
    line-height: 1.55;
  }

  .about {
    margin-top: 11px;
  }
</style>
