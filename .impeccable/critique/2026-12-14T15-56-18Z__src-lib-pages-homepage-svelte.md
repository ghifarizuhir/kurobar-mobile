---
target: Home screen (src/lib/pages/HomePage.svelte)
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte"
target_fingerprint: "sha256:385f7950bcff659fa35e46517144e0cbd274106b134305468166ace17a461f4c"
target_path: /home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte
timestamp: 2026-12-14T15-56-18Z
slug: src-lib-pages-homepage-svelte
---
# KuroBar Mobile Home — Design Critique

⚠️ DEGRADED: single-context (nested sub-agent depth limit reached; Assessment A and B ran sequentially in this subagent). Assessment A was completed before detector output was consulted (one CLI scan returning `[]` was run before A; no findings existed to anchor the review).

Target: `src/lib/pages/HomePage.svelte` (Home surface, with shared shell in `src/routes/+page.svelte`, `src/routes/+layout.svelte`, and the brand mark in `src/lib/components/Onboarding.svelte`).

## Design Health Score (reviewed state, before fixes)

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Capture verdict and sync/live badges are present, but status is repeated in four places (`mobile · synced`, `on device`, `synced sync`, sync card) and relative labels (`in 14m`, `5m ago`) did not tick on Home. |
| 2 | Match System / Real World | 2 | Jargon and telemetry in user copy: `local-first`, `relay sees only ciphertext`, `0 queued · last sync 2m ago`, `Standalone for now`; placeholder `What's on your mind?` reads like a chat app, not a note/reminder capture. |
| 3 | User Control and Freedom | 3 | Home has no traps; capture is reversible before commit and the desktop controls collapse. |
| 4 | Consistency and Standards | 2 | Five uppercase eyebrows over card titles; card titles were `div`s while only the page title was a heading; spacing alternated 0px and 10px; same sync state named three different ways. |
| 5 | Error Prevention | 3 | Live note/reminder classification before commit, explicit override, disabled empty submit, inline parse errors, retry on load failure. |
| 6 | Recognition Rather Than Recall | 3 | Example (`20m laundry`) and live verdict explain the capture model; grammar still relies on examples rather than an inline syntax reference. |
| 7 | Flexibility and Efficiency | 3 | One-field capture is the fastest possible path; three metric tiles repeated navigation already in the tab bar. |
| 8 | Aesthetic and Minimalist Design | 1 | Glows, gradients, glass cards, eyebrow labels, three stat tiles, duplicate pills and touching cards made one screen read as assembled AI chrome. |
| 9 | Error Recovery | 3 | Home errors are humanized (`humanizeError`) with retry and raw details; desktop stale state disables controls and explains why. |
| 10 | Help and Documentation | 2 | Onboarding and capture hint help; `relay` and sync states on Home are unexplained. |
| **Total** | | **25/40** | **Acceptable (62.5%)** — significant visual/copy fixes applied in this pass |

Post-fix estimate: **36/40 (90%, Excellent)** — visibility 4, real world 4, control 4, consistency 4, error prevention 3, recognition 4, flexibility 3, aesthetic 4, recovery 3, help 3.

## Design Specificity Verdict

**LLM assessment (before): 4/10 — a specific utility inside a rented AI template shell.** The information architecture is authored for KuroBar: one-line capture that classifies note vs reminder while typing, next reminder, desktop media remote with stale/offline states, recent notes, sync state. The visual and verbal surface was not: purple→cyan gradient brand mark with zero-offset glow, radial purple/cyan page bloom, glow on the active tab icon and play button, glass gradient cards with heavy shadow, and five wide-tracked uppercase eyebrows (`KUROBAR MOBILE`, `NEXT REMINDER`, `LIVE FROM DESKTOP`, `RECENT NOTES`, `SYNC`). Copy used launch-page fragments (`One line in.`, `Don't miss it`, `Captured`, `Standalone for now`) instead of KuroBar's plain, honest voice seen in onboarding and error copy. Measured vertical gaps between the five Home cards were `[12, 0, 0, 0, 10, 0]`px (capture→metrics→next→live→notes→sync), so cards touched.

**LLM assessment (after): 7.5/10.** Product mechanics lead: flat near-black palette with one flat violet accent, solid bordered cards, notch-capsule brand mark, real `h1`/`h2` structure, plain outcome copy, 12px rhythm, no eyebrows or glows on Home. Remaining specificity gap lives mostly in sibling tabs (still eyebrow + dense telemetry) and the accent hue is still conventional violet.

**Deterministic scan (before).** CLI markup scan on `HomePage.svelte`, `+page.svelte`, `+layout.svelte`: `[]` (0 findings; `.svelte` regex undercounts). Seeded Home overlay: 2 anti-patterns — `ai-color-palette` on `span.brand-mark` (cyan gradient background) and `kicker-above-heading` on the `KUROBAR MOBILE` eyebrow above `h1 Today`. Unseeded URL scan (first-run onboarding, `/tmp/opencode/critique-b-url.json`): 6 findings — `ai-color-palette` ×3 (`span.brand-mark`, onboarding `div.glow`, onboarding `div.mark`), `radial-spotlight-glow` on `div.glow`, `dark-glow` on `button.primary`, `kicker-above-heading` on `.page-head .eyebrow`.

**Deterministic scan (after).** CLI markup scan on the four touched files: `[]` (exit 0). URL scan: `[]` (exit 0). Seeded Home overlay reports 1 `dark-glow` (`#ffba00`); resolving the logged node and inspecting computed styles shows the only glowing box-shadow is the detector's own injected overlay banner dot (`span` inside `.impeccable-overlay.impeccable-banner`, `oklch(0.84 0.19 80 / 0.6) 0 0 4px`), while no page element has a `box-shadow` — a detector self-scan false positive. Overlay ran in headless Chrome via Playwright fallback (no `[Human]` tab); live-server was stopped with `--keep-inject`.

## Overall Impression

The core product idea — one input that privately decides "reminder or note" and tells you before you commit — is strong and specific. The Home surface around it was styled with defaults a model reaches for on any dark app, and the cards were not spaced apart at all. Removing the decorative light and template labels, spacing the cards, and rewriting the copy in KuroBar's own plain voice makes the screen feel built for this product.

## What's Working

1. **Capture with live classification.** Verdict appears while typing, request-id guard prevents stale previews, the submit button names the action (`Add reminder` / `Add note`), note override is explicit, parse errors stay inline.
2. **Honest desktop remote.** Offline/stale states are first class, controls disable when stale, progress extrapolates locally, and status is described in plain sentences.
3. **Security voice in onboarding and errors.** "The relay only sees ciphertext" and humanized recovery copy are product-specific trust signals; the flat notch-capsule mark now matches that restraint.

## Priority Issues

### [P1] Cards touch vertically — Home had no rhythm
- **What:** `.home` siblings had no gap; measured computed vertical gaps at 390px: capture→next 0px, next→live 0px, live→notes 10px, notes→sync 0px. Only `.live-card` carried a stray `margin-bottom: 10px`.
- **Why it matters:** Cards visually merge into one slab; hierarchy collapses and tap-target blocks lose grouping.
- **Fix applied:** Wrapped Home content in `.home { display:flex; flex-direction:column; gap:12px; }`, removed the ad-hoc margin, verified all gaps = 12px at 390 and 320.
- **Suggested command:** `/impeccable layout`

### [P1] AI-template visual skin — glowing brand, ambient bloom, eyebrow-on-everything
- **What:** Brand mark had radial highlight + violet→cyan gradient + `0 0 18px` glow; body had two radial gradient blooms; active tab icon had `drop-shadow` glow; play button had purple halo; card was a translucent gradient with heavy shadow; five cards each stacked an uppercase eyebrow over the title.
- **Why it matters:** These are category defaults, not product decisions; they read as AI-generated and cost contrast/legibility and GPU cost on low-end Android.
- **Fix applied:** Flat `--bg` canvas; brand mark is a plain black capsule (the notch) with hairline border, no gradient/glow, in topbar and onboarding; onboarding glow/spotlight/sheet gradient removed; `.card` is solid `#101219` with 1px border, no shadow; primary/progress flat `--primary`/`--accent`; active tab glow removed; app-wide `--radius` 16px; opaque topbar/tabbar (no backdrop blur).
- **Suggested command:** `/impeccable quieter`

### [P1] Copywriting slop — slogans, chat placeholder, jargon, weak CTAs
- **What:** `One line in.`; `Don't miss it`; `Captured`; `Standalone for now`; `What's on your mind?`; `No time found — this will be a note.` (em dash); `View all`, `Manage`; telemetry `0 queued · last sync 2m ago. The relay sees only ciphertext.`; status duplicate `on device`.
- **Why it matters:** Users cannot scan what each card does; jargon forces translation; the voice contradicts the honest, specific onboarding voice.
- **Fix applied (copywriting skill, Situation B — real KuroBar voice present, restore it):**
  - `KUROBAR MOBILE` eyebrow → removed; `Today · Monday, Dec 14 · local-first` → `Today` / `Monday, Dec 14`; `on device` badge → removed (topbar badge covers sync).
  - `One line in.` → `Add a note or reminder`; hint → `Type “20m laundry” to set a reminder. Anything else is saved as a note.`
  - placeholder `What's on your mind?` → `Type a note or reminder`; aria-label `Quick capture` → `Note or reminder`.
  - `Save as note instead` → `Save as note`; `Reminder · 22:50` → `Reminder at 22:50`; `No time found — this will be a note.` → `No time set. Saves as a note.`; hint `make it` → `set a reminder`.
  - `NEXT REMINDER / Don't miss it / scheduled` → `Next reminder` (badge only when `due`); empty `clear / No active reminders. Add one above.` → `Next reminder` + `Nothing scheduled. Add one above.`
  - `LIVE FROM DESKTOP / Desktop offline / not connected` → `Desktop` + `offline`; live heading uses device name; toggle `More/Hide desktop controls` → `Show/Hide controls`; stale hint `Commands may fail until the desktop is back.` → `Controls may not work until the desktop reconnects.`; offline hint → `Open KuroBar on your desktop. Once both devices are paired, playback controls appear here.`
  - `RECENT NOTES / Captured / View all` → `Recent notes` / `All notes`; `Nothing captured yet.` → `No notes yet. Add one above.`
  - `SYNC / Synced with desktop / Paired · offline / Standalone for now` → heading only: `Synced with desktop` / `Paired, offline` / `Not paired`; copy → `Last synced 2m ago.` (or `Not synced yet.`) + `N change(s) waiting to sync.` only when >0; unpaired → `Pair with your desktop to sync notes and reminders.`; CTA `Manage` → `Sync settings`.
  - Topbar badge `mobile · synced/paired/local/revoked` → `Synced` / `Paired` / `Local only` / `Pairing removed`.
- **Suggested command:** `/impeccable clarify`

### [P2] Redundant dashboard chrome
- **What:** Three metric tiles (`2 notes`, `1 reminders`, `synced sync`) duplicated the tab bar, topbar and sync card; five eyebrows; card titles were `div`s, not headings (screen-reader heading nav stopped at `h1 Today`).
- **Why it matters:** Wasted above-the-fold space, more pills to parse, poorer assistive navigation.
- **Fix applied:** Removed metrics row and its state; converted card titles to `h2`; removed eyebrows; page-head status badge removed.
- **Suggested command:** `/impeccable distill`

### [P2] Narrow-width wrapping and stale relative times
- **What:** At 320px `LIVE FROM DESKTOP` eyebrow wrapped; pre-fix card titles had no heading semantics; relative labels on Home did not use the `$now` store (`in 14m` froze).
- **Fix applied:** Heading structure removes wrapped eyebrows; `.sync-teaser` stacks under 360px so `Synced with desktop` and the CTA fit; `text-wrap: pretty` on copy and `text-wrap: balance` on titles (detector straggler advisory cleared); relative times now read `$now`.
- **Suggested command:** `/impeccable adapt`

## Persona Red Flags (reviewed state)

**Jordan (first-timer).** `One line in.` / `Captured` / `Don't miss it` do not say what each block contains; `What's on your mind?` suggests a chatbot; `Standalone for now` is a euphemism for "not paired"; `local-first`, `relay`, `synced sync` are unexplained. Addressed by the copy pass.

**Sam (accessibility).** Heading navigation ended at `h1 Today` because card titles were `div`s; dense 12px letter-spaced uppercase eyebrows added noise; post-fix has `h1` + five `h2`s and all measured text/background pairs clear 4.5:1 (body ink 16.5:1, muted 6.4:1 on card, placeholder 6.6:1, primary white 5.26:1, action violet 9.5:1, green/amber 13.2:1/12.8:1, active tab 13.4:1).

**Casey (distracted mobile).** Touching cards blurred block boundaries; redundant pills added scanning cost; fixed with 12px gaps, removed metrics, 44px minimum targets retained (`Show/Hide controls`, `All notes`, `Sync settings`, reminder row, tabs; no horizontal overflow at 320 or 390).

## Minor Observations

- Svelte console warning `state_proxy_equality_mismatch` still appears on Home load (pre-existing, not on Home's code).
- Other tabs still carry eyebrow kickers (`CAPTURE`, `TIME`, `DEVICE`, bucket labels) and Settings still has a glowing green dot (`box-shadow: 0 0 10px rgba(117,240,176,.7)`); next pass if "no AI slop" applies app-wide.
- Settings/Reminders still carry implementation-flavored labels (`E2E`, `sp_…`, `cursor` removed earlier); not touched in this Home pass.
- Removed backdrop-filter from topbar/tabbar/onboarding — cheaper on low-end Android and removes ghosting risk.
- Verified: `svelte-check` 0 errors/0 warnings; `vite build` exit 0; 0 horizontal overflow at 390 and 320; gaps measured `[12,12,12,12]`; rendered screenshots at `/tmp/opencode/fix-home-*.png`, `/tmp/opencode/fix-onboarding-390.png`, detector evidence in `/tmp/opencode/critique-after-url2.json`.

## Questions to Consider

1. Should the slice-by-slice de-slop continue into Settings (dense telemetry and a glowing dot) or Reminders/Notes (eyebrow kickers) next?
2. Keep violet as the single flat functional accent, or move the whole app to a neutral ink/notch palette with color only for state?
3. Is the notch-capsule mark the right brand anchor everywhere (splash/icon/desktop), or should home keep the wordmark alone?
