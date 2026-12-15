<script lang="ts">
  let { children } = $props();
</script>

{@render children()}

<style>
  :global(:root) {
    color-scheme: dark;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    background: #08090a;
    color: #f2f4f6;
    font-synthesis: none;
    text-rendering: optimizeLegibility;
    -webkit-font-smoothing: antialiased;
    --bg: #08090a;
    --surface: #111315;
    --surface-raised: #171a1f;
    --surface-strong: #1b1e23;
    --surface-input: #0d0f12;
    --surface-hover: rgba(255, 255, 255, 0.05);
    --surface-hover-strong: #22262c;
    --surface-active: rgba(255, 255, 255, 0.07);
    /* Decorative surfaces use low-contrast hairlines; control boundaries that
       must be identifiable use --control-line (>= 3:1). */
    --line: rgba(255, 255, 255, 0.09);
    --line-strong: rgba(255, 255, 255, 0.18);
    --line-hover: rgba(255, 255, 255, 0.28);
    --skeleton: rgba(255, 255, 255, 0.025);
    --mark-border: rgba(255, 255, 255, 0.42);
    --backdrop: rgba(0, 0, 0, 0.55);
    --shadow-sheet: 0 18px 48px rgba(0, 0, 0, 0.55);
    --focus-halo: rgba(255, 180, 84, 0.16);
    --tabbar-height: calc(71px + env(safe-area-inset-bottom));
    --control-line: #626974;
    --ink: #f2f4f6;
    --muted: #9aa2af;
    --soft: #c4c9d1;
    --signal: #ffb454;
    --accent: var(--signal);
    --signal-soft: rgba(255, 180, 84, 0.11);
    --signal-line: rgba(255, 180, 84, 0.34);
    --green: #8fd7aa;
    --ok-soft: rgba(143, 215, 170, 0.1);
    --ok-line: rgba(143, 215, 170, 0.3);
    --amber: var(--signal);
    --red: #ff8f8f;
    --danger-soft: rgba(255, 143, 143, 0.1);
    --danger-line: rgba(255, 143, 143, 0.32);
    --primary: var(--ink);
    --primary-ink: #0b0c0e;
    --radius: 16px;
    --radius-control: 12px;
    --radius-badge: 6px;
    --space-1: 4px;
    --space-2: 8px;
    --space-3: 12px;
    --space-4: 16px;
    --space-5: 20px;
    --space-6: 24px;
    --space-7: 28px;
    --space-8: 32px;
    --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace;
    accent-color: var(--signal);
    caret-color: var(--signal);
    scrollbar-color: #2a2e35 var(--bg);
  }

  :global(*) {
    box-sizing: border-box;
  }

  :global(html),
  :global(body) {
    margin: 0;
    min-height: 100dvh;
    background: var(--bg);
  }

  :global(body) {
    background: var(--bg);
  }

  :global(::selection) {
    background: rgba(255, 180, 84, 0.28);
    color: var(--ink);
  }

  :global(button),
  :global(input),
  :global(textarea) {
    font: inherit;
  }

  :global(button) {
    -webkit-tap-highlight-color: transparent;
  }

  :global(button:focus-visible),
  :global(input:focus-visible),
  :global(textarea:focus-visible),
  :global(summary:focus-visible) {
    outline: 2px solid var(--signal);
    outline-offset: 2px;
  }

  :global(.card) {
    border: 1px solid var(--line);
    background: var(--surface);
    border-radius: var(--radius);
    padding: 16px;
  }

  :global(.page-head) {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
    margin: 0 0 12px;
  }

  :global(.page-title) {
    margin: 0;
    font-size: 1.75rem;
    line-height: 1.05;
    letter-spacing: -0.03em;
    font-weight: 700;
    text-wrap: balance;
  }

  :global(.page-desc) {
    margin: 4px 0 0;
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.45;
  }

  :global(.btn) {
    height: 44px;
    padding: 0 14px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-control);
    background: var(--surface-strong);
    color: var(--ink);
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  :global(.btn:hover:not(:disabled)) {
    border-color: var(--line-hover);
    background: var(--surface-hover-strong);
  }

  :global(.btn:disabled) {
    opacity: 1;
    background: var(--surface);
    color: var(--muted);
    border-color: var(--line);
    cursor: not-allowed;
  }

  :global(.btn-primary) {
    background: var(--primary);
    border-color: transparent;
    color: var(--primary-ink);
  }

  :global(.btn-primary:hover:not(:disabled)) {
    background: #ffffff;
    border-color: transparent;
  }

  :global(.btn-primary:disabled) {
    background: transparent;
    color: var(--muted);
    border-color: var(--line-strong);
  }

  :global(.btn-ghost) {
    background: transparent;
    border-color: var(--line);
  }

  :global(.btn-ghost:hover:not(:disabled)) {
    background: var(--surface-hover);
  }

  :global(.btn-icon) {
    width: 44px;
    padding: 0;
    display: inline-grid;
    place-items: center;
  }

  :global(.field) {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 0.875rem;
    color: var(--muted);
  }

  :global(.input) {
    width: 100%;
    height: 48px;
    border-radius: var(--radius-control);
    border: 1px solid var(--control-line);
    background: var(--surface-input);
    color: var(--ink);
    padding: 0 13px;
    font-size: 1rem;
    outline: none;
  }

  :global(.input:focus) {
    border-color: var(--signal);
    box-shadow: 0 0 0 3px var(--focus-halo);
  }

  :global(.input::placeholder) {
    color: var(--muted);
    opacity: 1;
  }

  /* The input has its own border + halo; a third ring would double it. */
  :global(.input:focus-visible) {
    outline: none;
  }

  :global(.row) {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  :global(.row > .input) {
    flex: 1;
    min-width: 0;
  }

  :global(.badge) {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.04);
    color: var(--soft);
    border-radius: var(--radius-badge);
    padding: 3px 7px;
    font-size: 0.75rem;
    font-weight: 600;
    white-space: nowrap;
  }

  :global(.badge.green) {
    color: var(--green);
    border-color: var(--ok-line);
    background: var(--ok-soft);
  }

  :global(.badge.amber) {
    color: var(--signal);
    border-color: var(--signal-line);
    background: var(--signal-soft);
  }

  :global(.empty) {
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.5;
    padding: 16px 0;
    text-align: center;
  }

  :global(.divider) {
    height: 1px;
    background: var(--line);
    margin: 14px 0;
  }

  :global(.sr-only) {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(*) {
      scroll-behavior: auto !important;
      transition-duration: 0.01ms !important;
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
    }
  }
</style>
