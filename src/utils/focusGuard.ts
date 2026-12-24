import { Capacitor, registerPlugin } from "@capacitor/core";

export interface FocusGuardStatus {
  supported: boolean;
  hasUsageAccess: boolean;
  hasOverlayPermission: boolean;
  isRunning: boolean;
  endAtMs: number;
  packageCount: number;
}

interface NoorFocusGuardNativePlugin {
  getStatus(): Promise<FocusGuardStatus>;
  openUsageAccessSettings(): Promise<void>;
  openOverlaySettings(): Promise<void>;
  startGuard(options: {
    packages: string[];
    endAtMs: number;
    label: string;
  }): Promise<{ started: boolean; reason?: string; packageCount?: number }>;
  stopGuard(): Promise<void>;
}

const NoorFocusGuard = registerPlugin<NoorFocusGuardNativePlugin>("NoorFocusGuard");

/**
 * Maps Noor distraction checklist IDs to Android package names, including
 * regional and Lite variants commonly used in Nigeria and globally.
 */
export const APP_PACKAGE_MAP: Record<string, string[]> = {
  tiktok: [
    "com.zhiliaoapp.musically",
    "com.ss.android.ugc.trill",
    "com.zhiliaoapp.musically.go",
  ],
  instagram: ["com.instagram.android", "com.instagram.lite"],
  youtube: ["com.google.android.youtube", "com.google.android.youtube.lite"],
  x: ["com.twitter.android", "com.twitter.android.lite"],
  facebook: ["com.facebook.katana", "com.facebook.lite"],
  snapchat: ["com.snapchat.android"],
  whatsapp: ["com.whatsapp", "com.whatsapp.w4b"],
  telegram: ["org.telegram.messenger", "org.telegram.messenger.web", "org.thunderdog.challegram"],
  netflix: ["com.netflix.mediaclient"],
  spotify: ["com.spotify.music", "com.spotify.lite"],
};

const VALID_PACKAGE_NAME = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;

export function resolveBlockedPackages(lockedAppIds: string[]): string[] {
  const out = new Set<string>();
  for (const id of lockedAppIds) {
    const known = APP_PACKAGE_MAP[id];
    if (known) {
      for (const pkg of known) out.add(pkg);
      continue;
    }
    if (id.startsWith("custom:")) {
      const candidate = id.slice("custom:".length).trim();
      if (VALID_PACKAGE_NAME.test(candidate) && candidate !== "com.muslim.companion") {
        out.add(candidate);
      }
    }
  }
  return Array.from(out);
}

export function isAndroidFocusGuardSupported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export async function getFocusGuardStatus(): Promise<FocusGuardStatus> {
  if (!isAndroidFocusGuardSupported()) {
    return {
      supported: false,
      hasUsageAccess: false,
      hasOverlayPermission: false,
      isRunning: false,
      endAtMs: 0,
      packageCount: 0,
    };
  }
  try {
    return await NoorFocusGuard.getStatus();
  } catch {
    return {
      supported: false,
      hasUsageAccess: false,
      hasOverlayPermission: false,
      isRunning: false,
      endAtMs: 0,
      packageCount: 0,
    };
  }
}

export async function openUsageAccessSettings(): Promise<void> {
  if (!isAndroidFocusGuardSupported()) return;
  try {
    await NoorFocusGuard.openUsageAccessSettings();
  } catch {
    // Safe fallback
  }
}

export async function openOverlaySettings(): Promise<void> {
  if (!isAndroidFocusGuardSupported()) return;
  try {
    await NoorFocusGuard.openOverlaySettings();
  } catch {
    // Safe fallback
  }
}

export async function startAndroidFocusGuard(options: {
  lockedAppIds: string[];
  endAtMs: number;
  label?: string;
}): Promise<{ started: boolean; reason?: string; packageCount?: number }> {
  if (!isAndroidFocusGuardSupported()) {
    return { started: false, reason: "unsupported" };
  }
  const packages = resolveBlockedPackages(options.lockedAppIds);
  if (packages.length === 0) {
    return { started: false, reason: "no_packages" };
  }
  try {
    return await NoorFocusGuard.startGuard({
      packages,
      endAtMs: options.endAtMs,
      label: options.label || "Ibadah Focus",
    });
  } catch {
    return { started: false, reason: "error" };
  }
}

export async function stopAndroidFocusGuard(): Promise<void> {
  if (!isAndroidFocusGuardSupported()) return;
  try {
    await NoorFocusGuard.stopGuard();
  } catch {
    // Safe if service is idle
  }
}
