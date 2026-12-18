"use client";

import React from "react";
import {
  ArabicScriptType,
  AutoScrollPace,
  QuranReadingMode,
  SurahDetail,
} from "@/types";
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Layers,
  ScrollText,
  SlidersHorizontal,
  X,
} from "lucide-react";

interface QuranToolbarProps {
  surahDetail: SurahDetail | null;
  isPlaying: boolean;
  isUpdatingEdition: boolean;
  readingMode: QuranReadingMode;
  selectedScriptType: ArabicScriptType;
  isHifdhBlurMode: boolean;
  rangeLoopEnabled: boolean;
  rangeStartAyah: number;
  rangeEndAyah: number;
  autoScrollPace: AutoScrollPace;
  onMinimize: () => void;
  onClose: () => void;
  onAdvanceSurah: (targetSurah: number, autoStart: boolean) => void;
  onChangeReadingMode: (mode: QuranReadingMode) => void;
  onToggleTajweed: () => void;
  onToggleHifdh: () => void;
  onCycleAutoScrollPace: () => void;
  onOpenOptions: () => void;
}

export const QuranToolbar: React.FC<QuranToolbarProps> = React.memo(
  ({
    surahDetail,
    isPlaying,
    isUpdatingEdition,
    readingMode,
    selectedScriptType,
    isHifdhBlurMode,
    rangeLoopEnabled,
    rangeStartAyah,
    rangeEndAyah,
    autoScrollPace,
    onMinimize,
    onClose,
    onAdvanceSurah,
    onChangeReadingMode,
    onToggleTajweed,
    onToggleHifdh,
    onCycleAutoScrollPace,
    onOpenOptions,
  }) => {
    return (
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 pb-2.5 border-b border-slate-800 bg-slate-900/95 shadow-lg safe-area-pt shrink-0 max-w-full overflow-x-hidden">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            onClick={onMinimize}
            className="min-h-11 min-w-11 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white active:scale-95 transition shrink-0 flex items-center justify-center"
            title="Minimize Reader (keeps recitation playing)"
            aria-label="Minimize Reader"
          >
            <ChevronDown className="w-5 h-5" />
          </button>

          <div className="hidden sm:flex items-center bg-slate-800/80 border border-slate-700/80 rounded-xl p-0.5 shrink-0">
            <button
              onClick={() => surahDetail && onAdvanceSurah(surahDetail.number - 1, isPlaying)}
              disabled={!surahDetail || surahDetail.number <= 1}
              className="min-h-10 min-w-10 p-2 rounded-lg hover:bg-slate-700 disabled:opacity-25 text-slate-300 hover:text-white transition flex items-center justify-center"
              title="Previous Surah"
              aria-label="Previous Surah"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => surahDetail && onAdvanceSurah(surahDetail.number + 1, isPlaying)}
              disabled={!surahDetail || surahDetail.number >= 114}
              className="min-h-10 min-w-10 p-2 rounded-lg hover:bg-slate-700 disabled:opacity-25 text-slate-300 hover:text-white transition flex items-center justify-center"
              title="Next Surah"
              aria-label="Next Surah"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-sm sm:text-base text-white flex items-center gap-1.5 truncate">
              <span className="truncate">{surahDetail?.transliteration || "Loading..."}</span>
              <span className="font-arabic text-emerald-400 font-normal shrink-0">
                {surahDetail?.name}
              </span>
            </h2>
            <p className="text-xs text-slate-300 truncate">
              {surahDetail ? `Surah ${surahDetail.number} • ${surahDetail.totalAyahs} Ayahs` : "Opening Surah..."}
              {isUpdatingEdition ? " • Updating..." : ""}
              {isHifdhBlurMode ? " • Hifdh Blur" : ""}
              {rangeLoopEnabled ? ` • Loop ${rangeStartAyah}-${rangeEndAyah}` : ""}
            </p>
          </div>
        </div>

        {/* Right Actions: secondary toggles hidden below sm (available in Options sheet) to prevent mobile overflow */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center bg-slate-800/90 border border-slate-700 rounded-xl p-0.5 text-xs">
            <button
              onClick={() => onChangeReadingMode("cards")}
              className={`flex items-center justify-center gap-1 min-h-10 px-2.5 py-1.5 rounded-lg font-semibold transition ${
                readingMode === "cards"
                  ? "bg-emerald-700 text-white"
                  : "text-slate-300 hover:text-white"
              }`}
              title="Verse-by-Verse Study Cards"
              aria-label="Cards View"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Cards</span>
            </button>
            <button
              onClick={() => onChangeReadingMode("mushaf")}
              className={`flex items-center justify-center gap-1 min-h-10 px-2.5 py-1.5 rounded-lg font-semibold transition ${
                readingMode === "mushaf"
                  ? "bg-emerald-700 text-white"
                  : "text-slate-300 hover:text-white"
              }`}
              title="Continuous Flowing Mushaf Page View"
              aria-label="Mushaf View"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Mushaf</span>
            </button>
          </div>

          <button
            onClick={onToggleTajweed}
            className={`hidden sm:inline-flex items-center justify-center min-h-11 px-3 py-1.5 rounded-xl border text-xs font-bold active:scale-95 transition ${
              selectedScriptType === "quran-tajweed"
                ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                : "bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white"
            }`}
            title="Toggle Color-Coded Tajweed Pronunciation Rules"
          >
            Tajweed
          </button>

          <button
            onClick={onToggleHifdh}
            className={`hidden sm:inline-flex items-center justify-center min-h-11 min-w-11 p-2 rounded-xl border text-xs active:scale-95 transition ${
              isHifdhBlurMode
                ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                : "bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white"
            }`}
            title="Toggle Hifdh Memorization Self-Test Blur"
            aria-label="Toggle Hifdh Blur Mode"
          >
            <GraduationCap className="w-4 h-4" />
          </button>

          <button
            onClick={onCycleAutoScrollPace}
            className={`inline-flex items-center justify-center gap-1 min-h-11 px-2.5 py-1.5 rounded-xl border text-xs font-semibold active:scale-95 transition ${
              autoScrollPace !== "off"
                ? "bg-teal-500/20 border-teal-400 text-teal-300"
                : "hidden md:inline-flex bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white"
            }`}
            title="Cycle hands-free reading auto-scroll speed (Off / Slow / Medium / Fast)"
            aria-label={`Hands-free auto-scroll: ${autoScrollPace}`}
          >
            <ScrollText className="w-4 h-4 shrink-0" />
            <span className="capitalize">
              {autoScrollPace === "off" ? "Scroll" : autoScrollPace}
            </span>
          </button>

          <button
            onClick={onOpenOptions}
            className="flex items-center justify-center gap-1.5 min-h-11 min-w-11 px-3 py-2 rounded-xl bg-emerald-950/70 hover:bg-emerald-900/70 text-xs text-emerald-300 font-semibold border border-emerald-500/40 active:scale-95 transition"
            title="Open Reader, View, Tajweed, Qari, Offline & Hifdh Settings"
            aria-label="Open Reader Options"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Options</span>
          </button>

          <button
            onClick={onClose}
            className="min-h-11 min-w-11 p-2 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 active:scale-95 transition flex items-center justify-center"
            title="Stop Audio & Close Surah"
            aria-label="Stop and Close Reader"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }
);
QuranToolbar.displayName = "QuranToolbar";
