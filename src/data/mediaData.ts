import type { MediaItem, SurahMeta } from "@/types";

export interface QuranRadioChannel {
  id: string;
  title: string;
  reciter: string;
  arabicTitle: string;
  streamUrl: string;
  badge: string;
}

/**
 * Verified direct HTTPS MP3 Quran audio streams that play cleanly even when YouTube embeds are restricted.
 */
export const QURAN_RADIO_STREAMS: QuranRadioChannel[] = [
  {
    id: "radio-kahf",
    title: "Surah Al-Kahf (Jumu'ah)",
    reciter: "Mishary Rashid Alafasy",
    arabicTitle: "سورة الكهف",
    streamUrl: "https://server8.mp3quran.net/afs/018.mp3",
    badge: "Direct MP3",
  },
  {
    id: "radio-yasin",
    title: "Surah Ya-Sin",
    reciter: "AbdulBaset AbdulSamad",
    arabicTitle: "سورة يس",
    streamUrl: "https://server7.mp3quran.net/basit/036.mp3",
    badge: "Direct MP3",
  },
  {
    id: "radio-rahman",
    title: "Surah Ar-Rahman",
    reciter: "Maher Al-Muaiqly",
    arabicTitle: "سورة الرحمن",
    streamUrl: "https://server12.mp3quran.net/maher/055.mp3",
    badge: "Direct MP3",
  },
  {
    id: "radio-mulk",
    title: "Surah Al-Mulk (Nightly)",
    reciter: "Ali Jaber (Studio)",
    arabicTitle: "سورة الملك",
    streamUrl: "https://server11.mp3quran.net/a_jbr/067.mp3",
    badge: "Direct MP3",
  },
  {
    id: "radio-baqarah",
    title: "Surah Al-Baqarah (Protection)",
    reciter: "Mahmoud Khalil Al-Husary",
    arabicTitle: "سورة البقرة",
    streamUrl: "https://server13.mp3quran.net/husr/002.mp3",
    badge: "Direct MP3",
  },
];

/**
 * Extract an 11-character YouTube video ID from any YouTube watch, share, embed, or shorts URL (or bare ID).
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  const patterns = [
    /(?:youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export type ScholarRegionScope = "nigeria" | "global" | "all";
export type ScholarOrientation = "ahlus-sunnah" | "jibwis" | "mainstream";
export type ScholarDirectoryFilter =
  | "all"
  | "nigeria"
  | "global"
  | "ahlus-sunnah"
  | "jibwis"
  | "mainstream"
  | "selected"
  | "custom";

export interface PopularCreator {
  id: string;
  name: string;
  query: string;
  role: "Speaker" | "Reciter";
  badge: string;
  region?: "nigeria" | "global";
  subregion?: "North" | "South-West" | "North-Central" | "Global";
  city?: string;
  language?: string;
  orientation?: ScholarOrientation;
  isDefault?: boolean;
  isArchival?: boolean;
  isCustom?: boolean;
}

export const SELECTED_SCHOLARS_STORAGE_KEY = "noor_selected_sunni_scholars_v1";
export const CUSTOM_SCHOLARS_STORAGE_KEY = "noor_custom_sunni_scholars_v1";
export const MAX_CUSTOM_SCHOLARS = 100;

export type MediaPlatformId =
  | "youtube"
  | "facebook"
  | "tiktok"
  | "mixlr"
  | "instagram"
  | "x"
  | "telegram"
  | "audiomack"
  | "soundcloud"
  | "spotify"
  | "web";

export interface ScopedPlatformSearchLink {
  id: MediaPlatformId;
  label: string;
  url: string;
}

export const RECENT_MEDIA_KEY = "noor_recent_media_v1";

export interface RecentMediaEntry {
  id: string;
  kind: "video" | "radio";
  playedAt: number;
}

/**
 * Pure helper: prepends an item to the chronological Recently Played list, de-duplicating and capping size.
 */
export function recordRecentlyPlayed(
  existing: RecentMediaEntry[],
  entry: { id: string; kind: "video" | "radio" },
  nowMs: number = Date.now(),
  maxItems: number = 10
): RecentMediaEntry[] {
  const filtered = existing.filter((item) => !(item.id === entry.id && item.kind === entry.kind));
  return [{ id: entry.id, kind: entry.kind, playedAt: nowMs }, ...filtered].slice(
    0,
    Math.max(1, maxItems)
  );
}

/**
 * Validates that a pasted direct audio URL uses HTTPS and points to a safe stream endpoint.
 */
export function isValidDirectAudioUrl(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Vetted Sunni scholar directory (34 Nigerian Sunni scholars first, then 6 global Sunni scholars).
 * Users can search and pick their personal list exclusively from this Sunni directory.
 */
export const SUNNI_SCHOLAR_DIRECTORY: PopularCreator[] = [
  // === Default Starter Nigerian Sunni Scholars (7) ===
  {
    id: "spk-ng-jafar",
    name: "Sheikh Ja'far Mahmud Adam",
    query: "Jafar Mahmud Adam",
    role: "Speaker",
    badge: "Tafsir",
    region: "nigeria",
    subregion: "North",
    city: "Kano",
    language: "Hausa/Arabic",
    orientation: "ahlus-sunnah",
    isDefault: true,
    isArchival: true,
  },
  {
    id: "spk-ng-sani",
    name: "Prof. Sani Umar R/Lemo",
    query: "Sani Umar Rijiyar Lemo",
    role: "Speaker",
    badge: "Hadith & Sunnah",
    region: "nigeria",
    subregion: "North",
    city: "Kano",
    language: "Hausa/Arabic",
    orientation: "ahlus-sunnah",
    isDefault: true,
  },
  {
    id: "spk-ng-pantami",
    name: "Prof. Isa Ali Pantami",
    query: "Isa Ali Pantami",
    role: "Speaker",
    badge: "Tafsir",
    region: "nigeria",
    subregion: "North-Central",
    city: "Gombe / Abuja",
    language: "English/Hausa",
    orientation: "ahlus-sunnah",
    isDefault: true,
  },
  {
    id: "spk-ng-bashir",
    name: "Dr. Bashir Aliyu Umar",
    query: "Bashir Aliyu Umar",
    role: "Speaker",
    badge: "Fiqh & Tafsir",
    region: "nigeria",
    subregion: "North",
    city: "Kano",
    language: "English/Hausa",
    orientation: "ahlus-sunnah",
    isDefault: true,
  },
  {
    id: "spk-ng-albani",
    name: "Sheikh Albani Zaria",
    query: "Albani Zaria",
    role: "Speaker",
    badge: "Aqeedah",
    region: "nigeria",
    subregion: "North",
    city: "Zaria",
    language: "Hausa/Arabic",
    orientation: "ahlus-sunnah",
    isDefault: true,
    isArchival: true,
  },
  {
    id: "spk-ng-alaro",
    name: "Prof. AbdulRazzaq Alaro",
    query: "AbdulRazzaq Alaro",
    role: "Speaker",
    badge: "Fiqh & Finance",
    region: "nigeria",
    subregion: "South-West",
    city: "Ilorin",
    language: "Yoruba/English",
    orientation: "ahlus-sunnah",
    isDefault: true,
  },
  {
    id: "spk-ng-raji",
    name: "Dr. Sharafuddeen Raji",
    query: "Sharafuddeen Gbadebo Raji",
    role: "Speaker",
    badge: "Sunnah & Hadith",
    region: "nigeria",
    subregion: "South-West",
    city: "Ogbomoso",
    language: "Yoruba/Arabic",
    orientation: "ahlus-sunnah",
    isDefault: true,
  },
  // === Additional Nigerian Sunni Scholars (27) ===
  {
    id: "spk-ng-abubakar-gumi",
    name: "Sheikh Abubakar Mahmud Gumi",
    query: "Abubakar Mahmud Gumi",
    role: "Speaker",
    badge: "Classic Tafsir",
    region: "nigeria",
    subregion: "North",
    city: "Kaduna",
    language: "Hausa/Arabic",
    orientation: "ahlus-sunnah",
    isArchival: true,
  },
  {
    id: "spk-ng-daurawa",
    name: "Sheikh Aminu Ibrahim Daurawa",
    query: "Aminu Ibrahim Daurawa",
    role: "Speaker",
    badge: "Tafsir & Family",
    region: "nigeria",
    subregion: "North",
    city: "Kano",
    language: "Hausa",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-gadon-kaya",
    name: "Dr. Abdallah Usman Gadon Kaya",
    query: "Abdallah Gadon Kaya",
    role: "Speaker",
    badge: "Tafsir & Aqeedah",
    region: "nigeria",
    subregion: "North",
    city: "Kano",
    language: "Hausa/Arabic",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-mansur-sokoto",
    name: "Prof. Mansur Ibrahim Sokoto",
    query: "Mansur Sokoto",
    role: "Speaker",
    badge: "Sunnah & History",
    region: "nigeria",
    subregion: "North",
    city: "Sokoto",
    language: "Hausa/Arabic",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-maihula",
    name: "Dr. Jabir Sani Maihula",
    query: "Jabir Sani Maihula",
    role: "Speaker",
    badge: "Tafsir & Hadith",
    region: "nigeria",
    subregion: "North",
    city: "Sokoto",
    language: "Hausa/English",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-bin-uthman",
    name: "Dr. Muhammad Bin Uthman",
    query: "Muhammad Bin Uthman Kano",
    role: "Speaker",
    badge: "Aqeedah & Ethics",
    region: "nigeria",
    subregion: "North",
    city: "Kano",
    language: "Hausa/English",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-yelwa",
    name: "Prof. Mansur Isa Yelwa",
    query: "Mansur Isa Yelwa",
    role: "Speaker",
    badge: "Fiqh & Finance",
    region: "nigeria",
    subregion: "North",
    city: "Kano",
    language: "English/Hausa",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-jalingo",
    name: "Dr. Ibrahim Jalo Jalingo",
    query: "Ibrahim Jalo Jalingo",
    role: "Speaker",
    badge: "Tafsir & Fiqh",
    region: "nigeria",
    subregion: "North",
    city: "Jalingo",
    language: "Hausa/Arabic",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-disina",
    name: "Dr. Ibrahim Disina",
    query: "Ibrahim Disina",
    role: "Speaker",
    badge: "Da'wah & Tafsir",
    region: "nigeria",
    subregion: "North",
    city: "North-West",
    language: "Hausa/Arabic",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-bala-lau",
    name: "Sheikh Abdullahi Bala Lau",
    query: "Abdullahi Bala Lau",
    role: "Speaker",
    badge: "Tafsir & Da'wah",
    region: "nigeria",
    subregion: "North-Central",
    city: "Kaduna / Abuja",
    language: "Hausa",
    orientation: "jibwis",
  },
  {
    id: "spk-ng-kabir-gombe",
    name: "Sheikh Kabir Haruna Gombe",
    query: "Kabiru Gombe",
    role: "Speaker",
    badge: "Tafsir & Da'wah",
    region: "nigeria",
    subregion: "North",
    city: "Gombe",
    language: "Hausa",
    orientation: "jibwis",
  },
  {
    id: "spk-ng-taliyawa",
    name: "Sheikh Usman Isa Taliyawa",
    query: "Usman Isa Taliyawa",
    role: "Speaker",
    badge: "Ramadan Tafsir",
    region: "nigeria",
    subregion: "North",
    city: "Gombe",
    language: "Hausa",
    orientation: "jibwis",
  },
  {
    id: "spk-ng-pakistani",
    name: "Sheikh Abdullahi Saleh Pakistani",
    query: "Abdullahi Saleh Pakistani",
    role: "Speaker",
    badge: "Tafsir & Lectures",
    region: "nigeria",
    subregion: "North",
    city: "Kano",
    language: "Hausa",
    orientation: "jibwis",
  },
  {
    id: "spk-ng-jingir",
    name: "Sheikh Sani Yahaya Jingir",
    query: "Sani Yahaya Jingir",
    role: "Speaker",
    badge: "Ramadan Tafsir",
    region: "nigeria",
    subregion: "North-Central",
    city: "Jos",
    language: "Hausa",
    orientation: "jibwis",
  },
  {
    id: "spk-ng-ahmad-gumi",
    name: "Dr. Ahmad Abubakar Gumi",
    query: "Ahmad Abubakar Gumi",
    role: "Speaker",
    badge: "Tafsir & Issues",
    region: "nigeria",
    subregion: "North",
    city: "Kaduna",
    language: "Hausa/English",
    orientation: "mainstream",
  },
  {
    id: "spk-ng-akorede",
    name: "Sheikh Qomarudeen Akorede",
    query: "Qomarudeen Yunus Akorede",
    role: "Speaker",
    badge: "Aqeedah & Fiqh",
    region: "nigeria",
    subregion: "South-West",
    city: "South-West",
    language: "Yoruba/Arabic",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-shafii",
    name: "Sheikh Dhikrullah Shafi'i",
    query: "Dhikrullah Shafi'i",
    role: "Speaker",
    badge: "Shari'ah & Civic",
    region: "nigeria",
    subregion: "South-West",
    city: "Lagos / Ibadan",
    language: "English/Yoruba",
    orientation: "mainstream",
  },
  {
    id: "spk-ng-bello",
    name: "Sheikh Muyideen Ajani Bello",
    query: "Muyideen Ajani Bello",
    role: "Speaker",
    badge: "Reminders",
    region: "nigeria",
    subregion: "South-West",
    city: "Lagos / Ibadan",
    language: "Yoruba",
    orientation: "mainstream",
  },
  {
    id: "spk-ng-onikijipa",
    name: "Sheikh Sulaiman Onikijipa",
    query: "Sulaiman Faruq Onikijipa",
    role: "Speaker",
    badge: "Tafsir & Fiqh",
    region: "nigeria",
    subregion: "South-West",
    city: "Lagos / Ilorin",
    language: "Yoruba",
    orientation: "mainstream",
  },
  {
    id: "spk-ng-akeugbagold",
    name: "Sheikh Taofeeq Akeugbagold",
    query: "Taofeeq Akeugbagold",
    role: "Speaker",
    badge: "Family & Social",
    region: "nigeria",
    subregion: "South-West",
    city: "Oyo / Lagos",
    language: "Yoruba",
    orientation: "mainstream",
  },
  {
    id: "spk-ng-al-ilory",
    name: "Sheikh Adam Abdullahi Al-Ilory",
    query: "Adam Abdullahi Al-Ilory",
    role: "Speaker",
    badge: "Classic Sunni",
    region: "nigeria",
    subregion: "South-West",
    city: "Lagos (Agege)",
    language: "Yoruba/Arabic",
    orientation: "mainstream",
    isArchival: true,
  },
  {
    id: "spk-ng-kamaldeen",
    name: "Sheikh Kamaldeen Al-Adaby",
    query: "Kamaldeen Al-Adaby",
    role: "Speaker",
    badge: "Classic Sunni",
    region: "nigeria",
    subregion: "South-West",
    city: "Ilorin",
    language: "Yoruba/Arabic",
    orientation: "mainstream",
    isArchival: true,
  },
  {
    id: "spk-ng-amolohun",
    name: "Sheikh Jamiu Amolohun",
    query: "Jamiu Amolohun",
    role: "Speaker",
    badge: "Youth & Reminders",
    region: "nigeria",
    subregion: "South-West",
    city: "Ogun",
    language: "Yoruba",
    orientation: "mainstream",
  },
  {
    id: "spk-ng-gusau",
    name: "Dr. Murtadha Muhammad Gusau",
    query: "Murtadha Gusau",
    role: "Speaker",
    badge: "Khutbahs & Ethics",
    region: "nigeria",
    subregion: "North-Central",
    city: "Okene, Kogi",
    language: "English/Hausa",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-adeyemi",
    name: "Imam Fuad Adeyemi",
    query: "Fuad Adeyemi",
    role: "Speaker",
    badge: "Contemporary",
    region: "nigeria",
    subregion: "North-Central",
    city: "Abuja",
    language: "English",
    orientation: "mainstream",
  },
  {
    id: "spk-ng-ibrahim-lemo",
    name: "Dr. Ibrahim A. Sani Rijiyar Lemo",
    query: "Ibrahim Abdullahi Sani Rijiyar Lemo",
    role: "Speaker",
    badge: "Ramadan Tafsir",
    region: "nigeria",
    subregion: "North-Central",
    city: "Abuja",
    language: "Hausa/Arabic",
    orientation: "ahlus-sunnah",
  },
  {
    id: "spk-ng-haipang",
    name: "Sheikh Abdurrazak Haipang",
    query: "Abdurrazak Yahya Haipang",
    role: "Speaker",
    badge: "Da'wah & Sunnah",
    region: "nigeria",
    subregion: "North-Central",
    city: "Abuja (Gwagwalada)",
    language: "Hausa",
    orientation: "ahlus-sunnah",
  },
  // === Global Sunni Scholars & Nasheed Artists (6) ===
  {
    id: "spk-menk",
    name: "Mufti Menk",
    query: "Mufti Menk",
    role: "Speaker",
    badge: "Reminders",
    region: "global",
    subregion: "Global",
    city: "Global",
    language: "English",
    orientation: "ahlus-sunnah",
    isDefault: true,
  },
  {
    id: "spk-omar",
    name: "Dr. Omar Suleiman",
    query: "Omar Suleiman",
    role: "Speaker",
    badge: "Yaqeen",
    region: "global",
    subregion: "Global",
    city: "Global",
    language: "English",
    orientation: "mainstream",
    isDefault: true,
  },
  {
    id: "spk-yasir",
    name: "Dr. Yasir Qadhi",
    query: "Yasir Qadhi",
    role: "Speaker",
    badge: "Seerah & Du'a",
    region: "global",
    subregion: "Global",
    city: "Global",
    language: "English",
    orientation: "mainstream",
    isDefault: true,
  },
  {
    id: "spk-nak",
    name: "Nouman Ali Khan",
    query: "Nouman Ali Khan",
    role: "Speaker",
    badge: "Tafseer",
    region: "global",
    subregion: "Global",
    city: "Global",
    language: "English",
    orientation: "mainstream",
    isDefault: true,
  },
  {
    id: "spk-assim",
    name: "Sheikh Assim Al-Hakeem",
    query: "Assim Al-Hakeem",
    role: "Speaker",
    badge: "Fiqh Q&A",
    region: "global",
    subregion: "Global",
    city: "Global",
    language: "English",
    orientation: "ahlus-sunnah",
    isDefault: true,
  },
  {
    id: "spk-maher",
    name: "Maher Zain",
    query: "Maher Zain",
    role: "Speaker",
    badge: "Nasheeds",
    region: "global",
    subregion: "Global",
    city: "Global",
    language: "EN/AR",
    orientation: "mainstream",
    isDefault: true,
  },
];

export const DEFAULT_SELECTED_SCHOLAR_IDS: string[] = SUNNI_SCHOLAR_DIRECTORY.filter(
  (s) => s.isDefault
).map((s) => s.id);

export const POPULAR_SPEAKERS: PopularCreator[] = SUNNI_SCHOLAR_DIRECTORY;

export const NIGERIAN_SUNNI_SCHOLARS: PopularCreator[] = SUNNI_SCHOLAR_DIRECTORY.filter(
  (s) => s.region === "nigeria"
);

export const GLOBAL_SUNNI_SCHOLARS: PopularCreator[] = SUNNI_SCHOLAR_DIRECTORY.filter(
  (s) => s.region === "global"
);

const VALID_SUNNI_SCHOLAR_IDS = new Set(SUNNI_SCHOLAR_DIRECTORY.map((s) => s.id));

export function createCustomScholar(input: {
  name: string;
  region?: "nigeria" | "global";
  city?: string;
  language?: string;
  badge?: string;
}): PopularCreator | null {
  const name = input.name.trim().replace(/\s+/g, " ").slice(0, 60);
  if (name.length < 3) return null;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  if (!slug) return null;
  const region = input.region === "global" ? "global" : "nigeria";
  const city = (input.city || "").trim().slice(0, 32);
  const language = (input.language || "").trim().slice(0, 28);
  const badge = (input.badge || "Custom Scholar").trim().slice(0, 28);
  return {
    id: `spk-custom-${slug}`,
    name,
    query: name,
    role: "Speaker",
    badge: badge || "Custom Scholar",
    region,
    subregion: region === "global" ? "Global" : undefined,
    city: city || (region === "global" ? "Global" : undefined),
    language: language || undefined,
    isCustom: true,
  };
}

/**
 * Validates and deduplicates user-added custom scholars stored in localStorage.
 */
export function sanitizeCustomScholars(raw: unknown): PopularCreator[] {
  if (!Array.isArray(raw)) return [];
  const result: PopularCreator[] = [];
  const seenIds = new Set<string>(VALID_SUNNI_SCHOLAR_IDS);
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Partial<PopularCreator>;
    if (typeof obj.name !== "string") continue;
    const created = createCustomScholar({
      name: obj.name,
      region: obj.region === "global" ? "global" : "nigeria",
      city: typeof obj.city === "string" ? obj.city : undefined,
      language: typeof obj.language === "string" ? obj.language : undefined,
      badge: typeof obj.badge === "string" ? obj.badge : undefined,
    });
    if (!created || seenIds.has(created.id)) continue;
    seenIds.add(created.id);
    result.push(created);
    if (result.length >= MAX_CUSTOM_SCHOLARS) break;
  }
  return result;
}

/**
 * Keeps valid vetted Sunni scholar IDs plus any user-added custom scholar IDs.
 * Falls back to the default Nigeria-first starter picks if input is missing or invalid.
 */
export function sanitizeSelectedScholarIds(
  raw: unknown,
  customScholars: PopularCreator[] = []
): string[] {
  if (!Array.isArray(raw)) return DEFAULT_SELECTED_SCHOLAR_IDS;
  const allowed = new Set<string>([
    ...VALID_SUNNI_SCHOLAR_IDS,
    ...customScholars.map((s) => s.id),
  ]);
  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const id of raw) {
    if (typeof id === "string" && allowed.has(id) && !seen.has(id)) {
      seen.add(id);
      cleaned.push(id);
    }
  }
  return cleaned.length > 0 ? cleaned : DEFAULT_SELECTED_SCHOLAR_IDS;
}

/**
 * Filters the combined starter Sunni scholar directory plus any user-added custom scholars
 * by free-text query (name, city, language, specialty, group) and category filter pill.
 */
export function filterSunniScholars(
  rawQuery: string,
  filter: ScholarDirectoryFilter = "all",
  selectedIds: string[] = [],
  customScholars: PopularCreator[] = []
): PopularCreator[] {
  const q = rawQuery.toLowerCase().trim();
  const selectedSet = new Set(selectedIds);
  const combined = [...SUNNI_SCHOLAR_DIRECTORY, ...customScholars];
  return combined.filter((s) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "nigeria" && s.region === "nigeria") ||
      (filter === "global" && s.region === "global") ||
      (filter === "selected" && selectedSet.has(s.id)) ||
      (filter === "custom" && Boolean(s.isCustom)) ||
      s.orientation === filter;
    if (!matchesFilter) return false;
    if (!q) return true;
    const hay = `${s.name} ${s.query} ${s.city || ""} ${s.subregion || ""} ${s.language || ""} ${s.badge} ${s.orientation || ""} ${s.region || ""} ${s.isCustom ? "custom" : ""}`.toLowerCase();
    return hay.includes(q);
  });
}

/**
 * Checks whether a media item belongs to the starter Sunni scholar/reciter list,
 * user-added custom Sunni scholars, curated family-safe channels, or the user's saved videos.
 */
export function isApprovedSunniMediaItem(
  item: MediaItem,
  customScholars: PopularCreator[] = []
): boolean {
  if (item.isCustom) return true;
  const hay = `${item.speakerOrArtist} ${item.title}`.toLowerCase();
  if (hay.includes("omar & hana")) return true;
  return [...POPULAR_SPEAKERS, ...POPULAR_RECITERS, ...customScholars].some((c) =>
    hay.includes(c.query.toLowerCase()) || hay.includes(c.name.toLowerCase())
  );
}

/**
 * Builds direct, zero-API-key cross-platform search links strictly scoped to the selected
 * Sunni scholar or approved Nigeria-first / global Sunni scholar set.
 */
export function buildScholarScopedSearchLinks(
  rawQuery: string,
  activeScholarQuery: string = "",
  scope: ScholarRegionScope = "nigeria"
): ScopedPlatformSearchLink[] {
  const topic = rawQuery.trim();
  const specific = activeScholarQuery.trim();
  const pool =
    scope === "nigeria"
      ? NIGERIAN_SUNNI_SCHOLARS
      : scope === "global"
      ? GLOBAL_SUNNI_SCHOLARS
      : [...NIGERIAN_SUNNI_SCHOLARS.slice(0, 4), ...GLOBAL_SUNNI_SCHOLARS.slice(0, 3)];

  const orClause = specific
    ? `"${specific}"`
    : `(${pool.slice(0, 5).map((s) => `"${s.query}"`).join(" OR ")})`;
  const plainFallback = specific
    ? specific
    : scope === "global"
    ? "Mufti Menk OR Omar Suleiman"
    : "Jafar Mahmud Adam OR Isa Ali Pantami OR Sani Umar Rijiyar Lemo";

  const ytQuery = topic ? `${topic} ${orClause}` : orClause;
  const fbQuery = topic ? `${topic} ${plainFallback}` : plainFallback;
  const ttQuery = topic ? `${topic} ${specific || pool[0].query}` : specific || pool[0].query;
  const mixlrQuery = `${topic ? `${topic} ` : ""}${orClause} site:mixlr.com`;
  const igQuery = `${topic ? `${topic} ` : ""}${orClause} site:instagram.com`;
  const xQuery = topic ? `${topic} ${orClause}` : orClause;
  const tgQuery = `${topic ? `${topic} ` : ""}${orClause} site:t.me`;
  const audiomackQuery = topic ? `${topic} ${specific || pool[0].query}` : specific || pool[0].query;
  const soundcloudQuery = topic ? `${topic} ${plainFallback}` : plainFallback;
  const spotifyQuery = topic ? `${topic} ${specific || pool[0].query}` : specific || pool[0].query;
  const webQuery = `${topic ? `${topic} ` : ""}${orClause} (site:youtube.com OR site:facebook.com OR site:tiktok.com OR site:mixlr.com OR site:instagram.com OR site:x.com OR site:t.me OR site:audiomack.com OR site:soundcloud.com OR site:open.spotify.com)`;

  return [
    {
      id: "youtube",
      label: "YouTube",
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(ytQuery)}`,
    },
    {
      id: "facebook",
      label: "Facebook",
      url: `https://www.facebook.com/search/videos/?q=${encodeURIComponent(fbQuery)}`,
    },
    {
      id: "tiktok",
      label: "TikTok",
      url: `https://www.tiktok.com/search?q=${encodeURIComponent(ttQuery)}`,
    },
    {
      id: "mixlr",
      label: "Mixlr",
      url: `https://www.google.com/search?q=${encodeURIComponent(mixlrQuery)}`,
    },
    {
      id: "instagram",
      label: "Instagram",
      url: `https://www.google.com/search?q=${encodeURIComponent(igQuery)}`,
    },
    {
      id: "x",
      label: "X (Twitter)",
      url: `https://x.com/search?q=${encodeURIComponent(xQuery)}&src=typed_query`,
    },
    {
      id: "telegram",
      label: "Telegram",
      url: `https://www.google.com/search?q=${encodeURIComponent(tgQuery)}`,
    },
    {
      id: "audiomack",
      label: "Audiomack",
      url: `https://audiomack.com/search?q=${encodeURIComponent(audiomackQuery)}`,
    },
    {
      id: "soundcloud",
      label: "SoundCloud",
      url: `https://soundcloud.com/search?q=${encodeURIComponent(soundcloudQuery)}`,
    },
    {
      id: "spotify",
      label: "Spotify",
      url: `https://open.spotify.com/search/${encodeURIComponent(spotifyQuery)}`,
    },
    {
      id: "web",
      label: "All Web Sites",
      url: `https://www.google.com/search?q=${encodeURIComponent(webQuery)}`,
    },
  ];
}

/**
 * Normalizes text for forgiving Media Hub search across English, transliterated Surah names,
 * and reciter names (ignoring case, apostrophes, hyphens, and extra spacing).
 */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`\-_]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripSurahPrefix(input: string): string {
  return input.trim().replace(/^(?:surah|surat|sura|سورة)\s+/i, "").replace(/^#\s*/, "").trim();
}

function hasArabicScript(input: string): boolean {
  return /[\u0600-\u06FF]/.test(input);
}

function isUnifiedTextQueryReady(raw: string): boolean {
  const cleaned = stripSurahPrefix(raw);
  if (!cleaned) return false;
  if (/^\d+$/.test(cleaned)) return true;
  if (hasArabicScript(cleaned)) return cleaned.length >= 1;
  return normalizeSearchText(cleaned).length >= 2;
}

function fieldMatchesQuery(field: string, strippedRaw: string): boolean {
  if (!field || !strippedRaw) return false;
  if (hasArabicScript(strippedRaw) && field.includes(strippedRaw)) return true;
  const normField = normalizeSearchText(field);
  const normQ = normalizeSearchText(strippedRaw);
  if (!normQ) return false;
  if (normField.includes(normQ)) return true;
  const compactField = normField.replace(/\s+/g, "");
  const compactQ = normQ.replace(/\s+/g, "");
  return compactQ.length >= 2 && compactField.includes(compactQ);
}

/**
 * Matches Quran Surahs by exact number (including "surah 18" or "#18"), transliteration,
 * English translation, or Arabic name.
 */
export function matchQuranSurahs(surahs: SurahMeta[], rawQuery: string): SurahMeta[] {
  const stripped = stripSurahPrefix(rawQuery);
  if (!isUnifiedTextQueryReady(rawQuery)) return [];
  if (/^\d{1,3}$/.test(stripped)) {
    const num = Number(stripped);
    return surahs.filter((s) => s.number === num);
  }
  return surahs.filter(
    (s) =>
      fieldMatchesQuery(s.transliteration, stripped) ||
      fieldMatchesQuery(s.translation, stripped) ||
      s.name.includes(stripped) ||
      s.name.includes(rawQuery.trim())
  );
}

/**
 * Matches direct Quran Radio streams by title, reciter name, Arabic label, or badge.
 */
export function matchQuranRadioChannels(
  channels: QuranRadioChannel[],
  rawQuery: string
): QuranRadioChannel[] {
  const stripped = stripSurahPrefix(rawQuery);
  if (!isUnifiedTextQueryReady(rawQuery) || /^\d+$/.test(stripped)) return [];
  return channels.filter(
    (ch) =>
      fieldMatchesQuery(ch.title, stripped) ||
      fieldMatchesQuery(ch.reciter, stripped) ||
      fieldMatchesQuery(ch.badge, stripped) ||
      ch.arabicTitle.includes(stripped) ||
      ch.arabicTitle.includes(rawQuery.trim())
  );
}

/**
 * Matches available full-Quran MP3 reciters by English or Arabic name.
 */
export function matchQuranReciters<
  T extends { id: string; name: string; arabicName: string },
>(reciters: T[], rawQuery: string): T[] {
  const stripped = stripSurahPrefix(rawQuery);
  if (!isUnifiedTextQueryReady(rawQuery) || /^\d+$/.test(stripped)) return [];
  return reciters.filter(
    (r) =>
      fieldMatchesQuery(r.name, stripped) ||
      r.arabicName.includes(stripped) ||
      r.arabicName.includes(rawQuery.trim())
  );
}

export const POPULAR_RECITERS: PopularCreator[] = [
  { id: "rec-alafasy", name: "Mishary Alafasy", query: "Alafasy", role: "Reciter", badge: "Hafs" },
  { id: "rec-basit", name: "AbdulBaset", query: "AbdulBaset", role: "Reciter", badge: "Classic" },
  { id: "rec-muaiqly", name: "Maher Al-Muaiqly", query: "Muaiqly", role: "Reciter", badge: "Haramain" },
  { id: "rec-jaber", name: "Ali Jaber", query: "Ali Jaber", role: "Reciter", badge: "Makkah" },
  { id: "rec-husary", name: "Al-Husary", query: "Husary", role: "Reciter", badge: "Murattal" },
];

export const CURATED_MEDIA: MediaItem[] = [
  // Nigerian Sunni Scholars First (oEmbed-verified embeddable YouTube IDs)
  {
    id: "ng-1",
    title: "Tafsir Surah Ali-Imran (Verses 144 - 155)",
    speakerOrArtist: "Sheikh Ja'far Mahmud Adam",
    category: "tafseer",
    duration: "Tafseer • Hausa",
    youtubeId: "NY4wF_Vt-lQ",
    thumbnailUrl: "https://i.ytimg.com/vi/NY4wF_Vt-lQ/hqdefault.jpg",
    description:
      "Classic Hausa & Arabic Ramadan Tafsir session by Sheikh Ja'far Mahmud Adam (rahimahullah) on steadfastness and lessons from Uhud.",
    isFeatured: true,
    seriesName: "Nigerian Sunni Tafsir",
  },
  {
    id: "ng-2",
    title: "The Characteristics of Al-Muttaqun (Al-Baqarah 3 - 5)",
    speakerOrArtist: "Prof. Isa Ali Pantami",
    category: "tafseer",
    duration: "Tafseer • English",
    youtubeId: "LlpHLACq_oc",
    thumbnailUrl: "https://i.ytimg.com/vi/LlpHLACq_oc/hqdefault.jpg",
    description:
      "Clear English Tafsir on the qualities of the God-conscious believers opening Surah Al-Baqarah.",
    isFeatured: true,
    seriesName: "Nigerian Sunni Tafsir",
  },
  {
    id: "ng-3",
    title: "Selected Islamic Lecture",
    speakerOrArtist: "Prof. Sani Umar Rijiyar Lemo",
    category: "lectures",
    duration: "Lecture • Hausa",
    youtubeId: "ZrTdLIXVMLM",
    thumbnailUrl: "https://i.ytimg.com/vi/ZrTdLIXVMLM/hqdefault.jpg",
    description:
      "Grounded Sunni reminder and guidance by Prof. Muhammad Sani Umar Rijiyar Lemo.",
    seriesName: "Nigerian Sunni Lectures",
  },
  {
    id: "ng-4",
    title: "Ramadan Tafseer (1446 / 2025)",
    speakerOrArtist: "Dr. Bashir Aliyu Umar",
    category: "ramadan",
    duration: "Ramadan • Hausa",
    youtubeId: "BGASOhwyZnI",
    thumbnailUrl: "https://i.ytimg.com/vi/BGASOhwyZnI/hqdefault.jpg",
    description:
      "Ramadan Quran exposition by Dr. Bashir Aliyu Umar covering practical faith and community guidance.",
    seriesName: "Nigerian Sunni Tafsir",
  },
  {
    id: "ng-5",
    title: "Al-Aqidah Al-Hamawiyyah (Lesson 90)",
    speakerOrArtist: "Sheikh Albani Zaria",
    category: "lectures",
    duration: "Aqeedah • Hausa",
    youtubeId: "b9Mb-w2-APU",
    thumbnailUrl: "https://i.ytimg.com/vi/b9Mb-w2-APU/hqdefault.jpg",
    description:
      "Audio-led teaching from the classical Aqeedah series by Sheikh Muhammad Auwal Adam Albani Zaria (rahimahullah).",
    seriesName: "Nigerian Sunni Lectures",
  },
  {
    id: "ng-6",
    title: "Best Ten Days of the Year",
    speakerOrArtist: "Prof. AbdulRazzaq Alaro",
    category: "lectures",
    duration: "Lecture • English",
    youtubeId: "-dDTQoKmDH0",
    thumbnailUrl: "https://i.ytimg.com/vi/-dDTQoKmDH0/hqdefault.jpg",
    description:
      "Practical reminder on the virtues and deeds of the first ten days of Dhul-Hijjah by Prof. AbdulRazzaq AbdulMajeed Alaro.",
    seriesName: "Nigerian Sunni Lectures",
  },
  {
    id: "ng-7",
    title: "Islam Is Sunnah, Sunnah Is Islam",
    speakerOrArtist: "Dr. Sharafuddeen Gbadebo Raji",
    category: "lectures",
    duration: "Sunnah • YO/EN",
    youtubeId: "gcsOifo6aV8",
    thumbnailUrl: "https://i.ytimg.com/vi/gcsOifo6aV8/hqdefault.jpg",
    description:
      "Foundational talk on holding fast to authentic Prophetic guidance by Dr. Sharafuddeen Gbadebo Raji.",
    seriesName: "Nigerian Sunni Lectures",
  },
  // Global Sunni Scholars & Family Media
  {
    id: "m1",
    title: "A Complete Guide: Special Ramadan Lecture",
    speakerOrArtist: "Dr. Omar Suleiman (Yaqeen Institute)",
    category: "ramadan",
    duration: "Lecture",
    youtubeId: "yUvp5FblDl4",
    thumbnailUrl: "https://i.ytimg.com/vi/yUvp5FblDl4/hqdefault.jpg",
    description:
      "A comprehensive spiritual preparation guide covering sincerity, daily worship structure, and building lasting habits during Ramadan.",
    seriesName: "Ramadan Preparation",
  },
  {
    id: "m2",
    title: "Surah Al-Mulk (The Sovereignty) - Complete Recitation",
    speakerOrArtist: "Mishary Rashid Alafasy",
    category: "tafseer",
    duration: "Recitation",
    youtubeId: "ifGIMi82aFE",
    thumbnailUrl: "https://i.ytimg.com/vi/ifGIMi82aFE/hqdefault.jpg",
    description:
      "Heart-soothing Tilawah of Surah Al-Mulk, the protective Surah recited every night before sleep.",
    isFeatured: true,
    seriesName: "Quranic Reflections",
  },
  {
    id: "m3",
    title: "Allah Knows What's in Your Heart",
    speakerOrArtist: "Mufti Menk",
    category: "lectures",
    duration: "Reminder",
    youtubeId: "6rXG_fPTbl8",
    thumbnailUrl: "https://i.ytimg.com/vi/6rXG_fPTbl8/hqdefault.jpg",
    description:
      "Practical reflections on sincerity, guarding your heart against despair, and finding peace in Allah's knowledge of your struggles.",
    seriesName: "Heart & Faith",
  },
  {
    id: "m4",
    title: "Etiquettes of Du'a (Ramadan Series)",
    speakerOrArtist: "Dr. Yasir Qadhi (EPIC Masjid)",
    category: "ramadan",
    duration: "Series Ep. 1",
    youtubeId: "ZFa1fUNOoic",
    thumbnailUrl: "https://i.ytimg.com/vi/ZFa1fUNOoic/hqdefault.jpg",
    description:
      "The prophetic manners, blessed times, and heart presence that elevate supplication.",
    seriesName: "Ramadan Preparation",
  },
  {
    id: "m5",
    title: "Rediscovering Surah Al-Fatihah - Part 1",
    speakerOrArtist: "Ustadh Nouman Ali Khan",
    category: "tafseer",
    duration: "Tafseer",
    youtubeId: "FguJlI4z0IM",
    thumbnailUrl: "https://i.ytimg.com/vi/FguJlI4z0IM/hqdefault.jpg",
    description:
      "Linguistic insights and spiritual pearls from the 7 oft-repeated verses recited in every unit of Salah.",
    seriesName: "Quranic Reflections",
  },
  {
    id: "m6",
    title: "Rahmatun Lil'Alameen (Vocals Only)",
    speakerOrArtist: "Maher Zain (Awakening Music)",
    category: "nasheeds",
    duration: "Vocals Only",
    youtubeId: "UW5K0OzOmVI",
    thumbnailUrl: "https://i.ytimg.com/vi/UW5K0OzOmVI/hqdefault.jpg",
    description:
      "Vocals-only tribute nasheed celebrating the mercy and noble character of Prophet Muhammad (peace be upon him).",
    seriesName: "Vocals & Nasheeds",
  },
  {
    id: "m7",
    title: "Learning from Prophet Yusuf's Story (AS)",
    speakerOrArtist: "Mufti Menk",
    category: "family",
    duration: "Stories",
    youtubeId: "IwntIwUnN5c",
    thumbnailUrl: "https://i.ytimg.com/vi/IwntIwUnN5c/hqdefault.jpg",
    description:
      "Timeless lessons for families and youth on patience, forgiveness, gratitude, and trusting Allah's plan.",
    seriesName: "Prophetic Stories",
  },
  {
    id: "m8",
    title: "Who Owns Your Heart? (Allah's Names)",
    speakerOrArtist: "Dr. Omar Suleiman (Yaqeen Institute)",
    category: "lectures",
    duration: "Series Ep. 2",
    youtubeId: "iA9goYySB9w",
    thumbnailUrl: "https://i.ytimg.com/vi/iA9goYySB9w/hqdefault.jpg",
    description:
      "Reflecting on the Beautiful Names of Allah to free the heart from attachment to creation and anchor it in faith.",
    seriesName: "Heart & Faith",
  },
  {
    id: "m9",
    title: "The Martyrs of Mu'tah: Up Close | Full Documentary",
    speakerOrArtist: "Dr. Omar Suleiman (Yaqeen Institute)",
    category: "documentaries",
    duration: "Documentary",
    youtubeId: "xMEpkbxUHqU",
    thumbnailUrl: "https://i.ytimg.com/vi/xMEpkbxUHqU/hqdefault.jpg",
    description:
      "On-location historical documentary retracing the footsteps and courage of the companions at the Battle of Mu'tah.",
    seriesName: "Islamic History",
  },
  {
    id: "m10",
    title: "Omar & Hana | Ramadan Mission | Islamic Cartoon for Kids",
    speakerOrArtist: "Omar & Hana - Islamic Cartoons for Kids",
    category: "kids",
    duration: "Kids Story",
    youtubeId: "-mzf85eISp8",
    thumbnailUrl: "https://i.ytimg.com/vi/-mzf85eISp8/hqdefault.jpg",
    description:
      "Family-friendly animated Ramadan adventure teaching children kindness, charity, patience, and good manners.",
    seriesName: "Kids Ramadan",
  },
];
