import { writable } from "svelte/store";
import { listen } from "@tauri-apps/api/event";
import type { RemoteStatus } from "./types";
import { notchStatus } from "./api";

export const remoteStatus = writable<RemoteStatus | null>(null);

let started = false;

export async function startRemoteBridge(): Promise<void> {
  if (started) return;
  started = true;
  try {
    await listen<RemoteStatus | null>("notch-status", (event) => {
      remoteStatus.set(event.payload);
    });
  } catch {
    // The browser preview has no Tauri event bridge.
  }
  try {
    remoteStatus.set(await notchStatus());
  } catch {
    // Not paired or the backend is still starting.
  }
}
