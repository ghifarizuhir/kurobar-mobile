<script lang="ts">
  interface Props {
    name:
      | "home"
      | "notes"
      | "bell"
      | "settings"
      | "plus"
      | "trash"
      | "clock"
      | "check"
      | "chevron"
      | "close"
      | "equalizer"
      | "link"
      | "play"
      | "pause"
      | "prev"
      | "next"
      | "volume"
      | "volume_off";
    size?: number;
  }

  let { name, size = 20 }: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === "home"}
    <path d="M3 10.8 12 3l9 7.8" />
    <path d="M5.5 9.5V21h13V9.5" />
  {:else if name === "notes"}
    <rect x="4" y="3" width="16" height="18" rx="2.5" />
    <path d="M8 8h8M8 12h8M8 16h5" />
  {:else if name === "bell"}
    <path d="M18 8.5a6 6 0 1 0-12 0c0 6.5-2.5 6.5-2.5 8.5h17c0-2-2.5-2-2.5-8.5" />
    <path d="M10 20.5h4" />
  {:else if name === "settings"}
    <path d="M4 7h10M18 7h2M4 12h3M11 12h9M4 17h7M15 17h5" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="9" cy="12" r="2" />
    <circle cx="13" cy="17" r="2" />
  {:else if name === "plus"}
    <path d="M12 5v14M5 12h14" />
  {:else if name === "trash"}
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" />
  {:else if name === "clock"}
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  {:else if name === "check"}
    <path d="m5 12 5 5 9-10" />
  {:else if name === "chevron"}
    <path d="m9 6 6 6-6 6" />
  {:else if name === "close"}
    <path d="M6 6l12 12M18 6 6 18" />
  {:else if name === "equalizer"}
    <path d="M6 4v16M12 4v16M18 4v16" />
    <circle cx="6" cy="9" r="1.4" fill="currentColor" />
    <circle cx="12" cy="15" r="1.4" fill="currentColor" />
    <circle cx="18" cy="8" r="1.4" fill="currentColor" />
  {:else if name === "link"}
    <path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L11 4.93" />
    <path d="M14 11a5 5 0 0 0-7.07 0L4.81 13.12a5 5 0 0 0 7.07 7.07L13 19.07" />
  {:else if name === "play"}
    <path d="M9 5.5v13l10-6.5z" />
  {:else if name === "pause"}
    <path d="M9 5v14M15 5v14" />
  {:else if name === "prev"}
    <path d="M6 5v14M18 6l-9 6 9 6z" />
  {:else if name === "next"}
    <path d="M18 5v14M6 6l9 6-9 6z" />
  {:else if name === "volume"}
    <path d="M4 9.5h4l5-4v13l-5-4H4z" />
    <path d="M16.5 9a4 4 0 0 1 0 6" />
  {:else if name === "volume_off"}
    <path d="M4 9.5h4l5-4v13l-5-4H4z" />
    <path d="M17 9.5 21 14M21 9.5 17 14" />
  {/if}
</svg>
