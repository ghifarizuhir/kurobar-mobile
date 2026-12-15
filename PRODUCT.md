# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

General professional workers: office and knowledge workers who use KuroBar on a desktop and want the same notes and reminders with them on an Android phone. They are not assumed to be developers or self-hosters. They are often between meetings, commuting, or away from their desk, and they value speed, certainty, and privacy over feature depth.

## Product Purpose

KuroBar Mobile is the Android companion to KuroBar's desktop notch. It lets a person capture a note or reminder in one line, keep it available offline, sync it privately with the desktop, get reminded on time, and control desktop media without switching context. Success means capture takes seconds, the user always knows whether their data is safe and synced, and nothing in the interface requires infrastructure knowledge to operate.

## Positioning

A local-first, encrypted companion to the desktop notch — not a general-purpose notes app. The phone is where a thought is caught; the desktop is where work continues. The product earns trust by being explicit about local data, sync state, and recovery, and by keeping the architecture out of the user's way.

## Operating Context

- The primary device is an Android phone; the companion desktop app runs on Linux and Windows and exposes pairing under **Hub → Devices & Sync**.
- Pairing uses a QR code scanned with the phone camera or a pasted link, plus a 6-digit verification code shown on both screens. The user approves the phone on the desktop.
- Notes and reminders are stored locally in SQLite on the phone. Sync uses a self-hosted relay and end-to-end encryption.
- Reminders are scheduled as local Android notifications; the app can run background sync roughly every 15 minutes.
- The desktop's live media state is available while the desktop app is online; controls are best-effort when that state is stale.
- The interface is English-only today and should stay translation-ready: complete messages, structured numbers, and no concatenated fragments.
- Technical details belong in Advanced or About; the primary flow must remain usable by a non-technical professional.

## Capabilities and Constraints

- Quick capture: one line becomes a reminder when it parses a time, otherwise a note. The UI shows the classification before commit and offers an explicit "Save as note" or "Add reminder" action.
- Notes: list, search, create, edit, soft delete, and draft recovery across tab switches and cold starts.
- Reminders: grouped overdue/today/later, snooze 10 minutes, mark done, local notification scheduling, and permission states.
- Sync: pair by scanning the desktop QR code or pasting the link, verify the code, sync now, background sync, device list, remove device, unpair, and recovery for a removed phone.
- Live desktop: now playing, play/pause, previous/next, volume, mute, plus stale/offline and command-failure states.
- Diagnostics: local crash reports only; copy and clear; nothing is uploaded automatically.
- Current limits: no artwork or seek controls, no foreground service, and no guarantee for reminders that arrive while the app is closed beyond Android's best effort.
- User-facing terminology:
  - "note", "reminder", "desktop", "phone", "device", "pair", "pairing link", "verification code", "sync", "removed".
  - Use "removed" for a phone's sync access in mobile copy. When pointing to the desktop action, name the desktop control "Revoke".
  - Use "private server" or "encrypted sync" in primary copy. "relay", "ciphertext", "SAS", "Keystore", "SQLite", and "E2E" are technical detail for Advanced/About.
- Open: the exact relay hosting story and the support process are not documented in this repository.

## Brand Commitments

- Name: KuroBar. The in-app wordmark is lowercase "kurobar".
- The logo is the KuroBar K mark shared with the desktop core. Onboarding headlines lead with the user benefit rather than the metaphor.
- Voice: calm, direct, human, and privacy-respecting. Short sentences, contractions, no exclamation marks, no emoji, and no jokes around deletion, security, or access loss.
- The dark visual language and amber signal color are existing identity; they are not restated here as copy rules.

## Evidence on Hand

- `README.md`: feature inventory, pairing flow, notifications, release process.
- `docs/evidence/`: historical UI screenshots and interaction logs (iterations 4–7b; some predate the current palette and K logo).
- `../kurobar-core/docs/mobile-sync/`: product journey and iteration reports.
- `../kurobar-core/src/hub/`: desktop pairing and device-management copy.
- `../kurobar-landing/src/lib/content.ts`: landing-page positioning and voice.
- No user research, testimonials, support transcripts, or confirmed metrics exist in this repository. Do not invent them.

## Product Principles

1. **Capture first, explain later.** The fastest path from a thought to a saved item stays visible above everything else.
2. **Clarity is the feature.** A general professional should never need to understand the architecture to trust the product.
3. **Every status has a consequence and a next step.** Sync, permission, and failure states never leave the user guessing.
4. **One name per concept.** Pair, sync, remove, note, reminder, phone, and desktop mean the same thing everywhere.
5. **Stay quiet.** This is a tool used between other tasks; copy respects attention instead of performing personality.

## Accessibility & Inclusion

- Keep the existing mobile floor: 44px minimum touch targets, visible focus, sufficient contrast, reduced-motion support, and screen-reader names aligned with visible outcomes.
- Plain-language copy is an accessibility requirement, not only a persona preference: technical terms are explained or moved on demand.
- Busy and state changes must be announced with meaningful labels, never "…" alone.
