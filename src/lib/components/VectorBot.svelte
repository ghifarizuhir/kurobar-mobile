<script lang="ts">
  interface Props {
    size?: number;
  }

  let { size = 40 }: Props = $props();
</script>

<svg
  class="vector-bot"
  width={size}
  height={Math.round(size * 0.78)}
  viewBox="0 0 76 58"
  fill="none"
  aria-hidden="true"
>
  <rect x="0" y="21" width="7" height="16" rx="3.5" fill="#8b9d9f" />
  <rect x="69" y="21" width="7" height="16" rx="3.5" fill="#8b9d9f" />
  <rect
    x="9"
    y="3"
    width="58"
    height="52"
    rx="16"
    fill="#d4d4d8"
    stroke="#a1a1aa"
    stroke-width="1.5"
  />
  <rect x="16" y="10" width="44" height="38" rx="12" fill="#111111" />
  <rect class="bot-eye" x="27" y="23" width="6" height="12" rx="3" fill="#ffffff" />
  <rect class="bot-eye" x="43" y="23" width="6" height="12" rx="3" fill="#ffffff" />
</svg>

<style>
  .vector-bot {
    display: block;
    flex: none;
  }

  .bot-eye {
    transform-origin: center 29px;
    animation: bot-blink 4.6s ease-in-out infinite;
  }

  @keyframes bot-blink {
    0%,
    92%,
    100% {
      transform: scaleY(1);
    }
    95% {
      transform: scaleY(0.12);
    }
  }
</style>
