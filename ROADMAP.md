# Noor Companion Future Updates Plan & Feature Explainer (`ROADMAP.md`)

**Recorded:** 2026-12-24  
**Baseline Release:** `v1.1.0` (`main` @ `bb58715`)  
**Status:** Detailed User & Engineering Plan for `v1.1.0` (Shipped) and `v1.2.0` / `v1.3.0` (Planned)

This document serves two purposes:
1. **Plain-Language Explainer of `v1.1.0` Features** (matching the built-in offline `?` App Guide inside Noor).
2. **Detailed Plain-Language & Technical Blueprint for Undone / Planned Features** (`v1.2.0` and `v1.3.0`), so future work can pick up any item immediately without losing context.

---

## Part 1: Detailed Explainer of What Shipped in `v1.1.0`

### 1. Android Home Screen Prayer Widget (`[DEC-060]`)
- **What it does in plain words:** Places a dark emerald card directly on your Android phone's home screen showing your city, today's Islamic Hijri date, all 5 daily prayer times (with the upcoming prayer highlighted), a live countdown clock ticking down to the second, and an **Adhan On / Muted** button.
- **How to use it:**
  1. Tap **Home Widget** on Noor's Prayer Times screen (or **Add Widget** in **Settings -> Notifications**), or long-press an empty spot on your Android home screen, tap **Widgets**, and drag **Noor Prayer Times** onto your home screen.
  2. Long-press the widget anytime to resize it wider or taller (`4x2` default).
  3. Tap **Adhan On / Muted** on the top-right corner of the widget to silence or unmute scheduled Adhan audio in 1 tap (this also stops a currently ringing Adhan and syncs with Noor's top-bar speaker button).
  4. Tap anywhere else on the widget card to open Noor.
- **How it protects battery & accuracy:** Noor pre-calculates 7 full days of your exact calculation authority, Madhab, local mosque minute adjustments, and Hijri moon-sighting offset into offline storage, while Android's own home-screen launcher renders the `<Chronometer>` countdown with zero background CPU drain.

### 2. Pre-Fajr Suhoor Wake-Up & Sunnah Fasting Alarms (`[DEC-061]`)
- **What it does in plain words:** Wakes you up before Fajr to eat Suhoor (or pray Tahajjud) with a dedicated wake-up chime and giant red **STOP SUHOOR ALARM** button, and reminds you after Maghrib on evenings before recommended Sunnah fast days.
- **How to use it:**
  1. Open either the **Fasting** card (under Prayer Times or Hijri Calendar) or **Settings -> Notifications -> Pre-Fajr Suhoor & Sunnah Fasting Alarms**.
  2. Turn on **Pre-Fajr Suhoor Alarm** and pick **20m, 30m, 45m, or 60m** before Fajr.
  3. Pick **Fasting Days Only** (automatically rings on Ramadan mornings, enabled Sunnah fast mornings, and any date you pre-tag in the Fasting Tracker) or **Every Morning** (rings daily).
  4. Pick **Wake-Up Alarm + Stop Button** (loud Alarm-stream chime loop + lockscreen Stop screen) or **Silent Notification Only**, and tap **Test Suhoor (10s)** to try it out.
  5. Turn on **Night-Before Sunnah Fasting Reminders** (`Mondays & Thursdays` and/or `White Days 13, 14, 15 Hijri`) to receive a gentle reminder 35 minutes after Maghrib with tomorrow's Fajr cutoff time.
- **Sunni Fiqh safeguards:** Suhoor uses a gentle chime loop instead of the Fajr Adhan call so a sleepy user never thinks Fajr has already entered when they still have 30 to 60 minutes left to eat. Noor also automatically blocks voluntary fasting alarms on prohibited fasting days: **Eid al-Fitr** (`1 Shawwal`), **Eid al-Adha** (`10 Dhul-Hijjah`), and the **Days of Tashreeq** (`11, 12, 13 Dhul-Hijjah`).

### 3. Signed Production Release APK & In-App Update Checker (`[DEC-062]`)
- **What it does in plain words:** Signs Noor with a permanent private Android release key (`~/.noor-keys/noor-release.jks`, stored outside Git) and adds a **Check for Update** and **Copy APK Link** box inside **Settings -> Data & Backup**.
- **How to use it:**
  1. Open **Settings -> Data & Backup** and scroll to **Noor Companion Updates (`v1.1.0`)**.
  2. Tap **Check for Update** while online to check GitHub Releases for a newer signed `.apk`. If a newer version exists, tap **Download Update APK** to install it directly over your current app.
  3. Tap **Copy APK Link** to share Noor's official download link with family and friends.
- **One-time note for older preview testers:** Any other phone that installed an older `v1.0.0-debug` preview APK should export a JSON backup once, uninstall the old debug preview, install `v1.1.0` Release APK, and import the backup. Every future `v1.1.0+` release upgrades directly in place.

---

## Part 2: Detailed Plan & Plain-Language Explainer for Deferred Updates (`v1.2.0` & `v1.3.0`)

### Planned Update Wave 1 (`v1.2.0` Candidate)

#### Item A (Original #3): Automatic Mosque Silence Window (Android Do-Not-Disturb)
- **Plain-language explainer (what it will do):** Many Muslims forget to silence their phones before stepping into the prayer row, leading to loud ringtones mid-Salah—or they silence their phone for Dhuhr and forget to turn the ringer back on all afternoon, missing family calls. This optional feature automatically puts your Android phone into Silent / Do-Not-Disturb right when congregation (Iqamah) starts for 15 to 30 minutes (or 45 to 60 minutes during Friday Jumu'ah) and automatically restores your normal ringer volume as soon as prayer finishes.
- **How users will control it:**
  - Toggle **Auto-Silence During Jama'ah** inside **Settings -> Notifications** or on the **Home Masjid Iqamah** card in `PrayerTimes.tsx`.
  - Grant Android's one-time **Do Not Disturb Access** permission when turning it on.
  - Pick duration (`15m`, `20m`, `25m`, `30m`, plus custom Friday Jumu'ah duration).
- **Trade-offs & safety rules:**
  - If your phone was *already* manually placed on Silent before Salah started, Noor remembers that and leaves it on Silent afterward instead of unexpectedly turning your ringer loud.
  - Android supports this natively; Apple iOS does not allow third-party apps to toggle system Silent/DND programmatically.
- **Engineering blueprint & target files:**
  - `android/app/src/main/java/com/muslim/companion/MosqueSilenceManager.java` (new helper checking `NotificationManager.isNotificationPolicyAccessGranted()`, storing `prev_ringer_mode` / `initiated_by_noor` in `SharedPreferences`, and scheduling start/end exact alarms).
  - `android/app/src/main/java/com/muslim/companion/AdhanAlarmReceiver.java` & `NoorAdhanPlugin.java`.
  - `src/components/SettingsNotificationsTab.tsx` & `src/components/PrayerTimes.tsx`.

#### Item B (Original #4): Nigerian & Regional Offline Quran Translation Packs (Hausa & Yoruba)
- **Plain-language explainer (what it will do):** Noor currently ships Arabic Uthmani and English (`Saheeh International`) built in offline for all 114 Surahs. This update adds 1-tap offline translation packs for **Hausa** (Shaykh Abubakar Mahmoud Gumi) and **Yoruba** (Shaykh Abu Rahimah Mikhail), plus full offline **French** (`Muhammad Hamidullah`). Parents, elders, and study circles can download Hausa or Yoruba once (~`1.1 MB` each) and read or search all 6,236 verses completely offline without adding extra megabytes to the base app for people who only use English.
- **How users will control it:**
  - Open **Reader Settings** inside `QuranReader.tsx` -> **Translation Language**.
  - Tap **Download Offline (~1.1 MB)** next to Hausa, Yoruba, or French; once saved in local IndexedDB, an `Offline Ready` badge appears and verses switch or search instantly without internet.
- **Trade-offs & safety rules:**
  - Requires a brief internet connection one time to download a language pack (~2 seconds on 4G/Wi-Fi), after which it stays permanently offline on the device.
  - Translations must come strictly from verified orthodox Sunni sources (King Fahd Complex / Tanzil / QuranEnc editions).
- **Engineering blueprint & target files:**
  - `src/data/quranData.ts` (add verified Hausa & Yoruba edition IDs, pack downloader, and offline IndexedDB verse search integration).
  - `src/utils/offlineDb.ts` (compact per-edition translation store + storage usage badge & delete option).
  - `src/components/ReaderSettingsSheet.tsx` & `src/components/QuranReader.tsx`.

#### Item C (Original #7): Friday (Jumu'ah) Sunnah Companion Card
- **Plain-language explainer (what it will do):** Every Friday carries special Sunnah acts—reading Surah Al-Kahf, sending abundant Salawat upon the Prophet ﷺ, taking Ghusl and going early to the masjid, and making earnest Dua during the final hour after Asr before Maghrib. From Thursday Maghrib until Friday Maghrib, Noor automatically shows a clean **Jumu'ah Sunnah Companion** card near the top of `PrayerTimes.tsx` and tucks it away completely on Saturday through Thursday so the screen never feels cluttered.
- **How users will control it:**
  - **1-Tap Surah Al-Kahf (Surah 18):** Opens or resumes Surah 18 reading or recitation right where you paused (`X / 110 Ayahs`).
  - **1-Tap Friday Salawat Counter:** Jumps straight to a dedicated Salawat counter preset (`100x` target).
  - **Quick Sunnah Checklist:** Tick off Ghusl, clean attire/perfume, early masjid arrival, and Khutbah focus.
  - **Optional Last-Hour Friday Dua Reminder:** Gentle alert `45 minutes` before Friday Maghrib reminding you to pause and make personal Dua before sunset.
- **Trade-offs & safety rules:**
  - Dismissible for the day in 1 tap if the user prefers a minimal Prayer Times view on Friday.
- **Engineering blueprint & target files:**
  - `src/components/JumuahCompanionCard.tsx` (new).
  - `src/components/PrayerTimes.tsx` & `src/utils/notifications.ts`.

---

### Planned Update Wave 2 (`v1.3.0` Candidate)

#### Item D (Original #5): Offline Hadith Companion (40 Hadith Nawawi & Selected Riyad as-Salihin)
- **Plain-language explainer (what it will do):** Noor already includes the entire 114-Surah Quran and 132 chapters of Hisn al-Muslim Adhkar, leaving classical Hadith collections as the main missing pillar of daily study. This module bundles Imam an-Nawawi's complete **40 Hadith** (`42` foundational prophetic traditions) alongside core daily-life chapters from **Riyad as-Salihin** (Sincerity, Repentance, Patience, Virtues of Prayer & Dhikr, Good Character) completely offline (~`400 KB`).
- **How users will control it:**
  - Browse by book or topic, search instantly in English or Arabic offline, bookmark favorite hadiths, listen aloud using Noor's 4 spoken voices + Stop button, or tap **Share as Card** to open any short hadith inside `CardStudio.tsx`.
- **Trade-offs & safety rules:**
  - Curated core collections keep the offline app fast and light (~`400 KB`), rather than bundling 40+ MB of unindexed multi-volume encyclopedias on phones with limited storage. Every included hadith displays its exact source and authenticity grading (Sahih al-Bukhari, Sahih Muslim, or Nawawi/Albani grading).
- **Engineering blueprint & target files:**
  - `public/data/hadith-core-v1.json` (new precached static corpus in `public/sw.js`).
  - `src/data/hadithData.ts` & `src/components/HadithReader.tsx` (new).

#### Item E (Original #6): 99 Names of Allah (Asma ul-Husna) Study Deck, Audio & Hifdh Quiz
- **Plain-language explainer (what it will do):** Adds an interactive offline **99 Names of Allah** tab inside `AdhkarTasbih.tsx` so adults and children can read, hear, understand, and memorize Allah's Beautiful Names grounded in authentic Quran and Sunnah meanings.
- **How users will control it:**
  - Browse all 99 Names with large vocalized Arabic calligraphy, transliteration, concise Sunni meaning, spoken pronunciation, **Hifdh Blur Quiz** mode (tap to reveal meaning or Arabic), and clickable Quranic verse pills (for example `59:22-24`) that jump straight into `QuranReader.tsx`.
- **Trade-offs & safety rules:**
  - Tiny footprint (~`35 KB` offline data) and reuses Noor's existing Arabic fonts, audio engine, and Quran jump bridge.
- **Engineering blueprint & target files:**
  - `src/data/asmaUlHusnaData.ts` & `src/components/AsmaUlHusnaView.tsx` (new).
  - `src/components/AdhkarTasbih.tsx`.

---

### Ongoing Platform & Code Health Backlog

#### Item F: iOS Physical Build & Hardware Verification Pass
- **Plain-language explainer:** Noor's iOS project (`ios/`) and 30-second `.caf` Adhan audio clips are already configured in code, and need a physical compile & test pass on macOS / Xcode + a real iPhone to verify Apple notification timing, safe-area notch spacing, and pairing instructions with Apple's built-in iOS Focus Mode.

#### Item G: Incremental UI Component Modularization
- **Plain-language explainer:** Continue splitting larger UI files (`QuranReader.tsx`, `MediaHub.tsx`, `CardStudio.tsx`, `SettingsModal.tsx`, `AdhkarTasbih.tsx`) into smaller focused sub-components whenever they are edited during `v1.2.0` and `v1.3.0`, keeping future updates fast and bug-free.
