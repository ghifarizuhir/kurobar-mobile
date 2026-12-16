---
target: home mobile space between card, component and color too ai slop (post-redesign)
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte"
target_fingerprint: "sha256:72c3959da2f14a0687a9f1c3e508dd5cf809d707b766ccd22b732c8f36288972"
target_path: /home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte
timestamp: 2026-12-14T23-22-11Z
slug: src-lib-pages-homepage-svelte
---
Method: dual-agent (A: ses_d892e9366ffe1SlZzmUNHeeKr2 · B: ses_d892e9356ffe2bSnpKhuq8IOha)

# KuroBar Mobile Home — Design Critique (post-redesign)

Target: `src/lib/pages/HomePage.svelte` with shared shell in `src/routes/+page.svelte`, `src/routes/+layout.svelte`, and `src/lib/components/Onboarding.svelte`, plus `Notice.svelte`, `NotesPage.svelte`, `RemindersPage.svelte`, `SettingsPage.svelte`.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Capture verdict, saved/undo, topbar sync and live dot are clear; offline+stale recovery banner is clipped under the tabbar at rest and `offline` pairs with “Last update just now” for the first 60s |
| 2 | Match System / Real World | 3 | Plain language and natural order; “due” on Home vs “Overdue” on Reminders, and an already-overdue item is framed as “Next reminder” |
| 3 | User Control and Freedom | 2 | Undo restores text, Esc closes sheet, drafts survive tabs; `aria-modal` sheet traps neither focus nor page scroll |
| 4 | Consistency and Standards | 2 | Same note/reminder gets different visual recipes on Home vs Notes/Reminders; radii span 16/14/13/12/10/9/6/999; three hover surfaces |
| 5 | Error Prevention | 3 | Live verdict, `Save as note`, parser fallback, draft persistence, guarded deletes; disabled Add uses the same filled treatment as an active secondary button |
| 6 | Recognition Rather Than Recall | 3 | Inline verdict, placeholder example, recent notes, next reminder surfaced; syntax hint disappears on first keystroke |
| 7 | Flexibility and Efficiency | 2 | Enter submits, 220ms preview, direct note open; no inline snooze/done on Home; volume unreachable when `has_media` is false; controls behind a chevron |
| 8 | Aesthetic and Minimalist Design | 3 | Restrained palette, no gradients/glows/purple, strong contrast; uniform rhythm, flattened type hierarchy, redundant empty/sync copy |
| 9 | Error Recovery | 3 | Humanized `Notice` with Details/retry and preserved text; offline recovery banner occluded at rest; “Couldn’t check for a time.” has no retry affordance |
| 10 | Help and Documentation | 3 | Onboarding covers local-first, encryption, pairing; Settings has recovery notes; syntax hint vanishes while typing; onboarding 360×640 clips fine print when permission prompt is shown |
| **Total** | | **27/40** | **Acceptable (upper band)** |

All ten heuristics apply (Operate surface). No `n/a`.

## Cognitive Load

7 pass / 1 fail → **Low**.

- **Visual hierarchy: FAIL** — `Add a note or reminder` (18px/700) nearly equals next-reminder title (17px/600); section labels and `All notes` are both 14px/600/`--soft`; the flat capture field loses attention to the amber due card and the filled Add button; disabled text action and label share weight.
- Pass: single focus (weak), chunking, grouping (weak — 24/16/8 rhythm blurs boundary), one thing at a time, minimal choices, working memory, progressive disclosure.

## Design Specificity Verdict

**LLM assessment: 6.5/10 — anchored in voice and mark, unanchored in composition.** The KuroBar idea is real and visible: 30×11 topbar capsule (56×22 onboarding), lowercase wordmark, “Your notch, pocket-sized.”, peer-to-peer/encrypted-relay language, desktop media strip. Strip the wordmark and copy, though, and Home is still a capable category-interchangeable dark stack: flat input + rounded filled button, a 16px card, a hairline list, another 16px card, fixed tabbar. Nothing in layout, spacing grammar, or interaction derives structurally from the notch/desktop-companion idea. Color is not the problem anymore — it is specific and restrained.

**Deterministic scan (Assessment B):** CLI `impeccable detect --json` over the 8 Svelte files returned exit 0, `[]` (0 findings). Note: `.svelte` regex mode undercounts element-level rules. Rendered URL scan returned `[]`; CDP scan returned `[]` on a snapshot without the Tauri mock (partial). Probe fixture with purple gradient, gradient text, glow, 9px text and Inter returned findings (`gradient-text`, `low-contrast`, `gray-on-color`, `dark-glow`, `undersized-ui-text`, `overused-font`, `ai-color-palette`), proving the detector is active. False positives: none reported. A separate probe URL scan returned 4 findings.

**Visual overlay:** Browse MCP was paired-offline. `live-server --background` ran on port 8400; manual injection of `detect.js` succeeded (globals appeared; console: `[impeccable] No anti-patterns found.`). **No overlay DOM was created** — body children stayed only the app `DIV`, 0 overlay hosts, 0 `data-impeccable` attributes. A probe page with violations did create 3 overlay nodes, confirming the mechanism works and the app simply produced zero findings. No reliable user-visible overlay exists. No project files were modified; all servers/Chrome stopped.

## Overall Impression

The redesign moved the screen from generic purple AI SaaS to a restrained hardware-black utility with a coherent semantic palette, strong contrast, and a genuinely good capture loop (verdict, Save as note, saved+Undo, persisted draft). The remaining problems are structural and modal-craft issues, not color slop: offline recovery is hidden behind the tab bar, the desktop-controls sheet leaks focus and scrolls the page behind it, capture still competes with an equally weighted stack, and Home/Notes/Reminders use different component recipes for the same objects.

## What’s Working

1. **Color and material discipline is real.** Zero gradients, zero purple, zero glow; only shadows are the sheet (`0 18px 48px rgba(0,0,0,.55)`) and the input focus ring. Tokens: `--bg #08090a`, `--surface #111315`, `--surface-strong #1b1e23`, `--surface-input #0d0f12`, `--ink #f2f4f6`, `--muted #9aa2af`, `--soft #c4c9d1`, `--signal #ffb454`, `--green #8fd7aa`, `--red #ff8f8f`. All measured text pairs pass AA (min 6.49:1 disabled Add; muted 7.24–7.74; soft 11.98; ink 18.07); input border 3.68:1 vs input bg / 3.82:1 vs page; placeholder 7.46:1; input text 17.41:1.
2. **Capture feedback loop is well-crafted.** Live classification with out-of-order request guard, button label committing to outcome, `Save as note` override, saved+Undo round-trip verified (undo restores `20m laundry` and removes the inserted note), draft survives tab switches, direct recent-note open verified.
3. **State coverage and error honesty.** Skeletons, humanized `Notice` with raw Details toggle + retry, explicit stale-controls hint, guarded destroys, and onboarding with working Tab trap + Escape, focus on title, no scroll at 360×800/390×844/412×915.

## Priority Issues

### [P1] Offline/stale recovery is hidden behind the fixed tab bar, and stale copy contradicts itself

**What:** In the realistic “desktop stale + sync offline” state, the sync banner sits at y 712.4–798.0 at 390×844 while tabbar starts at y 773 → **25px hidden at rest**. At 360×800 banner is y 732.7–818.3 vs tabbar y 729 → **entire 85.6px banner hidden at rest** (scrollH 914; only revealed after scrolling 114px). Separately, the device strip says `offline` while the hint says “Last update just now. Controls stay off until the desktop reconnects.” because `liveStale` flips at >8s but `formatRelative` says “just now” for 60s. Local-only state at 390 has only ~1.7px clearance at max scroll.

**Why it matters:** The exact recovery CTA (`Sync settings`) and “1 change waiting” fact are hidden when users most need them; at 390 the page still looks complete so there is no scroll cue. “offline” + “just now” makes the desktop feature look unreliable.

**Fix:** Surface sync-attention banner before the glance modules (under capture, above today-band) or make the topbar `.sync-status` a tappable button to Settings. Fold the live hint into the device strip as compact meta (`offline · 42s ago`) instead of an extra paragraph. Use seconds under 60s or hold “connecting” until 60s; raise stale threshold to ~15s (3 heartbeats). Ensure bottom clearance under the fixed tabbar in all attention states.

**Suggested command:** `/impeccable layout`

### [P1] Desktop-controls sheet breaks modal containment (focus escapes, page scrolls behind backdrop)

**What:** The sheet has `role="dialog" aria-modal="true"` and starts focus on Close, but there is no focus trap and no `inert`/`aria-hidden` on `.shell`. Tab order from Close goes Prev → Play → Next → Mute → volume range → **behind-sheet tabbar Home → Notes → Reminders**. At 360×640, mouse wheel over the backdrop scrolled the background page 0→134px; `body`/`html` overflow stays visible. Sheet floats 7px above the still-visible dimmed tabbar (bottom 766 vs tabbar top 773 at 390). Trigger is a right-pointing chevron rotated on open; dialog lacks `aria-labelledby`.

**Why it matters:** Keyboard/screen-reader users leave the modal into visually dimmed controls; touch users scroll underneath; right-chevron reads as “drill in”, not “expand”. This is the one place craft drops below the rest.

**Fix:** Trap Tab within `.controls-sheet` (reuse Onboarding focusable-items pattern), set `inert`/`aria-hidden` on `.shell` while `liveOpen`, lock document scroll and add `overscroll-behavior: contain`, align sheet bottom with tabbar edge (`calc(71px + env(safe-area-inset-bottom))`) or hide tabbar while open, use a sliders/expand or down-chevron glyph, and label dialog with `aria-labelledby` pointing to device/track.

**Suggested command:** `/impeccable harden`

### [P2] Capture is not the visual lead, the stack is uniform, and typing causes layout shift

**What:** Two 24px outer gaps (capture→today-band→device-band) + 16px inside today-band + 8px label→card + 10px inside capture; next reminder, device strip, and sync banner share radius 16 and near-identical border/padding recipes. Due reminder’s amber border + badge is the loudest element; capture is borderless/flat and its disabled Add button is the largest filled control (124×48) matching an enabled secondary button. Capture title 18/700 vs next title 17/600; section labels and All notes/Undo/Save as note are both 14/600/`--soft`. At 360, capture height shifts 125.98 → 135.39 → 159.69px while typing/saving.

**Why it matters:** This is the main source of “space between card/component feels AI-slop”, not color. Four equally weighted blocks with identical 16px surfaces make the primary act feel like one of many cards; amber due card and dead-looking main button pull attention away; content jumping under the field while typing makes the core loop feel twitchy.

**Fix:** Reserve a fixed-height status rail (~44px) under the capture row for hint/verdict/saved so nothing below moves. Make disabled Add clearly inactive (ghost/transparent with muted text) until text exists. Give capture the only raised surface or quiet the modules below into labels/dividers; vary gaps by group (e.g. 32px between groups, 8–12px within). Make due state an inset amber clock/badge or accent not a competing bordered card. Differentiate labels (12–13px soft) from actions (ink, hover underline/chevron).

**Suggested command:** `/impeccable layout` (follow with `/impeccable typeset`)

### [P2] Same object, different component recipes across Home, Notes, and Reminders

**What:** Notes on Home are unboxed 48px hairline rows (14px/400 text, mono 13px timestamps, 16px chevron). Same notes on Notes page are boxed 16px-radius cards with 13/14px padding, 14px/650 titles, sans timestamps, 18px chevron. Reminders: Home “Next reminder” is 17px/600 in 14px-padded radius-16 card with mono meta + due badge; Reminders page uses 14px/650 titles, sans meta, 16px clock, amber border+clock, grouped under Overdue, with two heavy 44px buttons per row. Radii: 16 cards, 14 Notice, 13 buttons/inputs/devices/recovery, 12 tabs/stats, 10 `--radius-sm` unused on Home, 9 Notice raw, 6 badges, 999 controls. Hover surfaces use three hard-coded values (`#14171a`, `#22262c`, `rgba(255,255,255,.03)`).

**Why it matters:** Switching tabs re-teaches the same item and breaks the sense of one authored system; mixed radius/hover/type values are exactly the “component + space slop” the user senses.

**Fix:** Define one row grammar for notes and one for reminders and use them on both Home and tabs (either hairline lists everywhere or card rows everywhere; pick one timestamp font — mono is a good signature; 18px chevrons everywhere). Collapse radii to a 3-step scale (surface 16, control 12–13, badge 6) including Notice; tokenize hover surfaces (`--surface-hover`); use `Overdue` consistently; align Reminders action buttons to calmer Home weight.

**Suggested command:** `/impeccable polish` (codify tokens with `/impeccable document` afterward)

### [P2] Status/copy repetition and state truthfulness read machine-generated

**What:** Pending: title “Changes waiting to sync” + detail “2 changes waiting to sync.” Local/unpaired: “Pair with your desktop” + “Pair with your desktop to sync notes and reminders.” + topbar “Local only” + button “Pair”. Empty state stacks three instructions. Settings shows `Synced` in both topbar and page-head badge. Stale live says “offline” + “Last update just now”.

**Why it matters:** Redundant templated sentences are a primary AI-slop tell even when visuals are clean; contradictory timing undermines trust; duplicated status adds noise to Settings.

**Fix:** Dedupe title/detail (e.g. title “Desktop offline”, detail “Last synced 15m ago · 1 change waiting”; pending detail actionable “2 changes queued on this phone”). Make local detail additive (“Notes stay on this phone until paired.”). Cut empty-state second clauses to one short line. Remove Settings header sync badge since topbar already carries it. Fix stale wording as in Issue 1.

**Suggested command:** `/impeccable clarify`

## Persona Red Flags

**Casey (Distracted Mobile User)**
- Capture is in the top third (input y 172–220 at 390×844), opposite the thumb zone; bottom is device strip + fixed tabbar.
- Offline+stale hides the `Sync settings` recovery button under the tabbar at 390/360 — exactly when returning on a spotty connection.
- Media expand is a 44px unlabeled-looking circle (aria-label only) next to pause; easy to mis-tap pause when reaching for “more”.
- Positives: draft survives tab switches, Undo restores text, all Home targets ≥44px.

**Sam (Accessibility-Dependent User)**
- `role="dialog" aria-modal="true"` sheet does not contain focus: after volume range, Tab lands on behind-sheet tabbar Home/Notes/Reminders.
- Background scrolls under the open sheet at 360×640 (scrollY 0→134 on wheel over backdrop); no scroll lock/inert.
- Verdict region (`.verdict[aria-live="polite"]`) and saved status are conditionally created after input; first verdict may not be announced; pre-render live region.
- Positives: contrast strong throughout (min 6.49:1), visible amber focus rings, all Home targets ≥44px, icons aria-hidden, onboarding focus trap works.

**Riley (Deliberate Stress Tester)**
- Offline >8s but <60s shows `offline` + “Last update just now” — contradictory by threshold vs formatter.
- With `has_media: false`, chevron disappears so desktop mute/volume unreachable even though `live.volume` exists.
- Long title truncates in 360 strip while sheet repeats full title; long sync detail wraps and pushes banner further behind tabbar.
- Onboarding with notification prompt at 360×640 overflows 18px and clips fine print (scrollH 658 vs 640).

## Minor Observations

- Onboarding Skip width is **37.53px** (<44px) — the only sub-44 tap target found.
- Onboarding `aria-modal` sheet leaves 11 underlying page buttons focusable in DOM (relies on JS keydown trap); consider `inert` on `.shell`.
- Input resting border `#666d78` is the loudest line on the page (passes 3:1 but looks half-focused next to 9%/18% white borders); a darker resting border still clearing 3:1 would let amber own focus.
- Notes header is 44px tall because `All notes` has min-height 44px, giving label→hairline 12.56px vs next-reminder label→card 8px; optically align both section rhythms.
- Radius/hover token soup remains: Notice 14, Notice raw 9, tab 12, buttons/inputs 13, stats/device 12/13, recovery 13, cards 16; hover `#14171a` / `#22262c` / white .03.
- `Saved as a note` / `Reminder saved for …` persists until next keystroke/navigation; a timed clear or folding into Undo would be calmer.
- Repeated Svelte dev warning on every boot: `[svelte] state_proxy_equality_mismatch` (from `$state` proxy comparison; not tied to obvious `array.includes` in HomePage). No runtime exceptions.
- Onboarding vs Home mark scale 56×22 vs 30×11 — same ratio, nice system detail.
- `Add note` / `Add reminder` min-width 124px fits both labels; no width jump. At 360 input drops to 196px, placeholder still fits.
- Onboarding fits 360×800/390×844/412×915; at 360×640 default needs 134px scroll and clears tabbar cleanly at bottom (96px content padding vs 71px tabbar).
- No horizontal overflow at 360/390/412 (`scrollW === viewport`).

## Questions to Consider

1. If Home has one job — capture in two seconds — why is the capture field the only major element without a surface, while every glanceable module below gets a bordered 16px card? What if capture were the single raised surface and everything below quiet dividers?
2. Is the desktop strip a “now playing” glance or a remote control? Would inline expand (progress + transport + volume replacing the strip) be simpler and remove the modal containment problem entirely?
3. Are two visual languages for notes/reminders (summary on Home vs library on Notes/Reminders) a deliberate decision worth the inconsistency cost, or leftovers from separate page passes?
4. When both a due reminder and pending sync need attention, which one wins the amber? Right now Home gives amber to both plus play/progress accents, so “signal color” means four things at once.
5. What would a notch-native Home look like structurally — not just the capsule mark — e.g. a compact notch-shaped capture affordance and desktop state as a thin hardware strip rather than another card?
