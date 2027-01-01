# Noor (نُور) — Muslim Daily Companion

A modern, privacy-first, offline-capable Islamic daily companion web & mobile application built with **Next.js 16**, **React 19**, **Tailwind CSS v4**, **Adhan.js**, and **Capacitor**.

## ✨ Key Features

### 🕌 Prayer Times & Daily Salah Habit Tracker
- **100% Offline Astronomical Calculation** powered by `adhan` (MWL, ISNA, Umm al-Qura, Egyptian, Karachi, Dubai, Qatar, Kuwait, Singapore).
- **Per-Prayer Minute Adjustments (`±30m`)** & **High-Latitude Rules** (*Middle of the Night*, *Seventh of the Night*, *Twilight Angle*).
- **Pillars-Style Daily Salah Habit Tracker**: Log prayers (`On Time`, `Jama'ah`, `Late`, `Qaza`), track your daily `X/5` ring and streak, manage a **Qaza Makeup Counter**, and toggle **Pause Streak (Excused)** mode.
- **Sunnah Times**: Middle of the Night & Last Third of the Night (Tahajjud / Qiyam al-Layl).

### 📖 Holy Quran Reader, Mushaf View, Tajweed & Hifdh Suite
- **Dual Reading Modes & Mobile Bottom Sheets**: Switch between **Verse-by-Verse Study Cards** and **Continuous Mushaf Flowing Page View** (`﴿١﴾`) with a slim 1-row mobile header and thumb-zone settings sheet.
- **Color-Coded Tajweed & Phonetic Transliteration**: Client-side `quran-tajweed` pronunciation rule parser with an interactive rule key, plus optional phonetic transliteration.
- **Persistent Cross-Tab Mini-Player**: Listen to any of **8 World-Renowned Qaris** uninterrupted while checking Prayer Times, Qibla, or Adhkar via the docked Mini-Player, with **Bismillah Pre-Recitation**, **Cross-Surah Auto-Advance**, **Lock-Screen Media Session Controls**, and **Offline Audio Caching**.
- **IndexedDB Offline Surah & Tafsir Storage**: Every opened Surah and *Tafsir Al-Muyassar* commentary is cached in `IndexedDB` without hitting browser `localStorage` size caps.
- **Hifdh Memorization Suite**: **Blur / Hide Text Self-Testing Mode**, **Single-Verse Repeat Loop**, **Ayah-Range Looping**, **Multi-Ayah Bookmarks**, **Daily Ayah Micro-Goal Ring**, and **Interactive Khatmah Planner**.

### 📱 Mobile-First Native Feel, Offline PWA & Data Sovereignty
- **100% Offline-Bootable PWA**: Scope-aware Service Worker (`sw.js`), maskable `192x192` & `512x512` app icons, Apple standalone Home Screen support, and self-hosted `next/font/google` Arabic & UI fonts.
- **Native Touch & Screen Wake Lock**: Zero tap-highlight flash, zero iOS input auto-zoom, instant `onPointerDown` One-Handed Adhkar Focus Deck & **Eyes-Free Fullscreen OLED Tasbih**, and automatic **Screen Wake Lock** while reading or praying.
- **Worship Consistency Heatmap, 4 Themes & Nearby Masjids**: 4-week / 12-week consistency rhythm grid, *Emerald Night*, *OLED Pitch Black*, *Warm Sepia*, and *Serene Daylight* (with optional Sunrise/Maghrib auto-switching), OpenStreetMap **Nearby Masjid Finder**, and **1-Tap JSON Backup & Restore**.

### 📿 Daily Adhkar & Digital Tasbih
- **Hisnul Muslim Categories**: Morning (`أذكار الصباح`), Evening (`أذكار المساء`), After Prayer (`أذكار بعد الصلاة`), and Before Sleep (`أذكار النوم`).
- **Date-Keyed Daily Progress (`YYYY-MM-DD`)**: Automatically resets each new day while maintaining your **Daily Adhkar Streak** and auto-scrolling to the next incomplete Dhikr.
- **Interactive Digital Tasbih** with lifetime and per-preset counters.

### 🧭 Qibla Compass, Hijri Calendar, Zakat & Studio
- **Live Qibla Finder**: Great-circle bearing calculation, live magnetometer sensor integration, and an interactive **Figure-8 Calibration Guide**.
- **Interactive 7-Column Hijri/Gregorian Calendar Grid**: Month navigation, **Moon-Sighting Offset (`-2` to `+2` days)**, **Ayyam al-Beed (White Days 13–15)**, and **Monday/Thursday Sunnah Fast** highlights.
- **Zakat & Fitrana/Fidyah Calculator**: Multi-currency presets, Gold/Silver Nisab thresholds, persistent asset inputs, and **Zakat al-Fitr & Fidyah** tab.
- **Multi-Theme Engine**: *Emerald Night*, *OLED Pitch Black (`#000000`)*, and *Warm Mushaf Sepia*.

---

## 🚀 Getting Started Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📦 Building Static Export

```bash
npm run build
```

Generates a static production export in `./out`.

## Hifdh Recite & Reveal AI Advisory Notice (QML v1.1)

Noor Companion's optional **Offline Quran AI** memorization checker uses the on-device `obadx/muaalem-fastconformer-base-v1` model under the Quran Muaalem License (QML v1.1):

- **English:** "This Quranic Teacher is an artificial-intelligence model that may make mistakes. It is intended for assistance only and must not be relied upon. It is not a replacement for a proficient, authorized teacher, because the Quran is only received through oral transmission (mushafahah)."
- **Arabic:** "هذا المعلّم القرآني نموذج ذكاء اصطناعي قد يخطئ؛ فهو للإعانة فقط ولا يُعتمد عليه، وليس بديلاً عن معلّمٍ مُتقِنٍ مُجاز؛ لأنّ القرآن لا يُؤخذ إلا بالمشافهة."
