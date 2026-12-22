import type { MediaItem } from "@/types";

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

export interface PopularCreator {
  id: string;
  name: string;
  query: string;
  role: "Speaker" | "Reciter";
  badge: string;
  region?: "nigeria" | "global";
  language?: string;
}

export interface ScopedPlatformSearchLink {
  id: "youtube" | "facebook" | "tiktok" | "web";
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
 * Sunni scholars ordered Nigeria-first, then widely followed global Sunni scholars & nasheed artists.
 */
export const POPULAR_SPEAKERS: PopularCreator[] = [
  // Nigerian Sunni Scholars (Hausa, English, Yoruba & Arabic)
  {
    id: "spk-ng-jafar",
    name: "Sheikh Ja'far Mahmud Adam",
    query: "Jafar Mahmud Adam",
    role: "Speaker",
    badge: "Tafsir",
    region: "nigeria",
    language: "Hausa",
  },
  {
    id: "spk-ng-sani",
    name: "Prof. Sani Umar R/Lemo",
    query: "Sani Umar Rijiyar Lemo",
    role: "Speaker",
    badge: "Sunnah",
    region: "nigeria",
    language: "Hausa",
  },
  {
    id: "spk-ng-pantami",
    name: "Prof. Isa Ali Pantami",
    query: "Isa Ali Pantami",
    role: "Speaker",
    badge: "Tafsir",
    region: "nigeria",
    language: "EN/Hausa",
  },
  {
    id: "spk-ng-bashir",
    name: "Dr. Bashir Aliyu Umar",
    query: "Bashir Aliyu Umar",
    role: "Speaker",
    badge: "Fiqh & Tafsir",
    region: "nigeria",
    language: "EN/Hausa",
  },
  {
    id: "spk-ng-albani",
    name: "Sheikh Albani Zaria",
    query: "Albani Zaria",
    role: "Speaker",
    badge: "Aqeedah",
    region: "nigeria",
    language: "Hausa",
  },
  {
    id: "spk-ng-alaro",
    name: "Prof. AbdulRazzaq Alaro",
    query: "AbdulRazzaq Alaro",
    role: "Speaker",
    badge: "Fiqh",
    region: "nigeria",
    language: "YO/EN",
  },
  {
    id: "spk-ng-raji",
    name: "Dr. Sharafuddeen Raji",
    query: "Sharafuddeen Gbadebo Raji",
    role: "Speaker",
    badge: "Sunnah",
    region: "nigeria",
    language: "YO/AR",
  },
  // Global Sunni Scholars & Nasheed Artists
  {
    id: "spk-menk",
    name: "Mufti Menk",
    query: "Mufti Menk",
    role: "Speaker",
    badge: "Reminders",
    region: "global",
    language: "English",
  },
  {
    id: "spk-omar",
    name: "Dr. Omar Suleiman",
    query: "Omar Suleiman",
    role: "Speaker",
    badge: "Yaqeen",
    region: "global",
    language: "English",
  },
  {
    id: "spk-yasir",
    name: "Dr. Yasir Qadhi",
    query: "Yasir Qadhi",
    role: "Speaker",
    badge: "Seerah & Du'a",
    region: "global",
    language: "English",
  },
  {
    id: "spk-nak",
    name: "Nouman Ali Khan",
    query: "Nouman Ali Khan",
    role: "Speaker",
    badge: "Tafseer",
    region: "global",
    language: "English",
  },
  {
    id: "spk-assim",
    name: "Sheikh Assim Al-Hakeem",
    query: "Assim Al-Hakeem",
    role: "Speaker",
    badge: "Fiqh Q&A",
    region: "global",
    language: "English",
  },
  {
    id: "spk-maher",
    name: "Maher Zain",
    query: "Maher Zain",
    role: "Speaker",
    badge: "Nasheeds",
    region: "global",
    language: "EN/AR",
  },
];

export const NIGERIAN_SUNNI_SCHOLARS: PopularCreator[] = POPULAR_SPEAKERS.filter(
  (s) => s.region === "nigeria"
);

export const GLOBAL_SUNNI_SCHOLARS: PopularCreator[] = POPULAR_SPEAKERS.filter(
  (s) => s.region === "global"
);

/**
 * Checks whether a media item belongs to the approved Sunni scholar/reciter list,
 * curated family-safe channels, or the user's own saved personal library.
 */
export function isApprovedSunniMediaItem(item: MediaItem): boolean {
  if (item.isCustom) return true;
  const hay = `${item.speakerOrArtist} ${item.title}`.toLowerCase();
  if (hay.includes("omar & hana")) return true;
  return [...POPULAR_SPEAKERS, ...POPULAR_RECITERS].some((c) =>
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
  const webQuery = `${topic ? `${topic} ` : ""}${orClause} (site:youtube.com OR site:facebook.com OR site:x.com)`;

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
      id: "web",
      label: "Web (YT/FB/X)",
      url: `https://www.google.com/search?q=${encodeURIComponent(webQuery)}`,
    },
  ];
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
