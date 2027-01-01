/**
 * Noor Companion — Live Hifdh Recite & Reveal Alignment Engine
 *
 * Pure-TypeScript Uthmani Arabic normalization, Quranic phonetic conversion,
 * sliding-window word alignment (Instant 0 MB Speech Mode), and continuous
 * phoneme-stream alignment with vowel-ending (harakat) mistake detection
 * (Offline Quran AI / Muaalem FastConformer Mode).
 */

import { AyahItem } from "@/types";
import { stripTajweedTags } from "@/utils/tajweed";

export type HifdhEngineMode = "instant" | "offline_ai";

export type HifdhVowelKind =
  | "fatha"
  | "damma"
  | "kasra"
  | "tanween_fath"
  | "tanween_damm"
  | "tanween_kasr"
  | "sukun"
  | "long";

export type HifdhShortVowelMark = "َ" | "ُ" | "ِ";

export type HifdhWordStatus =
  | "hidden"
  | "current"
  | "correct"
  | "vowel_mistake"
  | "skipped"
  | "wrong_word"
  | "peeked";

export interface HifdhVowelSlipDetail {
  expected: HifdhVowelKind;
  heard: HifdhVowelKind;
  expectedMark: HifdhShortVowelMark;
  heardMark: HifdhShortVowelMark;
}

export interface HifdhWordTarget {
  id: string;
  globalIndex: number;
  ayahNumber: number;
  wordIndex: number;
  isAyahStart: boolean;
  isAyahEnd: boolean;
  displayUthmani: string;
  /** Primary simple consonantal Arabic key for 0 MB Instant speech matching */
  simpleKey: string;
  /** Alternative simple Arabic spellings (e.g. dagger-alif / Uthmani waw-alif forms) */
  simpleAlts: string[];
  /** Phonetic Arabic sequence WITH explicit short vowels (َ ُ ِ) for Muaalem FastConformer */
  phonemeKey: string;
  /** Consonant-only skeleton derived from phonemeKey for robust word-boundary alignment */
  consonantSkeleton: string;
  /** Expected grammatical/recitation ending vowel category */
  expectedEndingVowel: HifdhVowelKind | null;
  /** Expected concrete short-vowel mark on the word ending, or null if sukun/long vowel */
  expectedEndingMark: HifdhShortVowelMark | null;
}

export interface HifdhWordEvaluation {
  status: HifdhWordStatus;
  heardText?: string;
  vowelSlip?: HifdhVowelSlipDetail;
}

export interface HifdhMistakeRecord {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  wordIndex: number;
  displayUthmani: string;
  kind: "wrong_word" | "skipped" | "vowel_mistake";
  heardText?: string;
  vowelSlip?: HifdhVowelSlipDetail;
  timestamp: number;
}

export interface HifdhAlignmentResult {
  /** Map of globalIndex -> evaluation for all touched words */
  evaluations: Record<number, HifdhWordEvaluation>;
  /** Next globalIndex the learner is expected to recite */
  cursorIndex: number;
  /** Most recently active Ayah number */
  activeAyahNumber: number;
  /** Whether a natural restart from the start of the current Ayah was detected */
  didRepeatRestart?: boolean;
  /** Newly surfaced mistake entries for haptic/audio cues */
  mistakes: Array<{
    globalIndex: number;
    ayahNumber: number;
    wordIndex: number;
    displayUthmani: string;
    kind: "wrong_word" | "skipped" | "vowel_mistake";
    heardText?: string;
    vowelSlip?: HifdhVowelSlipDetail;
  }>;
}

export const HIFDH_ENGINE_MODE_KEY = "noor_hifdh_engine_mode_v1";
export const HIFDH_MISTAKES_STORAGE_KEY = "noor_hifdh_mistakes_v1";
export const HIFDH_QML_ACK_KEY = "noor_hifdh_qml_ack_v1";
export const HIFDH_HAPTIC_KEY = "noor_hifdh_haptic_v1";

/** Standalone Quranic waqf / ornamental marks that are never spoken as separate words */
const STANDALONE_WAQF_OR_ORNAMENT_RE = /^[\u06D6-\u06ED\u06DE\u06E9\u06DD\u0640\s.,،؛؟!()﴿﴾[\]]+$/;

/** Arabic sun letters (Huruf Shamsiyyah) that assimilate the Lam of ال */
const SUN_LETTERS = new Set([
  "ت",
  "ث",
  "د",
  "ذ",
  "ر",
  "ز",
  "س",
  "ش",
  "ص",
  "ض",
  "ط",
  "ظ",
  "ل",
  "ن",
]);

const SHORT_VOWELS = new Set<string>(["َ", "ُ", "ِ"]);

export function getVowelDisplayInfo(kind: HifdhVowelKind): {
  label: string;
  arabicLabel: string;
  mark: string;
} {
  switch (kind) {
    case "fatha":
      return { label: "Fatha", arabicLabel: "فتحة", mark: "ـَ" };
    case "damma":
      return { label: "Damma", arabicLabel: "ضمة", mark: "ـُ" };
    case "kasra":
      return { label: "Kasra", arabicLabel: "كسرة", mark: "ـِ" };
    case "tanween_fath":
      return { label: "Tanween Fath", arabicLabel: "تنوين فتح", mark: "ـً" };
    case "tanween_damm":
      return { label: "Tanween Damm", arabicLabel: "تنوين ضم", mark: "ـٌ" };
    case "tanween_kasr":
      return { label: "Tanween Kasr", arabicLabel: "تنوين كسر", mark: "ـٍ" };
    case "sukun":
      return { label: "Sukun", arabicLabel: "سكون", mark: "ـْ" };
    case "long":
      return { label: "Long Vowel", arabicLabel: "مدّ", mark: "ـا" };
  }
}

export function markToVowelKind(mark: HifdhShortVowelMark): HifdhVowelKind {
  if (mark === "َ") return "fatha";
  if (mark === "ُ") return "damma";
  return "kasra";
}

/**
 * Strip all Arabic diacritics, Quranic annotation marks, and tatweel,
 * normalizing Alif/Hamza/Ya/Taa-Marbuta variants for word-level comparison.
 */
export function normalizeSimpleArabicWord(raw: string, expandDaggerAlif = false): string {
  let s = raw.normalize("NFC");
  // Remove Tajweed bracket tags if any leaked in
  s = stripTajweedTags(s);
  // Optionally expand Uthmani superscript dagger alif (U+0670)
  if (expandDaggerAlif) {
    // Handle Uthmani وٰ -> ا (e.g. الصَّلَوٰة -> الصلاة, الزَّكَوٰة -> الزكاة, الحَيَوٰة -> الحياة)
    s = s.replace(/و[\u064B-\u065F]*\u0670/g, "ا");
    s = s.replace(/ى[\u064B-\u065F]*\u0670/g, "ا");
    s = s.replace(/\u0670/g, "ا");
  } else {
    s = s.replace(/\u0670/g, "");
  }

  // Normalize Alif forms (Alif Wasla ٱ, Madda آ, Hamza above/below أ إ) -> ا
  s = s.replace(/[ٱأإآ]/g, "ا");
  // Normalize Waw/Ya with hamza to base letter for robust ASR comparison
  s = s.replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  // Normalize Alif Maqsura ى -> ي and Taa Marbuta ة -> ه
  s = s.replace(/ى/g, "ي").replace(/ة/g, "ه");
  // Remove tatweel, harakat, shadda, sukun, Maddah, Hamza marks, and Quranic stop signs
  s = s.replace(/[\u0610-\u061A\u0640\u064B-\u065F\u06D6-\u06ED\u06DF\u06E0\u06E5\u06E6\u06EA-\u06ED]/g, "");
  // Keep only Arabic letters
  s = s.replace(/[^\u0621-\u063A\u0641-\u064A]/g, "");
  // Collapse duplicate alifs created by dagger expansion
  s = s.replace(/ا{2,}/g, "ا");
  return s;
}

/**
 * Generate normalized simple Arabic alternatives for an Uthmani word so both
 * modern standard Arabic spellings (from device speech recognition) and
 * Uthmani-derived forms match reliably without false negatives.
 */
export function buildSimpleAlternatives(uthmaniWord: string): {
  simpleKey: string;
  simpleAlts: string[];
} {
  const withoutDagger = normalizeSimpleArabicWord(uthmaniWord, false);
  const withDagger = normalizeSimpleArabicWord(uthmaniWord, true);
  const alts = new Set<string>();
  if (withoutDagger) alts.add(withoutDagger);
  if (withDagger) alts.add(withDagger);

  // Common Uthmani/Imla'i spelling equivalents that Google/Apple ar-SA emit
  const extraVariants: Array<[RegExp, string]> = [
    [/^السموت$/, "السماوات"],
    [/^سموت$/, "سماوات"],
    [/^الصلوه$/, "الصلاه"],
    [/^صلوه$/, "صلاه"],
    [/^الزكوه$/, "الزكاه"],
    [/^زكوه$/, "زكاه"],
    [/^الحيوه$/, "الحياه"],
    [/^حيوه$/, "حياه"],
    [/^هذا$/, "هذ"],
    [/^ذلك$/, "ذالك"],
    [/^اوليك$/, "اولئك"],
    [/^الرحمان$/, "الرحمن"],
    [/^الرحمن$/, "الرحمان"],
    [/^اليه$/, "الي"],
    [/^عليهم$/, "عليه"],
    [/^يايها$/, "ياايها"],
    [/^ياايها$/, "يايها"],
  ];

  for (const current of Array.from(alts)) {
    for (const [pattern, replacement] of extraVariants) {
      if (pattern.test(current)) {
        alts.add(current.replace(pattern, replacement));
      }
    }
    // Strip trailing silent alif of plural verbs (قَالُوا -> قالو)
    if (current.endsWith("وا") && current.length >= 3) {
      alts.add(current.slice(0, -1));
    }
  }

  const primary = withDagger || withoutDagger;
  return {
    simpleKey: primary,
    simpleAlts: Array.from(alts),
  };
}

/**
 * Inspect an Uthmani Arabic word to determine its expected ending vowel (harakah)
 * when recited in connected speech.
 */
export function extractExpectedEndingVowel(uthmaniWord: string): {
  kind: HifdhVowelKind | null;
  mark: HifdhShortVowelMark | null;
} {
  const cleaned = stripTajweedTags(uthmaniWord)
    .normalize("NFC")
    // Strip trailing Quranic pause/ornament marks and silent circles
    .replace(/[\u06D6-\u06ED\u0640\s]+$/g, "");

  // Walk backwards from end to find the final base Arabic letter and the diacritics attached to it
  const chars = Array.from(cleaned);
  let i = chars.length - 1;

  // Skip trailing silent alif after plural waw (e.g. قَالُواْ) or silent circle (U+06DF)
  while (i >= 0 && (chars[i] === "\u06DF" || chars[i] === "\u06E0")) {
    i--;
  }
  if (i >= 1 && chars[i] === "ا" && chars[i - 1] === "و") {
    return { kind: "long", mark: null };
  }

  // Collect diacritics attached to the final letter
  const trailingMarks: string[] = [];
  while (i >= 0 && /[\u064B-\u065F\u0670\u06E5\u06E6]/.test(chars[i])) {
    trailingMarks.push(chars[i]);
    i--;
  }

  const finalBase = i >= 0 ? chars[i] : "";

  // Check explicit Tanween marks first
  if (trailingMarks.includes("\u064B")) {
    return { kind: "tanween_fath", mark: "َ" };
  }
  if (trailingMarks.includes("\u064C")) {
    return { kind: "tanween_damm", mark: "ُ" };
  }
  if (trailingMarks.includes("\u064D")) {
    return { kind: "tanween_kasr", mark: "ِ" };
  }

  // Explicit short vowels on the final letter
  if (trailingMarks.includes("َ")) {
    return { kind: "fatha", mark: "َ" };
  }
  if (trailingMarks.includes("ُ")) {
    return { kind: "damma", mark: "ُ" };
  }
  if (trailingMarks.includes("ِ")) {
    return { kind: "kasra", mark: "ِ" };
  }

  // Explicit sukun (U+0652 or Quranic small high dotless head of khah U+06E1)
  if (trailingMarks.includes("\u0652") || trailingMarks.includes("\u06E1")) {
    return { kind: "sukun", mark: null };
  }

  // Check if a tanween fath sits on the letter right before a silent trailing alif (e.g. عَلِيمًا)
  if (finalBase === "ا" && i >= 1) {
    for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
      if (chars[j] === "\u064B") return { kind: "tanween_fath", mark: "َ" };
    }
  }

  // Long vowel letters at the end (ا, ى, و, ي without short harakah)
  if (finalBase === "ا" || finalBase === "ى" || finalBase === "و" || finalBase === "ي") {
    return { kind: "long", mark: null };
  }

  return { kind: null, mark: null };
}

/**
 * Convert an Uthmani Quranic word into normalized phonetic Arabic with explicit
 * short vowels (`َ`, `ُ`, `ِ`) compatible with `obadx/muaalem-fastconformer-base-v1`'s
 * normalized phoneme stream.
 */
export function uthmaniWordToPhonemeKey(uthmaniWord: string, isAyahStart: boolean): string {
  let s = stripTajweedTags(uthmaniWord).normalize("NFC");

  // Strip Quranic pause signs, small high rounded zero (silent letter marker), and tatweel
  s = s.replace(/[\u06D6-\u06DC\u06DE\u06E2-\u06E4\u06E7-\u06ED\u0640]/g, "");

  // Drop silent letters marked with Quranic small high rounded zero (U+06DF, e.g. قَالُوا۟, أُو۟لَٰٓئِكَ)
  s = s.replace(/[\u0621-\u064A]\u06DF/g, "");
  // Also drop trailing plural silent alif after waw (قَالُوا -> قالو)
  s = s.replace(/وُ?ا$/g, "و");

  // Special phonetic handling for Lafz al-Jalalah (الله / لله / بالله)
  const simpleCheck = normalizeSimpleArabicWord(s, false);
  if (simpleCheck === "الله") {
    const ending = extractExpectedEndingVowel(uthmaniWord).mark || "";
    return `${isAyahStart ? "ءَ" : ""}لَاه${ending}`;
  }
  if (simpleCheck === "لله") {
    const ending = extractExpectedEndingVowel(uthmaniWord).mark || "ِ";
    return `لِلَاه${ending}`;
  }
  if (simpleCheck === "بالله") {
    const ending = extractExpectedEndingVowel(uthmaniWord).mark || "ِ";
    return `بِلَاه${ending}`;
  }
  if (simpleCheck === "والله") {
    const ending = extractExpectedEndingVowel(uthmaniWord).mark || "";
    return `وَلَاه${ending}`;
  }
  if (simpleCheck === "تالله") {
    const ending = extractExpectedEndingVowel(uthmaniWord).mark || "ِ";
    return `تَلَاه${ending}`;
  }

  // Handle Uthmani وٰ / ىٰ (e.g. الصَّلَوٰة -> الصَّلَاة)
  s = s.replace(/و[\u064E\u0652\u06E1]*\u0670/g, "َا");
  s = s.replace(/ى[\u064E\u0652\u06E1]*\u0670/g, "َا");
  // Expand dagger alif U+0670 to madd alif ا (preserving fatha if missing)
  s = s.replace(/\u0670/g, "ا");
  // Small waw / small ya madd signs
  s = s.replace(/\u06E5/g, "و").replace(/\u06E6/g, "ي");

  // Handle definite article with Alif Wasla (ٱل...)
  if (s.startsWith("ٱل") || s.startsWith("ال")) {
    // Find first base letter after ال
    const rest = s.slice(2);
    const restNoMarks = rest.replace(/^[\u064B-\u065F\u06E1]+/, "");
    const nextLetter = restNoMarks[0] || "";
    if (SUN_LETTERS.has(nextLetter)) {
      // Sun letter assimilates the Lam (ٱلرَّحْمَٰنِ -> رَحمَانِ)
      s = restNoMarks;
    } else {
      // Moon letter keeps Lam; Alif Wasla elides in connected speech (ٱلْحَمْدُ -> لحَمدُ)
      s = "ل" + restNoMarks;
    }
  } else if (s.startsWith("ٱ")) {
    // Non-article Alif Wasla (e.g. ٱهْدِنَا) drops in connected speech
    s = s.slice(1);
  }

  // Map hamza carriers to Muaalem's glottal stop phoneme ء
  s = s.replace(/[أإؤئ]/g, "ء");
  // Alif madda آ -> ءَا
  s = s.replace(/آ/g, "ءَا");
  // Alif maqsura ى -> ا (when preceded by fatha) or ي
  s = s.replace(/ى/g, "ا");
  // Taa marbuta ة -> ت (connected) or ه; wait: normalize both ة and ه to ه in consonant skeleton?
  // In connected speech ة sounds like ت, at pause ه. Keep ت when carrying a vowel, ه otherwise.
  s = s.replace(/ة(?=[ًٌٍَُِ])/g, "ت").replace(/ة/g, "ه");

  // Tanween expansion: ً -> َن, ٌ -> ُن, ٍ -> ِن (and drop trailing silent tanween alif)
  s = s.replace(/\u064Bا?/g, "َن");
  s = s.replace(/\u064C/g, "ُن");
  s = s.replace(/\u064D/g, "ِن");

  // Drop shadda (U+0651), sukun (U+0652 / U+06E1), maddah (U+0653), hamza above/below (U+0654/5)
  // because we collapse doubled consonants on both reference & Muaalem streams for clean alignment
  s = s.replace(/[\u0651\u0652\u0653\u0654\u0655\u0656\u0657\u06E1\u06E0]/g, "");

  // Keep only base Arabic consonants + long vowels + short vowels (َ ُ ِ)
  s = s.replace(/[^ءابتثجحخدذرزسشصضطظعغفقكلمنهويَُِ]/g, "");

  // Collapse consecutive identical characters (e.g. double alif or double consonant)
  s = collapseRepeats(s);

  return s;
}

/**
 * Normalize raw phoneme output from `obadx/muaalem-fastconformer-base-v1`
 * into the exact same phonetic alphabet used by `uthmaniWordToPhonemeKey`.
 *
 * Example:
 * "قَاالُۥۥلَااعِلمَلَنَااااءِننننَكَءَںںںتَعَللَاامُلغُيُۥۥبڇ"
 * -> "قَالُولَاعِلمَلَنَاءِنَكَءَنتَعَلَامُلغُيُوب"
 */
export function normalizeMuaalemPhonemes(rawPhonemes: string): string {
  if (!rawPhonemes) return "";
  let s = rawPhonemes;
  // Map Muaalem special Quranic phonetic symbols to canonical letters:
  // ۥ (U+06E5) -> و (waw madd), ۦ (U+06E6) -> ي (ya madd)
  // ں (ikhfa noon) -> ن, ۾ (ikhfa meem) -> م
  // ٲ (alif maddah/imalah) -> ا
  s = s
    .replace(/ۥ/g, "و")
    .replace(/ۦ/g, "ي")
    .replace(/ں/g, "ن")
    .replace(/۾/g, "م")
    .replace(/ٲ/g, "ا");

  // Strip qalqalah/waqf/sakt/helper symbols not in base phonetic string (ڇ ـ ۪ ۜ ؙ)
  s = s.replace(/[ڇـؙ۪ۜ\s]/g, "");

  // Keep only valid Arabic phonetic letters + short vowels (َ ُ ِ)
  s = s.replace(/[^ءابتثجحخدذرزسشصضطظعغفقكلمنهويَُِ]/g, "");

  // Collapse elongated madd/ghunna/shadda repetitions (ااا -> ا, ننن -> ن, لل -> ل)
  s = collapseRepeats(s);

  return s;
}

function collapseRepeats(input: string): string {
  let out = "";
  let prev = "";
  for (const ch of input) {
    if (ch !== prev) {
      out += ch;
      prev = ch;
    }
  }
  return out;
}

export function stripShortVowels(phoneticText: string): string {
  return phoneticText.replace(/[َُِ]/g, "");
}

/**
 * Build the flat indexed word list for a Surah (or subset of Ayahs) from Noor's
 * offline Uthmani Ayah items.
 */
export function buildSurahHifdhWords(
  surahNumber: number,
  ayahs: AyahItem[]
): HifdhWordTarget[] {
  const result: HifdhWordTarget[] = [];
  let globalIndex = 0;

  for (const ayah of ayahs) {
    const cleanText = stripTajweedTags(ayah.textArabic).trim();
    const rawTokens = cleanText
      .split(/\s+/)
      .filter((tok) => tok.length > 0 && !STANDALONE_WAQF_OR_ORNAMENT_RE.test(tok));

    rawTokens.forEach((token, wordIndex) => {
      const isAyahStart = wordIndex === 0;
      const isAyahEnd = wordIndex === rawTokens.length - 1;
      const { simpleKey, simpleAlts } = buildSimpleAlternatives(token);
      const phonemeKey = uthmaniWordToPhonemeKey(token, isAyahStart);
      const consonantSkeleton = stripShortVowels(phonemeKey) || simpleKey;
      const ending = extractExpectedEndingVowel(token);

      result.push({
        id: `${surahNumber}:${ayah.numberInSurah}:${wordIndex}`,
        globalIndex,
        ayahNumber: ayah.numberInSurah,
        wordIndex,
        isAyahStart,
        isAyahEnd,
        displayUthmani: token,
        simpleKey,
        simpleAlts,
        phonemeKey,
        consonantSkeleton,
        expectedEndingVowel: ending.kind,
        expectedEndingMark: ending.mark,
      });
      globalIndex++;
    });
  }

  return result;
}

/** Standard Levenshtein edit distance for short Arabic words */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Int32Array(b.length + 1);
  const curr = new Int32Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a[i - 1];
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b[j - 1] ? 0 : 1;
      const del = prev[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev[j - 1] + cost;
      curr[j] = del < ins ? (del < sub ? del : sub) : ins < sub ? ins : sub;
    }
    prev.set(curr);
  }
  return prev[b.length];
}

/**
 * Determine whether a spoken simple-Arabic word matches an expected Hifdh word target.
 * Allows small fuzzy tolerance on longer words for minor ASR spelling differences,
 * while staying strict on short 1-3 character words so real mistakes are caught.
 */
export function doesSimpleWordMatch(spokenRaw: string, target: HifdhWordTarget): boolean {
  const spoken = normalizeSimpleArabicWord(spokenRaw, false);
  if (!spoken) return false;

  for (const alt of target.simpleAlts) {
    if (!alt) continue;
    if (spoken === alt) return true;
    const maxLen = Math.max(spoken.length, alt.length);
    const minLen = Math.min(spoken.length, alt.length);
    // Strict for very short words (<= 3 chars, e.g. من / في / قل / لم)
    if (maxLen <= 3) {
      if (spoken.length === alt.length && levenshteinDistance(spoken, alt) === 0) {
        return true;
      }
      continue;
    }
    const dist = levenshteinDistance(spoken, alt);
    if (maxLen <= 6 && minLen >= 3 && dist <= 1) return true;
    if (maxLen > 6 && dist <= 2) return true;
  }
  return false;
}

const ISTIADHAH_SIMPLE = ["اعوذ", "بالله", "من", "الشيطان", "الرجيم"];
const BISMILLAH_SIMPLE = ["بسم", "الله", "الرحمن", "الرحيم"];

/**
 * Strip natural opening Isti'adhah ("أعوذ بالله من الشيطان الرجيم") and, when reciting
 * from Ayah 1 of Surahs 2-114 where Bismillah is not Ayah 1, opening Bismillah so
 * natural Muslim recitation openings never cause false mistakes on word 1.
 */
export function stripLeadingRecitationOpenings(
  rawWords: string[],
  firstTarget: HifdhWordTarget | undefined
): string[] {
  if (!firstTarget || rawWords.length === 0) return rawWords;
  let idx = 0;

  // 1. Strip Isti'adhah prefix if the learner began with أعوذ بالله من الشيطان الرجيم
  const firstNorm = normalizeSimpleArabicWord(rawWords[0], false);
  if (firstNorm === "اعوذ" && firstTarget.simpleKey !== "اعوذ") {
    let matched = 0;
    while (
      idx < rawWords.length &&
      matched < ISTIADHAH_SIMPLE.length &&
      levenshteinDistance(
        normalizeSimpleArabicWord(rawWords[idx], false),
        ISTIADHAH_SIMPLE[matched]
      ) <= 1
    ) {
      idx++;
      matched++;
    }
  }

  // 2. Strip opening Bismillah when the target Ayah itself does NOT start with بسم
  if (
    idx < rawWords.length &&
    firstTarget.ayahNumber === 1 &&
    firstTarget.wordIndex === 0 &&
    firstTarget.simpleKey !== "بسم"
  ) {
    const nextNorm = normalizeSimpleArabicWord(rawWords[idx], false);
    if (nextNorm === "بسم") {
      let matched = 0;
      let scan = idx;
      while (
        scan < rawWords.length &&
        matched < BISMILLAH_SIMPLE.length &&
        levenshteinDistance(
          normalizeSimpleArabicWord(rawWords[scan], false),
          BISMILLAH_SIMPLE[matched]
        ) <= 1
      ) {
        scan++;
        matched++;
      }
      if (matched >= 2) {
        idx = scan;
      }
    }
  }

  return idx > 0 ? rawWords.slice(idx) : rawWords;
}

/**
 * MODE 1 ALIGNER (Instant 0 MB Speech Mode):
 * Aligns a sequence of live spoken Arabic words from Android/iOS/Web SpeechRecognition
 * against the target Hifdh words starting at `startGlobalIndex`.
 *
 * Supports:
 * - Automatic skipping of opening Isti'adhah & Surah 2-114 opening Bismillah
 * - Immediate word-by-word reveal on match
 * - Lookahead skip detection (up to 3 words ahead)
 * - Wrong-word detection (only once confirmed by a subsequent token or final flush)
 * - Natural repeat/restart recovery when the learner restarts the current Ayah from word 1
 */
export function alignInstantWords(params: {
  targets: HifdhWordTarget[];
  startGlobalIndex: number;
  spokenTranscript: string;
  isFinalSegment: boolean;
  existingEvaluations?: Record<number, HifdhWordEvaluation>;
}): HifdhAlignmentResult {
  const { targets, startGlobalIndex, spokenTranscript, isFinalSegment } = params;
  const evaluations: Record<number, HifdhWordEvaluation> = {
    ...(params.existingEvaluations || {}),
  };
  const mistakes: HifdhAlignmentResult["mistakes"] = [];

  if (targets.length === 0 || startGlobalIndex >= targets.length) {
    return {
      evaluations,
      cursorIndex: Math.min(startGlobalIndex, targets.length),
      activeAyahNumber: targets[targets.length - 1]?.ayahNumber || 1,
      mistakes,
    };
  }

  const parsedWords = spokenTranscript
    .trim()
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => normalizeSimpleArabicWord(w, false).length > 0);

  const rawWords = stripLeadingRecitationOpenings(parsedWords, targets[startGlobalIndex]);

  let cursor = startGlobalIndex;
  let didRepeatRestart = false;

  for (let i = 0; i < rawWords.length && cursor < targets.length; i++) {
    const spoken = rawWords[i];
    const isLastLiveToken = !isFinalSegment && i === rawWords.length - 1;
    const expected = targets[cursor];

    // 1. Direct match on expected cursor word
    if (doesSimpleWordMatch(spoken, expected)) {
      evaluations[cursor] = { status: "correct", heardText: spoken };
      cursor++;
      continue;
    }

    // 2. Check combined two-word ASR split or merge (e.g. "يا ايها" vs "ياايها" or "باسم الله" vs "بسم الله")
    if (i + 1 < rawWords.length) {
      const mergedSpoken = rawWords[i] + rawWords[i + 1];
      if (doesSimpleWordMatch(mergedSpoken, expected)) {
        evaluations[cursor] = { status: "correct", heardText: `${rawWords[i]} ${rawWords[i + 1]}` };
        cursor++;
        i++;
        continue;
      }
    }
    if (cursor + 1 < targets.length) {
      const combinedTarget: HifdhWordTarget = {
        ...expected,
        simpleAlts: [expected.simpleKey + targets[cursor + 1].simpleKey],
      };
      if (doesSimpleWordMatch(spoken, combinedTarget)) {
        evaluations[cursor] = { status: "correct", heardText: spoken };
        evaluations[cursor + 1] = { status: "correct", heardText: spoken };
        cursor += 2;
        continue;
      }
    }

    // 3. Lookahead for skipped words (check 1..3 words ahead)
    let matchedAheadOffset = -1;
    for (let offset = 1; offset <= 3 && cursor + offset < targets.length; offset++) {
      if (doesSimpleWordMatch(spoken, targets[cursor + offset])) {
        matchedAheadOffset = offset;
        break;
      }
    }

    if (matchedAheadOffset > 0) {
      // Mark intermediate words as skipped, reveal matched target
      for (let skipIdx = cursor; skipIdx < cursor + matchedAheadOffset; skipIdx++) {
        const skippedTarget = targets[skipIdx];
        evaluations[skipIdx] = { status: "skipped" };
        mistakes.push({
          globalIndex: skipIdx,
          ayahNumber: skippedTarget.ayahNumber,
          wordIndex: skippedTarget.wordIndex,
          displayUthmani: skippedTarget.displayUthmani,
          kind: "skipped",
        });
      }
      evaluations[cursor + matchedAheadOffset] = { status: "correct", heardText: spoken };
      cursor = cursor + matchedAheadOffset + 1;
      continue;
    }

    // 4. Check natural repeat / restart from beginning of the current Ayah
    if (expected.wordIndex > 0) {
      const ayahStartIdx = cursor - expected.wordIndex;
      if (
        ayahStartIdx >= startGlobalIndex &&
        doesSimpleWordMatch(spoken, targets[ayahStartIdx])
      ) {
        // Learner paused and restarted the Ayah cleanly — rewind to word 1 of this Ayah
        didRepeatRestart = true;
        evaluations[ayahStartIdx] = { status: "correct", heardText: spoken };
        cursor = ayahStartIdx + 1;
        continue;
      }
    }

    // 5. Avoid false red flash on the very last unstable interim partial token
    if (isLastLiveToken) {
      break;
    }

    // 6. Confirmed wrong word (substitution): check if the NEXT spoken token matches cursor+1
    // If next spoken token matches cursor, then this spoken word was an extra stumble (insertion), so don't advance cursor
    if (i + 1 < rawWords.length && doesSimpleWordMatch(rawWords[i + 1], expected)) {
      continue;
    }

    evaluations[cursor] = { status: "wrong_word", heardText: spoken };
    mistakes.push({
      globalIndex: cursor,
      ayahNumber: expected.ayahNumber,
      wordIndex: expected.wordIndex,
      displayUthmani: expected.displayUthmani,
      kind: "wrong_word",
      heardText: spoken,
    });
    cursor++;
  }

  const activeTarget = targets[Math.min(cursor, targets.length - 1)];
  return {
    evaluations,
    cursorIndex: cursor,
    activeAyahNumber: activeTarget ? activeTarget.ayahNumber : 1,
    didRepeatRestart,
    mistakes,
  };
}

/**
 * Phonetic substitution cost between two Arabic consonant characters for
 * Muaalem FastConformer alignment. Acoustically adjacent letters have lower
 * substitution cost than completely unrelated letters, preventing alignment drift
 * while still detecting real word mistakes.
 */
function consonantSubCost(a: string, b: string): number {
  if (a === b) return 0;
  // Weak / elidable glottal / alif transitions
  if ((a === "ء" && b === "ا") || (a === "ا" && b === "ء")) return 0.4;
  // Taa marbuta connected vs pause (ت <-> ه)
  if ((a === "ت" && b === "ه") || (a === "ه" && b === "ت")) return 0.4;
  // Idgham / nasal assimilation (ن <-> ل / ر / م / و / ي)
  if ((a === "ن" && "لرموي".includes(b)) || (b === "ن" && "لرموي".includes(a))) {
    return 0.7;
  }
  return 1.45;
}

/**
 * Extract the final short vowel mark (`َ`, `ُ`, `ِ`) heard on the last consonant
 * of a normalized Muaalem phoneme slice for a single aligned word.
 */
function extractHeardEndingShortVowel(
  normalizedSlice: string,
  expectedEndingMark: HifdhShortVowelMark | null,
  expectedEndingVowel: HifdhVowelKind | null
): HifdhShortVowelMark | null {
  if (!normalizedSlice) return null;
  const chars = Array.from(normalizedSlice);
  const i = chars.length - 1;

  // For Tanween (e.g. عَلِيمًا -> عَلِيمَن), look just before the trailing nasal ن
  const isTanweenExpected =
    expectedEndingVowel === "tanween_fath" ||
    expectedEndingVowel === "tanween_damm" ||
    expectedEndingVowel === "tanween_kasr";
  if (isTanweenExpected && i >= 1 && chars[i] === "ن" && SHORT_VOWELS.has(chars[i - 1])) {
    return chars[i - 1] as HifdhShortVowelMark;
  }

  // Check if the slice ends directly in a short vowel mark (e.g. نَعبُدُ -> ُ)
  if (i >= 0 && SHORT_VOWELS.has(chars[i])) {
    return chars[i] as HifdhShortVowelMark;
  }

  // If the speaker stopped cleanly with sukun on the last consonant (no vowel after it),
  // return null so valid Quranic Waqf is never flagged as a mistake
  if (expectedEndingMark && i >= 2 && !SHORT_VOWELS.has(chars[i])) {
    return null;
  }

  return null;
}

/**
 * MODE 2 ALIGNER (Offline Quran AI / `obadx/muaalem-fastconformer-base-v1` Mode):
 * Aligns the continuous streaming phoneme output from Muaalem FastConformer against
 * expected Hifdh words starting at `startGlobalIndex`.
 *
 * Performs two-stage precision checking:
 * 1. Semi-global consonant-skeleton DP maps the space-free phoneme stream to exact
 *    word boundaries (`correct`, `skipped`, `wrong_word`).
 * 2. Vowel-ending inspection compares the heard harakah (`َ`, `ُ`, `ِ`) at the end
 *    of each settled matched word against `expectedEndingMark`, flagging vowel
 *    ending slips (`vowel_mistake`) while respecting Quranic Waqf (pausing with sukun).
 */
export function alignPhonemeStream(params: {
  targets: HifdhWordTarget[];
  startGlobalIndex: number;
  rawPhonemes: string;
  isFinalFlush: boolean;
  existingEvaluations?: Record<number, HifdhWordEvaluation>;
}): HifdhAlignmentResult {
  const { targets, startGlobalIndex, rawPhonemes, isFinalFlush } = params;
  const evaluations: Record<number, HifdhWordEvaluation> = {
    ...(params.existingEvaluations || {}),
  };
  const mistakes: HifdhAlignmentResult["mistakes"] = [];

  if (targets.length === 0 || startGlobalIndex >= targets.length) {
    return {
      evaluations,
      cursorIndex: Math.min(startGlobalIndex, targets.length),
      activeAyahNumber: targets[targets.length - 1]?.ayahNumber || 1,
      mistakes,
    };
  }

  const normSpoken = normalizeMuaalemPhonemes(rawPhonemes);
  if (!normSpoken) {
    return {
      evaluations,
      cursorIndex: startGlobalIndex,
      activeAyahNumber: targets[startGlobalIndex].ayahNumber,
      mistakes,
    };
  }

  // Build spoken consonant skeleton + mapping back to exact indices in normSpoken
  const spokenChars = Array.from(normSpoken);
  const spokenSkel: string[] = [];
  const skelToNormStart: number[] = [];
  const skelToNormEnd: number[] = [];

  for (let i = 0; i < spokenChars.length; i++) {
    const ch = spokenChars[i];
    if (SHORT_VOWELS.has(ch)) {
      if (skelToNormEnd.length > 0) {
        skelToNormEnd[skelToNormEnd.length - 1] = i + 1;
      }
      continue;
    }
    spokenSkel.push(ch);
    skelToNormStart.push(i);
    skelToNormEnd.push(i + 1);
  }

  const m = spokenSkel.length;
  if (m === 0) {
    return {
      evaluations,
      cursorIndex: startGlobalIndex,
      activeAyahNumber: targets[startGlobalIndex].ayahNumber,
      mistakes,
    };
  }

  // Build bounded reference window of expected words (enough to cover spoken length + generous lookahead)
  const maxWordsInWindow = Math.min(
    targets.length - startGlobalIndex,
    Math.max(12, Math.ceil(m / 2) + 12)
  );
  const refSkel: string[] = [];
  const refCharToWordOffset: number[] = [];
  const wordRefStart: number[] = [];
  const wordRefEnd: number[] = [];

  for (let w = 0; w < maxWordsInWindow; w++) {
    const t = targets[startGlobalIndex + w];
    const skelChars = Array.from(t.consonantSkeleton);
    wordRefStart.push(refSkel.length);
    for (const c of skelChars) {
      refSkel.push(c);
      refCharToWordOffset.push(w);
    }
    wordRefEnd.push(refSkel.length);
  }

  const n = refSkel.length;
  if (n === 0) {
    return {
      evaluations,
      cursorIndex: startGlobalIndex,
      activeAyahNumber: targets[startGlobalIndex].ayahNumber,
      mistakes,
    };
  }

  // Semi-global DP: align ALL of spokenSkel[0..m] against the best prefix refSkel[0..bestJ]
  const cols = n + 1;
  const dp = new Float32Array((m + 1) * cols);
  // Traceback codes: 1 = diag (match/sub), 2 = up (spoken insertion), 3 = left (ref deletion/skip)
  const bt = new Uint8Array((m + 1) * cols);

  for (let j = 1; j <= n; j++) {
    dp[j] = j * 0.85; // deletion in reference (skipped word)
    bt[j] = 3;
  }
  for (let i = 1; i <= m; i++) {
    dp[i * cols] = i * 1.0; // insertion in spoken
    bt[i * cols] = 2;
  }

  for (let i = 1; i <= m; i++) {
    const rowOff = i * cols;
    const prevOff = (i - 1) * cols;
    const sChar = spokenSkel[i - 1];
    for (let j = 1; j <= n; j++) {
      const diag = dp[prevOff + (j - 1)] + consonantSubCost(sChar, refSkel[j - 1]);
      const up = dp[prevOff + j] + 1.0;
      const left = dp[rowOff + (j - 1)] + 0.85;

      let best = diag;
      let dir = 1;
      if (up < best) {
        best = up;
        dir = 2;
      }
      if (left < best) {
        best = left;
        dir = 3;
      }
      dp[rowOff + j] = best;
      bt[rowOff + j] = dir;
    }
  }

  // Choose best reference prefix endpoint `bestJ` minimizing normalized cost at row `m`
  let bestJ = 1;
  let bestScore = Number.POSITIVE_INFINITY;
  const lastRowOff = m * cols;
  for (let j = 1; j <= n; j++) {
    // Slight preference for ending right at a word boundary when tied
    const isWordBoundary = wordRefEnd.includes(j);
    const score = dp[lastRowOff + j] - (isWordBoundary ? 0.15 : 0);
    if (score < bestScore) {
      bestScore = score;
      bestJ = j;
    }
  }

  // Traceback from (m, bestJ) to collect per-word match statistics and aligned spoken ranges
  const wordMatches = new Float32Array(maxWordsInWindow);
  const wordRefCounts = new Int32Array(maxWordsInWindow);
  const wordSpokenMin = new Int32Array(maxWordsInWindow).fill(-1);
  const wordSpokenMax = new Int32Array(maxWordsInWindow).fill(-1);
  const wordAlignedOps = new Int32Array(maxWordsInWindow);

  for (let w = 0; w < maxWordsInWindow; w++) {
    wordRefCounts[w] = wordRefEnd[w] - wordRefStart[w];
  }

  let ci = m;
  let cj = bestJ;
  while (ci > 0 || cj > 0) {
    const dir = bt[ci * cols + cj];
    if (dir === 1 && ci > 0 && cj > 0) {
      const wOff = refCharToWordOffset[cj - 1];
      const cost = consonantSubCost(spokenSkel[ci - 1], refSkel[cj - 1]);
      wordMatches[wOff] += Math.max(0, 1 - cost);
      wordAlignedOps[wOff] += 1;
      const sIdx = ci - 1;
      if (wordSpokenMin[wOff] === -1 || sIdx < wordSpokenMin[wOff]) {
        wordSpokenMin[wOff] = sIdx;
      }
      if (sIdx > wordSpokenMax[wOff]) {
        wordSpokenMax[wOff] = sIdx;
      }
      ci--;
      cj--;
    } else if (dir === 2 && ci > 0) {
      // Spoken insertion attributed to current reference word if any
      if (cj > 0) {
        const wOff = refCharToWordOffset[cj - 1];
        const sIdx = ci - 1;
        if (wordSpokenMin[wOff] === -1 || sIdx < wordSpokenMin[wOff]) {
          wordSpokenMin[wOff] = sIdx;
        }
        if (sIdx > wordSpokenMax[wOff]) {
          wordSpokenMax[wOff] = sIdx;
        }
      }
      ci--;
    } else if (cj > 0) {
      cj--;
    } else {
      break;
    }
  }

  // Determine how many words are covered by `bestJ`
  let lastTouchedWordOffset = -1;
  for (let w = 0; w < maxWordsInWindow; w++) {
    if (wordRefStart[w] < bestJ) {
      lastTouchedWordOffset = w;
    }
  }

  let cursor = startGlobalIndex;

  for (let w = 0; w <= lastTouchedWordOffset; w++) {
    const gIdx = startGlobalIndex + w;
    const target = targets[gIdx];
    const refLen = Math.max(1, wordRefCounts[w]);
    const isCompletedInRef = wordRefEnd[w] <= bestJ;
    const isTailWord = w === lastTouchedWordOffset && !isFinalFlush;

    // Wait until a word is fully traversed (or session flushed) before finalizing non-matches
    const hasSpokenRange = wordSpokenMin[w] !== -1 && wordSpokenMax[w] !== -1;
    const spokenConsonantsInWord = hasSpokenRange
      ? wordSpokenMax[w] - wordSpokenMin[w] + 1
      : 0;
    const matchRatio = wordMatches[w] / Math.max(refLen, spokenConsonantsInWord);
    const normStart = hasSpokenRange ? skelToNormStart[wordSpokenMin[w]] : 0;
    const normEnd = hasSpokenRange ? skelToNormEnd[wordSpokenMax[w]] : 0;
    const heardPhonemeSlice = hasSpokenRange ? normSpoken.slice(normStart, normEnd) : "";

    if (isTailWord && !isCompletedInRef) {
      // Still actively reciting this tail word — only reveal early if almost fully matched
      if (matchRatio >= 0.85) {
        evaluations[gIdx] = { status: "correct", heardText: heardPhonemeSlice };
        cursor = gIdx + 1;
      }
      break;
    }

    // 1. Skipped word: zero aligned spoken chars, OR no real match and virtually no consonants
    // consumed in this word's slot while a subsequent word was already recited
    const isEffectivelySkipped =
      !hasSpokenRange ||
      (wordAlignedOps[w] === 0 && w < lastTouchedWordOffset) ||
      (w < lastTouchedWordOffset &&
        wordMatches[w] < 0.5 &&
        wordAlignedOps[w] <= Math.floor(refLen * 0.25));

    if (isEffectivelySkipped) {
      if (w < lastTouchedWordOffset || isFinalFlush) {
        evaluations[gIdx] = { status: "skipped" };
        mistakes.push({
          globalIndex: gIdx,
          ayahNumber: target.ayahNumber,
          wordIndex: target.wordIndex,
          displayUthmani: target.displayUthmani,
          kind: "skipped",
        });
        cursor = gIdx + 1;
      }
      continue;
    }

    // 2. Word consonant skeleton matched
    const requiredRatio = refLen <= 2 ? 0.5 : 0.62;
    if (matchRatio >= requiredRatio) {
      // Check vowel ending ONLY on settled words (next word has begun OR final flush)
      const isSettledForVowelCheck = w < lastTouchedWordOffset || isFinalFlush;
      if (isSettledForVowelCheck && target.expectedEndingMark) {
        const heardMark = extractHeardEndingShortVowel(
          heardPhonemeSlice,
          target.expectedEndingMark,
          target.expectedEndingVowel
        );
        // Respect Quranic Waqf: stopping cleanly with sukun (heardMark === null) is valid.
        // Flag when a DIFFERENT short vowel was distinctly pronounced!
        if (heardMark && heardMark !== target.expectedEndingMark) {
          const vowelSlip: HifdhVowelSlipDetail = {
            expected: target.expectedEndingVowel || markToVowelKind(target.expectedEndingMark),
            heard: markToVowelKind(heardMark),
            expectedMark: target.expectedEndingMark,
            heardMark,
          };
          evaluations[gIdx] = {
            status: "vowel_mistake",
            heardText: heardPhonemeSlice,
            vowelSlip,
          };
          mistakes.push({
            globalIndex: gIdx,
            ayahNumber: target.ayahNumber,
            wordIndex: target.wordIndex,
            displayUthmani: target.displayUthmani,
            kind: "vowel_mistake",
            heardText: heardPhonemeSlice,
            vowelSlip,
          });
          cursor = gIdx + 1;
          continue;
        }
      }

      evaluations[gIdx] = { status: "correct", heardText: heardPhonemeSlice };
      cursor = gIdx + 1;
      continue;
    }

    // 3. Low consonant similarity -> Wrong Word (Substitution)
    if (!isTailWord || isFinalFlush) {
      evaluations[gIdx] = { status: "wrong_word", heardText: heardPhonemeSlice };
      mistakes.push({
        globalIndex: gIdx,
        ayahNumber: target.ayahNumber,
        wordIndex: target.wordIndex,
        displayUthmani: target.displayUthmani,
        kind: "wrong_word",
        heardText: heardPhonemeSlice,
      });
      cursor = gIdx + 1;
    }
  }

  const activeTarget = targets[Math.min(cursor, targets.length - 1)];
  return {
    evaluations,
    cursorIndex: cursor,
    activeAyahNumber: activeTarget ? activeTarget.ayahNumber : 1,
    mistakes,
  };
}

/** Persist recent Hifdh mistakes locally for review & Ayah looping */
export function loadSavedHifdhMistakes(): HifdhMistakeRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HIFDH_MISTAKES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHifdhMistakes(records: HifdhMistakeRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    // Keep up to 120 most recent mistake entries
    localStorage.setItem(HIFDH_MISTAKES_STORAGE_KEY, JSON.stringify(records.slice(0, 120)));
  } catch {
    /* ignore storage quota errors */
  }
}
