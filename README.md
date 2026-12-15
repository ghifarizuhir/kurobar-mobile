# kurobar-mobile

Android companion for KuroBar. **Iteration 8** adds release signing, CI,
onboarding, local crash reports, Android Keystore config sealing, WorkManager
background sync, and encrypted desktop pairing on top of the local-first shell.

## What exists

- Tauri v2 Android app (APK).
- Shared `kurobar-store` SQLite schema from `../kurobar-sync`.
- Shared `kurobar-client`: relay HTTP client, sync engine, pairing sessions.
- Quick capture: a reminder if the text parses as time, otherwise a note.
- Notes list/editor with search, edit, and soft delete.
- Reminders with snooze/dismiss and grouped timeline.
- Local notification scheduling, rescheduled after remote changes.
- Pairing by scanning the desktop QR code with the phone camera, or pasting the pairing link, with a 6-digit SAS check.
- Foreground sync loop (3s) while the app process is alive.
- WorkManager background sync (15 min periodic, plus a pass shortly after
  leaving the app) with retry/backoff and a low-priority notification.
- `sync.json` is sealed with an Android Keystore AES-256-GCM key.
- First-run onboarding: local-first explanation, pairing shortcut, and
  notification permission.
- Local crash reports (Rust panics + Kotlin uncaught exceptions) with copy/clear
  in Settings. Nothing is uploaded automatically.
- Settings: sync status, key storage, background sync, diagnostics, device
  list, remove device, sync now, unpair, and recovery guidance.
- Home "Live from Desktop" card: now playing, progress, play/pause, prev/next,
  volume and mute, with a stale/offline state.
- Bottom navigation; mobile-first layout; dark KuroBar visual language.

What is not here yet: artwork/seek controls, a foreground service for real-time
background sync, and background scheduling of reminders that arrive while the
app is closed.

## Toolchain

Tested with:

- Node 24, npm 11
- Rust 1.96
- JDK 17 (Temurin)
- Android SDK: platform 37.0, build-tools 37.0.0, NDK 27.0.12077973
- Tauri CLI 2.13

Local install used in this workspace (no sudo):

```bash
export JAVA_HOME="$HOME/.local/opt/jdk-17.0.21.1+2"
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export NDK_HOME="$ANDROID_HOME/ndk/27.0.12077973"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
```

Rust targets:

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
```

The app depends on the sibling `kurobar-sync` repository:

```toml
kurobar-store = { path = "../../kurobar-sync/crates/store" }
kurobar-client = { path = "../../kurobar-sync/crates/client" }
```

Keep the four repos (`kurobar-core`, `kurobar-relay`, `kurobar-sync`,
`kurobar-mobile`) next to each other during development.

## Release build

The release APK is signed by `scripts/android-release.sh`; it verifies the
signature with `apksigner` and writes a SHA-256 file. Configure either
`src-tauri/gen/android/keystore.properties` or the `KUROBAR_*` environment
variables described in
[`../kurobar-core/docs/mobile-sync/release.md`](../kurobar-core/docs/mobile-sync/release.md).

```bash
KUROBAR_KEYSTORE=/path/kurobar-release.jks \
KUROBAR_KEYSTORE_PASSWORD=… \
KUROBAR_KEY_ALIAS=kurobar \
KUROBAR_KEY_PASSWORD=… \
KUROBAR_TARGETS="aarch64 armv7" ./scripts/android-release.sh
```

Tag pushes (`v*`) run `.github/workflows/release.yml`, which builds the signed
APKs from repository secrets and publishes a GitHub release.

## Build

```bash
npm install
npx tauri android init --ci     # only once, generates src-tauri/gen/android
npx tauri android build --debug --apk --target x86_64 --ci
```

APK:

```text
src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk
```

The Gradle project uses a low-memory profile (`-Xmx1024m`, no daemon, two
workers) because this machine has 7.5 GB RAM.

## Run on emulator

This machine is memory-constrained (7.5 GB). The stable target is an AOSP API
30 image with a 1 GB guest; the `google_apis` image is forced to 2 GB by the
emulator and gets OOM-killed.

```bash
sdkmanager "system-images;android-30;default;x86_64"
avdmanager create avd -n kurobar_aosp \
  -k "system-images;android-30;default;x86_64" -d pixel_2

emulator -avd kurobar_aosp -no-window -no-audio -no-boot-anim \
  -no-snapshot -gpu swiftshader_indirect -memory 1024

adb install -r path/to/app-universal-debug.apk
adb shell wm size 720x1280
adb shell wm density 320
adb shell am start -n app.kurobar.mobile/.MainActivity
```

The first paint can take 10–30 seconds. `MainActivity.kt` intentionally does
not call `enableEdgeToEdge()`: the app draws its own bottom tab bar and must
stay inside the system navigation bar.

## Checks

```bash
npm run check
npm run build
```

The shared store/protocol tests live in `../kurobar-sync`:

```bash
cargo test --manifest-path ../kurobar-sync/Cargo.toml --workspace
```

## Pairing and sync

1. On the desktop: **Hub → Devices & Sync → Pair a device**. The Hub shows a
   QR code and a `kurobar://pair?...` link.
2. On the phone: **Settings → Devices & Sync**, tap **Scan QR code** and point
   the camera at the QR code. Or paste the link and tap **Pair this phone**.
3. Compare the 6-digit SAS on both screens, then tap **Approve device** on the
   desktop.
4. The phone saves a Keystore-sealed `sync.json` in app data and starts a
   3-second sync loop while the process is alive. A WorkManager worker syncs in
   the background (15 min floor, or ~60s after leaving the app). Pulled
   notes/reminders refresh the pages and reschedule notifications.

Camera permission is requested only when scanning. QR decoding uses the bundled
ML Kit scanner on-device, works offline without Google Play Services, and the
paste-link field remains available as a fallback.

The device list in mobile Settings lists every space device; **Remove** stops
sync for one device and rotates the space key to a new epoch, **Unpair phone**
deletes the local config, resets the sync cursor, and rotates the device id
(local data stays). The sync engine fetches epoch keys before pulling, so
history stays readable and revoked devices cannot receive new keys.

## Notifications

The app schedules each future active reminder with
`@tauri-apps/plugin-notification` (`Schedule.at`, allow-while-idle). On Android
13+ it requests `POST_NOTIFICATIONS`; the permission state is shown in Settings.
A test notification can be scheduled from Settings.

Do not validate scheduled notifications with `adb shell am force-stop`: Android
cancels the app's alarms. Press Home, then `adb shell am kill`, and check
`adb shell dumpsys notification`.

## WebView compatibility

Android 8–11 can ship WebView 80–90. Svelte 5 emits `??=` and SvelteKit uses
`String.prototype.replaceAll`; both break WebView 83. The build targets Chrome
80 and imports `core-js/stable` in `src/routes/+layout.ts`. Keep both unless you
are sure the minimum WebView is newer.

## Debug automation

`scripts/cdp.mjs` is a small Chrome DevTools Protocol helper used to drive the
debug WebView headlessly:

```bash
adb forward tcp:9225 localabstract:webview_devtools_remote_$(adb shell pidof app.kurobar.mobile)
CDP_PORT=9225 node scripts/cdp.mjs eval "document.body.innerText"
CDP_PORT=9225 node scripts/cdp.mjs fill "Note or reminder" "20m follow up"
CDP_PORT=9225 node scripts/cdp.mjs click "Add reminder"
```

UIAutomator does not expose WebView text reliably; use CDP for UI checks.

## Security notes

- Notes/reminders are stored in SQLite in the app sandbox.
- `allowBackup="false"` is set in the Android manifest.
- Cleartext traffic is enabled only in the debug build by the Tauri template.
- Sync payloads are sealed with XChaCha20-Poly1305; the relay stores ciphertext
  and op metadata only.
- `sync.json` holds device + space keys sealed by Android Keystore
  (AES-256-GCM, alias `kurobar-sync-config-v1`); the key never leaves the
  keystore.
- A revoked device is refused by the relay; Settings explains that only a fresh
  pairing link restores sync. Unpairing keeps local data but rotates the device
  identity.
- The notification permission is optional; the app remains usable without it.
- Camera frames and scanned pairing links are not stored, logged, or uploaded.
