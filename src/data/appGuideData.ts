import type { NavTab } from "@/components/BottomNav";

export interface GuideSubsection {
  id: string;
  title: string;
  summary: string;
  howToUse: string;
  note?: string;
}

export interface GuideSection {
  id: string;
  title: string;
  arabicTitle?: string;
  overview: string;
  targetTab?: NavTab;
  opensSettings?: boolean;
  subsections: GuideSubsection[];
}

export const APP_GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "top-bar",
    title: "Top Bar & Quick Controls",
    arabicTitle: "الشريط العلوي",
    overview:
      "Always visible at the top of Noor so you can check your city, Hijri date, theme, screen wake lock, audio mute, Settings, and this guide from anywhere.",
    subsections: [
      {
        id: "city-badge",
        title: "City & Hijri Date Badge",
        summary: "Shows your active city and today's Islamic Hijri date.",
        howToUse: "Tap the city pill to open Settings and switch cities, run GPS, or enter exact coordinates.",
      },
      {
        id: "wake-lock",
        title: "Keep Screen Awake",
        summary: "Prevents your screen from dimming while you read Quran, Adhkar, Qibla, or Focus.",
        howToUse: "On phones, open Settings -> Theme & Offsets -> Keep Screen Awake. On wider screens, you can also tap the phone icon directly in the top bar.",
      },
      {
        id: "theme-cycle",
        title: "Theme Switcher",
        summary: "Cycles through 5 eye-friendly themes: Emerald Night, OLED Black, Warm Dark (Sepia), Light (Daylight), and Warm Light (Parchment).",
        howToUse: "Tap the moon or sun button to step to the next theme.",
      },
      {
        id: "audio-mute",
        title: "Global Athan Audio Mute",
        summary: "Quickly silences scheduled Adhan sounds and stops any active web Adhan immediately.",
        howToUse: "Tap the speaker icon to mute or restore your chosen prayer alert mode.",
      },
      {
        id: "help-and-settings",
        title: "App Guide (?) & Settings Gear",
        summary: "Opens this full offline guide or your full Settings screen.",
        howToUse: "Tap ? anytime you want a walkthrough, or tap the gear to adjust prayer calculations, alarms, and backups.",
      },
    ],
  },
  {
    id: "prayer",
    title: "Prayer Times",
    arabicTitle: "مواقيت الصلاة",
    overview:
      "Offline astronomical prayer timetable calculated on your phone with live countdowns, worship tracking, nearby masjids, and printable monthly schedules.",
    targetTab: "prayer",
    subsections: [
      {
        id: "next-prayer-hero",
        title: "Next Prayer Countdown & Daily Schedule",
        summary: "Displays the upcoming Salah, time remaining, Fajr through Isha, Sunrise, and last-third-of-the-night Sunnah windows.",
        howToUse: "Keep an eye on the highlighted row, or tap Preview Athan to hear your selected Muezzin voice.",
      },
      {
        id: "salah-sunnah-tracker",
        title: "Daily Salah & Optional Sunnah Tracker",
        summary: "Check off your 5 daily prayers plus optional Duha, Rawatib, Witr, and Tahajjud prayers.",
        howToUse: "Tap prayer checkmarks as you finish them; Sunnah tracking can be toggled on or off to keep the home screen tidy.",
      },
      {
        id: "worship-heatmap",
        title: "Worship Consistency Heatmap",
        summary: "Visual grid summarizing your prayer streaks and daily completion across recent weeks.",
        howToUse: "Glance at shaded squares to spot consistent streaks or days you missed.",
      },
      {
        id: "monthly-timetable",
        title: "Monthly Timetable & CSV Export",
        summary: "Full offline calendar of prayer times for the whole month.",
        howToUse: "Open Monthly Timetable to check future days or export a CSV file for sharing or printing.",
      },
      {
        id: "nearby-masjids",
        title: "Nearby Masjids & Home Masjid Iqamah",
        summary: "Locate nearby mosques around your coordinates and pin your home masjid's Iqamah offsets.",
        howToUse: "Open Nearby Masjids while online to search, and save your local masjid times for quick viewing.",
      },
      {
        id: "home-screen-widget",
        title: "Android Home Screen Prayer Widget",
        summary:
          "Offline 4x2 resizable Android home-screen card displaying your active city, today's Hijri date, all 5 daily Salah times with the upcoming prayer highlighted, a live second-by-second countdown, and a 1-tap Adhan On / Muted pill.",
        howToUse:
          "On Android, tap Home Widget on the Prayer Times screen (or Add Widget under Settings -> Notifications) and confirm the system prompt. You can also long-press any empty space on your phone's Home Screen, tap Widgets, and drag Noor Prayer Times onto your screen. Long-press the placed widget anytime to resize it horizontally or vertically. Tap Adhan On / Muted on the widget to silence or restore Adhan calls immediately without opening Noor, or tap anywhere else on the card to open Noor.",
        note:
          "Noor pre-syncs 7 full days of your exact calculation method, Madhab, local mosque minute offsets, and Hijri moon-sighting adjustments into the widget, and uses Android's built-in launcher timer for zero background battery drain.",
      },
    ],
  },
  {
    id: "quran",
    title: "Quran Reader & Study Suite",
    arabicTitle: "القرآن الكريم",
    overview:
      "Complete 114-Surah reader with Tajweed coloring, Tafsir, Word-by-Word audio, Hifdh blur training, private notes, 30-day Khatmah planning, and sleep-timed recitation.",
    targetTab: "quran",
    subsections: [
      {
        id: "continue-khatmah",
        title: "Continue Reading & 30-Day Khatmah Planner",
        summary: "Saves your last read ayah and lets you track completed Juz and Surahs toward a full Quran completion.",
        howToUse: "Tap the resume banner to jump back immediately, or open Khatmah to tick off finished Juz.",
      },
      {
        id: "surah-verse-search",
        title: "Built-In 114-Surah Offline Text & Full-Text Verse Search",
        summary: "All 114 Surahs (6,236 verses of Arabic Uthmani, Saheeh International English, and Madani Mushaf pages 1 to 604) ship built-in offline. Search instantly by Surah name, reference (such as 2:255), Arabic text (ignoring diacritics), or English words.",
        howToUse: "Open any Surah immediately without internet, or switch between Surahs and Verses search modes right above the reader list.",
      },
      {
        id: "script-fonts-tajweed",
        title: "Script Modes, Fonts, Size & Reader Settings",
        summary: "Choose Uthmani, Simple, or color-coded Tajweed script, pick Arabic fonts, adjust text size, and toggle line-by-line displays.",
        howToUse: "Open Reader Settings inside any Surah to customize readability. Two-finger pinch zoom also works across Noor.",
      },
      {
        id: "word-by-word",
        title: "Word-by-Word Meaning & Audio",
        summary: "Breaks each ayah into clickable words with English meanings and pronunciation audio.",
        howToUse: "Enable Word-by-Word in Reader Settings and tap any Arabic word to inspect and listen.",
      },
      {
        id: "tafsir-and-notes",
        title: "Tafsir, Bookmark Folders & Private Notes",
        summary: "Read scholarly English Tafsir explanations alongside verses, organize bookmarks into folders, and save personal reflections locally.",
        howToUse: "Tap the Tafsir, bookmark, or note icon on any ayah. Notes stay private on your device and export with JSON backups.",
      },
      {
        id: "hifdh-autoscroll",
        title: "Hifdh Blur Self-Test & Hands-Free Auto-Scroll",
        summary: "Blurs ayahs so you can test memorization by tapping to reveal, and scrolls smoothly at your chosen speed while reciting.",
        howToUse: "Turn on Hifdh Blur to hide verses during revision, or start Auto-Scroll for hands-free reading.",
      },
      {
        id: "hifdh-recite-reveal",
        title: "Hifdh Recite & Reveal (Live Word & Vowel-Ending Checker)",
        summary:
          "Hides verses on screen and writes each Uthmani word live as you recite from memory, highlighting wrong words, skipped words, and vowel-ending (harakat) slips.",
        howToUse:
          "Open any Surah and tap 'Recite from Memory (Hifdh Checker)' (or Options -> Hifdh Tools). Choose Instant Mode (0 MB, word-level check via device speech) or Offline Quran AI (~126 MB one-time download for 100% offline word + vowel-ending checking). Tap any highlighted word to see what was heard and jump straight into looping that Ayah.",
        note:
          "AI Teacher Notice (QML v1.1): This Quranic Teacher is an artificial-intelligence model that may make mistakes. It is intended for assistance only and must not be relied upon. It is not a replacement for a proficient, authorized teacher, because the Quran is only received through oral transmission (mushafahah). | هذا المعلّم القرآني نموذج ذكاء اصطناعي قد يخطئ؛ فهو للإعانة فقط ولا يُعتمد عليه، وليس بديلاً عن معلّمٍ مُتقِنٍ مُجاز؛ لأنّ القرآن لا يُؤخذ إلا بالمشافهة.",
      },
      {
        id: "audio-sleep-timer",
        title: "Recitation Bar, Mini Player & Sleep Timer",
        summary: "Plays continuous Surah or ayah audio across tabs and locked screens with a gentle 6-second fade-out sleep timer.",
        howToUse: "Pick a reciter, press Play, and tap the Sleep Timer button to pick 10m to 60m, custom 1 to 180m, End of Current Surah, or End of Quran (Surah 114).",
        note: "On Android, background playback shows lock-screen media controls so Quran continues when the screen turns off.",
      },
    ],
  },
  {
    id: "adhkar",
    title: "Adhkar & Digital Tasbih",
    arabicTitle: "الأذكار والمسبحة",
    overview:
      "Curated daily remembrances with transliterations, the full 132-chapter Hisn al-Muslim library, and a customizable digital Tasbih counter.",
    targetTab: "adhkar",
    subsections: [
      {
        id: "curated-adhkar",
        title: "Curated Daily Adhkar, Human Sheikh & Neural Voices & Stop Button",
        summary:
          "12 categories covering Morning, Evening, After Salah, Sleep, and 8 daily situations with Arabic, English transliteration, translation, source reference, Not-Read-Aloud vs Read-Aloud modes, 8 real human Sheikh reciters (Hamad Al-Durayhim Studio per-Dua, Mishary Alafasy, Fares Abbad, Salman Al-Utaybi, Nasser Al-Qatami, Maher Al-Muaiqly, Muhammad Jibreel, Hani Ar-Rifai), distinct male and female neural Arabic speakers, Arabic + English Meaning dual voice, English male/female narrators, installed phone voices, 8 Quranic Qari voices, 1-tap Preview, Save Offline, and a dedicated Stop button.",
        howToUse:
          "Select Morning, Evening, or any category pill, pick your preferred Dua Voice (or Full Sheikh reciter) and tap Preview to audition it. Tap Play Full Sheikh or Read All, use Save Offline to store human audio for zero-data playback, and press the red Stop button anytime to silence playback.",
      },
      {
        id: "hisn-library",
        title: "Full Hisn al-Muslim Library (132 Chapters with Audio)",
        summary:
          "Complete offline text library of 132 chapters and 267 adhkar from Fortress of the Muslim, now paired with per-supplication Listen buttons in your chosen human Sheikh or spoken voice.",
        howToUse:
          "Switch to the Library tab, pick or preview your preferred Library Voice at the top, search any chapter in English or Arabic, and tap Listen on any supplication.",
        note: "The Library dataset contains Arabic and English wording; curated categories keep transliterations and hadith references.",
      },
      {
        id: "digital-tasbih",
        title: "Digital Tasbih & Custom Presets",
        summary: "Tactile counter tracking per-phrase repeats and your lifetime dhikr count.",
        howToUse: "Pick a built-in dhikr or tap Add Custom to create your own phrase, Arabic line, and target count (for example 33 or 100).",
      },
    ],
  },
  {
    id: "qibla",
    title: "Qibla Compass & Solar Guide",
    arabicTitle: "اتجاه القبلة",
    overview:
      "Finds the exact bearing and distance to the Kaaba in Makkah from your active coordinates using both your phone compass and the sun.",
    targetTab: "qibla",
    subsections: [
      {
        id: "live-compass",
        title: "Live Magnetic Compass",
        summary: "Rotates with your device heading sensor to point toward Makkah and highlights when you are aligned.",
        howToUse: "Hold your phone flat and move it in a figure-8 if the reading feels off or near metal objects.",
        note: "Some browsers and older phones omit compass sensors; use the Solar Qibla guide right below as an accurate backup.",
      },
      {
        id: "solar-qibla",
        title: "Compass-Free Solar Qibla Guidance",
        summary: "Calculates the sun's current azimuth offline and tells you how many degrees left or right of the sun to face.",
        howToUse: "Look outdoors at the sun's position and follow the angle offset shown on screen.",
      },
    ],
  },
  {
    id: "zakat",
    title: "Zakat, Fitrana & Payout Tracker",
    arabicTitle: "الزكاة",
    overview:
      "Offline Islamic wealth calculator supporting Gold and Silver Nisab standards, multi-karat jewelry, partial payouts, and Ramadan obligations.",
    targetTab: "zakat",
    subsections: [
      {
        id: "nisab-wealth",
        title: "Currency Presets & Gold/Silver Nisab",
        summary: "Supports NGN, USD, GBP, EUR, SAR, PKR, INR, and more with editable gold and silver prices per gram.",
        howToUse: "Choose your currency, pick Gold or Silver Nisab, and enter cash, investments, business assets, and debts owed.",
      },
      {
        id: "karat-gold",
        title: "Multi-Karat Gold Calculator",
        summary: "Converts 24K, 22K, 21K, and 18K jewelry weights into pure gold grams automatically.",
        howToUse: "Enter your jewelry weights by karat so Noor includes only pure gold value in your Nisab check.",
      },
      {
        id: "fitrana-fidyah",
        title: "Zakat al-Fitr (Fitrana) & Fidyah",
        summary: "Quickly computes household Fitrana per person and missed-fast Fidyah obligations.",
        howToUse: "Adjust local food cost per person and household count to see totals alongside annual Zakat.",
      },
      {
        id: "hawl-payouts",
        title: "Hawl Date & Partial Payout History",
        summary: "Logs your annual Hawl anniversary and tracks partial Zakat payments you have already distributed.",
        howToUse: "Record recipient, amount, and note as you pay throughout the year to watch remaining Zakat drop to zero.",
      },
    ],
  },
  {
    id: "calendar",
    title: "Hijri Calendar & Fasting Tracker",
    arabicTitle: "التقويم الهجري",
    overview:
      "Monthly Islamic calendar with moon-sighting offset, key annual dates, date conversion, .ics export, and unified fasting/Qaza tracking.",
    targetTab: "calendar",
    subsections: [
      {
        id: "hijri-events",
        title: "Monthly Grid & Upcoming Islamic Events",
        summary: "Shows Hijri and Gregorian dates side by side with reminders for Ramadan, Ashura, Arafah, and both Eids.",
        howToUse: "Tap any moon-sighting adjustment in Settings if your local council differs by 1 to 2 days.",
      },
      {
        id: "fasting-qaza",
        title: "Fasting & Qaza Tracker",
        summary:
          "Tags daily fasts as Ramadan, Sunnah (Mon/Thu, White Days), Shawwal, or Qaza make-up fasts with short personal notes and live Imsak (-10m) and Iftar countdowns.",
        howToUse:
          "Set your Qaza owed target, tap a date tag when you fast, and watch remaining make-up days update automatically.",
      },
      {
        id: "suhoor-sunnah-alarms",
        title: "Pre-Fajr Suhoor Wake-Up & Sunnah Fasting Alarms",
        summary:
          "Wakes you before Fajr (20m, 30m, 45m, or 60m lead time) with a gentle wake-up chime loop and a full-screen red STOP SUHOOR ALARM button, plus optional evening reminders (35m after Maghrib) on the night before Mondays, Thursdays, White Days (13th, 14th, 15th Hijri), Arafah (9 Dhul-Hijjah), and Ashura (9 & 10 Muharram).",
        howToUse:
          "Toggle Pre-Fajr Suhoor Alarm or Sunnah Fasting Night-Before Reminders directly inside the Fasting card (or under Settings -> Notifications). Choose Fasting Days Only (rings automatically on Ramadan days, enabled Sunnah fast days, and any date you pre-tagged in Fasting Tracker) or Every Morning (daily pre-Fajr Suhoor / Tahajjud wake-up), pick Wake-Up Alarm + Stop Button or Silent Notification Only, and tap Test Suhoor (10s) to preview.",
        note:
          "Suhoor uses a distinct gentle chime loop so a sleepy person never confuses an early Suhoor wake-up with Fajr entry. Noor also enforces Sunni fiqh rules by automatically skipping voluntary fasting alarms on Eid al-Fitr (1 Shawwal), Eid al-Adha (10 Dhul-Hijjah), and the Days of Tashreeq (11, 12, and 13 Dhul-Hijjah).",
      },
      {
        id: "date-converter",
        title: "Gregorian <-> Hijri Date Converter",
        summary: "Two-way offline converter for checking Islamic birthdays, contracts, or historical dates.",
        howToUse: "Switch between Gregorian-to-Hijri and Hijri-to-Gregorian, then enter any date.",
      },
      {
        id: "ics-export",
        title: "Calendar (.ics) Export",
        summary: "Exports major Islamic dates so they appear inside Google Calendar, Apple Calendar, or Outlook.",
        howToUse: "Tap Export .ics and open the downloaded file with your calendar app.",
      },
    ],
  },
  {
    id: "cards",
    title: "Dawah Card & Meme Studio",
    arabicTitle: "مصمم البطاقات",
    overview:
      "Create shareable Quran ayah posters and clean Islamic reminder graphics with Arabic calligraphy fonts, stickers, and instant PNG download.",
    targetTab: "cards",
    subsections: [
      {
        id: "templates-fonts",
        title: "Visual Templates & Arabic Fonts",
        summary: "Pick background themes, layouts (card, quote, meme top/bottom), Arabic fonts, and outline colors.",
        howToUse: "Choose a layout and template, or jump directly from any ayah inside the Quran Reader.",
      },
      {
        id: "stickers-suggestions",
        title: "Stickers & Quick Reminder Suggestions",
        summary: "Adds clean Islamic stickers and non-repeating prompt suggestions when you need wording ideas.",
        howToUse: "Tap Shuffle for fresh captions and position stickers in corners or center.",
      },
      {
        id: "export-share",
        title: "PNG Download & Share",
        summary: "Renders crisp high-resolution images completely offline right on your device.",
        howToUse: "Tap Download or Share to post directly to WhatsApp, Instagram, X, or family groups.",
      },
    ],
  },
  {
    id: "media",
    title: "Islamic Media Hub",
    arabicTitle: "المكتبة الصوتية والمرئية",
    overview:
      "Curated lectures, Tafseer, full 114-Surah offline Quran MP3s, Nigerian and global Sunni scholar directories, live RSS feeds, and playable in-app search.",
    targetTab: "media",
    subsections: [
      {
        id: "unified-search",
        title: "Unified Search & 5-Source In-App Playable Results",
        summary: "One search bar finds matching local lectures, 114 Quran Surahs, Radio, Reciters, and live playable media across 5 open zero-key sources.",
        howToUse: "Type a scholar or topic and press Enter (or tap Find Playable Lectures). Results load from YouTube Official RSS, Apple Podcasts MP3, Internet Archive MP3/MP4, and Dailymotion and play right inside Noor.",
        note: "Closed platforms (TikTok, Facebook, Mixlr, Instagram, X, Telegram, Audiomack, SoundCloud, Spotify) stay tucked under More Sites as safe external links because they do not offer open keyless search APIs.",
      },
      {
        id: "quran-mp3-library",
        title: "Full 114-Surah MP3 Library, Juz 30 & Sleep Timer",
        summary: "Stream or download all 114 Surahs or Juz 30 in one batch across selectable reciters, with locked-screen audio controls.",
        howToUse: "Pick a reciter, tap Play for streaming, tap Download to save offline, or set the Sleep Timer (10m to 60m, custom, End of Surah, or End of Quran).",
      },
      {
        id: "scholars-picker",
        title: "Sunni Scholar Directory (Nigeria First, Open-Ended)",
        summary: "Pin from 40 listed Nigerian and global Sunni scholars or add unlimited custom trusted Sunni scholars.",
        howToUse: "Tap any scholar chip to filter and fetch playable lectures, or open Pick / Add Scholars to customize your strip and tap Play next to any scholar.",
      },
      {
        id: "live-rss-feeds",
        title: "Live Official Scholar Feeds (YouTube RSS)",
        summary: "Pulls the latest uploads from 10 allowlisted Nigerian and global Sunni channels via Noor's Cloudflare Worker proxy with local caching.",
        howToUse: "Tap Load Live Feeds and switch between NG Sunni, Global, or All (10).",
      },
      {
        id: "my-library-embeds",
        title: "My Library, Smart Link Embeds & Series View",
        summary: "Save discovered lectures permanently, track watched videos, group by series, and paste single post links to embed directly inside Noor.",
        howToUse: "Open Add Media and paste any HTTPS link from YouTube, Dailymotion, TikTok, Facebook video, Mixlr channel, SoundCloud track, or direct MP3/MP4.",
      },
      {
        id: "focus-listen-recent",
        title: "Recently Played & Focus Listen Mode",
        summary: "Quickly resume recent audio/video and dim video visuals inside the player for distraction-free listening.",
        howToUse: "Tap Focus Listen inside the modal player. For locked-screen playback, choose direct Podcast MP3, Archive MP3, or Quran MP3 streams (YouTube pauses embeds when the screen locks).",
      },
    ],
  },
  {
    id: "focus",
    title: "Ibadah Focus & App Lock",
    arabicTitle: "التركيز والعبادة",
    overview:
      "Distraction-free worship timer with rotating Quranic reminders, optional PIN protection, fasting-hours schedule, and native Android OS app blocking.",
    targetTab: "focus",
    subsections: [
      {
        id: "focus-timer",
        title: "Full-Screen Worship Sanctuary & Ambient Audio",
        summary: "Runs 15m to 120m sessions with circular progress, Wake Lock, rotating Quran/hadith reminders, and offline Pure Silence, Soft Rain, or 5-minute Dhikr Chime.",
        howToUse: "Pick a duration and ambient sound, then tap Begin Ibadah Focus. Completed minutes add to your running totals automatically.",
      },
      {
        id: "android-guard",
        title: "Android App Blocking Guard",
        summary: "Shows a calm full-screen Noor reminder shield whenever you open selected distracting apps (including Lite variants like Facebook Lite and WhatsApp Business) during an active session.",
        howToUse: "On Android, grant Usage Access and Display Over Apps inside the Focus tab, leave Auto-start checked, and start a session (or tap Start Guard Now). Settings, calls, SMS, and your Home screen are never blocked.",
        note: "On iPhone and web browsers, Noor runs the full-screen PIN-locked timer; pair with Apple's built-in Focus Mode or Screen Time for OS-level app blocking.",
      },
      {
        id: "pin-lock",
        title: "4-to-6 Digit PIN Lock",
        summary: "Prevents quitting an active session or stopping the Android app guard impulsively. Stored locally as a salted SHA-256 hash.",
        howToUse: "Tap Enable PIN Lock and enter a 4 to 6 digit code you will remember.",
      },
      {
        id: "schedules-apps",
        title: "Focus Schedule Presets & Distracting Apps List",
        summary: "Tracks whether you are inside your chosen window (Fajr-to-Maghrib Fasting Hours, All Day, Weekends, or Custom) and lets you pick apps or custom Android package names.",
        howToUse: "Tap preset apps to toggle them, or enter a custom app name or package ID (like com.reddit.frontpage).",
      },
    ],
  },
  {
    id: "settings",
    title: "Settings & Alarms",
    arabicTitle: "الإعدادات",
    overview:
      "Controls your exact location, calculation authority, themes, font sizing, 3-mode Adhan alerts, dedicated Fajr Adhan, and local backups.",
    opensSettings: true,
    subsections: [
      {
        id: "settings-location",
        title: "Location (Preset, Search, Exact GPS & Coordinates)",
        summary: "Supports offline world cities, live high-accuracy GPS, online place search, manual decimal/DMS/Google Maps coordinates, and saved locations.",
        howToUse: "Use Use Current GPS outdoors or paste exact coordinates for precise Salah and Qibla calculations. Prayer alarms reschedule automatically when location changes.",
      },
      {
        id: "settings-calculation",
        title: "Calculation Method, Madhab & High Latitude",
        summary: "Choose Muslim World League, ISNA, Egyptian, Umm al-Qura, Karachi, Dubai, and more, plus Shafi/Standard or Hanafi Asr.",
        howToUse: "Match the authority followed by your local masjid.",
      },
      {
        id: "settings-adjustments",
        title: "Theme, Language, Large Text & Minute Offsets",
        summary: "Switch English/Arabic (RTL)/French, enable Large Text mode, adjust per-prayer minute offsets, and apply Hijri moon-sighting offsets.",
        howToUse: "Fine-tune individual prayers by a few minutes to match your mosque timetable exactly.",
      },
      {
        id: "settings-notifications",
        title: "Per-Prayer Alert Modes, 11-Voice Muezzin Library, Multi-Voice Adhkar & Stop Controls",
        summary:
          "Pick between 1. Notification Only, 2. Interruptible Adhan (Notification volume, yields to calls/audio, swipe-dismissible), and 3. Full Uninterruptible (loud Alarm volume, full-screen Stop Adhan screen). Choose either one global mode for all 5 prayers or a different alert mode for each individual prayer (with a 1-tap Workday Smart Preset). Includes 5 built-in offline Adhan options (Makkah, Madinah, Classic, 10s Short Takbir, Gentle Chime), 6 extended offline-cacheable Muezzins (Alafasy, Ali Mulla, Madinah Surayhi, Nasser Al-Qatami, Egypt Harak, Al-Aqsa Qazzaz), 3 Dedicated Fajr Adhan choices (Malmö Mosque built-in offline, Makkah Haramain Fajr, and Alafasy Fajr), 15 Morning/Evening Adhkar voice options (8 Human Sheikhs + neural Arabic/English speakers + installed phone voices), Pre-Fajr Suhoor wake-up alarms, Night-Before Sunnah fasting reminders, and Android Home Screen Widget pinning.",
        howToUse:
          "Choose Same for all 5 prayers or Choose per prayer (or tap Apply Workday Preset), pick your Muezzin and Dedicated Fajr Adhan with optional Save Offline caching, set Morning and Evening Adhkar Read-Aloud preferences, and run the 10-second Test buttons to preview.",
        note:
          "On Android phones like Infinix, Tecno, Xiaomi, and Samsung, set Noor's Battery setting to Unrestricted. You can silence any active Adhan, Suhoor alarm, or Morning/Evening Adhkar call from the lockscreen Stop button, heads-up banner, in-app red Stop bar, Home Screen Widget Mute pill, or either Volume key.",
      },
      {
        id: "settings-backup",
        title: "Data & Portable JSON Backup",
        summary:
          "Exports and restores all your Noor settings, bookmarks, private notes, Salah streaks, fasting logs, Zakat history, and saved scholar library locally with no cloud account required.",
        howToUse:
          "Open Settings -> Data & Backup and tap Download Backup (.json) or Share Backup to Cloud before switching phones, then tap Import on your new device.",
      },
      {
        id: "settings-updates",
        title: "In-App Update Checker & Sharing Signed Release APKs",
        summary:
          "Checks Noor's official GitHub Releases page for newer signed Android APK versions (v1.1.0+) and gives you a 1-tap share link for family and friends.",
        howToUse:
          "Open Settings -> Data & Backup and tap Check for Update under Noor Companion Updates. When a newer release is published, tap Download Update APK to install it directly on top of your existing app, or tap Copy APK Link anytime to share Noor on WhatsApp or Telegram.",
        note:
          "If another phone previously installed an older v1.0.0-debug preview APK, export a JSON backup once, uninstall the old debug preview, install the signed v1.1.0+ Release APK, and import the backup. Every future v1.1.0+ release upgrades directly in place without uninstalling.",
      },
    ],
  },
];

export function filterGuideSections(
  sections: GuideSection[],
  rawQuery: string
): GuideSection[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return sections;
  const out: GuideSection[] = [];
  for (const section of sections) {
    const sectionMatches =
      section.title.toLowerCase().includes(q) ||
      section.overview.toLowerCase().includes(q) ||
      (section.arabicTitle || "").includes(q);
    const matchingSubs = section.subsections.filter(
      (sub) =>
        sub.title.toLowerCase().includes(q) ||
        sub.summary.toLowerCase().includes(q) ||
        sub.howToUse.toLowerCase().includes(q) ||
        (sub.note || "").toLowerCase().includes(q)
    );
    if (sectionMatches) {
      out.push(section);
    } else if (matchingSubs.length > 0) {
      out.push({ ...section, subsections: matchingSubs });
    }
  }
  return out;
}
