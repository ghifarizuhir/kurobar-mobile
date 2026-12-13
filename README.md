# kurobar-mobile

Android companion for KuroBar. **Iteration 4** is the local-first app shell:
Home, Notes, Reminders, Settings, local SQLite, and reminder notifications.

Pairing with the desktop and the encrypted relay sync arrive in Iteration 5.

## What exists

- Tauri v2 Android app (APK).
- Shared `kurobar-store` SQLite schema from `../kurobar-sync`.
- Quick capture: a reminder if the text parses as time, otherwise a note.
- Notes list/editor with search, edit, and soft delete.
- Reminders with snooze/dismiss and grouped timeline.
- Local notification scheduling for future active reminders.
- Settings with permission state, a 10-second test notification, and local counts.
- Bottom navigation; mobile-first layout; dark KuroBar visual language.

What is not here yet: pairing QR/manual code, relay sync, background sync,
desktop device list, and the mobile live-notch mirror.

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
```

Keep the four repos (`kurobar-core`, `kurobar-relay`, `kurobar-sync`,
`kurobar-mobile`) next to each other during development.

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

```bash
avdmanager create avd -n kurobar_api30 \
  -k "system-images;android-30;google_apis;x86_64" -d "Nexus 5"

emulator -avd kurobar_api30 -no-window -no-audio -no-boot-anim \
  -gpu swiftshader_indirect -memory 1280 -cores 1 -skin 720x1280 \
  -camera-back none -camera-front none

adb install -r path/to/app-universal-debug.apk
adb shell wm density 320
adb shell am start -n app.kurobar.mobile/.MainActivity
```

The first paint can take 20–30 seconds on this emulator. API 35 crashes under
memory pressure here; API 30 is the stable test target.

## Checks

```bash
npm run check
npm run build
```

The shared store/protocol tests live in `../kurobar-sync`:

```bash
cargo test --manifest-path ../kurobar-sync/Cargo.toml --workspace
```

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
CDP_PORT=9225 node scripts/cdp.mjs fill "What’s on your mind" "20m stretch"
CDP_PORT=9225 node scripts/cdp.mjs click "Add"
```

UIAutomator does not expose WebView text reliably; use CDP for UI checks.

## Security notes

- Notes/reminders are stored in SQLite in the app sandbox.
- `allowBackup="false"` is set in the Android manifest.
- Cleartext traffic is enabled only in the debug build by the Tauri template.
- No network data is sent in this iteration.
- The notification permission is optional; the app remains usable without it.
