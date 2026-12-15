<script lang="ts">
  import { onMount } from "svelte";
  import Icon from "../lib/components/Icon.svelte";
  import Onboarding from "../lib/components/Onboarding.svelte";
  import kurobarMark from "../lib/assets/kurobar-mark.svg";
  import HomePage from "../lib/pages/HomePage.svelte";
  import NotesPage from "../lib/pages/NotesPage.svelte";
  import RemindersPage from "../lib/pages/RemindersPage.svelte";
  import SettingsPage from "../lib/pages/SettingsPage.svelte";
  import {
    refreshSyncStatus,
    startSyncBridge,
    syncBadgeLabel,
    syncState,
    syncStatus,
  } from "../lib/sync";
  import { startRemoteBridge } from "../lib/remote";

  type Tab = "home" | "notes" | "reminders" | "settings";

  const tabs: Array<{ id: Tab; label: string; icon: "home" | "notes" | "bell" | "settings" }> = [
    { id: "home", label: "Home", icon: "home" },
    { id: "notes", label: "Notes", icon: "notes" },
    { id: "reminders", label: "Reminders", icon: "bell" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];

  let active = $state<Tab>("home");
  let showOnboarding = $state(false);
  let autoScanPairing = $state(false);
  let notesTarget = $state<number | null>(null);
  let syncKind = $derived(syncState($syncStatus));
  let syncLabel = $derived(syncBadgeLabel(syncKind));
  const ONBOARDING_KEY = "kurobar.onboarded.v1";

  $effect(() => {
    void startSyncBridge();
    void startRemoteBridge();
  });

  onMount(() => {
    void (async () => {
      await startSyncBridge();
      const status = await refreshSyncStatus();
      let seen = false;
      try {
        seen = localStorage.getItem(ONBOARDING_KEY) === "1";
      } catch {
        // Storage can be unavailable in restricted WebViews.
      }
      if (!seen && !(status?.paired ?? $syncStatus.paired)) {
        showOnboarding = true;
      }
    })();
  });

  function finishOnboarding() {
    try {
      localStorage.setItem(ONBOARDING_KEY, "1");
    } catch {
      // The welcome can reappear when storage is unavailable.
    }
    showOnboarding = false;
  }

  function pairFromOnboarding() {
    autoScanPairing = true;
    finishOnboarding();
    navigate("settings");
  }

  function navigate(tab: Tab, noteId?: number) {
    notesTarget = tab === "notes" && noteId != null ? noteId : null;
    active = tab;
  }
</script>

<svelte:head>
  <title>KuroBar</title>
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1, viewport-fit=cover"
  />
  <meta name="theme-color" content="#08090a" />
</svelte:head>

<div class="shell">
  <header class="topbar">
    <div class="brand">
      <img class="brand-mark" src={kurobarMark} alt="" width="28" height="28" aria-hidden="true" />
      <span>kurobar</span>
    </div>
    <button
      type="button"
      class="sync-status"
      class:ok={syncKind === "synced"}
      class:warn={syncKind === "offline" || syncKind === "pending" || syncKind === "revoked"}
      aria-label={`Sync status: ${syncLabel}. Open sync settings`}
      onclick={() => navigate("settings")}
    >
      <span class="sync-dot" aria-hidden="true"></span>
      <span aria-live="polite">{syncLabel}</span>
    </button>
  </header>

  <main class="content">
    {#if active === "home"}
      <HomePage onNavigate={(tab, noteId) => navigate(tab, noteId)} />
    {:else if active === "notes"}
      <NotesPage focusNoteId={notesTarget} />
    {:else if active === "reminders"}
      <RemindersPage />
    {:else}
      <SettingsPage
        autoScan={autoScanPairing}
        onAutoScanConsumed={() => (autoScanPairing = false)}
      />
    {/if}
  </main>

  <nav class="tabbar" aria-label="Main navigation">
    {#each tabs as tab (tab.id)}
      <button
        type="button"
        class="tab"
        class:active={active === tab.id}
        aria-current={active === tab.id ? "page" : undefined}
        onclick={() => navigate(tab.id)}
      >
        <span class="tab-icon"><Icon name={tab.icon} size={20} /></span>
        <span class="tab-label">{tab.label}</span>
      </button>
    {/each}
  </nav>
</div>

{#if showOnboarding}
  <Onboarding onDone={finishOnboarding} onPair={pairFromOnboarding} />
{/if}

<style>
  .shell {
    width: min(100%, 560px);
    min-height: 100dvh;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: calc(2px + env(safe-area-inset-top)) 16px 2px;
    min-height: 48px;
    background: var(--bg);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.875rem;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .brand-mark {
    width: 28px;
    height: 28px;
    display: block;
    flex: none;
  }

  .sync-status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    margin: 0;
    padding: 0 0 0 6px;
    border: 0;
    background: transparent;
    color: var(--muted);
    font-size: 0.8125rem;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
  }

  .sync-status:hover {
    color: var(--ink);
  }

  .sync-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: var(--muted);
    flex: none;
  }

  .sync-status.ok {
    color: var(--soft);
  }

  .sync-status.ok .sync-dot {
    background: var(--green);
  }

  .sync-status.warn {
    color: var(--soft);
  }

  .sync-status.warn .sync-dot {
    background: var(--signal);
  }

  .content {
    flex: 1;
    padding: 4px 16px calc(var(--tabbar-height) + 10px);
  }

  .tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
    width: min(100%, 560px);
    height: var(--tabbar-height);
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4px;
    padding: 8px 12px calc(8px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line);
    background: var(--bg);
  }

  .tab {
    height: 54px;
    border: 0;
    border-radius: var(--radius-control);
    background: transparent;
    color: var(--muted);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    cursor: pointer;
  }

  .tab:hover {
    color: var(--soft);
  }

  .tab-icon {
    display: grid;
    place-items: center;
  }

  .tab-label {
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.01em;
  }

  .tab.active {
    color: var(--ink);
    background: var(--surface-active);
  }

  .tab.active .tab-icon {
    color: var(--ink);
  }
</style>
