<script lang="ts">
  let { children } = $props();
</script>

{@render children()}

<style>
  :global(:root) {
    color-scheme: light;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    background: #f5f5f7;
    color: #111111;
    font-synthesis: none;
    text-rendering: optimizeLegibility;
    -webkit-font-smoothing: antialiased;
    --bg: #f5f5f7;
    --surface: #ffffff;
    --surface-raised: #ffffff;
    --surface-strong: #ebecef;
    --surface-input: #f5f5f7;
    --surface-hover: rgba(17, 17, 17, 0.04);
    --surface-hover-strong: #e4e4e7;
    --surface-active: #111111;
    --line: #e5e7eb;
    --line-strong: #d4d4d8;
    --line-hover: #a1a1aa;
    --skeleton: rgba(17, 17, 17, 0.04);
    --backdrop: rgba(17, 17, 17, 0.35);
    --shadow-sheet: 0 18px 48px rgba(0, 0, 0, 0.16);
    --focus-halo: rgba(17, 17, 17, 0.12);
    --tabbar-height: calc(78px + env(safe-area-inset-bottom));
    --control-line: #d4d4d8;
    --ink: #111111;
    --muted: #71717a;
    --soft: #52525b;
    --signal: #b45309;
    --accent: #f59e0b;
    --signal-soft: #fef3c7;
    --signal-line: #f59e0b;
    --green: #047857;
    --ok-soft: #ecfdf5;
    --ok-line: #a7f3d0;
    --amber: #f59e0b;
    --red: #dc2626;
    --danger-soft: #fef2f2;
    --danger-line: #fecaca;
    --primary: #111111;
    --primary-ink: #ffffff;
    --radius: 22px;
    --radius-control: 999px;
    --radius-badge: 999px;
    --space-1: 4px;
    --space-2: 8px;
    --space-3: 12px;
    --space-4: 16px;
    --space-5: 20px;
    --space-6: 24px;
    --space-7: 28px;
    --space-8: 32px;
    --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace;
    accent-color: var(--ink);
    caret-color: var(--ink);
    scrollbar-color: #d4d4d8 var(--bg);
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
    background: #111111;
    color: #ffffff;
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
    outline: 2px solid var(--ink);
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
    background: #27272a;
    border-color: transparent;
  }

  :global(.btn-primary:disabled) {
    background: #e4e4e7;
    color: #a1a1aa;
    border-color: transparent;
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
    height: 46px;
    border-radius: var(--radius-control);
    border: 1px solid var(--control-line);
    background: var(--surface-input);
    color: var(--ink);
    padding: 0 16px;
    font-size: 1rem;
    outline: none;
  }

  :global(.input:focus) {
    border-color: var(--ink);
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
    background: var(--surface-strong);
    color: var(--soft);
    border-radius: var(--radius-badge);
    padding: 3px 9px;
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
