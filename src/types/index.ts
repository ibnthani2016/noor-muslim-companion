export type LocationSource = "preset" | "gps" | "search" | "manual";

export interface LocationCoords {
  latitude: number;
  longitude: number;
  city: string;
  country: string;
  label?: string;
  accuracyMeters?: number;
  source?: LocationSource;
}

export type CalculationMethodKey =
  | "MuslimWorldLeague"
  | "ISNA"
  | "Egyptian"
  | "UmmAlQura"
  | "Karachi"
  | "Dubai"
  | "Qatar"
  | "Kuwait"
  | "Singapore"
  | "NorthAmerica";

export type MadhabKey = "shafi" | "hanafi";

export interface PrayerTimeItem {
  id: "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";
  name: string;
  arabicName: string;
  time: Date;
  formattedTime: string;
  isNext: boolean;
  isPast: boolean;
}

export interface SurahMeta {
  number: number;
  name: string;
  transliteration: string;
  translation: string;
  totalAyahs: number;
  type: "Meccan" | "Medinan";
  juz: number;
}

export interface AyahItem {
  number: number;
  numberInSurah: number;
  textArabic: string;
  textEnglish: string;
  textTajweed?: string;
  textTransliteration?: string;
  audioUrl?: string;
  page?: number;
}

export interface SurahDetail extends SurahMeta {
  ayahs: AyahItem[];
}

export interface DhikrItem {
  id: string;
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  reference: string;
  benefit: string;
  targetCount: number;
  currentCount?: number;
  quranAudioRef?: { surah: number; ayah: number }[];
  hisnAudioId?: number;
}

export interface IslamicEvent {
  title: string;
  arabicTitle: string;
  hijriDay: number;
  hijriMonth: number;
  hijriMonthName: string;
  description: string;
}

export type ArabicFontId = "uthmani" | "amiri" | "naskh" | "nastaliq" | "cairo";
export type ArabicScriptType = "quran-uthmani" | "quran-simple" | "quran-tajweed";
export type ArabicFontSize = "normal" | "large" | "xl" | "2xl";

export interface ArabicFontOption {
  id: ArabicFontId;
  name: string;
  arabicName: string;
  fontFamilyClass: string;
  description: string;
}

// Ramadan & Fasting Types
export interface RamadanDua {
  id: string;
  category: "iftar" | "suhoor" | "general" | "laylatul_qadr";
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  reference: string;
}

export interface FastingDayLog {
  date: string; // YYYY-MM-DD
  fasted: boolean;
  taraweehCompleted?: boolean;
  notes?: string;
}

// Quran Khatmah & Hifz Looper Types
export interface KhatmahProgress {
  targetDays: number;
  completedJuz: number[]; // 1 to 30
  startDate: string;
  completedSurahs: number[]; // 1 to 114
}

export interface HifzLooperSettings {
  enabled: boolean;
  repeatCount: number; // 1, 3, 5, 10, or 99 for infinite
  pauseSeconds: number; // delay between loops
  currentLoop: number;
}

// Card Studio Types
export type CardPalette = "emerald" | "gold" | "indigo" | "crimson" | "sand";

export interface CardTemplate {
  id: string;
  category: "ramadan" | "ayah" | "dhikr" | "jummah" | "meme";
  title: string;
  arabicText: string;
  englishText: string;
  attribution: string;
  palette: CardPalette;
}

// Media Hub Types
export type MediaCategory =
  | "all"
  | "ramadan"
  | "tafseer"
  | "lectures"
  | "nasheeds"
  | "documentaries"
  | "kids"
  | "family";

export interface MediaItem {
  id: string;
  title: string;
  speakerOrArtist: string;
  category: MediaCategory;
  duration: string;
  youtubeId?: string;
  embedUrl?: string;
  videoUrl?: string;
  audioUrl?: string;
  thumbnailUrl: string;
  description: string;
  isFeatured?: boolean;
  seriesName?: string;
  isCustom?: boolean;
}

// Ibadah Focus & App Lock Types
export type FocusScheduleType = "always" | "scheduled" | "ramadan-hours";
export type FocusAmbientMode = "silence" | "soft-rain" | "dhikr-bell";

export interface FocusScheduleConfig {
  type: FocusScheduleType;
  startTime?: string; // HH:MM (24h)
  endTime?: string; // HH:MM (24h)
  days?: number[]; // 0-6 (Sunday-Saturday)
}

export interface FocusSessionState {
  startedAt: number;
  durationMinutes: number;
  endAt: number;
  ambientMode: FocusAmbientMode;
}

export interface FocusLockConfig {
  enabled: boolean;
  pinHash: string;
  pinSalt: string;
  lockedApps: string[];
  schedule: FocusScheduleConfig;
  totalFocusMinutes: number;
  sessionsCompleted: number;
  activeSession: FocusSessionState | null;
}

// App Theme & Prayer Fine-Tuning Types
export type AppTheme = "emerald-dark" | "oled-black" | "sepia" | "dawn-light" | "warm-light";
export type ThemeScheduleMode = "manual" | "auto-sun";

export type HighLatitudeRuleKey = "MiddleOfTheNight" | "SeventhOfTheNight" | "TwilightAngle";

export interface PrayerOffsets {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export type SalahStatus = "unlogged" | "on-time" | "jamaah" | "late" | "qaza";

export interface DailySalahRecord {
  fajr: SalahStatus;
  dhuhr: SalahStatus;
  asr: SalahStatus;
  maghrib: SalahStatus;
  isha: SalahStatus;
  excused?: boolean;
}

// Quran Reading & Bookmarking Types
export type QuranReadingMode = "cards" | "mushaf";

export interface QuranBookmark {
  surahNumber: number;
  surahName: string;
  surahArabic?: string;
  ayahNumber: number;
  textPreview?: string;
  folder?: string;
  timestamp: number;
}

export interface MiniAudioSnapshot {
  hasSession: boolean;
  isPlaying: boolean;
  isReaderOpen: boolean;
  surahNumber: number;
  surahName: string;
  surahArabic: string;
  activeAyah: number;
  totalAyahs: number;
  reciterName: string;
  progressPercent: number;
  sleepTimerLabel?: string | null;
}

export interface QuranJumpRequest {
  surah: number;
  ayah: number;
  autoPlay?: boolean;
  nonce: number;
}

// Phase 7+: Muezzin Athan Voices, Per-Prayer Alert Modes, Sunnah Prayers, Custom Tasbih & Home Masjid Iqamah
export type AthanVoiceId =
  | "makkah"
  | "madinah"
  | "aqsa"
  | "takbir"
  | "chime"
  | "alafasy"
  | "ali_mulla"
  | "surayhi"
  | "qatami"
  | "egypt"
  | "quds";
export type FajrAthanVoiceId = "fajr" | "fajr_makkah" | "fajr_alafasy";
export type PrayerAlertKey = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";
export type AdhanAlertMode = "notification" | "interruptible" | "uninterruptible";
export type PerPrayerAdhanModes = Partial<Record<PrayerAlertKey, AdhanAlertMode>>;
export type AdhkarAlertMode = "notification" | "read-aloud";
export type MorningAdhkarAlertMode = AdhkarAlertMode;
export type BuiltInAdhkarVoiceId =
  | "hisn_studio"
  | "sheikh_alafasy"
  | "sheikh_fares"
  | "sheikh_utaybi"
  | "sheikh_qatami"
  | "sheikh_muaiqly"
  | "sheikh_jibreel"
  | "sheikh_rifai"
  | "clear"
  | "deep"
  | "gentle"
  | "reflective"
  | "bilingual"
  | "en_male"
  | "en_female";
export type AdhkarVoiceId = BuiltInAdhkarVoiceId | `device:${string}`;

export interface DailySunnahRecord {
  duha: boolean;
  rawatib: boolean;
  witr: boolean;
  tahajjud: boolean;
}

export interface CustomTasbihPreset {
  id: string;
  label: string;
  arabic: string;
  target: number;
}

export interface HomeMasjidConfig {
  name: string;
  address?: string;
  lat?: number;
  lon?: number;
  iqamah: {
    fajr: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
    jumuah: string;
  };
}

// Phase 8: Deep Quran Study Suite (Word-by-Word, Verse Notes, Full-Text Search, Auto-Scroll)
export interface QuranWordByWordItem {
  position: number;
  textUthmani: string;
  transliteration: string;
  translation: string;
  audioUrl: string | null;
}

export type QuranVerseWordsMap = Record<number, QuranWordByWordItem[]>;

export interface QuranVerseNote {
  surahNumber: number;
  ayahNumber: number;
  surahName?: string;
  text: string;
  updatedAt: number;
}

export interface QuranSearchHit {
  surahNumber: number;
  surahName: string;
  surahArabic: string;
  ayahNumber: number;
  textArabic?: string;
  textEnglish: string;
  source: "reference" | "offline" | "online";
}

export type AutoScrollPace = "off" | "slow" | "medium" | "fast";

export type EnglishTafsirEditionId =
  | "en-tafsir-al-mukhtasar"
  | "en-tafisr-ibn-kathir"
  | "en-tafsir-maarif-ul-quran"
  | "en-al-jalalayn";

export interface TafsirEntryData {
  arabicTafsir: string;
  englishTafsir: string;
  editionId: EnglishTafsirEditionId;
  editionName: string;
  author: string;
  loading?: boolean;
}



