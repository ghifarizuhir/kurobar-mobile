<script lang="ts">
  interface Props {
    tone?: "error" | "success" | "info";
    title: string;
    detail?: string;
    raw?: string;
    actionLabel?: string;
    onaction?: () => void;
  }

  let {
    tone = "error",
    title,
    detail = "",
    raw = "",
    actionLabel,
    onaction,
  }: Props = $props();

  let open = $state(false);
</script>

<div
  class="notice {tone}"
  role={tone === "error" ? "alert" : "status"}
  aria-live={tone === "error" ? "assertive" : "polite"}
>
  <div class="notice-body">
    <div class="notice-title">{title}</div>
    {#if detail}<p class="notice-detail">{detail}</p>{/if}
    {#if raw}
      <button
        class="notice-toggle"
        type="button"
        aria-expanded={open}
        onclick={() => (open = !open)}
      >
        {open ? "Hide details" : "Details"}
      </button>
      {#if open}<pre class="notice-raw">{raw}</pre>{/if}
    {/if}
  </div>
  {#if actionLabel && onaction}
    <button class="btn notice-action" type="button" onclick={onaction}>
      {actionLabel}
    </button>
  {/if}
</div>

<style>
  .notice {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 11px 13px;
  }

  .notice-body {
    min-width: 0;
    flex: 1 1 180px;
  }

  .notice-title {
    font-size: 0.875rem;
    font-weight: 700;
    line-height: 1.35;
  }

  .notice-detail {
    margin: 3px 0 0;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--soft);
  }

  .notice-action {
    flex: none;
    padding: 0 12px;
    font-size: 0.8125rem;
  }

  .notice-toggle {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    margin-top: 1px;
    border: 0;
    background: transparent;
    padding: 0;
    color: var(--soft);
    font-size: 0.8125rem;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 2px;
    cursor: pointer;
  }

  .notice-raw {
    margin: 6px 0 0;
    padding: 8px;
    border-radius: 9px;
    background: rgba(0, 0, 0, 0.28);
    color: var(--soft);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.8125rem;
    line-height: 1.45;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .notice-toggle:focus-visible,
  .notice-action:focus-visible {
    outline: 2px solid rgba(155, 140, 255, 0.8);
    outline-offset: 2px;
  }

  .error {
    border-color: rgba(255, 92, 92, 0.35);
    background: rgba(255, 92, 92, 0.1);
  }

  .error .notice-title {
    color: #ffb4b4;
  }

  .success {
    border-color: rgba(117, 240, 176, 0.3);
    background: rgba(117, 240, 176, 0.08);
  }

  .success .notice-title {
    color: var(--green);
  }

  .info {
    border-color: rgba(255, 207, 112, 0.3);
    background: rgba(255, 207, 112, 0.07);
  }

  .info .notice-title {
    color: var(--amber);
  }
</style>
