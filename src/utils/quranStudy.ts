import type {
  AyahItem,
  AutoScrollPace,
  QuranSearchHit,
  QuranVerseNote,
  QuranVerseWordsMap,
  QuranWordByWordItem,
} from "@/types";
import { SURAH_LIST } from "@/data/surahList";

export const DEFAULT_BOOKMARK_FOLDERS = ["Duas", "Memorizing", "Reflections"] as const;
export const NOTES_STORAGE_KEY = "noor_quran_notes_v1";
export const BOOKMARK_FOLDERS_KEY = "noor_quran_bookmark_folders_v1";
export const HIFZ_DELAY_STORAGE_KEY = "noor_hifz_delay_seconds";
export const AUTOSCROLL_PACE_KEY = "noor_quran_autoscroll_pace";
export const WBW_ENABLED_KEY = "noor_quran_wbw_enabled";

/** Canonical Madani 604-page Mushaf numbers for bundled offline Surahs */
export const OFFLINE_AYAH_PAGES: Record<number, number> = {
  1: 1,
  103: 601,
  108: 602,
  112: 604,
  113: 604,
  114: 604,
};

/**
 * Return the canonical Madani Mushaf page (1..604) for an ayah if available.
 */
export function getAyahMadaniPage(surahNumber: number, ayah: Pick<AyahItem, "page">): number | null {
  if (typeof ayah.page === "number" && ayah.page >= 1 && ayah.page <= 604) {
    return Math.round(ayah.page);
  }
  return OFFLINE_AYAH_PAGES[surahNumber] ?? null;
}

/**
 * Clamp Hifdh inter-repeat delay to a safe integer 0..10 seconds.
 */
export function clampHifzDelay(seconds: number): number {
  if (!Number.isFinite(seconds)) return 1;
  return Math.max(0, Math.min(10, Math.round(seconds)));
}

/**
 * Return vertical scroll speed (px/second) for hands-free silent reading.
 */
export function autoScrollPixelsPerSecond(pace: AutoScrollPace): number {
  switch (pace) {
    case "slow":
      return 18;
    case "medium":
      return 34;
    case "fast":
      return 58;
    default:
      return 0;
  }
}

/**
 * Parse exact verse references such as "2:255", "Surah 18:10", or "112 4".
 */
export function parseVerseReference(query: string): { surah: number; ayah: number } | null {
  const cleaned = query.trim().replace(/^surah\s+/i, "");
  const match = cleaned.match(/^(\d{1,3})\s*[:/.\s-]\s*(\d{1,3})$/);
  if (!match) return null;

  const surah = parseInt(match[1], 10);
  const ayah = parseInt(match[2], 10);
  const meta = SURAH_LIST.find((s) => s.number === surah);
  if (!meta) return null;
  if (ayah < 1 || ayah > meta.totalAyahs) return null;
  return { surah, ayah };
}

/**
 * Normalize Arabic text by stripping Tajweed tags, tashkeel, tatweel, and unifying letter variants
 * so diacritic-free user queries accurately match Uthmani verses.
 */
export function normalizeArabicForSearch(text: string): string {
  return text
    .replace(/\[[a-zA-Z](?::\d+)?\[|\]/g, "")
    .replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[\u0671\u0622\u0623\u0625]/g, "\u0627")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0649/g, "\u064A")
    .replace(/\s+/g, " ")
    .trim();
}

export function containsArabicScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

/**
 * Search locally available Surah verse collections (built-in offline Surahs + IndexedDB cached Surahs).
 */
export function searchOfflineAyahCollection(
  query: string,
  surahEntries: Array<{ surahNumber: number; ayahs: AyahItem[] }>,
  limit = 35
): QuranSearchHit[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const hits: QuranSearchHit[] = [];
  const seen = new Set<string>();

  // 1. Direct Surah:Ayah jump (always prioritized first)
  const ref = parseVerseReference(trimmed);
  if (ref) {
    const meta = SURAH_LIST.find((s) => s.number === ref.surah);
    if (meta) {
      const entry = surahEntries.find((e) => e.surahNumber === ref.surah);
      const matchedAyah = entry?.ayahs.find((a) => a.numberInSurah === ref.ayah);
      const key = `${ref.surah}:${ref.ayah}`;
      seen.add(key);
      hits.push({
        surahNumber: ref.surah,
        surahName: meta.transliteration,
        surahArabic: meta.name,
        ayahNumber: ref.ayah,
        textArabic: matchedAyah?.textArabic,
        textEnglish:
          matchedAyah?.textEnglish ||
          `Direct jump to Surah ${meta.transliteration} (${ref.surah}:${ref.ayah})`,
        source: "reference",
      });
    }
  }

  const isArabic = containsArabicScript(trimmed);
  const normArabicQuery = isArabic ? normalizeArabicForSearch(trimmed) : "";
  const lowerQuery = trimmed.toLowerCase();

  if (lowerQuery.length < 2 && normArabicQuery.length < 2) {
    return hits;
  }

  for (const entry of surahEntries) {
    if (hits.length >= limit) break;
    const meta = SURAH_LIST.find((s) => s.number === entry.surahNumber);
    if (!meta || !Array.isArray(entry.ayahs)) continue;

    for (const ayah of entry.ayahs) {
      if (hits.length >= limit) break;
      const key = `${entry.surahNumber}:${ayah.numberInSurah}`;
      if (seen.has(key)) continue;

      let matched = false;
      if (isArabic && normArabicQuery.length >= 2) {
        matched = normalizeArabicForSearch(ayah.textArabic).includes(normArabicQuery);
      } else {
        const eng = (ayah.textEnglish || "").toLowerCase();
        const translit = (ayah.textTransliteration || "").toLowerCase();
        matched = eng.includes(lowerQuery) || translit.includes(lowerQuery);
      }

      if (matched) {
        seen.add(key);
        hits.push({
          surahNumber: entry.surahNumber,
          surahName: meta.transliteration,
          surahArabic: meta.name,
          ayahNumber: ayah.numberInSurah,
          textArabic: ayah.textArabic,
          textEnglish: ayah.textEnglish,
          source: "offline",
        });
      }
    }
  }

  return hits;
}

export function getNoteKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

export function normalizeBookmarkFolder(folder?: string): string {
  const cleaned = (folder || "").trim();
  return cleaned.length > 0 ? cleaned.slice(0, 32) : "General";
}

export function upsertVerseNote(
  notesMap: Record<string, QuranVerseNote>,
  surahNumber: number,
  ayahNumber: number,
  text: string,
  surahName?: string,
  now = Date.now()
): Record<string, QuranVerseNote> {
  const key = getNoteKey(surahNumber, ayahNumber);
  const trimmed = text.trim();
  const next = { ...notesMap };
  if (!trimmed) {
    delete next[key];
    return next;
  }
  next[key] = {
    surahNumber,
    ayahNumber,
    surahName,
    text: trimmed.slice(0, 1200),
    updatedAt: now,
  };
  return next;
}

export function resolveQuranComAudioUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  return `https://audio.qurancdn.com/${trimmed.replace(/^\/+/, "")}`;
}

interface RawQuranComWord {
  position?: number;
  char_type_name?: string;
  text_uthmani?: string;
  text?: string;
  audio_url?: string | null;
  translation?: { text?: string } | null;
  transliteration?: { text?: string } | null;
}

interface RawQuranComVerse {
  verse_number?: number;
  verse_key?: string;
  words?: RawQuranComWord[];
}

interface RawQuranComPayload {
  verses?: RawQuranComVerse[];
}

/**
 * Parse a Quran.com v4 `/verses/by_chapter/{id}?words=true` JSON response into a verse-keyed word map.
 */
export function parseQuranComWordsResponse(payload: RawQuranComPayload): QuranVerseWordsMap {
  const map: QuranVerseWordsMap = {};
  if (!payload || !Array.isArray(payload.verses)) return map;

  for (const verse of payload.verses) {
    let ayahNum = typeof verse.verse_number === "number" ? verse.verse_number : 0;
    if (!ayahNum && typeof verse.verse_key === "string") {
      const parts = verse.verse_key.split(":");
      ayahNum = parseInt(parts[1] || "0", 10);
    }
    if (!ayahNum || !Array.isArray(verse.words)) continue;

    const words: QuranWordByWordItem[] = [];
    for (const w of verse.words) {
      if (w.char_type_name === "end") continue;
      const textUthmani = (w.text_uthmani || w.text || "").trim();
      if (!textUthmani) continue;
      words.push({
        position: typeof w.position === "number" ? w.position : words.length + 1,
        textUthmani,
        transliteration: (w.transliteration?.text || "").trim(),
        translation: (w.translation?.text || "").trim(),
        audioUrl: resolveQuranComAudioUrl(w.audio_url),
      });
    }
    if (words.length > 0) {
      map[ayahNum] = words;
    }
  }

  return map;
}
