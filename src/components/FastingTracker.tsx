"use client";

import React, { useState, useEffect, useMemo } from "react";
import { PrayerTimeItem, LocationCoords, RamadanDua } from "@/types";
import { RAMADAN_DUAS, RAMADAN_ASHRA_INFO } from "@/data/ramadanData";
import { findNextIslamicEventDate, getHijriDateDetails } from "@/utils/hijri";
import {
  FAST_TAG_META,
  FASTING_UPDATED_EVENT,
  FastTagType,
  loadUnifiedFastingStore,
  MAX_FASTING_NOTE_LENGTH,
  saveUnifiedFastingStore,
  setFastingDayNote,
  summarizeFastingStore,
  toLocalDateKey,
  UnifiedFastingStore,
} from "@/utils/fastingLogs";
import { showToast } from "@/components/ToastHost";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  isNativeNotificationPlatform,
  normalizeAdhanMode,
  normalizeSuhoorAlarmMode,
  normalizeSuhoorAlarmScope,
  normalizeSuhoorLeadMinutes,
  NOTIFICATION_SETTINGS_UPDATED_EVENT,
  NotificationSettings,
  scheduleTestSuhoorNotification,
  stopAllAthanAudio,
  SUHOOR_LEAD_OPTIONS,
} from "@/utils/notifications";
import {
  Bell,
  Moon,
  Sun,
  Utensils,
  Sparkles,
  CheckCircle2,
  Clock,
  Volume2,
  Square,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  StickyNote,
} from "lucide-react";

interface FastingTrackerProps {
  prayers: PrayerTimeItem[];
  location: LocationCoords;
  hijriOffset?: number;
}

export const FastingTracker: React.FC<FastingTrackerProps> = ({ prayers, location, hijriOffset = 0 }) => {
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [selectedDuaIndex, setSelectedDuaIndex] = useState(0);
  const [hasCopiedDua, setHasCopiedDua] = useState(false);
  const [isSpeakingDua, setIsSpeakingDua] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [isNoteOpen, setIsNoteOpen] = useState<boolean>(false);
  const [fastingStore, setFastingStore] = useState<UnifiedFastingStore>({
    logs: {},
    qazaOwedTarget: 0,
    notes: {},
  });
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(
    DEFAULT_NOTIFICATION_SETTINGS
  );

  const loadStoredNotifSettings = (): NotificationSettings => {
    if (typeof window === "undefined") return DEFAULT_NOTIFICATION_SETTINGS;
    try {
      const raw = localStorage.getItem("noor_notification_settings");
      if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
      const parsed = JSON.parse(raw) as Partial<NotificationSettings>;
      return {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        ...parsed,
        adhanMode: normalizeAdhanMode(parsed.adhanMode),
      };
    } catch {
      return DEFAULT_NOTIFICATION_SETTINGS;
    }
  };

  const updateFastingNotifSettings = (patch: Partial<NotificationSettings>) => {
    const next: NotificationSettings = {
      ...notifSettings,
      ...patch,
      enabled: patch.suhoorAlarmEnabled || patch.sunnahFastingReminders ? true : notifSettings.enabled,
    };
    setNotifSettings(next);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("noor_notification_settings", JSON.stringify(next));
        window.dispatchEvent(new Event(NOTIFICATION_SETTINGS_UPDATED_EVENT));
      } catch {
        // Ignore storage write errors
      }
    }
  };

  // Hydrate client clock & stored logs post-mount, then tick every second
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setCurrentTime(new Date());
      setFastingStore(loadUnifiedFastingStore());
      setNotifSettings(loadStoredNotifSettings());
    });
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const onFastingSync = () => setFastingStore(loadUnifiedFastingStore());
    const onNotifSync = () => setNotifSettings(loadStoredNotifSettings());
    window.addEventListener(FASTING_UPDATED_EVENT, onFastingSync);
    window.addEventListener(NOTIFICATION_SETTINGS_UPDATED_EVENT, onNotifSync);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener(FASTING_UPDATED_EVENT, onFastingSync);
      window.removeEventListener(NOTIFICATION_SETTINGS_UPDATED_EVENT, onNotifSync);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const todayKey = useMemo(
    () => (currentTime ? toLocalDateKey(currentTime) : "2026-01-01"),
    [currentTime]
  );
  const hijri = useMemo(
    () => (currentTime ? getHijriDateDetails(currentTime, hijriOffset) : null),
    [currentTime, hijriOffset]
  );
  const isRamadanMonth = hijri?.month === 9;
  const savedTodayNote = fastingStore.notes?.[todayKey] || "";
  const noteDraft = noteDrafts[todayKey] ?? savedTodayNote;

  const nextRamadanInfo = useMemo(() => {
    if (!currentTime || isRamadanMonth) return null;
    return findNextIslamicEventDate(9, 1, currentTime, hijriOffset);
  }, [isRamadanMonth, currentTime, hijriOffset]);

  const changeDuaIndex = (updater: (prev: number) => number) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeakingDua(false);
    setSelectedDuaIndex(updater);
  };

  const handleSaveTodayNote = (e: React.FormEvent) => {
    e.preventDefault();
    const nextStore = setFastingDayNote(fastingStore, todayKey, noteDraft);
    setFastingStore(nextStore);
    saveUnifiedFastingStore(nextStore);
    setNoteDrafts((prev) => {
      const next = { ...prev };
      delete next[todayKey];
      return next;
    });
    showToast(noteDraft.trim() ? "Fasting note saved." : "Fasting note cleared.", "success");
    if (!noteDraft.trim()) setIsNoteOpen(false);
  };

  const todayFastTag: FastTagType | null = fastingStore.logs[todayKey] || null;
  const isFastingToday = Boolean(todayFastTag);

  const toggleFastingToday = (preferredTag?: FastTagType) => {
    const nextLogs = { ...fastingStore.logs };
    if (preferredTag) {
      if (nextLogs[todayKey] === preferredTag) {
        delete nextLogs[todayKey];
      } else {
        nextLogs[todayKey] = preferredTag;
      }
    } else if (nextLogs[todayKey]) {
      delete nextLogs[todayKey];
    } else {
      nextLogs[todayKey] = isRamadanMonth ? "ramadan" : hijri?.month === 10 ? "shawwal" : "sunnah";
    }
    const nextStore: UnifiedFastingStore = { ...fastingStore, logs: nextLogs };
    setFastingStore(nextStore);
    saveUnifiedFastingStore(nextStore);
  };

  const fastingSummary = useMemo(() => summarizeFastingStore(fastingStore), [fastingStore]);
  const totalFastedDays = fastingSummary.totalFasted;

  // Ashra info
  const currentAshra = useMemo(() => {
    const d = hijri?.day || 1;
    if (d <= 10) return RAMADAN_ASHRA_INFO.first;
    if (d <= 20) return RAMADAN_ASHRA_INFO.second;
    return RAMADAN_ASHRA_INFO.third;
  }, [hijri?.day]);

  // Resolve Fajr & Maghrib times from prayer items
  const fajrPrayer = prayers.find((p) => p.id === "fajr");
  const maghribPrayer = prayers.find((p) => p.id === "maghrib");

  // Imsak cutoff is 10 minutes before Fajr
  const imsakFormattedTime = useMemo(() => {
    if (!currentTime || !fajrPrayer) return "--:--";
    const imsakDate = new Date(fajrPrayer.time.getTime() - 10 * 60 * 1000);
    return imsakDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
  }, [currentTime, fajrPrayer]);

  const fastingTiming = useMemo(() => {
    if (!currentTime || !fajrPrayer || !maghribPrayer) {
      return {
        status: "idle",
        countdownText: "--:--:--",
        targetLabel: "Prayer calculation...",
        percentage: 0,
      };
    }

    const nowMs = currentTime.getTime();
    const fajrMs = fajrPrayer.time.getTime();
    const maghribMs = maghribPrayer.time.getTime();

    // Currently daytime between Fajr and Maghrib: Fasting active!
    if (nowMs >= fajrMs && nowMs < maghribMs) {
      const remainingMs = Math.max(0, maghribMs - nowMs);
      const totalDayMs = maghribMs - fajrMs;
      const elapsedMs = nowMs - fajrMs;
      const percentage = Math.min(100, Math.round((elapsedMs / totalDayMs) * 100));

      const hours = Math.floor(remainingMs / (1000 * 60 * 60));
      const mins = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((remainingMs % (1000 * 60)) / 1000);
      const countdown = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

      return {
        status: "fasting",
        countdownText: countdown,
        targetLabel: "Time until Iftar (Maghrib)",
        targetTime: maghribPrayer.formattedTime,
        percentage,
      };
    }

    // Between Maghrib and next Fajr (Eating / Suhoor window)
    let nextFajrMs = fajrMs;
    if (nowMs >= maghribMs) {
      // Fajr is tomorrow
      nextFajrMs = fajrMs + 24 * 60 * 60 * 1000;
    }
    const remainingMs = Math.max(0, nextFajrMs - nowMs);
    const hours = Math.floor(remainingMs / (1000 * 60 * 60));
    const mins = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((remainingMs % (1000 * 60)) / 1000);
    const countdown = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

    return {
      status: "suhoor",
      countdownText: countdown,
      targetLabel: "Suhoor & Fajr Cutoff In",
      targetTime: fajrPrayer.formattedTime,
      percentage: 100,
    };
  }, [currentTime, fajrPrayer, maghribPrayer]);

  const activeDua: RamadanDua = RAMADAN_DUAS[selectedDuaIndex] || RAMADAN_DUAS[0];

  const handleToggleSpeakDua = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Speech audio is not supported in this browser.", "info");
      return;
    }
    const synth = window.speechSynthesis;
    if (isSpeakingDua) {
      synth.cancel();
      setIsSpeakingDua(false);
      return;
    }
    synth.cancel();
    const voices = synth.getVoices();
    const arabicVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    const utterance = new SpeechSynthesisUtterance(
      arabicVoice ? activeDua.arabic : activeDua.transliteration
    );
    if (arabicVoice) {
      utterance.voice = arabicVoice;
      utterance.lang = arabicVoice.lang;
    } else {
      utterance.lang = "en-US";
      showToast("No Arabic voice installed; reading transliteration aloud.", "info");
    }
    utterance.rate = 0.85;
    utterance.onend = () => setIsSpeakingDua(false);
    utterance.onerror = () => setIsSpeakingDua(false);
    setIsSpeakingDua(true);
    synth.speak(utterance);
  };

  const copyDuaToClipboard = async () => {
    if (typeof window === "undefined") return;
    const text = `${activeDua.title}\n\n${activeDua.arabic}\n\n${activeDua.transliteration}\n\n"${activeDua.translation}"\n— ${activeDua.reference}`;
    try {
      await navigator.clipboard.writeText(text);
      setHasCopiedDua(true);
      showToast("Dua copied to clipboard.", "success");
      setTimeout(() => setHasCopiedDua(false), 2000);
    } catch {
      showToast("Clipboard copy unavailable in this browser.", "error");
    }
  };

  return (
    <div className="space-y-4">
      {/* Fasting & Ramadan Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950/80 to-slate-950 border border-emerald-700/40 p-5 md:p-7 shadow-2xl">
        {/* Background Ambient Glow */}
        <div className="absolute -top-12 -right-12 w-60 h-60 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-60 h-60 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col gap-6">
          {/* Header Row: Fasting Status & Ramadan Milestone */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400">
                {fastingTiming.status === "fasting" ? (
                  <Sun className="w-5 h-5 text-amber-400 animate-pulse" />
                ) : (
                  <Moon className="w-5 h-5 text-emerald-300" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg md:text-xl font-bold text-white tracking-tight">
                    {fastingTiming.status === "fasting" ? "Fasting in Progress" : "Suhoor & Eating Window"}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {isRamadanMonth && hijri
                      ? `Ramadan Day ${hijri.day}`
                      : nextRamadanInfo
                      ? nextRamadanInfo.daysRemaining === 1
                        ? "Ramadan Begins Tomorrow!"
                        : `${nextRamadanInfo.daysRemaining} Days Until Ramadan`
                      : "Daily Fasting"}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {location.label || location.city} •{" "}
                  {isRamadanMonth
                    ? `${currentAshra.title} • ${currentAshra.days}`
                    : nextRamadanInfo
                    ? `Est. 1 Ramadan ${nextRamadanInfo.hijriYear} AH: ${nextRamadanInfo.date.toLocaleDateString(
                        undefined,
                        { month: "short", day: "numeric", year: "numeric" }
                      )}`
                    : hijri
                    ? `Hijri ${hijri.day} ${hijri.monthName} ${hijri.year} AH`
                    : "Islamic Hijri Calendar"}
                </p>
              </div>
            </div>

            {/* Daily Fast Tracker Button */}
            <button
              onClick={() => toggleFastingToday()}
              className={`flex items-center gap-2 min-h-10 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                isFastingToday
                  ? "bg-emerald-600/30 border-emerald-500 text-emerald-200 shadow-sm shadow-emerald-500/20"
                  : "bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-500"
              }`}
            >
              <CheckCircle2 className={`w-4 h-4 ${isFastingToday ? "text-emerald-400" : "text-slate-500"}`} />
              <span>
                {todayFastTag ? `Logged: ${FAST_TAG_META[todayFastTag].label}` : "Log Fast Today"}
              </span>
            </button>
          </div>

          {/* Unified Fast Tag Selector + Shawwal 6 & Qaza Sync Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/60 border border-slate-800/80 rounded-2xl px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["ramadan", "sunnah", "shawwal", "qaza"] as FastTagType[]).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleFastingToday(tag)}
                  className={`min-h-8 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    todayFastTag === tag
                      ? FAST_TAG_META[tag].badgeClass
                      : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                  }`}
                >
                  {FAST_TAG_META[tag].label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-300">
              <span>Shawwal: <strong className="text-sky-300">{Math.min(6, fastingSummary.shawwalCount)}/6</strong></span>
              <span>•</span>
              <span>Qaza left: <strong className="text-amber-300">{fastingSummary.qazaRemaining}</strong></span>
              <button
                type="button"
                onClick={() => setIsNoteOpen((o) => !o)}
                className={`ml-1 inline-flex items-center gap-1 min-h-7 px-2 py-0.5 rounded-lg border text-[11px] font-semibold transition ${
                  savedTodayNote || isNoteOpen
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-200"
                    : "bg-slate-900 border-slate-700 text-slate-300 hover:text-white"
                }`}
              >
                <StickyNote className="w-3 h-3" />
                <span>{savedTodayNote ? "Edit Note" : "Add Note"}</span>
              </button>
            </div>
          </div>

          {/* Optional Daily Fasting Reflection / Reason Note */}
          {(isNoteOpen || savedTodayNote) && (
            <form
              onSubmit={handleSaveTodayNote}
              className="flex flex-col sm:flex-row gap-2 bg-slate-950/60 border border-slate-800/80 rounded-2xl p-2.5"
            >
              <input
                type="text"
                value={noteDraft}
                onChange={(e) =>
                  setNoteDrafts((prev) => ({ ...prev, [todayKey]: e.target.value }))
                }
                maxLength={MAX_FASTING_NOTE_LENGTH}
                placeholder="Add today's fasting reflection or reason for missed/Qaza fast..."
                aria-label="Daily fasting note"
                className="flex-1 min-h-9 rounded-xl bg-slate-900 border border-slate-700 px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="min-h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold shrink-0 transition"
              >
                Save Note
              </button>
            </form>
          )}

          {/* Main Countdown Centerpiece */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-slate-900/60 p-4 rounded-2xl border border-emerald-900/40 backdrop-blur-sm">
            {/* Countdown timer */}
            <div className="md:col-span-2 space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                <Clock className="w-3.5 h-3.5" />
                <span>{fastingTiming.targetLabel}</span>
                {fastingTiming.targetTime && (
                  <span className="text-slate-400">({fastingTiming.targetTime})</span>
                )}
              </div>
              <div className="text-3xl md:text-5xl font-mono font-extrabold tracking-tight text-white drop-shadow">
                {fastingTiming.countdownText}
              </div>

              {/* Day Progress bar when fasting */}
              {fastingTiming.status === "fasting" && (
                <div className="space-y-1 pt-1.5">
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700/60">
                    <div
                      className="bg-gradient-to-r from-teal-500 to-emerald-400 h-full rounded-full transition-all duration-1000"
                      style={{ width: `${fastingTiming.percentage}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Fajr {fajrPrayer?.formattedTime}</span>
                    <span className="font-semibold text-emerald-400">{fastingTiming.percentage}% completed</span>
                    <span>Maghrib (Iftar) {maghribPrayer?.formattedTime}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Suhoor & Iftar Quick Reference Badges */}
            <div className="grid grid-cols-2 md:grid-cols-1 gap-2 pt-2 md:pt-0 border-t md:border-t-0 md:border-l border-slate-800 md:pl-4">
              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/40 border border-slate-700/50">
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  <Utensils className="w-3.5 h-3.5 text-teal-400" />
                  <span>Imsak (-10m):</span>
                </div>
                <span className="text-xs font-bold text-white font-mono">
                  {imsakFormattedTime}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/40 border border-slate-700/50">
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Iftar (Break):</span>
                </div>
                <span className="text-xs font-bold text-amber-300 font-mono">
                  {maghribPrayer ? maghribPrayer.formattedTime : "--:--"}
                </span>
              </div>
            </div>
          </div>

          {/* Daily Rotating Duas Carousel */}
          <div className="space-y-2 bg-gradient-to-r from-emerald-950/40 to-teal-950/30 p-4 rounded-2xl border border-emerald-800/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{activeDua.title}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() =>
                    changeDuaIndex((prev) => (prev === 0 ? RAMADAN_DUAS.length - 1 : prev - 1))
                  }
                  className="p-1 rounded-lg bg-slate-800/60 hover:bg-slate-700 text-slate-300 transition-colors"
                  aria-label="Previous Dua"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[11px] text-slate-400">
                  {selectedDuaIndex + 1} / {RAMADAN_DUAS.length}
                </span>
                <button
                  onClick={() =>
                    changeDuaIndex((prev) => (prev === RAMADAN_DUAS.length - 1 ? 0 : prev + 1))
                  }
                  className="p-1 rounded-lg bg-slate-800/60 hover:bg-slate-700 text-slate-300 transition-colors"
                  aria-label="Next Dua"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleSpeakDua}
                  className={`p-1 ml-1 rounded-lg transition-colors ${
                    isSpeakingDua
                      ? "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                      : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300"
                  }`}
                  title={isSpeakingDua ? "Stop Dua audio" : "Listen to Dua pronunciation"}
                  aria-label={isSpeakingDua ? "Stop Dua pronunciation" : "Play Dua pronunciation"}
                >
                  {isSpeakingDua ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={copyDuaToClipboard}
                  className="p-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 transition-colors"
                  title="Copy Dua"
                  aria-label="Copy Dua"
                >
                  {hasCopiedDua ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Arabic Text */}
            <p className="font-arabic text-xl md:text-2xl text-right text-emerald-200 leading-loose py-1 selection:bg-emerald-500 selection:text-white">
              {activeDua.arabic}
            </p>

            {/* Transliteration */}
            <p className="text-xs text-emerald-300/80 italic font-sans">{activeDua.transliteration}</p>

            {/* Translation */}
            <p className="text-xs text-slate-300 leading-relaxed font-sans font-medium">
              &ldquo;{activeDua.translation}&rdquo;
            </p>

            <div className="text-[10px] text-slate-500 pt-1 flex justify-between items-center">
              <span>{activeDua.reference}</span>
              <span className="text-emerald-500/80 font-medium">Total Fasted Days: {totalFastedDays}</span>
            </div>
          </div>

          {/* Pre-Fajr Suhoor Wake-Up & Sunnah Fasting Alarms Quick Card */}
          <div className="mt-4 pt-4 border-t border-white/[0.06] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-amber-500/25 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell className="w-4 h-4 text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">Pre-Fajr Suhoor Alarm</div>
                    <div className="text-[11px] text-slate-400">
                      {normalizeSuhoorLeadMinutes(notifSettings.suhoorLeadMinutes)}m before Fajr •{" "}
                      {normalizeSuhoorAlarmScope(notifSettings.suhoorAlarmScope) === "every-day"
                        ? "Every Day"
                        : "Fasting Days"}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Enable Pre-Fajr Suhoor Alarm"
                  checked={Boolean(notifSettings.suhoorAlarmEnabled)}
                  onChange={(e) =>
                    updateFastingNotifSettings({ suhoorAlarmEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-500 cursor-pointer shrink-0"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {SUHOOR_LEAD_OPTIONS.map((mins) => {
                  const active =
                    normalizeSuhoorLeadMinutes(notifSettings.suhoorLeadMinutes) === mins;
                  return (
                    <button
                      type="button"
                      key={mins}
                      onClick={() => updateFastingNotifSettings({ suhoorLeadMinutes: mins })}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                        active
                          ? "bg-amber-600 border-amber-400 text-white"
                          : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                      }`}
                    >
                      {mins}m
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    updateFastingNotifSettings({
                      suhoorAlarmScope:
                        normalizeSuhoorAlarmScope(notifSettings.suhoorAlarmScope) === "every-day"
                          ? "fasting-days"
                          : "every-day",
                    })
                  }
                  className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 text-emerald-300 text-[11px] font-semibold hover:text-white transition"
                >
                  {normalizeSuhoorAlarmScope(notifSettings.suhoorAlarmScope) === "every-day"
                    ? "Scope: Every Day"
                    : "Scope: Fasting Days"}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const mode = normalizeSuhoorAlarmMode(notifSettings.suhoorAlarmMode);
                    const mins = normalizeSuhoorLeadMinutes(notifSettings.suhoorLeadMinutes);
                    const ok = await scheduleTestSuhoorNotification(location.city, 10, mode, mins);
                    showToast(
                      ok
                        ? isNativeNotificationPlatform()
                          ? "Suhoor Wake-Up Alarm test scheduled in 10s. Tap Stop Suhoor to silence."
                          : "Suhoor wake-up chime test started."
                        : "Allow notifications in Settings to test Suhoor alarm.",
                      ok ? "success" : "error"
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg border border-amber-500/40 bg-slate-900 text-amber-200 hover:text-white text-[11px] font-semibold transition"
                >
                  {isNativeNotificationPlatform() ? "Test Suhoor (10s)" : "Test Suhoor"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await stopAllAthanAudio();
                    showToast("Stopped active Suhoor / Adhan audio.", "info");
                  }}
                  className="px-2.5 py-1 rounded-lg border border-rose-500/40 bg-rose-950/60 text-rose-200 hover:text-white text-[11px] font-semibold transition"
                >
                  Stop
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-emerald-500/25 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">
                    Sunnah Fasting Night-Before Reminders
                  </div>
                  <div className="text-[11px] text-slate-400">
                    35m after Maghrib before Sunnah fast days (skips Eid &amp; Tashreeq)
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Enable Sunnah Fasting Night-Before Reminders"
                  checked={Boolean(notifSettings.sunnahFastingReminders)}
                  onChange={(e) =>
                    updateFastingNotifSettings({ sunnahFastingReminders: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-500 cursor-pointer shrink-0"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateFastingNotifSettings({
                      sunnahFastingReminders: true,
                      sunnahMonThuReminder: notifSettings.sunnahMonThuReminder === false,
                    })
                  }
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                    notifSettings.sunnahFastingReminders &&
                    notifSettings.sunnahMonThuReminder !== false
                      ? "bg-emerald-950/70 border-emerald-400 text-emerald-200"
                      : "bg-slate-900 border-slate-800 text-slate-400"
                  }`}
                >
                  Mon &amp; Thu
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateFastingNotifSettings({
                      sunnahFastingReminders: true,
                      sunnahWhiteDaysReminder: notifSettings.sunnahWhiteDaysReminder === false,
                    })
                  }
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                    notifSettings.sunnahFastingReminders &&
                    notifSettings.sunnahWhiteDaysReminder !== false
                      ? "bg-emerald-950/70 border-emerald-400 text-emerald-200"
                      : "bg-slate-900 border-slate-800 text-slate-400"
                  }`}
                >
                  White Days (13, 14, 15 Hijri)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
