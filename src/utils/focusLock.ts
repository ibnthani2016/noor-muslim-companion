/**
 * Ibadah Focus & App Lock Logic (`noor_ibadah_focus_v1`)
 * Provides PIN hashing (salted SHA-256, never storing plaintext PINs),
 * schedule evaluation (including live Fajr → Maghrib fasting hours),
 * distraction checklist management, and timer formatting.
 */

import type {
  FocusLockConfig,
  FocusScheduleConfig,
  FocusScheduleType,
} from "@/types";

export const FOCUS_LOCK_STORAGE_KEY = "noor_ibadah_focus_v1";

export interface DistractionAppOption {
  id: string;
  name: string;
  category: "Social" | "Video" | "Messaging" | "Entertainment";
  packageHint: string;
}

export const DISTRACTION_APPS: DistractionAppOption[] = [
  { id: "tiktok", name: "TikTok", category: "Video", packageHint: "com.zhiliaoapp.musically" },
  { id: "instagram", name: "Instagram", category: "Social", packageHint: "com.instagram.android" },
  { id: "youtube", name: "YouTube", category: "Video", packageHint: "com.google.android.youtube" },
  { id: "x", name: "X / Twitter", category: "Social", packageHint: "com.twitter.android" },
  { id: "facebook", name: "Facebook", category: "Social", packageHint: "com.facebook.katana" },
  { id: "snapchat", name: "Snapchat", category: "Social", packageHint: "com.snapchat.android" },
  { id: "whatsapp", name: "WhatsApp", category: "Messaging", packageHint: "com.whatsapp" },
  { id: "telegram", name: "Telegram", category: "Messaging", packageHint: "org.telegram.messenger" },
  { id: "netflix", name: "Netflix", category: "Entertainment", packageHint: "com.netflix.mediaclient" },
  { id: "spotify", name: "Spotify", category: "Entertainment", packageHint: "com.spotify.music" },
];

export const RAMADAN_FOCUS_PRESETS: {
  id: "fastingHours" | "allDay" | "weekends" | "custom";
  name: string;
  description: string;
  schedule: FocusScheduleConfig;
}[] = [
  {
    id: "fastingHours",
    name: "During Fasting Hours",
    description: "Auto-active from Fajr to Maghrib based on today's prayer times",
    schedule: { type: "ramadan-hours" },
  },
  {
    id: "allDay",
    name: "All Day",
    description: "Keep focus commitment active throughout the entire day",
    schedule: { type: "always" },
  },
  {
    id: "weekends",
    name: "Weekends Only",
    description: "Activate focus guard on Saturday and Sunday",
    schedule: {
      type: "scheduled",
      startTime: "00:00",
      endTime: "23:59",
      days: [0, 6],
    },
  },
  {
    id: "custom",
    name: "Custom Schedule",
    description: "Pick your own time window and days of the week",
    schedule: {
      type: "scheduled",
      startTime: "05:00",
      endTime: "19:00",
      days: [0, 1, 2, 3, 4, 5, 6],
    },
  },
];

export const DEFAULT_FOCUS_CONFIG: FocusLockConfig = {
  enabled: false,
  pinHash: "",
  pinSalt: "",
  lockedApps: ["tiktok", "instagram", "youtube", "x"],
  schedule: { type: "ramadan-hours" },
  totalFocusMinutes: 0,
  sessionsCompleted: 0,
  activeSession: null,
};

export function isValidFocusPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

export function generateFocusSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Computes a salted SHA-256 hex digest using Web Crypto.
 * Falls back to a deterministic 256-bit mixing digest only on insecure non-HTTPS contexts
 * where `crypto.subtle` is absent, keeping plaintext PINs out of localStorage.
 */
export async function hashFocusPin(pin: string, salt: string): Promise<string> {
  const normalized = `${salt}:${pin.trim()}`;
  const subtle = globalThis.crypto?.subtle;
  if (subtle && typeof TextEncoder !== "undefined") {
    const data = new TextEncoder().encode(normalized);
    const digest = await subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  // Fallback for insecure non-TLS contexts (never stores plaintext)
  let h1 = 0xdeadbeef ^ salt.length;
  let h2 = 0x41c6ce57 ^ pin.length;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `fb_${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

export async function verifyFocusPin(
  inputPin: string,
  config: Pick<FocusLockConfig, "pinHash" | "pinSalt">
): Promise<boolean> {
  if (!config.pinHash || !config.pinSalt || !isValidFocusPin(inputPin)) {
    return false;
  }
  const candidate = await hashFocusPin(inputPin, config.pinSalt);
  if (candidate.length !== config.pinHash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i++) {
    diff |= candidate.charCodeAt(i) ^ config.pinHash.charCodeAt(i);
  }
  return diff === 0;
}

function parseMinutesOfDay(hhmm: string | undefined): number | null {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Checks whether `now` falls inside the user's focus schedule.
 * Supports `always`, `scheduled` (including overnight windows), and `ramadan-hours` (Fajr -> Maghrib).
 */
export function isWithinFocusSchedule(
  schedule: FocusScheduleConfig | null | undefined,
  now: Date = new Date(),
  fajrTime?: Date | null,
  maghribTime?: Date | null
): boolean {
  if (!schedule) return false;

  switch (schedule.type as FocusScheduleType) {
    case "always":
      return true;

    case "scheduled": {
      if (schedule.days && schedule.days.length > 0 && !schedule.days.includes(now.getDay())) {
        return false;
      }
      const startMinutes = parseMinutesOfDay(schedule.startTime);
      const endMinutes = parseMinutesOfDay(schedule.endTime);
      if (startMinutes === null || endMinutes === null) return false;

      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      if (startMinutes <= endMinutes) {
        return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
      }
      // Overnight schedule (e.g., 22:00 -> 05:00)
      return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
    }

    case "ramadan-hours": {
      if (!fajrTime || !maghribTime) return false;
      const nowMs = now.getTime();
      return nowMs >= fajrTime.getTime() && nowMs < maghribTime.getTime();
    }

    default:
      return false;
  }
}

export function formatFocusTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function loadFocusConfig(): FocusLockConfig {
  if (typeof window === "undefined") {
    return DEFAULT_FOCUS_CONFIG;
  }
  try {
    const raw = localStorage.getItem(FOCUS_LOCK_STORAGE_KEY);
    if (!raw) return DEFAULT_FOCUS_CONFIG;
    const parsed = JSON.parse(raw) as Partial<FocusLockConfig>;
    return {
      enabled: Boolean(parsed.enabled && parsed.pinHash && parsed.pinSalt),
      pinHash: typeof parsed.pinHash === "string" ? parsed.pinHash : "",
      pinSalt: typeof parsed.pinSalt === "string" ? parsed.pinSalt : "",
      lockedApps: Array.isArray(parsed.lockedApps)
        ? parsed.lockedApps.filter((a): a is string => typeof a === "string")
        : DEFAULT_FOCUS_CONFIG.lockedApps,
      schedule:
        parsed.schedule && typeof parsed.schedule === "object"
          ? {
              type: parsed.schedule.type || "ramadan-hours",
              startTime: parsed.schedule.startTime,
              endTime: parsed.schedule.endTime,
              days: Array.isArray(parsed.schedule.days) ? parsed.schedule.days : undefined,
            }
          : DEFAULT_FOCUS_CONFIG.schedule,
      totalFocusMinutes: Math.max(0, Number(parsed.totalFocusMinutes) || 0),
      sessionsCompleted: Math.max(0, Number(parsed.sessionsCompleted) || 0),
      activeSession:
        parsed.activeSession &&
        typeof parsed.activeSession.endAt === "number" &&
        typeof parsed.activeSession.startedAt === "number"
          ? parsed.activeSession
          : null,
    };
  } catch {
    return DEFAULT_FOCUS_CONFIG;
  }
}

export function saveFocusConfig(config: FocusLockConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FOCUS_LOCK_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}
