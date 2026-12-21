import { Capacitor, registerPlugin } from "@capacitor/core";

interface NoorMediaPlugin {
  start(options: { title: string; subtitle: string }): Promise<void>;
  stop(): Promise<void>;
}

const NoorMedia = registerPlugin<NoorMediaPlugin>("NoorMedia");

export type BackgroundAudioOwner = "quran" | "media";

let activeOwner: BackgroundAudioOwner | null = null;

function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export function startBackgroundAudio(
  owner: BackgroundAudioOwner,
  title: string,
  subtitle: string
): void {
  activeOwner = owner;
  if (!isAndroidNative()) return;
  NoorMedia.start({ title, subtitle }).catch(() => {});
}

export function stopBackgroundAudio(owner: BackgroundAudioOwner): void {
  // Only the component currently driving playback may release the wake lock.
  if (activeOwner !== null && activeOwner !== owner) return;
  activeOwner = null;
  if (!isAndroidNative()) return;
  NoorMedia.stop().catch(() => {});
}
