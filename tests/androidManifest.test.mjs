import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = readFileSync(
  new URL(
    "../src-tauri/gen/android/app/src/main/AndroidManifest.xml",
    import.meta.url
  ),
  "utf8"
);

test("camera hardware stays optional despite CAMERA permission", () => {
  assert.match(manifest, /android\.permission\.CAMERA/);
  for (const feature of [
    "android.hardware.camera",
    "android.hardware.camera.any",
  ]) {
    const line = manifest
      .split("\n")
      .find((entry) => entry.includes(`android:name="${feature}"`));
    assert.ok(line, `missing uses-feature ${feature}`);
    assert.match(line, /android:required="false"/, feature);
  }
});
