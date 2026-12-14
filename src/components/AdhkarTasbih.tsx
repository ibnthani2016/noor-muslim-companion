"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  MORNING_ADHKAR,
  EVENING_ADHKAR,
  AFTER_SALAH_ADHKAR,
  SLEEP_ADHKAR,
} from "@/data/adhkarData";
import { DhikrItem } from "@/types";
import {
  RotateCcw,
  Volume2,
  VolumeX,
  CheckCircle2,
  Award,
  Flame,
  Sparkles,
  Layers,
  List,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

type AdhkarTab = "morning" | "evening" | "after_salah" | "sleep" | "tasbih";

const TAB_ITEMS: { id: AdhkarTab; label: string; arabic: string }[] = [
  { id: "morning", label: "Morning", arabic: "الصباح" },
  { id: "evening", label: "Evening", arabic: "المساء" },
  { id: "after_salah", label: "After Salah", arabic: "الصلاة" },
  { id: "sleep", label: "Before Sleep", arabic: "النوم" },
  { id: "tasbih", label: "Tasbih", arabic: "المسبحة" },
];

const TASBIH_PRESETS = [
  { id: "subhanallah", label: "Subhanallah", arabic: "سُبْحَانَ اللَّهِ", target: 33 },
  { id: "alhamdulillah", label: "Alhamdulillah", arabic: "الْحَمْدُ لِلَّهِ", target: 33 },
  { id: "allahuakbar", label: "Allahu Akbar", arabic: "اللَّهُ أَكْبَرُ", target: 33 },
  { id: "astaghfirullah", label: "Astaghfirullah", arabic: "أَسْتَغْفِرُ اللَّهَ", target: 100 },
  { id: "tahlil", label: "La ilaha illallah", arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ", target: 100 },
  { id: "salawat", label: "Salawat on Prophet", arabic: "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ", target: 100 },
];

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const AdhkarTasbih: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdhkarTab>("morning");
  const [viewMode, setViewMode] = useState<"deck" | "list">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("noor_adhkar_view_mode") as "deck" | "list") || "deck";
    }
    return "deck";
  });
  const [deckIndex, setDeckIndex] = useState(0);
  const [isEyesFreeOpen, setIsEyesFreeOpen] = useState(false);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const audioCtxRef = useRef<AudioContext | null>(null);
  const pointerHandledRef = useRef<boolean>(false);

  // Date-keyed Adhkar completion history: { "YYYY-MM-DD": { "m-1": 1, ... } }
  const [dailyAdhkarHistory, setDailyAdhkarHistory] = useState<
    Record<string, Record<string, number>>
  >(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("noor_adhkar_daily_v2");
        if (saved) return JSON.parse(saved);
        const legacy = localStorage.getItem("noor_adhkar_counts");
        if (legacy) {
          return { [getTodayDateKey()]: JSON.parse(legacy) };
        }
      } catch {
        return {};
      }
    }
    return {};
  });

  const adhkarCounts = dailyAdhkarHistory[todayKey] || {};

  // Digital Tasbih per-preset & lifetime state
  const [selectedPresetIndex, setSelectedPresetIndex] = useState(0);
  const [presetCounts, setPresetCounts] = useState<Record<string, number>>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("noor_tasbih_presets");
        return saved ? JSON.parse(saved) : {};
      } catch {
        return {};
      }
    }
    return {};
  });

  const [lifetimeTasbih, setLifetimeTasbih] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("noor_tasbih_lifetime");
      return saved ? parseInt(saved, 10) || 0 : 0;
    }
    return 0;
  });

  const [soundFeedback, setSoundFeedback] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_adhkar_daily_v2", JSON.stringify(dailyAdhkarHistory));
    }
  }, [dailyAdhkarHistory]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_tasbih_presets", JSON.stringify(presetCounts));
    }
  }, [presetCounts]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_tasbih_lifetime", String(lifetimeTasbih));
    }
  }, [lifetimeTasbih]);

  useEffect(() => {
    setDeckIndex(0);
  }, [activeTab]);

  const handleToggleViewMode = (nextMode: "deck" | "list") => {
    setViewMode(nextMode);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_adhkar_view_mode", nextMode);
    }
  };

  // Consecutive daily streak
  const adhkarStreak = useMemo(() => {
    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, "0");
      const d = String(cursor.getDate()).padStart(2, "0");
      const key = `${y}-${m}-${d}`;
      const dayMap = dailyAdhkarHistory[key];
      const completedItems = dayMap
        ? Object.values(dayMap).filter((c) => c > 0).length
        : 0;

      if (completedItems > 0) {
        streak++;
      } else if (i > 0) {
        break;
      }
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [dailyAdhkarHistory]);

  // Tactile click using a single reusable Web Audio API context (100% offline)
  const playClickSound = (isMilestone = false) => {
    if (!soundFeedback || typeof window === "undefined") return;
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isMilestone ? 840 : 580, ctx.currentTime);
      gain.gain.setValueAtTime(isMilestone ? 0.11 : 0.07, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isMilestone ? 0.09 : 0.045));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (isMilestone ? 0.09 : 0.045));
    } catch {
      // Ignore if blocked before user gesture
    }
  };

  const getActiveAdhkarList = (): DhikrItem[] => {
    switch (activeTab) {
      case "morning":
        return MORNING_ADHKAR;
      case "evening":
        return EVENING_ADHKAR;
      case "after_salah":
        return AFTER_SALAH_ADHKAR;
      case "sleep":
        return SLEEP_ADHKAR;
      default:
        return [];
    }
  };

  const activeList = getActiveAdhkarList();

  // Increment single Dhikr and auto-advance card in Deck or List mode
  const incrementDhikr = (dhikr: DhikrItem) => {
    const current = adhkarCounts[dhikr.id] || 0;
    if (current < dhikr.targetCount) {
      const next = current + 1;
      const reachedGoal = next === dhikr.targetCount;
      const updatedToday = { ...adhkarCounts, [dhikr.id]: next };
      setDailyAdhkarHistory((prev) => ({
        ...prev,
        [todayKey]: updatedToday,
      }));
      playClickSound(reachedGoal);

      if (typeof window !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate?.(reachedGoal ? [55, 35, 65] : 24);
      }

      if (reachedGoal) {
        const currentIndex = activeList.findIndex((item) => item.id === dhikr.id);
        const nextIncompleteIdx = activeList.findIndex(
          (item, idx) => idx > currentIndex && (updatedToday[item.id] || 0) < item.targetCount
        );

        if (viewMode === "deck") {
          if (nextIncompleteIdx !== -1) {
            setTimeout(() => setDeckIndex(nextIncompleteIdx), 240);
          } else if (currentIndex < activeList.length - 1) {
            setTimeout(() => setDeckIndex(currentIndex + 1), 240);
          }
        } else if (nextIncompleteIdx !== -1) {
          const nextItem = activeList[nextIncompleteIdx];
          if (nextItem && cardRefs.current[nextItem.id]) {
            setTimeout(() => {
              cardRefs.current[nextItem.id]?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              });
            }, 250);
          }
        }
      }
    }
  };

  const resetDhikr = (id: string) => {
    setDailyAdhkarHistory((prev) => ({
      ...prev,
      [todayKey]: { ...(prev[todayKey] || {}), [id]: 0 },
    }));
  };

  const resetCategory = () => {
    const updatedToday = { ...adhkarCounts };
    activeList.forEach((item) => {
      updatedToday[item.id] = 0;
    });
    setDailyAdhkarHistory((prev) => ({
      ...prev,
      [todayKey]: updatedToday,
    }));
    setDeckIndex(0);
  };

  const currentPreset = TASBIH_PRESETS[selectedPresetIndex];
  const tasbihCount = presetCounts[currentPreset.id] || 0;
  const isGoalReached = tasbihCount > 0 && tasbihCount % currentPreset.target === 0;

  // Instant Finger-Contact Tasbih Increment (zero release lag)
  const triggerTasbihIncrement = () => {
    const newCount = tasbihCount + 1;
    const hitTarget = newCount % currentPreset.target === 0;
    const hit33Milestone = newCount === 33 || newCount === 66 || newCount === 99 || newCount === 100;
    setPresetCounts((prev) => ({ ...prev, [currentPreset.id]: newCount }));
    setLifetimeTasbih((prev) => prev + 1);
    playClickSound(hitTarget || hit33Milestone);

    if (typeof window !== "undefined" && "vibrate" in navigator) {
      if (hitTarget) {
        navigator.vibrate?.([90, 45, 90]);
      } else if (hit33Milestone) {
        navigator.vibrate?.([55, 35, 55]);
      } else {
        navigator.vibrate?.(25);
      }
    }
  };

  const handleTasbihPointerDown = () => {
    pointerHandledRef.current = true;
    triggerTasbihIncrement();
  };

  const handleTasbihKeyClick = () => {
    if (pointerHandledRef.current) {
      pointerHandledRef.current = false;
      return;
    }
    triggerTasbihIncrement();
  };

  const resetTasbih = () => {
    setPresetCounts((prev) => ({ ...prev, [currentPreset.id]: 0 }));
  };

  const completedCategoryCount = activeList.filter(
    (item) => (adhkarCounts[item.id] || 0) >= item.targetCount
  ).length;
  const categoryPercent =
    activeList.length > 0
      ? Math.round((completedCategoryCount / activeList.length) * 100)
      : 0;

  const activeDeckCard = activeList[Math.min(deckIndex, Math.max(0, activeList.length - 1))];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Horizontal Momentum Category Pill Rail (One-Thumb Flick on Mobile) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800">
        {TAB_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`snap-start shrink-0 flex items-center gap-1.5 py-2 px-3.5 rounded-xl text-xs font-semibold active:scale-95 transition ${
                isActive
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-700/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span>{item.label}</span>
              <span className="font-arabic opacity-80">{item.arabic}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      {activeTab === "tasbih" ? (
        /* Digital Tasbih Mode */
        <div className="max-w-md mx-auto space-y-5 py-1">
          {/* Lifetime, Streak & Eyes-Free Mode Trigger */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-900/75 border border-slate-800 text-xs">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Total: {lifetimeTasbih.toLocaleString()}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>{adhkarStreak}d</span>
              </span>
              <button
                onClick={() => setIsEyesFreeOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold active:scale-95 transition"
                title="Open Fullscreen Eyes-Free OLED Tap Surface"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Eyes-Free</span>
              </button>
            </div>
          </div>

          {/* Preset Selector (Preserves each preset's count independently) */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {TASBIH_PRESETS.map((preset, idx) => {
              const savedCount = presetCounts[preset.id] || 0;
              return (
                <button
                  key={preset.id}
                  onClick={() => setSelectedPresetIndex(idx)}
                  className={`whitespace-nowrap px-3.5 py-1.5 rounded-xl text-xs font-medium border active:scale-95 transition ${
                    selectedPresetIndex === idx
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-300 font-semibold"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {preset.label} ({savedCount}/{preset.target})
                </button>
              );
            })}
          </div>

          {/* Large Tasbih Bead Display (Instant Pointer-Down Feedback) */}
          <div className="flex flex-col items-center justify-center py-2">
            <div className="text-center mb-4">
              <span className="font-arabic text-3xl font-bold text-emerald-400 block mb-1">
                {currentPreset.arabic}
              </span>
              <span className="text-xs text-slate-400">
                Target: <strong>{currentPreset.target}</strong> • Cycle{" "}
                <strong>#{Math.floor(tasbihCount / currentPreset.target) + 1}</strong>
              </span>
            </div>

            <button
              onPointerDown={handleTasbihPointerDown}
              onClick={handleTasbihKeyClick}
              className={`relative w-64 h-64 sm:w-72 sm:h-72 rounded-full flex flex-col items-center justify-center transition-transform duration-100 active:scale-[0.96] shadow-2xl border-4 ${
                isGoalReached
                  ? "bg-gradient-to-b from-emerald-800 to-teal-900 border-emerald-400 ring-8 ring-emerald-500/30"
                  : "bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border-emerald-500/40 hover:border-emerald-400"
              }`}
            >
              <div className="text-6xl sm:text-7xl font-mono font-extrabold text-white tracking-wider">
                {tasbihCount}
              </div>

              <div className="mt-2 text-xs font-semibold text-emerald-400">
                Tap to Count
              </div>

              {isGoalReached && (
                <div className="absolute -top-3 bg-emerald-500 text-slate-950 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
                  <Award className="w-3.5 h-3.5" />
                  <span>Target Reached</span>
                </div>
              )}
            </button>

            {/* Reset & Sound Action Bar */}
            <div className="flex items-center gap-3 mt-5">
              <button
                onClick={resetTasbih}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 hover:text-white active:scale-95 transition"
              >
                <RotateCcw className="w-4 h-4 text-slate-400" />
                <span>Reset Preset</span>
              </button>

              <button
                onClick={() => setSoundFeedback(!soundFeedback)}
                className={`p-2.5 rounded-xl border active:scale-95 transition ${
                  soundFeedback
                    ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-400"
                    : "bg-slate-900 border-slate-800 text-slate-500"
                }`}
                title="Toggle Click Sound"
                aria-label="Toggle Click Sound"
              >
                {soundFeedback ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Daily Adhkar Section: Focus Swipe Deck vs All-Cards List */
        <div className="space-y-4">
          {/* Category Progress, Layout Switcher & Daily Streak Bar */}
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-400">
                  {completedCategoryCount} of {activeList.length} Completed ({categoryPercent}%)
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  <Flame className="w-3 h-3 text-amber-400" />
                  <span>{adhkarStreak}d Streak</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {/* One-Handed Deck vs List Toggle */}
                <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5 text-xs">
                  <button
                    onClick={() => handleToggleViewMode("deck")}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition ${
                      viewMode === "deck"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                    title="One-Handed Focus Card Mode"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Focus</span>
                  </button>
                  <button
                    onClick={() => handleToggleViewMode("list")}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition ${
                      viewMode === "list"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                    title="Vertical Checklist View"
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>List</span>
                  </button>
                </div>

                <button
                  onClick={resetCategory}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs active:scale-95 transition"
                  title="Reset Today's Category"
                  aria-label="Reset category"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-300"
                style={{ width: `${categoryPercent}%` }}
              />
            </div>
          </div>

          {viewMode === "deck" && activeDeckCard ? (
            /* ONE-HANDED FOCUS CARD MODE */
            <div className="rounded-3xl bg-slate-900/85 border border-emerald-500/30 p-5 sm:p-6 shadow-xl space-y-4">
              {/* Deck Navigation Header */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <button
                  onClick={() => setDeckIndex((i) => Math.max(0, i - 1))}
                  disabled={deckIndex === 0}
                  className="p-2 rounded-xl bg-slate-800 disabled:opacity-30 text-slate-200 active:scale-95 transition"
                  aria-label="Previous Dhikr"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="text-center min-w-0">
                  <h3 className="font-bold text-sm text-white truncate">{activeDeckCard.title}</h3>
                  <p className="text-[11px] text-slate-400">
                    Card {deckIndex + 1} of {activeList.length} • {activeDeckCard.reference}
                  </p>
                </div>

                <button
                  onClick={() => setDeckIndex((i) => Math.min(activeList.length - 1, i + 1))}
                  disabled={deckIndex >= activeList.length - 1}
                  className="p-2 rounded-xl bg-slate-800 disabled:opacity-30 text-slate-200 active:scale-95 transition"
                  aria-label="Next Dhikr"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Card Body */}
              <p
                dir="rtl"
                className="font-arabic text-2xl sm:text-3xl text-emerald-300 font-bold leading-[2.3] py-2 text-right"
              >
                {activeDeckCard.arabic}
              </p>

              <p className="text-xs text-slate-400 italic leading-relaxed">
                {activeDeckCard.transliteration}
              </p>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {activeDeckCard.translation}
              </p>

              {activeDeckCard.benefit && (
                <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 text-xs text-emerald-300/90 flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{activeDeckCard.benefit}</span>
                </div>
              )}

              {/* Large Thumb-Zone Counter Surface */}
              {(() => {
                const cur = adhkarCounts[activeDeckCard.id] || 0;
                const done = cur >= activeDeckCard.targetCount;
                const pct = Math.min(100, (cur / activeDeckCard.targetCount) * 100);
                return (
                  <div className="pt-2 space-y-2.5">
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-400 h-full transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onPointerDown={() => {
                          pointerHandledRef.current = true;
                          incrementDhikr(activeDeckCard);
                        }}
                        onClick={() => {
                          if (pointerHandledRef.current) {
                            pointerHandledRef.current = false;
                            return;
                          }
                          incrementDhikr(activeDeckCard);
                        }}
                        disabled={done}
                        className={`flex-1 min-h-[60px] rounded-2xl font-bold text-base flex items-center justify-center gap-2.5 transition active:scale-[0.98] ${
                          done
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                            : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-700/30"
                        }`}
                      >
                        {done ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            <span>
                              Completed ({activeDeckCard.targetCount}/{activeDeckCard.targetCount})
                            </span>
                          </>
                        ) : (
                          <span>
                            Tap Thumb Zone ({cur} / {activeDeckCard.targetCount})
                          </span>
                        )}
                      </button>

                      {cur > 0 && (
                        <button
                          onClick={() => resetDhikr(activeDeckCard.id)}
                          className="min-h-[60px] px-4 rounded-2xl bg-slate-800 text-slate-300 hover:text-white active:scale-95 transition"
                          title="Reset this card"
                          aria-label="Reset this Dhikr count"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            /* VERTICAL CHECKLIST MODE */
            <div className="space-y-4">
              {activeList.map((dhikr) => {
                const currentCount = adhkarCounts[dhikr.id] || 0;
                const isCompleted = currentCount >= dhikr.targetCount;
                const progressPercent = Math.min(100, (currentCount / dhikr.targetCount) * 100);

                return (
                  <div
                    key={dhikr.id}
                    ref={(el) => {
                      cardRefs.current[dhikr.id] = el;
                    }}
                    className={`rounded-2xl p-5 border transition-all ${
                      isCompleted
                        ? "bg-emerald-950/20 border-emerald-500/40"
                        : "bg-slate-900/70 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-sm text-white">{dhikr.title}</h3>
                        <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                          {dhikr.reference}
                        </span>
                      </div>

                      {currentCount > 0 && (
                        <button
                          onClick={() => resetDhikr(dhikr.id)}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition"
                          title="Reset"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <p
                      dir="rtl"
                      className="font-arabic text-2xl sm:text-3xl text-emerald-300 font-bold leading-loose py-2 text-right"
                    >
                      {dhikr.arabic}
                    </p>

                    <p className="text-xs text-slate-400 italic mb-2">{dhikr.transliteration}</p>
                    <p className="text-xs text-slate-300 leading-relaxed mb-4">
                      {dhikr.translation}
                    </p>

                    {dhikr.benefit && (
                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60 text-[11px] text-emerald-400/90 mb-4 flex items-start gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{dhikr.benefit}</span>
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>

                      <button
                        onPointerDown={() => {
                          pointerHandledRef.current = true;
                          incrementDhikr(dhikr);
                        }}
                        onClick={() => {
                          if (pointerHandledRef.current) {
                            pointerHandledRef.current = false;
                            return;
                          }
                          incrementDhikr(dhikr);
                        }}
                        disabled={isCompleted}
                        className={`w-full min-h-[48px] py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] ${
                          isCompleted
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default"
                            : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-700/20"
                        }`}
                      >
                        {isCompleted ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span>
                              Completed ({dhikr.targetCount}/{dhikr.targetCount})
                            </span>
                          </>
                        ) : (
                          <span>
                            Tap to Count ({currentCount} / {dhikr.targetCount})
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Fullscreen Eyes-Free OLED Tasbih Surface */}
      {isEyesFreeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Eyes-Free Fullscreen Tasbih Counter"
          className="fixed inset-0 z-[75] bg-black text-white flex flex-col justify-between safe-area-pt safe-area-pb select-none"
        >
          <div className="px-5 py-3 flex items-center justify-between border-b border-white/10">
            <div>
              <p className="text-xs font-bold text-emerald-400">{currentPreset.label}</p>
              <p className="text-[11px] text-slate-400">
                Eyes-Free Mode • Vibrates at 33, 66, 99, and {currentPreset.target}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={resetTasbih}
                className="p-2.5 rounded-xl bg-white/5 text-slate-300 active:scale-95"
                aria-label="Reset count"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsEyesFreeOpen(false)}
                className="p-2.5 rounded-xl bg-white/10 text-white active:scale-95"
                aria-label="Exit Eyes-Free Mode"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <button
            onPointerDown={handleTasbihPointerDown}
            onClick={handleTasbihKeyClick}
            className="flex-1 w-full flex flex-col items-center justify-center gap-4 active:bg-emerald-950/25 transition"
          >
            <span className="font-arabic text-4xl text-emerald-400/90 font-bold px-6 text-center">
              {currentPreset.arabic}
            </span>
            <span className="text-8xl font-mono font-extrabold text-white tracking-tight">
              {tasbihCount}
            </span>
            <span className="text-xs text-slate-500">
              Tap anywhere on screen without looking • Target {currentPreset.target}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
