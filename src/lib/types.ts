export interface NoteItem {
  id: number;
  content: string;
  created_at: number;
  updated_at: number;
}

export interface ReminderItem {
  id: number;
  title: string;
  due_at: number;
  formatted_due: string;
  status: "active" | "due" | "dismissed";
}

export interface ParsedReminder {
  title: string;
  due_at: number;
  formatted_due: string;
}

export interface SyncStatus {
  paired: boolean;
  connected: boolean;
  relay_url: string | null;
  space_id: string | null;
  device_id: string | null;
  device_name: string | null;
  cursor: number;
  pending_outbox: number;
  last_sync_at: number | null;
  error: string | null;
  protection?: string | null;
}

export interface CrashReport {
  file: string;
  created_at: number;
  body: string;
}

export interface DeviceView {
  id: string;
  name: string;
  platform: string;
  ed25519_pub: string;
  x25519_pub: string;
  created_at: string;
  last_seen_at: string | null;
  revoked_at: string | null;
}

export interface JoinStart {
  space_id: string;
  sas: string;
  expires_at: string;
}

export interface SyncReport {
  pushed: number;
  pulled: number;
  applied: number;
  updated: string[];
}

export interface MediaStatus {
  has_media: boolean;
  playing: boolean;
  title: string;
  artist: string;
  source_app: string;
  position_secs: number;
  duration_secs: number;
  shuffle: boolean;
  repeat: boolean;
}

export interface VolumeStatus {
  percent: number;
  muted: boolean;
}

export interface RemoteStatus {
  device_id: string;
  device_name: string;
  updated_at: number;
  media: MediaStatus;
  volume: VolumeStatus;
}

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
