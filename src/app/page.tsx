"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import { usePrayerTimes } from "@/hooks/usePrayerTimes";
import { useWakeLock } from "@/hooks/useWakeLock";
import { Navbar } from "@/components/Navbar";
import { BottomNav, NavTab } from "@/components/BottomNav";
import { PrayerTimes } from "@/components/PrayerTimes";
import { PwaManager } from "@/components/PwaManager";
import { ToastHost } from "@/components/ToastHost";
import { MiniAudioPlayer } from "@/components/MiniAudioPlayer";
import {
  AppTheme,
  ThemeScheduleMode,
  MiniAudioSnapshot,
  QuranJumpRequest,
} from "@/types";
import {
  NotificationSettings,
  DEFAULT_NOTIFICATION_SETTINGS,
  getActiveAdhanPlaybackStatus,
  getAndroidWidgetAudioState,
  normalizeAdhanMode,
  NOTIFICATION_SETTINGS_UPDATED_EVENT,
  schedulePrayerNotifications,
  stopAllAthanAudio,
  syncAndroidPrayerWidget,
  type WidgetDaySchedule,
} from "@/utils/notifications";
import { FASTING_UPDATED_EVENT, toLocalDateKey } from "@/utils/fastingLogs";
import { getHijriDate } from "@/utils/hijri";
import {
  getLanguageDirection,
  getTranslations,
  isSupportedUiLanguage,
  LARGE_TEXT_STORAGE_KEY,
  UI_LANG_STORAGE_KEY,
  UiLanguage,
} from "@/i18n/translations";
import { getAndroidSystemFontScale } from "@/utils/backgroundAudio";
import { computeEffectiveSystemScale } from "@/utils/systemFontScale";
import { APP_WALKTHROUGH_DONE_KEY } from "@/data/walkthroughSteps";

const TabLoadingSkeleton = () => (
  <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
    <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
    <span className="text-xs font-medium text-slate-300">Loading module...</span>
  </div>
);

const QuranReader = dynamic(
  () => import("@/components/QuranReader").then((m) => m.QuranReader),
  { loading: () => <TabLoadingSkeleton /> }
);
const AdhkarTasbih = dynamic(
  () => import("@/components/AdhkarTasbih").then((m) => m.AdhkarTasbih),
  { loading: () => <TabLoadingSkeleton /> }
);
const QiblaCompass = dynamic(
  () => import("@/components/QiblaCompass").then((m) => m.QiblaCompass),
  { loading: () => <TabLoadingSkeleton /> }
);
const ZakatCalculator = dynamic(
  () => import("@/components/ZakatCalculator").then((m) => m.ZakatCalculator),
  { loading: () => <TabLoadingSkeleton /> }
);
const HijriCalendar = dynamic(
  () => import("@/components/HijriCalendar").then((m) => m.HijriCalendar),
  { loading: () => <TabLoadingSkeleton /> }
);
const MediaHub = dynamic(
  () => import("@/components/MediaHub").then((m) => m.MediaHub),
  { loading: () => <TabLoadingSkeleton /> }
);
const CardStudio = dynamic(
  () => import("@/components/CardStudio").then((m) => m.CardStudio),
  { loading: () => <TabLoadingSkeleton /> }
);
const IbadahFocus = dynamic(
  () => import("@/components/IbadahFocus").then((m) => m.IbadahFocus),
  { loading: () => <TabLoadingSkeleton /> }
);
const SettingsModal = dynamic(
  () => import("@/components/SettingsModal").then((m) => m.SettingsModal),
  { ssr: false }
);
const OnboardingSheet = dynamic(
  () => import("@/components/OnboardingSheet").then((m) => m.OnboardingSheet),
  { ssr: false }
);
const AppGuideSheet = dynamic(
  () => import("@/components/AppGuideSheet").then((m) => m.AppGuideSheet),
  { ssr: false }
);
const AppWalkthroughTour = dynamic(
  () => import("@/components/AppWalkthroughTour").then((m) => m.AppWalkthroughTour),
  { ssr: false }
);

const THEME_CYCLE: AppTheme[] = [
  "emerald-dark",
  "oled-black",
  "sepia",
  "dawn-light",
  "warm-light",
];

const THEME_STATUS_BAR_COLORS: Record<AppTheme, string> = {
  "emerald-dark": "#0f172a",
  "oled-black": "#000000",
  sepia: "#1c1813",
  "dawn-light": "#f4f7f5",
  "warm-light": "#faf4e8",
};

export interface QuranAudioController {
  togglePlay: () => void;
  prevAyah: () => void;
  nextAyah: () => void;
  stopAndClose: () => void;
  expandReader: () => void;
}

const EMPTY_MINI_SNAPSHOT: MiniAudioSnapshot = {
  hasSession: false,
  isPlaying: false,
  isReaderOpen: false,
  surahNumber: 1,
  surahName: "Al-Fatihah",
  surahArabic: "الفاتحة",
  activeAyah: 1,
  totalAyahs: 7,
  reciterName: "Mishary Rashid Alafasy",
  progressPercent: 0,
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<NavTab>("prayer");
  const [hasLoadedQuranModule, setHasLoadedQuranModule] = useState(false);
  const [hasLoadedMediaModule, setHasLoadedMediaModule] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isWalkthroughOpen, setIsWalkthroughOpen] = useState(false);
  const [showSetupPrompt, setShowSetupPrompt] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(true);
  const [theme, setTheme] = useState<AppTheme>("emerald-dark");
  const [themeSchedule, setThemeSchedule] = useState<ThemeScheduleMode>("manual");
  const [uiLang, setUiLang] = useState<UiLanguage>("en");
  const [largeTextMode, setLargeTextMode] = useState<boolean>(false);
  const [systemFontScale, setSystemFontScale] = useState<number>(1);
  const [isFocusSessionActive, setIsFocusSessionActive] = useState<boolean>(false);
  const [activeAdhanRing, setActiveAdhanRing] = useState<{ isPlaying: boolean; title: string }>({
    isPlaying: false,
    title: "",
  });

  // Persistent Quran Mini-Player Bridge
  const [miniAudio, setMiniAudio] = useState<MiniAudioSnapshot>(EMPTY_MINI_SNAPSHOT);
  const quranControllerRef = useRef<QuranAudioController | null>(null);
  const [quranJumpRequest, setQuranJumpRequest] = useState<QuranJumpRequest | undefined>(undefined);

  const [cardStudioAyah, setCardStudioAyah] = useState<
    | {
        arabic: string;
        english: string;
        reference: string;
      }
    | undefined
  >(undefined);

  const {
    location,
    setLocation,
    method,
    setMethod,
    madhab,
    setMadhab,
    prayerOffsets,
    setPrayerOffsets,
    highLatRule,
    setHighLatRule,
    hijriOffset,
    setHijriOffset,
    prayers,
    currentTime,
    nextPrayer,
    nextPrayerTargetTime,
    timeRemaining,
    sunnahTimes,
    hijriDateString,
    refreshLocation,
    isLocating,
    getTimesForDate,
  } = usePrayerTimes();

  // Compute effective theme when Auto Sunrise/Maghrib mode is enabled
  const effectiveTheme = useMemo<AppTheme>(() => {
    if (themeSchedule !== "auto-sun" || prayers.length === 0) {
      return theme;
    }
    const sunrise = prayers.find((p) => p.id === "sunrise")?.time;
    const maghrib = prayers.find((p) => p.id === "maghrib")?.time;
    if (!sunrise || !maghrib) return theme;

    const nowMs = currentTime.getTime();
    const isDaytime = nowMs >= sunrise.getTime() && nowMs < maghrib.getTime();
    if (isDaytime) {
      return theme === "warm-light" || theme === "sepia" ? "warm-light" : "dawn-light";
    }
    if (theme === "dawn-light") return "emerald-dark";
    if (theme === "warm-light") return "sepia";
    return theme;
  }, [theme, themeSchedule, prayers, currentTime]);

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(
    DEFAULT_NOTIFICATION_SETTINGS
  );
  const [fastingLogVersion, setFastingLogVersion] = useState<number>(0);
  const lastWidgetAudioSyncRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const timerId = setTimeout(() => {
      try {
        const savedAudio = localStorage.getItem("noor_audio_enabled");
        if (savedAudio !== null) {
          setIsAudioEnabled(savedAudio === "true");
        }
        const savedTheme = localStorage.getItem("noor_app_theme") as AppTheme | null;
        if (savedTheme && THEME_CYCLE.includes(savedTheme)) {
          setTheme(savedTheme);
        }
        const savedSched = localStorage.getItem("noor_theme_schedule") as ThemeScheduleMode | null;
        if (savedSched === "auto-sun" || savedSched === "manual") {
          setThemeSchedule(savedSched);
        }
        const savedLang = localStorage.getItem(UI_LANG_STORAGE_KEY);
        if (isSupportedUiLanguage(savedLang)) {
          setUiLang(savedLang);
        }
        const savedLargeText = localStorage.getItem(LARGE_TEXT_STORAGE_KEY);
        if (savedLargeText === "true") {
          setLargeTextMode(true);
        }
        const savedNotif = localStorage.getItem("noor_notification_settings");
        if (savedNotif) {
          const parsed = JSON.parse(savedNotif) as Partial<NotificationSettings>;
          setNotificationSettings({
            ...DEFAULT_NOTIFICATION_SETTINGS,
            ...parsed,
            adhanMode: normalizeAdhanMode(parsed.adhanMode),
          });
        }

        const completed = localStorage.getItem("noor_onboarding_v1_done");
        const hasExistingData =
          Boolean(localStorage.getItem("noor_location")) ||
          Boolean(localStorage.getItem("noor_salah_tracker"));
        if (completed === "true" || hasExistingData) {
          localStorage.setItem("noor_onboarding_v1_done", "true");
        } else {
          setShowSetupPrompt(true);
        }
      } catch {
        // Ignore storage read errors
      }
    }, 0);
    return () => clearTimeout(timerId);
  }, []);

  // Sync data-theme, RTL/LTR language direction, and Senior Large-Text mode on <html>
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-theme", effectiveTheme);
    document.documentElement.setAttribute("dir", getLanguageDirection(uiLang));
    document.documentElement.setAttribute("lang", uiLang);
    document.documentElement.setAttribute("data-large-text", largeTextMode ? "true" : "false");
    document.documentElement.style.setProperty(
      "--noor-sys-font-scale",
      String(computeEffectiveSystemScale(systemFontScale, largeTextMode))
    );

    const hex = THEME_STATUS_BAR_COLORS[effectiveTheme] || "#0f172a";
    const metaTags = document.querySelectorAll('meta[name="theme-color"]');
    if (metaTags.length > 0) {
      metaTags.forEach((tag) => tag.setAttribute("content", hex));
    } else {
      const meta = document.createElement("meta");
      meta.name = "theme-color";
      meta.content = hex;
      document.head.appendChild(meta);
    }
  }, [effectiveTheme, uiLang, largeTextMode, systemFontScale]);

  // Mirror Android's Display Font Size and Home Screen Widget Adhan Mute state on launch & resume
  useEffect(() => {
    let cancelled = false;
    const syncNativeState = () => {
      getAndroidSystemFontScale().then((scale) => {
        if (!cancelled) setSystemFontScale(scale);
      });
      getAndroidWidgetAudioState().then((st) => {
        if (cancelled || !st) return;
        if (st.toggledAtMs > 0 && st.toggledAtMs > lastWidgetAudioSyncRef.current) {
          lastWidgetAudioSyncRef.current = st.toggledAtMs;
          setIsAudioEnabled(st.audioEnabled);
          try {
            localStorage.setItem("noor_audio_enabled", String(st.audioEnabled));
          } catch {
            // Ignore storage write errors
          }
        }
      });
    };
    syncNativeState();
    const handleVisibility = () => {
      if (!document.hidden) syncNativeState();
    };
    const handleFastingChange = () => setFastingLogVersion((v) => v + 1);
    const handleNotifStorageEvent = () => {
      try {
        const raw = localStorage.getItem("noor_notification_settings");
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<NotificationSettings>;
          setNotificationSettings({
            ...DEFAULT_NOTIFICATION_SETTINGS,
            ...parsed,
            adhanMode: normalizeAdhanMode(parsed.adhanMode),
          });
        }
      } catch {
        // Ignore malformed storage JSON
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener(FASTING_UPDATED_EVENT, handleFastingChange);
    window.addEventListener(NOTIFICATION_SETTINGS_UPDATED_EVENT, handleNotifStorageEvent);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener(FASTING_UPDATED_EVENT, handleFastingChange);
      window.removeEventListener(NOTIFICATION_SETTINGS_UPDATED_EVENT, handleNotifStorageEvent);
    };
  }, []);

  // Poll native Android / web Adhan playback status so an unmistakable Stop Adhan banner appears whenever Adhan is calling
  useEffect(() => {
    let cancelled = false;
    const refreshAdhanRing = () => {
      getActiveAdhanPlaybackStatus().then((st) => {
        if (cancelled) return;
        setActiveAdhanRing((prev) =>
          prev.isPlaying === st.isPlaying && prev.title === st.title
            ? prev
            : { isPlaying: st.isPlaying, title: st.title }
        );
      });
    };
    refreshAdhanRing();
    const intervalId = setInterval(refreshAdhanRing, 1500);
    const onVisible = () => {
      if (!document.hidden) refreshAdhanRing();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", refreshAdhanRing);
    window.addEventListener("noor:athan-state", refreshAdhanRing);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", refreshAdhanRing);
      window.removeEventListener("noor:athan-state", refreshAdhanRing);
    };
  }, []);

  // Screen Wake Lock: keep phone screen awake during Quran reading/audio, Adhkar, Qibla, or Ibadah Focus
  const shouldKeepScreenAwake =
    miniAudio.isPlaying ||
    isFocusSessionActive ||
    activeTab === "quran" ||
    activeTab === "adhkar" ||
    activeTab === "qibla" ||
    activeTab === "focus";

  const {
    isSupported: wakeLockSupported,
    isWakeLocked,
    wakeLockEnabled,
    toggleWakeLockPreference,
  } = useWakeLock(shouldKeepScreenAwake);

  const handleChangeTab = (nextTab: NavTab) => {
    if (nextTab === "quran") setHasLoadedQuranModule(true);
    if (nextTab === "media") setHasLoadedMediaModule(true);
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const handleOpenCardStudioForAyah = (ayahData: {
    arabic: string;
    english: string;
    reference: string;
  }) => {
    setCardStudioAyah(ayahData);
    handleChangeTab("cards");
  };

  const handleQuickJumpToQuran = (surah: number, ayah: number = 1, autoPlay: boolean = false) => {
    setHasLoadedQuranModule(true);
    setQuranJumpRequest({ surah, ayah, autoPlay, nonce: Date.now() });
    handleChangeTab("quran");
  };

  const handleChangeTheme = (nextTheme: AppTheme) => {
    setTheme(nextTheme);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_app_theme", nextTheme);
    }
  };

  const handleChangeThemeSchedule = (mode: ThemeScheduleMode) => {
    setThemeSchedule(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_theme_schedule", mode);
    }
  };

  const handleCycleTheme = () => {
    if (themeSchedule === "auto-sun") {
      handleChangeThemeSchedule("manual");
    }
    const nextIdx = (THEME_CYCLE.indexOf(effectiveTheme) + 1) % THEME_CYCLE.length;
    handleChangeTheme(THEME_CYCLE[nextIdx]);
  };

  const handleToggleAudio = () => {
    const next = !isAudioEnabled;
    lastWidgetAudioSyncRef.current = Date.now();
    setIsAudioEnabled(next);
    if (!next) {
      void stopAllAthanAudio();
      setActiveAdhanRing({ isPlaying: false, title: "" });
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_audio_enabled", String(next));
    }
    void syncAndroidPrayerWidget({
      city: location.city,
      hijri: hijriDateString,
      audioEnabled: next,
      userToggledAudio: true,
      days: [],
    });
  };

  const handleStopActiveAdhan = () => {
    void stopAllAthanAudio();
    setActiveAdhanRing({ isPlaying: false, title: "" });
  };

  useEffect(() => {
    if (prayers.length > 0 && typeof window !== "undefined") {
      const futureDays = [1, 2, 3, 4, 5, 6].map((n) => {
        const day = new Date();
        day.setDate(day.getDate() + n);
        return getTimesForDate(day);
      });
      void schedulePrayerNotifications(
        prayers,
        notificationSettings,
        location.city,
        isAudioEnabled,
        futureDays,
        hijriOffset
      );

      // Build 7-day rolling schedule for the offline Android Home Screen Prayer Widget
      const fajrToday = prayers.find((p) => p.id === "fajr")?.time;
      const sunriseToday = prayers.find((p) => p.id === "sunrise")?.time;
      const dhuhrToday = prayers.find((p) => p.id === "dhuhr")?.time;
      const asrToday = prayers.find((p) => p.id === "asr")?.time;
      const maghribToday = prayers.find((p) => p.id === "maghrib")?.time;
      const ishaToday = prayers.find((p) => p.id === "isha")?.time;

      if (fajrToday && sunriseToday && dhuhrToday && asrToday && maghribToday && ishaToday) {
        const widgetDays: WidgetDaySchedule[] = [
          {
            dateKey: toLocalDateKey(fajrToday),
            hijri: hijriDateString || getHijriDate(fajrToday, hijriOffset).formattedEn,
            fajrMs: fajrToday.getTime(),
            sunriseMs: sunriseToday.getTime(),
            dhuhrMs: dhuhrToday.getTime(),
            asrMs: asrToday.getTime(),
            maghribMs: maghribToday.getTime(),
            ishaMs: ishaToday.getTime(),
          },
          ...futureDays.map((d) => ({
            dateKey: toLocalDateKey(d.fajr),
            hijri: getHijriDate(d.fajr, hijriOffset).formattedEn,
            fajrMs: d.fajr.getTime(),
            sunriseMs: d.sunrise.getTime(),
            dhuhrMs: d.dhuhr.getTime(),
            asrMs: d.asr.getTime(),
            maghribMs: d.maghrib.getTime(),
            ishaMs: d.isha.getTime(),
          })),
        ];
        void syncAndroidPrayerWidget({
          city: location.city,
          hijri: hijriDateString,
          audioEnabled: isAudioEnabled,
          days: widgetDays,
        });
      }
    }
  }, [
    prayers,
    notificationSettings,
    location.city,
    isAudioEnabled,
    getTimesForDate,
    hijriOffset,
    hijriDateString,
    fastingLogVersion,
  ]);

  const handleUpdateNotifications = (settings: NotificationSettings) => {
    setNotificationSettings(settings);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_notification_settings", JSON.stringify(settings));
      window.dispatchEvent(new Event(NOTIFICATION_SETTINGS_UPDATED_EVENT));
    }
  };

  const handleSelectCity = (loc: typeof location) => {
    setLocation(loc);
    setShowSetupPrompt(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_onboarding_v1_done", "true");
    }
  };

  const handleChangeUiLang = (nextLang: UiLanguage) => {
    setUiLang(nextLang);
    if (typeof window !== "undefined") {
      localStorage.setItem(UI_LANG_STORAGE_KEY, nextLang);
    }
  };

  const handleToggleLargeTextMode = () => {
    setLargeTextMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem(LARGE_TEXT_STORAGE_KEY, String(next));
      }
      return next;
    });
  };

  const uiDict = getTranslations(uiLang);

  const localizedPrayers = useMemo(() => {
    if (uiLang === "en") return prayers;
    const nameMap: Record<string, string> = {
      fajr: uiDict.prayerFajr,
      sunrise: uiDict.prayerSunrise,
      dhuhr: uiDict.prayerDhuhr,
      asr: uiDict.prayerAsr,
      maghrib: uiDict.prayerMaghrib,
      isha: uiDict.prayerIsha,
    };
    return prayers.map((p) => ({
      ...p,
      name: nameMap[p.id] || p.name,
    }));
  }, [prayers, uiLang, uiDict]);

  const localizedNextPrayer = useMemo(() => {
    if (!nextPrayer || uiLang === "en") return nextPrayer;
    return localizedPrayers.find((p) => p.id === nextPrayer.id) || nextPrayer;
  }, [nextPrayer, localizedPrayers, uiLang]);

  const showMiniPlayer =
    miniAudio.hasSession && (activeTab !== "quran" || !miniAudio.isReaderOpen);

  return (
    <div className="min-h-dvh flex flex-col bg-slate-950 text-white">
      {/* Top App Header */}
      <Navbar
        location={location}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        hijriString={hijriDateString}
        isAudioEnabled={isAudioEnabled}
        onToggleAudio={handleToggleAudio}
        theme={effectiveTheme}
        onCycleTheme={handleCycleTheme}
        wakeLockSupported={wakeLockSupported}
        wakeLockActive={isWakeLocked}
        wakeLockEnabled={wakeLockEnabled}
        onToggleWakeLock={toggleWakeLockPreference}
        uiLang={uiLang}
      />

      {/* Responsive Navigation Tabs (Desktop pills & mobile bottom bar) */}
      <BottomNav activeTab={activeTab} onChangeTab={handleChangeTab} uiLang={uiLang} />

      {/* Sticky In-App Stop Adhan / Suhoor / Adhkar Banner whenever native or web voice is actively calling */}
      {activeAdhanRing.isPlaying && (() => {
        const lowerTitle = (activeAdhanRing.title || "").toLowerCase();
        const isSuhoorCall = lowerTitle.includes("suhoor");
        const isAdhkarCall = !isSuhoorCall && lowerTitle.includes("adhkar");
        return (
          <div
            role="region"
            aria-label={
              isSuhoorCall
                ? "Active Suhoor Alarm"
                : isAdhkarCall
                  ? "Active Adhkar Recitation"
                  : "Active Adhan Call"
            }
            className="sticky top-[57px] z-40 bg-rose-950/95 backdrop-blur-xl border-b border-rose-500/50 px-3.5 sm:px-4 py-2.5 shadow-lg"
          >
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-white truncate">
                  {activeAdhanRing.title ||
                    (isSuhoorCall
                      ? "Suhoor wake-up alarm is ringing"
                      : isAdhkarCall
                        ? "Adhkar is reading aloud"
                        : "Adhan is calling")}
                </p>
                <p className="text-[11px] text-rose-200 truncate">
                  {isSuhoorCall
                    ? "Tap Stop Suhoor to silence the pre-Fajr wake-up chime."
                    : isAdhkarCall
                      ? "Tap Stop Adhkar to silence the spoken recitation."
                      : "Tap Stop Adhan to silence the call to prayer."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleStopActiveAdhan}
                className="min-h-10 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold shadow-md shrink-0 active:scale-95 transition"
              >
                {isSuhoorCall ? "Stop Suhoor" : isAdhkarCall ? "Stop Adhkar" : "Stop Adhan"}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Offline Indicator & Mobile Home-Screen Install Helper */}
      <PwaManager
        hasMiniPlayer={showMiniPlayer}
        suppressInstallPill={showSetupPrompt || isOnboardingOpen || isWalkthroughOpen}
      />

      {/* Main Container */}
      <main
        className={`flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-4 py-4 sm:py-6 ${
          showMiniPlayer ? "pb-36 md:pb-24" : "pb-24 md:pb-12"
        }`}
      >
        {activeTab === "prayer" && (
          <PrayerTimes
            prayers={localizedPrayers}
            nextPrayer={localizedNextPrayer}
            nextPrayerTargetTime={nextPrayerTargetTime}
            timeRemaining={timeRemaining}
            location={location}
            onRefreshLocation={refreshLocation}
            isLocating={isLocating}
            sunnahTimes={sunnahTimes}
            onNavigateToQibla={() => handleChangeTab("qibla")}
            onOpenLocationSettings={() => setIsSettingsOpen(true)}
            onResumeQuran={handleQuickJumpToQuran}
            isAudioEnabled={isAudioEnabled}
            hijriOffset={hijriOffset}
            method={method}
            madhab={madhab}
            highLatRule={highLatRule}
            prayerOffsets={prayerOffsets}
            athanVoice={notificationSettings.athanVoice || "makkah"}
          />
        )}

        {/* Keep QuranReader mounted once visited so recitation continues across tabs */}
        {hasLoadedQuranModule && (
          <div className={activeTab === "quran" ? "block" : "hidden"}>
            <QuranReader
              onOpenCardStudio={handleOpenCardStudioForAyah}
              isTabActive={activeTab === "quran"}
              jumpRequest={quranJumpRequest}
              onAudioSnapshotChange={setMiniAudio}
              controllerRef={quranControllerRef}
            />
          </div>
        )}

        {/* Keep MediaHub mounted once visited so Direct Quran Radio keeps playing across tabs */}
        {hasLoadedMediaModule && (
          <div className={activeTab === "media" ? "block" : "hidden"}>
            <MediaHub isTabActive={activeTab === "media"} />
          </div>
        )}

        {activeTab === "cards" && <CardStudio initialAyah={cardStudioAyah} />}

        {activeTab === "adhkar" && <AdhkarTasbih />}

        {activeTab === "qibla" && <QiblaCompass location={location} />}

        {activeTab === "zakat" && <ZakatCalculator />}

        {activeTab === "calendar" && (
          <HijriCalendar hijriOffset={hijriOffset} onChangeHijriOffset={setHijriOffset} />
        )}

        {activeTab === "focus" && (
          <IbadahFocus
            prayers={localizedPrayers}
            onActiveSessionChange={setIsFocusSessionActive}
          />
        )}
      </main>

      {/* Persistent Quran Mini-Player Dock (above mobile BottomNav) */}
      {showMiniPlayer && (
        <MiniAudioPlayer
          snapshot={miniAudio}
          onTogglePlay={() => quranControllerRef.current?.togglePlay()}
          onPrev={() => quranControllerRef.current?.prevAyah()}
          onNext={() => quranControllerRef.current?.nextAyah()}
          onStop={() => quranControllerRef.current?.stopAndClose()}
          onExpandReader={() => {
            handleChangeTab("quran");
            quranControllerRef.current?.expandReader();
          }}
        />
      )}

      {/* Non-Blocking Mobile Toast Host */}
      <ToastHost hasMiniPlayer={showMiniPlayer} />

      {/* Non-Blocking First-Visit Location Setup Toast Pill (opens OnboardingSheet on tap, zero CLS) */}
      {showSetupPrompt && !isOnboardingOpen && (
        <div
          className={`fixed left-3 right-3 sm:left-5 sm:right-auto sm:max-w-sm z-30 transition-all ${
            showMiniPlayer ? "bottom-36 md:bottom-24" : "bottom-20 md:bottom-5"
          }`}
        >
          <div className="rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-emerald-500/40 px-3.5 py-2.5 flex items-center justify-between gap-2.5 shadow-2xl">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{uiDict.setupCityTitle}</p>
              <p className="text-[11px] text-slate-300 truncate">Currently showing {location.city} defaults</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  setShowSetupPrompt(false);
                  setIsOnboardingOpen(true);
                }}
                className="min-h-9 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition"
              >
                {uiDict.setupCityAction}
              </button>
              <button
                onClick={() => {
                  setShowSetupPrompt(false);
                  setIsWalkthroughOpen(true);
                }}
                className="min-h-9 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-xs font-bold text-emerald-300 transition"
              >
                Tour
              </button>
              <button
                onClick={() => {
                  setShowSetupPrompt(false);
                  if (typeof window !== "undefined") {
                    localStorage.setItem("noor_onboarding_v1_done", "true");
                  }
                }}
                className="min-h-9 px-2 py-1.5 rounded-xl text-xs font-semibold text-slate-200 hover:text-white"
              >
                {uiDict.setupCitySkip}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* First-Run Mobile Onboarding Bottom Sheet (loaded on demand when user taps Choose City) */}
      {isOnboardingOpen && (
        <OnboardingSheet
          isOpen={isOnboardingOpen}
          onClose={() => {
            setIsOnboardingOpen(false);
            try {
              if (localStorage.getItem(APP_WALKTHROUGH_DONE_KEY) !== "true") {
                setIsWalkthroughOpen(true);
              }
            } catch {
              // ignore storage read errors
            }
          }}
          location={location}
          onSelectCity={handleSelectCity}
          onRefreshLocation={refreshLocation}
          isLocating={isLocating}
          method={method}
          onChangeMethod={setMethod}
          madhab={madhab}
          onChangeMadhab={setMadhab}
        />
      )}

      {/* Interactive 6-Step Guided Spotlight Walkthrough */}
      {isWalkthroughOpen && (
        <AppWalkthroughTour
          isOpen={isWalkthroughOpen}
          onClose={() => setIsWalkthroughOpen(false)}
          onNavigateTab={handleChangeTab}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenGuide={() => setIsGuideOpen(true)}
        />
      )}

      {/* App Guide Bottom Sheet / Modal */}
      {isGuideOpen && (
        <AppGuideSheet
          isOpen={isGuideOpen}
          onClose={() => setIsGuideOpen(false)}
          activeTab={activeTab}
          onNavigateTab={handleChangeTab}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onStartWalkthrough={() => setIsWalkthroughOpen(true)}
        />
      )}

      {/* Settings Bottom Sheet / Modal */}
      {isSettingsOpen && (
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onStartWalkthrough={() => setIsWalkthroughOpen(true)}
          method={method}
          onChangeMethod={setMethod}
          madhab={madhab}
          onChangeMadhab={setMadhab}
          location={location}
          onSelectCity={handleSelectCity}
          onRefreshLocation={refreshLocation}
          isLocating={isLocating}
          notificationSettings={notificationSettings}
          onUpdateNotifications={handleUpdateNotifications}
          prayerOffsets={prayerOffsets}
          onChangePrayerOffsets={setPrayerOffsets}
          highLatRule={highLatRule}
          onChangeHighLatRule={setHighLatRule}
          hijriOffset={hijriOffset}
          onChangeHijriOffset={setHijriOffset}
          theme={theme}
          onChangeTheme={handleChangeTheme}
          themeSchedule={themeSchedule}
          onChangeThemeSchedule={handleChangeThemeSchedule}
          uiLang={uiLang}
          onChangeUiLang={handleChangeUiLang}
          largeTextMode={largeTextMode}
          onToggleLargeTextMode={handleToggleLargeTextMode}
          wakeLockSupported={wakeLockSupported}
          wakeLockEnabled={wakeLockEnabled}
          wakeLockActive={isWakeLocked}
          onToggleWakeLock={toggleWakeLockPreference}
        />
      )}
    </div>
  );
}
