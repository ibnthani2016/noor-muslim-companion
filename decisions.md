# Architecture Decision Log (`decisions.md`)

This document records the architectural, technical, and engineering decisions made during the lifecycle of the **Muslim Companion** app.

---

## Index of Decisions

- **[DEC-001]** All-in-One Daily Muslim Companion Scope & Module Architecture
- **[DEC-002]** 100% Offline-First Client-Side Astronomical Calculation (`adhan`)
- **[DEC-003]** Cross-Platform Distribution via Next.js Static Export & Capacitor
- **[DEC-004]** Geodesic Bearing & Device Sensor Orientation for Qibla Compass
- **[DEC-005]** Local Data Architecture for Quran, Adhkar, and Tasbih Persistence
- **[DEC-006]** Android Java 21 Build Environment & Native APK Assembly
- **[DEC-007]** Web Audio Synthesized Tactile Feedback & Haptic Vibrate Integration
- **[DEC-008]** PostCSS & Tailwind v4 Integration Fix for Next.js
- **[DEC-009]** Multi-Reciter Quran, Multi-Language Translations & Native Background Alarms Architecture
- **[DEC-010]** Ayah Emphasis UX & Additional Qaris (Ali Jaber, Abdur-Rahman Al-Hudhaify)
- **[DEC-011]** Dual Ali Jaber Recitation Editions & Catalog Expansion (Sudais & Shuraim)
- **[DEC-012]** Client-Side Hydration Stabilization & Device Clock Mounting Guard
- **[DEC-013]** Interactive Arabic Typography & Quranic Script Customizer
- **[DEC-014]** Synchronized Audio Recitation & Written Quran Text Alignment
- **[DEC-015]** Seamless Mid-Recitation Reciter Switching
- **[DEC-016]** Offline Quran Audio Recitations via Browser Cache Storage API
- **[DEC-017]** Cross-Surah Continuous Recitation, Per-Ayah Infinite Loop, and Background Lockscreen Audio (Web Media Session API)
- **[DEC-018]** Opening Bismillah (Ayah 0) Audio Recitation Across All Quranic Surahs
- **[DEC-022]** Font Preload Diet, Static-HTML LCP Countdown, Modular Quran Reader & Core Unit Test Suite

---

### [DEC-001] All-in-One Daily Muslim Companion Scope & Module Architecture

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #architecture #scope #product

#### Context & Problem Statement
Muslim users often have to switch between 4-5 different single-purpose apps for their daily spiritual routine: one for prayer times, one for Qibla compass, one for Quran recitation, one for morning/evening adhkar, and another for Zakat calculations. The goal is to unify these core digital needs into a clean, modern, ad-free companion.

#### Decision
Implement a modular all-in-one companion featuring 6 dedicated modules:
1. **Prayer Times & Athan:** 5 daily prayers + Sunrise & Qiyam with countdown and audio Athan.
2. **Qibla Direction:** Geodesic compass with sensor orientation and haptic alignment.
3. **Holy Quran:** 114 Surahs, Arabic script, English translation, audio recitations, and bookmarking.
4. **Adhkar & Tasbih:** Authentic morning/evening supplications (Hisn al-Muslim) + interactive digital Tasbih.
5. **Zakat Calculator:** Real-time Nisab valuation and breakdown of obligations across wealth categories.
6. **Hijri Calendar:** Umm al-Qura lunar dates and countdowns to major Islamic holidays.

---

### [DEC-002] 100% Offline-First Client-Side Astronomical Calculation (`adhan`)

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #offline #algorithms #performance

#### Context & Problem Statement
Prayer time apps that depend on third-party REST APIs frequently break when users have poor network connections, travel on airplanes, or when the external API rate-limits or goes down.

#### Decision
Calculate all prayer times client-side using the `adhan` library (Batoul Apps). Using the user's GPS coordinates or selected city, solar coordinates and astronomical twilight angles are computed instantly on-device with zero network latency and 100% offline availability. Support standard calculation authorities (Muslim World League, ISNA, Egypt, Umm al-Qura, Karachi) and Asr juristic methods (Shafi/Hanafi).

---

### [DEC-003] Cross-Platform Distribution via Next.js Static Export & Capacitor

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #frontend #nextjs #mobile #capacitor

#### Context & Problem Statement
The app must run as an installable native mobile app on Android and iOS while also remaining accessible as a responsive Web App / PWA.

#### Decision
Develop the application with Next.js 15 (React 19, Tailwind CSS) configured with `output: 'export'` for full static HTML/JS/CSS generation. Wrap the static bundle using **Capacitor 8** for Android APK and iOS deployment.

---

### [DEC-004] Geodesic Bearing & Device Sensor Orientation for Qibla Compass

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #sensors #math #ux

#### Context & Problem Statement
Determining the exact Qibla direction requires calculating the great-circle bearing from the user's coordinates to the Kaaba in Makkah (`21.422487° N, 39.826206° E`) and rotating the compass dynamically relative to True North or Magnetic North.

#### Decision
1. Compute the forward azimuth bearing $\theta$ using the spherical trigonometry formula:
   $$\theta = \text{atan2}(\sin(\Delta\lambda)\cos(\phi_2), \cos(\phi_1)\sin(\phi_2) - \sin(\phi_1)\cos(\phi_2)\cos(\Delta\lambda))$$
2. Listen to `window.addEventListener('deviceorientation', ...)` on mobile devices for real-time heading.
3. Fallback gracefully on desktop or non-sensor devices to an interactive 360° manual dial with degree alignment.
4. Trigger haptic feedback (`navigator.vibrate`) when the device is aligned within $\pm 3^\circ$ of the Qibla.

---

### [DEC-005] Local Data Architecture for Quran, Adhkar, and Tasbih Persistence

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #storage #offline #persistence

#### Context & Problem Statement
Quran texts, English translations, and authentic Adhkar must be instantly accessible without requiring the user to wait for downloads. User preferences (calculation methods, last read Ayah, Tasbih counts) must persist.

#### Decision
1. Bundle Quran Surah metadata, Arabic Uthmani text, and English translations directly in client-side JSON / typed data structures.
2. Stream audio recitations on-demand from reliable CDNs (EveryAyah / Quran.com API) with local caching.
3. Store user state (bookmarks, last read Surah/Ayah, Tasbih counters, custom locations) in `localStorage` with reactive React state hooks.

---

### [DEC-006] Android Java 21 Build Environment & Native APK Assembly

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #android #gradle #jdk21 #mobile

#### Context & Problem Statement
Capacitor 8 with modern Android Gradle Plugin 8.7+ mandates Java 21. System default environment variables pointed to Java 17, which failed Gradle daemon checks.

#### Decision
Point Gradle build processes to Android Studio's bundled JetBrains Runtime (`C:\Program Files\Android\Android Studio\jbr`, OpenJDK 21.0.9). Set up local properties pointing to Android SDK (`C:/Users/HP/AppData/Local/Android/Sdk`). Successfully assembled installable debug APK (`noor-companion-debug.apk`, 4.7MB) in the project root.

---

### [DEC-007] Web Audio Synthesized Tactile Feedback & Haptic Vibrate Integration

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #audio #webaudio #haptics #ux

#### Context & Problem Statement
For the Digital Tasbih and Adhkar repetition counters, users need immediate tactile and auditory feedback upon tapping, similar to a physical mechanical tally counter. Loading external MP3 files for every single tap introduces network reliance, latency, and memory overhead.

#### Decision
Utilize the Web Audio API (`AudioContext`) with an in-memory oscillator synthesizing a high-frequency decaying click (600Hz sine wave, 50ms exponential drop-off) combined with the device Haptic Vibration API (`navigator.vibrate(35)` on count, `[80, 50, 80]` on target goal reached). This ensures 100% offline, zero-latency tactile feedback on both mobile and web.

---

### [DEC-008] PostCSS & Tailwind v4 Integration Fix for Next.js

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #css #tailwind #postcss #bugfix

#### Context & Problem Statement
In Next.js with `@tailwindcss/turbopack`, the `@import "tailwindcss"` directive was not automatically processed during development/export, leaving the rendered page as completely unstyled plain HTML (observed in user screenshot `Screenshot (574).png`).

#### Decision
Installed `@tailwindcss/postcss` and `postcss`, configured `postcss.config.mjs`, and cleaned `globals.css`. Verified compiled CSS size increased from 5.4KB (fonts only) to 73.4KB (full Tailwind utility bundle). Re-exported static bundle and re-synced Capacitor Android and iOS builds.

---

### [DEC-009] Multi-Reciter Quran, Multi-Language Translations & Native Background Alarms Architecture

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #quran #reciters #translations #notifications #alarms

#### Context & Problem Statement
Users require the ability to listen to their preferred world-renowned Qaris (e.g. Mishary Alafasy, AbdulBaset, Maher Al-Muaiqly, Husary, Saad Al-Ghamdi, Shatri) and read translations in their native tongue (English, Urdu, Indonesian, French, Turkish, Spanish). Furthermore, users need scheduled background notifications for each prayer time and daily morning/evening Adhkar.

#### Decision
1. Integrated multi-reciter CDN streaming routing across 6 prominent Qaris with per-Surah audio streaming.
2. Implemented multi-language translation selector dynamically loading Saheeh International (EN), Fateh Muhammad Jalandhry (UR), Bahasa Indonesia (ID), Muhammad Hamidullah (FR), Diyanet (TR), and Raul Gonzalez Bornez (ES).
3. Integrated `@capacitor/local-notifications` for native Android/iOS background exact alarm scheduling and the Web Notification API for desktop browsers.
4. Added an interactive Notifications/Alarms tab in Settings with granular toggles for individual prayers (Fajr, Dhuhr, Asr, Maghrib, Isha) and Morning/Evening Adhkar.
5. Resolved Kotlin Gradle Plugin compatibility by configuring Kotlin 2.1.20 in root Gradle configuration.

---

### [DEC-010] Ayah Emphasis UX & Additional Qaris (Ali Jaber, Abdur-Rahman Al-Hudhaify)

- **Date:** 2026-10-12
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #quran #audio #ux #reciters #accessibility

#### Context & Problem Statement
When listening to audio recitations or reading along with Surahs, users can easily lose track of the specific verse being recited without clear visual cues and automated viewport synchronization. Additionally, users explicitly requested adding two revered Haramain reciters: Sheikh Ali Jaber (late Imam of Masjid al-Haram, Makkah) and Sheikh Ali Abdur-Rahman Al-Hudhaify (Imam of Al-Masjid an-Nabawi, Madinah).

#### Decision
1. **Interactive Ayah Emphasis UX:**
   - **Visual Distinction:** Added prominent highlighted card state with emerald border glow (`ring-2 ring-emerald-500/60 shadow-2xl scale-[1.01]`), softly tinted background, and elevated z-index.
   - **Reciting Audio Waveform Badge:** Displayed an active equalizer pill (`Reciting Now • يُتلى الآن`) with dynamic animated bouncing audio bars during playback.
   - **Continuous Auto-Scroll:** Synchronized smooth viewport centering (`scrollIntoView({ behavior: 'smooth', block: 'center' })`) whenever the active Ayah changes, ensuring hands-free following.
   - **Seamless Auto-Advance:** Programmed sequential playback transitioning smoothly to the next verse upon audio end.
   - **Click-to-Focus Mode:** Enabled one-click visual focus on any verse during quiet reading without triggering audio.
2. **Qari Expansion:**
   - Added Sheikh Ali Jaber (`ali_jaber`) routed via MP3Quran server11 (`a_jbr`) and EveryAyah (`Ali_Jaber_64kbps`).
   - Added Sheikh Ali Abdur-Rahman Al-Hudhaify (`hudhaify`) routed via MP3Quran server9 (`hthfi`) and EveryAyah (`Hudhaify_128kbps`).
   - Tested and verified HTTP 200 availability for all stream endpoints across both full Surah and verse-by-verse modes.

#### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected |
| :--- | :--- | :--- | :--- |
| **Full Surah Only Highlighting** | Simpler code | Cannot highlight individual verses dynamically | Does not satisfy verse-level emphasis request |
| **Third-party Heavy Quran Widget** | Ready-made features | Incompatible with offline architecture, bloats bundle | Custom implementation is lightweight, fast, and offline-compatible |
| **EveryAyah CDN + MP3Quran Fallback** | 100% verse and Surah fidelity | Requires dual-URL mapping | Selected; ensures high availability and precise verse audio |

#### Consequences & Trade-offs
- **Positive:** Greatly elevated reading and listening experience, effortless tracking for memorizers (Huffadh) and learners, broadens reciter diversity with two deeply beloved Haramain Imams.
- **Negative / Risks:** Verse-level audio relies on network availability unless pre-cached; auto-scrolling requires viewport bounds checking to prevent jarring shifts.

#### Relevant Files & Components
- [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx)
- [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts)

---

### [DEC-011] Reciter Expansion: Sheikh Abdur-Rahman Al-Sudais & Sheikh Saud Al-Shuraim

- **Date:** 2026-10-13
- **Status:** Accepted & Implemented
- **Author:** Noor Companion Engineering Team

#### Context & Problem Statement
Users requested expanding the available Qaris in the Quran Reader to include world-renowned Imams of the Grand Mosque in Makkah (Masjid al-Haram): Sheikh Abdur-Rahman Al-Sudais and Sheikh Saud Al-Shuraim. In addition, comparative evaluation was requested for alternative recitation styles of Sheikh Ali Jaber (e.g. historical live Taraweeh from Masjid al-Haram vs. studio Murattal).

#### Decision Details
1. **Catalog Addition:**
   - Added Sheikh Abdur-Rahman Al-Sudais (`sudais`): Full Surah via MP3Quran server11 (`sds`) and verse-by-verse via EveryAyah (`Abdurrahmaan_As-Sudais_192kbps`).
   - Added Sheikh Saud Al-Shuraim (`shuraim`): Full Surah via MP3Quran server7 (`shur`) and verse-by-verse via EveryAyah (`Saood_ash-Shuraym_128kbps`).
   - Added quick in-reader reciter dropdown selector within the active Surah modal header so users can change reciters seamlessly on the fly.
   - Verified and resolved EveryAyah directory slug for Sheikh Abu Bakr Al-Shatri (`Abu_Bakr_Ash-Shaatree_128kbps`).
2. **Dual Ali Jaber Recitation Implementation (Option 3):**
   - Retained `ali_jaber` as `Ali Jaber (Studio)` (`علي جابر (استوديو)`) mapped to MP3Quran server11 (`a_jbr`) and EveryAyah (`Ali_Jaber_64kbps`).
   - Added `ali_jaber_haram` as `Ali Jaber (Haram Taraweeh)` (`علي جابر (تراويح الحرم)`) mapped to the complete 114-Surah archive at `https://archive.org/download/ali-jaber_202205/` with EveryAyah fallback for verse audio.
   - Updated the active reader Play Surah button to dynamically distinguish between `Ali Jaber (Haram)` and Studio playback.

#### Relevant Files & Components
- [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts)
- [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx)

---

### [DEC-012] Next.js SSR Hydration Mismatch Elimination

- **Date:** 2026-10-13
- **Status:** Accepted & Implemented
- **Author:** Noor Companion Engineering Team

#### Context & Problem Statement
In Next.js development mode, the client displayed a "Recoverable Error: Hydration failed because the server rendered text didn't match the client" overlay. This occurs when server-side rendered HTML (using build/server time, default fallback settings, and UTC/server locale) diverges from client browser execution (device time with live ticking seconds, client-side localStorage preferences, and browser locale date strings).

#### Decision Details
1. **Mounting Guard Pattern:**
   - Introduced an `isMounted` state lifecycle in [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx) that serves a deterministic lightweight loading shell during SSR.
   - The full interactive client state (with local device clock, GPS, and localStorage settings) renders immediately upon client hydration.
2. **Hydration Attribute Suppression:**
   - Added `suppressHydrationWarning` to `<html>` and `<body>` in [`src/app/layout.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/layout.tsx) to prevent browser extension attribute injection warnings.
   - Added `suppressHydrationWarning` to the dynamic countdown timer (`timeRemaining`) and scheduled prayer time in [`src/components/PrayerTimes.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/PrayerTimes.tsx), the Gregorian date string in [`src/components/HijriCalendar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/HijriCalendar.tsx), and the header Hijri date in [`src/components/Navbar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/Navbar.tsx).

#### Consequences & Trade-offs
- **Positive:** Complete elimination of Next.js hydration error overlays and smooth, glitch-free initial page loading across all browsers and devices.
- **Negative:** None; standard best practice for client-first PWAs and Capacitor hybrid apps.

#### Relevant Files & Components
- [`src/app/layout.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/layout.tsx)
- [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx)
- [`src/components/Navbar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/Navbar.tsx)
- [`src/components/PrayerTimes.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/PrayerTimes.tsx)
- [`src/components/HijriCalendar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/HijriCalendar.tsx)

---

### [DEC-013] Interactive Arabic Typography & Quranic Script Customizer

- **Date:** 2026-10-13
- **Status:** Accepted & Implemented
- **Author:** Noor Companion Engineering Team

#### Context & Problem Statement
Users requested exploring and customizing different Arabic writing options in the browser. Reading the Holy Quran requires flexibility across diverse typographic traditions (Medina Mushaf printing, classical Egyptian Bulaq Naskh, Indo-Pak / Nastaliq script, clean modern digital fonts) as well as orthographic preferences (traditional Uthmani with Tajweed markers vs. clean standardized spelling) and dynamic font sizing.

#### Decision Details
1. **Google Fonts Typography Suite:**
   - Imported 5 world-class Arabic web font families:
     - `Scheherazade New` (Madani Mushaf / King Fahd Complex printing aesthetic)
     - `Amiri` (Classical Bulaq Egyptian Naskh)
     - `Noto Naskh Arabic` (Google's crisp, ultra-legible digital Naskh)
     - `Noto Nastaliq Urdu` (South Asian cascading Nastaliq calligraphy)
     - `Cairo` (Modern geometric contemporary Arabic)
2. **Quranic Script Orthography Integration:**
   - Integrated dual text editions via Al-Quran Cloud API:
     - `quran-uthmani` (Traditional Quranic orthography with dagger alifs, waslah, and Tajweed signs)
     - `quran-simple` (Standardized modern Arabic spelling for effortless reading)
3. **Interactive In-Browser Customizer Modal:**
   - Added interactive `Arabic Style` triggers on the Quran toolbar and inside the active Surah reader modal.
   - Built a dedicated modal with:
     - Real-time live verse preview card (*Bismillah* & *Al-Hamd*) rendered dynamically in the chosen font, size, and script.
     - 5 calligraphy cards with native Arabic previews.
     - Dual script radio cards.
     - 4 font size scaling pills (`Normal (24px)`, `Large (30px)`, `Extra Large (36px)`, `Huge (44px)`).
     - Persistent `localStorage` state (`noor_arabic_font`, `noor_arabic_script`, `noor_arabic_size`).

#### Consequences & Trade-offs
- **Positive:** Greatly elevates the spiritual, visual, and accessibility experience for users worldwide from diverse linguistic backgrounds (Arab, South Asian, Western converts).
- **Negative:** Additional web fonts loaded on demand via Google Fonts CDN; cached efficiently across sessions.

#### Relevant Files & Components
- [`src/app/layout.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/layout.tsx)
- [`src/app/globals.css`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/globals.css)
- [`src/types/index.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/types/index.ts)
- [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts)
- [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx)



---

### [DEC-014] Synchronized Audio Recitation & Written Quran Text Alignment

- **Date:** 2026-10-13
- **Status:** Accepted & Implemented
- **Author:** Noor Companion Engineering Team
- **Tags:** #quran #audio #synchronization #ux #accessibility

#### Context & Problem Statement
Previously, the "Play Surah" action streamed an unsegmented monolithic MP3 file from MP3Quran/Archive.org. Because whole-chapter files lack verse boundary metadata, `activeAyahNumber` remained static, preventing the app from tracking the reciter or highlighting verses in real-time. Users could not easily follow along, memorize, or read hands-free while listening to the recitation.

#### Decision Details
1. **Segmented Verse-by-Verse Playback Engine:**
   - Unified recitation playback using EveryAyah CDN URLs (`getAyahAudioUrl(surahNumber, ayahNumber, reciterId)`), enabling 100% deterministic verse tracking across all 11 Qaris (Alafasy, Sudais, Shuraim, Ali Jaber Studio/Haram, AbdulBasit, Maher Al-Muaiqly, Husary, Hudhaify, Ghamdi, Shatri).
2. **Visual Verse Highlighting & Live Equalizer:**
   - Active reciting Ayah cards receive an emerald glow halo (`border-emerald-400 ring-2 ring-emerald-500/60 shadow-2xl`), high-contrast illuminated Arabic typography, and a prominent badge with animated bouncing equalizer bars (`Reciting Now • يُتلى الآن`).
3. **Hands-Free Smooth Auto-Scroll & Auto-Centering:**
   - Reactive `useEffect` automatically centers the viewport on `ayah-{activeAyahNumber}` using `scrollIntoView({ behavior: 'smooth', block: 'center' })`.
   - Added user toggle (`isAutoScrollEnabled`) via both the top bar and docked player so readers can switch between automatic hands-free scrolling and manual exploration at will.
4. **Persistent MediaElement & Browser Autoplay Preservation:**
   - Instead of instantiating `new Audio()` on every verse (which gets blocked by Chromium/WebKit autoplay policies during asynchronous `onended` events), a single persistent `HTMLAudioElement` is reused via `audioRef.current`.
   - React ref mirrors (`isContinuousPlayRef`, `surahDetailRef`, `activeAyahNumberRef`, `playbackSpeedRef`) prevent stale closures so that `audio.onended` seamlessly advances to verse $N+1$ without interruption.
5. **Zero-Latency HTTP Cache Prefetching:**
   - Instantiates a secondary preload element (`nextAudioPreloadRef.current.src = nextUrl; nextAudioPreloadRef.current.preload = "auto"`) for Ayah $N+1$ so the browser HTTP cache serves the audio instantaneously upon verse advance.
6. **Docked Sticky Audio Player Controller:**
   - Pinned a sleek glassmorphic audio control console to the bottom of the Quran reader modal:
     - Real-time time progress (`currentTime / duration`) and micro progress bar.
     - Skip Previous Verse & Skip Next Verse buttons.
     - Glowing Play/Pause circle with state persistence.
     - Auto-advance (continuous reading) toggle with active ON/OFF badge and `localStorage` persistence.
     - Auto-center toggle with `Eye` icon indicator.
     - Playback speed controller (`0.75x`, `1.0x`, `1.25x`, `1.5x`) dynamically updating `audio.playbackRate`.

#### Consequences & Trade-offs
- **Positive:** Creates an immersive, synchronized recitation and reading experience ideal for daily tilawah, memorization (hifz), and non-native Arabic speakers learning pronunciation.
- **Negative:** Requires internet connection to fetch individual EveryAyah audio files when outside the offline-bundled Surahs (Surah 1, 103, 108, 112, 113, 114).

#### Relevant Files & Components
- [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx)
- [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts)
---

### [DEC-015] Seamless Mid-Recitation Reciter Switching

- **Date:** 2026-10-13
- **Status:** Accepted & Implemented
- **Author:** Noor Companion Engineering Team
- **Tags:** #quran #audio #ux #reciter #seamless

#### Context & Problem Statement
Previously, selecting a different reciter triggered the Surah text fetch effect, causing an unnecessary loading spinner and resetting `activeAyahNumber` back to Verse 1. Users who wanted to compare recitation styles (e.g. comparing Sudais and Shuraim or Ali Jaber Studio vs. Haram) could not switch reciters mid-recitation without losing their place.

#### Decision Details
1. **Decouple Reciter from Surah Text Lifecycle:**
   - Removed `selectedReciterId` from the `fetchSurahDetail` effect dependency array. Because written text and translation do not vary by reciter, no network re-fetch of text is required.
2. **Graceful Completion of Current Verse & Queued Next-Verse Transition:**
   - In `handleReciterChange`, when a user selects a different reciter mid-recitation, the currently playing verse is allowed to conclude naturally without abrupt cutoff.
   - The audio engine immediately prebuffers verse $N+1$ (`nextAudioPreloadRef`) using the newly selected reciter.
   - A floating status pill appears above the bottom player bar (`Sheikh [Name] begins on Verse [N+1]`), confirming the queued transition.
   - Once verse $N$ ends, verse $N+1$ starts seamlessly with the new Sheikh's voice.
   - If audio is paused or stopped, the new reciter applies immediately to the active verse.
3. **Ubiquitous In-Player Switcher:**
   - Embedded an interactive reciter selector directly into the sticky bottom audio player console (alongside the header dropdown), enabling one-tap Sheikh switching on both mobile and desktop while listening.

#### Consequences & Trade-offs
- **Positive:** Users can dynamically compare and switch between any of the 11 Qaris in real-time mid-recitation with zero screen flicker, zero loading delays, and zero lost progress.
- **Negative:** None.

#### Relevant Files & Components
- [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx)

---

### [DEC-016] Offline Quran Audio Recitations via Browser Cache Storage API

- **Date:** 2026-10-13
- **Status:** Accepted & Implemented
- **Author:** Noor Companion Engineering Team
- **Tags:** #quran #audio #offline #pwa #cache-storage #storage-management

#### Context & Problem Statement
Quran audio recitations were previously streamed online verse-by-verse from EveryAyah CDN. Users commuting, traveling, on flights, or in areas with intermittent connectivity requested the ability to save recitation audio locally to their device for 100% offline playback with zero data consumption.

#### Decision Details
1. **Native Browser Cache Storage API Engine (`src/utils/audioCache.ts`):**
   - Utilizes standard Web `Cache` API (`noor-quran-audio-v1`), supported natively across all modern desktop browsers, mobile browsers (iOS Safari, Android Chrome), PWAs, and Capacitor WebViews without external plugins or storage size artificial limits.
   - Converts stored MP3 HTTP responses to Blob Object URLs (`URL.createObjectURL(blob)`), enabling native `<audio>` elements to seek, play, and loop without network access.
2. **Batch Downloader with Throttled Concurrency:**
   - Implemented `downloadSurahAudio(surahNumber, totalAyahs, reciterId, onProgress)` with parallel batching (concurrency of 3) to prevent browser connection throttling while completing typical Surahs in 1–3 seconds.
   - Provides live completion callbacks (`completed / total` and integer percentage) for real-time UI indicators.
3. **Offline-First Playback Lifecycle:**
   - In `playSynchronizedAyah`, the player resolves `getOfflineAudioUrl(currentUrl)` prior to loading. If cached, the local Blob URL is used with 0 network calls.
   - If not cached and online, the player streams the verse while silently executing `cacheAudioUrl(currentUrl)` in the background ("Smart Auto-Cache on Play"), ensuring frequently recited verses automatically become offline-ready.
   - Preloader (`nextAudioPreloadRef`) similarly resolves local cache for verse $N+1$ for instantaneous transitions.
4. **Storage Management & User Transparency:**
   - Surah Reader Top Bar features dynamic status:
     - *Saving State:* Live spinner with `Saving X%`.
     - *Saved State:* Emerald `Offline Ready` badge + single-tap delete (`Trash2`) button to reclaim device storage.
     - *Unsaved State:* `Save Offline` download button.
   - Surah Header Card includes an offline recitation banner with progress bar and Qari confirmation.
   - Surah Catalog Grid displays an `Audio Saved` badge on chapter cards when local audio exists.
   - Added `deleteSurahAudio` and `getAudioCacheStorageUsage` for transparent storage control.

#### Consequences & Trade-offs
- **Positive:** Full offline independence for Quran recitations; zero network data consumption when re-listening; seamless compatibility across mobile PWA and native hybrid wrappers.
- **Negative:** Consumes local browser cache storage (~2-5 MB per average Surah); mitigated by user-facing delete action and Surah-level granularity.

#### Relevant Files & Components
- [`src/utils/audioCache.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/audioCache.ts)
- [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx)
- [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts)

---

### [DEC-017] Cross-Surah Continuous Recitation, Per-Ayah Infinite Loop, and Background Lockscreen Audio (Web Media Session API)

- **Date:** 2026-10-13
- **Status:** Accepted & Implemented
- **Author:** Noor Companion Engineering Team
- **Tags:** #quran #audio #loop #memorization #media-session #background-playback #cross-surah

#### Context & Problem Statement
Users required three interrelated playback improvements:
1. Continuous auto-advance across chapter boundaries (when finishing Surah $N$, seamlessly load Surah $N+1$ without stopping).
2. A single-verse repeat loop on each Ayah (repeat until stopped) for Quran memorization (Hifdh).
3. Background playback when the browser tab is minimized or the device screen locks.
Comparative evaluation was performed on whether to spin off a separate memorization app or integrate these features directly into Noor Companion.

#### Decision Details
1. **Seamless Cross-Surah Continuous Flow:**
   - In `audio.onended`, when the final Ayah of Surah $N$ finishes with `isContinuousPlay` active, `advanceToNextSurah(N + 1, true)` immediately loads chapter $N+1$ and initiates recitation from Ayah 1 without stopping.
   - Surah transition notification pill (`Advancing to Surah N: [Name]`) animates above the player.
   - Added Prev/Next Surah arrow buttons in the Reader top bar and smart skip boundaries on the docked player console.
2. **Per-Ayah Infinite Loop (Memorization Drill):**
   - Added an intuitive `Repeat` button (`Repeat1` icon) on every Ayah card header.
   - When clicked on Ayah $K$, activates `loopingAyahNumber = K`. The card gains a radiant amber halo and an animated `Repeating until stopped • تكرار` badge.
   - `audio.onended` immediately replays Ayah $K$ without advancing until the user clicks to cancel.
   - Docked bottom player displays a quick-cancel pill: `Looping Verse K [x]`.
3. **Web Media Session API (`navigator.mediaSession`):**
   - Updates OS lockscreen & notification shade metadata dynamically:
     - `title`: `Surah [Transliteration] ([Arabic]) — Verse [K]`
     - `artist`: `[Qari Name] ([Arabic Name])`
     - `album`: `Noor Companion • Holy Quran`
     - `artwork`: App icon and Medina calligraphy badge.
   - Binds OS lockscreen action handlers for `play`, `pause`, `previoustrack`, and `nexttrack`.
   - Audio continues playing in background tabs and when device display locks.
4. **Architectural Unification in Noor Companion:**
   - Rejected splitting into a standalone app to prevent user context-switching, avoid duplicating offline audio cache storage, and unify reciter choices and Mushaf calligraphy styling.

#### Consequences & Trade-offs
- **Positive:** Unlocks powerful memorization and continuous Tilawah listening in a single app; full OS lockscreen media widget support on desktop and mobile.
- **Negative:** None.

#### Relevant Files & Components
- [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx)
- [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts)

---

### [DEC-018] Opening Bismillah (Ayah 0) Audio Recitation Across All Quranic Surahs

- **Date:** 2026-10-13
- **Status:** Accepted & Implemented
- **Author:** Noor Companion Engineering Team
- **Tags:** #quran #bismillah #audio #everyayah #quran-orthography #ux

#### Context & Problem Statement
In authentic Quranic orthography (*Hafs 'an 'Asim*), Surah 1 (*Al-Fatihah*) counts the Basmalah (*Bismillahir-Rahmanir-Rahim*) as its numbered first verse (Ayah 1). In Surahs 2 through 114 (except Surah 9 *At-Tawbah*, which revealed without Bismillah), the Basmalah serves as an unnumbered opening header.
On the EveryAyah CDN audio repository, this opening Basmalah for Surahs 2–114 is stored as Ayah `000` (`[surahPadded]000.mp3`, e.g., `002000.mp3`, `067000.mp3`, `112000.mp3`).
Previously, the audio player began reciting directly at Ayah 1, omitting the opening Bismillah for all chapters except Al-Fatihah.

#### Decision Details
1. **URL Resolution & Reciter Fallbacks (`src/data/quranData.ts`):**
   - Updated `getAyahAudioUrl(surahNumber, ayahInSurah, reciterId)`:
     - When `ayahInSurah === 0`:
       - If `surahNumber === 9`, returns empty string (no Bismillah by divine revelation).
       - If `surahNumber === 1` or reciter lacks separate `000.mp3` (Husary, Ghamdi), safely fallbacks to their recorded Al-Fatihah Basmalah (`001001.mp3`).
       - For all other Surahs and reciters, requests `[surahPadded]000.mp3` from EveryAyah CDN.
2. **Synchronized Playback Engine (`src/components/QuranReader.tsx`):**
   - Bound clamping: `minAyah = (detail.number === 9 || detail.number === 1) ? 1 : 0`.
   - Initial active verse on Surah load: defaults to `startAyah = (data.number === 9 || data.number === 1) ? 1 : 0`.
   - Sequential flow: In `audio.onended`, when Ayah 0 finishes, it automatically advances to Ayah 1 without user interaction.
   - Cross-Surah transition: Transitioning to the next Surah starts recitation at Ayah 0 (or Ayah 1 for Surahs 1 and 9).
   - Stepping boundaries: `playPreviousAyah` allows stepping back to Ayah 0 before jumping to the previous Surah.
3. **Interactive Bismillah Card UI:**
   - Gave the Surah Header Bismillah card `id="ayah-0"` so auto-scroll smoothly centers on it during recitation.
   - Added interactive `Listen/Pause` and `Repeat` (`Repeat1`) buttons directly on the Bismillah card header.
   - Highlights with radiant emerald halo and animated equalizer bars (`Reciting Bismillah • يُتلى البسملة`) when active.
   - Styled calligraphy using user-selected Arabic font and orthographic script (Uthmani vs IndoPak/Standard).
4. **Docked Console & OS MediaSession Integration:**
   - Bottom floating player bar displays `Bismillah • Opening` badge instead of `Verse 0 of X`.
   - System lockscreen and notification widget display `Surah [Name] — Bismillah (Opening)`.
5. **Offline Storage Engine (`src/utils/audioCache.ts`):**
   - Surah offline caching now includes Ayah 0 for eligible Surahs (`surahNumber !== 9 && surahNumber !== 1`), caching $N + 1$ audio files so Bismillah plays completely offline.

#### Consequences & Trade-offs
- **Positive:** Faithful adherence to Islamic recitation tradition and EveryAyah audio standards; fluid transition from opening invocation into the first verse; interactive controls for memorizing the Basmalah.
- **Negative:** None.

#### Relevant Files & Components
- [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx)
- [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts)
- [`src/utils/audioCache.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/audioCache.ts)



---

### [DEC-019] 3-Phase Architectural, Worship Habit & Quran Mushaf/Hifdh Upgrade

- **Date:** 2026-10-16
- **Status:** Accepted & Implemented
- **Author:** Noor Companion Engineering Team
- **Tags:** #architecture #performance #salah-tracker #quran #mushaf #hifdh #tafsir #adhkar #hijri-calendar #themes #zakat #accessibility

#### Context & Problem Statement
Following a comprehensive competitive and architectural audit against industry-leading Islamic companion apps (*Pillars*, *Tarteel AI*, *Quran.com*, *Muslim Pro*, *Greentech Al-Quran*, *Athkar*, and *Mawaqit*), we identified three phases of improvements to eliminate global re-render overhead, elevate core worship habits (Prayer, Quran, Adhkar, Qibla) in mobile navigation, add accountability and streak systems (with excused streak protection), upgrade the Quran Reader with Mushaf page view, Hifdh self-testing, and Tafsir, and complete the Hijri calendar, Zakat calculator, and multi-theme engine.

#### Decision Details
1. **Phase 1 — Core Architecture, Bug Fixes & Worship Habits:**
   - **Eliminated 1Hz Root Re-Render Storm:** Replaced the 1-second root `currentTime` state in `usePrayerTimes.ts` with a 30-second minute-boundary check and isolated the 1-second countdown ticker inside `PrayerTimes.tsx` via `nextPrayerTargetTime`.
   - **Dynamic Code-Splitting:** Lazy-loaded non-default tab views (`QuranReader`, `AdhkarTasbih`, `QiblaCompass`, `ZakatCalculator`, `HijriCalendar`, `MediaHub`, `CardStudio`) in `src/app/page.tsx` via `next/dynamic`.
   - **Mobile Bottom Navigation Hierarchy:** Promoted **Adhkar** and **Qibla** to the primary 5-tab mobile bottom bar (`Prayer | Quran | Adhkar | Qibla | More`) in `BottomNav.tsx` and defined `.safe-area-pb` in `globals.css`.
   - **Accessibility & Typography:** Restored pinch-to-zoom (`maximumScale: 5`, `userScalable: true`) and text selection in `layout.tsx`, and upgraded the primary UI sans-serif font to `Outfit`.
   - **Pillars-Style Daily Salah Habit Tracker:** Added interactive 5-prayer status logging (`On Time`, `Jama'ah`, `Late`, `Missed/Qaza`), a daily `X/5` ring, consecutive day streak counter, **Qaza Makeup Counter**, and **Pause Streak (Excused)** mode in `PrayerTimes.tsx`.
   - **Daily Auto-Resetting Adhkar & Tasbih Persistence:** Keyed Adhkar progress by `YYYY-MM-DD` (`noor_adhkar_daily_v2`) in `AdhkarTasbih.tsx` with a **Daily Adhkar Streak**, category progress bar, auto-scroll to the next incomplete Dhikr upon completion, a new **Before Sleep (`sleep` / أذكار النوم)** category in `adhkarData.ts`, single shared `AudioContext`, and persistent per-preset + lifetime Tasbih counters.
2. **Phase 2 — Quran Reader Upgrade (Mushaf View, Hifdh Suite, Bookmarks, Tafsir & 100% Offline Text):**
   - **100% Offline Text Caching:** Persisted every fetched Surah JSON payload in `localStorage` (`noor_surah_text_v1_*`) inside `quranData.ts` so all 114 Surahs work offline once opened.
   - **Mushaf Flowing Page View vs. Verse Cards:** Added a reading mode toggle (`cards` vs `mushaf`) in `QuranReader.tsx` with continuous inline RTL verses, `﴿١﴾` Arabic-Indic medallions, and a docked translation/Tafsir study card.
   - **Hifdh Memorization Suite:** Added **Hifdh Blur/Self-Test Mode** (tap any blurred verse to reveal) and an **Ayah-Range Looper** (`From Verse X` to `To Verse Y`).
   - **Exact Resume Banner, Multi-Bookmarks, Quick Surahs, Juz Filter & Tafsir Drawer:** Tracked exact `{ surah, ayah }` reading position (`noor_last_read_pos`), added multi-ayah bookmarks (`noor_quran_bookmarks`), Quick-Access Surah pills (*Ayat al-Kursi*, *Al-Kahf*, *Ya-Sin*, *Ar-Rahman*, *Al-Waqi'ah*, *Al-Mulk*), Juz 1–30 filter, 1-tap Copy Ayah, expandable **Tafsir Al-Muyassar** commentary drawer, and `URL.revokeObjectURL()` Blob URL cleanup.
3. **Phase 3 — Interactive Hijri Calendar Grid, Multi-Theme Engine, Zakat & Card Studio Polish:**
   - **7-Column Monthly Hijri/Gregorian Calendar Grid:** Built a full monthly calendar grid in `HijriCalendar.tsx` highlighting White Days (`13–15`), Sunnah Monday/Thursday fasts, Islamic holidays, and an interactive **Moon-Sighting Offset (`-2` to `+2` days)**.
   - **Multi-Theme Engine & Mosque Offsets:** Added **Emerald Dark**, **OLED Pitch Black**, and **Warm Sepia** themes (`data-theme` attribute in `globals.css`), plus **Per-Prayer Minute Adjustments (`±30m`)** and **High-Latitude Rules** in `SettingsModal.tsx`.
   - **Zakat Persistence & Fitrana/Fidyah Calculator:** Added `localStorage` persistence, currency-aware Gold/Silver spot price defaults, and a **Zakat al-Fitr (Fitrana) & Fidyah** calculator tab in `ZakatCalculator.tsx`.
   - **Qibla Calibration & Card Studio Auto-Fit:** Added a Figure-8 magnetometer calibration guide modal in `QiblaCompass.tsx` and upgraded `CardStudio.tsx` with `Outfit` canvas typography, an Arabic calligraphy selector, and automatic vertical overflow font scaling (`contentMaxHeight`).

#### Consequences & Trade-offs
- **Positive:**Zero idle CPU re-renders, 0 Impeccable UI anti-pattern warnings, complete feature parity with top-tier Islamic apps, and full offline resilience.
- **Negative:** None.


---

### [DEC-020] Phases 4-6 Mobile-First Native Shell, Offline App-Shell PWA, Persistent Audio Dock, Color-Coded Tajweed & Data Sovereignty

- **Date:** 2026-12-14
- **Status:** Accepted & Implemented
- **Deciders:** User & Antigravity
- **Tags:** #mobile-first #pwa #offline #audio #tajweed #bottom-sheets #accessibility #privacy

#### Context & Problem Statement
Real-hardware mobile auditing showed that Noor still carried desktop-web tells on phones: `env(safe-area-inset-*)` returned `0px` without `viewport-fit=cover`, `<16px` form inputs forced iOS Safari page zoom, switching tabs unmounted `QuranReader.tsx` and killed active Quran recitation, the live GitHub Pages site lacked a Service Worker and `192x192`/`512x512` icons for offline cold-booting, and `localStorage`'s 5 MB quota constrained full-Quran offline text caching.

#### Decision
1. **Phase 4 (Mobile-Native Shell, True Offline PWA, Wake Lock & Persistent Mini-Player):**
   - Enabled `viewportFit: "cover"`, `interactiveWidget: "resizes-content"`, `100dvh`, `.safe-area-pt`/`.safe-area-pb`, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, coarse-pointer `16px` input sizing, and `inputMode="decimal"`.
   - Self-hosted all UI and Arabic calligraphy fonts via `next/font/google`, generated `192x192`, `512x512` (standard & maskable), and `apple-touch-icon.png` icons, added a basePath-aware Service Worker (`public/sw.js`) + `PwaManager.tsx`, added `useWakeLock.ts`, replaced `alert()`/`confirm()` with `ToastHost.tsx`, and added a persistent `MiniAudioPlayer.tsx` across all tabs.
2. **Phase 5 (Mobile Bottom Sheets, Color-Coded Tajweed, IndexedDB & One-Handed Adhkar):**
   - Built a client-side `quran-tajweed` parser and interactive legend (`src/utils/tajweed.tsx`), added phonetic transliteration, migrated Surah text & Tafsir caches to `IndexedDB` (`src/utils/offlineDb.ts`), extracted `ReaderSettingsSheet.tsx`, slimmed the mobile Quran header to 1 row, and upgraded `AdhkarTasbih.tsx` with a horizontal pill rail, Focus Swipe Deck, `onPointerDown` instant touch response, and Fullscreen Eyes-Free OLED Tasbih.
3. **Phase 6 (Behavioral Habits, Daylight Auto-Sun Theme, Nearby Masjids & JSON Backup):**
   - Added `OnboardingSheet.tsx`, `WorshipHeatmap.tsx` (4-week / 12-week consistency grid), a Daily Ayah Micro-Goal & 1-tap Resume card on `PrayerTimes.tsx`, a 4th `dawn-light` Serene Daylight theme with optional Sunrise/Maghrib auto-switching, 1-tap JSON Backup/Share & Restore in `SettingsModal.tsx`, and a zero-key OpenStreetMap `NearbyMasjidsSheet.tsx`.

#### Alternatives Considered
| Alternative | Pros | Cons | Why Selected / Rejected |
| :--- | :--- | :--- | :--- |
| **Hybrid `IndexedDB` + Scope-Aware `sw.js` + JSON Backup** | 100% offline cold boot, >100 MB text capacity, works on GitHub Pages subpaths, user-owned portable backup | Requires light custom wrapper (~2.5 KB) | **Selected** |
| **External Cloud Sync Backend** | Cross-device live sync | Requires user accounts, hosting cost, and breaks privacy-first zero-tracking guarantee | Rejected to keep \$0 hosting & strict privacy |

#### Consequences & Trade-offs
- **Positive:** Native-grade mobile touch latency, 100% offline cold-bootable Home Screen PWA, uninterrupted cross-tab Quran recitation, color-coded Tajweed learning, and durable user-owned backups.
- **Negative / Risks:** Browser Service Worker caches require cache-version bumping (`SHELL_CACHE`) when static shell semantics change; mitigated via `updatefound` reload toast in `PwaManager.tsx`.

#### Relevant Files & Components
- [`src/app/layout.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/layout.tsx)
- [`src/app/globals.css`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/globals.css)
- [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx)
- [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js)
- [`src/utils/offlineDb.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/offlineDb.ts)
- [`src/utils/tajweed.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/tajweed.tsx)
- [`src/components/MiniAudioPlayer.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MiniAudioPlayer.tsx)
- [`src/components/ReaderSettingsSheet.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/ReaderSettingsSheet.tsx)
- [`src/components/WorshipHeatmap.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/WorshipHeatmap.tsx)
- [`src/components/NearbyMasjidsSheet.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/NearbyMasjidsSheet.tsx)

---

### [DEC-021] Security Hardening, Capacitor 8.5 iOS UIScene Fix & Dependency Remediation

- **Date:** 2026-12-14
- **Status:** Accepted & Implemented
- **Deciders:** User & Antigravity
- **Tags:** #security #capacitor #ios #android #supply-chain #pwa

#### Context
A combined `supply-chain-risk-auditor`, `sharp-edges`, and `capacitor-app-upgrades` (8.5 UIScene) audit identified:
1. `next@16.4.0` carried 10 advisories; `@capacitor/cli`, `@tailwindcss/postcss`, and `postcss` were listed in runtime `dependencies` instead of `devDependencies`, exposing 5 transitive advisories (`cross-spawn`, `glob`, `minimatch`, `tar`, `uuid`) in the production tree.
2. `ios/App/App/Info.plist` retained `<key>UISceneStoryboardFile</key><string>Main</string>` alongside a programmatic `SceneDelegate.swift` (causing a duplicate unused `CAPBridgeViewController` on launch) and omitted `NSLocationWhenInUseUsageDescription`.
3. `src/utils/notifications.ts` did not create the Android `prayer_athan_channel` notification channel (silently dropping alerts on Android 8+), left native alarms scheduled when toggled off, used collision-prone modulo IDs, and referenced root `/favicon.ico` (breaking GitHub Pages subpaths).
4. `src/components/PwaManager.tsx` registered a web Service Worker even inside Capacitor native shells and reloaded immediately without waiting for `controllerchange`.
5. `src/utils/offlineDb.ts` lacked size/count/prefix bounds on JSON backup import; `src/components/NearbyMasjidsSheet.tsx` lacked coordinate validation and `AbortController` timeout/cleanup; `src/components/CardStudio.tsx` opened WhatsApp without `noopener,noreferrer` and cleared `isExporting` before `canvas.toBlob` resolved; `src/utils/tajweed.tsx` had no recursion depth cap; `src/components/QiblaCompass.tsx` listened only to relative `deviceorientation` on Android.

#### Decision
- Upgraded `next` and `eslint-config-next` to `16.5.1`, moved `@capacitor/cli`, `@tailwindcss/postcss`, and `postcss` to `devDependencies`, and ran `npm audit fix` (0 production vulnerabilities via `npm audit --omit=dev`).
- Removed `UISceneStoryboardFile` and added `NSLocationWhenInUseUsageDescription` in `ios/App/App/Info.plist`.
- Hardened `notifications.ts`, `PwaManager.tsx`, `offlineDb.ts`, `NearbyMasjidsSheet.tsx`, `CardStudio.tsx`, `tajweed.tsx`, and `QiblaCompass.tsx`.

#### Verification
- `npx tsc --noEmit`, `npm run build` (Next.js 16.5.1 static export), `npx cap sync` (Android & iOS), and `npm audit --omit=dev` (0 vulnerabilities).


---

### [DEC-021] Structured Country-to-City Directory (68 Countries / 290+ Offline Cities) & OpenStreetMap Town Fallback

- **Date:** 2026-12-14
- **Status:** Accepted & Implemented
- **Deciders:** User & Antigravity
- **Tags:** #location #offline #ux #mobile-first #prayer-times

#### Context & Problem Statement
Previously, `src/data/cities.ts` contained a flat list of 25 cities worldwide (with most countries represented by 0 or 1 city). Users needed to browse by **Country** first and pick from multiple **Cities within each Country**, while automatically matching regional prayer calculation standards.

#### Decision
1. **Hierarchical Offline `COUNTRY_DIRECTORY` ([`src/data/cities.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/cities.ts)):**
   - Structured **68 countries** across **6 world regions** (*Middle East & Gulf*, *Africa*, *South & Central Asia*, *Southeast & East Asia*, *Europe*, *Americas & Oceania*) covering **290+ built-in offline cities** (including 19 cities across Nigeria, 10 in Saudi Arabia, 10 in India, 13 in the USA, 9 in the UK, 8 in Egypt, 8 in Pakistan, 8 in Indonesia, etc.).
   - Attached `recommendedMethod` and `recommendedMadhab` metadata per country, plus `findNearestOfflineCity()` for 0ms offline GPS naming and `searchWorldwideCityOnline()` via OpenStreetMap Nominatim for small towns not in the offline catalog.
2. **Mobile-First Country Accordion & Region Rail ([`SettingsModal.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsModal.tsx) & [`OnboardingSheet.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/OnboardingSheet.tsx)):**
   - Added horizontal region filter pills, expandable country accordions with 2-column city grids (pre-expanding the active country at the top), unified instant search across both country and city names, an auto-match prayer authority toggle, and a 1-tap worldwide map fallback button.

#### Consequences & Trade-offs
- **Positive:** 100% offline access to 290+ cities across 68 countries (~14 KB minified bundle footprint) with zero API keys, paired with unlimited worldwide town search when online.
- **Negative / Risks:** OpenStreetMap Nominatim rate-limits heavy automated polling; mitigated by triggering online lookup only on explicit user button tap when an offline match isn't sufficient.


---

### [DEC-022] Font Preload Diet, Static-HTML LCP Countdown, Modular Quran Reader & Core Unit Test Suite

- **Date:** 2026-12-17
- **Status:** Accepted
- **Deciders:** User & Antigravity
- **Tags:** #performance #accessibility #quran #mobile #testing

#### Context & Problem Statement
A full Lighthouse 12 and live mobile/desktop browser audit surfaced:
1. Root layout preloaded 14 font files (879 KiB), and a client-only `!isMounted` spinner blocked the prayer countdown from painting until hydration finished (mobile LCP 12.9 s, TBT 1.63 s, CLS 0.075).
2. In the Quran reader, mobile viewports (390 px) overflowed horizontally (~729 px) due to uncompressed toolbar/audio controls, Tajweed `font-semibold` and `opacity-55` classes broke Arabic cursive letter joins across `<span>` boundaries, verse 1 duplicated the Opening Bismillah, first desktop `Listen` tap raced background CORS caching, and `QuranReader.tsx` had grown to 111 KB.
3. Contrast/label gaps existed on 9 px pill buttons, `emerald-600` white-text badges, and onboarding/reader `<select>` controls, and the repo lacked automated unit tests.

#### Decision
1. **Font Diet & Static-HTML LCP ([`src/app/fonts.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/fonts.ts), [`src/app/layout.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/layout.tsx), [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx)):** Preload only Outfit (400/600/700) and Amiri (400/700); set `preload: false` on optional Quran calligraphy families and attach their CSS variables on demand. Render the real dashboard and prayer countdown shell directly in static HTML with deterministic initial state and lazy-loaded city/fasting/masjid modules.
2. **Quran Reader Ergonomics & Modularization ([`src/components/quran/`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranToolbar.tsx), [`src/utils/tajweedRules.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/tajweedRules.ts), [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts)):** Extracted memoized `QuranToolbar`, `QuranAudioBar`, `QuranMushafView`, and `QuranVerseCard` components with 44 px touch targets and zero mobile overflow; switched all Tajweed rules to color-only classes; added `stripLeadingBismillah` across Uthmani, Simple, and Tajweed scripts; and preserved synchronous user-gesture audio playback.
3. **Accessibility, Media Fallbacks & Unit Tests ([`tests/noor-core.test.mts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/tests/noor-core.test.mts), [`.github/workflows/deploy.yml`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/.github/workflows/deploy.yml)):** Upgraded pill text sizes (`>=11-12px`), `emerald-700` contrast, `<select>` accessible labels, Media Hub cover fallbacks, `public/robots.txt`, and wired Node's native TypeScript test runner into `npm test` and GitHub Actions CI.

#### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected |
| :--- | :--- | :--- | :--- |
| **Preload all 7 font families** | Zero delay when switching calligraphy | 879 KiB upfront font transfer; 12.9 s mobile LCP | Unacceptable on mobile data networks |
| **On-demand `preload: false` fonts + static-HTML shell** | Immediate LCP paint; ~650 KiB saved upfront | Brief swap when first selecting an optional Quran font | Selected |

#### Consequences & Trade-offs
- **Positive:** Massive reduction in initial font and JS boot payload, intact Arabic cursive ligatures in Tajweed Mushaf/Cards views, responsive 390 px Quran reader, and automated CI regression checks without adding third-party test dependencies.
- **Negative / Risks:** Optional calligraphy fonts (`Scheherazade New`, `Noto Nastaliq`, `Noto Naskh`, `Cairo`) download on first selection in Reader Settings rather than at app boot; `display: "swap"` ensures readable fallback Arabic while the chosen font caches.


---

### [DEC-023] Full Section-by-Section Functional Walkthrough & Cross-Module Reliability Fixes

- **Date:** 2026-12-18
- **Status:** Accepted & Implemented
- **Deciders:** User & Antigravity
- **Tags:** #bugfix #audio #quran #media-hub #card-studio #theme #zakat #adhkar #calendar #testing

#### Context & Problem Statement
A comprehensive code walkthrough paired with live automated headless browser verification across every section and subsection uncovered broken external media/audio endpoints, theme contrast regressions, Juz boundary gaps, and subtle state/interaction bugs:
1. **Prayer Times Athan Preview & Cleanup:** `https://cdn.islamic.network/athan/audio/1.mp3` returned HTTP 403, breaking Athan preview completely; switching tabs did not stop active Athan audio. GPS errors in `usePrayerTimes.ts` failed silently with no toast.
2. **Media Hub:** All 8 curated YouTube IDs in `src/data/mediaData.ts` returned HTTP 404; Audio-Only mode used a hidden 1x1 `opacity-0` iframe blocked on mobile browsers; the modal lacked Escape/backdrop dismissal; favoriting items had no Saved filter tab.
3. **Quran Reader, Juz Filter & Khatmah:** `SURAH_LIST` lacked entries starting in Juz 2 (`2:142`) and Juz 5 (`4:24`), causing Juz 2/5 filters to show 0 Surahs and Khatmah cards to fall back to Al-Fatihah. Opening a Surah from the grid passed `ayahNum = 1`, skipping Opening Bismillah (`0`). Quick-jumping with `autoPlay` played Bismillah instead of the target Ayah and was a no-op when the Surah was already loaded. Switching Qari while paused kept streaming the previous Qari. Offline playback errors caused an infinite skip loop, and `downloadSurahAudio` reported `success: true` even when all fetches failed. Browse controls overflowed 390 px mobile viewports (`417 px`). Tajweed rule `'a'` (Idgham with Ghunnah) was missing.
4. **Card Studio:** Canvas 2D referenced literal font names (`'Amiri'`, `'Cairo'`) instead of resolving Next.js hashed `next/font/google` CSS variables, so all 5 Arabic calligraphy styles rendered identical fallback serif; Story (9:16) preview stretched horizontally; RTL direction and explicit line breaks were not preserved.
5. **Dawn-Light Theme, Adhkar, Zakat, Qibla, Calendar & Settings:** `dawn-light` CSS forced `.text-white` to dark `#0f172a` even inside Eyes-Free OLED Tasbih (`bg-black`), solid `emerald-700` buttons, and unlisted slate opacity backgrounds. Adhkar's `onPointerDown` handler got `pointerHandledRef` stuck after completing a card and triggered counts on scroll touch in List mode. `ZakatCalculator` could overwrite saved state on mount before hydration completed. `QiblaCompass` spun 359 degrees across North (`0/359` wrap). `SettingsModal` and `notifications.ts` had mismatched Adhkar reminder timings and non-disabled sub-toggles.

#### Decision
- Fixed all identified root causes across Prayer Times, Quran Reader, Khatmah, Audio Cache, Tajweed, Adhkar/Tasbih, Qibla, Hijri Calendar, Zakat, Card Studio, Media Hub, Onboarding, Settings, PWA Manager, Service Worker (`noor-app-shell-v3`), and ESLint config (`android/**`, `ios/**` ignored).
- Replaced all 8 Media Hub videos with HTTP-200 verified official YouTube embeds (`youtube-nocookie.com`) plus direct YouTube fallback links and a Saved filter tab.
- Replaced Athan preview with verified HTTP-200 audio + secondary fallback + unmount cleanup.
- Added canonical 30-Juz boundaries (`JUZ_DATA` and `isSurahInJuz`) and regression unit tests in `tests/noor-core.test.mts`.


---

### [DEC-024] Phase 7: Daily Worship Core (Offline Timetable, Muezzin Voices, Heatmap Backfill, Hisn Adhkar, Solar Qibla & Home Masjid)

- **Date:** 2026-12-18
- **Status:** Accepted & Implemented
- **Deciders:** User & Antigravity
- **Tags:** #phase-7 #prayer-times #athan #adhkar #tasbih #qibla #masjid #offline-pwa

#### Context & Problem Statement
Following the `/grill-me` design alignment for Noor's 9-area enhancement roadmap, Phase 7 upgrades the core daily worship surfaces while keeping a strict static-export Web PWA boundary ($0 hosting, zero backend, 100% on-device storage under `noor_*` keys for automatic JSON Backup/Restore compatibility).

#### Decision
1. **Prayer Times, Habits & Alarms (Area 1):**
   - Added [`src/utils/prayerSchedule.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/prayerSchedule.ts) and lazy-loaded [`src/components/MonthlyTimetableSheet.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MonthlyTimetableSheet.tsx) for 100% offline 30-day Gregorian/Hijri schedules with Imsak (-10m), CSV export, and clean print layout.
   - Added [`src/utils/athanAudio.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/athanAudio.ts) with 3 verified Muezzin voices (Makkah, Madinah, Al-Aqsa via `islamcan.com` cached with opaque `no-cors` into `noor-athan-audio-v1` and intercepted offline in `public/sw.js` `noor-app-shell-v4`) plus a 100% offline Web Audio chime fallback; extended [`src/utils/notifications.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/notifications.ts) and [`src/components/SettingsModal.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsModal.tsx) with Pre-Prayer Reminder offsets (`0 / 5 / 10 / 15m` early).
   - Made [`src/components/WorshipHeatmap.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/WorshipHeatmap.tsx) interactive so tapping any day opens an inline past-day prayer editor & excused-day toggle reconciled with Qaza counts in [`src/components/PrayerTimes.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/PrayerTimes.tsx).
   - Added an opt-in collapsible **Daily Sunnah & Nafl Check-In** (`noor_sunnah_tracker_v1`, collapsed by default) and reactive **Home Masjid Iqamah Strip** (`noor_home_masjid_v1`) to `PrayerTimes.tsx`.
2. **Adhkar, Duas & Digital Tasbih (Area 3):**
   - Expanded [`src/data/adhkarData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/adhkarData.ts) from 4 to 12 authentic categories by adding 8 Hisn al-Muslim daily situations (`waking`, `masjid`, `travel`, `anxiety`, `istikhara`, `eating`, `rain`, `ruqyah`) and attaching `quranAudioRef` to Quranic Adhkar.
   - Upgraded [`src/components/AdhkarTasbih.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/AdhkarTasbih.tsx) with smart time-of-day default selection, hybrid audio (EveryAyah Qari for Quranic Adhkar using offline cache first, Arabic Web Speech TTS for prophetic Duas), horizontal touch swipe navigation in Focus Deck mode, and user-created Custom Tasbih presets (`noor_custom_tasbih_v1`).
3. **Qibla Compass & Nearby Masjids (Area 4):**
   - Added offline NOAA astronomical solar azimuth & altitude math (`calculateSolarPosition`, `getSolarQiblaGuidance`) in [`src/utils/qibla.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/qibla.ts), rendered a live Sun marker on the compass dial plus a Compass-Free Sun & Map Verification card in [`src/components/QiblaCompass.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QiblaCompass.tsx).
   - Added Home Masjid & Local Iqamah/Jumu'ah pinning (manual or from discovered OpenStreetMap results) in [`src/components/NearbyMasjidsSheet.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/NearbyMasjidsSheet.tsx), synced live to the Prayer Home screen via `noor:home-masjid-updated`.

#### Verification
- 19/19 unit tests passing (`npm test`), Next.js 16 static export clean (`npm run build`), `impeccable detect --json` returned `[]`, and 57/57 live headless Edge 390px mobile E2E checks passing with 0 console errors and 0 page errors.


---

### [DEC-025] Phase 8: Deep Quran & Study Suite (Offline Storage Manager, Hifdh Delay, Full-Text Search, Bookmark Folders & Notes, Madani Pages, Word-by-Word & Haram Taraweeh)

- **Date:** 2026-12-18
- **Status:** Accepted & Implemented
- **Deciders:** User & Antigravity
- **Tags:** #phase-8 #quran #hifdh #offline-pwa #word-by-word #search #madani-mushaf

#### Context & Problem Statement
Following the approved Phase 8 blueprint for Area 2 (Quran Reader & Study Suite), users needed richer offline storage controls, adjustable pause intervals for memorization repetition, full-text verse search that works both online and offline, organized bookmarks with private study notes, canonical Madani 604-page markers, hands-free reading scroll, optional word-by-word meanings without breaking Arabic Tajweed cursive joins, and authentic full-Surah playback for Sheikh Ali Jaber's Haram Taraweeh recordings.

#### Decision
1. **Pure Study Utilities & IndexedDB Prefix Scanning:**
   - Created [`src/utils/quranStudy.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/quranStudy.ts) for `Surah:Ayah` reference parsing, diacritic-insensitive Arabic normalization, local offline verse search, Hifdh delay clamping (`0..10s`), Auto-Scroll pacing, Madani 604-page lookup, bookmark folder normalization, private note persistence (`noor_quran_notes_v1`), and Quran.com v4 word-by-word parsing.
   - Added `idbGetAllByPrefix` in [`src/utils/offlineDb.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/offlineDb.ts) so offline verse search scans all locally cached Surahs in IndexedDB while excluding bulky `noor_wbw_` caches from portable JSON backups.
2. **Downloads & Storage Manager (`ReaderSettingsSheet.tsx`, `audioCache.ts`, `quranData.ts`):**
   - Surfaced live CacheStorage audio size (`getAudioCacheStorageUsage`) and per-Surah breakdown (`getCachedSurahsBreakdown`) with per-Surah delete and Clear All Audio.
   - Added 1-tap cancellable **Download Juz 30 Audio** (`downloadJuz30Audio`) and **Download All 114 Surahs Text Offline (~6 MB)** (`downloadAllSurahsTextOffline`) with live progress bars.
3. **Hifdh Repeat-Delay Slider, Full-Text Search, Folders & Notes:**
   - Exposed `hifzDelaySeconds` (`0s..10s`) inside the Hifdh Tools tab of [`src/components/ReaderSettingsSheet.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/ReaderSettingsSheet.tsx), persisted in `noor_hifz_delay_seconds`.
   - Added a **Verses Search** mode on [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx) that surfaces instant offline IndexedDB matches first and merges AlQuran.cloud full-Quran online results in parallel, plus direct `Surah:Ayah` jumps.
   - Upgraded Saved Verses with Bookmark Folders (`All`, `Duas`, `Memorizing`, `Reflections`, plus custom folders under `noor_quran_bookmark_folders_v1`) and private per-verse reflection notes (`noor_quran_notes_v1`) editable inline in both Card and Mushaf views.
4. **Madani 604-Page Markers, Hands-Free Auto-Scroll, Opt-in Word-by-Word & Haram Taraweeh:**
   - Cached AlQuran.cloud canonical `page` numbers (`1..604`) alongside Surah data and rendered Madani page dividers and badges in [`src/components/quran/QuranVerseCard.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranVerseCard.tsx) and [`src/components/quran/QuranMushafView.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranMushafView.tsx).
   - Added hands-free silent reading Auto-Scroll (`Off / Slow / Medium / Fast`, `noor_quran_autoscroll_pace`) via `requestAnimationFrame` with automatic touch/wheel pause and toolbar quick-cycle control ([`src/components/quran/QuranToolbar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranToolbar.tsx)).
   - Added opt-in **Word-by-Word Meaning & Audio** (`noor_quran_wbw_enabled`, OFF by default to keep cursive Tajweed intact), backed by Quran.com v4 API cached permanently in IndexedDB (`noor_wbw_v1_*`).
   - Distinguished `ali_jaber_haram` (`playbackMode: "full-surah"`) from `ali_jaber` Studio Murattal with a dedicated interactive seekable scrub bar and `-15s / +15s` transport controls in [`src/components/quran/QuranAudioBar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranAudioBar.tsx).

#### Verification
- 24/24 unit tests passing (`npm test`), Next.js 16 static export clean (`npm run build`), `impeccable detect --json` returned `[]`, and 69/69 live headless Edge 390px mobile E2E checks passing with 0 console errors, 0 page errors, and 0 horizontal overflows.


---

### [DEC-026] Phase 9: Lifestyle Tools, Creative Studio, Media, Localization, Accessibility & Capacitor Native Sync

- **Date:** 2026-12-18
- **Status:** Accepted & Implemented
- **Deciders:** User & Antigravity
- **Tags:** #phase-9 #hijri #fasting #zakat #card-studio #media-hub #i18n #rtl #accessibility #capacitor

#### Context & Problem Statement
To complete the 9-area enhancement roadmap approved via `/grill-me`, Phase 9 expands Noor's seasonal worship tools, creative card studio, distraction-free media hub, accessibility and multilingual support, and synchronizes the verified static web build plus offline native notification audio into the Android and iOS Capacitor shells.

#### Decision
1. **Area 5 — Hijri Calendar & Unified Fasting Sync:**
   - Extended [`src/utils/hijri.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/hijri.ts) with exact offline `hijriToGregorian`, `findNextIslamicEventDate`, and RFC 5545 `generateIslamicEventsIcs` (`.ics` export for Apple and Google Calendar).
   - Created [`src/utils/fastingLogs.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/fastingLogs.ts) (`noor_fasting_logs_v2`, auto-migrating legacy `noor_fasting_logs`) shared live between [`src/components/HijriCalendar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/HijriCalendar.tsx) and [`src/components/FastingTracker.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/FastingTracker.tsx) for Ramadan, Sunnah, Shawwal (6-day counter), and Qaza Makeup fast tracking.
2. **Area 6 — Zakat, Multi-Karat Gold, Live Spot Rates & Hawl Payout Log:**
   - Extended [`src/utils/zakat.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/zakat.ts) and [`src/components/ZakatCalculator.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/ZakatCalculator.tsx) with 24K/22K/21K/18K pure gold conversion (`calculatePureGoldGrams`), zero-key optional live XAU/XAG spot price refresh (`fetchLiveMetalSpotPrices`), annual Hawl anniversary tracking, partial Zakat payout history (`noor_zakat_history_v1`), dated snapshots, and print-ready summary formatting.
3. **Area 7 — Card Studio Enhancements:**
   - Upgraded [`src/components/CardStudio.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/CardStudio.tsx) with a built-in Surah and Ayah loader (offline IndexedDB + online), offline procedural Canvas 2D vector overlays (Eight-Point Star lattice, Mihrab Arch, Minimal Clean), device-only local photo background with automatic dark readability scrim, Arabic/English font-size scale sliders, and a 1920x1080 (16:9) Wallpaper preset alongside Square (1:1) and Story (9:16).
4. **Area 8 — Media Hub Personal Library, Series, Watched & Quran Radio:**
   - Extended [`src/data/mediaData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/mediaData.ts) and [`src/components/MediaHub.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaHub.tsx) with a Personal YouTube library (`noor_custom_media_v1`, oEmbed auto-title + manual fallback), Watched toggle (`noor_watched_media_v1`), Series grouping view, and a direct MP3 Quran Audio Radio strip (`QURAN_RADIO_STREAMS`) that plays even when YouTube embeds are restricted.
5. **Area 9 — Localization, Senior Accessibility, Service Worker v5 & Capacitor Sync:**
   - Created [`src/i18n/translations.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/i18n/translations.ts) supporting English (LTR), Arabic (RTL), and French (LTR) under `noor_ui_lang`, wired into [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx), [`src/components/Navbar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/Navbar.tsx), [`src/components/BottomNav.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/BottomNav.tsx), and [`src/components/SettingsModal.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsModal.tsx).
   - Added Senior / Large-Text Accessibility Mode (`noor_large_text_mode`, `data-large-text="true"`) and clean print rules in [`src/app/globals.css`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/globals.css).
   - Bumped [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) app-shell cache to `noor-app-shell-v5`, bundled offline `athan.wav` into `android/app/src/main/res/raw/athan.wav` and `ios/App/App/athan.wav`, and ran `npx cap sync`.

#### Verification
- 29/29 unit tests passing (`npm test`), Next.js 16 static export clean (`npm run build`), `impeccable detect --json` returned `[]`, `npx cap sync` succeeded across Android and iOS, and 81/81 live headless Edge 390px mobile E2E checks passed with 0 console errors, 0 page errors, and 0 horizontal overflows.


---

### [DEC-027] Warm Light (Ivory Parchment) & Refined 5-Theme General Appearance Engine

- **Date:** 2026-12-18
- **Status:** Accepted & Implemented
- **Deciders:** User & Antigravity
- **Tags:** #themes #warm-light #light-mode #accessibility #css #capacitor

#### Context & Problem Statement
The general theme selector previously included three dark surfaces (`emerald-dark`, `oled-black`, and dark brown `sepia`) and only one cool mint-white light option (`dawn-light`). Users requested both clean Light and Warm Light appearance options across the entire app.

#### Decision
- Expanded `AppTheme` in [`src/types/index.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/types/index.ts) to 5 themes: `emerald-dark` (Emerald Night), `oled-black` (OLED Pitch), `sepia` (Warm Dark), `dawn-light` (Light / Crisp Daylight), and `warm-light` (Warm Light / Ivory Parchment).
- Added full WCAG high-contrast `[data-theme="warm-light"]` overrides in [`src/app/globals.css`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/globals.css) (`#faf4e8` parchment canvas, `#fffdf8` ivory cards, `#efe4d1` sand interactive pills, `#231a12` warm espresso ink text) with `.preserve-dark` placed after both light themes so pitch-dark overlays (Eyes-Free Tasbih, Media Player, Toasts) never lose contrast.
- Updated [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx) (status-bar `theme-color`, Navbar cycling, and warm-aware Auto-Sun switching between `warm-light` daytime and `sepia` nighttime), [`src/components/Navbar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/Navbar.tsx), [`src/components/SettingsModal.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsModal.tsx) (color-swatch theme cards), and bumped [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v6` followed by `npx cap sync`.

#### Verification
- 29/29 unit tests passing (`npm test`), Next.js 16 static export clean (`npm run build`), `impeccable detect --json` returned `[]`, `npx cap sync` succeeded across Android and iOS, and 83/83 live headless Edge 390px mobile E2E checks passed (including `warm-light` `#faf4e8` verification and `dawn-light` verification) with 0 console errors and 0 horizontal overflows.


---

### [DEC-028] Multi-Edition Full English Scholarly Tafsir Suite (Al-Mukhtasar, Ibn Kathir, Ma'arif al-Qur'an, Al-Jalalayn)

- **Date:** 2026-12-18
- **Status:** Accepted & Implemented
- **Deciders:** User & Antigravity
- **Tags:** #quran #tafsir #english-exegesis #offline-pwa #indexeddb

#### Context & Problem Statement
Previously, `fetchAyahTafsir` paired Arabic `ar.muyassar` with `en.yusufali`, which is a verse translation rather than a scholarly commentary. Users requested full English Tafsir alongside the Arabic commentary.

#### Decision
- Upgraded [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts) with 4 verified, zero-key, CORS-enabled scholar-translated English Tafsir editions (`ENGLISH_TAFSIR_EDITIONS`) via jsDelivr (`spa5k/tafsir_api`) with Quran.com v4 fallback for Ibn Kathir and AlQuran.cloud fallback for Arabic Al-Muyassar:
  1. `en-tafsir-al-mukhtasar` (Al-Mukhtasar Concise English, default)
  2. `en-tafisr-ibn-kathir` (Tafsir Ibn Kathir Full English)
  3. `en-tafsir-maarif-ul-quran` (Ma'arif al-Qur'an by Mufti Muhammad Shafi)
  4. `en-al-jalalayn` (Tafsir al-Jalalayn English)
- Cached fetched English and Arabic Tafsir entries permanently in IndexedDB (`noor_tafsir_v2_*` and `noor_tafsir_ar_v2_*`, excluded from JSON backup), while persisting the user's preferred edition under `noor_preferred_tafsir_edition` (automatically included in JSON backup).
- Built reusable [`src/components/quran/QuranTafsirPanel.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranTafsirPanel.tsx) shared across [`src/components/quran/QuranVerseCard.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranVerseCard.tsx) and [`src/components/quran/QuranMushafView.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranMushafView.tsx), featuring edition pills, `Both / English / Arabic` display tabs, Copy Tafsir button, and a bounded scrollable reading pane.
- Bumped [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v7` and synced Capacitor Android/iOS (`npx cap sync`).

#### Verification
- 30/30 unit tests passing (`npm test`), Next.js 16 static export clean (`npm run build`), targeted ESLint 0 errors, `impeccable detect --json` returned `[]`, `npx cap sync` succeeded, and 85/85 live headless Edge 390px mobile E2E checks passed with 0 console errors, 0 page errors, and 0 horizontal overflows.


### [DEC-029] Full Hisn al-Muslim Library tab in Adhkar (2026-12-20)

#### Context
The Adhkar screen had 12 curated sections with about 37 adhkar (Morning had 6, Evening 4), which users found too limited.

#### Decision
- Added a **Library** tab ([`src/components/HisnLibrary.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/HisnLibrary.tsx)) with all 132 chapters and 267 adhkar of Hisn al-Muslim, searchable in English and in Arabic (diacritics ignored), with per-dhikr tap counters and Copy.
- Data comes from the MIT-licensed `YousefAsalya/Islamic-Pro-azkar-API` (Arabic + English merged by id into [`src/data/hisnLibrary.json`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/hisnLibrary.json), about 184 KB). It is loaded lazily with a dynamic import so the main bundle does not grow. License text and attribution are in [`THIRD_PARTY_NOTICES.md`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/THIRD_PARTY_NOTICES.md) and in the tab footer.
- `rn0x/hisn_almuslim_json` was rejected because the repository has no license.
- The dataset has no transliteration and no hadith references, so the Library does not show them. The 12 curated sections keep their references and benefits and stay on top.
- Bumped `public/sw.js` to `noor-app-shell-v9`.

#### Verification
- 38/38 unit tests (new data-integrity test), `tsc`, ESLint and `npm run build` clean; 6 new Library checks pass in the 390px headless Edge walkthrough with 0 console errors, 0 page errors and no horizontal overflow.

### [DEC-030] Apply Crescent Noor icon & Emerald Nightfall splash across Web, Android & iOS (2026-12-20)

#### Context
Android still carried the default blue Capacitor placeholder launcher icon and white splash screen, and the PWA icon had rounded corners baked into its square PNG. After reviewing the 5x5 studio in [`docs/demo/index.html`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/docs/demo/index.html), the user selected **Crescent Noor** + **Emerald Nightfall**.

#### Decision
- Generated 34 crisp PNG assets from the Crescent Noor vector and Emerald Nightfall layout:
  - Web/PWA (`public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` with 72% safe zone, `apple-touch-icon.png`).
  - Android adaptive foreground layers (`mipmap-*/ic_launcher_foreground.png`), legacy square & round icons (`ic_launcher.png`, `ic_launcher_round.png`), radial emerald `drawable/ic_launcher_background.xml`, `#052920` `values/ic_launcher_background.xml`, Android 12+ `values-v31/styles.xml`, and all 11 portrait/landscape `drawable*/splash.png` files.
  - iOS opaque 1024x1024 `AppIcon-512@2x.png` and 2732x2732 `Splash.imageset/splash-2732x2732*.png`.
- Updated `public/manifest.json` (`background_color: #041712`, `theme_color: #063327`) and bumped `public/sw.js` to `noor-app-shell-v10`.

#### Verification
- Visually inspected `icon-512.png`, `icon-maskable-512.png`, `ic_launcher_foreground.png`, and `drawable-port-xxhdpi/splash.png`; verified `npm test`, `npm run build`, and `npx cap sync`.

### [DEC-031] Raise app readability floor and splash screen lettering (2026-12-21)

#### Context
The user reported that lettering felt small across both the app screens (where 235 places used hardcoded `9px`/`10px`/`11px` utility classes that bypassed `html { font-size }` and Senior Large-Text Mode) and the Emerald Nightfall splash screen.

#### Decision
- Raised root font size in [`src/app/globals.css`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/globals.css) to `106.25%` (`17px` default) and overrode `.text-[9px]`, `.text-[10px]` (`0.72rem`), and `.text-[11px]` (`0.78rem`) into scalable `rem` units so every label scales cleanly in both standard mode and Senior Large-Text Mode (`118.75%`, `19px`).
- Hardened [`src/components/Navbar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/Navbar.tsx) mobile layout (`flex-1 overflow-hidden` on brand, `shrink-0` on action buttons, hide `نُور` pill below `sm`, tighten city pill width) to prevent header overlap in Large-Text Mode at 390px.
- Regenerated all 14 Android and iOS splash PNGs with noticeably larger `نُور`, `NOOR`, and footer lettering (`minDim * 0.175` Arabic, `0.078` English, `0.037` footer at higher contrast).
- Bumped [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v11`.

#### Verification
- ESLint on `Navbar.tsx` clean (0 errors, 0 warnings); `npm test` 38/38 passed; `npm run build` and `npx cap sync` clean; headless Edge 390x844 verified `htmlFs=17px` (`text-[11px]=13.26px`) and Large-Text `htmlFs=19px` (`text-[11px]=14.82px`) with `overflow: false` across Prayer, Quran, Adhkar, and Qibla; visually inspected updated splash and both mobile screenshots.

### [DEC-032] Bundle real Muezzin Adhan MP3s, Doze-safe alarms, missing icon & per-voice channels (2026-12-21)

#### Context
The user reported that the Adhan did not call out at prayer times. Auditing `src/utils/notifications.ts` and `android/app/src/main/res/` uncovered four root causes:
1. `athan.wav` was only a 2.6s synthetic chime instead of an actual Adhan recording.
2. `LocalNotifications.schedule` omitted `allowWhileIdle: true`, so Android Doze deferred alarms with `setExact` instead of `setExactAndAllowWhileIdle`.
3. `smallIcon: "ic_stat_name"` did not exist in `android/app/src/main/res/drawable/`.
4. All alerts shared one locked Android channel (`prayer_athan_channel`), mixing silent reminders with prayer calls and preventing voice changes from updating the channel sound.

#### Decision
- Bundled `athan_makkah.mp3` (655 KB), `athan_madinah.mp3` (546 KB), and `athan_aqsa.mp3` (958 KB) into `android/app/src/main/res/raw/`, keeping `athan.wav` for the Gentle Chime voice and iOS (<30s sound cap).
- Added monochrome white vector `android/app/src/main/res/drawable/ic_stat_name.xml` and `RECEIVE_BOOT_COMPLETED` permission to `AndroidManifest.xml`.
- Upgraded [`src/utils/notifications.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/notifications.ts) with dedicated per-voice channels (`noor_athan_*_v2`, importance 5 for Adhan voices), a separate quiet `noor_adhkar_reminders_v2` channel (importance 3), legacy `prayer_athan_channel` cleanup, `allowWhileIdle: true`, web-tab `playWebAthanAudio`, and `scheduleTestAthanNotification` (id `99999`, preserved across reschedules).
- Added a **Test Athan (10s)** action on native platforms and an OEM battery-optimization tip in [`src/components/SettingsModal.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsModal.tsx).
- Bumped [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v12` and noted audio provenance in [`THIRD_PARTY_NOTICES.md`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/THIRD_PARTY_NOTICES.md).

#### Verification
- `tsc --noEmit` clean, ESLint 0 errors (1 pre-existing warning), `npm test` 38/38 passed, `npm run build` and `npx cap sync` clean.

### [DEC-033] Loudness-normalize bundled Adhan audio for phone speakers (2026-12-21)

#### Context
Live phone testing on the Infinix X697 confirmed that the real Isha Adhan fired on time at 19:50, but sounded too quiet. Phone `STREAM_NOTIFICATION` volume was already high (13/15), and measuring the bundled MP3s showed low mastering levels (`-17.9 dB` RMS / `-4.7 dB` peak for Makkah, `-17.8 dB` RMS for Madinah, `-16.8 dB` RMS for Al-Aqsa, `-19.3 dB` RMS for `athan.wav`).

#### Decision
- Converted all 3 Adhan files to mono loudness-normalized 64 kbps AAC `.m4a` (`highpass=120Hz`, gentle `acompressor`, `loudnorm=I=-9.5:TP=-0.3:LRA=7`, `alimiter`) and removed the duplicate `.mp3` resources. Measured loudness rose to `-9.5 dB` RMS / `-0.4 dB` peak (Makkah, +8.4 dB), `-11.3 dB` RMS (Madinah, +6.5 dB), and `-10.3 dB` RMS (Al-Aqsa, +6.5 dB).
- Boosted `athan.wav` (Android & iOS) by +6 dB with limiting (`-19.3 dB` -> `-12.8 dB` RMS, `-0.6 dB` peak).
- Bumped Android Adhan channels to `v3` (`noor_athan_*_v3`) in [`src/utils/notifications.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/notifications.ts) and cleaned up `v2` channels on launch. Bumped [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v13`.

#### Verification
- Verified post-boost RMS/peak via Edge `AudioContext.decodeAudioData`; checked `tsc`, ESLint, `npm test`, `npm run build`, `npx cap sync`, rebuilt Capacitor 9 APK, installed on Infinix X697, and confirmed `v3` channels active.

### [DEC-034] Background audio foreground service, persistent MediaHub & explicit MediaSession handlers (2026-12-21)

#### Context
The user asked to verify and fix background playback for Quran and Media Hub. Auditing revealed three gaps:
1. Android lacked a foreground `mediaPlayback` service and partial wake/Wi-Fi locks, so locked-screen playback and verse-to-verse advance could be halted by Doze/OEM power management.
2. `src/app/page.tsx` unmounted `<MediaHub />` when switching tabs, stopping Direct Quran Audio Radio immediately, and `MediaHub` had no `navigator.mediaSession` metadata or controls.
3. `QuranReader` wired both lock-screen `play` and `pause` events to `togglePlayPause()`, which could invert playback state during OS audio interruptions.

#### Decision
- Added native Android [`MediaPlaybackService.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/MediaPlaybackService.java) (`foregroundServiceType="mediaPlayback"`, silent ongoing `noor_media_playback_v1` notification with `ic_stat_name`, timed `PARTIAL_WAKE_LOCK` + `WifiLock`, clean teardown on stop/task removal), [`NoorMediaPlugin.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/NoorMediaPlugin.java), registered in [`MainActivity.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/MainActivity.java), and declared `WAKE_LOCK`, `FOREGROUND_SERVICE`, and `FOREGROUND_SERVICE_MEDIA_PLAYBACK` in `AndroidManifest.xml`.
- Added owner-guarded bridge [`src/utils/backgroundAudio.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/backgroundAudio.ts) so stopping idle radio never releases an active Quran wake lock.
- Fixed explicit `play`, `pause`, and `stop` handlers + 512px artwork + foreground sync in [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx).
- Kept `<MediaHub />` mounted once visited in [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx), added `MediaSession` + foreground sync for Direct Quran Audio Radio and direct MP3 lectures in [`src/components/MediaHub.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaHub.tsx), hid YouTube `<iframe>` on tab leave, and documented YouTube's locked-screen embed policy inline.
- Bumped [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v14`.

#### Verification
- `tsc --noEmit` clean, ESLint 0 errors, `npm test` 38/38 passed, `npm run build` and `npx cap sync` clean. Compiled & installed on Capacitor 9 Android build.

### [DEC-035] Full 114-Surah Quran MP3 Library & Reciter Switcher in Media Hub (2026-12-21)

#### Context
The user chose Option 3 so Direct Quran Audio Radio lets users choose from all available full-surah reciters and switch freely while browsing all 114 surahs offline or online.

#### Decision
- Added `getAllCachedAudioUrls()` in [`src/utils/audioCache.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/audioCache.ts) for single-pass Cache Storage status checks across all 114 surahs.
- Built [`src/components/MediaQuranLibrary.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaQuranLibrary.tsx) reusing `RECITERS` (all 11 full-surah reciters) and `SURAH_LIST` from `src/data/quranData.ts`, featuring a persistent reciter selector (`noor_media_quran_reciter_v1`), **Quick Picks (5)** vs **All 114 Surahs**, search by number/name/Arabic, **Offline Only** filter, **Save Juz 30** batch downloader with Cancel, and per-surah Play/Pause + Save/Delete controls.
- Wired `MediaQuranLibrary` into [`src/components/MediaHub.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaHub.tsx) sharing the persistent `<audio>` player, lock-screen `MediaSession`, Android `MediaPlaybackService`, and continuous next-surah auto-advance on `onEnded`.
- Bumped [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v15`.

#### Verification
- `tsc --noEmit` clean, ESLint 0 errors (2 pre-existing `<img>` warnings), `npm test` 38/38 passed, `npm run build` and `npx cap sync` clean.
- Headless Edge 390x844 verified 11 reciters selectable & persisted, 114 surah rows rendered with `overflow: false`, and live search (`Mulk` -> 1 match) with 0 page errors.

---

### [DEC-036] WhatsApp-grade mobile type scale & Android pinch-zoom trade-off (2026-12-22)
- **Status:** Accepted
- **Context:** After `[DEC-031]` lifted `.text-[10px]` to `0.72rem` (12.2px) and `.text-[11px]` to `0.78rem` (13.3px), Tailwind's default `text-xs` (`0.75rem` = 12.75px, used on ~476 lines) remained smaller than `text-[11px]`, inverting title/subtitle hierarchy (for example in Settings rows where `text-xs font-bold` titles sat smaller than `text-[11px]` descriptions) and leaving UI copy noticeably smaller than WhatsApp Android (14-16sp). The user also asked whether pinch-zoom can work and what trade-offs apply.
- **Decision:**
  - Override Tailwind v4 `@theme` tokens in [`src/app/globals.css`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/globals.css): `--text-xs: 0.875rem` (14.875px normal / 16.625px Large-Text) and `--text-sm: 0.9375rem` (15.9375px normal / 17.8125px Large-Text) with comfortable line heights (`1.45` and `1.48`), keeping headings and countdown clocks proportional without inflating `html` font-size further.
  - Adjust unlayered floor overrides so hierarchy is strictly ascending: `text-[9px]`/`text-[10px]` (`0.75rem` = 12.75px) < `text-[11px]` (`0.8125rem` = 13.8125px) < `text-xs` (`0.875rem` = 14.875px) < `text-sm` (`0.9375rem` = 15.9375px) < `text-base` (`1rem` = 17px).
  - Fix two narrow-mobile wrapping glitches uncovered by 360px/390px verification: wrap the Moon-Sighting Offset card in [`src/components/HijriCalendar.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/HijriCalendar.tsx) and wrap the Calculation Location action buttons in [`src/components/PrayerTimes.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/PrayerTimes.tsx).
  - Bump [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v16`.
  - Leave Capacitor Android `zoomEnabled` at its default (`false`) for now pending user choice after explaining trade-offs (global pinch-zoom causes horizontal panning and oversized fixed bars; text-scale controls or Android system font scaling reflow cleanly like WhatsApp).

#### Verification
- `npm test` 38/38 passed, `npm run build` clean (static export).
- Headless Edge checked `Prayer`, `Quran`, `Adhkar`, `Qibla`, `Calendar`, and `Settings` at 390x844 plus `Prayer` in both Normal and Large-Text modes at 360x800 and 390x844: `navClipped: []`, `overflow: false`, `sw === iw` on every case (`12.75px` < `13.8125px` < `14.875px` < `15.9375px`).

---

### [DEC-037] Android pinch-to-zoom & live system Display Font Size sync (2026-12-22)
- **Status:** Accepted
- **Context:** Following `[DEC-036]`, the user explicitly approved enabling pinch-to-zoom in the Android app and wiring Android's system Display Font Size setting (`Configuration.fontScale`) into Noor so text scales like WhatsApp without relying solely on manual toggles.
- **Decision:**
  - Set `android: { zoomEnabled: true }` in [`capacitor.config.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/capacitor.config.ts) and configure `MainActivity.java` (`onCreate` + `onResume`) with `setSupportZoom(true)`, `setBuiltInZoomControls(true)`, and `setDisplayZoomControls(false)` so pinch-to-zoom works without floating `+/-` buttons.
  - Lock Chromium WebView's internal `setTextZoom(100)` in [`MainActivity.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/MainActivity.java) so Android never double-scales on top of CSS.
  - Add `getSystemFontScale()` to the existing [`NoorMediaPlugin.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/NoorMediaPlugin.java) (zero new npm dependencies), bridged through [`src/utils/backgroundAudio.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/backgroundAudio.ts).
  - Add pure clamping helper [`src/utils/systemFontScale.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/systemFontScale.ts) (`[0.9, 1.35]` range, capping combined scale with Noor Large-Text Mode at `143.44%` / ~22.95px root font size) and apply `--noor-sys-font-scale` live on launch and `visibilitychange` in [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx) and [`src/app/globals.css`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/globals.css).
  - Bump [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v17`.

---

### [DEC-038] Expand all 12 main Adhkar tabs from 37 to 117 authentic items (2026-12-22)
- **Status:** Accepted
- **Context:** Although `[DEC-029]` bundled 132 chapters / 267 adhkar inside the **Library** tab (`src/data/hisnLibrary.json`), the 12 main Adhkar tabs (`Morning`, `Evening`, `After Salah`, `Before Sleep`, plus 8 Hisn daily chips) still showed only 37 items total (6 Morning, 4 Evening, 5 After Salah, 4 Sleep, 2-3 per situation), so users still experienced Adhkar as limited.
- **Decision:**
  - Enrich all 12 categories in [`src/data/adhkarData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/adhkarData.ts) directly from the MIT-licensed offline [`src/data/hisnLibrary.json`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/hisnLibrary.json) (zero duplicated Arabic prose, zero new network/license exposure), raising the 12 main tabs from **37 to 117 authentic items** while preserving all existing IDs, transliterations, benefits, and Qari audio refs.
  - Keep morning-only wording (`أَصْبَحْنَا`) out of **Evening**, skip duplicate entries already curated in each category, and attach clean titles plus `Hisn al-Muslim (Ch. X)` references honestly.
  - Surface item counts on the primary tabs (`Morning 23`, `Evening 18`, `After Salah 11`, `Before Sleep 12`, `Library 267`) and Hisn chips, hide blank transliteration lines, and add a direct **Full Hisn al-Muslim Library** jump card at the bottom of every category in [`src/components/AdhkarTasbih.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/AdhkarTasbih.tsx).
  - Bump [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v18` and strengthen `tests/noor-core.test.mts` to verify total count (`>= 110`), global ID uniqueness, and clean Arabic wrappers.

---

### [DEC-039] Nigeria-first Sunni scholar showcase & scholar-scoped cross-platform search (2026-12-22)
- **Status:** Accepted
- **Context:** The user requested that Media Hub showcase popular Nigerian Sunni scholars first, followed by global Sunni scholars, and keep searches scoped to those scholars across platforms like YouTube and Facebook.
- **Decision:**
  - Reorder and expand `POPULAR_SPEAKERS` in [`src/data/mediaData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/mediaData.ts) to 7 Nigerian Sunni scholars first (Sheikh Ja'far Mahmud Adam, Prof. Sani Umar R/Lemo, Prof. Isa Ali Pantami, Dr. Bashir Aliyu Umar, Sheikh Albani Zaria, Prof. AbdulRazzaq Alaro, Dr. Sharafuddeen Gbadebo Raji), followed by 6 global Sunni speakers/artists (Mufti Menk, Dr. Omar Suleiman, Dr. Yasir Qadhi, Nouman Ali Khan, Sheikh Assim Al-Hakeem, Maher Zain).
  - Prepend 7 real, YouTube `oEmbed`-verified embeddable lectures (`ng-1` to `ng-7`) to `CURATED_MEDIA` so Nigerian Sunni media leads the showcase (`17` curated videos total).
  - Filter in-app catalog/search via `isApprovedSunniMediaItem()` (approved Sunni scholars, reciters, curated family channels, and user's own saved items).
  - Replace the single unrestricted YouTube search link in [`src/components/MediaHub.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaHub.tsx) with scholar-scoped cross-platform search links (`YouTube`, `Facebook`, `TikTok`, `Web (YT/FB/X)`) plus `NG Sunni / Global / All Sunni` scope pills and an honest note explaining why live third-party search cannot run keyless from a static app (YouTube Data API v3 requires a private key with 100-unit search quota; Meta/TikTok restrict unauthenticated keyword search).
  - Bump [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v19`.

---

### [DEC-040] Searchable 40-scholar Sunni Directory Picker & cross-category search hint (2026-12-22)
- **Status:** Accepted
- **Context:** Rather than choosing a static subset of Nigerian scholars for everyone, the user asked for users to search and pick scholars themselves while keeping choices strictly limited to Sunni Muslim scholars.
- **Decision:**
  - Expand `SUNNI_SCHOLAR_DIRECTORY` in [`src/data/mediaData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/mediaData.ts) to **40 vetted Sunni scholars** (34 Nigerian Sunni scholars first, spanning Hausa, English, Yoruba, and Arabic across North, South-West, and North-Central/Abuja, followed by 6 global Sunni speakers/artists).
  - Add pure allowlist sanitizers (`sanitizeSelectedScholarIds`, rejecting non-directory IDs and falling back to the 13 starter picks) and multi-field filtering (`filterSunniScholars` by name, city, language, specialty, region, and orientation).
  - Add [`src/components/SunniScholarPicker.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SunniScholarPicker.tsx) mobile-first bottom sheet / modal with live search, orientation/region filter chips, quick presets (`Starter (13)`, `Ahlus-Sunnah`, `All Nigeria (34)`, `Yoruba`, `English`), archival tags, and persistent `localStorage` (`noor_selected_sunni_scholars_v1`).
  - Wire picker into [`src/components/MediaHub.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaHub.tsx), add a `"Show X match(es) in All Media"` button when a category filter hides matching videos, and display 1-tap scholar-scoped external links when a picked scholar has 0 local curated videos yet.
  - Bump [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v20`.

---

### [DEC-041] Open-ended custom Sunni scholar additions inside picker (2026-12-22)
- **Status:** Accepted
- **Context:** After `[DEC-040]` shipped the 40-scholar Sunni Directory Picker, the user clarified that the scholar list should be open-ended rather than capped at 40 entries, while staying focused on Sunni Muslim scholars.
- **Decision:**
  - Keep the 40 starter Sunni scholars (34 Nigerian + 6 Global) and add user-created custom scholars stored locally in `localStorage` (`noor_custom_sunni_scholars_v1`, validated and capped at 100 entries via `createCustomScholar` / `sanitizeCustomScholars` in [`src/data/mediaData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/mediaData.ts)).
  - Extend [`src/components/SunniScholarPicker.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SunniScholarPicker.tsx) with an **Add Any Sunni Scholar** form (name, optional city/language/topic, Nigeria/Global toggle, and a self-confirmation checkbox stating the speaker is a trusted Sunni Muslim scholar), a 1-tap add shortcut when directory search returns 0 matches, a **Custom** filter pill, and per-row remove buttons for custom entries.
  - Wire `customScholars` through `sanitizeSelectedScholarIds`, `filterSunniScholars`, `isApprovedSunniMediaItem`, and both top scholar rails in [`src/components/MediaHub.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaHub.tsx).
  - Bump [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v21`.

---

### [DEC-042] Unified Media Hub search across lectures, 114 Quran Surahs, Radio, and Reciters (2026-12-23)
- **Status:** Accepted
- **Context:** Media Hub's top search bar previously matched only lecture/video cards and scholar-scoped external links, forcing users to switch into the `All 114` sub-panel to search Quran Surah MP3s or scan manually for Radio channels and reciters.
- **Decision:**
  - Add pure search helpers (`normalizeSearchText`, `matchQuranSurahs`, `matchQuranRadioChannels`, `matchQuranReciters`) in [`src/data/mediaData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/mediaData.ts) supporting exact Surah numbers (including `"surah 18"` / `"#18"`), Arabic names (including single-letter surahs like `ص` and `ق`), English meanings, and forgiving transliteration matching (`"yasin"` -> `Ya-Sin`, `"surah kahf"` -> `Al-Kahf`, `"al mulk"` / `"almulk"` -> `Al-Mulk`).
  - Render live match counts (`Lectures`, `Surahs`, `Radio`, `Reciters`) under the top search bar plus an inline **Quran & Radio Matches** results card in [`src/components/MediaHub.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaHub.tsx) with direct Play/Pause, offline MP3 download/delete, reciter switching, and a 1-tap jump to the full 114-surah library pre-filled with the active search query via `focusRequest` in [`src/components/MediaQuranLibrary.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaQuranLibrary.tsx).
  - Soften the lecture empty state whenever Quran/Radio/Reciter matches are displayed at the top, keep all Sunni scholar-scoped cross-platform links intact, and bump [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v22`.

---

### [DEC-043] Merge Capacitor 9 upgrade (`deps/capacitor-9`) into `main` (2026-12-23)
- **Status:** Accepted
- **Context:** After building and testing the Capacitor 9 Android APK live on `Infinix_X697` (`07618251AM000851`, zero crashes, alarms intact, unified Media Hub search + 40-scholar picker + custom scholars verified), the user approved merging `deps/capacitor-9` into `main`.
- **Decision:**
  - Merge `deps/capacitor-9` into `main` with `--no-ff`, adopting Capacitor 9.2.0, `@capacitor/local-notifications@9.0.1`, `@types/node@26.6.12`, AGP 9.4.1, Gradle 9.8.2, `compileSdk`/`targetSdk 37`, and `minSdk 26`.
  - Keep `main`'s `docs/demo/` interactive showcase (26 screenshots), ESLint error cleanup (`bec2d7e`), and `eslint` 9.39.5 pin.
  - Note that `ios/App/CapApp-SPM/Package.swift` remains at `capacitor-swift-pm` `8.7.1` on Windows because `cap sync ios` requires symlink permissions; run `cap sync ios` on macOS/CI (or Windows Developer Mode) before building iOS.

---

### [DEC-044] Full phonetic transliterations for all 80 expanded Hisn al-Muslim items (2026-12-23)
- **Status:** Accepted
- **Context:** After `[DEC-038]` expanded the 12 main Adhkar tabs from 37 to 117 authentic items using `hisnLibrary.json`, the 80 expanded entries (69 unique `ch:idx` references) shipped with empty `transliteration` strings.
- **Decision:**
  - Add `HISN_TRANSLITERATIONS` in [`src/data/adhkarData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/adhkarData.ts) covering all 69 unique `ch:idx` pairs (including complete Three Quls, Ayat al-Kursi, Al-Baqarah 2:285-286, and Aal-e-Imran 3:190-200 phonetic readings plus evening wording notes where applicable).
  - Add an assertion in [`tests/noor-core.test.mts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/tests/noor-core.test.mts) verifying every item across all 12 main categories has a non-empty `transliteration` (117/117).

---

### [DEC-045] Allowlisted YouTube Scholar RSS Cloudflare Worker proxy & cleanup (2026-12-23)
- **Status:** Accepted
- **Context:** YouTube, Facebook, and TikTok offer no free keyless search APIs, leaving Media Hub's in-app catalog limited to manually curated videos. Official YouTube channel Atom RSS feeds (`feeds/videos.xml?channel_id=...`) are free with zero API quota, though browsers cannot read them directly because of CORS.
- **Decision:**
  - Deploy a standalone Cloudflare Worker (`noor-scholar-feeds`, `https://noor-scholar-feeds.ibnthani2018.workers.dev`) under [`workers/scholar-feeds/`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/workers/scholar-feeds/cloudflare.config.ts) using the `cf` CLI, `compatibilityDate: "2026-12-23"`, `nodejs_compat`, structured JSON logs, Workers Logs, Issues, and 5% trace sampling (`observability.traces.headSamplingRate: 0.05`). Note that logs and traces beyond included plan quotas can incur charges.
  - Lock the Worker strictly to **10 verified YouTube channel IDs** (6 Nigerian Sunni channels + 4 global Sunni/family channels) checked live on 2026-12-23, excluding third-party mirrors, commercial music labels, and general political aggregator channels.
  - Bound upstream RSS reads to 512 KiB, enforce 6 s timeouts with `Promise.allSettled`, reject non-allowlisted `channel` parameters with HTTP 400, and cache responses for 15 minutes at Cloudflare's edge (`caches.default`) and client `localStorage`.
  - Add [`src/utils/scholarFeeds.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/scholarFeeds.ts) and [`src/components/LiveScholarFeeds.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/LiveScholarFeeds.tsx) inside [`src/components/MediaHub.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/MediaHub.tsx) with an opt-in **Load Live Feeds** toggle (marking multi-speaker academy/archive channels honestly), and bump [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) to `noor-app-shell-v23`.
  - Exclude `workers/` from root `tsconfig.json` and `eslint.config.mjs`, trim 9 safe ESLint warnings (`32 -> 23`), commit Next.js's auto-added `AGENTS.md` upgrade-reminder block, and remove already-merged branch refs (`deps/major-upgrade`, `origin/deps/major-upgrade`, `origin/deps/capacitor-9`).

---

### [DEC-046] Replace `islamcan.com` Adhan audio with verified open-license Wikimedia Commons recordings (2026-12-23)
- **Status:** Accepted
- **Context:** `islamcan.com`'s copyright policy covers free Dawah reuse for text content only, leaving bundled audio (`athan_makkah.m4a`, `athan_madinah.m4a`, `athan_aqsa.m4a`) and web hotlinks without clear redistribution permission in a public repository or future app store release.
- **Decision:**
  - Replace all three vocal Adhan tracks with verified Wikimedia Commons recordings checked via the Commons API: `athan_makkah.m4a` (`CC BY 3.0`, Seyfula Islam, Masjid al-Haram), `athan_madinah.m4a` (`CC BY 3.0`, ejaz215 / Freesound #33937, Al-Masjid an-Nabawi), and `athan_classic.m4a` (`CC0 1.0`, Atcovi, recited by Aaqib Azeez). Remove `athan_aqsa.m4a` and all `islamcan.com` references.
  - Keep `AthanVoiceId` `"aqsa"` unchanged for saved-preference compatibility while updating its visible label honestly to `"Classic Adhan (Aaqib Azeez)"`.
  - Encode mono 44.1 kHz 48 kbps AAC-LC `.m4a` files loudness-normalized to `-14 LUFS` (`TP=-1.0`) for both `android/app/src/main/res/raw/` and `public/audio/`, update `src/utils/athanAudio.ts` and `src/components/PrayerTimes.tsx` to use local `./audio/` paths, bump Android notification channels to `_v4` (retiring `_v3`), bump `public/sw.js` to `noor-app-shell-v24` / `noor-athan-audio-v2` (skipping `Range` requests), document full attributions in `THIRD_PARTY_NOTICES.md`, and verify both web and Android files exist in `tests/noor-core.test.mts`.

---

### [DEC-047] Native Android `USAGE_ALARM` Adhan playback engine (2026-12-23)
- **Status:** Accepted
- **Context:** Phone testing showed the Adhan sounded quiet and was cut off immediately whenever another notification arrived. Android `dumpsys notification` confirmed `@capacitor/local-notifications` channels use `USAGE_NOTIFICATION` (quiet Notification volume slider and Android's single-slot notification ringtone player, which cancels when any new alert arrives).
- **Decision:**
  - Add native Android `AdhanAlarmScheduler.java`, `AdhanAlarmReceiver.java`, `AdhanAlarmService.java`, and `NoorAdhanPlugin.java` (registered in `MainActivity.java` and declared in `AndroidManifest.xml`).
  - Schedule prayer-time Adhan calls via `AlarmManager.setAlarmClock(...)` (with `canScheduleExactAlarms()` fallback to `setAndAllowWhileIdle`) so alarms bypass Doze and persist across reboots/time changes via `SharedPreferences` (`noor_adhan_alarms_v1`).
  - Play raw Adhan resources through `MediaPlayer` on **`AudioAttributes.USAGE_ALARM`** with **`AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE`**, `setWillPauseWhenDucked(false)`, and a 5-minute safety wake lock, ignoring short notification ducks and stopping only on completion, explicit **Stop Adhan** notification action, or permanent `AUDIOFOCUS_LOSS`.
  - Keep quiet pre-prayer and Adhkar reminders on `@capacitor/local-notifications`, surface a helpful Alarm-volume tip in `SettingsModal.tsx` when Alarm volume is below 50%, and bump `public/sw.js` to `noor-app-shell-v25`.

---

### [DEC-048] Dedicated Malmö Mosque Fajr Adhan (`CC BY 3.0`) (2026-12-23)
- **Status:** Accepted
- **Context:** After listening to preview candidates from Internet Archive (Doha, Qatar) and Wikimedia Commons (Malmö Mosque), the user selected the vetted `CC BY 3.0` Malmö Mosque recording, which clearly recites *"As-salatu khayrun min an-nawm"* twice and carries verified Commons licensing.
- **Decision:**
  - Extract and trim `File:Eid al-Fitr Fajr azan at Malmö Mosque - 19 August 2012.webm` (`00:05.05` to `03:56.60`, removing opening cough and trailing Salawat), fade smoothly at edges, loudness-normalize to `-14 LUFS`, and encode mono 44.1 kHz 48 kbps AAC `.m4a` (`athan_fajr.m4a`, `1,429,298` bytes) into both `public/audio/` and `android/app/src/main/res/raw/`.
  - Wire `DEDICATED_FAJR_ATHAN` in `src/utils/athanAudio.ts`, `"fajr"` raw mapping in `AdhanAlarmService.java`, and `dedicatedFajrAdhan` (default `true`, skipped only when global voice is `chime`) across native Android alarms and web timers in `src/utils/notifications.ts`.
  - Add a **Dedicated Fajr Adhan** toggle, **Preview Fajr** button, and native **Test Fajr Alarm (10s)** button in `src/components/SettingsModal.tsx`, credit Islamic Center Malmö in `THIRD_PARTY_NOTICES.md`, add asset existence tests in `tests/noor-core.test.mts`, and bump `public/sw.js` to `noor-app-shell-v26`.

---

### [DEC-049] Remaster all 4 Adhan files louder for phone speakers (`-10 LUFS` + compression) (2026-12-23)
- **Status:** Accepted
- **Context:** Phone `dumpsys audio` confirmed `AdhanAlarmService` played steadily on `USAGE_ALARM` (`piid:2871` / `piid:2879`) without notification interruption, while `STREAM_ALARM` was at `11/15` (`73%`) and the `-14 LUFS` recordings sounded soft compared to typical compressed phone alarms.
- **Decision:**
  - Remaster all four `.m4a` tracks (`56 kbps` mono AAC) with `highpass=f=180, acompressor=threshold=-20dB:ratio=4:attack=5:release=100:makeup=5dB, loudnorm=I=-10:TP=-0.5:LRA=7, alimiter=limit=0.95`, raising `mean_volume` by **`+4.3` to `+4.8 dB`** (`makkah` `-10.5 dB`, `madinah` `-11.6 dB`, `classic` `-10.0 dB`, `fajr` `-11.0 dB`).
  - Bump `ATHAN_CACHE_NAME` / `public/sw.js` to `noor-athan-audio-v3` and `noor-app-shell-v27`, and raise the `SettingsModal.tsx` Alarm-volume tip threshold from `< 50%` to `< 80%`.

---

### [DEC-050] Quran & Radio Sleep Timer across Quran Reader and Media Hub (2026-12-23)
- **Status:** Accepted
- **Context:** The user asked to time Quran recitation (e.g., 20 minutes) across both the main Quran Reader and Media Hub's 114-Surah MP3 / Direct Radio player.
- **Decision:**
  - Add pure helpers in `src/utils/sleepTimer.ts` (`10/15/20/30/45/60m` presets, `1` to `180` custom minutes, wall-clock expiration timestamps, `M:SS` / `H:MM:SS` formatting, and 6-second linear fade-out curve) plus `src/hooks/useSleepTimer.ts` and `src/components/SleepTimerButton.tsx`.
  - Wire the timer into `QuranReader.tsx` / `QuranAudioBar.tsx` / `MiniAudioPlayer.tsx` (via `MiniAudioSnapshot.sleepTimerLabel`) and into `MediaHub.tsx` / `MediaQuranLibrary.tsx`, supporting **End of Surah**, **End of Quran (Surah 114)**, `+5m` extend, cancel, automatic volume restore, and visibility-resume catch-up.
  - Add unit tests in `tests/noor-core.test.mts` and bump `public/sw.js` to `noor-app-shell-v29`.


---

### [DEC-051] iOS 16.0 Deployment Target & Native `.caf` Notification Clips (2026-12-24)
- **Status:** Accepted
- **Tags:** #mobile #ios #architecture
- **Context:** Capacitor 9.2.0 and `@capacitor/local-notifications@9.0.1` require iOS 16.0 in Xcode 26.6, and Apple limits local notification sounds to 30 seconds in `.caf`/`.wav`/`.aiff` format inside the app bundle.
- **Decision:**
  - Bump `IPHONEOS_DEPLOYMENT_TARGET` to `16.0` in [`ios/App/App.xcodeproj/project.pbxproj`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/ios/App/App.xcodeproj/project.pbxproj) and `.v16` in [`ios/App/CapApp-SPM/Package.swift`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/ios/App/CapApp-SPM/Package.swift), bundle 5 IMA4 `.caf` clips under `30s`, enable `UIBackgroundModes: audio`, and guard GitHub Pages `basePath` with `CAPACITOR_BUILD !== "true"`.
- **Consequences & Trade-offs:**
  - **Positive:** Cloud macOS Xcode builds compile cleanly into an `.ipa` with offline notification clips and background audio support.
  - **Negative / Risks:** Drops iOS 15 devices and remains subject to Apple's 30-second notification clip cap and hardware Silent switch.

---

### [DEC-052] 3-Option Prayer Alert Mode Picker (Notification, Interruptible, Full Uninterruptible) (2026-12-24)
- **Status:** Accepted
- **Tags:** #mobile #android #frontend
- **Context:** Users needed control over whether prayer alerts fire quietly as a banner chime, play an Adhan that yields politely to phone calls and media, or ring at full uninterruptible alarm volume.
- **Decision:**
  - Add `AdhanAlertMode = "notification" | "interruptible" | "uninterruptible"` in [`src/types/index.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/types/index.ts) and [`src/utils/athanAudio.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/athanAudio.ts).
  - Route `interruptible` on Android through `setExactAndAllowWhileIdle`, `USAGE_NOTIFICATION`, `AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK`, `RINGER_MODE_NORMAL`, and a swipe-dismissible channel in [`AdhanAlarmService.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanAlarmService.java), while keeping `uninterruptible` on `setAlarmClock` and `USAGE_ALARM`.
- **Consequences & Trade-offs:**
  - **Positive:** Matches real daily situations (meetings vs waking up for Fajr).
  - **Negative / Risks:** Adds dual audio-focus paths in `AdhanAlarmService` that require testing across OEM ringer states.

---

### [DEC-053] 5-Source Progressive Playable Scholar Search, Smart Embeds & Safe Android Link Handoff (2026-12-24)
- **Status:** Accepted
- **Tags:** #backend #frontend #android #security
- **Context:** Users wanted searched Sunni scholar lectures to play directly inside Noor without API keys or ToS-violating scrapers, and external YouTube links crashed on phones where broken third-party apps (such as OKash) hijacked unexported WebView intents.
- **Decision:**
  - Query YouTube Official RSS, Internet Archive MP3 (`mediatype:audio`), Internet Archive MP4 (`mediatype:movies`), and Dailymotion API from [`workers/scholar-feeds/src/index.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/workers/scholar-feeds/src/index.ts) with bounded stage timeouts (`2.4s` to `3.8s`) and 30-minute edge caching, paired with direct client-side CORS Apple Podcasts search and progressive UI streaming in [`src/utils/scholarFeeds.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/scholarFeeds.ts) and [`src/components/ScholarSearchResults.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/ScholarSearchResults.tsx).
  - Support pasted single-link official embeds (YouTube, Dailymotion, TikTok, Facebook video, Mixlr, SoundCloud, MP3/MP4) and intercept external links in [`NoorMediaPlugin.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/NoorMediaPlugin.java) to verify `activityInfo.exported` and catch `SecurityException`.
- **Consequences & Trade-offs:**
  - **Positive:** Sub-second progressive podcast results, ~4.5s uncached multi-source results, zero scraping, and crash-proof external links.
  - **Negative / Risks:** Closed platforms without open search APIs still require pasting a single post link or opening external search.

---

### [DEC-054] Native Android Ibadah Focus App Blocking Guard (2026-12-24)
- **Status:** Accepted
- **Tags:** #android #mobile #security
- **Context:** Web timers alone cannot stop a user from switching to distracting social apps during an Ibadah Focus session on Android.
- **Decision:**
  - Implement [`FocusGuardService.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/FocusGuardService.java), [`FocusBlockActivity.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/FocusBlockActivity.java), and [`NoorFocusGuardPlugin.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/NoorFocusGuardPlugin.java) using `UsageStatsManager.queryEvents` (`PACKAGE_USAGE_STATS`) + `SYSTEM_ALERT_WINDOW` + `FOREGROUND_SERVICE_SPECIAL_USE`, permanently allowlisting Noor, Settings, System UI, dialers, emergency packages, SMS, and the default home launcher.
- **Consequences & Trade-offs:**
  - **Positive:** Avoids intrusive Accessibility Services while providing real Android app blocking protected by the user's Focus PIN.
  - **Negative / Risks:** Requires two manual Android permission grants and Google Play Console declarations before store publication.

---

### [DEC-055] Offline App Guide & Synchronous Offline-First Quran Search (2026-12-24)
- **Status:** Accepted
- **Tags:** #frontend #ux #performance
- **Context:** Users requested a clear explainer for every section and subsection, and full E2E testing revealed that `searchQuranVerses` waited on cold IndexedDB initialization before emitting already-bundled offline Surahs, while `decissions.md` duplicated `decisions.md`.
- **Decision:**
  - Add [`src/data/appGuideData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/appGuideData.ts) and [`src/components/AppGuideSheet.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/AppGuideSheet.tsx) covering all 11 sections and 48 subsections offline, add a mobile-reachable **Keep Screen Awake** toggle in [`src/components/SettingsModal.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsModal.tsx), emit `OFFLINE_SURAHS` synchronously on tick 0 in [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts) with `IDBKeyRange.bound` + timeout in [`src/utils/offlineDb.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/offlineDb.ts), and consolidate duplicate `decissions.md` into `decisions.md`.
- **Consequences & Trade-offs:**
  - **Positive:** Instant (`< 5 ms` pre-debounce) bundled Quran verse hits, full offline documentation, and one canonical decision log.
  - **Negative / Risks:** Guide copy in `appGuideData.ts` must be updated alongside future UI changes.


---

### [DEC-056] Full-Screen Android Adhan Stop Screen, Non-Silent Heads-Up Action & In-App Stop Banner (2026-12-24)
- **Status:** Accepted
- **Tags:** #android #mobile #ux
- **Context:** When the live 12:47 Dhuhr Adhan fired on the connected Android 11 `Infinix X697`, no Stop button was visible because `NotificationCompat.Builder.setSilent(true)` demoted the foreground notification into Android 11's collapsed silent section, no `setFullScreenIntent` lockscreen call screen existed, and opening `MainActivity` showed no in-app Stop Adhan control for native `AdhanAlarmService`.
- **Decision:**
  - Remove `.setSilent(true)` from [`AdhanAlarmService.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanAlarmService.java) (relying on `setSound(null, null)` on new `v2` channels so heads-up banners and `STOP ADHAN` action buttons stay prominent), route Stop actions through `AdhanAlarmReceiver.ACTION_STOP_ADHAN` -> `AdhanAlarmService.requestStop`, and add [`AdhanRingActivity.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanRingActivity.java) (`showWhenLocked`, `turnScreenOn`, `USE_FULL_SCREEN_INTENT`, Volume-button silence).
  - Expose `getPlaybackStatus()` on [`NoorAdhanPlugin.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/NoorAdhanPlugin.java) and render a sticky in-app **Stop Adhan** banner in [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx) while wiring top-bar Mute to `stopAllAthanAudio()`.
- **Consequences & Trade-offs:**
  - **Positive:** Users get an unmistakable **Stop Adhan** button on the lockscreen, in heads-up banners, inside Noor, and via hardware volume keys.
  - **Negative / Risks:** Adds `USE_FULL_SCREEN_INTENT` (auto-granted for alarm apps on Android 11 to 13; subject to Google Play full-screen alarm declaration on Android 14+).

---

### [DEC-057] Optional Morning & Evening Adhkar Read-Aloud Mode, Native Android WebView TTS Bridge & Stop Controls (2026-12-24)
- **Status:** Accepted
- **Tags:** #android #mobile #frontend #audio #ux
- **Context:** Users requested options for Morning and Evening Adhkar to either be read aloud or remain silent (not read aloud), paired with an immediate Stop button. Standard Android System WebView does not expose `window.speechSynthesis` reliably for non-Quranic prophetic Duas, and scheduled Morning (30m after Sunrise) and Evening (30m after Asr) Adhkar reminders previously only posted silent notifications.
- **Decision:**
  - Add in-app **Not Read Aloud** vs **Read Aloud** options, **Read All** sequential recitation, and an always-reachable red **Stop** button across Morning, Evening, and daily Adhkar categories in [`src/components/AdhkarTasbih.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/AdhkarTasbih.tsx).
  - Bridge native Android `TextToSpeech` into Capacitor via `speakText` and `stopSpeech` in [`NoorAdhanPlugin.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/NoorAdhanPlugin.java) (using offline Arabic TTS when installed and falling back cleanly to transliteration + English translation when offline Arabic voice packs are absent).
  - Add `AdhkarAlertMode = "notification" | "read-aloud"` (`morningAdhkarMode` and `eveningAdhkarMode`) in [`src/utils/notifications.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/notifications.ts) and [`src/components/SettingsNotificationsTab.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsNotificationsTab.tsx), routing scheduled `"read-aloud"` reminders through `VOICE_MORNING_ADHKAR` and `VOICE_EVENING_ADHKAR` in [`AdhanAlarmService.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanAlarmService.java) with lockscreen `STOP MORNING ADHKAR` / `STOP EVENING ADHKAR`, heads-up `STOP ADHKAR`, Volume-key silence, and the in-app `Stop Adhkar` banner.
- **Consequences & Trade-offs:**
  - **Positive:** Works offline across both the Morning and Evening Adhkar readers and scheduled post-Sunrise / post-Asr reminders on Android and Web, with instant Stop buttons at every layer.
  - **Negative / Risks:** Android phones without Google Speech Services' Arabic offline voice pack downloaded will hear the transliterated + English fallback until Arabic TTS data is installed in Android Settings.

---

### [DEC-058] Built-In 114-Surah (6,236-Verse) Compact Offline Quran Corpus (2026-12-24)
- **Status:** Accepted
- **Tags:** #quran #offline #performance #pwa #mobile
- **Context:** Previously, only 6 short Surahs were pre-bundled offline (`OFFLINE_SURAHS`), requiring brand-new offline installs to connect online and run "Download All 114 Text" before reading the remaining 108 Surahs or searching all 6,236 verses offline.
- **Decision:**
  - Ship all 114 Surahs (`6,236` verses of Arabic Uthmani with stripped verse-1 Bismillahs, Saheeh International English, and Madani Mushaf page numbers `1` to `604`) in a compact tuple JSON asset at [`public/data/quran-uthmani-sahih-v1.json`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/data/quran-uthmani-sahih-v1.json) (`2.17 MB` raw, single copy in `out/` and Capacitor APK/IPA assets, zero initial Prayer Home JS bundle bloat).
  - Precache `./data/quran-uthmani-sahih-v1.json` in [`public/sw.js`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/public/sw.js) (`noor-app-shell-v39`) and lazy-hydrate + memoize via `loadBundledQuranCorpus` / `hydrateCompactQuranCorpus` in [`src/data/quranData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/quranData.ts) for instant offline reading and full-Quran offline verse search.
- **Consequences & Trade-offs:**
  - **Positive:** Brand-new offline installs can open and search every verse of all 114 Surahs immediately with zero internet connection, while keeping initial home-screen JS untouched.
  - **Negative / Risks:** Adds `2.17 MB` uncompressed (~`600 KB` compressed) to the static app shell / APK assets; extra editions (transliteration, Tajweed bracket markup, and non-English translations) still download on demand into IndexedDB.

---

### [DEC-059] Selectable Alternate Adhkar Voices (4 Spoken Dua Profiles + 8 Quranic Qari Voices) (2026-12-24)
- **Status:** Accepted
- **Tags:** #adhkar #audio #android #ux
- **Context:** Users requested alternate voices inside Adhkar so both non-Quranic prophetic Duas (and scheduled Morning/Evening Adhkar Read-Aloud alarms) and Quranic Adhkar verses can be heard in different voices and cadences.
- **Decision:**
  - Add 4 spoken Dua voice profiles (`clear`, `deep`, `gentle`, `reflective`) in [`src/utils/athanAudio.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/athanAudio.ts) and [`AdhanAlarmService.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanAlarmService.java) (`applyAdhkarVoicePreset`), selecting distinct installed device `Voice` models (`tts.getVoices()` / `speechSynthesis.getVoices()`) when multiple voices are installed and applying natural pitch and speech-rate shaping so alternate voices sound distinct even on single-pack devices.
  - Add both a **Dua Voice** picker and a **Quranic Voice** (8 per-ayah Qaris) picker directly in [`src/components/AdhkarTasbih.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/AdhkarTasbih.tsx) plus a synced **Adhkar Spoken Voice** picker in [`src/components/SettingsNotificationsTab.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsNotificationsTab.tsx).
- **Consequences & Trade-offs:**
  - **Positive:** Immediate offline voice variety for prophetic Duas and scheduled Morning/Evening alarms alongside 8 human Qari reciters for Quranic Adhkar, with zero external TTS API keys.
  - **Negative / Risks:** Distinct neural timbres for prophetic Duas depend on how many offline voices the OS TTS engine has installed (pitch/cadence shaping provides audible differentiation on single-voice phones).


---

### [DEC-060] Offline Android Home Screen Prayer Widget with Live Chronometer & 1-Tap Adhan Mute (2026-12-24)
- **Status:** Accepted
- **Tags:** #android #widget #offline #ux #mobile
- **Context:** Users had to unlock and open Noor repeatedly throughout the day just to glance at today's 5 Salah times, the countdown to the next prayer, or to quickly mute/unmute Adhan audio before a meeting.
- **Decision:**
  - Build a native resizable `4x2` `AppWidgetProvider` ([`NoorPrayerWidgetProvider.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/NoorPrayerWidgetProvider.java), [`widget_noor_prayer.xml`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/res/layout/widget_noor_prayer.xml), [`noor_prayer_widget_info.xml`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/res/xml/noor_prayer_widget_info.xml)) displaying the active city, Hijri date, 5 prayer columns with the upcoming Salah highlighted, a live zero-service `<Chronometer android:countDown="true">` countdown, and a 1-tap `Adhan On` / `Muted` pill.
  - Precompute and sync a 7-day rolling offline schedule from [`src/app/page.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/app/page.tsx) via `NoorAdhan.syncWidgetData` so the widget reflects exact user calculation methods, madhab, local mosque minute offsets, and Hijri moon-sighting adjustments, with whole-day extrapolation fallback if >7 days pass offline.
  - Sync widget mute toggles bidirectionally with Noor's top-bar audio mute state (`getWidgetAudioState`) and check `NoorPrayerWidgetProvider.isAudioEnabled` inside [`AdhanAlarmReceiver.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanAlarmReceiver.java).
- **Consequences & Trade-offs:**
  - **Positive:** Zero background battery drain (Android Launcher renders `Chronometer` natively and prayer boundary refreshes use non-wakeup `AlarmManager.RTC`), 100% parity with user offsets, and instant home-screen mute control.
  - **Negative / Risks:** Users must open Noor at least once after first install so their chosen city and 7-day schedule populate `SharedPreferences`.

---

### [DEC-061] Pre-Fajr Suhoor Wake-Up Alarm & Sunni-Fiqh-Aware Sunnah Fasting Reminders (2026-12-24)
- **Status:** Accepted
- **Tags:** #fasting #alarms #android #fiqh #notifications
- **Context:** Fasting users needed a reliable pre-Fajr Suhoor wake-up alarm (20 to 60 minutes before Fajr) with the same full-screen Stop button as Fajr Adhan, plus night-before reminders for voluntary Sunnah fasts (Mondays, Thursdays, White Days 13-15 Hijri, Arafah, Ashura).
- **Decision:**
  - Create [`src/utils/fastingAlarms.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/fastingAlarms.ts) to evaluate daily fasting qualification across a 7-day rolling window (`futureDays = [1..6]`) while strictly enforcing Sunni fiqh prohibitions against fasting on Eid al-Fitr (`1 Shawwal`), Eid al-Adha (`10 Dhul-Hijjah`), and the Days of Tashreeq (`11-13 Dhul-Hijjah`).
  - Add `VOICE_SUHOOR_ALARM` (`suhoor_alarm`) in [`AdhanAlarmService.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanAlarmService.java) (looping gentle wake-up chime `R.raw.athan` on `USAGE_ALARM` up to 2 minutes so sleepy users do not confuse pre-Fajr Suhoor with Fajr entry) and full-screen `STOP SUHOOR ALARM` UI in [`AdhanRingActivity.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanRingActivity.java).
  - Expose synced quick controls inside both [`src/components/FastingTracker.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/FastingTracker.tsx) and [`src/components/SettingsNotificationsTab.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsNotificationsTab.tsx).
- **Consequences & Trade-offs:**
  - **Positive:** Seamless pre-Fajr wake-ups during Ramadan, Sunnah fasts, and user-tagged Qaza days without risking prohibited-day alerts or exceeding iOS's 64-notification ceiling (chronologically capped at 60 on iOS).
  - **Negative / Risks:** If a user leaves Noor completely unopened for more than 7 days, weekly rolling alarms wait until the next app open (or reboot reschedule of remaining future timestamps) to extend another 7 days.

---

### [DEC-062] External Production Release Keystore Signing & Keyless GitHub Release Update Checker (2026-12-24)
- **Status:** Accepted
- **Tags:** #release #security #android #distribution
- **Context:** Distributing debug-signed APKs prevented clean production release signing hygiene, and users installing APKs on family/friend devices had no in-app way to check whether a newer release was available on GitHub.
- **Decision:**
  - Store the permanent 2048-bit RSA/PKCS12 Android release signing keystore outside the repository at `~/.noor-keys/noor-release.jks` (`~/.noor-keys/keystore.properties`), block `*.jks`, `*.keystore`, `keystore.properties`, and `*.apk` in [`.gitignore`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/.gitignore) and [`android/.gitignore`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/.gitignore), and load release credentials conditionally in [`android/app/build.gradle`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/build.gradle) (`versionCode 2`, `versionName "1.1.0"`).
  - Add a keyless GitHub Releases SemVer update checker in [`src/utils/appUpdater.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/appUpdater.ts) and surface **Check for Update** + **Copy APK Link** in [`src/components/SettingsModal.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsModal.tsx).
- **Consequences & Trade-offs:**
  - **Positive:** Private signing keys never touch the git working tree; every future `v1.1.0+` release APK upgrades cleanly in place; family and friends can check and download updates in 1 tap.
  - **Negative / Risks:** Devices that previously installed a `debug`-signed preview APK must export a JSON backup and uninstall the old debug APK once when switching to the `release`-signed APK track (whereas developers using `adb install -r` on `app-debug.apk` continue upgrading debug builds in place).

---

### [DEC-063] Deferred v1.2.0 & v1.3.0 Feature Roadmap (`ROADMAP.md`) (2026-12-24)
- **Status:** Accepted
- **Tags:** #roadmap #planning #architecture
- **Context:** After shipping `#1` (Android Home Screen Prayer Widget), `#2` (Pre-Fajr Suhoor & Sunnah Fasting Alarms), and `#8` (Production Release APK + In-App Update Checker) in `v1.1.0`, the remaining five recommended features (`#3` Mosque Auto-Silence DND, `#4` Hausa & Yoruba Offline Quran Translation Packs, `#5` Offline 40 Hadith Nawawi & Riyad as-Salihin Reader, `#6` 99 Names of Allah Deck & Quiz, and `#7` Friday Jumu'ah Sunnah Companion Card) plus the iOS physical build pass were deferred for future updates.
- **Decision:**
  - Persist the complete technical scope, target files, and Sunni fiqh guardrails for all deferred features in [`ROADMAP.md`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/ROADMAP.md) and link it from [`SESSION_STATE.md`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/SESSION_STATE.md), organized into two clean update waves (`v1.2.0` and `v1.3.0`).
- **Consequences & Trade-offs:**
  - **Positive:** Keeps `v1.1.0` stable and verified today while preserving exact architectural blueprints in version control so any future session can resume without re-scoping.
  - **Negative / Risks:** Roadmap items remain planned documentation until explicitly scheduled for implementation.

---

### [DEC-064] Multi-Voice Adhkar Engine: 8 Human Sheikh Reciters, Per-Dua Studio Audio Across 132 Chapters, Neural Speaker Unlocks & Live Device Voice Picker (2026-12-30)
- **Status:** Accepted
- **Tags:** #adhkar #audio #android #offline #hisn-al-muslim #ux
- **Context:** Users reported that all four previous Adhkar spoken presets sounded like the same single synthetic voice and requested genuinely different voices. Root-cause analysis revealed two underlying causes: (1) on Android phones without pre-downloaded Arabic offline voice packs, `AdhanAlarmService.applyAdhkarVoicePreset` filtered strictly to `!isNetworkConnectionRequired()` (`localMatches`, size `1`) and skipped `tts.setVoice(...)` whenever `pool.size() <= 1`, causing all four presets to replay the single default local English voice; and (2) non-Quranic Prophetic Duas (`105` curated cards and `267` Hisn al-Muslim library supplications) lacked real human Sheikh recordings.
- **Decision:**
  - Map all `132` Hisn al-Muslim chapters (`267` supplications) and `116/117` main Adhkar cards (`hisnAudioId` + `quranAudioRef`) in [`src/data/adhkarAudioMap.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/adhkarAudioMap.ts) and [`src/data/adhkarData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/adhkarData.ts) to 3-tier CORS-verified HTTPS studio MP3 mirrors (MIT-licensed `Islamic-Pro-azkar-API` via jsDelivr, `rn0x/Adhkar-json` via jsDelivr, and `hisnmuslim.com`), plus **8 world-renowned Human Sheikh Reciters** (*Hamad Al-Durayhim Studio*, *Mishary Rashid Alafasy*, *Fares Abbad*, *Salman Al-Utaybi*, *Nasser Al-Qatami*, *Maher Al-Muaiqly*, *Muhammad Jibreel*, and *Hani Ar-Rifai*).
  - Expand `ADHKAR_VOICE_OPTIONS` (`15` built-in distinct options across 3 groups plus dynamic `device:<voiceName>` phone/browser voices) in [`src/utils/athanAudio.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/athanAudio.ts) and [`src/utils/adhkarVoicePlayback.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/adhkarVoicePlayback.ts), including 4 distinct neural Arabic speakers (`Male A`, `Male B`, `Female A`, `Female B`), `Arabic + English Meaning` dual voice, and `English Male` / `English Female` narrators.
  - Upgrade [`AdhanAlarmService.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanAlarmService.java) and [`NoorAdhanPlugin.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/NoorAdhanPlugin.java) to unlock speaker-deduplicated local + neural Google TTS models (`-arc`, `-ard`, `-are`, `-arz`, `-iom`, `-tpd`, `-gbd`, `-sfg`), expose `getAvailableVoices` and `openTtsVoiceSettings` (`ACTION_INSTALL_TTS_DATA`), and play/cache human Sheikh MP3s (`cacheSheikhAdhkar`, 22-minute Adhkar alarm ceiling, 8-second offline TTS failover) for scheduled Morning & Evening Adhkar Read-Aloud alarms.
  - Add grouped `<optgroup>` selectors, 1-tap `Preview`, `Play Full Sheikh`, `Save Offline`, and per-item `Listen` buttons across [`src/components/AdhkarTasbih.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/AdhkarTasbih.tsx), [`src/components/HisnLibrary.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/HisnLibrary.tsx), and [`src/components/SettingsNotificationsTab.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsNotificationsTab.tsx).
- **Consequences & Trade-offs:**
  - **Positive:** Users get 8 completely distinct human Sheikh reciters, distinct male and female neural Arabic and English speakers, bilingual Arabic + English reading, live installed phone voices, 1-tap auditioning, and full offline caching without inflating initial APK/PWA download size.
  - **Negative / Risks:** Human Sheikh recordings stream on first listen unless the user taps `Save Offline`; when completely offline without cached MP3s, Noor automatically falls back to on-device TTS so Adhkar and scheduled alarms never fail silently.

---

### [DEC-065] Expanded 11-Voice Muezzin Library, Optional Per-Prayer Alert Modes & Full-App Cloudflare Workers Deployment (2026-12-30)
- **Status:** Accepted
- **Tags:** #adhan #notifications #android #ios #cloudflare #ux
- **Context:** Users requested (1) deploying the complete Noor web application (including Adhkar, Quran, Media, and Prayer features) directly on Cloudflare for fast global access, (2) expanding the Muezzin Adhan library beyond the initial 3 voices plus chime, and (3) letting users optionally choose a different alert mode per prayer (for example, Full Uninterruptible for Fajr and Maghrib, Interruptible for Isha, and Notification Only for Dhuhr/Asr at work) without forcing complexity on users who prefer one mode for all 5 prayers.
- **Decision:**
  - Expand `ATHAN_VOICES` in [`src/utils/athanAudio.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/athanAudio.ts) to **11 Muezzin choices**: 5 built-in offline options (`makkah`, `madinah`, `aqsa`, a newly trimmed 10.5-second CC BY 3.0 **Short Takbir** `athan_takbir.m4a` / `athan_takbir.caf`, and `chime`) plus 6 CORS-verified, on-demand offline-cacheable Muezzins (`alafasy`, `ali_mulla`, `surayhi`, `qatami`, `egypt`, `quds`) and **3 Dedicated Fajr Adhan choices** (`fajr` Malmö Mosque built-in offline, `fajr_makkah`, and `fajr_alafasy`).
  - Add native Android offline caching (`cacheAthanVoiceNative`, `getCachedAthanVoicesNative`) and 6-second streamed failover to bundled `R.raw.athan_makkah` / `R.raw.athan_fajr` in [`AdhanAlarmService.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/AdhanAlarmService.java) and [`NoorAdhanPlugin.java`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/android/app/src/main/java/com/muslim/companion/NoorAdhanPlugin.java), plus Web CacheStorage blob playback across [`src/components/PrayerTimes.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/PrayerTimes.tsx) and [`src/components/SettingsModal.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsModal.tsx).
  - Add optional per-prayer alert scoping (`usePerPrayerModes`, `perPrayerModes`, `getEffectivePrayerAdhanMode`, and 1-tap `WORKDAY_SMART_PRAYER_MODES`) across [`src/utils/athanAudio.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/athanAudio.ts), [`src/utils/notifications.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/notifications.ts), and [`src/components/SettingsNotificationsTab.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsNotificationsTab.tsx), keeping `Same for all 5 prayers` as the default so existing setups behave identically.
  - Add root [`cloudflare.config.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/cloudflare.config.ts) (`worker.name: "noor"`, `compatibilityDate: "2026-12-30"`, observability enabled) and `npm run deploy:cf` (`npm run build && cf deploy ./out`) to publish the complete Next.js static export (`./out`) directly to Cloudflare Workers Static Assets at `https://noor.ibnthani2018.workers.dev`.
- **Consequences & Trade-offs:**
  - **Positive:** Complete Noor PWA runs on Cloudflare's global edge alongside GitHub Pages; users enjoy 11 Muezzin voices, 3 Fajr voices, a quick 10-second Short Takbir, and flexible per-prayer alert rules with zero APK bloat and automatic offline fallbacks.
  - **Negative / Risks:** The 6 extended Muezzin voices and 2 extended Fajr voices stream from Archive.org on first play unless saved offline via the `Save` button; if offline and unsaved, alarms fall back cleanly to the built-in Makkah or Malmö Fajr recording so prayers are never missed.

---

### [DEC-066] Dual-Engine Live Hifdh Recite & Reveal with Word-Level and Vowel-Ending (Harakat) Mistake Checking (2027-01-01)
- **Status:** Accepted
- **Tags:** #quran #hifdh #speech #offline-ai #litert #android #ios #pwa
- **Context:** Users requested a Hifdh memorization mode where the learner recites from memory, verses appear live on screen word by word as recited, and mistakes are flagged at both the **word level** (wrong word, skipped word) and **vowel endings** (harakat such as Fatha, Damma, and Kasra), while giving users the choice between a **zero-download instant setup** and an **offline on-device Quran model** without bloating the base APK.
- **Decision:**
  - Build a shared pure-TypeScript alignment and Quranic phonetic engine in [`src/utils/hifdhAlignment.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/utils/hifdhAlignment.ts) supporting Uthmani-to-Simple-Arabic normalization (with Uthmani orthographic variants), Uthmani-to-phoneme conversion with explicit short vowels (`َ`, `ُ`, `ِ`), sliding-window word alignment (`alignInstantWords` with lookahead skip detection and repeat-from-ayah-start recovery), and continuous phoneme-stream two-stage DP alignment (`alignPhonemeStream` detecting wrong words, skipped words, and vowel-ending harakat slips while respecting Quranic Waqf pauses with sukun).
  - Give users a direct 2-engine choice inside [`src/components/quran/QuranHifdhRecitePanel.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranHifdhRecitePanel.tsx) launched from [`src/components/QuranReader.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/QuranReader.tsx) and [`src/components/ReaderSettingsSheet.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/ReaderSettingsSheet.tsx):
    1. **Instant Mode (0 MB):** Native Android/iOS via `@capacitor-community/speech-recognition` (`ar-SA`, `partialResults: true`, continuous auto-restart) + Web Speech API on browsers (`src/utils/hifdhSpeechEngine.ts`).
    2. **Offline Quran AI (~126 MB one-time download):** Cache-aware streaming FastConformer int8 model `obadx/muaalem-fastconformer-base-v1` (QML v1.1, 6.9% phoneme error rate, 0.04% silence error rate) running 100% locally via `@litertjs/core` WebAssembly (`src/utils/muaalemOfflineEngine.ts`) + `public/audio/pcm-worklet.js`, cached in OPFS with CacheStorage fallback and loaded via local Blob URLs so it runs fully offline after download with zero APK bloat and zero API keys.
  - Comply fully with Quran Muaalem License (QML v1.1) by presenting the mandatory English and Arabic AI Advisory Notice before first use of Offline Quran AI, permanently inside the App Guide ([`src/data/appGuideData.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/appGuideData.ts)), and in [`THIRD_PARTY_NOTICES.md`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/THIRD_PARTY_NOTICES.md) and [`README.md`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/README.md).
- **Consequences & Trade-offs:**
  - **Positive:** Base APK stays lean (~20 MB), users can test live word-by-word Hifdh immediately with 0 MB download OR download the 100% private offline Quran AI engine for word + vowel-ending checking inside mosques with no signal, zero server bills, and 1-tap mistake-to-Ayah-loop integration.
  - **Negative / Risks:** Instant 0 MB Mode uses general device Arabic ASR and only validates words (not vowel endings), and may pause briefly during long silent gaps on Android; Offline Quran AI requires ~126 MB one-time download and runs single-threaded WASM on standard origins (taking ~0.3-0.7s per 535ms speech window depending on phone CPU speed).

---

### [DEC-067] Guided Spotlight App Walkthrough & 3-Step Hifdh Recite Mini-Guide (2027-01-01)
- **Status:** Accepted
- **Tags:** #onboarding #walkthrough #ux #hifdh #accessibility
- **Context:** As Noor expanded across 9 navigation tabs plus live Hifdh Recite & Reveal, 11 Muezzin voices with per-prayer rules, 8 Sheikh Adhkar voices, and Ibadah Focus, first-time users and testers needed a short, visual tour highlighting real controls on screen without blocking returning users.
- **Decision:**
  - Create [`src/data/walkthroughSteps.ts`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/data/walkthroughSteps.ts) and [`src/components/AppWalkthroughTour.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/AppWalkthroughTour.tsx): a lazy-loaded 6-step guided spotlight tour (`Prayer Times`, `Offline Quran & Live Hifdh`, `Daily Adhkar & Sheikhs`, `Qibla`, `Ibadah Focus & Tools`, `Settings & Backups`) that highlights live `data-tour-id` anchors on both mobile bottom navigation and desktop top navigation, switches tabs smoothly behind the spotlight, and clamps card placement safely inside 360px+ viewports.
  - Trigger automatically once for brand-new users right after finishing the 2-step city setup in `OnboardingSheet` (persisted in `noor_walkthrough_v1_done`), add a `Tour` shortcut in the first-visit setup pill, and expose 1-tap `Start Walkthrough` / `Replay Tour` controls in [`AppGuideSheet.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/AppGuideSheet.tsx) and [`SettingsModal.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/SettingsModal.tsx).
  - Add a dismissible, replayable 3-step Hifdh mini-guide (`noor_hifdh_mini_tour_v1_done` + `How it works` toggle) inside [`QuranHifdhRecitePanel.tsx`](file:///C:/Users/HP/.gemini/antigravity/scratch/muslim-companion/src/components/quran/QuranHifdhRecitePanel.tsx).
- **Consequences & Trade-offs:**
  - **Positive:** New users and family testers discover Noor's core and advanced features in ~30 seconds without hunting through menus; returning users are never interrupted and can replay anytime.
  - **Negative / Risks:** Spotlight steps depend on `data-tour-id` attributes staying attached to navigation and top-bar buttons; unit tests verify every step's `targetId` exists in component sources and guard viewport positioning math.
