# Session State & Project Handoff (`SESSION_STATE.md`)

**Date:** 2027-01-01  
**Project:** Noor Companion (`muslim-companion`)  
**Location:** `C:\Users\HP\.gemini\antigravity\scratch\muslim-companion`  
**Current State:** `v1.1.0+` Dual-Engine Live Hifdh Recite & Reveal (0 MB Instant Mode + Offline Quran AI Word & Vowel-Ending Checker), 11-Voice Muezzin Library & Per-Prayer Alert Modes, Live on Cloudflare Workers (`noor.ibnthani2018.workers.dev`) + GitHub Pages  

---

## 1. Executive Summary

The **Noor Companion** app is an all-in-one digital companion for daily Islamic life. It integrates astronomical prayer schedules, Pillars-style Salah accountability & Qaza tracking, Qibla compass with Figure-8 calibration, Quran recitation (with both Verse Cards and continuous Mushaf Page View, Hifdh self-test blur, range looping, and Tafsir), daily auto-resetting Adhkar with streak tracking & haptic Tasbih, Zakat al-Mal & Fitrana/Fidyah calculations, interactive 7-column monthly Hijri calendar, and Islamic Card Studio into a unified, responsive, ad-free application.

---

## 2. Completed Modules & Features (Including Phases 1–3)

| Module | Core Features | Status |
| :--- | :--- | :--- |
| **Prayer Times, Salah Habit Tracker & Fasting** | 100% offline client-side calculation using `adhan`. Supports 9 calculation authorities, Shafi/Hanafi Asr juristic methods, High-Latitude rules (`MiddleOfTheNight`, `SeventhOfTheNight`, `TwilightAngle`), and per-prayer minute offsets (`±30m`). Includes isolated 1Hz countdown, **Pillars-style 5-Prayer Habit Tracker** (`On Time`, `Jama'ah`, `Late`, `Qaza`), daily `X/5` ring, streak counter, **Qaza Makeup Counter**, **Pause Streak (Excused)** toggle, Duha/Midnight/Tahajjud Sunnah times, and Ramadan/Sunnah Fasting tracker with exact Imsak (-10m) & Iftar countdowns. | Complete |
| **Holy Quran Reader (Mushaf, Hifdh & Tafsir)** | 114 Surah index with search, Meccan/Medinan filter, **Juz 1–30 filter**, and **Quick-Access Surah Pills** (*Ayat al-Kursi*, *Al-Kahf*, *Ya-Sin*, *Ar-Rahman*, *Al-Waqi'ah*, *Al-Mulk*). Persists all fetched Surah texts in `localStorage` for **100% offline reading**. Features **Verse-by-Verse Cards** vs. **Mushaf Flowing Page View** (`﴿١﴾`), **Hifdh Blur Self-Test Mode**, **Ayah-Range Looper (`From X to Y`)**, single-verse repeat loop, exact `{ surah, ayah }` **Continue Reading** banner, multi-ayah bookmarks, 1-tap Copy Ayah, expandable **Tafsir Al-Muyassar** commentary drawer, and customizable **Khatmah Planner** (`10`, `15`, `30`, `60` days). | Complete |
| **Synchronized Audio & Offline Cache** | Deterministic verse-by-verse recitation across 11 Qaris with opening Bismillah (Ayah 0) support, mid-recitation Qari switching, cross-Surah auto-advance, Web Media Session API lockscreen controls, Browser Cache Storage API offline downloader (`noor-quran-audio-v1`), and automatic Blob URL memory revocation (`URL.revokeObjectURL`). | Complete |
| **Adhkar & Digital Tasbih** | Authentic Morning, Evening, After-Salah, and **Before Sleep (أذكار النوم)** supplications keyed by `YYYY-MM-DD` (`noor_adhkar_daily_v2`) so counts auto-reset daily while tracking a **Daily Adhkar Streak**. Includes category progress bar, auto-scroll to next incomplete Dhikr upon completion, reusable Web Audio click synthesis, and persistent per-preset & lifetime Tasbih counts. | Complete |
| **Qibla Compass** | Great-circle forward azimuth calculation to the Kaaba (`21.4225° N, 39.8262° E`), live device orientation sensor support, manual 360° simulator slider, haptic alignment feedback, and interactive **Figure-8 Magnetometer Calibration Modal**. | Complete |
| **Zakat al-Mal & Fitrana/Fidyah Calculator** | Persistent `localStorage` asset state (`noor_zakat_state`), currency-aware Gold/Silver spot price defaults across 9 currencies, 2.5% Zakat al-Mal calculation, and a dedicated **Zakat al-Fitr (Fitrana) & Fidyah** calculator tab. | Complete |
| **Interactive Hijri Calendar** | Umm al-Qura lunar calendar with **Interactive 7-Column Monthly Hijri/Gregorian Grid**, month navigation, **Moon-Sighting Offset (`-2` to `+2` days)**, White Days (`13–15`) & Monday/Thursday Sunnah fast markers, and Islamic holiday badges. | Complete |
| **Islamic Card Studio & Multi-Theme Engine** | High-resolution 1080×1080 & 1080×1920 HTML5 Canvas card generator with `Outfit` typography, **5 Arabic Calligraphy Styles**, and automatic vertical overflow font scaling (`contentMaxHeight`). Global **Multi-Theme Engine** supporting **Emerald Dark**, **OLED Pitch Black**, and **Warm Sepia**. | Complete |

---

## 3. Architectural Decisions (Index of ADRs)

All decisions are detailed in [`decisions.md`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/decisions.md):
- **[DEC-001]** through **[DEC-018]**: Core architecture, offline prayer/Qibla, multi-reciter Quran, typography customizer, synchronized audio, Cache Storage API offline audio, cross-surah flow, and opening Bismillah recitation.
- **[DEC-019]**: 3-Phase Architectural, Worship Habit & Quran Mushaf/Hifdh Upgrade (2026-10-16).
- **[DEC-020]**: Phases 4-6 Mobile-First Native Shell, Offline App-Shell PWA, Persistent Audio Dock, Color-Coded Tajweed & Data Sovereignty (2026-12-14).
- **[DEC-021]** through **[DEC-059]**: Phases 7-9 Daily Worship Core, Deep Quran Suite, Built-In 114-Surah (`6,236`-Verse) Offline Corpus, 3-Mode Adhan + Full-Screen Stop UI, Morning/Evening Adhkar Read-Aloud & 4 Alternate Voices, Ibadah Focus Android App Guard, and 5-Source Playable Sunni Scholar Media Hub (2026-12-24).
- **[DEC-060]** through **[DEC-062]**: `v1.1.0` Offline Android Home Screen Prayer Widget, Pre-Fajr Suhoor & Sunni-Fiqh-Aware Sunnah Fasting Alarms, External Production Release Keystore Signing, and Keyless GitHub Release Update Checker (2026-12-24).
- **[DEC-063]**: Deferred `v1.2.0` / `v1.3.0` Feature Roadmap stored in [`ROADMAP.md`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/ROADMAP.md) (Mosque Auto-Silence DND, Hausa & Yoruba Offline Quran Packs, Jumu'ah Sunnah Card, Offline 40 Hadith Nawawi & Riyad as-Salihin, 99 Names of Allah, and iOS Physical Build Pass).
- **[DEC-064]**: Multi-Voice Adhkar Engine: 8 Human Sheikh Reciters, Per-Dua Studio Audio Across All 132 Hisn al-Muslim Chapters (`267` supplications), Distinct Male/Female Neural Speaker Unlocks, Bilingual Arabic+English Mode, Live Installed Device Voice Picker, 1-Tap Preview, and Offline Sheikh Caching (2026-12-30).
- **[DEC-065]**: Expanded 11-Voice Muezzin Adhan Library (5 Built-In Offline Including 10.5s Short Takbir + 6 Extended Archive.org Muezzins + 3 Dedicated Fajr Adhan Voices), Optional Per-Prayer Alert Modes (`Same for all 5` vs `Choose per prayer` + Workday Smart Preset), and Full-App Cloudflare Workers Static Assets Deployment (`https://noor.ibnthani2018.workers.dev` via `cf deploy ./out`) (2026-12-30).
- **[DEC-066]**: Dual-Engine Live Hifdh Recite & Reveal Mode (`QuranHifdhRecitePanel.tsx`, `hifdhAlignment.ts`, `hifdhSpeechEngine.ts`, `muaalemOfflineEngine.ts`): user-selectable 0 MB Instant Mode (Capacitor SpeechRecognition + Web Speech API `ar-SA` word-level reveal) or Offline Quran AI (~126 MB one-time on-device `obadx/muaalem-fastconformer-base-v1` LiteRT streaming model checking both words and vowel endings / harakat with Quranic Waqf tolerance and QML v1.1 bilingual AI notices) (2027-01-01).
- **[DEC-067]**: Guided 6-Step Spotlight App Walkthrough (`AppWalkthroughTour.tsx`, `walkthroughSteps.ts`) wired into first-run onboarding handoff, `?` App Guide, and Settings, plus a 3-step Hifdh Recite & Reveal mini-guide (`How it works`) (2027-01-01).
