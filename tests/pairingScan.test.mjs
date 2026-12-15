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
