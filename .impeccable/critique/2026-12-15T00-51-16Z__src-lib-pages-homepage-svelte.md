---
target: home mobile space between card, component and color too ai slop (post-fixes 2)
total_score: 35
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:/home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte"
target_fingerprint: "sha256:613a0fa7ae6d2c1d2d3014e819796c282386a874a19aa3934a79702fa13642c3"
target_path: /home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte
timestamp: 2026-12-15T00-51-16Z
slug: src-lib-pages-homepage-svelte
---
Method: dual-agent (A: ses_d88de2ef4ffe6srQYu0V9oskQM · B: ses_d88de2eefffeWCPaMA1t5XaV5r)

# KuroBar Mobile Home — Design Critique (post-fixes 2)

Target: `src/lib/pages/HomePage.svelte` with shared shell in `src/routes/+page.svelte`, `src/routes/+layout.svelte`, and `src/lib/components/Onboarding.svelte`, plus `Notice.svelte`, `NotesPage.svelte`, `RemindersPage.svelte`, `SettingsPage.svelte`, `sync.ts`, `drafts.ts`.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Excellent state coverage (synced/paused/local/removed/live/offline, capture verdict, saved, overdue); offline shows “Sync paused” twice (topbar + strip) and stale hint sits below the tabbar at 390 |
| 2 | Match System / Real World | 4 | Plain language and good examples (“20m laundry”, “Your notch, pocket-sized”, “Save as note”); minor: “Next reminder” labels an already-overdue item |
| 3 | User Control and Freedom | 4 | Undo after save, Escape/backdrop close, focus restore, inline confirm for unpair/delete, onboarding Skip; drafts survive tabs |
| 4 | Consistency and Standards | 3 | Tokens/rows/cards coherent across tabs; sync recovery strip is visually owned by capture card (8px gap vs 32px band rhythm); Reminders repeat unlabeled “Snooze 10 minutes” / “Mark reminder done” |
| 5 | Error Prevention | 4 | Disabled empty submit, live classification preview before commit, stale controls disabled, delete/unpair confirmation, draft persistence |
| 6 | Recognition Rather Than Recall | 4 | Verdict states outcome before submit; “Save as note” visible; sheet Controls has text label; help copy in Settings/Advanced |
| 7 | Flexibility and Efficiency | 3 | Quick capture + preview efficient; snooze fixed at 10m; no quick path beyond sync strip/topbar to Settings sync |
| 8 | Aesthetic and Minimalist Design | 3 | Calm, no glow/gradient/purple, strong hierarchy; Home is five stacked bands and raised capture + amber strip + amber next-reminder compete |
| 9 | Error Recovery | 4 | Humanized title/detail/raw Details; sheet command error scoped inside dialog with working Try again; inline notice hidden while sheet open |
| 10 | Help and Documentation | 3 | Strong contextual recovery copy (blocked permission, revoked/unpair, About); no explicit help entry point beyond Settings → Advanced |
| **Total** | | **35/40** | **Good (upper band — near Excellent)** |

All ten heuristics apply (Operate surface). No `n/a`.

## Cognitive Load

6 pass / 2 fail → **Low-moderate**.

- **Proximity/grouping: FAIL** — sync strip nested in `.capture-zone` at 8px from capture, 32px from today band; proximity says the sync problem belongs to capture.
- **Low duplication/noise: FAIL** — “Sync paused” ×2, “Notifications are blocked.” + “Blocked…” repeat, overdue shown by amber border + amber clock + amber badge.
- Pass: one primary action per surface, clear vertical hierarchy, progressive disclosure, cross-tab consistency, recognition over recall, feedback/recovery.

## Design Specificity Verdict

**LLM assessment: 6/10 (unanchored).** Palette and material are disciplined and distinctive as a mood — hardware-black surfaces, one amber signal, no AI-slop markers — but Home could still be any well-made dark notes/reminder app. The notch/desktop-companion idea lives mostly in copy, the tiny capsule mark, and the media strip; structurally Home is a conventional card → list → mini-player stack, and the media strip is a familiar mini-player pattern.

**Deterministic scan (Assessment B):** CLI `impeccable detect --json` over 8 Svelte files: exit 0, `[]` (0 findings). Caveat: `.svelte` targets use regex mode only; parsed-page rules do not run, so this is an undercount. Rendered CDP scan at 390×844: default populated, stale, long, onboarding granted, sheet open + command error all returned exit 0, `[]`. **Unmocked Tauri + persisted-draft capture-error state returned 2 findings:**
- `nested-cards` (warning, slop): `form.capture > div.notice.error` — card inside card.
- `straggler` (advisory): error detail wraps with “data.” alone on the last line at 390.
False positives: none; ellipsis/clamp overflow on note/track/device is intentional, no page horizontal overflow. Normal/populated states have zero findings.

**Visual overlay:** Browse MCP paired-offline; headless Chrome/CDP + Vite + mocked Tauri IPC used. `impeccable live-server --background` on port 8400; preflight mutation ok; `detect.js` injected. Clean populated default: `[impeccable] No anti-patterns found.`, overlay DOM none. Error state (persisted draft, no Tauri): `[impeccable] 1 anti-pattern found` / `nested-cards`, overlay DOM created (`div.impeccable-overlay.impeccable-visible` + label “✦ NESTED CARDS”). Sheet open + command error with clean mock: no findings, overlay DOM 0. Server stopped with `stop --keep-inject`; no HTML file edited; no project source modified.

## Overall Impression

This is now a polished, calm, dependable mobile utility. The sheet is genuinely solid (portaled true bottom sheet covering the tabbar, inert shell, scroll lock, Tab trap both ways, Escape focus restore, scoped error with working retry). Capture is trustworthy: live verdict, Save as note, saved + Undo, drafts survive tabs. Color discipline holds: zero gradients/glows/purple, only one shadow (sheet), all measured text ≥6.78:1. What remains is fine-grained spatial semantics, one real detector finding in the capture-error state, onboarding small-screen/a11y polish, and a couple of ambiguous labels.

## What’s Working

1. **Sheet behavior is genuinely solid.** Portal to body; rect 390×251 ending at y=844 while tabbar starts 773 — truly covers tabbar; shell `inert` + `aria-hidden`; `body.overflow=hidden`; Tab/Shift+Tab wrap; Escape restores focus to “Show desktop controls” and removes inert. Command failure produces `.controls-sheet .notice` with working “Try again”; no inline notice leaks behind it.
2. **Capture flow is trustworthy.** Live preview (“Add reminder” + amber verdict + “Save as note”), saved row with Undo, draft survives tab switch; input 48px, tap targets ≥44px (one minor width exception), placeholder contrast 7.46:1.
3. **Color discipline holds.** Zero gradients, zero glows, zero purple; only sheet shadow. Measured contrast: muted on bg 7.74, muted on card 7.24, capture hint 6.78, amber on raised 9.89, green on bg 11.83, red on danger-soft 7.22; input border 3.15–3.47 ≥3:1.
4. **Console is clean.** 34 console entries across all states, all Vite debug; **0 warnings, 0 errors, 0 exceptions**. Both `history.pushState` and `state_proxy_equality_mismatch` warnings are gone. Note editor open + browser back still closes editor with no warning.

## Priority Issues

### [P2] Sync recovery strip is grouped with capture and pushes device strip/hint under the tabbar at 390

**What:** `.sync-banner` lives inside `.capture-zone` (8px from capture card, 32px to today band). In offline/pending/local at 390×844, content height grows to 868–877; device band bottom is 787–796 while tabbar top is 773 (pending ~14.5px under, stale ~70px under). In stale-live, band bottom is 843 and explanatory `.live-hint` (“Controls stay off…”) is hidden below tabbar at first paint; disabled pause/Controls buttons remain cut off. Topbar also repeats “Sync paused”/state title.

**Why it matters:** Proximity says sync problem belongs to capture; the explanation for disabled desktop controls is below the fold while disabled controls are visible, creating “is it broken?” uncertainty.

**Fix:** Move `.sync-banner` out of capture-zone into its own band (consistent 16–24px rhythm) or make it visually attached to topbar; trim Home band gap from 32→24 when banner present; when `liveStale` compact/omit mini-player or ensure strip + hint fit above tabbar. Consider topbar state as single summary and banner only actionable detail.

**Suggested command:** `/impeccable layout` (secondary `/impeccable distill`)

### [P2] Capture error renders a nested-card Notice inside the capture card

**What:** Detector found `nested-cards` on `form.capture > div.notice.error` in unmocked-Tauri/persisted-draft state; `.notice` has its own border/radius/background inside raised capture card. Detail produces a straggler (“data.” alone on second line at 390). Likewise sheet error (scoped correctly) grows the sheet 251→392px and consumes nearly half the sheet.

**Why it matters:** Nested card pattern is exactly the “box inside box” slop this redesign removed elsewhere; on error — when clarity is most needed — the capture rail looks assembled again.

**Fix:** In capture, render error as a flat inline status row (no card border/background/radius; icon/title + muted detail + Details toggle) inside `.capture-status` or directly below; keep Notice cards for standalone surfaces. Shorten error copy to avoid orphan word. In sheet, consider compact inline error bar (title + retry, Details collapsed) to avoid half-sheet growth.

**Suggested command:** `/impeccable harden` (copy via `/impeccable clarify`)

### [P2] Onboarding permission focus is invisible, blocked copy repeats, and fine print clips at 360×640

**What:** After “Enable notifications”/“Check again”, focus moves to `.permission-status` (`tabindex="-1"`, `outline: none`) — measured active SPAN with no visible focus indicator. Blocked state repeats “Notifications are blocked.” then “Blocked. Allow notifications…” (muted 13px status + amber note). At 360×640, `.fine` spans y=612→650 vs viewport 640, so trust line is cut mid-text and requires 10px scroll with no affordance.

**Why it matters:** Keyboard users lose their location after button disappears; repeated “Blocked” reads naggy; clipped trust copy (“Nothing is uploaded by default.”) looks like layout bug on small phones.

**Fix:** Give `.permission-status:focus-visible` a visible focus ring or keep focus on next control; style blocked status with signal and drop leading “Blocked.” from note; keep status row stable 44px. Add `@media (max-height: 700px)` tightening (h1/steps margins, gap 16→12, lede line-height, bottom padding-top 32→20) so fine print fits.

**Suggested command:** `/impeccable harden` + `/impeccable adapt` (copy via `/impeccable polish`)

### [P2] Spacing/radius rhythm is still not one scale, and long due preview causes layout shift

**What:** Home uses 32/16/8/10px gaps, padding 14px, device strip 10/14px, Reminders card 12px, add-form 10px, list gap 7px; dead space above fixed tabbar varies 11.5px (360) → 55.5px (390) → 126.5px (412). Capture height stays 165.39px for normal verdicts but jumps to **214.6px** when long due string wraps (verdict row 44→93.2px); long reminder title at 360 grows next card 68.8→89.6px and creates 19px scroll. Weak structural borders: `--line` 1.21–1.30:1, `--line-strong` 1.71–1.76, `--signal-line` 2.17–2.25; disabled Add transparent with ~1.3 border.

**Why it matters:** Directly relevant to “space between card/component too AI slop”; inconsistent rhythm and surprise growth make core screen feel less authored; faint card outlines rely on near-black contrast.

**Fix:** Codify a spacing scale (4/8/12/16/24/32) and apply to card padding, list gaps, band gaps; reserve a controlled max height/wrap or shorter due format for capture verdict; keep long-title growth contained; document border tokens as intentional decorative contrast (not UI control boundary) and give disabled Add a slightly clearer boundary if desired.

**Suggested command:** `/impeccable polish` (rhythm via `/impeccable layout`)

### [P3] “Next reminder” semantics + amber overload, and duplicate accessible names / double error announcement

**What:** Overdue “Take vitamins” appears under heading “Next reminder” with amber border, amber clock, amber “overdue” badge plus “5m ago” — three amber cues. Every Reminders row button uses `aria-label="Snooze 10 minutes"` / `"Mark reminder done"` with no reminder title. `Notice` error combines `role="alert"` with `aria-live="assertive"`. Also Undo hit area width **34.66px** (<44) though height 44; Controls icon still shares “sliders with dots” motif with Settings icon (labels distinct).

**Why it matters:** “Next” contradicts “overdue”; repeated amber dilutes the single signal color; screen-reader users cannot distinguish which reminder a button acts on; some readers may double-announce error.

**Fix:** Rename section “Up next” or split overdue line; use one amber emphasis cue (badge OR border/icon, not all three); include reminder title in button aria-labels (`Snooze ${title} by 10 minutes`); use `role="alert"` OR `aria-live="assertive"` on Notice; expand Undo hit width ≥44.

**Suggested command:** `/impeccable clarify` + `/impeccable harden`

## Persona Red Flags

**Sam (keyboard/screen reader)**
- Onboarding permission action drops focus onto 18px-tall span with `outline:none`; blocked copy repeats.
- Reminders repeated “Snooze 10 minutes” / “Mark reminder done” labels are indistinguishable by row.
- Positive: sheet trap verified wrap both directions and focus restore.

**Riley (offline/anxious)**
- Home shows “Sync paused” in topbar and again in amber strip that reads like capture feedback; “Controls stay off until the desktop reconnects” sits below tabbar at 390 while disabled pause/Controls buttons are cut off.
- Capture error nests a card inside capture card.

**Jordan (first-time, small Android phone)**
- On 360×640 onboarding fine print is cut mid-line; “Pair with desktop” jumps to Settings without immediate pairing field in view.
- “Next reminder” shows an overdue item; Reminders “10m” still relies on aria-label to mean snooze.

## Minor Observations

- **Controls vs Settings iconography:** equalizer (3 vertical bars + dots) is now distinct from Settings (horizontal slider rows + circles) and paired with text “Controls”; at 16px motif still similar, labels resolve it.
- **Local-only mode:** “Local only” topbar + “Pair with your desktop” strip + onboarding “Pair with desktop” + Settings “Pair this phone” — four pair-related surfaces before any notes exist.
- **Settings fallback:** unknown/empty `protection` renders “Plaintext file”; in a mock with `protection: "e2ee"` it showed “Key storage: Plaintext file” next to “E2E” mode. Verify backend value set or change fallback to “Unknown”.
- **Notes vs Home rows:** flat divider rows match well; Home `section-head` fixed 32px with negative margin on “All notes” sits visually close to divider; “All notes” 13px text action is smaller than Notes “New” primary.
- **Empty state:** `?empty=1` clean — “Nothing scheduled.” / “No notes yet.”, no orphan device band without desktop.
- **No horizontal overflow** at 320/360/390/412; all tap targets ≥44 except none height; Undo width 34.66.
- Long text @360 scrolls 19px, no horizontal overflow; at 320×640 content scrolls to 813, device strip below fold (expected).
- Sheet error Notice consumes nearly half sheet height when open; could be compact inline bar.

## Questions to Consider

1. Should sync recovery live inside capture zone as a helper, in its own band with 24px rhythm, or only as actionable detail attached to the topbar status?
2. What does a notch-native Home look like if capture is the only raised surface and everything below is spacing + hairlines rather than three rounded containers?
3. Should capture errors stay inside the raised composer as flat inline status (no nested card), and should sheet errors be a compact retry bar?
4. How much of onboarding’s technical vocabulary (“relay”, “ciphertext”, “SAS”) should be explained upfront versus progressively disclosed later?
5. Should overdue items be separated from “Up next” rather than relabeled inside Next reminder, and which single amber cue should win?
