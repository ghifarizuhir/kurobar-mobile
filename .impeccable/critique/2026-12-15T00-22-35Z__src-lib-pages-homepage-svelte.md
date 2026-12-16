---
target: home mobile space between card, component and color too ai slop (post-fixes)
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:/home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte"
target_fingerprint: "sha256:25bcf9e91f57222367204df59a09489b4acf577f696ad9f6c6d2c1378ca9ab67"
target_path: /home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte
timestamp: 2026-12-15T00-22-35Z
slug: src-lib-pages-homepage-svelte
---
Method: dual-agent (A: ses_d88f6ed61ffewc5hMI3udiWJvy · B: ses_d88f6ed5dffe5Il9YUcNO1PD5B)

# KuroBar Mobile Home — Design Critique (post-fixes)

Target: `src/lib/pages/HomePage.svelte` with shared shell in `src/routes/+page.svelte`, `src/routes/+layout.svelte`, and `src/lib/components/Onboarding.svelte`, plus `Notice.svelte`, `NotesPage.svelte`, `RemindersPage.svelte`, `SettingsPage.svelte`, `sync.ts`, `drafts.ts`.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Capture rail, sync badge/banner, skeletons and sheet states are clear; busy capture shows only “…” and desktop-control failures render behind the open sheet |
| 2 | Match System / Real World | 3 | Mostly plain language; “Desktop offline” misstates a sync/relay failure (`connected=false` when the sync loop cannot complete), onboarding leans on relay/ciphertext/SAS before context |
| 3 | User Control and Freedom | 3 | Undo, drafts, Escape/backdrop close and cancel paths strong; dismissing a reminder and saving a reminder from capture have no undo, note delete uses native `confirm()` |
| 4 | Consistency and Standards | 3 | Cards, hairlines, mono metadata and amber semantics cohesive; the same sliders glyph means Settings, pairing, and Desktop controls; Home note save has Undo while reminder save does not |
| 5 | Error Prevention | 3 | Preview-before-commit, draft persistence, unsaved-change guard, unpair warning and disabled states prevent most mistakes; instant reminder dismissal and late pairing-link validation remain |
| 6 | Recognition Rather Than Recall | 3 | Labels mostly visible; icon-only sliders control on desktop strip has no visible clue, and Reminders’ “10m” button requires knowing it means snooze |
| 7 | Flexibility and Efficiency | 2 | Enter submits, Escape closes, capture fast and keyboard focus managed; no global shortcuts, batch actions, or quick swipe/undo for reminder completion; search only on Notes |
| 8 | Aesthetic and Minimalist Design | 3 | Restrained, no gradient/glow clutter, hierarchy clear at rest; sync banner adds another full card of equal weight, empty Home is under-designed |
| 9 | Error Recovery | 3 | Humanized Notices, Details disclosure, retry actions and draft recovery work well; desktop-control command errors hidden behind the modal, Reminders action errors have no retry action |
| 10 | Help and Documentation | 3 | Onboarding, inline capture syntax, notification recovery and Settings → Advanced are useful; no persistent help surface and some onboarding terms assume prior knowledge |
| **Total** | | **29/40** | **Good** |

All ten heuristics apply (Operate surface). No `n/a`.

## Cognitive Load

8/8 pass → **Low**.

- Single focus (capture first and strongest), chunking, grouping (raised capture vs quieter modules, hairline notes), visual hierarchy (pass with caveat: sync banner competes and pushes desktop strip below the fold at 390×844), one thing at a time, minimal choices, working memory, progressive disclosure.

## Design Specificity Verdict

**LLM assessment: 6/10 — behaviorally authored, visually only partly.** The interaction model is recognizably KuroBar: one capture field that classifies reminder vs note while typing, honest local-first sync vocabulary, live desktop-media strip with stale/offline containment, hardware-black notch capsule mark, amber reserved for time signal/urgency/focus. Onboarding and capture-rail copy are product-specific.

Visually, Home is still a vertical stack of similarly sized dark cards: raised capture card, sync banner card, next-reminder card, desktop card, with hairline note rows the only quieter module. Remove the 30×11 capsule and the labels, and much of the shell could be a generic dark notes/tasks app. Color and effects slop is gone; the remaining specificity gap is structural, not decorative.

**Deterministic scan (Assessment B):** CLI `impeccable detect --json` over 8 Svelte files: exit 0, `[]` (0 findings). Rendered CDP scan (`--cdp` on live mocked app at 390×844): exit 0, `[]`. No false positives observed. Earlier probe fixtures confirm the detector is active; zero findings is genuine for the regex/URL rules.

**Visual overlay:** Browse MCP paired-offline, so headless Chrome/CDP + local Vite + mocked Tauri IPC was used. `impeccable live-server --background` ran on port 8400; injected `detect.js` via CDP loaded successfully (`impeccableScan()` returned `[]`; console logged twice `[impeccable] No anti-patterns found.`). **Overlay DOM created: NO** — no overlay nodes/shadow hosts; zero findings means the findings overlay never rendered. `live-server stop --keep-inject` stopped port 8400; no project HTML injected; no source files modified.

## Overall Impression

This is now a clean, calm, hardware-black mobile utility with a genuinely strong core interaction. The capture rail never moves (165.39px across idle, checking, reminder/note verdict, saved, restored), contrast is uniformly safe, and the modal/inert mechanics work. Remaining issues are targeted polish: failures inside the controls sheet are invisible behind it, the sync recovery banner is overweight and mislabels relay failures, the controls trigger borrows the Settings icon, the sheet seam against the dimmed tabbar looks accidental, and onboarding notification success drops focus/announcement.

## What’s Working

1. **Capture rail stability is solid.** Measured at 360×800, 390×844, 412×915: capture height stayed **165.39px**, status rail **44px** across idle, checking, reminder verdict, note verdict, saved note, and restored input. Raised `#171a1f` surface with 0.18 white border makes capture the single loud module.
2. **Restrained palette and physical discipline.** No gradients; no box-shadows on Home (only sheet shadow + input focus halo). Amber reserved for signal/due/focus/progress; green for sync/saved. Tested text contrast **6.78:1–18.07:1**; input border **3.15:1** vs capture raised / **3.47:1** vs input bg; all tested interactive targets ≥44×44 at 360/390/412.
3. **Overlay/state mechanics mostly pass.** Controls sheet appended under `<body>` via `.controls-layer`; `.shell` becomes `inert` + `aria-hidden`; body scroll locks; Tab wraps volume→close and Shift+Tab close→volume; Escape closes and restores focus to “Show desktop controls”. Onboarding also makes shell inert, locks scroll, traps focus, restores state; Skip 44×44; shell state restored after close.
4. **Regression checks pass.** Offline/pending/local banner at y 312.08–397.66, above fold. Cross-tab note/reminder flows propagate; Home draft persists; Save-as-note + Undo restores input; `state_proxy_equality_mismatch` warning is gone (0 matches in console and vite log).

## Priority Issues

### [P1] Desktop-control command errors render behind the open sheet

**What:** `command()` writes to `liveError`, and `liveFriendly` renders a `<Notice>` inside `.device-band` in the Home shell. While the sheet is open, the sheet is portaled outside the shell on a higher layer, shell is `inert`, and backdrop covers it. If play, next, mute, or volume fails, the explanation is hidden behind the modal.

**Why it matters:** The user taps a control, nothing appears to happen, and the recovery text is invisible — turning a recoverable sync/backend error into apparent app failure.

**Fix:** Render a sheet-scoped status/Notice inside `.controls-sheet` for `liveFriendly` (or move shared error state into the dialog while open), with a retry path and polite/assertive live region. Keep inline strip error for failures when sheet is closed.

**Suggested command:** `/impeccable harden`

### [P2] Sync recovery is a full card, and its offline headline misdiagnoses the cause

**What:** On offline/pending, a 70–85.6px banner card is inserted between capture and Next reminder. At 390×844 scrollH rises to **932–979**; device strip begins at y 752 while tabbar starts at 773, so it is cut off at rest. Banner shares the same 16px radius/surface weight as Next reminder/device strip. It says “Desktop offline” whenever paired sync is disconnected, even though `connected=false` is set when the sync loop cannot complete against the relay/network; topbar simultaneously says “Offline”.

**Why it matters:** Recovery becomes a visual peer of Today’s primary content, pushes live desktop state below the fold, and directs users to check the desktop when the phone/relay connection is the suspect.

**Fix:** Make sync recovery a compact single-row strip or attach it visually to topbar status; reserve full cards for primary modules. Use a cause-neutral title (“Sync paused” / “Can’t reach relay”) with “Last synced… · 1 change waiting” retained. Keep local-state pairing prompt quieter than failure states.

**Suggested command:** `/impeccable layout`

### [P2] Desktop-controls button reuses the Settings sliders glyph

**What:** Device strip’s “Show desktop controls” button uses `Icon name="settings"`, the same sliders glyph as bottom-nav Settings tab and pairing step in onboarding. The strip button has only `aria-label`, no visible label.

**Why it matters:** Two different destinations on Home share one symbol; a sighted user can expect the strip button to open app Settings rather than a media/volume panel. Repeated glyph weakens icon vocabulary across onboarding and Settings.

**Fix:** Give desktop controls a distinct icon (playback/equalizer sliders or chevron-up/“Controls” micro-label) and reserve Settings glyph for Settings. Make the control visibly labeled at least on the compact strip.

**Suggested command:** `/impeccable clarify`

### [P2] Bottom sheet sits flush against an inert, dimmed tabbar

**What:** Measured at 390×844: sheet bottom 773, tabbar top 773, gap **0px** (same at 360: 729/729; 412: 844/844). Positioned with `bottom: calc(71px + env(safe-area-inset-bottom))`, duplicating tabbar rendered height. Backdrop dims still-visible tabbar, shell is inert, so nav looks usable but is not.

**Why it matters:** Seam reads as a layering accident rather than finished modal; hardcoded `71px` couples HomePage to tabbar layout, so any tabbar height/safe-area change makes the sheet float or overlap.

**Fix:** Either true modal sheet (`bottom: 0`, safe-area padding, cover/occlude tabbar cleanly) or floating sheet lifted 8–12px above nav with visible gap and tabbar fully obscured behind backdrop. Replace hardcoded 71px with shared CSS custom property from shell.

**Suggested command:** `/impeccable layout`

### [P2] Onboarding notification success drops keyboard focus and is silent to screen readers

**What:** With notification permission initially `prompt`, clicking “Enable notifications” removes the button and replaces it with `<span class="enabled">Notifications enabled</span>`. Verified active element after async grant: **`BODY`**. New status has no ancestor with `aria-live`.

**Why it matters:** Keyboard/screen-reader user loses their place and gets no confirmation; next Tab restarts from top of dialog.

**Fix:** Put permission result in persistent `role="status" aria-live="polite"` region, keep action area layout stable, move focus to status/stable wrapper after grant. Do same for blocked/check-again transition.

**Suggested command:** `/impeccable onboard`

## Persona Red Flags

**Jordan (First-Timer)**
- Onboarding leans on “encrypted relay”, “ciphertext”, and “Hub → Devices & Sync” before explaining what a relay is; pairing step’s sliders icon reinforces wrong mental model.
- Home after Skip: “Nothing scheduled.” / “No notes yet.” does not teach that typing `20m laundry` above creates a reminder; disabled Add plus placeholder may read as fixed example rather than live control.
- Reminders’ “10m” button looks like a duration with nothing visible saying “Snooze”; only aria-label does.

**Sam (Accessibility-Dependent)**
- “Enable notifications” in onboarding loses focus to `<body>` and is not announced on success.
- Desktop controls trigger is an unlabeled sliders glyph visually; command failure inside sheet is outside dialog and behind inert shell, neither visible nor announced in context.
- Topbar sync button measured at `y=-1.5` with height 44 inside 41px sticky bar; 2px focus outline can clip at top edge of viewport.

**Casey (Distracted Mobile)**
- Capture/Add sit in top third (y≈115–280), outside thumb zone; nav occupies bottom while inactive.
- Offline/pending adds 86px banner, pushing desktop strip below tabbar at 390×844; live controls become scroll-and-reach while dimmed tabbar under sheet invites a tap that actually closes the sheet.
- Note capture offers Undo, but reminder capture and reminder completion do not; accidental tap on ✓ or erred save has no immediate recovery.

## Minor Observations

- **Remaining real warning:** `NotesPage.svelte` uses direct `history.pushState` in `pushEditorHistory`, triggering 3× SvelteKit router warnings per run (`Avoid using history.pushState… use pushState/replaceState imports from $app/navigation`). No functional failure observed.
- Empty Home after Skip is under-designed: capture card, “Nothing scheduled.”, “No notes yet.”, then blank field; one example line per empty state would teach the model without another card.
- Reminder capture confirmation has no Undo while note capture does; consider matching Undo or short-lived Saved action.
- Topbar sync button geometry (`y=-1.5`, h=44 inside 41px header) extends hit area outside header background; focus ring can clip.
- Overdue Next reminder uses neutral border while Reminders due cards use `--signal-line`; amber badge/icon is enough but emphasis differs slightly.
- 360×800 default scrolls 14px (scrollH 814 vs 800) due to 96px bottom padding; no content hidden, after scroll 24.5px clearance from tabbar.
- Onboarding at 360×600 scrolls 58px; Skip scrolls off-screen (not sticky), Pair/fine reachable. Fits without scroll at 360×800, 390×844, 412×915.
- No horizontal overflow at 360/390/412; long text handled by ellipsis/clamp without breakage.
- Radii now only 6/12/16/999px; hard-coded `rgba(255,255,255,…)`/`rgba(0,0,0,…)` literals remain for borders/hovers/backdrop/shadows instead of tokens (no visual glows/gradients).

## Questions to Consider

1. If the 30×11 notch capsule were removed, would Home still read as KuroBar, or just a well-built dark notes app?
2. What if only capture were a raised surface, and Next reminder, notes, and desktop state were separated by spacing and hairlines instead of four similar rounded containers?
3. Should sync recovery ever interrupt Today as a full card, or should it live as one compact line attached to the persistent topbar status?
4. Should desktop controls become an inline expand or a true bottom sheet that covers the tabbar, rather than floating flush against an inert nav?
5. What would a notch-native capture rail look like if it leaned further into the hardware metaphor instead of reading as a text input inside a card?
