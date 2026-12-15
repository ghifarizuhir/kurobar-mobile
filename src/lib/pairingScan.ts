import type { JoinStart, ScanNotice, ScanOutcome } from "./types";

const PAIRING_URI_PREFIX = "kurobar://pair?";

export const INVALID_QR_NOTICE: ScanNotice = {
  title: "That QR code isn’t a pairing link",
  detail:
    "On your desktop open Hub → Devices & Sync and choose Pair a device.",
  actionLabel: "Scan again",
};

export type ScanFlowResult =
  | { kind: "join"; join: JoinStart }
  | { kind: "idle" }
  | { kind: "notice"; notice: ScanNotice }
  | { kind: "error"; error: unknown };

export function pairingLinkFromScan(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed.startsWith(PAIRING_URI_PREFIX)) return null;

  const values = new Map<string, string>();
  for (const part of trimmed.slice(PAIRING_URI_PREFIX.length).split("&")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    values.set(part.slice(0, separator), part.slice(separator + 1));
  }

  for (const key of ["relay", "pair", "token"]) {
    const field = values.get(key);
    if (!field || !field.trim()) return null;
  }
  return trimmed;
}

export function scanOutcomeNotice(
  outcome: Exclude<ScanOutcome, { status: "scanned" }>
): ScanNotice | null {
  switch (outcome.status) {
    case "cancelled":
      return null;
    case "permission_denied":
      return {
        title: "Camera access is off",
        detail:
          "Allow camera access for KuroBar in Android Settings → Apps → KuroBar → Permissions, or paste the pairing link instead.",
      };
    case "no_camera":
      return {
        title: "This phone has no camera",
        detail: "Paste the pairing link from Hub → Devices & Sync instead.",
      };
    case "error":
      return {
        title: "Couldn’t open the camera",
        detail:
          "Try again. If it keeps happening, paste the pairing link instead.",
        raw: outcome.message.trim() || undefined,
        actionLabel: "Try again",
      };
  }
}

export async function pairFromScannedQr(
  scan: () => Promise<ScanOutcome>,
  join: (uri: string) => Promise<JoinStart>
): Promise<ScanFlowResult> {
  let outcome: ScanOutcome;
  try {
    outcome = await scan();
  } catch (error) {
    return { kind: "error", error };
  }

  if (outcome.status === "cancelled") return { kind: "idle" };
  if (outcome.status !== "scanned") {
    return { kind: "notice", notice: scanOutcomeNotice(outcome)! };
  }

  const uri = pairingLinkFromScan(outcome.content);
  if (!uri) return { kind: "notice", notice: INVALID_QR_NOTICE };

  try {
    const joined = await join(uri);
    return { kind: "join", join: joined };
  } catch (error) {
    return { kind: "error", error };
  }
}
