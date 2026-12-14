<script lang="ts">
  import { onMount } from "svelte";
  import {
    permissionState,
    requestNotificationPermission,
    scheduleTestNotification,
    type NotificationPermission,
  } from "../notifications";
  import {
    clearCrashReports,
    crashReports,
    listNotes,
    listReminders,
    syncDevices,
    syncNow,
    syncPairCancel,
    syncPairJoin,
    syncRevokeDevice,
    syncUnpair,
  } from "../api";
  import { formatRelative } from "../format";
  import { refreshSyncStatus, syncStatus } from "../sync";
  import type { CrashReport, DeviceView, JoinStart } from "../types";
  import { humanizeError } from "../errors";
  import { now } from "../clock";
  import Notice from "../components/Notice.svelte";

  let permission = $state<NotificationPermission>("prompt");
  let noteCount = $state(0);
  let reminderCount = $state(0);
  let error = $state("");
  let syncMessage = $state("");
  let syncError = $state("");
  let notificationMessage = $state("");
  let notificationError = $state("");
  let pairError = $state("");
  let diagnosticsError = $state("");
  let busy = $state(false);

  let pairingUri = $state("");
  let joinStart = $state<JoinStart | null>(null);
  let devices = $state<DeviceView[]>([]);
  let devicesError = $state("");
  let confirmUnpair = $state(false);
  let unpairPanel = $state<HTMLDivElement | null>(null);
  let checking = $state(false);
  let reports = $state<CrashReport[]>([]);
  let diagnosticsMessage = $state("");

  let pageFriendly = $derived(error ? humanizeError(error, "notes") : null);
  let statusFriendly = $derived(
    $syncStatus.error ? humanizeError($syncStatus.error, "sync") : null
  );
  let syncFriendly = $derived(syncError ? humanizeError(syncError, "sync") : null);
  let devicesFriendly = $derived(
    devicesError ? humanizeError(devicesError, "devices") : null
  );
  let pairFriendly = $derived(pairError ? humanizeError(pairError, "pairing") : null);
  let notifFriendly = $derived(
    notificationError ? humanizeError(notificationError, "notifications") : null
  );
  let diagFriendly = $derived(
    diagnosticsError ? humanizeError(diagnosticsError, "diagnostics") : null
  );

  let sas = $derived(
    joinStart ? joinStart.sas.replace(/^(\d{3})(\d{3})$/, "$1 $2") : ""
  );
  let relayHost = $derived(
    $syncStatus.relay_url?.replace(/^https?:\/\//, "") ?? "relay"
  );
  let revoked = $derived(
    ($syncStatus.error ?? "").toLowerCase().includes("revoked")
  );
  let protection = $derived(protectionLabel($syncStatus.protection));

  function protectionLabel(value: string | null | undefined): string {
    switch (value) {
      case "android-keystore":
        return "Android Keystore";
      case "os-keyring":
        return "OS keyring";
      case "device-key-file":
        return "Device key file";
      default:
        return "Plaintext file";
    }
  }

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

  async function loadDevices() {
    if (!$syncStatus.paired) {
      devices = [];
      return;
    }
    try {
      devices = await syncDevices();
      devicesError = "";
    } catch (err) {
      devicesError = err instanceof Error ? err.message : String(err);
    }
  }

  onMount(() => {
    void load();
    void loadReports();
    void refreshSyncStatus();
  });

  async function loadReports() {
    try {
      reports = await crashReports();
      diagnosticsError = "";
    } catch (err) {
      diagnosticsError = err instanceof Error ? err.message : String(err);
    }
  }

  async function copyText(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back for WebViews where the async clipboard is unavailable.
    }
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.focus();
      area.select();
      const copied = document.execCommand("copy");
      area.remove();
      return copied;
    } catch {
      return false;
    }
  }

  async function copyLatestReport() {
    const latest = reports[0];
    if (!latest) return;
    diagnosticsMessage = (await copyText(latest.body))
      ? "Latest crash report copied"
      : "Clipboard is unavailable";
  }

  async function clearReports() {
    try {
      await clearCrashReports();
      reports = [];
      diagnosticsMessage = "Crash reports cleared";
      diagnosticsError = "";
    } catch (err) {
      diagnosticsError = err instanceof Error ? err.message : String(err);
    }
  }

  $effect(() => {
    if ($syncStatus.paired) {
      if (joinStart) joinStart = null;
      void loadDevices();
    } else {
      devices = [];
    }
  });

  $effect(() => {
    if (confirmUnpair) {
      unpairPanel?.scrollIntoView({ block: "center", behavior: "smooth" });
      unpairPanel?.focus();
    }
  });

  async function enable() {
    notificationError = "";
    notificationMessage = "";
    permission = await requestNotificationPermission();
    if (permission === "granted") {
      notificationMessage = "Notifications enabled. Reminders can now alert you.";
      await refreshSyncStatus();
    }
  }

  async function checkNotifications() {
    checking = true;
    permission = await permissionState();
    if (permission === "granted") {
      notificationMessage = "Notifications are allowed again.";
      notificationError = "";
    } else {
      notificationMessage = "";
    }
    checking = false;
  }

  async function test() {
    busy = true;
    notificationError = "";
    notificationMessage = "";
    try {
      await scheduleTestNotification(10);
      notificationMessage = "Test notification scheduled in 10 seconds. Close the app to verify.";
      permission = "granted";
    } catch (err) {
      notificationError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function pair() {
    const uri = pairingUri.trim();
    if (!uri || busy) return;
    busy = true;
    pairError = "";
    syncMessage = "";
    try {
      joinStart = await syncPairJoin(uri);
      pairingUri = "";
    } catch (err) {
      pairError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function cancelPair() {
    try {
      await syncPairCancel();
    } catch {
      // Cancelling is best-effort; clearing the local view is enough.
    }
    joinStart = null;
  }

  async function runSync() {
    busy = true;
    syncError = "";
    syncMessage = "";
    try {
      const report = await syncNow();
      await refreshSyncStatus();
      await load();
      await loadDevices();
      syncMessage = `Synced · ${report.pushed} sent · ${report.pulled} received`;
    } catch (err) {
      syncError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function revoke(device: DeviceView) {
    if (!window.confirm(`Revoke ${device.name}? It will stop syncing immediately.`)) {
      return;
    }
    busy = true;
    syncError = "";
    try {
      await syncRevokeDevice(device.id);
      await loadDevices();
    } catch (err) {
      syncError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function unpair() {
    busy = true;
    syncError = "";
    try {
      await syncUnpair();
      joinStart = null;
      devices = [];
      confirmUnpair = false;
      await refreshSyncStatus();
      syncMessage = "Unpaired. Local notes and reminders are still here. Pair again with a fresh link.";
    } catch (err) {
      syncError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  function seenLabel(value: string | null, nowMs: number): string {
    if (!value) return "never seen";
    const ts = Math.floor(new Date(value).getTime() / 1000);
    if (!Number.isFinite(ts)) return "never seen";
    return `seen ${formatRelative(ts, nowMs)}`;
  }

  function deviceLabel(device: DeviceView, nowMs: number): string {
    return `${device.platform} · ${seenLabel(device.last_seen_at, nowMs)}`;
  }
</script>

<div class="page-head">
  <div>
    <div class="eyebrow">DEVICE</div>
    <h1 class="page-title">Settings</h1>
    <p class="page-desc">This phone, its sync, and what comes next.</p>
  </div>
  <span
    class="badge"
    class:green={$syncStatus.paired && $syncStatus.connected && !revoked}
    class:amber={revoked}
  >
    {$syncStatus.paired
      ? revoked
        ? "revoked"
        : $syncStatus.connected
          ? "synced"
          : "paired"
      : "local only"}
  </span>
</div>

{#if pageFriendly}
  <div class="page-notice">
    <Notice
      title={pageFriendly.title}
      detail={pageFriendly.detail}
      raw={pageFriendly.raw}
      actionLabel={pageFriendly.action === "retry" ? "Try again" : undefined}
      onaction={pageFriendly.action === "retry" ? () => load() : undefined}
    />
  </div>
{/if}
{#if statusFriendly && !revoked}
  <div class="page-notice">
    <Notice
      title={statusFriendly.title}
      detail={statusFriendly.detail}
      raw={statusFriendly.raw}
    />
  </div>
{/if}

{#if $syncStatus.paired && revoked}
  <section class="card section revoked-card">
    <div class="section-title">This phone was revoked</div>
    <p class="section-hint">
      The desktop removed this device, so new space keys no longer reach it.
      Local notes and reminders stay. Reset pairing here, then pair again with a
      fresh link from the desktop.
    </p>
    <div class="actions">
      <button class="btn btn-primary" type="button" onclick={() => (confirmUnpair = true)} disabled={busy}>
        Reset pairing
      </button>
    </div>
  </section>
{/if}

<section class="card section">
  <div class="section-head">
    <div>
      <div class="section-title">Notifications</div>
      <div class="section-hint">Reminders can alert you while the app is closed.</div>
    </div>
    <span
      class="badge"
      class:green={permission === "granted"}
      class:amber={permission === "blocked"}
    >
      {permission === "granted"
        ? "enabled"
        : permission === "blocked"
          ? "blocked"
          : "off"}
    </span>
  </div>
  {#if permission === "blocked"}
    <p class="blocked-copy">
      Android Settings → Apps → KuroBar → Notifications → Allow. Until then
      reminders only appear while the app is open.
    </p>
  {/if}
  <div class="row actions">
    {#if permission === "blocked"}
      <button class="btn" type="button" onclick={checkNotifications} disabled={checking}>
        {checking ? "Checking…" : "Check again"}
      </button>
    {:else if permission === "prompt"}
      <button class="btn btn-primary" type="button" onclick={enable}>
        Enable notifications
      </button>
    {/if}
    <button class="btn" type="button" onclick={test} disabled={busy}>
      {busy ? "Scheduling…" : "Test in 10s"}
    </button>
  </div>
  {#if notifFriendly}
    <div class="card-notice">
      <Notice
        title={notifFriendly.title}
        detail={notifFriendly.detail}
        raw={notifFriendly.raw}
      />
    </div>
  {/if}
  {#if notificationMessage}
    <div class="card-notice">
      <Notice tone="success" title={notificationMessage} />
    </div>
  {/if}
</section>

<section class="card section">
  <div class="section-head">
    <div>
      <div class="section-title">Local data</div>
      <div class="section-hint">Stored in SQLite on this device. Sync never uploads plaintext.</div>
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
      <div class="stat-value small">{$syncStatus.paired ? "E2E" : "local"}</div>
      <div class="stat-label">sync mode</div>
    </div>
  </div>
</section>

<section class="card section">
  <div class="section-head">
    <div>
      <div class="section-title">Devices &amp; sync</div>
      <div class="section-hint">
        {#if $syncStatus.paired}
          Encrypted through {relayHost}. Notes and reminders follow your notch.
        {:else}
          Pair with your desktop through a self-hosted relay. The relay only sees
          ciphertext.
        {/if}
      </div>
    </div>
    <span class="badge" class:green={$syncStatus.paired && $syncStatus.connected}>
      {#if !$syncStatus.paired}
        not paired
      {:else if $syncStatus.connected}
        online
      {:else}
        offline
      {/if}
    </span>
  </div>

  {#if $syncStatus.paired}
    <div class="stats two">
      <div>
        <div class="stat-value">{$syncStatus.pending_outbox}</div>
        <div class="stat-label">queued</div>
      </div>
      <div>
        <div class="stat-value small">
          {$syncStatus.last_sync_at ? formatRelative($syncStatus.last_sync_at, $now) : "—"}
        </div>
        <div class="stat-label">last sync</div>
      </div>
    </div>

    <div class="rows">
      <div class="kv">
        <span>Space</span>
        <code>{$syncStatus.space_id?.slice(0, 14) ?? "—"}…</code>
      </div>
      <div class="kv">
        <span>This phone</span>
        <span>{$syncStatus.device_name ?? "Android"}</span>
      </div>
      <div class="kv">
        <span>Relay</span>
        <code>{relayHost}</code>
      </div>
      <div class="kv">
        <span>Key storage</span>
        <span>{protection}</span>
      </div>
    </div>

    <div class="actions">
      <button class="btn btn-primary" type="button" onclick={runSync} disabled={busy}>
        {busy ? "Syncing…" : "Sync now"}
      </button>
      <button class="btn" type="button" onclick={loadDevices} disabled={busy}>
        Refresh devices
      </button>
      <button class="btn btn-ghost danger" type="button" onclick={() => (confirmUnpair = true)} disabled={busy}>
        Unpair
      </button>
    </div>

    {#if confirmUnpair}
      <div
        class="recovery-warning"
        bind:this={unpairPanel}
        tabindex="-1"
      >
        <div class="warning-title">Unpair this phone?</div>
        <p class="warning-body">
          Local notes and reminders stay, but sync stops immediately. The cursor
          resets and this phone's device identity rotates. To sync again, create
          a new pairing link on the desktop.
        </p>
        <div class="actions">
          <button class="btn btn-ghost danger" type="button" onclick={unpair} disabled={busy}>
            Unpair anyway
          </button>
          <button class="btn" type="button" onclick={() => (confirmUnpair = false)} disabled={busy}>
            Cancel
          </button>
        </div>
      </div>
    {/if}

    {#if syncFriendly && !revoked}
      <div class="card-notice">
        <Notice
          title={syncFriendly.title}
          detail={syncFriendly.detail}
          raw={syncFriendly.raw}
          actionLabel={syncFriendly.action === "retry" ? "Try again" : undefined}
          onaction={syncFriendly.action === "retry" ? runSync : undefined}
        />
      </div>
    {/if}
    {#if syncMessage}
      <div class="card-notice">
        <Notice tone="success" title={syncMessage} />
      </div>
    {/if}

    {#if devicesFriendly && !revoked}
      <div class="card-notice">
        <Notice
          title={devicesFriendly.title}
          detail={devicesFriendly.detail}
          raw={devicesFriendly.raw}
          actionLabel={devicesFriendly.action === "retry" ? "Try again" : undefined}
          onaction={devicesFriendly.action === "retry" ? loadDevices : undefined}
        />
      </div>
    {/if}

    <div class="device-list">
      {#each devices as device (device.id)}
        <div class="device" class:muted={!!device.revoked_at}>
          <div class="device-main">
            <span class="device-dot" class:online={device.id === $syncStatus.device_id && $syncStatus.connected}></span>
            <div>
              <div class="device-name">
                {device.name}
                {#if device.id === $syncStatus.device_id}<span class="badge green">this phone</span>{/if}
                {#if device.revoked_at}<span class="badge amber">revoked</span>{/if}
              </div>
              <div class="device-meta">{deviceLabel(device, $now)}</div>
            </div>
          </div>
          {#if device.id !== $syncStatus.device_id && !device.revoked_at}
            <button class="btn btn-ghost btn-small" type="button" onclick={() => revoke(device)} disabled={busy}>
              Revoke
            </button>
          {/if}
        </div>
      {/each}
      {#if devices.length === 0 && !devicesError}
        <div class="empty-line">No devices loaded yet.</div>
      {/if}
    </div>
  {:else if joinStart}
    <div class="pair-wait">
      <div class="sas">{sas}</div>
      <p>
        Compare this code with the desktop, then tap <strong>Approve device</strong>
        there. Pairing expires {formatRelative(Math.floor(new Date(joinStart.expires_at).getTime() / 1000), $now)}.
      </p>
      <button class="btn" type="button" onclick={cancelPair}>Cancel pairing</button>
    </div>
  {:else}
    <div class="pair-form">
      {#if pairFriendly}
        <Notice
          title={pairFriendly.title}
          detail={pairFriendly.detail}
          raw={pairFriendly.raw}
        />
      {/if}
      <label class="field" for="pairing-uri">
        <span>Pairing link</span>
        <textarea
          id="pairing-uri"
          class="input pair-input"
          bind:value={pairingUri}
          placeholder="kurobar://pair?relay=…&pair=…&token=…"
          spellcheck="false"
          rows="3"
        ></textarea>
      </label>
      <button
        class="btn btn-primary"
        type="button"
        onclick={pair}
        disabled={busy || !pairingUri.trim()}
      >
        {busy ? "Joining…" : "Pair this phone"}
      </button>
      <p class="hint">
        On the desktop open <strong>Hub → Devices &amp; Sync</strong>, choose
        <strong>Pair a device</strong>, and copy the link.
      </p>
    </div>
  {/if}
</section>

<details class="card section advanced">
  <summary class="advanced-summary">
    <span>
      <span class="section-title">Advanced</span>
      <span class="section-hint">Recovery and crash reports</span>
    </span>
    <span class="advanced-chevron" aria-hidden="true">›</span>
  </summary>
  <div class="advanced-body">
    <div class="recovery-list">
      <div class="recovery-item">
        <strong class="recovery-title">Revoked phone</strong>
        <span class="recovery-text">New keys stop reaching this device. Only a fresh pairing link from the desktop restores sync.</span>
      </div>
      <div class="recovery-item">
        <strong class="recovery-title">Unpair</strong>
        <span class="recovery-text">Local notes and reminders stay; the sync cursor resets and the device identity rotates.</span>
      </div>
      <div class="recovery-item">
        <strong class="recovery-title">Lost device</strong>
        <span class="recovery-text">Revoke it on the desktop. The space key rotates so the old phone cannot read new data.</span>
      </div>
    </div>

    <div class="divider"></div>

    <div class="section-head">
      <div>
        <div class="section-title">Crash reports</div>
        <div class="section-hint">
          Stay on this device. They contain a message, stack, app version, and
          platform only.
        </div>
      </div>
      <span class="badge" class:amber={reports.length > 0}>{reports.length}</span>
    </div>
    {#if reports.length > 0}
      <div class="rows">
        <div class="kv">
          <span>Latest report</span>
          <span>{formatRelative(reports[0].created_at, $now)}</span>
        </div>
      </div>
    {:else}
      <p class="hint">No crashes recorded.</p>
    {/if}
    <div class="actions">
      <button class="btn" type="button" onclick={copyLatestReport} disabled={reports.length === 0}>
        Copy latest
      </button>
      <button class="btn btn-ghost danger" type="button" onclick={clearReports} disabled={reports.length === 0}>
        Clear
      </button>
    </div>
    {#if diagFriendly}
      <div class="card-notice">
        <Notice
          title={diagFriendly.title}
          detail={diagFriendly.detail}
          raw={diagFriendly.raw}
          actionLabel={diagFriendly.action === "retry" ? "Try again" : undefined}
          onaction={diagFriendly.action === "retry" ? loadReports : undefined}
        />
      </div>
    {/if}
    {#if diagnosticsMessage}
      <div class="card-notice">
        <Notice tone="success" title={diagnosticsMessage} />
      </div>
    {/if}
  </div>
</details>

<section class="card section">
  <div class="section-head">
    <div>
      <div class="section-title">About</div>
      <div class="section-hint">KuroBar Mobile · version 1.0.0</div>
    </div>
  </div>
  <p class="about">
    Built with Tauri v2, Svelte 5, and the shared KuroBar sync client. Pairing
    uses X25519 plus a 6-digit SAS; notes and reminders are sealed with
    XChaCha20-Poly1305 before they reach the relay.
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
    font-size: 0.875rem;
    font-weight: 700;
  }

  .section-hint {
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.45;
    margin-top: 3px;
    max-width: 34ch;
  }

  .actions {
    margin-top: 13px;
    flex-wrap: wrap;
  }

  .page-notice {
    margin-bottom: 10px;
  }

  .card-notice {
    margin-top: 11px;
  }

  .blocked-copy {
    margin: 11px 0 0;
    color: var(--amber);
    font-size: 0.8125rem;
    line-height: 1.5;
  }

  .revoked-card {
    border-color: rgba(255, 176, 74, 0.38);
    background: rgba(255, 176, 74, 0.07);
  }

  .recovery-warning {
    margin-top: 12px;
    border: 1px solid rgba(255, 90, 100, 0.35);
    background: rgba(255, 90, 100, 0.07);
    border-radius: 13px;
    padding: 12px;
  }

  .warning-title {
    font-size: 0.8125rem;
    font-weight: 800;
  }

  .warning-body {
    margin: 6px 0 0;
    color: var(--soft);
    font-size: 0.8125rem;
    line-height: 1.55;
  }

  .recovery-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 12px;
  }

  .recovery-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    border-left: 2px solid var(--line);
    padding-left: 10px;
    margin-bottom: 10px;
  }

  .recovery-title {
    font-size: 0.8125rem;
  }

  .recovery-text {
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.5;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-top: 14px;
  }

  .stats.two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .advanced {
    padding: 0;
  }

  .advanced-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 44px;
    padding: 14px 16px;
    cursor: pointer;
  }

  .advanced-summary .section-title {
    display: block;
  }

  .advanced-summary .section-hint {
    display: block;
    margin-top: 2px;
  }

  .advanced-chevron {
    color: var(--muted);
    font-size: 1.25rem;
    line-height: 1;
    flex: none;
    transition: transform 160ms ease;
  }

  .advanced[open] .advanced-chevron {
    transform: rotate(90deg);
  }

  .advanced-body {
    padding: 0 16px 16px;
  }

  .advanced-body .recovery-list {
    margin-top: 0;
  }

  .stats > div {
    border: 1px solid var(--line);
    background: rgba(0, 0, 0, 0.16);
    border-radius: 12px;
    padding: 11px;
    min-width: 0;
  }

  .stat-value {
    font-size: 1.1875rem;
    font-weight: 800;
    letter-spacing: -0.03em;
  }

  .stat-value.small {
    font-size: 0.875rem;
    line-height: 1.9;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .stat-label {
    color: var(--muted);
    font-size: 0.75rem;
    margin-top: 2px;
  }

  .rows {
    margin-top: 12px;
    border-top: 1px solid var(--line);
  }

  .kv {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 0;
    border-bottom: 1px solid var(--line);
    font-size: 0.8125rem;
  }

  .kv > span:first-child {
    color: var(--muted);
  }

  .kv code {
    font-size: 0.8125rem;
    color: var(--soft);
  }

  .pair-form {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 14px;
  }

  .pair-input {
    height: auto;
    padding: 10px 12px;
    font-size: 0.8125rem;
    line-height: 1.5;
    resize: none;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }

  .hint {
    margin: 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.5;
  }

  .pair-wait {
    margin-top: 14px;
    border: 1px solid rgba(140, 124, 255, 0.32);
    background: rgba(109, 93, 252, 0.09);
    border-radius: 14px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    text-align: center;
  }

  .pair-wait p {
    margin: 0;
    color: var(--soft);
    font-size: 0.8125rem;
    line-height: 1.55;
  }

  .sas {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 2rem;
    font-weight: 800;
    letter-spacing: 0.16em;
    color: #d9d3ff;
    text-shadow: 0 0 22px rgba(140, 124, 255, 0.55);
  }

  .device-list {
    margin-top: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .device {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border: 1px solid var(--line);
    border-radius: 13px;
    padding: 10px 11px;
    background: rgba(0, 0, 0, 0.16);
  }

  .device.muted {
    opacity: 0.55;
  }

  .device-main {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }

  .device-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: #596070;
    flex: none;
  }

  .device-dot.online {
    background: var(--green);
    box-shadow: 0 0 10px rgba(117, 240, 176, 0.7);
  }

  .device-name {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-size: 0.8125rem;
    font-weight: 700;
  }

  .device-name .badge {
    padding: 3px 8px;
    font-size: 0.75rem;
  }

  .device-meta {
    color: var(--muted);
    font-size: 0.75rem;
    margin-top: 2px;
  }

  .btn-small {
    height: 44px;
    padding: 0 14px;
    font-size: 0.875rem;
  }

  .danger {
    color: var(--red);
    border-color: rgba(255, 143, 143, 0.28);
  }

  .empty-line {
    color: var(--muted);
    font-size: 0.8125rem;
    text-align: center;
    padding: 6px 0;
  }

  .about {
    margin: 11px 0 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.55;
  }
</style>
