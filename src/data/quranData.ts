import type { SurahMeta, SurahDetail, AyahItem, ArabicFontOption, ArabicScriptType } from "@/types";
import { idbGet, idbSet } from "@/utils/offlineDb";
import { SURAH_LIST, JUZ_DATA, isSurahInJuz } from "@/data/surahList";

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
    serverUrl: (surahNumber) => `https://server11.mp3quran.net/a_jbr/${String(surahNumber).padStart(3, "0")}.mp3`,
  },
  {
    id: "ali_jaber_haram",
    name: "Ali Jaber (Haram Taraweeh)",
    arabicName: "علي جابر (تراويح الحرم)",
    everyAyahFolder: "Ali_Jaber_64kbps",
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
  return ayahs.map((a) => ({
    ...a,
    textArabic: stripLeadingBismillah(a.textArabic, surahNumber, a.numberInSurah),
    audioUrl: getAyahAudioUrl(surahNumber, a.numberInSurah, reciterId),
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

export function isSurahTextCached(
  surahNumber: number,
  scriptType: ArabicScriptType = "quran-uthmani",
  translationId = "en.sahih"
): boolean {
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

  // 3. Offline bundled essential Surahs when offline or standard Uthmani + Sahih International without network
  if (
    typeof navigator !== "undefined" &&
    !navigator.onLine &&
    OFFLINE_SURAHS[surahNumber]
  ) {
    return {
      ...meta,
      ayahs: normalizeSurahAyahs(OFFLINE_SURAHS[surahNumber], surahNumber, reciterId),
    };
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
      (v: { number: number; numberInSurah: number; text: string }, index: number) => ({
        number: v.number,
        numberInSurah: v.numberInSurah,
        textArabic: stripLeadingBismillah(v.text, surahNumber, v.numberInSurah),
        textEnglish: translatedVerses[index]?.text || "",
        textTransliteration: translitVerses[index]?.text || "",
        audioUrl: getAyahAudioUrl(surahNumber, v.numberInSurah, reciterId),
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
    console.warn(`Failed to fetch online surah ${surahNumber}, falling back to offline bundle`, error);
    if (OFFLINE_SURAHS[surahNumber]) {
      return {
        ...meta,
        ayahs: normalizeSurahAyahs(OFFLINE_SURAHS[surahNumber], surahNumber, reciterId),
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

// Fetch concise Arabic & English Tafsir/Exegesis for a specific verse (with IndexedDB offline caching)
export async function fetchAyahTafsir(
  surahNumber: number,
  ayahInSurah: number
): Promise<{ arabicTafsir: string; englishTafsir: string }> {
  const cacheKey = `noor_tafsir_v1_${surahNumber}_${ayahInSurah}`;

  const idbSaved = await idbGet<{ arabicTafsir: string; englishTafsir: string }>(cacheKey);
  if (idbSaved) return idbSaved;

  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(cacheKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore
    }
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    let res: Response;
    try {
      res = await fetch(
        `https://api.alquran.cloud/v1/ayah/${surahNumber}:${ayahInSurah}/editions/ar.muyassar,en.yusufali`,
        { signal: controller.signal }
      );
    } finally {
      clearTimeout(timeoutId);
    }
    if (!res.ok) throw new Error("Tafsir network error");
    const json = await res.json();
    const arabicTafsir =
      json?.data?.[0]?.text ||
      "التفسير الميسر غير متوفر حالياً بدون اتصال بالإنترنت.";
    const englishTafsir =
      json?.data?.[1]?.text ||
      "Commentary unavailable offline.";

    const payload = { arabicTafsir, englishTafsir };
    await idbSet(cacheKey, payload);
    return payload;
  } catch {
    return {
      arabicTafsir: "يرجى الاتصال بالإنترنت لتحميل التفسير الميسر لهذه الآية وحفظه تلقائياً.",
      englishTafsir:
        "Connect to the internet once to load and cache verse commentary (Tafsir Al-Muyassar & Classical Exegesis).",
    };
  }
}
