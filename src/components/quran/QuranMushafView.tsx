"use client";

import React, { useMemo } from "react";
import { ArabicScriptType, AyahItem, SurahDetail } from "@/types";
import { renderTajweedText } from "@/utils/tajweed";
import { toArabicIndicDigits } from "@/data/quranData";
import { Bookmark } from "lucide-react";

interface MushafVerseSpanProps {
  ayah: AyahItem;
  isTajweed: boolean;
  isEmphasized: boolean;
  isBlurred: boolean;
  onSelectVerse: (ayahNum: number) => void;
}

const MushafVerseSpan: React.FC<MushafVerseSpanProps> = React.memo(
  ({ ayah, isTajweed, isEmphasized, isBlurred, onSelectVerse }) => {
    const renderedArabic = useMemo(
      () => (isTajweed ? renderTajweedText(ayah.textArabic) : ayah.textArabic),
      [isTajweed, ayah.textArabic]
    );

    return (
      <span
        id={`ayah-${ayah.numberInSurah}`}
        onClick={() => onSelectVerse(ayah.numberInSurah)}
        className={`inline cursor-pointer rounded-xl px-1.5 py-0.5 transition-colors duration-200 ${
          isEmphasized
            ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
            : "text-white hover:bg-slate-800/70"
        } ${isBlurred ? "blur-md select-none" : ""}`}
      >
        {renderedArabic}{" "}
        <span className="inline-flex items-center justify-center px-1.5 mx-1 text-emerald-400 font-normal text-[0.75em]">
          ﴿{toArabicIndicDigits(ayah.numberInSurah)}﴾
        </span>{" "}
      </span>
    );
  }
);
MushafVerseSpan.displayName = "MushafVerseSpan";

interface QuranMushafViewProps {
  surahDetail: SurahDetail;
  fontFamilyClass: string;
  arabicSizeClass: string;
  selectedScriptType: ArabicScriptType;
  activeAyahNumber: number;
  isHifdhBlurMode: boolean;
  revealedAyahs: Record<number, boolean>;
  showTransliteration: boolean;
  translationName: string;
  isBookmarked: boolean;
  openTafsirAyah: number | null;
  tafsirEntry?: { arabicTafsir: string; englishTafsir: string; loading?: boolean };
  onSelectVerse: (ayahNum: number) => void;
  onToggleBookmark: (ayahNum: number) => void;
  onToggleTafsir: (ayahNum: number) => void;
}

export const QuranMushafView: React.FC<QuranMushafViewProps> = React.memo(
  ({
    surahDetail,
    fontFamilyClass,
    arabicSizeClass,
    selectedScriptType,
    activeAyahNumber,
    isHifdhBlurMode,
    revealedAyahs,
    showTransliteration,
    translationName,
    isBookmarked,
    openTafsirAyah,
    tafsirEntry,
    onSelectVerse,
    onToggleBookmark,
    onToggleTafsir,
  }) => {
    const isTajweed = selectedScriptType === "quran-tajweed";
    const activeAyahObj =
      surahDetail.ayahs.find((a) => a.numberInSurah === activeAyahNumber) ||
      surahDetail.ayahs[0];

    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-gradient-to-b from-slate-900/95 via-slate-950 to-slate-900/95 border-2 border-emerald-700/40 p-5 sm:p-10 shadow-2xl">
          <div
            dir="rtl"
            className={`${fontFamilyClass} ${arabicSizeClass} text-right leading-[2.7] tracking-normal select-text`}
          >
            {surahDetail.ayahs.map((ayah) => (
              <MushafVerseSpan
                key={ayah.numberInSurah}
                ayah={ayah}
                isTajweed={isTajweed}
                isEmphasized={activeAyahNumber === ayah.numberInSurah}
                isBlurred={isHifdhBlurMode && !revealedAyahs[ayah.numberInSurah]}
                onSelectVerse={onSelectVerse}
              />
            ))}
          </div>
        </div>

        {activeAyahObj && (
          <div className="rounded-2xl bg-slate-900/90 border border-emerald-500/40 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-400">
                Selected Verse {surahDetail.number}:{activeAyahObj.numberInSurah} •{" "}
                {translationName}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onToggleBookmark(activeAyahObj.numberInSurah)}
                  className={`min-h-11 min-w-11 p-2 rounded-xl border text-xs flex items-center justify-center ${
                    isBookmarked
                      ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                      : "bg-slate-800 border-slate-700 text-slate-300"
                  }`}
                  title="Bookmark Verse"
                  aria-label="Bookmark Verse"
                >
                  <Bookmark
                    className={`w-4 h-4 ${isBookmarked ? "fill-amber-400 text-amber-400" : ""}`}
                  />
                </button>
                <button
                  onClick={() => onToggleTafsir(activeAyahObj.numberInSurah)}
                  className="min-h-11 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-emerald-300 font-semibold border border-slate-700"
                >
                  Tafsir
                </button>
              </div>
            </div>
            {showTransliteration && activeAyahObj.textTransliteration && (
              <p className="text-xs italic text-emerald-300/85 leading-relaxed">
                {activeAyahObj.textTransliteration}
              </p>
            )}
            <p className="text-sm text-slate-200 leading-relaxed">
              {activeAyahObj.textEnglish}
            </p>
            {openTafsirAyah === activeAyahObj.numberInSurah && (
              <div className="mt-3 pt-3 border-t border-slate-800 space-y-2 text-xs">
                {tafsirEntry?.loading ? (
                  <p className="text-slate-300">Loading Tafsir Al-Muyassar...</p>
                ) : (
                  <>
                    <p
                      dir="rtl"
                      className="font-arabic text-base text-emerald-200 leading-relaxed text-right"
                    >
                      {tafsirEntry?.arabicTafsir}
                    </p>
                    <p className="text-slate-300">{tafsirEntry?.englishTafsir}</p>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
);
QuranMushafView.displayName = "QuranMushafView";
