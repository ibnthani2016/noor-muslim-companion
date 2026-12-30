import type {
  AdhanAlertMode,
  AdhkarAlertMode,
  AdhkarVoiceId,
  AthanVoiceId,
  BuiltInAdhkarVoiceId,
  FajrAthanVoiceId,
  PerPrayerAdhanModes,
  PrayerAlertKey,
} from "@/types";

export const ATHAN_CACHE_NAME = "noor-athan-audio-v3";
export const ADHKAR_VOICE_STORAGE_KEY = "noor_adhkar_voice_preset";
export const DEFAULT_ADHKAR_VOICE_ID: BuiltInAdhkarVoiceId = "hisn_studio";

export type AdhkarVoiceGroup = "human-sheikh" | "spoken-arabic" | "spoken-english";

export interface AdhkarVoiceProfile {
  id: BuiltInAdhkarVoiceId;
  group: AdhkarVoiceGroup;
  label: string;
  shortLabel: string;
  description: string;
  isHumanAudio: boolean;
  isFullSessionSheikh?: boolean;
  isBilingual?: boolean;
  langMode: "ar" | "en" | "bilingual";
  speakerGender: "male" | "female";
  rate: number;
  pitch: number;
  voiceSlot: number;
  preferredQariId?: string;
}

export const ADHKAR_VOICE_OPTIONS: AdhkarVoiceProfile[] = [
  // --- Group 1: 8 Real Human Sheikh Reciters ---
  {
    id: "hisn_studio",
    group: "human-sheikh",
    label: "Sheikh Hamad Al-Durayhim • Studio Human (Every Dua)",
    shortLabel: "Hamad Al-Durayhim",
    description:
      "Authentic Hisn al-Muslim human studio recording for every individual Dua card and chapter.",
    isHumanAudio: true,
    isFullSessionSheikh: true,
    langMode: "ar",
    speakerGender: "male",
    rate: 1.0,
    pitch: 1.0,
    voiceSlot: 0,
  },
  {
    id: "sheikh_alafasy",
    group: "human-sheikh",
    label: "Sheikh Mishary Rashid Alafasy • Human Reciter",
    shortLabel: "Mishary Alafasy",
    description:
      "Kuwait • Full Morning, Evening, Before-Sleep & Waking Adhkar + Alafasy Quranic verses.",
    isHumanAudio: true,
    isFullSessionSheikh: true,
    langMode: "ar",
    speakerGender: "male",
    rate: 1.0,
    pitch: 1.0,
    voiceSlot: 0,
    preferredQariId: "alafasy",
  },
  {
    id: "sheikh_fares",
    group: "human-sheikh",
    label: "Sheikh Fares Abbad • Human Reciter",
    shortLabel: "Fares Abbad",
    description: "Warm, crisp & rhythmic complete Morning and Evening Adhkar recitation.",
    isHumanAudio: true,
    isFullSessionSheikh: true,
    langMode: "ar",
    speakerGender: "male",
    rate: 1.0,
    pitch: 1.0,
    voiceSlot: 0,
  },
  {
    id: "sheikh_utaybi",
    group: "human-sheikh",
    label: "Sheikh Salman Al-Utaybi • Human Reciter",
    shortLabel: "Salman Al-Utaybi",
    description: "Riyadh • Gentle, serene complete Morning and Evening Adhkar recitation.",
    isHumanAudio: true,
    isFullSessionSheikh: true,
    langMode: "ar",
    speakerGender: "male",
    rate: 1.0,
    pitch: 1.0,
    voiceSlot: 0,
  },
  {
    id: "sheikh_qatami",
    group: "human-sheikh",
    label: "Sheikh Nasser Al-Qatami • Human Reciter",
    shortLabel: "Nasser Al-Qatami",
    description: "Riyadh • Deeply moving, contemplative Morning and Evening Adhkar.",
    isHumanAudio: true,
    isFullSessionSheikh: true,
    langMode: "ar",
    speakerGender: "male",
    rate: 1.0,
    pitch: 1.0,
    voiceSlot: 0,
  },
  {
    id: "sheikh_muaiqly",
    group: "human-sheikh",
    label: "Sheikh Maher Al-Muaiqly • Haram Imam",
    shortLabel: "Maher Al-Muaiqly",
    description: "Makkah • Complete Morning Adhkar + Maher Al-Muaiqly Quranic verses.",
    isHumanAudio: true,
    isFullSessionSheikh: true,
    langMode: "ar",
    speakerGender: "male",
    rate: 1.0,
    pitch: 1.0,
    voiceSlot: 0,
    preferredQariId: "maher",
  },
  {
    id: "sheikh_jibreel",
    group: "human-sheikh",
    label: "Sheikh Muhammad Jibreel • Cairo Reciter",
    shortLabel: "Muhammad Jibreel",
    description: "Al-Azhar Cairo • Classic resonant Morning and Evening Adhkar recitation.",
    isHumanAudio: true,
    isFullSessionSheikh: true,
    langMode: "ar",
    speakerGender: "male",
    rate: 1.0,
    pitch: 1.0,
    voiceSlot: 0,
  },
  {
    id: "sheikh_rifai",
    group: "human-sheikh",
    label: "Sheikh Hani Ar-Rifai • Human Reciter",
    shortLabel: "Hani Ar-Rifai",
    description: "Jeddah • Heartfelt, soft Morning and Evening Adhkar recitation.",
    isHumanAudio: true,
    isFullSessionSheikh: true,
    langMode: "ar",
    speakerGender: "male",
    rate: 1.0,
    pitch: 1.0,
    voiceSlot: 0,
  },
  // --- Group 2: Distinct Neural / Device Arabic & Bilingual Spoken Speakers ---
  {
    id: "clear",
    group: "spoken-arabic",
    label: "Arabic Male A • Clear Neural Speaker",
    shortLabel: "Arabic Male A",
    description: "Distinct primary male Arabic neural speaker at a steady pace.",
    isHumanAudio: false,
    langMode: "ar",
    speakerGender: "male",
    rate: 0.9,
    pitch: 1.0,
    voiceSlot: 0,
  },
  {
    id: "deep",
    group: "spoken-arabic",
    label: "Arabic Male B • Deep Baritone Speaker",
    shortLabel: "Arabic Male B",
    description: "Second distinct male Arabic neural speaker with lower baritone timbre.",
    isHumanAudio: false,
    langMode: "ar",
    speakerGender: "male",
    rate: 0.84,
    pitch: 0.84,
    voiceSlot: 1,
  },
  {
    id: "gentle",
    group: "spoken-arabic",
    label: "Arabic Female A • Clear Neural Speaker",
    shortLabel: "Arabic Female A",
    description: "Distinct primary female Arabic neural speaker with warm articulation.",
    isHumanAudio: false,
    langMode: "ar",
    speakerGender: "female",
    rate: 0.93,
    pitch: 1.08,
    voiceSlot: 0,
  },
  {
    id: "reflective",
    group: "spoken-arabic",
    label: "Arabic Female B • Calm Slow Speaker",
    shortLabel: "Arabic Female B",
    description: "Second distinct female Arabic neural speaker at an unhurried 0.76x pace.",
    isHumanAudio: false,
    langMode: "ar",
    speakerGender: "female",
    rate: 0.76,
    pitch: 0.94,
    voiceSlot: 1,
  },
  {
    id: "bilingual",
    group: "spoken-arabic",
    label: "Arabic + English Meaning • Dual Voice",
    shortLabel: "Arabic + English",
    description: "Recites the Arabic supplication first, then reads the English meaning aloud.",
    isHumanAudio: true,
    isBilingual: true,
    langMode: "bilingual",
    speakerGender: "male",
    rate: 0.92,
    pitch: 1.0,
    voiceSlot: 0,
  },
  // --- Group 3: Distinct English Meaning Narrators ---
  {
    id: "en_male",
    group: "spoken-english",
    label: "English Meaning • Male Narrator",
    shortLabel: "English Male",
    description: "Reads transliteration and English meaning in a distinct male narrator voice.",
    isHumanAudio: false,
    langMode: "en",
    speakerGender: "male",
    rate: 0.92,
    pitch: 0.92,
    voiceSlot: 0,
  },
  {
    id: "en_female",
    group: "spoken-english",
    label: "English Meaning • Female Narrator",
    shortLabel: "English Female",
    description: "Reads transliteration and English meaning in a distinct female narrator voice.",
    isHumanAudio: false,
    langMode: "en",
    speakerGender: "female",
    rate: 0.92,
    pitch: 1.04,
    voiceSlot: 0,
  },
];

const BUILTIN_ADHKAR_VOICE_SET = new Set<string>(ADHKAR_VOICE_OPTIONS.map((v) => v.id));

export function isDeviceCustomAdhkarVoice(raw?: unknown): raw is `device:${string}` {
  return typeof raw === "string" && raw.startsWith("device:") && raw.trim().length > 7;
}

export function extractDeviceVoiceName(raw?: unknown): string | null {
  if (!isDeviceCustomAdhkarVoice(raw)) return null;
  const cleaned = raw
    .slice(7)
    .replace(/[\r\n|]/g, "")
    .trim()
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : null;
}

export function formatDeviceAdhkarVoiceId(voiceName: string): AdhkarVoiceId {
  const cleaned = voiceName.replace(/[\r\n|]/g, "").trim().slice(0, 120);
  return cleaned ? (`device:${cleaned}` as AdhkarVoiceId) : DEFAULT_ADHKAR_VOICE_ID;
}

export function normalizeAdhkarVoiceId(raw?: unknown): AdhkarVoiceId {
  if (typeof raw === "string") {
    if (BUILTIN_ADHKAR_VOICE_SET.has(raw)) {
      return raw as BuiltInAdhkarVoiceId;
    }
    const devName = extractDeviceVoiceName(raw);
    if (devName) {
      return `device:${devName}`;
    }
  }
  return DEFAULT_ADHKAR_VOICE_ID;
}

export function getAdhkarVoiceProfile(raw?: unknown): AdhkarVoiceProfile {
  const id = normalizeAdhkarVoiceId(raw);
  return (
    ADHKAR_VOICE_OPTIONS.find((v) => v.id === id) ||
    ADHKAR_VOICE_OPTIONS.find((v) => v.id === DEFAULT_ADHKAR_VOICE_ID) ||
    ADHKAR_VOICE_OPTIONS[0]
  );
}

export const ADHKAR_VOICE_GROUPS: {
  id: AdhkarVoiceGroup;
  label: string;
  options: AdhkarVoiceProfile[];
}[] = [
  {
    id: "human-sheikh",
    label: "Real Human Sheikh Reciters (Arabic Audio)",
    options: ADHKAR_VOICE_OPTIONS.filter((v) => v.group === "human-sheikh"),
  },
  {
    id: "spoken-arabic",
    label: "Distinct Arabic & Bilingual Spoken Voices",
    options: ADHKAR_VOICE_OPTIONS.filter((v) => v.group === "spoken-arabic"),
  },
  {
    id: "spoken-english",
    label: "English Meaning & Transliteration Narrators",
    options: ADHKAR_VOICE_OPTIONS.filter((v) => v.group === "spoken-english"),
  },
];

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

export const WORKDAY_SMART_PRAYER_MODES: Record<PrayerAlertKey, AdhanAlertMode> = {
  fajr: "uninterruptible",
  dhuhr: "notification",
  asr: "notification",
  maghrib: "interruptible",
  isha: "interruptible",
};

export function getEffectivePrayerAdhanMode(options: {
  globalMode?: unknown;
  usePerPrayerModes?: boolean;
  perPrayerModes?: PerPrayerAdhanModes;
  prayerKey: PrayerAlertKey;
  isAudioEnabled?: boolean;
}): AdhanAlertMode {
  if (options.isAudioEnabled === false) return "notification";
  if (options.usePerPrayerModes && options.perPrayerModes) {
    const specific = options.perPrayerModes[options.prayerKey];
    if (
      specific === "notification" ||
      specific === "interruptible" ||
      specific === "uninterruptible"
    ) {
      return specific;
    }
  }
  return normalizeAdhanMode(options.globalMode);
}

export interface AthanVoiceOption {
  id: AthanVoiceId;
  name: string;
  subtitle: string;
  url: string | null; // null = synthesized 100% offline Web Audio gentle chime
  isBundledOffline: boolean;
  group: "bundled" | "library";
}

export interface FajrAthanVoiceOption {
  id: FajrAthanVoiceId;
  name: string;
  subtitle: string;
  url: string;
  isBundledOffline: boolean;
}

export const ATHAN_VOICES: AthanVoiceOption[] = [
  {
    id: "makkah",
    name: "Makkah (Masjid al-Haram)",
    subtitle: "Live Haramain recording (CC BY 3.0, offline-bundled)",
    url: "./audio/athan_makkah.m4a",
    isBundledOffline: true,
    group: "bundled",
  },
  {
    id: "madinah",
    name: "Madinah (Al-Masjid an-Nabawi)",
    subtitle: "Live Prophet's Mosque recording (CC BY 3.0, offline-bundled)",
    url: "./audio/athan_madinah.m4a",
    isBundledOffline: true,
    group: "bundled",
  },
  {
    id: "aqsa",
    name: "Classic Adhan (Aaqib Azeez)",
    subtitle: "Clear CC0 public-domain recording (offline-bundled)",
    url: "./audio/athan_classic.m4a",
    isBundledOffline: true,
    group: "bundled",
  },
  {
    id: "takbir",
    name: 'Short Takbir ("Allahu Akbar")',
    subtitle: "10-second opening Takbir for work or quiet settings (offline-bundled)",
    url: "./audio/athan_takbir.m4a",
    isBundledOffline: true,
    group: "bundled",
  },
  {
    id: "chime",
    name: "Gentle Offline Chime",
    subtitle: "100% offline synthesized soft bell (no audio file)",
    url: null,
    isBundledOffline: true,
    group: "bundled",
  },
  {
    id: "alafasy",
    name: "Sheikh Mishary Rashid Alafasy",
    subtitle: "Kuwait • Clear melodious Adhan (Save Offline ready)",
    url: "https://archive.org/download/AthanAlafasyHighQuality/Athan%20Alafasy-High%20Quality.mp3",
    isBundledOffline: false,
    group: "library",
  },
  {
    id: "ali_mulla",
    name: "Sheikh Ali Ahmad Mulla (Makkah)",
    subtitle: "Chief Muezzin of Masjid al-Haram (Save Offline ready)",
    url: "https://archive.org/download/alfirdwsiy1356856856835683535683_gmail/%D8%B9%D9%84%D9%8A%20%D8%A3%D8%AD%D9%85%D8%AF%20%D9%85%D9%84%D8%A7%20-%20%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B9%20%D9%88%D8%AA%D8%AD%D9%85%D9%8A%D9%84%20%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86%20%D8%A7%D9%84%D9%83%D8%B1%D9%8A%D9%85%20-%20%D8%AA%D9%8A%20%D9%81%D9%8A%20%D9%82%D8%B1%D8%A2%D9%86.MP3",
    isBundledOffline: false,
    group: "library",
  },
  {
    id: "surayhi",
    name: "Sheikh Abdul Majeed Al-Suraihi (Madinah)",
    subtitle: "Al-Masjid an-Nabawi Muezzin (Save Offline ready)",
    url: "https://archive.org/download/MadinahAsrAdhan2913SheikhSurayhi/Madinah%20Asr%20Adhan%202-9-13%20Sheikh%20Surayhi.mp3",
    isBundledOffline: false,
    group: "library",
  },
  {
    id: "qatami",
    name: "Sheikh Nasser Al-Qatami (Riyadh)",
    subtitle: "Warm, resonant Saudi Adhan (Save Offline ready)",
    url: "https://archive.org/download/azan-by-nasir-al-qatami/Azan%20by%20Nasir%20Al%20Qatami.mp3",
    isBundledOffline: false,
    group: "library",
  },
  {
    id: "egypt",
    name: "Sheikh Abdulnasser Harak (Cairo, Egypt)",
    subtitle: "Classic Egyptian Maqam Adhan (Save Offline ready)",
    url: "https://archive.org/download/adhan-from-egypt-abdulnasser-harak/Adhan%20from%20Egypt%20Abdulnasser%20Harak.mp3",
    isBundledOffline: false,
    group: "library",
  },
  {
    id: "quds",
    name: "Masjid al-Aqsa, Jerusalem (Naji Al-Qazzaz)",
    subtitle: "Live Al-Aqsa call to prayer (Save Offline ready)",
    url: "https://archive.org/download/24-1445-9-10-2023/%D8%A3%D8%B0%D8%A7%D9%86%20%D8%A7%D9%84%D9%85%D8%BA%D8%B1%D8%A8%20%D9%8A%D8%B1%D9%81%D8%B9%D9%87%20%D9%86%D8%A7%D8%AC%D9%8A%20%D8%A7%D9%84%D9%82%D8%B2%D8%A7%D8%B2%20%D9%85%D9%86%20%D8%A7%D9%84%D9%85%D8%B3%D8%AC%D8%AF%20%D8%A7%D9%84%D8%A3%D9%82%D8%B5%D9%89%20%D8%A7%D9%84%D9%85%D8%A8%D8%A7%D8%B1%D9%83%20%20%D8%A7%D9%84%D8%A5%D8%AB%D9%86%D9%8A%D9%86%2024%20%D8%B1%D8%A8%D9%8A%D8%B9%20%D8%A7%D9%84%D8%A3%D9%88%D9%84%201445%D9%87%D8%AC%D8%B1%D9%8A%209%2010%202023%D9%85.mp3",
    isBundledOffline: false,
    group: "library",
  },
];

export const FAJR_ATHAN_VOICES: FajrAthanVoiceOption[] = [
  {
    id: "fajr",
    name: "Malmö Mosque (Fajr)",
    subtitle: 'Includes "As-salatu khayrun min an-nawm" (CC BY 3.0, offline-bundled)',
    url: "./audio/athan_fajr.m4a",
    isBundledOffline: true,
  },
  {
    id: "fajr_makkah",
    name: "Makkah Masjid al-Haram (Fajr)",
    subtitle: 'Haramain dawn Adhan with "As-salatu khayrun min an-nawm" (Save Offline ready)',
    url: "https://archive.org/download/AzanFajrPrayerFromTheHolyMosqueInMecca/wma.mp3",
    isBundledOffline: false,
  },
  {
    id: "fajr_alafasy",
    name: "Sheikh Mishary Alafasy (Fajr)",
    subtitle: 'Alafasy dawn Adhan with "As-salatu khayrun min an-nawm" (Save Offline ready)',
    url: "https://archive.org/download/AthanAl-fajirMuhammediezanMisharyRashedAlafasy/AthanAl-fajirMuhammediezanMisharyRashedAlafasy.mp3",
    isBundledOffline: false,
  },
];

export const DEDICATED_FAJR_ATHAN = FAJR_ATHAN_VOICES[0];

export function normalizeFajrAthanVoiceId(raw?: unknown): FajrAthanVoiceId {
  if (raw === "fajr" || raw === "fajr_makkah" || raw === "fajr_alafasy") {
    return raw;
  }
  return "fajr";
}

export function getFajrAthanMeta(id?: unknown): FajrAthanVoiceOption {
  const normalized = normalizeFajrAthanVoiceId(id);
  return FAJR_ATHAN_VOICES.find((v) => v.id === normalized) || FAJR_ATHAN_VOICES[0];
}

export function getAthanVoiceMeta(id: AthanVoiceId | undefined): AthanVoiceOption {
  return ATHAN_VOICES.find((v) => v.id === id) || ATHAN_VOICES[0];
}

export function resolveAnyAthanVoiceMeta(
  id: AthanVoiceId | FajrAthanVoiceId | undefined
): { id: AthanVoiceId | FajrAthanVoiceId; name: string; subtitle: string; url: string | null; isBundledOffline: boolean } {
  if (id === "fajr" || id === "fajr_makkah" || id === "fajr_alafasy") {
    return getFajrAthanMeta(id);
  }
  return getAthanVoiceMeta(id);
}

/**
 * Cache an Athan audio file (bundled or remote library Muezzin) into CacheStorage so
 * Web, PWA, and Cloudflare playback works offline after first download.
 */
export async function cacheAthanVoice(voiceId: AthanVoiceId | FajrAthanVoiceId): Promise<boolean> {
  const voice = resolveAnyAthanVoiceMeta(voiceId);
  if (!voice.url) return true;
  if (typeof window === "undefined" || !("caches" in window)) return false;

  try {
    const cache = await caches.open(ATHAN_CACHE_NAME);
    const resolvedUrl = new URL(voice.url, window.location.href).href;
    const existing = await cache.match(resolvedUrl);
    if (existing) return true;

    const isRemote = /^https?:\/\//i.test(voice.url);
    const res = await fetch(resolvedUrl, isRemote ? { mode: "cors" } : undefined);
    if (res && res.ok) {
      await cache.put(resolvedUrl, res);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function isAthanVoiceCached(
  voiceId: AthanVoiceId | FajrAthanVoiceId
): Promise<boolean> {
  const voice = resolveAnyAthanVoiceMeta(voiceId);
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

export async function getCachedAthanPlaybackUrl(
  voiceId: AthanVoiceId | FajrAthanVoiceId
): Promise<string | null> {
  const voice = resolveAnyAthanVoiceMeta(voiceId);
  if (!voice.url) return null;
  if (typeof window === "undefined" || !("caches" in window)) return voice.url;
  try {
    const cache = await caches.open(ATHAN_CACHE_NAME);
    const resolvedUrl = new URL(voice.url, window.location.href).href;
    const hit = await cache.match(resolvedUrl);
    if (hit) {
      const blob = await hit.blob();
      return URL.createObjectURL(blob);
    }
  } catch {
    // Fall back to direct URL
  }
  return voice.url;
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
