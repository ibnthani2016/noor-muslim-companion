import type {
  AdhanAlertMode,
  AdhkarAlertMode,
  AdhkarVoiceId,
  AthanVoiceId,
} from "@/types";

export const ATHAN_CACHE_NAME = "noor-athan-audio-v3";
export const ADHKAR_VOICE_STORAGE_KEY = "noor_adhkar_voice_preset";

export interface AdhkarVoiceProfile {
  id: AdhkarVoiceId;
  label: string;
  shortLabel: string;
  description: string;
  rate: number;
  pitch: number;
  voiceSlot: number;
}

export const ADHKAR_VOICE_OPTIONS: AdhkarVoiceProfile[] = [
  {
    id: "clear",
    label: "Voice 1 • Clear Balanced",
    shortLabel: "Voice 1 (Clear)",
    description: "Natural, steady cadence using primary voice",
    rate: 0.9,
    pitch: 1.0,
    voiceSlot: 0,
  },
  {
    id: "deep",
    label: "Voice 2 • Deep & Calm",
    shortLabel: "Voice 2 (Deep)",
    description: "Lower, resonant tone using alternate voice",
    rate: 0.84,
    pitch: 0.82,
    voiceSlot: 1,
  },
  {
    id: "gentle",
    label: "Voice 3 • Soft & Warm",
    shortLabel: "Voice 3 (Soft)",
    description: "Lighter, gentle tone using alternate voice",
    rate: 0.93,
    pitch: 1.12,
    voiceSlot: 2,
  },
  {
    id: "reflective",
    label: "Voice 4 • Slow Reflective",
    shortLabel: "Voice 4 (Slow)",
    description: "Unhurried 0.75x reading pace for following along",
    rate: 0.75,
    pitch: 0.92,
    voiceSlot: 1,
  },
];

export function normalizeAdhkarVoiceId(raw?: unknown): AdhkarVoiceId {
  if (raw === "clear" || raw === "deep" || raw === "gentle" || raw === "reflective") {
    return raw;
  }
  return "clear";
}

export function getAdhkarVoiceProfile(raw?: unknown): AdhkarVoiceProfile {
  const id = normalizeAdhkarVoiceId(raw);
  return ADHKAR_VOICE_OPTIONS.find((v) => v.id === id) || ADHKAR_VOICE_OPTIONS[0];
}

export interface MorningAdhkarModeOption {
  id: AdhkarAlertMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const MORNING_ADHKAR_ALERT_MODES: MorningAdhkarModeOption[] = [
  {
    id: "notification",
    label: "Not Read Aloud (Notification Only)",
    shortLabel: "Silent Reminder",
    description: "Sends a quiet text reminder without spoken recitation.",
  },
  {
    id: "read-aloud",
    label: "Read Aloud with Stop Button",
    shortLabel: "Read Aloud",
    description: "Recites the Adhkar supplications aloud with a one-tap Stop button.",
  },
];

export const ADHKAR_ALERT_MODES = MORNING_ADHKAR_ALERT_MODES;

export function normalizeMorningAdhkarMode(raw?: unknown): AdhkarAlertMode {
  return raw === "read-aloud" ? "read-aloud" : "notification";
}

export const normalizeAdhkarAlertMode = normalizeMorningAdhkarMode;

export interface AdhanModeOption {
  id: AdhanAlertMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const ADHAN_ALERT_MODES: AdhanModeOption[] = [
  {
    id: "notification",
    label: "1. Notification Only",
    shortLabel: "Notification",
    description: "Standard banner and default alert tone with no Adhan audio.",
  },
  {
    id: "interruptible",
    label: "2. Interruptible Adhan",
    shortLabel: "Interruptible",
    description:
      "Plays the Adhan on Notification volume, obeys Silent or Vibrate, yields to calls or other audio, and stops if swiped away.",
  },
  {
    id: "uninterruptible",
    label: "3. Full Uninterruptible",
    shortLabel: "Full Alarm",
    description:
      "Plays loudly on Alarm volume and ignores notification chimes. Stops on Stop Adhan, the 5-minute cap, or a phone call.",
  },
];

export function normalizeAdhanMode(mode: unknown): AdhanAlertMode {
  if (mode === "notification" || mode === "interruptible" || mode === "uninterruptible") {
    return mode;
  }
  return "uninterruptible";
}

export function getEffectiveAdhanMode(
  mode: unknown,
  isAudioEnabled: boolean = true
): AdhanAlertMode {
  if (!isAudioEnabled) return "notification";
  return normalizeAdhanMode(mode);
}

export interface AthanVoiceOption {
  id: AthanVoiceId;
  name: string;
  subtitle: string;
  url: string | null; // null = synthesized 100% offline Web Audio gentle chime
}

export const ATHAN_VOICES: AthanVoiceOption[] = [
  {
    id: "makkah",
    name: "Makkah (Masjid al-Haram)",
    subtitle: "Live Haramain recording (CC BY 3.0, offline-bundled)",
    url: "./audio/athan_makkah.m4a",
  },
  {
    id: "madinah",
    name: "Madinah (Al-Masjid an-Nabawi)",
    subtitle: "Live Prophet's Mosque recording (CC BY 3.0, offline-bundled)",
    url: "./audio/athan_madinah.m4a",
  },
  {
    id: "aqsa",
    name: "Classic Adhan (Aaqib Azeez)",
    subtitle: "Clear CC0 public-domain recording (offline-bundled)",
    url: "./audio/athan_classic.m4a",
  },
  {
    id: "chime",
    name: "Gentle Offline Chime",
    subtitle: "100% offline synthesized soft bell (no audio file)",
    url: null,
  },
];

export const DEDICATED_FAJR_ATHAN = {
  id: "fajr" as const,
  name: "Malmö Mosque (Fajr)",
  subtitle: 'Includes "As-salatu khayrun min an-nawm" (CC BY 3.0, offline-bundled)',
  url: "./audio/athan_fajr.m4a",
};

export function getAthanVoiceMeta(id: AthanVoiceId | undefined): AthanVoiceOption {
  return ATHAN_VOICES.find((v) => v.id === id) || ATHAN_VOICES[0];
}

/**
 * Cache a bundled local Athan audio file into `noor-athan-audio-v2` so Service Worker
 * playback works offline across Web, PWA, and GitHub Pages.
 */
export async function cacheAthanVoice(voiceId: AthanVoiceId): Promise<boolean> {
  const voice = getAthanVoiceMeta(voiceId);
  if (!voice.url) return true;
  if (typeof window === "undefined" || !("caches" in window)) return false;

  try {
    const cache = await caches.open(ATHAN_CACHE_NAME);
    const resolvedUrl = new URL(voice.url, window.location.href).href;
    const existing = await cache.match(resolvedUrl);
    if (existing) return true;

    const res = await fetch(resolvedUrl);
    if (res && res.ok) {
      await cache.put(resolvedUrl, res);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function isAthanVoiceCached(voiceId: AthanVoiceId): Promise<boolean> {
  const voice = getAthanVoiceMeta(voiceId);
  if (!voice.url) return true;
  if (typeof window === "undefined" || !("caches" in window)) return false;
  try {
    const cache = await caches.open(ATHAN_CACHE_NAME);
    const resolvedUrl = new URL(voice.url, window.location.href).href;
    const hit = await cache.match(resolvedUrl);
    return Boolean(hit);
  } catch {
    return false;
  }
}

/**
 * Synthesizes a calm, 100% offline three-note spiritual chime via Web Audio API.
 */
export function playSoftOfflineChime(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [528, 659.25, 783.99]; // C5-ish Solfeggio / calm triad
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.72);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1800);
  } catch {
    // Ignore autoplay restriction
  }
}
