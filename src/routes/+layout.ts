// Polyfills for older Android WebViews (Chrome 80–90). Keep this before any
// Svelte/SvelteKit runtime import so built-ins like replaceAll/at exist.
import "core-js/stable";
import "core-js/web/structured-clone";

// Tauri doesn't have a Node.js server to do proper SSR
// so we use adapter-static with a fallback to index.html to put the site in SPA mode
// See: https://svelte.dev/docs/kit/single-page-apps
// See: https://v2.tauri.app/start/frontend/sveltekit/ for more info
export const ssr = false;
