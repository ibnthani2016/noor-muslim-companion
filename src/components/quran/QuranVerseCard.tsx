"use client";

import React, { useMemo, useState } from "react";
import { AyahItem, QuranWordByWordItem } from "@/types";
import { renderTajweedText, stripTajweedTags } from "@/utils/tajweed";
import { toArabicIndicDigits } from "@/data/quranData";
import {
  Bookmark,
  BookOpen,
  Check,
  Copy,
  FileText,
  Loader2,
  Palette,
  Pause,
  Repeat1,
  Sparkles,
  StickyNote,
  Volume2,
  X,
} from "lucide-react";

interface QuranVerseCardProps {
  surahNumber: number;
  surahTransliteration: string;
  ayah: AyahItem;
  madaniPage?: number | null;
  showPageDivider?: boolean;
  fontFamilyClass: string;
  arabicSizeClass: string;
  isTajweed: boolean;
  isEmphasized: boolean;
  isAudioActive: boolean;
  isAudioLoading: boolean;
  isFullSurahMode?: boolean;
  isLoopingThisAyah: boolean;
  isBookmarked: boolean;
  isBlurred: boolean;
  isCopied: boolean;
  isTafsirOpen: boolean;
  showTransliteration: boolean;
  isWordByWordEnabled: boolean;
  wordByWordItems?: QuranWordByWordItem[];
  isLoadingWordByWord?: boolean;
  noteText?: string;
  hifzCurrentLoop: number;
  hifzRepeatTarget: number;
  tafsirEntry?: { arabicTafsir: string; englishTafsir: string; loading?: boolean };
  onSelectCard: (ayahNum: number) => void;
  onToggleBookmark: (ayahNum: number) => void;
  onCopyAyah: (ayahNum: number, arabic: string, english: string) => void;
  onToggleTafsir: (ayahNum: number) => void;
  onCloseTafsir: () => void;
  onSaveNote: (ayahNum: number, text: string) => void;
  onPlayWordAudio?: (audioUrl: string) => void;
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
    madaniPage,
    showPageDivider,
    fontFamilyClass,
    arabicSizeClass,
    isTajweed,
    isEmphasized,
    isAudioActive,
    isAudioLoading,
    isFullSurahMode = false,
    isLoopingThisAyah,
    isBookmarked,
    isBlurred,
    isCopied,
    isTafsirOpen,
    showTransliteration,
    isWordByWordEnabled,
    wordByWordItems,
    isLoadingWordByWord = false,
    noteText = "",
    hifzCurrentLoop,
    hifzRepeatTarget,
    tafsirEntry,
    onSelectCard,
    onToggleBookmark,
    onCopyAyah,
    onToggleTafsir,
    onCloseTafsir,
    onSaveNote,
    onPlayWordAudio,
    onToggleLoop,
    onCycleRepeatTarget,
    onOpenCardStudio,
    onPlayOrPauseAyah,
  }) => {
    const [isNoteOpen, setIsNoteOpen] = useState(false);
    const [noteDraft, setNoteDraft] = useState("");
    const [selectedWordPos, setSelectedWordPos] = useState<number | null>(null);

    const renderedArabic = useMemo(
      () => (isTajweed ? renderTajweedText(ayah.textArabic) : ayah.textArabic),
      [isTajweed, ayah.textArabic]
    );

    const selectedWord = useMemo(
      () =>
        selectedWordPos !== null && wordByWordItems
          ? wordByWordItems.find((w) => w.position === selectedWordPos) || null
          : null,
      [selectedWordPos, wordByWordItems]
    );

    const showLoadingSpinner = isEmphasized && isAudioLoading;
    const hasNote = noteText.trim().length > 0;

    const handleOpenNoteEditor = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!isNoteOpen) {
        setNoteDraft(noteText);
      }
      setIsNoteOpen((prev) => !prev);
    };

    const handleSubmitNote = (e: React.FormEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onSaveNote(ayah.numberInSurah, noteDraft);
      setIsNoteOpen(false);
    };

    return (
      <div className="space-y-3">
        {showPageDivider && madaniPage && (
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="h-px flex-1 bg-slate-800" />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
              <BookOpen className="w-3 h-3 text-emerald-400" />
              <span>Madani Mushaf • Page {madaniPage}</span>
              <span className="font-arabic text-emerald-400">
                ص {toArabicIndicDigits(madaniPage)}
              </span>
            </div>
            <div className="h-px flex-1 bg-slate-800" />
          </div>
        )}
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

            {madaniPage && (
              <span
                className="px-2 py-0.5 rounded-lg bg-slate-800/90 border border-slate-700/80 text-[11px] font-mono text-slate-300"
                title={`Madani Mushaf Page ${madaniPage} of 604`}
              >
                p.{madaniPage}
              </span>
            )}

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
              onClick={handleOpenNoteEditor}
              className={`flex items-center justify-center gap-1 min-h-11 min-w-11 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                isNoteOpen || hasNote
                  ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 border-slate-700"
              }`}
              title={hasNote ? "Edit private reflection note" : "Add private reflection note"}
              aria-label={`Reflection note for Verse ${ayah.numberInSurah}`}
            >
              <StickyNote className="w-4 h-4 text-amber-400" />
              <span className="text-xs hidden sm:inline">Note</span>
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

            {!isFullSurahMode && (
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
            )}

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

        {/* Arabic Ayah Text (Intact Cursive Default, or Opt-in Word-by-Word Interactive Chips) */}
        {isWordByWordEnabled && wordByWordItems && wordByWordItems.length > 0 && !isBlurred ? (
          <div className="space-y-3 pb-3">
            <div dir="rtl" className="flex flex-wrap items-end justify-start gap-2">
              {wordByWordItems.map((word) => {
                const isSelected = selectedWordPos === word.position;
                return (
                  <button
                    key={word.position}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedWordPos((prev) => (prev === word.position ? null : word.position));
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border text-center transition ${
                      isSelected
                        ? "bg-teal-500/25 border-teal-400 text-teal-200 ring-2 ring-teal-500/40"
                        : "bg-slate-950/70 border-slate-800 hover:border-teal-500/50 text-white"
                    }`}
                  >
                    <span className={`${fontFamilyClass} block text-2xl sm:text-3xl leading-[1.9]`}>
                      {word.textUthmani}
                    </span>
                    {word.translation && (
                      <span className="block text-[10px] text-slate-300 font-sans mt-0.5 max-w-[110px] truncate">
                        {word.translation}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedWord && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="rounded-2xl bg-slate-950/95 border border-teal-500/40 p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`${fontFamilyClass} text-2xl text-teal-300`}>
                      {selectedWord.textUthmani}
                    </span>
                    {selectedWord.transliteration && (
                      <span className="text-xs italic text-emerald-300">
                        {selectedWord.transliteration}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-200 font-medium">
                    {selectedWord.translation || "Meaning unavailable"}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {selectedWord.audioUrl && onPlayWordAudio && (
                    <button
                      type="button"
                      onClick={() => onPlayWordAudio(selectedWord.audioUrl!)}
                      className="min-h-10 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Pronounce</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedWordPos(null)}
                    aria-label="Close word details"
                    className="min-h-10 min-w-10 p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="pb-4 space-y-1">
            <p
              dir="rtl"
              className={`${fontFamilyClass} text-right transition-colors ${arabicSizeClass} ${
                isEmphasized
                  ? "text-emerald-300 drop-shadow-[0_2px_8px_rgba(16,185,129,0.25)]"
                  : "text-white"
              } ${isBlurred ? "blur-md select-none" : ""}`}
            >
              {renderedArabic}
            </p>
            {isWordByWordEnabled && isLoadingWordByWord && (
              <p className="text-[11px] text-teal-300/80 text-right">
                Loading word-by-word meanings...
              </p>
            )}
          </div>
        )}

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

        {/* Saved Private Reflection Note Preview */}
        {hasNote && !isNoteOpen && (
          <div
            onClick={handleOpenNoteEditor}
            className="mt-3 rounded-xl bg-amber-950/30 border border-amber-500/30 px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs"
          >
            <div className="space-y-0.5 min-w-0">
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Personal Reflection</span>
              </div>
              <p className="text-slate-200 whitespace-pre-wrap break-words">{noteText}</p>
            </div>
            <span className="text-[11px] font-semibold text-amber-300 shrink-0">Edit</span>
          </div>
        )}

        {/* Inline Reflection Note Editor */}
        {isNoteOpen && (
          <form
            onSubmit={handleSubmitNote}
            onClick={(e) => e.stopPropagation()}
            className="mt-3 pt-3 border-t border-slate-800/80 bg-slate-950/70 rounded-xl p-3.5 space-y-2.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <label
                htmlFor={`note-input-${surahNumber}-${ayah.numberInSurah}`}
                className="font-bold text-amber-300 flex items-center gap-1.5"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-400" />
                <span>Private Reflection ({surahNumber}:{ayah.numberInSurah})</span>
              </label>
              <button
                type="button"
                onClick={() => setIsNoteOpen(false)}
                className="min-h-8 px-2 text-slate-400 hover:text-white"
              >
                Cancel
              </button>
            </div>
            <textarea
              id={`note-input-${surahNumber}-${ayah.numberInSurah}`}
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write a private reflection, Tadabbur note, or memorization cue (stored only on this device)..."
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-y"
            />
            <div className="flex items-center justify-between gap-2">
              {hasNote ? (
                <button
                  type="button"
                  onClick={() => {
                    onSaveNote(ayah.numberInSurah, "");
                    setNoteDraft("");
                    setIsNoteOpen(false);
                  }}
                  className="min-h-9 px-3 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-rose-300 font-semibold transition"
                >
                  Delete Note
                </button>
              ) : (
                <span className="text-[11px] text-slate-400">Saved locally &amp; included in JSON backup</span>
              )}
              <button
                type="submit"
                className="min-h-9 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition"
              >
                Save Note
              </button>
            </div>
          </form>
        )}

        {/* Expandable Tafsir Commentary Drawer */}
        {isTafsirOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-4 pt-4 border-t border-slate-800/80 bg-slate-950/60 rounded-xl p-4 space-y-2.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-teal-300 uppercase tracking-wider text-xs">
                Tafsir Al-Muyassar &amp; Commentary ({surahNumber}:{ayah.numberInSurah})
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
      </div>
    );
  }
);
QuranVerseCard.displayName = "QuranVerseCard";
