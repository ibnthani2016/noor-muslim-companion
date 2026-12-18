"use client";

import React, { useMemo, useState } from "react";
import { ArabicScriptType, AyahItem, SurahDetail } from "@/types";
import { renderTajweedText } from "@/utils/tajweed";
import { toArabicIndicDigits } from "@/data/quranData";
import { getAyahMadaniPage } from "@/utils/quranStudy";
import { Bookmark, StickyNote } from "lucide-react";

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
  activeNoteText?: string;
  tafsirEntry?: { arabicTafsir: string; englishTafsir: string; loading?: boolean };
  onSelectVerse: (ayahNum: number) => void;
  onToggleBookmark: (ayahNum: number) => void;
  onToggleTafsir: (ayahNum: number) => void;
  onSaveNote: (ayahNum: number, text: string) => void;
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
    activeNoteText = "",
    tafsirEntry,
    onSelectVerse,
    onToggleBookmark,
    onToggleTafsir,
    onSaveNote,
  }) => {
    const [isNoteOpen, setIsNoteOpen] = useState(false);
    const [noteDraft, setNoteDraft] = useState("");
    const isTajweed = selectedScriptType === "quran-tajweed";
    const activeAyahObj =
      surahDetail.ayahs.find((a) => a.numberInSurah === activeAyahNumber) ||
      surahDetail.ayahs[0];
    const activePage = activeAyahObj
      ? getAyahMadaniPage(surahDetail.number, activeAyahObj)
      : null;

    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-gradient-to-b from-slate-900/95 via-slate-950 to-slate-900/95 border-2 border-emerald-700/40 p-5 sm:p-10 shadow-2xl">
          <div
            dir="rtl"
            className={`${fontFamilyClass} ${arabicSizeClass} text-right leading-[2.7] tracking-normal select-text`}
          >
            {surahDetail.ayahs.map((ayah, idx) => {
              const curPage = getAyahMadaniPage(surahDetail.number, ayah);
              const prevPage =
                idx > 0
                  ? getAyahMadaniPage(surahDetail.number, surahDetail.ayahs[idx - 1])
                  : null;
              const showMarker = curPage !== null && (idx === 0 || curPage !== prevPage);

              return (
                <React.Fragment key={ayah.numberInSurah}>
                  {showMarker && (
                    <span
                      dir="ltr"
                      className="inline-flex items-center gap-1 mx-2 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/35 text-emerald-300 font-sans text-xs font-semibold align-middle"
                    >
                      <span>Page {curPage}</span>
                      <span className="font-arabic text-emerald-400">
                        ص {toArabicIndicDigits(curPage)}
                      </span>
                    </span>
                  )}
                  <MushafVerseSpan
                    ayah={ayah}
                    isTajweed={isTajweed}
                    isEmphasized={activeAyahNumber === ayah.numberInSurah}
                    isBlurred={isHifdhBlurMode && !revealedAyahs[ayah.numberInSurah]}
                    onSelectVerse={onSelectVerse}
                  />
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {activeAyahObj && (
          <div className="rounded-2xl bg-slate-900/90 border border-emerald-500/40 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-400">
                Selected Verse {surahDetail.number}:{activeAyahObj.numberInSurah}
                {activePage ? ` • Page ${activePage}` : ""} • {translationName}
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
                  onClick={() => {
                    if (!isNoteOpen) setNoteDraft(activeNoteText);
                    setIsNoteOpen((prev) => !prev);
                  }}
                  className={`min-h-11 min-w-11 p-2 rounded-xl border text-xs flex items-center justify-center ${
                    activeNoteText.trim() || isNoteOpen
                      ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                      : "bg-slate-800 border-slate-700 text-slate-300"
                  }`}
                  title="Reflection Note"
                  aria-label="Reflection Note"
                >
                  <StickyNote className="w-4 h-4 text-amber-400" />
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
            {activeNoteText.trim() && !isNoteOpen && (
              <p className="text-xs text-amber-200 bg-amber-950/30 border border-amber-500/30 rounded-xl px-3 py-2 whitespace-pre-wrap">
                {activeNoteText}
              </p>
            )}
            {isNoteOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveNote(activeAyahObj.numberInSurah, noteDraft);
                  setIsNoteOpen(false);
                }}
                className="pt-2 space-y-2"
              >
                <textarea
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Write a private reflection for this verse..."
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNoteOpen(false)}
                    className="min-h-9 px-3 rounded-xl bg-slate-800 text-slate-300 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-9 px-3.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs"
                  >
                    Save Note
                  </button>
                </div>
              </form>
            )}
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
