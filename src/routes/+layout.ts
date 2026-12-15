// Polyfills for older Android WebViews (Chrome 80–90). Keep this before any
// Svelte/SvelteKit runtime import so built-ins like replaceAll/at exist.
// Import only the additions those WebViews lack instead of core-js/stable:
// loading the full stable entry after Svelte's dev runtime patches
// Array.prototype.includes makes core-js' sparse-array feature test trigger
// Svelte's false-positive state_proxy_equality_mismatch warning.
import "core-js/es/array/at";
import "core-js/es/array/find-last";
import "core-js/es/array/find-last-index";
import "core-js/es/aggregate-error";
import "core-js/es/error";
import "core-js/es/object/has-own";
import "core-js/es/promise/any";
import "core-js/es/string/at";
import "core-js/es/string/replace-all";
import "core-js/web/structured-clone";

// Tauri doesn't have a Node.js server to do proper SSR
// so we use adapter-static with a fallback to index.html to put the site in SPA mode
// See: https://svelte.dev/docs/kit/single-page-apps
// See: https://v2.tauri.app/start/frontend/sveltekit/ for more info
export const ssr = false;
