<script lang="ts">
  import { onMount, tick } from "svelte";
  import Icon from "./Icon.svelte";
  import VectorBot from "./VectorBot.svelte";
  import kurobarMark from "../assets/kurobar-mark.svg";
  import {
    permissionState,
    requestNotificationPermission,
    type NotificationPermission,
  } from "../notifications";

  interface Props {
    onDone: () => void;
    onPair: () => void;
  }

  let { onDone, onPair }: Props = $props();
  let permission = $state<NotificationPermission>("prompt");
  let permissionBusy = $state(false);
  let permissionStatusEl = $state<HTMLSpanElement | null>(null);
  let permissionButton = $state<HTMLButtonElement | null>(null);
  let sheetEl = $state<HTMLDivElement | null>(null);
  let titleEl = $state<HTMLHeadingElement | null>(null);
  let previousFocus: HTMLElement | null = null;
  let permissionStatus = $derived(
    permission === "granted"
      ? "Notifications enabled"
      : permission === "blocked"
        ? "Notifications are blocked."
        : ""
  );

  $effect(() => {
    void permissionState().then((state) => (permission = state));
  });

  function focusableItems(): HTMLElement[] {
    if (!sheetEl) return [];
    return Array.from(
      sheetEl.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => element.offsetParent !== null);
  }

  onMount(() => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const shell = document.querySelector<HTMLElement>(".shell");
    const previousOverflow = document.body.style.overflow;
    shell?.setAttribute("inert", "");
    shell?.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "hidden";
    void tick().then(() => titleEl?.focus());

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onDone();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusableItems();
      if (items.length === 0) {
        event.preventDefault();
        titleEl?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const activeEl =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (event.shiftKey) {
        if (
          !activeEl ||
          activeEl === first ||
          activeEl === titleEl ||
          !sheetEl?.contains(activeEl)
        ) {
          event.preventDefault();
          last.focus();
        }
      } else if (!activeEl || activeEl === last || !sheetEl?.contains(activeEl)) {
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
      previousFocus?.focus?.();
    };
  });

  async function enableNotifications() {
    permissionBusy = true;
    permission = await requestNotificationPermission();
    permissionBusy = false;
    await tick();
    if (permission === "granted" || permission === "blocked") {
      permissionStatusEl?.focus();
    } else {
      permissionButton?.focus();
    }
  }

  async function checkNotifications() {
    permissionBusy = true;
    permission = await permissionState();
    permissionBusy = false;
    await tick();
    if (permission === "granted" || permission === "blocked") {
      permissionStatusEl?.focus();
    } else {
      permissionButton?.focus();
    }
  }
</script>

<div
  class="onboarding"
  role="dialog"
  aria-modal="true"
  aria-labelledby="onboarding-title"
  bind:this={sheetEl}
>
  <div class="onboarding-inner">
    <div class="onboarding-top">
      <div class="top-row">
        <div class="brand-lockup">
          <img class="mark" src={kurobarMark} alt="" width="24" height="24" aria-hidden="true" />
          <span class="wordmark">kurobar</span>
        </div>
        <button class="skip" type="button" onclick={onDone}>
          Skip
        </button>
      </div>

      <div class="hero-stage">
        <VectorBot size={92} />
        <div class="hero-shadow" aria-hidden="true"></div>
      </div>

      <h1 id="onboarding-title" bind:this={titleEl} tabindex="-1">
        Capture now.<br />Continue on desktop.
      </h1>
      <p class="lede">
        Notes and reminders save here first, then sync privately to your
        desktop.
      </p>

      <div class="steps">
        <div class="step">
          <span class="step-icon"><Icon name="notes" size={18} /></span>
          <div>
            <strong class="step-title">Works offline</strong>
            <p class="step-copy">Everything works offline. Your notes and reminders are encrypted before they leave this phone.</p>
          </div>
        </div>
        <div class="step">
          <span class="step-icon"><Icon name="link" size={18} /></span>
          <div>
            <strong class="step-title">Pair with your desktop</strong>
            <p class="step-copy">Scan the QR code from Hub → Devices &amp; Sync.</p>
          </div>
        </div>
        <div class="step">
          <span class="step-icon"><Icon name="bell" size={18} /></span>
          <div>
            <strong class="step-title">Reminders that reach you</strong>
            <p class="step-copy">Notifications can alert you even when the app is closed.</p>
            <div class="permission-area">
              <span
                class="permission-status"
                class:enabled={permission === "granted"}
                role="status"
                aria-live="polite"
                aria-atomic="true"
                tabindex="-1"
                bind:this={permissionStatusEl}
              >{permissionStatus}</span>
              {#if permission === "blocked"}
                <button
                  class="btn permission"
                  bind:this={permissionButton}
                  type="button"
                  onclick={checkNotifications}
                  disabled={permissionBusy}
                >
                  {permissionBusy ? "Checking…" : "Check again"}
                </button>
                <p class="permission-note">
                  Allow notifications in Android Settings → Apps → KuroBar →
                  Notifications.
                </p>
              {:else if permission !== "granted"}
                <button
                  class="btn permission"
                  bind:this={permissionButton}
                  type="button"
                  onclick={enableNotifications}
                  disabled={permissionBusy}
                >
                  {permissionBusy ? "Asking…" : "Enable notifications"}
                </button>
              {/if}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="onboarding-bottom">
      <button class="btn btn-primary pair-button" type="button" onclick={onPair}>
        Pair with desktop
      </button>
      <p class="fine">
        You can pair later from Settings. Your notes stay on this phone until
        you do.
      </p>
    </div>
  </div>
</div>

<style>
  .onboarding {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: flex;
    justify-content: center;
    padding: calc(16px + env(safe-area-inset-top)) 20px
      calc(16px + env(safe-area-inset-bottom));
    background: var(--surface);
    overflow-y: auto;
  }

  .onboarding-inner {
    width: min(100%, 400px);
    min-height: 100%;
    display: flex;
    flex-direction: column;
  }

  .top-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 44px;
  }

  .brand-lockup {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .mark {
    width: 24px;
    height: 24px;
    display: block;
    flex: none;
  }

  .wordmark {
    font-size: 1rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: var(--ink);
  }

  .hero-stage {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 20px;
  }

  .hero-shadow {
    width: 76px;
    height: 8px;
    margin-top: 8px;
    border-radius: 999px;
    background: rgba(17, 17, 17, 0.08);
  }

  .skip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    min-height: 44px;
    border: 0;
    background: transparent;
    color: var(--soft);
    font-size: 0.875rem;
    font-weight: 600;
    padding: 0 6px;
    cursor: pointer;
  }

  .skip:hover {
    color: var(--ink);
  }

  h1 {
    margin: 18px 0 8px;
    font-size: 1.75rem;
    line-height: 1.08;
    letter-spacing: -0.04em;
    font-weight: 800;
    text-align: center;
    text-wrap: balance;
    outline: none;
  }

  .lede {
    margin: 0 auto;
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.45;
    max-width: 34ch;
    text-align: center;
    text-wrap: pretty;
  }

  .steps {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 22px 0 0;
  }

  .step {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 14px;
    border-radius: 18px;
    background: var(--bg);
  }

  .step-icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--surface);
    display: grid;
    place-items: center;
    color: var(--ink);
    flex: none;
  }

  .step-title {
    display: block;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .step-copy {
    margin: 3px 0 0;
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.45;
    text-wrap: pretty;
  }

  .permission-area {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    min-height: 44px;
  }

  .permission-status {
    color: var(--muted);
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.4;
    border-radius: 4px;
    outline: none;
  }

  .permission-status:empty {
    display: none;
  }

  .permission-status:focus {
    outline: 2px solid var(--signal);
    outline-offset: 2px;
  }

  .permission-status.enabled {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: var(--green);
  }

  .permission {
    margin-top: 0;
    min-height: 44px;
    padding: 0 12px;
    font-size: 0.875rem;
  }

  .permission-note {
    margin: 2px 0 0;
    color: var(--signal);
    font-size: 0.8125rem;
    line-height: 1.45;
  }

  .onboarding-bottom {
    margin-top: auto;
    padding-top: 32px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .pair-button {
    width: 100%;
    height: 48px;
    font-size: 0.9375rem;
  }

  .fine {
    margin: 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.45;
    text-align: center;
    text-wrap: pretty;
  }

  @media (max-height: 700px) {
    .onboarding {
      padding-top: calc(10px + env(safe-area-inset-top));
      padding-bottom: calc(10px + env(safe-area-inset-bottom));
    }

    .top-row {
      min-height: 40px;
    }

    h1 {
      margin: 14px 0 8px;
      font-size: 1.75rem;
    }

    .lede {
      font-size: 0.875rem;
      line-height: 1.45;
    }

    .steps {
      gap: 12px;
      margin-top: 16px;
    }

    .onboarding-bottom {
      padding-top: 16px;
      gap: 8px;
    }
  }
</style>
