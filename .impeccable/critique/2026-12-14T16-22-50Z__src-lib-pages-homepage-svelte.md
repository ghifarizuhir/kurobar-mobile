---
target: home mobile space between card, component and color too ai slop
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte"
target_fingerprint: "sha256:385f7950bcff659fa35e46517144e0cbd274106b134305468166ace17a461f4c"
target_path: /home/ghifari/kurobar-mobile/src/lib/pages/HomePage.svelte
timestamp: 2026-12-14T16-22-50Z
slug: src-lib-pages-homepage-svelte
closed: true
---
Method: dual-agent (A: ses_d8aaf4d03ffeQyJYfrWGlGQewL · B: ses_d8aaf4d01ffeDpsa51rmTh9t7R)

# KuroBar Mobile Home — Design Critique

Target: `src/lib/pages/HomePage.svelte` (Home mobile screen), with shared shell in `src/routes/+page.svelte`, `src/routes/+layout.svelte`, and `src/lib/components/Onboarding.svelte`.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Capture verdict and saved state are clear, but initial notes/reminders have no loading state (empty copy can flash), and topbar “Synced” conflicts with “2 changes waiting to sync.” |
| 2 | Match System / Real World | 3 | Mostly plain language, but “stale,” “live,” “Local only,” “Not paired,” and “Desktop offline” describe states in mixed engineering/product terms. |
| 3 | User Control and Freedom | 2 | No undo after capture on Home; typed text is lost on tab switch because Home has no draft persistence; tapping a recent note only routes to the Notes tab rather than opening that note. |
| 4 | Consistency and Standards | 2 | Home drops the eyebrow pattern still used by Notes/Reminders/Settings; capture title is 14px vs 15px card titles; icon badges are 30/34/32px with three radii; onboarding duplicates buttons with 46px/800 weight vs shared 44px/700; literal `›` glyph vs SVG icon set. |
| 5 | Error Prevention | 3 | Preview-before-commit, “Save as note” override, disabled stale controls, and humanized errors prevent mistakes well; Home capture text is not draft-protected against interruption. |
| 6 | Recognition Rather Than Recall | 3 | Labels and examples are visible; media/volume controls are hidden behind generic “Show controls,” and device relationship requires reconciling three separate cards/badges. |
| 7 | Flexibility and Efficiency | 2 | One-line parser is a genuine accelerator and Enter submits; no quick snooze/done from Home, no keyboard/recent-note shortcuts, media controls collapsed by default. |
| 8 | Aesthetic and Minimalist Design | 2 | Five identical cards at uniform 12px gaps with equal headings flatten hierarchy; redundant heading/placeholder/helper copy and duplicated status add noise; remote play button outranks capture. |
| 9 | Error Recovery | 3 | Strong humanized titles, raw details behind “Details,” preserved input, retry actions; some capture/live notices have no explicit retry action, and fallback copy is vaguer than the rest. |
| 10 | Help and Documentation | 3 | Onboarding, capture hints, and blocked-notification instructions are contextual; after Skip, Home has no help entry and “stale” is only explained by a small hint. |
| **Total** | | **26/40** | **Acceptable — significant improvements needed** |

All ten heuristics apply: this is an **Operate** app surface.

## Cognitive Load

Failed 3 of 8 checklist items → **moderate** cognitive load.

- **Single focus: FAIL** — Capture competes with four other cards; the 54px purple media pause button is the strongest focal point.
- **Grouping: FAIL** — Every junction is the same 12px gap and every block uses the same card chrome, so there is no macro-grouping between “today’s work” and “device/sync state.” Status is split across topbar, Desktop card, and Sync card.
- **Visual hierarchy: FAIL** — Same surface, border, radius, padding, and title weight across all cards; capture title is smaller than secondary card titles; disabled Add is visually weakest while purple media control is strongest.
- Pass: chunking, one-thing-at-a-time, minimal choices, working memory, progressive disclosure.

## Design Specificity Verdict

**LLM assessment: 4/10 — mostly category-interchangeable, with a few product-specific islands.** The cleanup removed the literal AI-template tells (gradients, glows, blur, floating shine logos, giant shadowed CTAs). What remains is still the default dark mobile productivity kit: near-black canvas, identical `#101219` rounded cards with 1px 10%-white borders, indigo `#6555e6` primary, violet `#8c7cff` accent, lavender links, pastel green/amber pills, 12–15px system sans, uniform 12px stack, icon-in-rounded-square motif, centered empty-state copy. Swap “kurobar” and the strings and this could be any notes/todo/SaaS companion app.

Product-specific islands that do exist: the black capsule notch mark; the onboarding line “Your notch, pocket-sized”; the one-line capture grammar and “20m laundry → reminder” example; desktop media remote; local-first/encrypted-relay pairing language; the genuinely thoughtful `humanizeError` system. The notch concept is represented visually only by a 26×10px outlined capsule that reads more like an empty toggle than a product signature.

**Deterministic scan:** Assessment B ran `impeccable detect --json` over `HomePage.svelte`, `+page.svelte`, `+layout.svelte`, and `Onboarding.svelte`: exit 0, `[]`, zero findings. A second scan through the rendered page over CDP also returned `[]`, exit 0. This is not a clean bill of health for the user’s concern: a temporary `/tmp` fixture with a gradient, glass, and purple glow produced 7 findings and exit 2, proving the detector was active. Flat violet-on-near-black and five identical rounded cards fall outside the rule set, so the aesthetic “AI slop” read is real but mechanically undetected.

**Visual overlay:** Browser evidence ran in headless Chrome (browse MCP was paired-offline). The overlay script was injected successfully (`IMPECCABLE_SCRIPT_LOADED`; console: `[impeccable] No anti-patterns found.`), and `impeccableDetectAsync`, `impeccableScanAsync`, and `impeccableAnalyzeVisualContrast` all returned `[]`. No overlay DOM or element picker was created; no reliable user-visible overlay exists. No project files were modified.

## Overall Impression

The core idea — one input that privately decides “reminder or note” and tells you before you commit — is strong and specific, and the error-recovery work is better than most local-first apps. But Home reads as five equal feature cards stacked at the same 12px rhythm, with a generic indigo/violet palette doing the emphasis work. The screen should feel like KuroBar’s notch: one calm hardware object with one live signal. Right now the notch is a tiny outline and the loudest shape is a generic purple play button.

## What’s Working

1. **Capture preview prevents silent misfiling.** The 220ms parse preview shows “Checking…,” then a reminder time with a “Save as note” override or an explicit note fallback. `aria-live`/`role="status"` are attached thoughtfully.
2. **Error recovery is designed, not bolted on.** `humanizeError()` turns raw backend failures into plain titles and next steps, keeps raw text behind “Details,” preserves typed capture text, and offers retry on load failures.
3. **Accessibility floor is solid where it counts.** All measured tap targets are ≥44px; muted text on card is 6.37:1, ink 17.7:1, white on primary 5.26:1; focus-visible rings exist; icon-only media buttons are labelled; headings are real `h1`/`h2`; tabs use `aria-current`.

## Priority Issues

### [P1] Uniform card stack and 12px rhythm flatten the screen and bury the primary action

**What:** At 390×844, all five modules are `.card` with identical `#101219` fill, 1px `rgba(255,255,255,.1)` border, 16px radius, 16px padding, and 15px/700 titles (capture is 14px/700). Every inter-card gap is exactly **12px** (`.home { gap: 12px }`); measured card spans 125.1→285.7→426.9→607.9→859.9. Document height is **1043px** (199px scroll). The fixed ~71px tab bar sits at y=773 and covers 83.6px of the Recent notes card; the Sync card starts entirely below the fold. At 360px wide the page grows to ~1108px and the Sync card flips taller by ~54px.
**Why it matters:** Users open Home to capture or check the next thing; instead five equal destinations compete. Uniform spacing removes the grouping that would let someone parse “today’s work” versus “device/status chrome” at a glance, and the 54px solid-purple pause button outranks the 44px disabled Add button.
**Fix:** Split Home into two visual bands — **Today** (dominant capture surface + next reminder) and **Device** (compact desktop strip + sync status, ideally combined). Use an intentional rhythm: ~8px within a group, 24–28px between groups, instead of 12px everywhere. Let capture own the page: de-emphasize its card border, raise input text to 16px, make enabled Add clearly primary, collapse Desktop when controls are hidden, and demote playback so only one element owns saturated purple.
**Suggested command:** `/impeccable layout` (follow with `/impeccable distill` or `/impeccable shape` if restructuring the bands).

### [P1] Palette and material language still read as generic dark-purple AI SaaS, not KuroBar

**What:** Tokens are `--bg #07080b`, `--surface #101219`, border `rgba(255,255,255,.1)`, `--accent #8c7cff`, `--primary #6555e6`, plus hard-coded lavender variants scattered across files: `#b9afff` (capture mark, text-action, onboarding step-mark), `#cfc8ff` (verdict, onboarding permission), `#a99cff` and `#e4e0ff` (active tab), `#9b8cff` (global eyebrow), and repeated `rgba(140,124,255,·)`. Violet appears roughly seven times on Home: capture icon chip, Add button, play button, “Show controls,” “All notes,” active tab, focus rings. The detector correctly finds no gradients/glows/glass, but the flat violet-on-black + identical 16px cards + pill badges are the generic read. The notch — the one unmistakable KuroBar object — is only a 26×10px outline.
**Why it matters:** The product’s specificity is being carried by copy and the wordmark, not the visual system. Five hard-coded violet tints beside one accent token is also a token-system smell that will drift.
**Fix:** Build a small palette from the notch: 2–3 surface elevations with clearer separation, one chromatic signal token reserved for primary action **or** live/due state (not decorative icons and every link), semantic pending/offline tokens instead of ad-hoc amber borders, and a typographic signature (tabular mono for clocks, durations, sync age). Scale the capsule mark in the header/onboarding so it reads as an object. Eliminate hard-coded lavender in Home/shell/onboarding.
**Suggested command:** `/impeccable colorize` or `/impeccable bolder` (use `/impeccable shape` first if replacing the visual world rather than refining it).

### [P2] Status labels contradict each other and capture copy repeats itself

**What:** Topbar shows green **“Synced”** while the Sync card says **“Synced with desktop”** and **“2 changes waiting to sync.”** In the unpaired state the same relationship is **“Local only”** (topbar), **“Desktop” + “offline”** (media card), and **“Not paired”** (sync card). A stale desktop shows neutral gray “stale” while the only amber cue is the card border. Capture repeats itself three times: heading “Add a note or reminder,” placeholder “Type a note or reminder,” helper “Type ‘20m laundry’ to set a reminder. Anything else is saved as a note.” Initial `loading` was removed, so empty copy (“Nothing scheduled. Add one above.”) can flash before data arrives.
**Why it matters:** Contradictory sync status is the fastest way to lose trust in a sync product; a user cannot tell whether notes are safe on the desktop. Three labels for “not connected” force reconciliation, and an empty-state flash looks like data loss.
**Fix:** One canonical status model rendered once: `Local only` / `Syncing…` / `Synced · 2m ago` / `Offline · 2 waiting`. Never show “Synced” while `pending_outbox > 0`. Replace “stale” with “Last seen 2m ago” or “Desktop offline.” Add a loading placeholder until initial `listNotes`/`listReminders` resolve. Cut capture copy to one helper line.
**Suggested command:** `/impeccable clarify` (with `/impeccable harden` for loading/state edge cases).

### [P2] Input affordance, typography, and component sizing drift

**What:** `.input` fill `#0b0d13` against card `#101219` is **1.04:1**, and its 1px 10%-white border is **1.30:1** against the card — both fail 3:1 non-text contrast for identifying the field. Focus relies on a thin border change plus 3px halo; the global `:focus-visible` outline is removed. The disabled Add applies `opacity:.4` to the whole control, computing to ~2.5:1 composite white-on-indigo and reading as broken rather than disabled. Text is compressed: card copy/meta 12–13px, input 14px, headings 12/13/14/15/26px, almost everything 700. Icon containers differ: capture 30×30 r10, clock 34×34 r11, onboarding step 32×32 r10. Onboarding uses bespoke `.primary` (46px, 800) and `.permission` (r11) while shared `.btn` is 44px, r13, 700; the next-reminder chevron is a literal `›` while other icons are stroked SVGs.
**Why it matters:** The input is the primary control; a 1.3:1 boundary makes it look like an empty recessed strip in glare or for low-vision users. A nearly invisible disabled CTA makes the main action feel missing on first open. Size/radius drift reads as assembled rather than designed.
**Fix:** Give the field a distinct surface or border ≥3:1 against the card and a focus state not dependent on color alone. Replace opacity-based disabled styling with an explicit disabled style whose label stays readable. Raise input to 16px and supporting text to ≥13–14px; use 600 for secondary labels. Standardize badge containers, card-title size, button heights, and chevrons via `Icon.svelte`.
**Suggested command:** `/impeccable typeset` + `/impeccable polish` (run `/impeccable audit` for non-text contrast).

### [P2] Mobile flow traps and onboarding dialog accessibility

**What:** Tapping a Recent notes row calls `onNavigate("notes")` only — it lands on the Notes list, not the tapped note. Home has no draft persistence (NotesPage has `writeDraft`/`noteDraft`; Home capture is component state and disappears on tab switch/unmount). Saved items have no undo on Home. Onboarding declares `role="dialog" aria-modal="true"` but focus stays on `BODY`, is not trapped, and Escape is unsupported; the sheet is top-anchored at y=12 and leaves **~305px of empty viewport** below it at 390×844.
**Why it matters:** A row with note title + chevron promises to open that note; landing on a list is a broken affordance. Losing a half-typed capture on interruption is exactly the mobile capture failure case. Without focus management, keyboard/screen-reader users navigate obscured Home content behind the modal, and the top-anchored sheet reads as unfinished.
**Fix:** Pass the selected note ID to NotesPage and open it (or remove the row affordance). Persist Home capture through the existing draft store or a shared composer. Add lightweight undo/confirmation for Home saves. On onboarding mount, focus the heading/first action, trap Tab, restore focus on close, support Escape, and anchor/size the sheet naturally with safe-area padding.
**Suggested command:** `/impeccable onboard` for the dialog and `/impeccable harden` (or `/impeccable adapt`) for flow/state retention.

## Persona Red Flags

**Casey (Distracted Mobile User)**
- Types a half-thought into capture, switches to Notes, returns: the capture text is gone — Home unmounts and there is no draft store.
- The primary Add action is at the top of a 1043px page and looks disabled at rest; the loudest control is a 54px desktop pause button mid-page.
- At first viewport the fixed 71px tab bar covers the second/third note row and the Sync card is below the fold; at 360px the page grows to ~1108px.
- “Show controls,” volume, and transport are behind a text link; no one-tap snooze/done for the next reminder.

**Sam (Accessibility-Dependent User)**
- Onboarding is a modal dialog but focus remains on `BODY`; Tab reaches background Home controls, and Escape does not dismiss.
- Capture input has a 1.30:1 border and 1.04:1 fill difference from its card; the 14px input and 12–13px metadata are small.
- Icon-only media buttons are labelled and tap targets are ≥44px, but the live media heading is just “Studio MacBook” without “Desktop” context, and status changes are not in an `aria-live` region.

**Jordan (Confused First-Timer)**
- Unpaired state shows “Local only,” “Desktop offline,” and “Not paired” simultaneously; Jordan cannot tell whether the desktop is off, the phone is unpaired, or sync is broken.
- The media card appears before Recent notes with a track title and a big purple pause button; without the small offline hint it is unclear whether KuroBar controls the desktop or plays audio on the phone.
- Capture heading, placeholder, and hint all repeat “note or reminder,” while the useful rule (“20m laundry” → reminder) is buried in the third line; “All notes” and “Show controls” share the same lavender bold style, so the next step is not obvious.

## Minor Observations

- Horizontal alignment drifts: topbar/brand starts at 16px, content/cards at 14px, tabbar inner padding 10px.
- At exactly 360px the `.sync-teaser` media query flips the button below the copy and adds ~54px height; copy wraps with an orphaned “sync.” line.
- The rhythm is arbitrary rather than scaled: gaps 12, card padding 16, page gutter 14, card-head margin 12, inner gaps 10/11/12/14, note-list gap 6, verdict gap 3.
- Radii drift: cards 16, tabs 14, inputs/buttons/next-reminder 13, note rows/clock 11, capture mark 10, pills 999, onboarding sheet 20.
- Global `.eyebrow` remains in `+layout.svelte` and is still used on Notes/Reminders/Settings while Home removed its eyebrows; Home feels like a different generation.
- Icon badges differ at 30/34/32px; onboarding buttons differ from shared buttons (46px/800 vs 44px/700).
- `prefers-reduced-motion` is not considered for the progress-bar width transition.
- `Icon.svelte` lacks a chevron; Home and Notes use a text `›` at different sizes (1.25rem vs 1.375rem).
- Only app console warning: `[svelte] state_proxy_equality_mismatch`.
- Contrast otherwise passes: muted on card 6.37:1, ink 17.7:1, white on primary 5.26:1, green badge 12.5:1.

## Questions to Consider

1. If the notch is KuroBar’s one unmistakable object, why is the most prominent shape on Home a generic purple circle, and why does the notch appear only as a 26×10px outline?
2. What if Home did only two things — capture and the next reminder — while Desktop media and Sync collapsed into one compact status strip? Would the screen fit one viewport with a clear peak?
3. Does “Synced” mean “caught up”? If not, what should a user see when 2 changes are still waiting?
4. What would a confident, non-purple KuroBar look like — hardware-black surfaces, one signal color reserved for live/due states, and tabular mono for times and sync age?
5. Should the recent-note row be a shortcut into that note, or is the Notes list the intended destination? The chevron promises one thing and the handler does another.
