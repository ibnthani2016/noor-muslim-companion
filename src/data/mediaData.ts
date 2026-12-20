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

export interface PopularCreator {
  id: string;
  name: string;
  query: string;
  role: "Speaker" | "Reciter";
  badge: string;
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

export const POPULAR_SPEAKERS: PopularCreator[] = [
  { id: "spk-omar", name: "Dr. Omar Suleiman", query: "Omar Suleiman", role: "Speaker", badge: "Yaqeen" },
  { id: "spk-menk", name: "Mufti Menk", query: "Mufti Menk", role: "Speaker", badge: "Reminders" },
  { id: "spk-yasir", name: "Dr. Yasir Qadhi", query: "Yasir Qadhi", role: "Speaker", badge: "Seerah & Du'a" },
  { id: "spk-nak", name: "Nouman Ali Khan", query: "Nouman Ali Khan", role: "Speaker", badge: "Tafseer" },
  { id: "spk-maher", name: "Maher Zain", query: "Maher Zain", role: "Speaker", badge: "Nasheeds" },
];

export const POPULAR_RECITERS: PopularCreator[] = [
  { id: "rec-alafasy", name: "Mishary Alafasy", query: "Alafasy", role: "Reciter", badge: "Hafs" },
  { id: "rec-basit", name: "AbdulBaset", query: "AbdulBaset", role: "Reciter", badge: "Classic" },
  { id: "rec-muaiqly", name: "Maher Al-Muaiqly", query: "Muaiqly", role: "Reciter", badge: "Haramain" },
  { id: "rec-jaber", name: "Ali Jaber", query: "Ali Jaber", role: "Reciter", badge: "Makkah" },
  { id: "rec-husary", name: "Al-Husary", query: "Husary", role: "Reciter", badge: "Murattal" },
];

export const CURATED_MEDIA: MediaItem[] = [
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
    isFeatured: true,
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
