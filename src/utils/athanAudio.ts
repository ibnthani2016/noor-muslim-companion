import type { AthanVoiceId } from "@/types";

export const ATHAN_CACHE_NAME = "noor-athan-audio-v1";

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
    subtitle: "Traditional Haramain call to prayer",
    url: "https://www.islamcan.com/audio/adhan/azan1.mp3",
  },
  {
    id: "madinah",
    name: "Madinah (Al-Masjid an-Nabawi)",
    subtitle: "Warm Madinah style Muezzin recitation",
    url: "https://www.islamcan.com/audio/adhan/azan2.mp3",
  },
  {
    id: "aqsa",
    name: "Al-Aqsa (Jerusalem)",
    subtitle: "Classical Levant Athan melody",
    url: "https://www.islamcan.com/audio/adhan/azan3.mp3",
  },
  {
    id: "chime",
    name: "Gentle Offline Chime",
    subtitle: "100% offline synthesized soft bell (no audio download)",
    url: null,
  },
];

export function getAthanVoiceMeta(id: AthanVoiceId | undefined): AthanVoiceOption {
  return ATHAN_VOICES.find((v) => v.id === id) || ATHAN_VOICES[0];
}

/**
 * Cache an Athan MP3 into `noor-athan-audio-v1` (supports opaque `no-cors` responses
 * so our Service Worker can serve it seamlessly offline).
 */
export async function cacheAthanVoice(voiceId: AthanVoiceId): Promise<boolean> {
  const voice = getAthanVoiceMeta(voiceId);
  if (!voice.url) return true;
  if (typeof window === "undefined" || !("caches" in window)) return false;

  try {
    const cache = await caches.open(ATHAN_CACHE_NAME);
    const existing = await cache.match(voice.url);
    if (existing) return true;

    const res = await fetch(voice.url, { mode: "no-cors" });
    if (res && (res.ok || res.type === "opaque")) {
      await cache.put(voice.url, res);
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
    const hit = await cache.match(voice.url);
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
