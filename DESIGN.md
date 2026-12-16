---
name: "KuroBar Mobile"
description: "A quiet, hardware-black Android companion with one amber signal."
colors:
  notch-black: "#08090a"
  surface-graphite: "#111315"
  surface-raised: "#171a1f"
  surface-strong: "#1b1e23"
  surface-input: "#0d0f12"
  surface-hover: "rgba(255, 255, 255, 0.05)"
  surface-hover-strong: "#22262c"
  surface-active: "rgba(255, 255, 255, 0.07)"
  paper-white: "#f2f4f6"
  soft-chalk: "#c4c9d1"
  cool-ash: "#9aa2af"
  ink-inverse: "#0b0c0e"
  hairline: "rgba(255, 255, 255, 0.09)"
  hairline-strong: "rgba(255, 255, 255, 0.18)"
  hairline-hover: "rgba(255, 255, 255, 0.28)"
  control-line: "#626974"
  signal-amber: "#ffb454"
  signal-soft: "rgba(255, 180, 84, 0.11)"
  signal-line: "rgba(255, 180, 84, 0.34)"
  focus-halo: "rgba(255, 180, 84, 0.16)"
  confirm-sage: "#8fd7aa"
  confirm-soft: "rgba(143, 215, 170, 0.1)"
  confirm-line: "rgba(143, 215, 170, 0.3)"
  alert-coral: "#ff8f8f"
  alert-soft: "rgba(255, 143, 143, 0.1)"
  alert-line: "rgba(255, 143, 143, 0.32)"
  scrim: "rgba(0, 0, 0, 0.55)"
typography:
  display:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.045em"
  headline:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.01em"
rounded:
  badge: "6px"
  control: "12px"
  card: "16px"
  pill: "999px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "20px"
  space-6: "24px"
  space-7: "28px"
  space-8: "32px"
components:
  button-primary:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.ink-inverse}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink-inverse}"
    rounded: "{rounded.control}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.control}"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.alert-coral}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "44px"
  input:
    backgroundColor: "{colors.surface-input}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.control}"
    padding: "0 13px"
    height: "48px"
  card:
    backgroundColor: "{colors.surface-graphite}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.card}"
    padding: "16px"
  card-raised:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.card}"
    padding: "16px"
  sheet:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.card}"
    padding: "16px"
  badge-neutral:
    backgroundColor: "rgba(255, 255, 255, 0.04)"
    textColor: "{colors.soft-chalk}"
    rounded: "{rounded.badge}"
    padding: "3px 7px"
  badge-success:
    backgroundColor: "{colors.confirm-soft}"
    textColor: "{colors.confirm-sage}"
    rounded: "{rounded.badge}"
    padding: "3px 7px"
  badge-warning:
    backgroundColor: "{colors.signal-soft}"
    textColor: "{colors.signal-amber}"
    rounded: "{rounded.badge}"
    padding: "3px 7px"
  notice-error:
    backgroundColor: "{colors.alert-soft}"
    textColor: "{colors.alert-coral}"
    rounded: "{rounded.card}"
    padding: "11px 13px"
  nav-tabbar:
    backgroundColor: "{colors.notch-black}"
    textColor: "{colors.cool-ash}"
    height: "71px"
  nav-tab-active:
    backgroundColor: "{colors.surface-active}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.control}"
---

# Design System: KuroBar Mobile

## Overview

**Creative North Star: "The Quiet Signal"**

KuroBar Mobile is a pocket instrument, not a marketing surface. Its visual world is built from nearly black hardware surfaces, fine hairline rules, and one warm amber lamp that marks what needs attention. The layout is compact and deliberate, with generous 44px touch targets and visible boundaries so that work feels fast rather than dense. The KuroBar K mark, shared with the desktop core, is the brand mark; everything else stays quiet around it.

Depth is tonal. Surfaces step from the app background through graphite cards to raised capture panels, with borders doing the work that shadows usually do. The only structural shadow belongs to the desktop-controls bottom sheet. Color is reserved for state: Signal Amber for attention and active cues, Confirm Sage for successful or enabled states, and Alert Coral for failures and destructive actions.

The system should feel **quiet, exact, and instrument-like**. It rejects the old blue-purple gradient language: no glows, no glassmorphism, no decorative color washes. Type is system-native and hierarchy comes from weight and tight tracking; the monospace face is kept for time, counts, volume, and identifiers.

**Key Characteristics:**
- Hardware-black base with stepped graphite surfaces and hairline borders.
- One Signal Amber accent; sage and coral exist only as status colors.
- System sans-serif for reading; monospace for timestamps, counters, volume, and identifiers.
- Rounded 12px controls and 16px cards; 6px badges; pill-shaped notch and circular media controls.
- Flat-by-default surfaces; a single structural sheet shadow.
- Touch-first: 44px minimum targets, 48px inputs, 16px page gutters, safe-area respect.
- Plain sentence-case copy with lowercase status badges and paired icon/text cues.

## Colors

The palette is a near-black hardware stack with one warm Signal Amber accent and two semantic status families.

### Primary

- **Signal Amber** (`{colors.signal-amber}`): the only expressive accent. Used for the active capture verdict, overdue reminders, sync warnings, focus rings, playback progress, and the main play control. Keep it scarce.
- **Signal Amber Mist** (`{colors.signal-soft}`): tinted background for warning banners, warning badges, and blocked-permission panels.
- **Signal Amber Line** (`{colors.signal-line}`): 1px boundary for warning and attention surfaces.
- **Signal Halo** (`{colors.focus-halo}`): the 3px focus bloom around active inputs.

### Status

- **Confirm Sage** (`{colors.confirm-sage}`): success text, enabled badges, and confirmed states.
- **Confirm Sage Mist** (`{colors.confirm-soft}`) and **Confirm Sage Line** (`{colors.confirm-line}`): success badge and notice fills and borders.
- **Alert Coral** (`{colors.alert-coral}`): error titles, destructive actions, and inline failure text.
- **Alert Coral Mist** (`{colors.alert-soft}`) and **Alert Coral Line** (`{colors.alert-line}`): error notice fills and borders.

### Neutral

- **Notch Black** (`{colors.notch-black}`): the app background, status-bar surround, and tab bar base.
- **Surface Graphite** (`{colors.surface-graphite}`): default cards, list surfaces, and device strips.
- **Raised Graphite** (`{colors.surface-raised}`): the quick-capture card, one tonal step above ordinary cards.
- **Strong Graphite** (`{colors.surface-strong}`): filled buttons, the bottom sheet, and circular media controls.
- **Input Black** (`{colors.surface-input}`): inputs, textareas, raw diagnostic blocks, and recessed panels.
- **Hover Veil** (`{colors.surface-hover}`), **Hover Graphite** (`{colors.surface-hover-strong}`), and **Active Veil** (`{colors.surface-active}`): hover and selected states for rows, ghost buttons, and active tabs.
- **Paper White** (`{colors.paper-white}`): primary text and the fill of the primary button.
- **Soft Chalk** (`{colors.soft-chalk}`): secondary text, dense labels, and supporting detail.
- **Cool Ash** (`{colors.cool-ash}`): muted hints, metadata, placeholders, and inactive navigation.
- **Ink Inverse** (`{colors.ink-inverse}`): text placed on Paper White primary buttons.
- **Hairline** (`{colors.hairline}`): decorative card outlines, list dividers, and section separators.
- **Hairline Strong** (`{colors.hairline-strong}`): button borders and raised-control outlines.
- **Hairline Hover** (`{colors.hairline-hover}`): hover borders on filled controls.
- **Steel Control Line** (`{colors.control-line}`): the 3:1+ boundary for inputs and textareas.
- **Night Scrim** (`{colors.scrim}`): the backdrop behind the desktop-controls sheet.

### Named Rules

**The One Signal Rule.** Signal Amber is the only expressive color. A screen with no amber is normal; amber is never a decorative wash or a second primary action.

**The Solid Surface Rule.** No gradients, glows, glassmorphism, or colored shadows on surfaces or text. Depth comes from surface steps and hairlines.

**The Boundary Rule.** Hairline is for decoration and separation; interactive control boundaries use Hairline Strong, Steel Control Line, or stronger so controls stay identifiable.

## Typography

**Display Font:** System UI sans (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`)
**Body Font:** System UI sans, same stack
**Label/Mono Font:** `ui-monospace, SFMono-Regular, Menlo, monospace` for timestamps, counters, volume values, identifiers, and raw crash output.

**Character:** Native, compact, and unsentimental. The system uses no custom display face; hierarchy is carried by weight (600–700) and tight negative tracking on large sizes, not by decorative type or color.

### Hierarchy

- **Display** (700, 1.875rem/30px, line-height 1.02, tracking -0.045em): onboarding welcome headline only.
- **Headline** (700, 1.75rem/28px, line-height 1.05, tracking -0.03em): page titles (`Today`, `Notes`, `Reminders`, `Settings`).
- **Title** (700, 1.125rem/18px, line-height 1.3, tracking -0.015em): card titles such as `Add a note or reminder`; section labels use 0.8125–0.9375rem at weight 600–700.
- **Body** (400, 0.875rem/14px, line-height 1.5): supporting copy, descriptions, list rows, and empty states. Inputs and the note editor step up to 1rem/16px; the onboarding lede is 0.9375rem/15px with line-height 1.5 and a 34ch max width.
- **Label** (600, 0.75rem/12px, line-height 1.35, letter-spacing 0.01em): badges and tab labels. Buttons use 0.875rem/600; small text actions use 0.8125rem/600; section labels use 0.8125rem/600.
- **Mono** (0.8125rem for timestamps and metadata, 0.75rem for counters and progress): tabular numerals, with -0.01em tracking in dense meta lines.

### Named Rules

**The Tight Tracking Rule.** Large headings tighten (-0.03 to -0.045em); body and labels stay near neutral; mono metadata stays tabular. Do not apply display tracking to body copy.

**The Quiet Weight Rule.** Use weight before color to create hierarchy. Semantic color belongs to status, not to ordinary headings.

## Layout

The app is a single-column mobile shell capped at 560px and centered on wider screens. Content uses a 16px side gutter, 4px top padding, and bottom padding equal to the tab bar height plus 10px. A sticky top bar (minimum 48px) holds the notch wordmark and sync state; a fixed bottom tab bar (71px plus the Android safe-area inset) holds four equal destinations: Home, Notes, Reminders, and Settings.

Vertical rhythm is generous between bands: Home uses 32px between major bands when sync is healthy and tightens to 16px when a sync banner needs attention. Cards use 16px internal padding; compact list rows are at least 48px high; controls are 44px minimum; primary capture and inputs are 48px high. Reminders and Notes keep dense lists scannable with hairline separators rather than extra cards.

Spacing follows the 4px scale (`space-1` through `space-8`: 4, 8, 12, 16, 20, 24, 28, 32px). The scale is the default; one-off values require a measured reason. Onboarding is a fixed full-screen layer with a 400px inner column and 20px side padding, tightening spacing below a 700px viewport height. Narrow layouts should never scroll horizontally; long names, titles, and metadata truncate or clamp (two lines for titles, ellipsis for rows and metadata).

## Elevation & Depth

The system is flat by default and tonal by design. Depth comes from a five-step surface ladder — Notch Black, Surface Graphite, Raised Graphite, Strong Graphite, and Input Black (recessed) — plus hairline borders. Cards, buttons, and inputs cast no shadow.

The desktop-controls bottom sheet is the one structural exception: it sits above a Night Scrim backdrop and casts the only shadow token, `0 18px 48px rgba(0, 0, 0, 0.55)`. Input focus uses a 3px Signal Halo ring, not a glow; global keyboard focus uses a 2px Signal Amber outline with 2px offset.

### Shadow Vocabulary

- **Sheet lift** (`box-shadow: 0 18px 48px rgba(0, 0, 0, 0.55)`): only the desktop-controls bottom sheet.
- **Focus halo** (`box-shadow: 0 0 0 3px rgba(255, 180, 84, 0.16)`): inputs on focus, paired with a Signal Amber border.

### Named Rules

**The One Shadow Rule.** Only the desktop-controls sheet casts a shadow. No ambient elevation on cards, buttons, or inputs.

**The Tonal Step Rule.** To raise a surface, move one step up the graphite ladder and keep the hairline border; do not add a shadow.

## Shapes

Forms are soft but restrained: 16px corners for cards and notices, 12px for controls, inputs, and tabs, 6px for badges, and full pills for status dots and circular media controls. Borders are 1px solid throughout; there are no thick outlines and no clipped or notched card polygons.

The brand mark is the shared KuroBar K symbol from core (`kurobar-mark.svg`): 28×28px in the top bar and onboarding. It has no gradient, glow, or custom recolor. Icons are 24px-viewBox line icons with 1.8 stroke, round caps and joins, colored by `currentColor`; they ship at 14–22px.

## Components

### Buttons

- **Shape:** 12px radius (`--radius-control`), 44px height; the capture submit is 48px.
- **Primary:** Paper White fill with Ink Inverse text; 0.875rem/600 weight; padding 0 14px. Hover lightens to `#ffffff`; disabled becomes transparent with Cool Ash text and Hairline Strong border.
- **Ghost / Secondary:** Transparent fill with Hairline Strong border and Paper White text; hover uses Hover Veil. Destructive ghost buttons use Alert Coral text and Alert Coral Line border.
- **Focus:** 2px Signal Amber outline with 2px offset, globally on `:focus-visible`.
- **Text actions:** minimum 44px high, 0.8125rem/600, transparent, underline on hover.
- **Round controls:** 44px circular controls in Strong Graphite with Hairline Strong borders; the main play control is 52px with Signal Amber text and Signal Amber Line border.

### Status Badges

- **Style:** 6px radius, 3px 7px padding, 0.75rem/600, 1px border, nowrap, lowercase text.
- **Variants:** neutral uses `rgba(255, 255, 255, 0.04)` with Soft Chalk text and Hairline border; success uses Confirm Sage Mist/Line/Sage; warning uses Signal Amber Mist/Line/Amber.

### Cards / Containers

- **Corner Style:** 16px radius (`--radius`).
- **Background:** Surface Graphite for default cards, Raised Graphite for the quick-capture card, Strong Graphite for the sheet.
- **Border:** 1px Hairline for default cards; 1px Hairline Strong for the raised capture card.
- **Internal Padding:** 16px; compact reminder cards use 12px; list rows use hairline dividers instead of individual cards.
- **Notice cards:** 16px radius, padding 11px 13px, semantic mist fill, semantic line border, semantic title color; title 0.875rem/700, detail 0.8125rem/1.5.

### Inputs / Fields

- **Style:** 48px height (reminder form 44px), 12px radius, Input Black background, 1px Steel Control Line border, 13px horizontal padding, 1rem text.
- **Focus:** Signal Amber border plus a 3px Signal Halo box-shadow; no outer outline.
- **Placeholder:** Cool Ash at full opacity.
- **Textarea:** 12px radius, 13px padding, min-height 260px, 1rem/1.6 notes body, vertical resize allowed.
- **Error / Disabled:** errors appear as separate inline notice rows or semantic notices, never as a red border on the input; disabled controls use opacity-free tonal flattening (Surface Graphite, Cool Ash, Hairline border).

### Navigation

- **Top bar:** sticky, 48px minimum, Notch Black background; 28×28px KuroBar K mark plus lowercase `kurobar` at 0.875rem/700; sync state at 0.8125rem/600 with a 7px status dot (Confirm Sage when synced, Signal Amber when attention is needed).
- **Bottom tab bar:** fixed, 71px plus safe-area inset, Notch Black, 1px Hairline top border, 4 equal columns, 8px 12px padding. Tabs are 54px high with 12px radius; active tab uses Active Veil fill and Paper White; inactive tabs use Cool Ash. Labels are 0.75rem/600 with 0.01em tracking; icons are 20px.
- **Mobile treatment:** safe-area padding is always included; the bar sits inside the system navigation area rather than drawing edge-to-edge behind it.

### Signature Components

**Quick Capture.** The top of Home is a Raised Graphite card with a Hairline Strong border. It holds an 18px/700 title, a 48px input beside a 48px primary button (minimum width 124px), and a 44px status row for the live verdict, saved confirmation with Undo, or hint. Reminder verdicts use Signal Amber text; note verdicts stay neutral. Errors render as a flat inline row below the form with a 1px Alert Coral Line top border, not as a nested card.

**Desktop Controls Sheet.** A true bottom sheet portaled above the app and scrim, capped at 560px wide and `calc(100dvh - 24px)` high. Strong Graphite fill, 16px top corners, Hairline Strong border, only the sheet shadow. It contains a device/track header, a 4px rounded progress bar with Signal Amber fill, 44px circular prev/next controls, a 52px Signal Amber play control, and a 44px volume range with a monospace value. The sheet traps focus, closes on Escape/backdrop, and hides the inline notice while open.

### Motion & Feedback

Motion is almost entirely instant state change. Only two transitions are defined: the Advanced disclosure chevron rotates with `transform 160ms ease`, and playback progress animates `width 250ms linear`. There are no entrance animations, parallax, or stagger. Under `prefers-reduced-motion: reduce`, all transition and animation durations collapse to `0.01ms` and iteration counts drop to 1. Focus is always visible via the Signal Amber outline; input focus adds the 3px halo.

## Do's and Don'ts

### Do:
- Do start from Notch Black and step surfaces through Surface Graphite, Raised Graphite, Strong Graphite, and Input Black to show hierarchy.
- Do reserve Signal Amber for one signal at a time: verdict, overdue, sync warning, focus, or playback progress.
- Do keep hairline borders on cards and stronger boundaries on interactive controls; never drop control borders below the 3:1 contrast expectation.
- Do keep touch targets at least 44px, inputs 44–48px, and page gutters 16px inside the 560px shell.
- Do use system sans for reading and monospace with tabular numerals for time, counts, and volume.
- Do keep the KuroBar K mark as the shared brand mark from core; no glow, gradient, or custom recolor.
- Do pair color with text or an icon so status never relies on color alone.
- Do honor safe-area insets and prefers-reduced-motion.
- Do use 12px radii for controls, 16px for cards, 6px for badges, and pills only for dots and circular media controls.

### Don't:
- Don't use blue-purple gradients, glows, glassmorphism, or any gradient on surfaces, text, or the notch.
- Don't add shadows to cards, buttons, or inputs; the desktop-controls sheet is the only shadowed surface.
- Don't use Signal Amber as a decorative wash, as a second primary action, or for ordinary headings.
- Don't introduce accent colors beyond Signal Amber, Confirm Sage, Alert Coral, and the graphite/ink neutrals.
- Don't use custom display, script, or serif fonts; type is system sans plus monospace metadata.
- Don't uppercase buttons, headings, or status badges; keep sentence case for copy and lowercase status badges.
- Don't shrink touch targets below 44px or make inputs rely on a low-contrast border.
- Don't invent nested cards inside cards; use flat inline rows for errors inside the capture card.
- Don't add entrance animations, parallax, or stagger to app screens.
