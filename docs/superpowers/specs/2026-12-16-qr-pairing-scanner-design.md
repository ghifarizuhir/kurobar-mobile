# QR pairing scanner — design

## Intent and why

Pairing a phone with the desktop currently requires copying a long
`kurobar://pair?...` link from **Hub → Devices & Sync** onto the phone and
pasting it into Settings. KuroBar Mobile is for non-technical professionals,
so that step is the main friction in the first-run and sync setup flows.

Add a **Scan QR code** action that opens the phone camera, reads the pairing QR
code already shown by the desktop Hub, and starts the existing pairing flow
immediately. The 6-digit verification code and desktop approval stay unchanged.

## Goals

- Pair from the phone by pointing the camera at the desktop pairing QR code.
- Put scanning on the primary pairing path in **Settings → Devices & Sync** and
  in onboarding's **Pair with desktop** action.
- A successful scan feeds the link into the existing `sync_pair_join` command
  and shows the existing verification-code / approve screen without retyping.
- Keep the paste-link entry available as a fallback.
- Work fully offline, without Google Play Services, on Android 8+ (minSdk 24).
- Handle camera permission denied, no camera, invalid QR, and cancel clearly.

## Non-goals

- Scanning QR codes for anything other than KuroBar pairing links.
- Generating or displaying QR codes on the phone.
- Desktop changes (the desktop Hub already shows the QR code).
- Scanning images from the gallery or photo picker.
- Flashlight/torch controls, multi-code scanning, or continuous history.
- Changing the sync protocol, keys, relay, or verification-code approval.

## Anti-goals

- Do not request camera permission at app startup; only when the user starts a
  scan.
- Do not make Google Play Services a requirement.
- Do not remove or hide the manual paste-link fallback.
- Do not store, log, upload, or persist camera frames or scanned pairing links.
- Do not auto-open scanned URLs or non-`kurobar://pair` links.

## Constraints

- Tauri v2 Android app (Svelte 5 UI, Rust commands) with custom Kotlin classes
  already in `src-tauri/gen/android/app/src/main/java/app/kurobar/mobile/`.
- Existing pairing command `sync_pair_join(uri)` validates and starts pairing;
  its `JoinStart` result already drives the SAS screen in `SettingsPage.svelte`.
- Existing UI floor: 44px minimum touch targets, visible focus, plain-language
  copy, calm voice, no new visual style.
- Android release APK size matters; scanner dependencies should stay small.
- The build machine is memory-constrained; keep Gradle dependencies modest.

## Approaches considered

1. **Native Android scanner (CameraX + bundled ML Kit barcode scanning) —
   chosen.** A small native scanner screen decodes QR codes on-device with no
   Play Services dependency. Fast and reliable in low light, adds roughly
   2–3 MB to the APK.
2. **ZXing core + CameraX (pure Java decoder).** Smaller (~0.5 MB) but slower
   and less reliable for low-light/blurry QR codes; more custom frame handling.
3. **WebView camera + JavaScript decoder.** Avoids native Kotlin, but camera
   access and decoding are unreliable on the older Android WebViews this app
   supports, and performance on low-end phones is worse.

## Design

### Entry points

- **Settings → Devices & Sync (unpaired):** a primary **Scan QR code** button
  appears above the existing pairing-link field. The field remains available
  as "Or paste pairing link" for manual pairing.
- **Onboarding → Pair with desktop:** finishes onboarding, navigates to
  Settings, and immediately opens the scanner once. If cancelled or denied,
  Settings remains visible with the scan button and paste fallback.
- **Paired state:** no scanner entry point; unpair first, as today.

### Scanner experience

- Full-screen camera preview with a clear title ("Scan pairing QR code"), a
  short instruction to point at the QR code on the desktop, and a large
  **Cancel** button. System Back also cancels.
- Camera access is requested the first time a scan opens. Denial returns to
  Settings with a plain explanation and keeps the paste fallback usable.
- The scanner reads a QR code once, stops the camera, and returns the raw
  string to the app. Frames never leave the device.
- Before pairing, the app checks that the scanned value is a KuroBar pairing
  link and passes it to `sync_pair_join`. Invalid or unrelated QR codes show an
  inline message and a **Scan again** action instead of navigating anywhere.
- Expired/used/invalid pairing links use the existing pairing error
  presentation.

### Native bridge

- Add a single app command that opens the native scanner and returns either a
  scanned string or a typed outcome (cancelled, permission denied, no camera,
  error).
- Implement with a local Tauri Android plugin or the existing
  MainActivity/native bridge pattern, whichever is least invasive; the Svelte
  side sees only the typed result.
- Add `android.permission.CAMERA` and mark camera hardware optional in the
  manifest.
- Use CameraX (`camera-core`, `camera-camera2`, `camera-lifecycle`,
  `camera-view`) and bundled ML Kit `barcode-scanning`.
- Scanner UI lives in a native Android screen (styled to match the dark app)
  rather than the WebView, so it is independent of old WebView limits.

### Copy and states

- Primary button: **Scan QR code**.
- Onboarding step: "Scan the QR code from Hub → Devices & Sync." and the
  existing **Pair with desktop** button.
- Invalid QR: "That QR code isn't a pairing link. On your desktop open
  Hub → Devices & Sync and choose Pair a device."
- Permission denied: explain how to allow camera access in Android Settings
  and point to pasting the link instead.
- No camera: explain that this phone has no camera and to paste the link.

### Privacy and security

- Decode on-device only; no image storage, upload, analytics, or logs of the
  pairing URI.
- Scanned text is validated as a `kurobar://pair?...` link and never opened as
  a URL.
- Existing pairing security (single-use token, SAS check, desktop approval)
  is unchanged.

### Verification

- `npm run check` and `npm run build`.
- Android debug/release build compiles with the new dependency and manifest
  permission.
- UI flow checks with a mocked scanner result for: success → SAS screen,
  invalid QR error, cancel, permission denied, paste fallback still works.
- Real-device camera check by scanning the desktop Hub QR code, then approve on
  desktop and confirm sync starts. (No real camera on the build machine or the
  headless emulator.)

## What is left to the builder

- Choose the least invasive native bridge shape (local Tauri plugin vs.
  MainActivity/native command bridge) and exact Kotlin class layout.
- Exact CameraX/ML Kit versions compatible with compileSdk 37 and minSdk 24.
- Native scanner visual polish within the existing dark brand language and
  44px touch targets.
- Test seams for the Svelte flow when the native scanner is unavailable in a
  browser preview.
