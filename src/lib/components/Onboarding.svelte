<script lang="ts">
  import Icon from "./Icon.svelte";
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

  $effect(() => {
    void permissionState().then((state) => (permission = state));
  });

  async function enableNotifications() {
    permissionBusy = true;
    permission = await requestNotificationPermission();
    permissionBusy = false;
  }

  async function checkNotifications() {
    permissionBusy = true;
    permission = await permissionState();
    permissionBusy = false;
  }
</script>

<div class="onboarding" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
  <div class="glow" aria-hidden="true"></div>
  <div class="sheet">
    <button class="skip" type="button" onclick={onDone} aria-label="Skip welcome">
      Skip
    </button>

    <div class="mark" aria-hidden="true">
      <span class="mark-core"></span>
    </div>
    <div class="eyebrow">WELCOME TO KUROBAR</div>
    <h1 id="onboarding-title">Your notch,<br />pocket-sized.</h1>
    <p class="lede">
      Notes and reminders land here first, then sync to your desktop through
      your own encrypted relay.
    </p>

    <div class="steps">
      <div class="step">
        <span class="step-mark"><Icon name="notes" size={15} /></span>
        <div>
          <strong class="step-title">Local-first by default</strong>
          <p class="step-copy">Everything works offline. The relay only ever sees ciphertext.</p>
        </div>
      </div>
      <div class="step">
        <span class="step-mark"><Icon name="settings" size={15} /></span>
        <div>
          <strong class="step-title">Pair with your desktop</strong>
          <p class="step-copy">Paste a pairing link from Hub → Devices &amp; Sync.</p>
        </div>
      </div>
      <div class="step">
        <span class="step-mark"><Icon name="bell" size={15} /></span>
        <div>
          <strong class="step-title">Reminders that show up</strong>
          <p class="step-copy">Local notifications can alert you while the app is closed.</p>
          {#if permission === "granted"}
            <span class="enabled">Notifications enabled</span>
          {:else if permission === "blocked"}
            <button
              class="permission"
              type="button"
              onclick={checkNotifications}
              disabled={permissionBusy}
            >
              {permissionBusy ? "Checking…" : "Check again"}
            </button>
            <p class="permission-note">
              Blocked. Allow notifications in Android Settings → Apps → KuroBar →
              Notifications.
            </p>
          {:else}
            <button
              class="permission"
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

    <div class="actions">
      <button class="primary" type="button" onclick={onPair}>
        Pair with desktop
      </button>
      <button class="secondary" type="button" onclick={onDone}>
        Explore first
      </button>
    </div>
    <p class="fine">You can pair later from Settings. Nothing is uploaded by default.</p>
  </div>
</div>

<style>
  .onboarding {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: calc(12px + env(safe-area-inset-top)) 12px
      calc(16px + env(safe-area-inset-bottom));
    background: rgba(4, 5, 9, 0.94);
    backdrop-filter: blur(18px);
    overflow-y: auto;
  }

  .glow {
    position: absolute;
    inset: -20% -30% auto;
    height: 60%;
    background:
      radial-gradient(60% 50% at 50% 40%, rgba(140, 124, 255, 0.32), transparent 70%),
      radial-gradient(40% 40% at 80% 10%, rgba(49, 200, 255, 0.18), transparent 70%);
    pointer-events: none;
  }

  .sheet {
    position: relative;
    width: min(100%, 480px);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 24px;
    background: linear-gradient(180deg, rgba(29, 27, 46, 0.96), rgba(11, 12, 18, 0.98));
    box-shadow: 0 30px 90px rgba(0, 0, 0, 0.55);
    padding: 22px 18px 16px;
    margin: 0 auto;
  }

  .skip {
    position: absolute;
    top: 8px;
    right: 8px;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    border: 0;
    background: transparent;
    color: var(--muted);
    font-size: 0.875rem;
    font-weight: 700;
    padding: 0 8px;
    cursor: pointer;
  }

  .mark {
    width: 40px;
    height: 40px;
    border-radius: 13px;
    display: grid;
    place-items: center;
    margin-bottom: 12px;
    background:
      radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.92), transparent 30%),
      linear-gradient(145deg, #9a8cff, #31c8ff);
    box-shadow: 0 0 34px rgba(109, 93, 252, 0.55);
  }

  .mark-core {
    width: 14px;
    height: 14px;
    border-radius: 5px;
    background: rgba(7, 8, 11, 0.82);
  }

  h1 {
    margin: 6px 0 8px;
    font-size: 1.875rem;
    line-height: 0.98;
    letter-spacing: -0.045em;
  }

  .lede {
    margin: 0;
    color: var(--soft);
    font-size: 0.8125rem;
    line-height: 1.5;
  }

  .steps {
    display: flex;
    flex-direction: column;
    margin: 16px 0 8px;
  }

  .step {
    display: flex;
    align-items: flex-start;
    margin-bottom: 11px;
  }

  .step-mark {
    width: 32px;
    height: 32px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 10px;
    border: 1px solid rgba(140, 124, 255, 0.28);
    background: rgba(140, 124, 255, 0.1);
    color: #b9afff;
    margin-right: 12px;
  }

  .step-title {
    display: block;
    font-size: 0.8125rem;
    margin-top: 1px;
  }

  .step-copy {
    margin: 3px 0 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.45;
  }

  .permission {
    margin-top: 7px;
    min-height: 44px;
    border: 1px solid rgba(140, 124, 255, 0.35);
    border-radius: 11px;
    background: rgba(140, 124, 255, 0.12);
    color: #cfc8ff;
    font-size: 0.8125rem;
    font-weight: 700;
    padding: 0 12px;
    cursor: pointer;
  }

  .permission:disabled {
    opacity: 0.55;
  }

  .permission-note {
    margin: 6px 0 0;
    color: var(--amber);
    font-size: 0.8125rem;
    line-height: 1.45;
  }

  .enabled {
    display: inline-block;
    margin-top: 6px;
    color: var(--green);
    font-size: 0.75rem;
    font-weight: 700;
  }

  .actions {
    display: flex;
    flex-direction: column;
  }

  .primary,
  .secondary {
    height: 46px;
    border-radius: 13px;
    font-size: 0.875rem;
    font-weight: 800;
    cursor: pointer;
  }

  .primary {
    border: 0;
    background: var(--primary-grad);
    color: #fff;
    box-shadow: 0 12px 30px rgba(109, 93, 252, 0.35);
  }

  .secondary {
    border: 1px solid var(--line);
    background: transparent;
    color: var(--soft);
    margin-top: 9px;
  }

  .fine {
    margin: 10px 0 0;
    color: var(--muted);
    font-size: 0.75rem;
    line-height: 1.4;
    text-align: center;
  }
</style>
