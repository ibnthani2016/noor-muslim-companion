import type {
  SurahMeta,
  SurahDetail,
  AyahItem,
  ArabicFontOption,
  ArabicScriptType,
  EnglishTafsirEditionId,
  QuranSearchHit,
  QuranVerseWordsMap,
  TafsirEntryData,
} from "@/types";
import { idbGet, idbGetAllByPrefix, idbSet } from "@/utils/offlineDb";
import { SURAH_LIST, JUZ_DATA, isSurahInJuz } from "@/data/surahList";
import {
  containsArabicScript,
  OFFLINE_AYAH_PAGES,
  parseQuranComWordsResponse,
  parseVerseReference,
  searchOfflineAyahCollection,
} from "@/utils/quranStudy";

export { SURAH_LIST, JUZ_DATA, isSurahInJuz };
export type { SurahMeta };

// Offline bundled essential Surahs
export const OFFLINE_SURAHS: Record<number, AyahItem[]> = {
  1: [
    { number: 1, numberInSurah: 1, textArabic: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", textEnglish: "In the name of Allah, the Entirely Merciful, the Especially Merciful.", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001001.mp3" },
    { number: 2, numberInSurah: 2, textArabic: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", textEnglish: "[All] praise is [due] to Allah, Lord of the worlds -", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001002.mp3" },
    { number: 3, numberInSurah: 3, textArabic: "الرَّحْمَٰنِ الرَّحِيمِ", textEnglish: "The Entirely Merciful, the Especially Merciful,", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001003.mp3" },
    { number: 4, numberInSurah: 4, textArabic: "مَالِكِ يَوْمِ الدِّينِ", textEnglish: "Sovereign of the Day of Recompense.", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001004.mp3" },
    { number: 5, numberInSurah: 5, textArabic: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", textEnglish: "It is You we worship and You we ask for help.", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001005.mp3" },
    { number: 6, numberInSurah: 6, textArabic: "اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ", textEnglish: "Guide us to the straight path -", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001006.mp3" },
    { number: 7, numberInSurah: 7, textArabic: "صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ", textEnglish: "The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/001007.mp3" },
  ],
  103: [
    { number: 6177, numberInSurah: 1, textArabic: "وَالْعَصْرِ", textEnglish: "By time,", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/103001.mp3" },
    { number: 6178, numberInSurah: 2, textArabic: "إِنَّ الْإِنسَانَ لَفِي خُسْرٍ", textEnglish: "Indeed, mankind is in loss,", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/103002.mp3" },
    { number: 6179, numberInSurah: 3, textArabic: "إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ", textEnglish: "Except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience.", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/103003.mp3" },
  ],
  108: [
    { number: 6194, numberInSurah: 1, textArabic: "إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ", textEnglish: "Indeed, We have granted you, [O Muhammad], al-Kawthar.", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/108001.mp3" },
    { number: 6195, numberInSurah: 2, textArabic: "فَصَلِّ لِرَبِّكَ وَانْحَرْ", textEnglish: "So pray to your Lord and sacrifice [to Him alone].", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/108002.mp3" },
    { number: 6196, numberInSurah: 3, textArabic: "إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ", textEnglish: "Indeed, your enemy is the one cut off.", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/108003.mp3" },
  ],
  112: [
    { number: 6222, numberInSurah: 1, textArabic: "قُلْ هُوَ اللَّهُ أَحَدٌ", textEnglish: "Say, 'He is Allah, [who is] One,", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/112001.mp3" },
    { number: 6223, numberInSurah: 2, textArabic: "اللَّهُ الصَّمَدُ", textEnglish: "Allah, the Eternal Refuge.", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/112002.mp3" },
    { number: 6224, numberInSurah: 3, textArabic: "لَمْ يَلِدْ وَلَمْ يُولَدْ", textEnglish: "He neither begets nor is born,", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/112003.mp3" },
    { number: 6225, numberInSurah: 4, textArabic: "وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ", textEnglish: "Nor is there to Him any equivalent.'", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/112004.mp3" },
  ],
  113: [
    { number: 6226, numberInSurah: 1, textArabic: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ", textEnglish: "Say, 'I seek refuge in the Lord of daybreak", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/113001.mp3" },
    { number: 6227, numberInSurah: 2, textArabic: "مِن شَرِّ مَا خَلَقَ", textEnglish: "From the evil of that which He created", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/113002.mp3" },
    { number: 6228, numberInSurah: 3, textArabic: "وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ", textEnglish: "And from the evil of darkness when it settles", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/113003.mp3" },
    { number: 6229, numberInSurah: 4, textArabic: "وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ", textEnglish: "And from the evil of the blowers in knots", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/113004.mp3" },
    { number: 6230, numberInSurah: 5, textArabic: "وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ", textEnglish: "And from the evil of an envier when he envies.'", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/113005.mp3" },
  ],
  114: [
    { number: 6231, numberInSurah: 1, textArabic: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ", textEnglish: "Say, 'I seek refuge in the Lord of mankind,", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/114001.mp3" },
    { number: 6232, numberInSurah: 2, textArabic: "مَلِكِ النَّاسِ", textEnglish: "The Sovereign of mankind,", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/114002.mp3" },
    { number: 6233, numberInSurah: 3, textArabic: "إِلَٰهِ النَّاسِ", textEnglish: "The God of mankind,", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/114003.mp3" },
    { number: 6234, numberInSurah: 4, textArabic: "مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ", textEnglish: "From the evil of the retreating whisperer -", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/114004.mp3" },
    { number: 6235, numberInSurah: 5, textArabic: "الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ", textEnglish: "Who whispers [evil] into the breasts of mankind -", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/114005.mp3" },
    { number: 6236, numberInSurah: 6, textArabic: "مِنَ الْجِنَّةِ وَالنَّاسِ", textEnglish: "From among the jinn and mankind.'", audioUrl: "https://everyayah.com/data/Alafasy_128kbps/114006.mp3" },
  ],
};

export interface Reciter {
  id: string;
  name: string;
  arabicName: string;
  everyAyahFolder: string;
  playbackMode?: "ayah" | "full-surah";
  serverUrl: (surahNumber: number) => string;
}

export const RECITERS: Reciter[] = [
  {
    id: "alafasy",
    name: "Mishary Rashid Alafasy",
    arabicName: "مشاري راشد العفاسي",
    everyAyahFolder: "Alafasy_128kbps",
    serverUrl: (surahNumber) => `https://server8.mp3quran.net/afs/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "ali_jaber",
    name: "Ali Jaber (Studio)",
    arabicName: "علي جابر (استوديو)",
    everyAyahFolder: "Ali_Jaber_64kbps",
    playbackMode: "ayah",
    serverUrl: (surahNumber) => `https://server11.mp3quran.net/a_jbr/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "ali_jaber_haram",
    name: "Ali Jaber (Haram Taraweeh)",
    arabicName: "علي جابر (تراويح الحرم)",
    everyAyahFolder: "Ali_Jaber_64kbps",
    playbackMode: "full-surah",
    serverUrl: (surahNumber) => `https://archive.org/download/ali-jaber_202205/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "hudhaify",
    name: "Ali Abdur-Rahman Al-Hudhaify",
    arabicName: "علي عبد الرحمن الحذيفي",
    everyAyahFolder: "Hudhaify_128kbps",
    serverUrl: (surahNumber) => `https://server9.mp3quran.net/hthfi/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "abdulbasit",
    name: "AbdulBaset AbdulSamad",
    arabicName: "عبد الباسط عبد الصمد",
    everyAyahFolder: "Abdul_Basit_Murattal_192kbps",
    serverUrl: (surahNumber) => `https://server7.mp3quran.net/basit/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "maher",
    name: "Maher Al-Muaiqly",
    arabicName: "ماهر المعيقلي",
    everyAyahFolder: "Maher_AlMuaiqly_64kbps",
    serverUrl: (surahNumber) => `https://server12.mp3quran.net/maher/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "husary",
    name: "Mahmoud Khalil Al-Husary",
    arabicName: "محمود خليل الحصري",
    everyAyahFolder: "Husary_128kbps",
    serverUrl: (surahNumber) => `https://server13.mp3quran.net/husr/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "ghamdi",
    name: "Saad Al-Ghamdi",
    arabicName: "سعد الغامدي",
    everyAyahFolder: "Ghamadi_40kbps",
    serverUrl: (surahNumber) => `https://server7.mp3quran.net/s_gmd/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "shatri",
    name: "Abu Bakr Al-Shatri",
    arabicName: "أبو بكر الشاطري",
    everyAyahFolder: "Abu_Bakr_Ash-Shaatree_128kbps",
    serverUrl: (surahNumber) => `https://cdn.mp3quran.net/audio/abubakr-shatri/r1/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "sudais",
    name: "Abdur-Rahman Al-Sudais",
    arabicName: "عبد الرحمن السديس",
    everyAyahFolder: "Abdurrahmaan_As-Sudais_192kbps",
    serverUrl: (surahNumber) => `https://server11.mp3quran.net/sds/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "shuraim",
    name: "Saud Al-Shuraim",
    arabicName: "سعود الشريم",
    everyAyahFolder: "Saood_ash-Shuraym_128kbps",
    serverUrl: (surahNumber) => `https://server7.mp3quran.net/shur/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
];

export interface TranslationEdition {
  id: string;
  name: string;
  language: string;
  apiIdentifier: string;
}

export const TRANSLATION_EDITIONS: TranslationEdition[] = [
  { id: "en.sahih", name: "Saheeh International", language: "English", apiIdentifier: "en.sahih" },
  { id: "ur.jalandhry", name: "Fateh Muhammad Jalandhry", language: "Urdu (اردو)", apiIdentifier: "ur.jalandhry" },
  { id: "id.indonesian", name: "Bahasa Indonesia", language: "Indonesian", apiIdentifier: "id.indonesian" },
  { id: "fr.hamidullah", name: "Muhammad Hamidullah", language: "French (Français)", apiIdentifier: "fr.hamidullah" },
  { id: "tr.diyanet", name: "Diyanet İşleri", language: "Turkish (Türkçe)", apiIdentifier: "tr.diyanet" },
  { id: "es.bornez", name: "Raul Gonzalez Bornez", language: "Spanish (Español)", apiIdentifier: "es.bornez" },
];

// Full Surah Recitation Stream URL based on chosen reciter
export function getSurahAudioUrl(surahNumber: number, reciterId = "alafasy"): string {
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  return reciter.serverUrl(surahNumber);
}

// Single Ayah Recitation Audio URL based on chosen reciter (Ayah 0 = Opening Bismillah)
export function getAyahAudioUrl(surahNumber: number, ayahInSurah: number, reciterId = "alafasy"): string {
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  if (ayahInSurah === 0) {
    if (surahNumber === 9) return "";
    // If Husary, Ghamdi, or Surah 1, fallback to recorded Al-Fatihah Bismillah (001001.mp3)
    if (surahNumber === 1 || reciter.id === "husary" || reciter.id === "ghamdi") {
      return `https://everyayah.com/data/${reciter.everyAyahFolder}/001001.mp3`;
    }
    const sPadded = String(surahNumber).padStart(3, "0");
    return `https://everyayah.com/data/${reciter.everyAyahFolder}/${sPadded}000.mp3`;
  }
  const sPadded = String(surahNumber).padStart(3, "0");
  const aPadded = String(ayahInSurah).padStart(3, "0");
  return `https://everyayah.com/data/${reciter.everyAyahFolder}/${sPadded}${aPadded}.mp3`;
}

export const ARABIC_FONTS: ArabicFontOption[] = [
  {
    id: "uthmani",
    name: "Madani Mushaf",
    arabicName: "مصحف المدينة",
    fontFamilyClass: "font-uthmani",
    description: "King Fahd Complex Medina Mushaf typography with stacked diacritics",
  },
  {
    id: "amiri",
    name: "Classical Amiri",
    arabicName: "الخط الأميري",
    fontFamilyClass: "font-amiri",
    description: "Traditional Egyptian Bulaq Naskh classical book typeface",
  },
  {
    id: "naskh",
    name: "Modern Naskh",
    arabicName: "النسخ الحديث",
    fontFamilyClass: "font-noto-naskh",
    description: "Google Noto high-definition digital Naskh with crisp legibility",
  },
  {
    id: "nastaliq",
    name: "Indo-Pak Nastaliq",
    arabicName: "نستعليق باكستاني",
    fontFamilyClass: "font-nastaliq",
    description: "Graceful angled South Asian / Urdu style calligraphy",
  },
  {
    id: "cairo",
    name: "Contemporary Cairo",
    arabicName: "خط القاهرة المعاصر",
    fontFamilyClass: "font-cairo",
    description: "Modern geometric Arabic typeface with bold clean lines",
  },
];

export const ARABIC_SCRIPTS: { id: ArabicScriptType; name: string; arabicName: string; description: string }[] = [
  {
    id: "quran-uthmani",
    name: "Uthmani Script (Traditional)",
    arabicName: "الرسم العثماني",
    description: "Classical Quranic orthography with Tajweed diacritics & dagger alifs",
  },
  {
    id: "quran-tajweed",
    name: "Color-Coded Tajweed",
    arabicName: "التجويد الملون",
    description: "Interactive color-coded pronunciation rules (Qalqalah, Madd, Ghunnah, Ikhfa)",
  },
  {
    id: "quran-simple",
    name: "Simple Clean Script",
    arabicName: "الرسم الإملائي البسيط",
    description: "Modern standardized spelling with clean basic vowel marks",
  },
];

export function toArabicIndicDigits(num: number): string {
  const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  return String(num)
    .split("")
    .map((ch) => arabicDigits[parseInt(ch, 10)] ?? ch)
    .join("");
}

function normalizeArabicWordSkeleton(word: string): string {
  return word
    .replace(/\[[a-zA-Z](?::\d+)?\[|\]/g, "")
    .replace(/[\u0671\u0622\u0623\u0625]/g, "\u0627")
    .replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .trim();
}

/**
 * Strips the leading Bismillah from verse 1 for Surahs 2-114 (except Surah 1 Al-Fatihah and Surah 9 At-Tawbah)
 * so it is not duplicated below the dedicated Opening Bismillah card. Preserves Tajweed bracket tags on the verse text.
 */
export function stripLeadingBismillah(
  textArabic: string,
  surahNumber: number,
  ayahNumberInSurah: number
): string {
  if (!textArabic || surahNumber === 1 || surahNumber === 9 || ayahNumberInSurah !== 1) {
    return textArabic;
  }
  const trimmed = textArabic.trimStart();
  const wordMatches = Array.from(trimmed.matchAll(/\S+/g));
  if (wordMatches.length <= 4) {
    return textArabic;
  }

  const w0 = normalizeArabicWordSkeleton(wordMatches[0][0]);
  const w1 = normalizeArabicWordSkeleton(wordMatches[1][0]);
  const w2 = normalizeArabicWordSkeleton(wordMatches[2][0]);
  const w3 = normalizeArabicWordSkeleton(wordMatches[3][0]);

  const isBismillahPrefix =
    w0 === "بسم" &&
    w1 === "الله" &&
    (w2 === "الرحمن" || w2 === "الرحمان") &&
    w3 === "الرحيم";

  if (!isBismillahPrefix) {
    return textArabic;
  }

  let cutWordIdx = 4;
  while (
    cutWordIdx < wordMatches.length - 1 &&
    normalizeArabicWordSkeleton(wordMatches[cutWordIdx][0]) === ""
  ) {
    cutWordIdx++;
  }
  const nextWordIndex = wordMatches[cutWordIdx].index ?? 0;
  return trimmed.slice(nextWordIndex).trimStart();
}

function normalizeSurahAyahs(
  ayahs: AyahItem[],
  surahNumber: number,
  reciterId: string
): AyahItem[] {
  const fallbackPage = OFFLINE_AYAH_PAGES[surahNumber];
  return ayahs.map((a) => ({
    ...a,
    textArabic: stripLeadingBismillah(a.textArabic, surahNumber, a.numberInSurah),
    audioUrl: getAyahAudioUrl(surahNumber, a.numberInSurah, reciterId),
    page: typeof a.page === "number" ? a.page : fallbackPage,
  }));
}

function markSurahCachedIndex(key: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem("noor_cached_surahs_idx");
    const map: Record<string, boolean> = raw ? JSON.parse(raw) : {};
    map[key] = true;
    localStorage.setItem("noor_cached_surahs_idx", JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export type CompactQuranTuple = [string, string, number];
export type CompactQuranCorpus = Record<string, CompactQuranTuple[]>;

export const BUNDLED_QURAN_CORPUS_URL = "./data/quran-uthmani-sahih-v1.json";

let bundledCorpusMemoryCache: Record<number, AyahItem[]> | null = null;
let bundledCorpusLoadPromise: Promise<Record<number, AyahItem[]>> | null = null;

/**
 * Hydrates the compact [arabic, english, madaniPage] tuple map into full AyahItem arrays
 * across all 114 Surahs (6,236 verses).
 */
export function hydrateCompactQuranCorpus(
  raw: CompactQuranCorpus,
  reciterId = "alafasy"
): Record<number, AyahItem[]> {
  const hydrated: Record<number, AyahItem[]> = {};
  let globalAyahNumber = 0;

  for (let s = 1; s <= 114; s++) {
    const tuples = raw[String(s)];
    if (!Array.isArray(tuples)) continue;
    hydrated[s] = tuples.map((tuple, idx) => {
      globalAyahNumber += 1;
      const ayahInSurah = idx + 1;
      return {
        number: globalAyahNumber,
        numberInSurah: ayahInSurah,
        textArabic: tuple[0],
        textEnglish: tuple[1],
        page: tuple[2],
        audioUrl: getAyahAudioUrl(s, ayahInSurah, reciterId),
      };
    });
  }

  return hydrated;
}

/**
 * Loads and memoizes the built-in 114-Surah (6,236-verse) Arabic Uthmani + Saheeh International
 * offline bundle from ./data/quran-uthmani-sahih-v1.json (bundled inside Capacitor APK/IPA and PWA SW).
 */
export async function loadBundledQuranCorpus(): Promise<Record<number, AyahItem[]>> {
  if (bundledCorpusMemoryCache) return bundledCorpusMemoryCache;
  if (typeof window === "undefined" || typeof fetch !== "function") {
    return OFFLINE_SURAHS;
  }
  if (bundledCorpusLoadPromise) return bundledCorpusLoadPromise;

  bundledCorpusLoadPromise = (async () => {
    try {
      const res = await fetch(BUNDLED_QURAN_CORPUS_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as CompactQuranCorpus;
      const hydrated = hydrateCompactQuranCorpus(json);
      if (Object.keys(hydrated).length === 114) {
        bundledCorpusMemoryCache = hydrated;
        return hydrated;
      }
      return OFFLINE_SURAHS;
    } catch {
      return OFFLINE_SURAHS;
    } finally {
      bundledCorpusLoadPromise = null;
    }
  })();

  return bundledCorpusLoadPromise;
}

export function preloadBundledQuranCorpus(): void {
  if (typeof window !== "undefined" && !bundledCorpusMemoryCache) {
    void loadBundledQuranCorpus();
  }
}

export function isSurahBundledOffline(
  surahNumber: number,
  scriptType: ArabicScriptType = "quran-uthmani",
  translationId = "en.sahih"
): boolean {
  return (
    surahNumber >= 1 &&
    surahNumber <= 114 &&
    scriptType !== "quran-tajweed" &&
    translationId === "en.sahih"
  );
}

export function isSurahTextCached(
  surahNumber: number,
  scriptType: ArabicScriptType = "quran-uthmani",
  translationId = "en.sahih"
): boolean {
  if (isSurahBundledOffline(surahNumber, scriptType, translationId)) return true;
  if (OFFLINE_SURAHS[surahNumber] && scriptType !== "quran-tajweed") return true;
  if (typeof window === "undefined") return false;
  const v2Key = `noor_surah_text_v2_${surahNumber}_${scriptType}_${translationId}`;
  const v1Key = `noor_surah_text_v1_${surahNumber}_${scriptType}_${translationId}`;
  try {
    const idxRaw = localStorage.getItem("noor_cached_surahs_idx");
    if (idxRaw) {
      const map = JSON.parse(idxRaw);
      if (map[v2Key] || map[v1Key]) return true;
    }
  } catch {
    // Ignore
  }
  return Boolean(localStorage.getItem(v1Key));
}

// Fetch or fallback surah details with selected translation, reciter, transliteration, and script type (persists in IndexedDB for 100% offline reading)
export async function fetchSurahDetail(
  surahNumber: number,
  translationId = "en.sahih",
  reciterId = "alafasy",
  scriptType: ArabicScriptType = "quran-uthmani"
): Promise<SurahDetail> {
  const meta = SURAH_LIST.find((s) => s.number === surahNumber) || SURAH_LIST[0];
  const v2CacheKey = `noor_surah_text_v2_${surahNumber}_${scriptType}_${translationId}`;
  const v1CacheKey = `noor_surah_text_v1_${surahNumber}_${scriptType}_${translationId}`;

  // 1. Check IndexedDB v2 cache first (unlimited capacity, includes transliteration & tajweed)
  const idbAyahs = await idbGet<AyahItem[]>(v2CacheKey);
  if (Array.isArray(idbAyahs) && idbAyahs.length === meta.totalAyahs) {
    return {
      ...meta,
      ayahs: normalizeSurahAyahs(idbAyahs, surahNumber, reciterId),
    };
  }

  // 2. Check legacy localStorage v1 cache
  if (typeof window !== "undefined") {
    try {
      const cachedRaw = localStorage.getItem(v1CacheKey);
      if (cachedRaw) {
        const parsedAyahs: AyahItem[] = JSON.parse(cachedRaw);
        if (Array.isArray(parsedAyahs) && parsedAyahs.length === meta.totalAyahs) {
          return {
            ...meta,
            ayahs: normalizeSurahAyahs(parsedAyahs, surahNumber, reciterId),
          };
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  // 3. Built-in 114-Surah offline corpus: serve instantaneously when offline OR when reading
  //    default Uthmani + Saheeh International without active transliteration requirement.
  const wantsTransliteration =
    typeof window !== "undefined" &&
    localStorage.getItem("noor_show_translit") === "true";
  const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

  if (
    isOffline ||
    (scriptType === "quran-uthmani" &&
      translationId === "en.sahih" &&
      !wantsTransliteration)
  ) {
    const bundledCorpus = await loadBundledQuranCorpus();
    const bundledAyahs = bundledCorpus[surahNumber] || OFFLINE_SURAHS[surahNumber];
    if (Array.isArray(bundledAyahs) && bundledAyahs.length === meta.totalAyahs) {
      return {
        ...meta,
        ayahs: normalizeSurahAyahs(bundledAyahs, surahNumber, reciterId),
      };
    }
  }

  try {
    // 4. Dynamic fetch from open Quran API with 8s timeout so flaky mobile networks never stall
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    let res: Response;
    try {
      res = await fetch(
        `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/${scriptType},${translationId},en.transliteration`,
        { signal: controller.signal }
      );
    } finally {
      clearTimeout(timeoutId);
    }
    if (!res.ok) throw new Error("Network response was not ok");
    const json = await res.json();
    const arabicVerses = json.data[0].ayahs;
    const translatedVerses = json.data[1]?.ayahs || [];
    const translitVerses = json.data[2]?.ayahs || [];

    const ayahs: AyahItem[] = arabicVerses.map(
      (v: { number: number; numberInSurah: number; text: string; page?: number }, index: number) => ({
        number: v.number,
        numberInSurah: v.numberInSurah,
        textArabic: stripLeadingBismillah(v.text, surahNumber, v.numberInSurah),
        textEnglish: translatedVerses[index]?.text || "",
        textTransliteration: translitVerses[index]?.text || "",
        audioUrl: getAyahAudioUrl(surahNumber, v.numberInSurah, reciterId),
        page: typeof v.page === "number" ? v.page : OFFLINE_AYAH_PAGES[surahNumber],
      })
    );

    // Save to IndexedDB (and lightweight index marker) for permanent offline reading
    await idbSet(v2CacheKey, ayahs);
    markSurahCachedIndex(v2CacheKey);

    return {
      ...meta,
      ayahs,
    };
  } catch (error) {
    console.warn(`Failed to fetch online surah ${surahNumber}, falling back to 114-Surah offline bundle`, error);
    const bundledCorpus = await loadBundledQuranCorpus();
    const fallbackAyahs = bundledCorpus[surahNumber] || OFFLINE_SURAHS[surahNumber];
    if (fallbackAyahs) {
      return {
        ...meta,
        ayahs: normalizeSurahAyahs(fallbackAyahs, surahNumber, reciterId),
      };
    }
    return {
      ...meta,
      ayahs: [
        {
          number: 1,
          numberInSurah: 1,
          textArabic: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
          textEnglish: "In the name of Allah, the Entirely Merciful, the Especially Merciful.",
          audioUrl: getSurahAudioUrl(surahNumber),
        },
        {
          number: 2,
          numberInSurah: 2,
          textArabic: `سورة ${meta.name} (${meta.transliteration})`,
          textEnglish: `Connect to the internet once to cache all ${meta.totalAyahs} verses of ${meta.transliteration} for permanent offline reading.`,
          audioUrl: getSurahAudioUrl(surahNumber),
        },
      ],
    };
  }
}

export interface EnglishTafsirEditionMeta {
  id: EnglishTafsirEditionId;
  name: string;
  shortName: string;
  author: string;
  description: string;
}

export const TAFSIR_EDITION_STORAGE_KEY = "noor_preferred_tafsir_edition";

export const ENGLISH_TAFSIR_EDITIONS: EnglishTafsirEditionMeta[] = [
  {
    id: "en-tafsir-al-mukhtasar",
    name: "Al-Mukhtasar (Concise English)",
    shortName: "Al-Mukhtasar",
    author: "Tafsir Center for Quranic Studies",
    description: "Clear, scholar-reviewed concise commentary paralleling Arabic Al-Muyassar",
  },
  {
    id: "en-tafisr-ibn-kathir",
    name: "Tafsir Ibn Kathir (Full English)",
    shortName: "Ibn Kathir",
    author: "Hafiz Ibn Kathir",
    description: "Complete classical exegesis with authentic Hadith and reasons for revelation",
  },
  {
    id: "en-tafsir-maarif-ul-quran",
    name: "Ma'arif al-Qur'an",
    shortName: "Ma'arif",
    author: "Mufti Muhammad Shafi",
    description: "Detailed practical, spiritual, and fiqh commentary across every passage",
  },
  {
    id: "en-al-jalalayn",
    name: "Tafsir al-Jalalayn",
    shortName: "Al-Jalalayn",
    author: "Imams Al-Mahalli & Al-Suyuti",
    description: "Concise classical phrase-by-phrase exegesis",
  },
];

export function isEnglishTafsirEditionId(
  value: string | null | undefined
): value is EnglishTafsirEditionId {
  return ENGLISH_TAFSIR_EDITIONS.some((e) => e.id === value);
}

/**
 * Clean HTML tags or raw formatting from Tafsir API payloads into readable multi-paragraph plain text.
 */
export function cleanTafsirText(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|h[1-6]|li)\s*>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 7000): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

// Fetch full scholarly English Tafsir (Al-Mukhtasar, Ibn Kathir, Ma'arif al-Qur'an, Al-Jalalayn)
// alongside Arabic Tafsir Al-Muyassar with permanent IndexedDB offline caching.
export async function fetchAyahTafsir(
  surahNumber: number,
  ayahInSurah: number,
  editionId: EnglishTafsirEditionId = "en-tafsir-al-mukhtasar"
): Promise<TafsirEntryData> {
  const editionMeta =
    ENGLISH_TAFSIR_EDITIONS.find((e) => e.id === editionId) || ENGLISH_TAFSIR_EDITIONS[0];
  const fullCacheKey = `noor_tafsir_v2_${editionMeta.id}_${surahNumber}_${ayahInSurah}`;
  const arabicCacheKey = `noor_tafsir_ar_v2_${surahNumber}_${ayahInSurah}`;

  const idbSaved = await idbGet<TafsirEntryData>(fullCacheKey);
  if (idbSaved && idbSaved.englishTafsir && idbSaved.arabicTafsir) {
    return idbSaved;
  }

  // Load Arabic Al-Muyassar from cache if already saved for another English edition
  let arabicTafsir = (await idbGet<string>(arabicCacheKey)) || "";
  let englishTafsir = "";

  const fetchArabic = async () => {
    if (arabicTafsir) return;
    try {
      const jsd = (await fetchJsonWithTimeout(
        `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafsir-muyassar/${surahNumber}/${ayahInSurah}.json`
      )) as { text?: string };
      if (jsd?.text) {
        arabicTafsir = cleanTafsirText(jsd.text);
        await idbSet(arabicCacheKey, arabicTafsir);
        return;
      }
    } catch {
      // Fall back to AlQuran.cloud
    }
    try {
      const cloud = (await fetchJsonWithTimeout(
        `https://api.alquran.cloud/v1/ayah/${surahNumber}:${ayahInSurah}/editions/ar.muyassar`
      )) as { data?: Array<{ text?: string }> };
      const txt = cloud?.data?.[0]?.text;
      if (txt) {
        arabicTafsir = cleanTafsirText(txt);
        await idbSet(arabicCacheKey, arabicTafsir);
      }
    } catch {
      // Offline fallback handled below
    }
  };

  const fetchEnglish = async () => {
    try {
      const jsd = (await fetchJsonWithTimeout(
        `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${editionMeta.id}/${surahNumber}/${ayahInSurah}.json`
      )) as { text?: string };
      if (jsd?.text) {
        englishTafsir = cleanTafsirText(jsd.text);
        return;
      }
    } catch {
      // Fallback mirror for Ibn Kathir via Quran.com v4
    }
    if (editionMeta.id === "en-tafisr-ibn-kathir") {
      try {
        const qcom = (await fetchJsonWithTimeout(
          `https://api.quran.com/api/v4/tafsirs/169/by_ayah/${surahNumber}:${ayahInSurah}`
        )) as { tafsir?: { text?: string } };
        if (qcom?.tafsir?.text) {
          englishTafsir = cleanTafsirText(qcom.tafsir.text);
        }
      } catch {
        // Offline fallback handled below
      }
    }
  };

  await Promise.all([fetchArabic(), fetchEnglish()]);

  const succeeded = Boolean(englishTafsir || arabicTafsir);
  const payload: TafsirEntryData = {
    arabicTafsir:
      arabicTafsir ||
      "يرجى الاتصال بالإنترنت مرة واحدة لتحميل التفسير الميسر لهذه الآية وحفظه تلقائياً.",
    englishTafsir:
      englishTafsir ||
      `Connect to the internet once to load and cache ${editionMeta.name} for Surah ${surahNumber}:${ayahInSurah}.`,
    editionId: editionMeta.id,
    editionName: editionMeta.name,
    author: editionMeta.author,
  };

  if (succeeded && englishTafsir && arabicTafsir) {
    await idbSet(fullCacheKey, payload);
  }
  return payload;
}

export function isFullSurahReciter(reciterId: string): boolean {
  const reciter = RECITERS.find((r) => r.id === reciterId);
  return reciter?.playbackMode === "full-surah";
}

export function isSurahIndexedDbCached(
  surahNumber: number,
  scriptType: ArabicScriptType = "quran-uthmani",
  translationId = "en.sahih"
): boolean {
  if (typeof window === "undefined") return false;
  const v2Key = `noor_surah_text_v2_${surahNumber}_${scriptType}_${translationId}`;
  const v1Key = `noor_surah_text_v1_${surahNumber}_${scriptType}_${translationId}`;
  try {
    const idxRaw = localStorage.getItem("noor_cached_surahs_idx");
    if (idxRaw) {
      const map = JSON.parse(idxRaw);
      if (map[v2Key] || map[v1Key]) return true;
    }
  } catch {
    // Ignore
  }
  return Boolean(localStorage.getItem(v1Key));
}

/**
 * Count how many of the 114 Surahs are saved as enriched packs (with transliteration / Tajweed / extra translations) in IndexedDB.
 */
export function getEnrichedCachedTextSurahCount(
  scriptType: ArabicScriptType = "quran-uthmani",
  translationId = "en.sahih"
): number {
  let count = 0;
  for (let s = 1; s <= 114; s++) {
    if (isSurahIndexedDbCached(s, scriptType, translationId)) {
      count++;
    }
  }
  return count;
}

/**
 * Count how many of the 114 Surahs are available offline (built-in bundle + IndexedDB) for the active script & translation.
 */
export function getCachedTextSurahCount(
  scriptType: ArabicScriptType = "quran-uthmani",
  translationId = "en.sahih"
): number {
  let count = 0;
  for (let s = 1; s <= 114; s++) {
    if (isSurahTextCached(s, scriptType, translationId)) {
      count++;
    }
  }
  return count;
}

/**
 * Download all 114 Surahs (Arabic + Translation + Transliteration + Madani page markers) into IndexedDB (~6 MB).
 */
export async function downloadAllSurahsTextOffline(
  scriptType: ArabicScriptType = "quran-uthmani",
  translationId = "en.sahih",
  onProgress?: (completed: number, total: number, currentSurahName: string) => void,
  signal?: AbortSignal
): Promise<{ downloaded: number; skipped: number; failed: number; aborted: boolean }> {
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;
  let processed = 0;
  const total = 114;
  const concurrency = 3;

  for (let start = 1; start <= total; start += concurrency) {
    if (signal?.aborted) {
      return { downloaded, skipped, failed, aborted: true };
    }
    const batch: number[] = [];
    for (let s = start; s < start + concurrency && s <= total; s++) {
      batch.push(s);
    }

    await Promise.all(
      batch.map(async (surahNum) => {
        if (signal?.aborted) return;
        const meta = SURAH_LIST[surahNum - 1];
        const v2CacheKey = `noor_surah_text_v2_${surahNum}_${scriptType}_${translationId}`;
        try {
          const existing = await idbGet<AyahItem[]>(v2CacheKey);
          if (
            Array.isArray(existing) &&
            existing.length === meta.totalAyahs &&
            typeof existing[0]?.page === "number"
          ) {
            markSurahCachedIndex(v2CacheKey);
            skipped++;
            return;
          }

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 9000);
          const onParentAbort = () => controller.abort();
          signal?.addEventListener("abort", onParentAbort, { once: true });

          try {
            const res = await fetch(
              `https://api.alquran.cloud/v1/surah/${surahNum}/editions/${scriptType},${translationId},en.transliteration`,
              { signal: controller.signal }
            );
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            const arabicVerses = json.data?.[0]?.ayahs;
            const translatedVerses = json.data?.[1]?.ayahs || [];
            const translitVerses = json.data?.[2]?.ayahs || [];
            if (!Array.isArray(arabicVerses) || arabicVerses.length === 0) {
              throw new Error("Empty surah response");
            }
            const ayahs: AyahItem[] = arabicVerses.map(
              (v: { number: number; numberInSurah: number; text: string; page?: number }, idx: number) => ({
                number: v.number,
                numberInSurah: v.numberInSurah,
                textArabic: stripLeadingBismillah(v.text, surahNum, v.numberInSurah),
                textEnglish: translatedVerses[idx]?.text || "",
                textTransliteration: translitVerses[idx]?.text || "",
                audioUrl: getAyahAudioUrl(surahNum, v.numberInSurah, "alafasy"),
                page: typeof v.page === "number" ? v.page : OFFLINE_AYAH_PAGES[surahNum],
              })
            );
            await idbSet(v2CacheKey, ayahs);
            markSurahCachedIndex(v2CacheKey);
            downloaded++;
          } finally {
            clearTimeout(timeoutId);
            signal?.removeEventListener("abort", onParentAbort);
          }
        } catch {
          if (!signal?.aborted) {
            failed++;
          }
        } finally {
          processed++;
          onProgress?.(processed, total, meta?.transliteration || `Surah ${surahNum}`);
        }
      })
    );
  }

  return { downloaded, skipped, failed, aborted: Boolean(signal?.aborted) };
}

/**
 * Full-Text Verse Search:
 * - Always supports instant exact Surah:Ayah jumps (e.g. "2:255")
 * - Scans all locally cached IndexedDB Surahs + bundled OFFLINE_SURAHS immediately via onLocalResults
 * - Augments with AlQuran.cloud full-Quran search when online
 */
export async function searchQuranVerses(
  query: string,
  translationId = "en.sahih",
  onLocalResults?: (local: {
    results: QuranSearchHit[];
    mode: "reference" | "offline";
    localSurahCount: number;
  }) => void
): Promise<{
  results: QuranSearchHit[];
  mode: "reference" | "offline" | "hybrid";
  localSurahCount: number;
}> {
  const trimmed = query.trim();
  if (!trimmed) {
    const count = bundledCorpusMemoryCache ? 114 : Object.keys(OFFLINE_SURAHS).length;
    return { results: [], mode: "offline", localSurahCount: count };
  }

  // 1. Emit already-loaded 114-Surah corpus (or bundled essential OFFLINE_SURAHS) synchronously on tick 0
  const initialSource = bundledCorpusMemoryCache || OFFLINE_SURAHS;
  const surahMap = new Map<number, AyahItem[]>();
  for (const [surahNumStr, ayahs] of Object.entries(initialSource)) {
    surahMap.set(parseInt(surahNumStr, 10), ayahs);
  }

  let localEntries = Array.from(surahMap.entries()).map(([surahNumber, ayahs]) => ({
    surahNumber,
    ayahs,
  }));
  let localHits = searchOfflineAyahCollection(trimmed, localEntries, 30);

  const exactRef = parseVerseReference(trimmed);
  if (exactRef && localHits.length > 0 && surahMap.has(exactRef.surah)) {
    const refPayload = {
      results: localHits,
      mode: "reference" as const,
      localSurahCount: localEntries.length,
    };
    onLocalResults?.(refPayload);
    return refPayload;
  }

  onLocalResults?.({
    results: localHits,
    mode: exactRef && localHits.length > 0 ? "reference" : "offline",
    localSurahCount: localEntries.length,
  });

  // 1b. Load full 114-Surah built-in bundle locally if not yet warm in RAM
  if (!bundledCorpusMemoryCache && typeof window !== "undefined") {
    const fullBundled = await loadBundledQuranCorpus();
    let addedFromBundle = false;
    for (const [sNumStr, ayahs] of Object.entries(fullBundled)) {
      const sNum = parseInt(sNumStr, 10);
      if (!surahMap.has(sNum)) {
        surahMap.set(sNum, ayahs);
        addedFromBundle = true;
      }
    }
    if (addedFromBundle) {
      localEntries = Array.from(surahMap.entries()).map(([surahNumber, ayahs]) => ({
        surahNumber,
        ayahs,
      }));
      localHits = searchOfflineAyahCollection(trimmed, localEntries, 30);
      onLocalResults?.({
        results: localHits,
        mode: exactRef && localHits.length > 0 ? "reference" : "offline",
        localSurahCount: localEntries.length,
      });
    }
  }

  // 2. Merge any user-downloaded IndexedDB Surahs (e.g. non-English translations) with bounded prefix scan
  let idbUpdated = false;
  try {
    const cachedEntries = await idbGetAllByPrefix<AyahItem[]>("noor_surah_text_v2_");
    for (const entry of cachedEntries) {
      const m = entry.key.match(/^noor_surah_text_v2_(\d+)_/);
      if (!m || !Array.isArray(entry.value)) continue;
      const surahNum = parseInt(m[1], 10);
      // Prefer the active translation edition if multiple variants exist in IndexedDB
      if (!surahMap.has(surahNum) || entry.key.endsWith(`_${translationId}`)) {
        surahMap.set(surahNum, entry.value);
        idbUpdated = true;
      }
    }
  } catch {
    // Fallback gracefully to bundled offline surahs
  }

  if (idbUpdated) {
    localEntries = Array.from(surahMap.entries()).map(([surahNumber, ayahs]) => ({
      surahNumber,
      ayahs,
    }));
    localHits = searchOfflineAyahCollection(trimmed, localEntries, 30);
    onLocalResults?.({
      results: localHits,
      mode: exactRef && localHits.length > 0 ? "reference" : "offline",
      localSurahCount: localEntries.length,
    });
  }

  if (exactRef && localHits.length > 0) {
    const refPayload = {
      results: localHits,
      mode: "reference" as const,
      localSurahCount: localEntries.length,
    };
    return refPayload;
  }

  // When all 114 Surahs are already searched locally for Arabic or Saheeh International English,
  // return immediately with 100% full-Quran coverage without waiting on external network calls.
  if (
    localEntries.length >= 114 &&
    (translationId === "en.sahih" || containsArabicScript(trimmed))
  ) {
    return {
      results: localHits,
      mode: "offline",
      localSurahCount: localEntries.length,
    };
  }

  const isOnline = typeof navigator === "undefined" ? false : navigator.onLine;
  if (!isOnline || trimmed.length < 2) {
    return {
      results: localHits,
      mode: "offline",
      localSurahCount: localEntries.length,
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const edition = containsArabicScript(trimmed) ? "quran-simple-clean" : translationId;
    let res: Response;
    try {
      res = await fetch(
        `https://api.alquran.cloud/v1/search/${encodeURIComponent(trimmed)}/all/${edition}`,
        { signal: controller.signal }
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (!res.ok) {
      return { results: localHits, mode: "offline", localSurahCount: localEntries.length };
    }
    const json = await res.json();
    const matches: Array<{
      surah?: { number?: number; englishName?: string; name?: string };
      numberInSurah?: number;
      text?: string;
    }> = json?.data?.matches || [];

    const seen = new Set(localHits.map((h) => `${h.surahNumber}:${h.ayahNumber}`));
    const merged: QuranSearchHit[] = [...localHits];

    for (const m of matches) {
      if (merged.length >= 40) break;
      const sNum = m.surah?.number;
      const aNum = m.numberInSurah;
      if (!sNum || !aNum) continue;
      const key = `${sNum}:${aNum}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const meta = SURAH_LIST.find((s) => s.number === sNum);
      merged.push({
        surahNumber: sNum,
        surahName: meta?.transliteration || m.surah?.englishName || `Surah ${sNum}`,
        surahArabic: meta?.name || m.surah?.name || "",
        ayahNumber: aNum,
        textArabic: containsArabicScript(trimmed) ? m.text : undefined,
        textEnglish: containsArabicScript(trimmed)
          ? `Surah ${meta?.transliteration || sNum} (${sNum}:${aNum})`
          : m.text || "",
        source: "online",
      });
    }

    return {
      results: merged,
      mode: "hybrid",
      localSurahCount: localEntries.length,
    };
  } catch {
    return {
      results: localHits,
      mode: "offline",
      localSurahCount: localEntries.length,
    };
  }
}

/**
 * Fetch and permanently cache Quran.com v4 Word-by-Word data for a Surah in IndexedDB.
 */
export async function fetchSurahWordByWord(surahNumber: number): Promise<QuranVerseWordsMap> {
  const cacheKey = `noor_wbw_v1_${surahNumber}`;
  const cached = await idbGet<QuranVerseWordsMap>(cacheKey);
  if (cached && Object.keys(cached).length > 0) {
    return cached;
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {};
  }

  try {
    const merged: QuranVerseWordsMap = {};
    let page = 1;
    let hasMore = true;

    while (hasMore && page <= 3) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      let res: Response;
      try {
        res = await fetch(
          `https://api.quran.com/api/v4/verses/by_chapter/${surahNumber}?language=en&words=true&word_fields=text_uthmani,audio_url&per_page=300&page=${page}`,
          { signal: controller.signal }
        );
      } finally {
        clearTimeout(timeoutId);
      }
      if (!res.ok) throw new Error(`WBW HTTP ${res.status}`);
      const json = await res.json();
      Object.assign(merged, parseQuranComWordsResponse(json));
      const nextPage = json?.pagination?.next_page;
      if (typeof nextPage === "number" && nextPage > page) {
        page = nextPage;
      } else {
        hasMore = false;
      }
    }

    if (Object.keys(merged).length > 0) {
      await idbSet(cacheKey, merged);
    }
    return merged;
  } catch (err) {
    console.warn(`[QuranWBW] Unable to fetch word-by-word for Surah ${surahNumber}:`, err);
    return {};
  }
}
