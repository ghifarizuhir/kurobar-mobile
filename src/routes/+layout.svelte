<script lang="ts">
  let { children } = $props();
</script>

{@render children()}

<style>
  :global(:root) {
    color-scheme: dark;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    background: #07080b;
    color: #eef1f7;
    font-synthesis: none;
    text-rendering: optimizeLegibility;
    -webkit-font-smoothing: antialiased;
    --bg: #07080b;
    --surface: rgba(255, 255, 255, 0.045);
    --surface-strong: rgba(255, 255, 255, 0.075);
    --line: rgba(255, 255, 255, 0.1);
    --ink: #eef1f7;
    --muted: #8e97a9;
    --soft: #b7bfce;
    --accent: #8c7cff;
    --accent-2: #31c8ff;
    --green: #75f0b0;
    --amber: #ffcf70;
    --red: #ff8f8f;
    --radius: 18px;
    /* White text clears 4.5:1 across the whole gradient. */
    --primary-grad: linear-gradient(180deg, #6555e6, #5a4bdb);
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
    background:
      radial-gradient(120% 70% at 50% -20%, rgba(109, 93, 252, 0.28), transparent 62%),
      radial-gradient(80% 50% at 100% 0%, rgba(49, 200, 255, 0.12), transparent 55%),
      var(--bg);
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
    outline: 2px solid rgba(155, 140, 255, 0.85);
    outline-offset: 2px;
  }

  :global(.card) {
    border: 1px solid var(--line);
    background: linear-gradient(180deg, var(--surface-strong), var(--surface));
    border-radius: var(--radius);
    padding: 16px;
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.22);
  }

  :global(.eyebrow) {
    font-size: 0.75rem;
    letter-spacing: 0.16em;
    font-weight: 700;
    color: #9b8cff;
  }

  :global(.page-head) {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
    margin: 4px 0 14px;
  }

  :global(.page-title) {
    margin: 0;
    font-size: 1.625rem;
    line-height: 1.05;
    letter-spacing: -0.03em;
  }

  :global(.page-desc) {
    margin: 4px 0 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.45;
  }

  :global(.btn) {
    height: 44px;
    padding: 0 14px;
    border: 1px solid var(--line);
    border-radius: 13px;
    background: var(--surface-strong);
    color: var(--soft);
    font-size: 0.875rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  :global(.btn:disabled) {
    opacity: 0.4;
  }

  :global(.btn-primary) {
    background: var(--primary-grad);
    border-color: transparent;
    color: #fff;
  }

  :global(.btn-ghost) {
    background: transparent;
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
    font-size: 0.8125rem;
    color: var(--muted);
  }

  :global(.input) {
    width: 100%;
    height: 44px;
    border-radius: 13px;
    border: 1px solid var(--line);
    background: rgba(0, 0, 0, 0.25);
    color: var(--ink);
    padding: 0 12px;
    font-size: 0.875rem;
    outline: none;
  }

  :global(.input:focus) {
    border-color: rgba(155, 140, 255, 0.7);
    box-shadow: 0 0 0 3px rgba(109, 93, 252, 0.16);
  }

  :global(.input::placeholder) {
    color: var(--muted);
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
    border-radius: 999px;
    padding: 5px 10px;
    font-size: 0.75rem;
    font-weight: 700;
    white-space: nowrap;
  }

  :global(.badge.green) {
    color: var(--green);
    border-color: rgba(117, 240, 176, 0.3);
    background: rgba(117, 240, 176, 0.08);
  }

  :global(.badge.amber) {
    color: var(--amber);
    border-color: rgba(255, 207, 112, 0.3);
    background: rgba(255, 207, 112, 0.08);
  }


  :global(.empty) {
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.5;
    padding: 18px 0;
    text-align: center;
  }

  :global(.divider) {
    height: 1px;
    background: var(--line);
    margin: 14px 0;
  }
</style>
