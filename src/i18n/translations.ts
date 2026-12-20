/**
 * Lightweight Offline Localization Engine (`noor_ui_lang`)
 * Supports English (LTR), Arabic (RTL), and French (LTR), structured for easy extension
 * (Urdu, Indonesian, Turkish plug directly into UI_DICTIONARIES).
 */

export type UiLanguage = "en" | "ar" | "fr";

export const UI_LANG_STORAGE_KEY = "noor_ui_lang";
export const LARGE_TEXT_STORAGE_KEY = "noor_large_text_mode";

export interface UiLanguageMeta {
  code: UiLanguage;
  nativeLabel: string;
  englishLabel: string;
  dir: "ltr" | "rtl";
}

export const SUPPORTED_UI_LANGUAGES: UiLanguageMeta[] = [
  { code: "en", nativeLabel: "English", englishLabel: "English", dir: "ltr" },
  { code: "ar", nativeLabel: "العربية", englishLabel: "Arabic (RTL)", dir: "rtl" },
  { code: "fr", nativeLabel: "Français", englishLabel: "French", dir: "ltr" },
];

export interface TranslationDictionary {
  appName: string;
  navPrayer: string;
  navQuran: string;
  navAdhkar: string;
  navQibla: string;
  navMore: string;
  navCalendar: string;
  navZakat: string;
  navCards: string;
  navMedia: string;
  navFocus: string;
  moreToolsTitle: string;
  calendarLabel: string;
  calendarDesc: string;
  zakatLabel: string;
  zakatDesc: string;
  cardsLabel: string;
  cardsDesc: string;
  mediaLabel: string;
  mediaDesc: string;
  focusLabel: string;
  focusDesc: string;
  settingsTitle: string;
  tabLocation: string;
  tabCalculation: string;
  tabThemeOffsets: string;
  tabAlarms: string;
  tabDataBackup: string;
  languageSection: string;
  languageHelp: string;
  largeTextTitle: string;
  largeTextDesc: string;
  displayTheme: string;
  setupCityTitle: string;
  setupCityAction: string;
  setupCitySkip: string;
  prayerFajr: string;
  prayerSunrise: string;
  prayerDhuhr: string;
  prayerAsr: string;
  prayerMaghrib: string;
  prayerIsha: string;
}

export const UI_DICTIONARIES: Record<UiLanguage, TranslationDictionary> = {
  en: {
    appName: "Noor",
    navPrayer: "Prayer",
    navQuran: "Quran",
    navAdhkar: "Adhkar",
    navQibla: "Qibla",
    navMore: "More",
    navCalendar: "Calendar",
    navZakat: "Zakat",
    navCards: "Studio",
    navMedia: "Media",
    navFocus: "Focus",
    moreToolsTitle: "More Tools & Media",
    calendarLabel: "Hijri Calendar",
    calendarDesc: "Monthly grid & Sunnah fasts",
    zakatLabel: "Zakat & Fitrana",
    zakatDesc: "Nisab, wealth & Fitrana",
    cardsLabel: "Card Studio",
    cardsDesc: "Design & share Ayah posters",
    mediaLabel: "Media Hub",
    mediaDesc: "Lectures, Tafseer & Nasheeds",
    focusLabel: "Ibadah Focus",
    focusDesc: "PIN lock, fasting hours & quiet timer",
    settingsTitle: "Settings & Preferences",
    tabLocation: "Location",
    tabCalculation: "Calculation",
    tabThemeOffsets: "Theme & Offsets",
    tabAlarms: "Alarms",
    tabDataBackup: "Data & Backup",
    languageSection: "App Language & Layout Direction",
    languageHelp: "Translates navigation, prayer names, and Settings. Arabic switches layout to RTL.",
    largeTextTitle: "Senior / Large-Text Mode",
    largeTextDesc: "Increases text size, countdown readability, and button touch targets across the app.",
    displayTheme: "Display Theme",
    setupCityTitle: "Set your local prayer city",
    setupCityAction: "Choose City",
    setupCitySkip: "Skip",
    prayerFajr: "Fajr",
    prayerSunrise: "Sunrise",
    prayerDhuhr: "Dhuhr",
    prayerAsr: "Asr",
    prayerMaghrib: "Maghrib",
    prayerIsha: "Isha",
  },
  ar: {
    appName: "نور",
    navPrayer: "الصلاة",
    navQuran: "القرآن",
    navAdhkar: "الأذكار",
    navQibla: "القبلة",
    navMore: "المزيد",
    navCalendar: "التقويم",
    navZakat: "الزكاة",
    navCards: "البطاقات",
    navMedia: "المرئيات",
    navFocus: "التركيز",
    moreToolsTitle: "أدوات ومكتبة إسلامية",
    calendarLabel: "التقويم الهجري",
    calendarDesc: "التقويم الشهري وصيام السنة",
    zakatLabel: "الزكاة والفطرة",
    zakatDesc: "حساب النصاب وزكاة المال والفطرة",
    cardsLabel: "استوديو البطاقات",
    cardsDesc: "تصميم ومشاركة بطاقات الآيات",
    mediaLabel: "المرئيات والصوتيات",
    mediaDesc: "دروس وتفسير وإذاعة القرآن",
    focusLabel: "وضع العبادة والتركيز",
    focusDesc: "قفل برمز ومؤقت خشوع وأوقات الصيام",
    settingsTitle: "الإعدادات والتفضيلات",
    tabLocation: "الموقع",
    tabCalculation: "الحساب",
    tabThemeOffsets: "المظهر والتعديل",
    tabAlarms: "التنبيهات",
    tabDataBackup: "النسخ الاحتياطي",
    languageSection: "لغة التطبيق واتجاه العرض",
    languageHelp: "يترجم القوائم وأسماء الصلوات والإعدادات، ويحوّل الواجهة إلى اليمين للعربية.",
    largeTextTitle: "وضع الخط الكبير (لكبار السن)",
    largeTextDesc: "يكبّر حجم الخط والعدّاد وأزرار اللمس لراحة القراءة على الهاتف.",
    displayTheme: "مظهر التطبيق",
    setupCityTitle: "اختر مدينتك لمواقيت الصلاة",
    setupCityAction: "اختيار المدينة",
    setupCitySkip: "تخطي",
    prayerFajr: "الفجر",
    prayerSunrise: "الشروق",
    prayerDhuhr: "الظهر",
    prayerAsr: "العصر",
    prayerMaghrib: "المغرب",
    prayerIsha: "العشاء",
  },
  fr: {
    appName: "Noor",
    navPrayer: "Prière",
    navQuran: "Coran",
    navAdhkar: "Adhkar",
    navQibla: "Qibla",
    navMore: "Plus",
    navCalendar: "Calendrier",
    navZakat: "Zakat",
    navCards: "Studio",
    navMedia: "Médias",
    navFocus: "Focus",
    moreToolsTitle: "Outils & Médias",
    calendarLabel: "Calendrier Hégirien",
    calendarDesc: "Vue mensuelle & jeûnes Sunnah",
    zakatLabel: "Zakat & Fitrana",
    zakatDesc: "Nisab, épargne & Fitrana",
    cardsLabel: "Studio de Cartes",
    cardsDesc: "Créer des cartes de versets",
    mediaLabel: "Espace Médias",
    mediaDesc: "Conférences, Tafsir & Radio Coran",
    focusLabel: "Mode Ibadah Focus",
    focusDesc: "Verrou PIN & minuteur de recueillement",
    settingsTitle: "Paramètres & Préférences",
    tabLocation: "Ville",
    tabCalculation: "Calcul",
    tabThemeOffsets: "Thème & Réglages",
    tabAlarms: "Alertes",
    tabDataBackup: "Sauvegarde",
    languageSection: "Langue de l'interface",
    languageHelp: "Traduit la navigation, les prières et les paramètres. L'arabe active le sens droite-gauche.",
    largeTextTitle: "Mode Grand Texte (Accessibilité)",
    largeTextDesc: "Agrandit la taille du texte, le compte à rebours et les zones tactiles.",
    displayTheme: "Thème d'affichage",
    setupCityTitle: "Choisissez votre ville de prière",
    setupCityAction: "Choisir",
    setupCitySkip: "Passer",
    prayerFajr: "Fajr",
    prayerSunrise: "Lever du soleil",
    prayerDhuhr: "Dhuhr",
    prayerAsr: "Asr",
    prayerMaghrib: "Maghrib",
    prayerIsha: "Isha",
  },
};

export function isSupportedUiLanguage(val: string | null | undefined): val is UiLanguage {
  return val === "en" || val === "ar" || val === "fr";
}

export function getTranslations(lang: UiLanguage): TranslationDictionary {
  return UI_DICTIONARIES[lang] || UI_DICTIONARIES.en;
}

export function getLanguageDirection(lang: UiLanguage): "ltr" | "rtl" {
  return lang === "ar" ? "rtl" : "ltr";
}
