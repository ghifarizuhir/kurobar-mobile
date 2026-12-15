# QR Pairing Scanner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an in-app camera QR scanner that lets the phone pair from the desktop pairing QR code in Hub → Devices & Sync, while keeping paste-link as fallback.

**Architecture:** Svelte owns scan validation and pairing flow UX through a pure `pairingScan.ts` module. A Tauri `qr_scan` Rust command calls an app-local Android Kotlin plugin that requests camera permission and launches a native CameraX + bundled ML Kit scanner Activity; results return as typed JSON. Existing `sync_pair_join` performs pairing after a valid `kurobar://pair?...` scan.

**Tech Stack:** Tauri v2 (Rust, Android Kotlin), Svelte 5 + TypeScript, CameraX 1.5.1, bundled ML Kit `com.google.mlkit:barcode-scanning:17.3.0`, Node 24 built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-16-qr-pairing-scanner-design.md`

## Global Constraints

- Android 8+ (`minSdk 24`), Tauri v2 Android app (`compileSdk 37`, `targetSdk 37`), JDK 17, Node 24.
- Work fully offline without Google Play Services: use bundled `com.google.mlkit:barcode-scanning:17.3.0`, never `com.google.android.gms:play-services-mlkit-barcode-scanning`.
- Request `android.permission.CAMERA` only when the user starts a scan; declare camera hardware optional (`android.hardware.camera.any`, `android:required="false"`).
- Keep the existing paste-link field and pairing flow working; no changes to sync protocol, keys, relay, SAS, or desktop approval.
- Never auto-open scanned values as URLs; only pass validated `kurobar://pair?...` links to `sync_pair_join`.
- Do not store, log, upload, or persist camera frames or scanned pairing links.
- Keep the existing UI floor: 44px minimum touch targets, visible focus, plain calm copy, English only, no exclamation marks or emoji, no new visual style.
- The working tree has unrelated pre-existing changes. Stage and commit only the files named in each task; never use `git add -A`.
- Fixed copy (curly apostrophes match existing app copy):
  - Button: `Scan QR code`
  - Invalid QR title: `That QR code isn’t a pairing link`; detail: `On your desktop open Hub → Devices & Sync and choose Pair a device.`; action: `Scan again`
  - Permission denied title: `Camera access is off`; detail: `Allow camera access for KuroBar in Android Settings → Apps → KuroBar → Permissions, or paste the pairing link instead.`
  - No camera title: `This phone has no camera`; detail: `Paste the pairing link from Hub → Devices & Sync instead.`
  - Scan error title: `Couldn’t open the camera`; detail: `Try again. If it keeps happening, paste the pairing link instead.`; action: `Try again`
  - Scanner screen: title `Scan pairing QR code`; instruction `Point your camera at the QR code on your desktop.`; cancel button `Cancel`

## Review Focus

1. A scanned link with leading/trailing whitespace or line breaks is trimmed and accepted.
2. A non-pairing URL or non-pair `kurobar://` URI is rejected without calling join or opening a browser.
3. A malformed pairing link missing or emptying `relay`, `pair`, or `token` is treated as invalid QR.
4. Cancel, permission denied, no camera, or scanner failure produce no join call and leave the form usable with paste fallback.
5. A backend join rejection after a valid scan is returned to the existing humanized pairing error path and releases busy state.

---

### Task 1: Pure pairing-scan validation and flow module

**Files:**
- Modify: `src/lib/types.ts`
- Create: `src/lib/pairingScan.ts`
- Create: `tests/pairingScan.test.mjs`
- Modify: `package.json`

**Interfaces:**
- Consumes: `JoinStart` from `src/lib/types.ts`.
- Produces:
  - `ScanOutcome` and `ScanNotice` types in `src/lib/types.ts`.
  - `pairingLinkFromScan(value: string): string | null`
  - `scanOutcomeNotice(outcome: Exclude<ScanOutcome, { status: "scanned" }>): ScanNotice | null`
  - `pairFromScannedQr(scan: () => Promise<ScanOutcome>, join: (uri: string) => Promise<JoinStart>): Promise<ScanFlowResult>`
  - `ScanFlowResult` union: `{ kind: "join"; join: JoinStart } | { kind: "idle" } | { kind: "notice"; notice: ScanNotice } | { kind: "error"; error: unknown }`
  - `INVALID_QR_NOTICE: ScanNotice`
  - npm script `"test": "node --test tests/*.test.mjs"`

- [ ] **Step 1: Write the failing tests**

Create `tests/pairingScan.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import {
  INVALID_QR_NOTICE,
  pairFromScannedQr,
  pairingLinkFromScan,
  scanOutcomeNotice,
} from "../src/lib/pairingScan.ts";

const VALID =
  "kurobar://pair?relay=http://127.0.0.1:8787&space=spc_1&pair=pair_1&token=tok_1";
const JOIN = {
  space_id: "spc_1",
  sas: "123456",
  expires_at: "2026-12-16T12:00:00Z",
};

test("valid pairing link is trimmed and returned", () => {
  assert.equal(pairingLinkFromScan(`  ${VALID}\n`), VALID);
});

test("non-pairing and malformed links are rejected", () => {
  for (const value of [
    "https://example.com/pair",
    "kurobar://join?relay=x&pair=y&token=z",
    "kurobar://pair?relay=x&pair=y",
    "kurobar://pair?relay=x&token=z",
    "kurobar://pair?pair=y&token=z",
    "kurobar://pair?relay=&pair=y&token=z",
    "kurobar://pair?relay=x&pair=&token=z",
    "kurobar://pair?relay=x&pair=y&token=",
    "kurobar://pair?",
    "   ",
  ]) {
    assert.equal(pairingLinkFromScan(value), null, value);
  }
});

test("scan outcomes map to plain notices", () => {
  assert.equal(scanOutcomeNotice({ status: "cancelled" }), null);
  assert.deepEqual(scanOutcomeNotice({ status: "permission_denied" }), {
    title: "Camera access is off",
    detail:
      "Allow camera access for KuroBar in Android Settings → Apps → KuroBar → Permissions, or paste the pairing link instead.",
  });
  assert.deepEqual(scanOutcomeNotice({ status: "no_camera" }), {
    title: "This phone has no camera",
    detail: "Paste the pairing link from Hub → Devices & Sync instead.",
  });
  assert.deepEqual(scanOutcomeNotice({ status: "error", message: "camera unavailable" }), {
    title: "Couldn’t open the camera",
    detail: "Try again. If it keeps happening, paste the pairing link instead.",
    raw: "camera unavailable",
    actionLabel: "Try again",
  });
});

test("valid scan joins using the trimmed link", async () => {
  const received = [];
  const result = await pairFromScannedQr(
    async () => ({ status: "scanned", content: ` ${VALID}\n` }),
    async (uri) => {
      received.push(uri);
      return JOIN;
    },
  );
  assert.deepEqual(received, [VALID]);
  assert.deepEqual(result, { kind: "join", join: JOIN });
});

test("invalid QR shows notice without calling join", async () => {
  const result = await pairFromScannedQr(
    async () => ({ status: "scanned", content: "https://example.com" }),
    async () => {
      throw new Error("join must not be called");
    },
  );
  assert.deepEqual(result, { kind: "notice", notice: INVALID_QR_NOTICE });
});

test("non-join scan outcomes never call join", async () => {
  const outcomes = [
    [{ status: "cancelled" }, { kind: "idle" }],
    [
      { status: "permission_denied" },
      { kind: "notice", notice: scanOutcomeNotice({ status: "permission_denied" }) },
    ],
    [
      { status: "no_camera" },
      { kind: "notice", notice: scanOutcomeNotice({ status: "no_camera" }) },
    ],
    [
      { status: "error", message: "camera failed" },
      { kind: "notice", notice: scanOutcomeNotice({ status: "error", message: "camera failed" }) },
    ],
  ];
  for (const [outcome, expected] of outcomes) {
    const result = await pairFromScannedQr(
      async () => outcome,
      async () => {
        throw new Error("join must not be called");
      },
    );
    assert.deepEqual(result, expected);
  }
});

test("join rejection is surfaced as a flow error", async () => {
  const error = new Error("pairing expired");
  const result = await pairFromScannedQr(
    async () => ({ status: "scanned", content: VALID }),
    async () => {
      throw error;
    },
  );
  assert.deepEqual(result, { kind: "error", error });
});
```

Add `"test": "node --test tests/*.test.mjs"` to `scripts` in `package.json`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL with module-not-found for `src/lib/pairingScan.ts`.

- [ ] **Step 3: Implement types and pairingScan module**

In `src/lib/types.ts` add:

```ts
export type ScanOutcome =
  | { status: "scanned"; content: string }
  | { status: "cancelled" }
  | { status: "permission_denied" }
  | { status: "no_camera" }
  | { status: "error"; message: string };

export interface ScanNotice {
  title: string;
  detail: string;
  raw?: string;
  actionLabel?: string;
}
```

Create `src/lib/pairingScan.ts` with type-only imports from `./types`, exporting the interfaces listed above.

- `INVALID_QR_NOTICE` uses the exact invalid QR copy and `actionLabel: "Scan again"`.
- `pairingLinkFromScan` trims the value, requires prefix `kurobar://pair?`, splits the remainder on `&` using the first `=` in each part (mirroring `kurobar_parse_uri` in `kurobar-sync`), requires non-empty trimmed values for `relay`, `pair`, and `token`, and returns the trimmed input; otherwise `null`.
- `scanOutcomeNotice` returns `null` for `cancelled`; the exact permission/no-camera copy; and for `error` the exact error title/detail, `raw: outcome.message.trim() || undefined`, and `actionLabel: "Try again"`.
- `pairFromScannedQr` calls `scan()`; if it rejects, returns `{ kind: "error", error }`. If outcome is `cancelled`, returns `{ kind: "idle" }`. If outcome is not `scanned`, returns `{ kind: "notice", notice: scanOutcomeNotice(outcome)! }`. Validates content with `pairingLinkFromScan`; if null, returns `{ kind: "notice", notice: INVALID_QR_NOTICE }`. Otherwise calls `join(uri)` and returns `{ kind: "join", join }`; if `join` rejects, returns `{ kind: "error", error }`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: all 7 tests pass.

Run: `npm run check`
Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/pairingScan.ts tests/pairingScan.test.mjs package.json
git commit -m "feat(pairing): add QR scan validation and flow helper"
```

---

### Task 2: Native Android scanner plugin and Rust command

**Files:**
- Modify: `src-tauri/gen/android/app/src/main/AndroidManifest.xml`
- Modify: `src-tauri/gen/android/app/build.gradle.kts`
- Modify: `src-tauri/gen/android/app/src/main/res/values/strings.xml`
- Create: `src-tauri/gen/android/app/src/main/res/layout/activity_qr_scan.xml`
- Create: `src-tauri/gen/android/app/src/main/res/drawable/qr_viewfinder.xml`
- Create: `src-tauri/gen/android/app/src/main/res/drawable/qr_cancel_button.xml`
- Create: `src-tauri/gen/android/app/src/main/java/app/kurobar/mobile/QrScannerPlugin.kt`
- Create: `src-tauri/gen/android/app/src/main/java/app/kurobar/mobile/QrScanActivity.kt`
- Create: `src-tauri/src/qr.rs`
- Modify: `src-tauri/src/lib.rs`

**Interfaces:**
- Consumes: existing Tauri mobile plugin registration API (`register_android_plugin`) and `sync_pair_join` caller in Svelte later.
- Produces:
  - Tauri command `qr_scan(app: AppHandle) -> ScanOutcome` registered in `invoke_handler`.
  - JSON plugin contract between Kotlin and Rust: `{"status":"scanned","content":"..."}`, `{"status":"cancelled"}`, `{"status":"permission_denied"}`, `{"status":"no_camera"}`, `{"status":"error","message":"..."}`.
  - `QrScanActivity.EXTRA_CONTENT = "content"`, `QrScanActivity.EXTRA_ERROR = "error"`, `QrScanActivity.RESULT_ERROR = 2`.

- [ ] **Step 1: Write the failing Rust outcome test**

Create `src-tauri/src/qr.rs` with only the test module below, and add `mod qr;` to `src-tauri/src/lib.rs`:

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn scan_outcome_serializes_plugin_shape() {
        assert_eq!(
            serde_json::to_value(ScanOutcome::Scanned { content: "x".into() }).unwrap(),
            json!({ "status": "scanned", "content": "x" })
        );
        assert_eq!(
            serde_json::to_value(ScanOutcome::Cancelled).unwrap(),
            json!({ "status": "cancelled" })
        );
        assert_eq!(
            serde_json::to_value(ScanOutcome::PermissionDenied).unwrap(),
            json!({ "status": "permission_denied" })
        );
        assert_eq!(
            serde_json::to_value(ScanOutcome::NoCamera).unwrap(),
            json!({ "status": "no_camera" })
        );
        assert_eq!(
            serde_json::to_value(ScanOutcome::Error { message: "boom".into() }).unwrap(),
            json!({ "status": "error", "message": "boom" })
        );
    }
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cargo test --manifest-path src-tauri/Cargo.toml qr::tests::scan_outcome_serializes_plugin_shape`
Expected: FAIL to compile because `ScanOutcome` is not defined.

- [ ] **Step 3: Implement the native scanner and bridge**

In `AndroidManifest.xml`:
- Add `<uses-permission android:name="android.permission.CAMERA" />` and `<uses-feature android:name="android.hardware.camera.any" android:required="false" />` beside existing permissions.
- Add inside `<application>`:
  ```xml
  <activity
      android:name=".QrScanActivity"
      android:exported="false"
      android:theme="@style/Theme.kurobar_mobile" />
  ```

In `src-tauri/gen/android/app/build.gradle.kts` dependencies add:
```kotlin
implementation("androidx.camera:camera-core:1.5.1")
implementation("androidx.camera:camera-camera2:1.5.1")
implementation("androidx.camera:camera-lifecycle:1.5.1")
implementation("androidx.camera:camera-view:1.5.1")
implementation("com.google.mlkit:barcode-scanning:17.3.0")
```

In `res/values/strings.xml` add:
```xml
<string name="qr_scan_title">"Scan pairing QR code"</string>
<string name="qr_scan_instruction">"Point your camera at the QR code on your desktop."</string>
<string name="qr_scan_cancel">"Cancel"</string>
<string name="qr_scan_error">"Couldn’t open the camera"</string>
```
Use the exact curly apostrophe in `qr_scan_error`.

Create `res/drawable/qr_viewfinder.xml`: transparent shape with 20dp corners and 2dp `#FFB454` stroke. Create `res/drawable/qr_cancel_button.xml`: solid `#1B1E23` shape with 12dp corners and 1dp `#33FFFFFF` stroke.

Create `res/layout/activity_qr_scan.xml`: root `FrameLayout` background `#08090A`, with full-size `androidx.camera.view.PreviewView` id `preview_view`, and an overlay `LinearLayout` (vertical, match width, padding 20dp plus system bar insets are not required) containing:
- title `TextView` using `@string/qr_scan_title`, `#F2F4F6`, 24sp bold, centered at top;
- instruction `TextView` using `@string/qr_scan_instruction`, `#C4C9D1`, 14sp, centered;
- centered 260dp square `View` with `@drawable/qr_viewfinder` and contentDescription null;
- bottom `Button` id `cancel_button` using `@string/qr_scan_cancel`, 48dp min height, `@drawable/qr_cancel_button`, text `#F2F4F6`, 16sp; use a `Space` with weight 1 before it so it sits near the bottom.

Create `QrScannerPlugin.kt` in package `app.kurobar.mobile`:
- Annotation: `@TauriPlugin(permissions = [Permission(strings = [Manifest.permission.CAMERA], alias = "camera")])`
- Class: `class QrScannerPlugin(private val activity: Activity) : Plugin(activity)`
- `@Command fun scan(invoke: Invoke)`:
  - if `!activity.packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)`, resolve `no_camera`;
  - else if `getPermissionState("camera") == PermissionState.GRANTED`, call `launchScanner(invoke)`;
  - else `requestPermissionForAlias("camera", invoke, "cameraPermissionCallback")`.
- `@PermissionCallback fun cameraPermissionCallback(invoke: Invoke)`: if granted call `launchScanner(invoke)`, otherwise resolve `permission_denied`.
- `private fun launchScanner(invoke: Invoke)`: `try { startActivityForResult(invoke, Intent(activity, QrScanActivity::class.java), "scanResult") } catch (e: Exception) { resolveError(invoke, e.message ?: e.toString()) }`.
- `@ActivityCallback fun scanResult(invoke: Invoke, result: ActivityResult)`:
  - `RESULT_OK` with nonblank `QrScanActivity.EXTRA_CONTENT` → resolve `{"status":"scanned","content":...}`;
  - `QrScanActivity.RESULT_ERROR` → resolve `{"status":"error","message": data?.getStringExtra(QrScanActivity.EXTRA_ERROR) ?: "Camera unavailable"}`;
  - otherwise → resolve `{"status":"cancelled"}`.
- Resolve all outcomes with a `JSObject` containing exactly the status field(s) in the Interfaces block.

Create `QrScanActivity.kt` in package `app.kurobar.mobile`, `class QrScanActivity : AppCompatActivity()`:
- Companion constants: `EXTRA_CONTENT = "content"`, `EXTRA_ERROR = "error"`, `RESULT_ERROR = 2`.
- `onCreate`: set content view; wire `cancel_button` click to `setResult(RESULT_CANCELED); finish()`.
- Start CameraX after view creation: `ProcessCameraProvider.getInstance(this)`; bind `Preview` to `preview_view.surfaceProvider` and `ImageAnalysis` with `STRATEGY_KEEP_ONLY_LATEST`, target resolution 1280×720, to the current lifecycle and back camera (fallback to `DEFAULT_FRONT_CAMERA` if back binding fails). On any bind/provider exception finish with `RESULT_ERROR` and message from the exception (never the scanned content).
- Analyzer uses bundled ML Kit `BarcodeScanning.getClient(BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build())` with `InputImage.fromMediaImage(mediaImage, imageInfo.rotationDegrees)`. On first non-empty `rawValue`, atomically mark finished, set result `RESULT_OK` with `EXTRA_CONTENT`, finish on the UI thread. Always close `ImageProxy` and underlying media image in `addOnCompleteListener`.
- Never log the raw decoded content. On destroy: `cameraProvider?.unbindAll()`, close ML Kit scanner, shut down analyzer executor.

Create `src-tauri/src/qr.rs` with:
```rust
use serde::{Deserialize, Serialize};
use tauri::{
    plugin::{Builder, PluginHandle, TauriPlugin},
    AppHandle, Manager, Runtime,
};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum ScanOutcome {
    Scanned { content: String },
    Cancelled,
    PermissionDenied,
    NoCamera,
    Error { message: String },
}

#[cfg(target_os = "android")]
pub struct QrScanner<R: Runtime>(PluginHandle<R>);

pub fn init<R: Runtime>() -> TauriPlugin<R> { /* register "app.kurobar.mobile", "QrScannerPlugin" on Android; no-op plugin on other targets */ }

#[tauri::command]
pub async fn qr_scan(app: AppHandle) -> ScanOutcome { /* Android: state QrScanner<tauri::Wry>, run_mobile_plugin_async("scan", ()), map errors to Error; other targets: Error "QR scanning is only available on Android." */ }
```
Keep the serialization test module in `qr.rs`.

In `src-tauri/src/lib.rs`:
- add `.plugin(qr::init())` to the builder before `.setup(...)`;
- add `qr::qr_scan` to `tauri::generate_handler![...]`.

- [ ] **Step 4: Run Rust test to verify it passes**

Run: `cargo test --manifest-path src-tauri/Cargo.toml qr::tests::scan_outcome_serializes_plugin_shape`
Expected: 1 passed.

- [ ] **Step 5: Verify Android compilation**

Run with the toolchain environment from `README.md`:

```bash
export JAVA_HOME="$HOME/.local/opt/jdk-17.0.21.1+2"
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export NDK_HOME="$ANDROID_HOME/ndk/27.0.12077973"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"
npx tauri android build --debug --apk --target aarch64 --ci
```

Expected: Gradle and Rust compile success; an APK is produced under `src-tauri/gen/android/app/build/outputs/apk/`.

- [ ] **Step 6: Commit**

```bash
git add src-tauri/gen/android/app/src/main/AndroidManifest.xml \
  src-tauri/gen/android/app/build.gradle.kts \
  src-tauri/gen/android/app/src/main/res/values/strings.xml \
  src-tauri/gen/android/app/src/main/res/layout/activity_qr_scan.xml \
  src-tauri/gen/android/app/src/main/res/drawable/qr_viewfinder.xml \
  src-tauri/gen/android/app/src/main/res/drawable/qr_cancel_button.xml \
  src-tauri/gen/android/app/src/main/java/app/kurobar/mobile/QrScannerPlugin.kt \
  src-tauri/gen/android/app/src/main/java/app/kurobar/mobile/QrScanActivity.kt \
  src-tauri/src/qr.rs src-tauri/src/lib.rs
git commit -m "feat(android): add native QR pairing scanner bridge"
```

---

### Task 3: Wire scanner into Settings and onboarding

**Files:**
- Modify: `src/lib/api.ts`
- Modify: `src/lib/pages/SettingsPage.svelte`
- Modify: `src/lib/components/Onboarding.svelte`
- Modify: `src/routes/+page.svelte`

**Interfaces:**
- Consumes: `qr_scan` Tauri command from Task 2; `pairFromScannedQr`, `ScanFlowResult` from Task 1.
- Produces:
  - `qrScan(): Promise<ScanOutcome>` in `api.ts`.
  - `SettingsPage` props `autoScan?: boolean` and `onAutoScanConsumed?: () => void`.

- [ ] **Step 1: Add API wrapper**

In `src/lib/api.ts`, import `ScanOutcome` from `./types` and add:

```ts
export async function qrScan(): Promise<ScanOutcome> {
  return invoke<ScanOutcome>("qr_scan");
}
```

- [ ] **Step 2: Wire SettingsPage scan flow**

In `src/lib/pages/SettingsPage.svelte`:
- Import `qrScan` from `../api`, `pairFromScannedQr` from `../pairingScan`, and `ScanNotice` from `../types`.
- Add props at top of script:
  ```ts
  interface Props {
    autoScan?: boolean;
    onAutoScanConsumed?: () => void;
  }
  let { autoScan = false, onAutoScanConsumed }: Props = $props();
  ```
- Add state `let scanning = $state(false);` and `let scanNotice = $state<ScanNotice | null>(null);`.
- Replace `onMount` refresh call with an awaited flow: keep `void load(); void loadReports();`, then `void (async () => { await refreshSyncStatus(); if (autoScan) { onAutoScanConsumed?.(); if (!$syncStatus.paired) void scanPairing(); } })();`.
- Add:
  ```ts
  async function scanPairing() {
    if (busy || scanning) return;
    scanning = true;
    pairError = "";
    scanNotice = null;
    syncMessage = "";
    try {
      const result = await pairFromScannedQr(qrScan, syncPairJoin);
      if (result.kind === "join") {
        joinStart = result.join;
        pairingUri = "";
      } else if (result.kind === "notice") {
        scanNotice = result.notice;
      } else if (result.kind === "error") {
        pairError =
          result.error instanceof Error ? result.error.message : String(result.error);
      }
    } finally {
      scanning = false;
    }
  }
  ```
- In the unpaired `.pair-form` branch, above the existing `pairFriendly` notice render `scanNotice` with `<Notice title={scanNotice.title} detail={scanNotice.detail} raw={scanNotice.raw} actionLabel={scanNotice.actionLabel} onaction={scanNotice.actionLabel ? scanPairing : undefined} />`.
- Add primary button above the textarea:
  ```svelte
  <button class="btn btn-primary" type="button" onclick={scanPairing} disabled={busy || scanning}>
    {scanning ? "Opening camera…" : "Scan QR code"}
  </button>
  <p class="hint">
    On the desktop open <strong>Hub → Devices &amp; Sync</strong>, choose
    <strong>Pair a device</strong>, then scan the QR code shown there.
  </p>
  <div class="pair-divider" role="separator" aria-label="Or paste pairing link">
    <span>Or paste pairing link</span>
  </div>
  ```
- Keep existing `pairing-uri` textarea. Change its button to secondary `.btn`, disable on `busy || scanning || !pairingUri.trim()`, and label to `{busy ? "Pairing…" : "Pair this phone"}`. Below it keep a short fallback hint: `If you can’t scan the QR code, copy the pairing link from the desktop instead.`
- Add CSS for `.pair-divider` with centered small muted text and flexible 1px `var(--line)` rules before/after.
- In `pair()` also return early if `scanning`.

- [ ] **Step 3: Update onboarding and page plumbing**

In `src/lib/components/Onboarding.svelte` change step 2 copy to:
`Scan the QR code from Hub → Devices &amp; Sync.` (keep the button label `Pair with desktop`).

In `src/routes/+page.svelte`:
- Add `let autoScanPairing = $state(false);`
- In `pairFromOnboarding()` set `autoScanPairing = true;` before `finishOnboarding(); navigate("settings");`.
- Render `<SettingsPage autoScan={autoScanPairing} onAutoScanConsumed={() => (autoScanPairing = false)} />`.

- [ ] **Step 4: Run frontend checks**

Run: `npm test`
Expected: all tests pass.

Run: `npm run check`
Expected: 0 errors, 0 warnings.

Run: `npm run build`
Expected: build succeeds.

- [ ] **Step 5: Commit**

```bash
git add src/lib/api.ts src/lib/pages/SettingsPage.svelte \
  src/lib/components/Onboarding.svelte src/routes/+page.svelte
git commit -m "feat(pairing): add QR scan action to settings and onboarding"
```

---

### Task 4: Update docs and run end-to-end build verification

**Files:**
- Modify: `README.md`
- Modify: `PRODUCT.md`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: documentation matching the shipped pairing behavior and final build verification.

- [ ] **Step 1: Update README and PRODUCT docs**

In `README.md`:
- Change the pairing bullet under “What exists” to: `Pairing by scanning the desktop QR code with the phone camera, or pasting the pairing link, with a 6-digit SAS check.`
- Remove `QR camera scanning` from the “What is not here yet” list.
- In “Pairing and sync”, step 2: `On the phone: **Settings → Devices & Sync**, tap **Scan QR code** and point the camera at the QR code. Or paste the link and tap **Pair this phone**.`
- Add a note under pairing that the camera permission is requested only when scanning, decoding is on-device/offline, and the paste fallback remains.
- In Security notes add: `Camera frames and scanned pairing links are not stored, logged, or uploaded.`

In `PRODUCT.md`:
- Operating Context pairing bullet: `Pairing uses a QR code scanned with the phone camera or a pasted link, plus a 6-digit verification code shown on both screens. The user approves the phone on the desktop.`
- Capabilities sync bullet: `Sync: pair by scanning the desktop QR code or pasting the link, verify the code, sync now, background sync, device list, remove device, unpair, and recovery for a removed phone.`
- Remove `no QR scanning, ` from “Current limits”.

- [ ] **Step 2: Run all automated checks**

Run: `npm test`
Expected: all tests pass.

Run: `npm run check`
Expected: 0 errors, 0 warnings.

Run: `npm run build`
Expected: build succeeds.

Run the Android debug build command from Task 2 Step 5.
Expected: build succeeds and produces an APK under `src-tauri/gen/android/app/build/outputs/apk/`.

- [ ] **Step 3: Real-device verification checklist**

On a real Android phone (build machine and headless emulator have no camera):
- Install the freshly built APK; do not uninstall an existing signed app without the user's consent because local data would be lost.
- First scan prompts for camera permission; allow it.
- Open Settings → Devices & Sync, tap **Scan QR code**, scan desktop Hub QR → verification code screen matches desktop → approve on desktop → phone becomes paired.
- Tap **Scan QR code**, press Back or Cancel → returns to form with no error and scan button usable.
- Scan a non-KuroBar QR (e.g. a URL) → invalid QR message with **Scan again**, no browser opened.
- Deny camera permission (fresh install or revoke in Android Settings) → permission message, paste-link field still works.
- From a fresh install onboarding, tap **Pair with desktop** → navigates to Settings and opens scanner once.

- [ ] **Step 4: Commit docs**

```bash
git add README.md PRODUCT.md
git commit -m "docs: document QR pairing scanner"
```
