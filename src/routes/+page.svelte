<script lang="ts">
  import { onMount } from "svelte";
  import Icon from "../lib/components/Icon.svelte";
  import Onboarding from "../lib/components/Onboarding.svelte";
  import HomePage from "../lib/pages/HomePage.svelte";
  import NotesPage from "../lib/pages/NotesPage.svelte";
  import RemindersPage from "../lib/pages/RemindersPage.svelte";
  import SettingsPage from "../lib/pages/SettingsPage.svelte";
  import { refreshSyncStatus, startSyncBridge, syncStatus } from "../lib/sync";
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
  let revoked = $derived(
    ($syncStatus.error ?? "").toLowerCase().includes("revoked")
  );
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
    finishOnboarding();
    active = "settings";
  }
</script>

<svelte:head>
  <title>KuroBar</title>
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1, viewport-fit=cover"
  />
  <meta name="theme-color" content="#07080b" />
</svelte:head>

<div class="shell">
  <header class="topbar">
    <div class="brand">
      <span class="brand-mark" aria-hidden="true"></span>
      <span>kurobar</span>
    </div>
    <span class="badge" class:green={$syncStatus.connected && !revoked} class:amber={revoked}>
      {revoked
        ? "mobile · revoked"
        : $syncStatus.paired
          ? $syncStatus.connected
            ? "mobile · synced"
            : "mobile · paired"
          : "mobile · local"}
    </span>
  </header>

  <main class="content">
    {#if active === "home"}
      <HomePage onNavigate={(tab) => (active = tab)} />
    {:else if active === "notes"}
      <NotesPage />
    {:else if active === "reminders"}
      <RemindersPage />
    {:else}
      <SettingsPage />
    {/if}
  </main>

  <nav class="tabbar" aria-label="Main navigation">
    {#each tabs as tab (tab.id)}
      <button
        type="button"
        class="tab"
        class:active={active === tab.id}
        aria-current={active === tab.id ? "page" : undefined}
        onclick={() => (active = tab.id)}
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
    padding: calc(12px + env(safe-area-inset-top)) 16px 10px;
    background: linear-gradient(180deg, rgba(7, 8, 11, 0.94), rgba(7, 8, 11, 0.72));
    backdrop-filter: blur(16px);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.875rem;
    font-weight: 800;
    letter-spacing: -0.02em;
  }

  .brand-mark {
    width: 18px;
    height: 18px;
    border-radius: 7px;
    background:
      radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.9), transparent 28%),
      linear-gradient(145deg, #9a8cff, #31c8ff);
    box-shadow: 0 0 18px rgba(109, 93, 252, 0.55);
  }

  .content {
    flex: 1;
    padding: 6px 14px calc(96px + env(safe-area-inset-bottom));
  }

  .tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
    width: min(100%, 560px);
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4px;
    padding: 8px 10px calc(8px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line);
    background: rgba(8, 9, 13, 0.88);
    backdrop-filter: blur(18px);
  }

  .tab {
    height: 54px;
    border: 0;
    border-radius: 14px;
    background: transparent;
    color: var(--muted);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    cursor: pointer;
  }

  .tab-icon {
    display: grid;
    place-items: center;
  }

  .tab-label {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .tab.active {
    color: #d9d3ff;
    background: rgba(140, 124, 255, 0.12);
  }

  .tab.active .tab-icon {
    color: #a99cff;
    filter: drop-shadow(0 0 8px rgba(140, 124, 255, 0.5));
  }
</style>
