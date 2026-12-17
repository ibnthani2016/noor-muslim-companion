"use client";

import React, { useMemo } from "react";
import { AyahItem } from "@/types";
import { renderTajweedText, stripTajweedTags } from "@/utils/tajweed";
import {
  Bookmark,
  Check,
  Copy,
  FileText,
  Loader2,
  Palette,
  Pause,
  Repeat1,
  Sparkles,
  Volume2,
} from "lucide-react";

interface QuranVerseCardProps {
  surahNumber: number;
  surahTransliteration: string;
  ayah: AyahItem;
  fontFamilyClass: string;
  arabicSizeClass: string;
  isTajweed: boolean;
  isEmphasized: boolean;
  isAudioActive: boolean;
  isAudioLoading: boolean;
  isLoopingThisAyah: boolean;
  isBookmarked: boolean;
  isBlurred: boolean;
  isCopied: boolean;
  isTafsirOpen: boolean;
  showTransliteration: boolean;
  hifzCurrentLoop: number;
  hifzRepeatTarget: number;
  tafsirEntry?: { arabicTafsir: string; englishTafsir: string; loading?: boolean };
  onSelectCard: (ayahNum: number) => void;
  onToggleBookmark: (ayahNum: number) => void;
  onCopyAyah: (ayahNum: number, arabic: string, english: string) => void;
  onToggleTafsir: (ayahNum: number) => void;
  onCloseTafsir: () => void;
  onToggleLoop: (ayahNum: number) => void;
  onCycleRepeatTarget: () => void;
  onOpenCardStudio?: (ayahData: { arabic: string; english: string; reference: string }) => void;
  onPlayOrPauseAyah: (ayahNum: number, isCurrentlyActive: boolean) => void;
}

export const QuranVerseCard: React.FC<QuranVerseCardProps> = React.memo(
  ({
    surahNumber,
    surahTransliteration,
    ayah,
    fontFamilyClass,
    arabicSizeClass,
    isTajweed,
    isEmphasized,
    isAudioActive,
    isAudioLoading,
    isLoopingThisAyah,
    isBookmarked,
    isBlurred,
    isCopied,
    isTafsirOpen,
    showTransliteration,
    hifzCurrentLoop,
    hifzRepeatTarget,
    tafsirEntry,
    onSelectCard,
    onToggleBookmark,
    onCopyAyah,
    onToggleTafsir,
    onCloseTafsir,
    onToggleLoop,
    onCycleRepeatTarget,
    onOpenCardStudio,
    onPlayOrPauseAyah,
  }) => {
    const renderedArabic = useMemo(
      () => (isTajweed ? renderTajweedText(ayah.textArabic) : ayah.textArabic),
      [isTajweed, ayah.textArabic]
    );

    const showLoadingSpinner = isEmphasized && isAudioLoading;

    return (
      <div
        id={`ayah-${ayah.numberInSurah}`}
        onClick={() => onSelectCard(ayah.numberInSurah)}
        className={`rounded-2xl p-4 sm:p-5 border transition-all duration-300 cursor-pointer ${
          isLoopingThisAyah
            ? "bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/60 border-amber-500/70 ring-2 ring-amber-500/50 shadow-2xl shadow-amber-950/80"
            : isEmphasized
            ? "bg-gradient-to-r from-emerald-950/75 via-slate-900 to-emerald-950/75 border-emerald-400 ring-2 ring-emerald-500/60 shadow-2xl shadow-emerald-950/90"
            : "bg-slate-900/60 border-slate-800/70 hover:border-slate-700 hover:bg-slate-900/80"
        }`}
      >
        {/* Top Ayah Indicator Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/60 mb-4">
          <div className="flex items-center gap-2">
            <span
              className={`w-9 h-9 rounded-xl text-xs font-mono font-bold flex items-center justify-center border transition ${
                isLoopingThisAyah
                  ? "bg-amber-500 text-slate-950 border-amber-400 ring-4 ring-amber-500/30"
                  : isEmphasized
                  ? "bg-emerald-500 text-slate-950 border-emerald-400 ring-4 ring-emerald-500/30"
                  : "bg-slate-800 text-slate-300 border-slate-700"
              }`}
            >
              {ayah.numberInSurah}
            </span>

            {isLoopingThisAyah ? (
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-semibold animate-pulse">
                <Repeat1 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                <span>
                  Loop {hifzCurrentLoop} of {hifzRepeatTarget === 99 ? "∞" : hifzRepeatTarget}
                </span>
              </div>
            ) : isEmphasized ? (
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                {isAudioActive ? (
                  <>
                    <span className="flex items-end gap-0.5 h-3">
                      <span className="w-0.5 h-2 bg-emerald-400 animate-eq-1" />
                      <span className="w-0.5 h-3 bg-emerald-400 animate-eq-2" />
                      <span className="w-0.5 h-1.5 bg-emerald-400 animate-eq-3" />
                    </span>
                    <span>Reciting Now</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    <span>Reading Focus</span>
                  </>
                )}
              </div>
            ) : null}
          </div>

          {/* 44px Accessible Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(ayah.numberInSurah);
              }}
              className={`min-h-11 min-w-11 p-2 rounded-xl border text-xs transition flex items-center justify-center ${
                isBookmarked
                  ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                  : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-amber-300"
              }`}
              title={isBookmarked ? "Remove Bookmark" : "Bookmark this Verse"}
              aria-label={isBookmarked ? "Remove Bookmark" : `Bookmark Verse ${ayah.numberInSurah}`}
            >
              <Bookmark
                className={`w-4 h-4 ${isBookmarked ? "fill-amber-400 text-amber-400" : ""}`}
              />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onCopyAyah(ayah.numberInSurah, ayah.textArabic, ayah.textEnglish);
              }}
              className="min-h-11 min-w-11 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-emerald-300 transition text-xs flex items-center justify-center"
              title="Copy Verse Arabic & Translation"
              aria-label={`Copy Verse ${ayah.numberInSurah}`}
            >
              {isCopied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleTafsir(ayah.numberInSurah);
              }}
              className={`flex items-center justify-center gap-1 min-h-11 min-w-11 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                isTafsirOpen
                  ? "bg-teal-500/20 border-teal-500/60 text-teal-300"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-teal-300 border-slate-700"
              }`}
              title="Read Verse Tafsir (Al-Muyassar & Study Commentary)"
              aria-label={`Tafsir for Verse ${ayah.numberInSurah}`}
            >
              <FileText className="w-4 h-4 text-teal-400" />
              <span className="text-xs hidden sm:inline">Tafsir</span>
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleLoop(ayah.numberInSurah);
              }}
              className={`flex items-center justify-center gap-1 min-h-11 min-w-11 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                isLoopingThisAyah
                  ? "bg-amber-500/25 border-amber-500/70 text-amber-300 ring-2 ring-amber-500/40"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 border-slate-700"
              }`}
              title={
                isLoopingThisAyah
                  ? "Stop repeating this verse"
                  : "Repeat this verse for memorization (Hifz Loop)"
              }
              aria-label={isLoopingThisAyah ? "Stop Repeating Verse" : `Repeat Verse ${ayah.numberInSurah}`}
            >
              <Repeat1 className={`w-4 h-4 ${isLoopingThisAyah ? "text-amber-400" : ""}`} />
              <span className="text-xs hidden sm:inline">
                {isLoopingThisAyah ? "Looping" : "Repeat"}
              </span>
            </button>

            {isLoopingThisAyah && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCycleRepeatTarget();
                }}
                className="min-h-11 min-w-11 text-xs font-mono font-bold px-2.5 py-1.5 rounded-xl bg-amber-500/30 text-amber-200 border border-amber-500/50 hover:bg-amber-500/40 transition"
                title="Change target loops: 3x, 5x, 10x, or Infinite"
              >
                {hifzRepeatTarget === 99 ? "∞" : `${hifzRepeatTarget}x`}
              </button>
            )}

            {onOpenCardStudio && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCardStudio({
                    arabic: stripTajweedTags(ayah.textArabic),
                    english: ayah.textEnglish,
                    reference: `Surah ${surahTransliteration} (${surahNumber}:${ayah.numberInSurah})`,
                  });
                }}
                className="flex items-center justify-center gap-1 min-h-11 min-w-11 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-emerald-950/60 hover:text-emerald-300 text-slate-300 border border-slate-700 transition"
                title="Create shareable card for this Ayah in Studio"
                aria-label={`Design card for Verse ${ayah.numberInSurah}`}
              >
                <Palette className="w-4 h-4 text-emerald-400" />
                <span className="text-xs hidden sm:inline">Card</span>
              </button>
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                onPlayOrPauseAyah(ayah.numberInSurah, isAudioActive);
              }}
              className={`flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                isAudioActive
                  ? "bg-rose-500/20 border-rose-500/50 text-rose-300 hover:bg-rose-500/30"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-emerald-300 border-slate-700"
              }`}
              title={isAudioActive ? "Pause Audio" : "Listen in Sync"}
            >
              {showLoadingSpinner ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                  <span>Loading</span>
                </>
              ) : isAudioActive ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-rose-300" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Listen</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Arabic Ayah Text */}
        <p
          dir="rtl"
          className={`${fontFamilyClass} text-right transition-colors pb-4 ${arabicSizeClass} ${
            isEmphasized
              ? "text-emerald-300 drop-shadow-[0_2px_8px_rgba(16,185,129,0.25)]"
              : "text-white"
          } ${isBlurred ? "blur-md select-none" : ""}`}
        >
          {renderedArabic}
        </p>

        {/* Optional Phonetic Transliteration */}
        {showTransliteration && ayah.textTransliteration && (
          <p
            className={`text-xs italic text-emerald-300/85 leading-relaxed pb-1.5 ${
              isBlurred ? "blur-sm select-none" : ""
            }`}
          >
            {ayah.textTransliteration}
          </p>
        )}

        {/* Translation Text */}
        <p
          className={`text-sm leading-relaxed pt-2 transition-colors ${
            isEmphasized ? "text-white font-medium" : "text-slate-300"
          } ${isBlurred ? "blur-sm select-none" : ""}`}
        >
          {ayah.textEnglish}
        </p>

        {/* Expandable Tafsir Commentary Drawer */}
        {isTafsirOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-4 pt-4 border-t border-slate-800/80 bg-slate-950/60 rounded-xl p-4 space-y-2.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-teal-300 uppercase tracking-wider text-xs">
                Tafsir Al-Muyassar & Commentary ({surahNumber}:{ayah.numberInSurah})
              </span>
              <button
                onClick={onCloseTafsir}
                className="min-h-9 px-2 text-slate-300 hover:text-white"
              >
                Hide
              </button>
            </div>
            {tafsirEntry?.loading ? (
              <p className="text-slate-300">Loading commentary...</p>
            ) : (
              <>
                <p
                  dir="rtl"
                  className="font-arabic text-base sm:text-lg text-emerald-200 leading-relaxed text-right"
                >
                  {tafsirEntry?.arabicTafsir}
                </p>
                <p className="text-slate-300 leading-relaxed">{tafsirEntry?.englishTafsir}</p>
              </>
            )}
          </div>
        )}
      </div>
    );
  }
);
QuranVerseCard.displayName = "QuranVerseCard";
