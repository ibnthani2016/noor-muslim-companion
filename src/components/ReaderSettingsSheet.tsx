"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArabicFontId,
  ArabicFontSize,
  ArabicScriptType,
  AutoScrollPace,
  QuranReadingMode,
} from "@/types";
import {
  ARABIC_FONTS,
  ARABIC_SCRIPTS,
  downloadAllSurahsTextOffline,
  getCachedTextSurahCount,
  RECITERS,
  SURAH_LIST,
  TRANSLATION_EDITIONS,
} from "@/data/quranData";
import {
  CachedSurahAudioEntry,
  clearAllAudioCache,
  deleteSurahAudio,
  downloadJuz30Audio,
  getAudioCacheStorageUsage,
  getCachedSurahsBreakdown,
} from "@/utils/audioCache";
import { showToast } from "@/components/ToastHost";
import { renderTajweedText } from "@/utils/tajweed";
import {
  X,
  Check,
  Volume2,
  Type,
  GraduationCap,
  Download,
  Trash2,
  CheckCircle2,
  Repeat,
  Layers,
  BookOpen,
  HardDrive,
  Languages,
  ScrollText,
  Clock,
  Loader2,
  Mic,
} from "lucide-react";

interface ReaderSettingsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  hasOpenSurah?: boolean;
  totalAyahs: number;
  // Reading View & Display
  readingMode: QuranReadingMode;
  onChangeReadingMode: (mode: QuranReadingMode) => void;
  showTransliteration: boolean;
  onToggleTransliteration: () => void;
  isWordByWordEnabled: boolean;
  onToggleWordByWord: () => void;
  autoScrollPace: AutoScrollPace;
  onChangeAutoScrollPace: (pace: AutoScrollPace) => void;
  // Typography & Script (incl. Color-Coded Tajweed)
  selectedFontId: ArabicFontId;
  onChangeFont: (id: ArabicFontId) => void;
  selectedScriptType: ArabicScriptType;
  onChangeScript: (script: ArabicScriptType) => void;
  arabicFontSize: ArabicFontSize;
  onChangeFontSize: (size: ArabicFontSize) => void;
  // Audio & Qari
  selectedReciterId: string;
  onChangeReciter: (id: string) => void;
  selectedTranslationId: string;
  onChangeTranslation: (id: string) => void;
  playbackSpeed: number;
  onChangeSpeed: (speed: number) => void;
  isContinuousPlay: boolean;
  onToggleContinuousPlay: () => void;
  isAutoScrollEnabled: boolean;
  onToggleAutoScroll: () => void;
  // Offline Audio Download
  isDownloadingAudio: boolean;
  downloadPercentage: number;
  isSurahAudioDownloaded: boolean;
  onDownloadSurahAudio: () => void;
  onDeleteSurahAudio: () => void;
  onStorageChanged?: () => void;
  // Hifdh Memorization Tools
  isHifdhReciteMode?: boolean;
  onToggleHifdhRecite?: () => void;
  isHifdhBlurMode: boolean;
  onToggleHifdhBlur: () => void;
  rangeLoopEnabled: boolean;
  onToggleRangeLoop: (enabled: boolean) => void;
  rangeStartAyah: number;
  rangeEndAyah: number;
  onChangeRangeStart: (ayah: number) => void;
  onChangeRangeEnd: (ayah: number) => void;
  onStartRangePlayback: () => void;
  hifzRepeatTarget: number;
  onChangeHifzRepeatTarget: (count: number) => void;
  hifzDelaySeconds: number;
  onChangeHifzDelaySeconds: (seconds: number) => void;
}

const FONT_SIZE_META: Record<ArabicFontSize, { label: string; px: string; className: string }> = {
  normal: { label: "Normal", px: "24px", className: "text-2xl leading-[2.3]" },
  large: { label: "Large", px: "30px", className: "text-3xl leading-[2.5]" },
  xl: { label: "XL", px: "36px", className: "text-4xl leading-[2.7]" },
  "2xl": { label: "Huge", px: "44px", className: "text-5xl leading-[2.9]" },
};

export const ReaderSettingsSheet: React.FC<ReaderSettingsSheetProps> = ({
  isOpen,
  onClose,
  hasOpenSurah = true,
  totalAyahs,
  readingMode,
  onChangeReadingMode,
  showTransliteration,
  onToggleTransliteration,
  isWordByWordEnabled,
  onToggleWordByWord,
  autoScrollPace,
  onChangeAutoScrollPace,
  selectedFontId,
  onChangeFont,
  selectedScriptType,
  onChangeScript,
  arabicFontSize,
  onChangeFontSize,
  selectedReciterId,
  onChangeReciter,
  selectedTranslationId,
  onChangeTranslation,
  playbackSpeed,
  onChangeSpeed,
  isContinuousPlay,
  onToggleContinuousPlay,
  isAutoScrollEnabled,
  onToggleAutoScroll,
  isDownloadingAudio,
  downloadPercentage,
  isSurahAudioDownloaded,
  onDownloadSurahAudio,
  onDeleteSurahAudio,
  onStorageChanged,
  isHifdhReciteMode = false,
  onToggleHifdhRecite,
  isHifdhBlurMode,
  onToggleHifdhBlur,
  rangeLoopEnabled,
  onToggleRangeLoop,
  rangeStartAyah,
  rangeEndAyah,
  onChangeRangeStart,
  onChangeRangeEnd,
  onStartRangePlayback,
  hifzRepeatTarget,
  onChangeHifzRepeatTarget,
  hifzDelaySeconds,
  onChangeHifzDelaySeconds,
}) => {
  const [tab, setTab] = useState<"display" | "audio" | "hifdh">("display");

  // Downloads & Storage Manager state
  const [storageUsage, setStorageUsage] = useState<{ entryCount: number; formattedSize: string }>({
    entryCount: 0,
    formattedSize: "0 KB",
  });
  const [cachedBreakdown, setCachedBreakdown] = useState<CachedSurahAudioEntry[]>([]);
  const [cachedTextCount, setCachedTextCount] = useState<number>(114);
  const [isLoadingStorage, setIsLoadingStorage] = useState<boolean>(false);

  // Batch Juz 30 Audio & All-114 Surahs Text Offline Downloaders
  const [juz30Progress, setJuz30Progress] = useState<{
    active: boolean;
    completed: number;
    total: number;
    label: string;
  }>({ active: false, completed: 0, total: 37, label: "" });
  const juz30AbortRef = useRef<AbortController | null>(null);

  const [allTextProgress, setAllTextProgress] = useState<{
    active: boolean;
    completed: number;
    total: number;
    label: string;
  }>({ active: false, completed: 0, total: 114, label: "" });
  const allTextAbortRef = useRef<AbortController | null>(null);

  const refreshStorageStats = useCallback(async () => {
    setIsLoadingStorage(true);
    try {
      const [usage, breakdown] = await Promise.all([
        getAudioCacheStorageUsage(),
        getCachedSurahsBreakdown(),
      ]);
      setStorageUsage(usage);
      setCachedBreakdown(breakdown);
      setCachedTextCount(getCachedTextSurahCount(selectedScriptType, selectedTranslationId));
    } finally {
      setIsLoadingStorage(false);
    }
  }, [selectedScriptType, selectedTranslationId]);

  useEffect(() => {
    if (!isOpen || tab !== "audio") return;
    let active = true;
    Promise.all([getAudioCacheStorageUsage(), getCachedSurahsBreakdown()]).then(
      ([usage, breakdown]) => {
        if (!active) return;
        setStorageUsage(usage);
        setCachedBreakdown(breakdown);
        setCachedTextCount(getCachedTextSurahCount(selectedScriptType, selectedTranslationId));
      }
    );
    return () => {
      active = false;
    };
  }, [isOpen, tab, selectedScriptType, selectedTranslationId, isSurahAudioDownloaded]);

  const handleDownloadJuz30 = async () => {
    if (juz30Progress.active) return;
    const controller = new AbortController();
    juz30AbortRef.current = controller;
    setJuz30Progress({ active: true, completed: 0, total: 37, label: "Starting Juz 30..." });

    const result = await downloadJuz30Audio(
      selectedReciterId,
      (completed, total, surahName) => {
        setJuz30Progress({ active: true, completed, total, label: surahName });
      },
      controller.signal
    );

    juz30AbortRef.current = null;
    setJuz30Progress({ active: false, completed: 0, total: 37, label: "" });
    await refreshStorageStats();
    onStorageChanged?.();

    if (result.aborted) {
      showToast(`Juz 30 audio download paused (${result.completedSurahs} Surahs saved).`, "info");
    } else if (result.completedSurahs > 0) {
      showToast(
        `Saved ${result.completedSurahs} Juz 30 Surahs for offline playback.`,
        result.failedSurahs === 0 ? "success" : "info"
      );
    } else {
      showToast("Could not download Juz 30 audio. Check your connection and try again.", "error");
    }
  };

  const handleDownloadAllText = async () => {
    if (allTextProgress.active) return;
    const controller = new AbortController();
    allTextAbortRef.current = controller;
    setAllTextProgress({ active: true, completed: 0, total: 114, label: "Checking cache..." });

    const result = await downloadAllSurahsTextOffline(
      selectedScriptType,
      selectedTranslationId,
      (completed, total, surahName) => {
        setAllTextProgress({ active: true, completed, total, label: surahName });
      },
      controller.signal
    );

    allTextAbortRef.current = null;
    setAllTextProgress({ active: false, completed: 0, total: 114, label: "" });
    await refreshStorageStats();
    onStorageChanged?.();

    if (result.aborted) {
      showToast(
        `Offline text download paused (${result.downloaded + result.skipped} of 114 Surahs saved).`,
        "info"
      );
    } else if (result.failed === 0) {
      showToast("All 114 Surahs saved offline in IndexedDB with Madani page markers.", "success");
    } else {
      showToast(
        `Saved ${result.downloaded + result.skipped}/114 Surahs offline (${result.failed} skipped).`,
        "info"
      );
    }
  };

  const handleDeleteCachedEntry = async (entry: CachedSurahAudioEntry) => {
    const meta = SURAH_LIST[entry.surahNumber - 1];
    await deleteSurahAudio(entry.surahNumber, meta?.totalAyahs || 286, entry.reciterId);
    await refreshStorageStats();
    onStorageChanged?.();
    showToast(`Removed offline audio for ${entry.surahName}.`, "info");
  };

  const handleClearAllAudio = async () => {
    await clearAllAudioCache();
    await refreshStorageStats();
    onStorageChanged?.();
    showToast("Cleared all cached Quran audio files.", "info");
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeFont = ARABIC_FONTS.find((f) => f.id === selectedFontId) || ARABIC_FONTS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quran Reader Settings"
      onClick={onClose}
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-slate-900 border-t sm:border border-white/[0.1] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[86dvh] safe-area-pb overflow-hidden"
      >
        {/* Mobile Drag Pill & Header */}
        <div className="px-5 pt-3 pb-3 border-b border-slate-800 space-y-2.5 shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-700/80 mx-auto sm:hidden" />

          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Reader & Recitation Settings</h3>
            <button
              onClick={onClose}
              aria-label="Close Reader Settings"
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white active:scale-95 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 3 Thumb-Friendly Tabs */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-950/80 p-1 rounded-2xl border border-slate-800">
            <button
              onClick={() => setTab("display")}
              className={`flex items-center justify-center gap-1.5 min-h-10 py-2 rounded-xl text-xs font-semibold transition ${
                tab === "display"
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>Script & View</span>
            </button>
            <button
              onClick={() => setTab("audio")}
              className={`flex items-center justify-center gap-1.5 min-h-10 py-2 rounded-xl text-xs font-semibold transition ${
                tab === "audio"
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Qari & Offline</span>
            </button>
            <button
              onClick={() => setTab("hifdh")}
              className={`flex items-center justify-center gap-1.5 min-h-10 py-2 rounded-xl text-xs font-semibold transition ${
                tab === "hifdh"
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Hifdh Tools</span>
            </button>
          </div>
        </div>

        {/* Scrollable Sheet Content */}
        <div className="flex-1 sheet-scroll p-5 space-y-5">
          {tab === "display" && (
            <>
              {/* Live Calligraphy & Tajweed Preview */}
              <div className="rounded-2xl bg-slate-950/90 border border-emerald-500/25 p-4 text-center space-y-1.5">
                <div
                  dir="rtl"
                  className={`${activeFont.fontFamilyClass} ${FONT_SIZE_META[arabicFontSize].className} text-white font-bold py-1 text-center`}
                >
                  {selectedScriptType === "quran-tajweed"
                    ? renderTajweedText("بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ [h:3[ٱ][l[ل]رَّح[p[ِي]مِ")
                    : "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ"}
                </div>
                <p className="text-[11px] text-slate-400">
                  {activeFont.name} • {FONT_SIZE_META[arabicFontSize].px}
                  {selectedScriptType === "quran-tajweed" ? " • Color-Coded Tajweed" : ""}
                </p>
              </div>

              {/* Layout Mode + Transliteration Toggle */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => onChangeReadingMode("cards")}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition ${
                    readingMode === "cards"
                      ? "bg-emerald-950/60 border-emerald-400 text-white"
                      : "bg-slate-950/60 border-slate-800 text-slate-300"
                  }`}
                >
                  <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Verse Cards</div>
                    <div className="text-[10px] text-slate-400">Study & translation</div>
                  </div>
                </button>

                <button
                  onClick={() => onChangeReadingMode("mushaf")}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition ${
                    readingMode === "mushaf"
                      ? "bg-emerald-950/60 border-emerald-400 text-white"
                      : "bg-slate-950/60 border-slate-800 text-slate-300"
                  }`}
                >
                  <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Mushaf Page</div>
                    <div className="text-[10px] text-slate-400">Flowing Arabic book</div>
                  </div>
                </button>
              </div>

              {/* Script Type (Uthmani / Color-Coded Tajweed / Simple) */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">Quranic Script & Tajweed Colors</h4>
                <div className="grid grid-cols-1 gap-2">
                  {ARABIC_SCRIPTS.map((script) => {
                    const isSelected = selectedScriptType === script.id;
                    return (
                      <button
                        key={script.id}
                        onClick={() => onChangeScript(script.id)}
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition ${
                          isSelected
                            ? "bg-emerald-950/60 border-emerald-400 text-white"
                            : "bg-slate-950/60 border-slate-800 text-slate-300"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold">{script.name}</span>
                            <span className="font-arabic text-xs text-emerald-400">
                              {script.arabicName}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{script.description}</p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* English Transliteration Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 gap-3">
                <div>
                  <div className="text-xs font-bold text-white">Phonetic Transliteration</div>
                  <div className="text-[11px] text-slate-400">
                    Show Latin pronunciation guide beneath Arabic verses
                  </div>
                </div>
                <button
                  onClick={onToggleTransliteration}
                  className={`min-h-10 px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                    showTransliteration
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {showTransliteration ? "ON" : "OFF"}
                </button>
              </div>

              {/* Opt-in Word-by-Word Meaning & Tap Audio */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Languages className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-white">Word-by-Word Meaning &amp; Audio</div>
                    <div className="text-[11px] text-slate-400">
                      Tap any Arabic word in Card view for its meaning and pronunciation (OFF keeps cursive Tajweed intact)
                    </div>
                  </div>
                </div>
                <button
                  onClick={onToggleWordByWord}
                  aria-label="Toggle Word-by-Word Mode"
                  className={`min-h-10 px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                    isWordByWordEnabled
                      ? "bg-teal-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {isWordByWordEnabled ? "ON" : "OFF"}
                </button>
              </div>

              {/* Hands-Free Silent Reading Auto-Scroll Pace */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2">
                  <ScrollText className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Hands-Free Reading Auto-Scroll</div>
                    <div className="text-[11px] text-slate-400">
                      Gently scroll the Surah while reciting silently; touch anywhere to pause
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: "off", label: "Off" },
                      { id: "slow", label: "Slow" },
                      { id: "medium", label: "Medium" },
                      { id: "fast", label: "Fast" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => onChangeAutoScrollPace(opt.id)}
                      className={`min-h-10 py-1.5 rounded-xl text-xs font-bold border transition ${
                        autoScrollPace === opt.id
                          ? "bg-emerald-600 border-emerald-400 text-white"
                          : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size Scaling */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">Arabic Font Size</h4>
                <div className="grid grid-cols-4 gap-2">
                  {(["normal", "large", "xl", "2xl"] as ArabicFontSize[]).map((size) => {
                    const isSelected = arabicFontSize === size;
                    return (
                      <button
                        key={size}
                        onClick={() => onChangeFontSize(size)}
                        className={`py-2.5 px-2 rounded-xl border text-xs font-semibold text-center transition ${
                          isSelected
                            ? "bg-emerald-600 text-white border-emerald-400"
                            : "bg-slate-950 border-slate-800 text-slate-300"
                        }`}
                      >
                        <div>{FONT_SIZE_META[size].label}</div>
                        <div className="text-[10px] opacity-75 font-mono">
                          {FONT_SIZE_META[size].px}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Calligraphy Typeface */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">Arabic Calligraphy Style</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ARABIC_FONTS.map((font) => {
                    const isSelected = selectedFontId === font.id;
                    return (
                      <button
                        key={font.id}
                        onClick={() => onChangeFont(font.id)}
                        className={`p-3 rounded-2xl border text-left transition ${
                          isSelected
                            ? "bg-emerald-950/60 border-emerald-400"
                            : "bg-slate-950/60 border-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{font.name}</span>
                          <span className={`${font.fontFamilyClass} text-base text-emerald-300`}>
                            {font.arabicName}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === "audio" && (
            <>
              {/* Qari Selection */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">Choose Qari (Reciter)</h4>
                <div className="grid grid-cols-1 gap-2">
                  {RECITERS.map((qari) => {
                    const isSelected = selectedReciterId === qari.id;
                    return (
                      <button
                        key={qari.id}
                        onClick={() => onChangeReciter(qari.id)}
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition ${
                          isSelected
                            ? "bg-emerald-950/60 border-emerald-400 text-white"
                            : "bg-slate-950/60 border-slate-800 text-slate-300"
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold flex flex-wrap items-center gap-2">
                            <span>{qari.name}</span>
                            <span className="font-arabic text-emerald-400 font-normal">
                              {qari.arabicName}
                            </span>
                            {qari.playbackMode === "full-surah" && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-semibold">
                                Full-Surah Live
                              </span>
                            )}
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Translation Selector */}
              <div className="space-y-2">
                <label htmlFor="reader-sheet-translation" className="text-xs font-bold text-slate-200 block">
                  Translation Edition
                </label>
                <select
                  id="reader-sheet-translation"
                  aria-label="Select Translation Edition"
                  value={selectedTranslationId}
                  onChange={(e) => onChangeTranslation(e.target.value)}
                  className="w-full min-h-11 bg-slate-950 border border-slate-800 rounded-2xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  {TRANSLATION_EDITIONS.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.language}: {ed.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Playback Speed & Continuous Play */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-white">Recitation Speed</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0.75, 1.0, 1.25, 1.5].map((spd) => (
                      <button
                        key={spd}
                        onClick={() => onChangeSpeed(spd)}
                        className={`py-1.5 rounded-xl text-xs font-mono font-bold transition ${
                          playbackSpeed === spd
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Continuous Surah Play</span>
                    <button
                      onClick={onToggleContinuousPlay}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        isContinuousPlay
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {isContinuousPlay ? "ON" : "OFF"}
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Auto-Center Active Verse</span>
                    <button
                      onClick={onToggleAutoScroll}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        isAutoScrollEnabled
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {isAutoScrollEnabled ? "ON" : "OFF"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Offline Surah Audio Download & Storage Manager */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-white">Downloads &amp; Storage Manager</div>
                      <div className="text-[11px] text-slate-400">
                        Audio: <strong className="text-emerald-300">{storageUsage.formattedSize}</strong> ({storageUsage.entryCount} tracks) • Text:{" "}
                        <strong className="text-teal-300">{cachedTextCount}/114 Surahs</strong>
                      </div>
                    </div>
                  </div>
                  {isLoadingStorage && <Loader2 className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />}
                </div>

                {/* Current Surah Save / Remove */}
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white">Current Surah Audio</div>
                    <div className="text-[11px] text-slate-400">
                      {hasOpenSurah
                        ? "Save this Surah by the selected Qari for offline playback"
                        : "Open any Surah first to save its audio offline"}
                    </div>
                  </div>

                  {!hasOpenSurah ? (
                    <span className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-400 text-xs font-semibold shrink-0">
                      Open a Surah
                    </span>
                  ) : isDownloadingAudio ? (
                    <span className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold shrink-0">
                      {downloadPercentage}%
                    </span>
                  ) : isSurahAudioDownloaded ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Saved
                      </span>
                      <button
                        onClick={onDeleteSurahAudio}
                        aria-label="Remove downloaded Surah audio"
                        className="min-h-10 min-w-10 p-2 rounded-xl bg-slate-800 text-rose-300 hover:bg-rose-500/20 transition flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={onDownloadSurahAudio}
                      className="flex items-center gap-1.5 min-h-10 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 active:scale-95 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save Offline</span>
                    </button>
                  )}
                </div>

                {/* 1-Tap Bulk Offline Packs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                    <div className="text-xs font-bold text-white">Juz 30 Audio Pack</div>
                    <p className="text-[11px] text-slate-400">
                      Surahs 78–114 for the selected Qari (ideal for daily prayers &amp; Hifdh).
                    </p>
                    {juz30Progress.active ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-amber-300 font-mono">
                          <span className="truncate">{juz30Progress.label}</span>
                          <span>
                            {juz30Progress.completed}/{juz30Progress.total}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{
                              width: `${Math.round(
                                (juz30Progress.completed / Math.max(1, juz30Progress.total)) * 100
                              )}%`,
                            }}
                          />
                        </div>
                        <button
                          onClick={() => juz30AbortRef.current?.abort()}
                          className="w-full min-h-9 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold transition"
                        >
                          Cancel Download
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={handleDownloadJuz30}
                        className="w-full min-h-10 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Juz 30 Audio</span>
                      </button>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="text-xs font-bold text-white">All 114 Surahs Text</div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                        114/114 Built-In Offline
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Arabic Uthmani, Saheeh English &amp; Madani pages ship offline. Download below to add transliteration or extra scripts/languages.
                    </p>
                    {allTextProgress.active ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-teal-300 font-mono">
                          <span className="truncate">{allTextProgress.label}</span>
                          <span>
                            {allTextProgress.completed}/{allTextProgress.total}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-teal-400 transition-all"
                            style={{
                              width: `${Math.round(
                                (allTextProgress.completed / Math.max(1, allTextProgress.total)) * 100
                              )}%`,
                            }}
                          />
                        </div>
                        <button
                          onClick={() => allTextAbortRef.current?.abort()}
                          className="w-full min-h-9 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold transition"
                        >
                          Cancel Download
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={handleDownloadAllText}
                        className="w-full min-h-10 px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download All 114 Text (Extras)</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Per-Surah Cached Audio Breakdown */}
                {cachedBreakdown.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-200">
                        Saved Surah Audio ({cachedBreakdown.length})
                      </span>
                      <button
                        onClick={handleClearAllAudio}
                        className="text-[11px] font-semibold text-rose-300 hover:text-rose-200 transition"
                      >
                        Clear All Audio
                      </button>
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                      {cachedBreakdown.map((entry) => (
                        <div
                          key={entry.key}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              {entry.surahNumber}. {entry.surahName}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {entry.reciterName} • {entry.trackCount} tracks • {entry.formattedSize}
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteCachedEntry(entry)}
                            aria-label={`Delete cached audio for ${entry.surahName}`}
                            className="min-h-9 min-w-9 p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-300 shrink-0 flex items-center justify-center transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === "hifdh" && (
            <>
              {/* Live Hifdh Recite & Reveal (Dual Engine: 0 MB Instant or Offline Quran AI) */}
              {onToggleHifdhRecite && (
                <div className="p-4 rounded-2xl bg-emerald-950/45 border border-emerald-500/45 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Mic className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Hifdh Recite &amp; Reveal (Live Checker)</span>
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                      Recite from memory as words appear live on screen. Choose 0 MB Instant Mode (words) or Offline Quran AI (words &amp; vowel endings).
                    </div>
                  </div>
                  <button
                    disabled={!hasOpenSurah}
                    onClick={() => {
                      onToggleHifdhRecite();
                      onClose();
                    }}
                    className={`min-h-10 px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
                      !hasOpenSurah
                        ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                        : isHifdhReciteMode
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-emerald-600 hover:bg-emerald-500 text-white"
                    }`}
                  >
                    {isHifdhReciteMode ? "Active" : "Start"}
                  </button>
                </div>
              )}

              {/* Hifdh Self-Test Blur Mode */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white">Hifdh Self-Test (Blur Verses)</div>
                  <div className="text-[11px] text-slate-400">
                    Hides verse text so you can recite from memory; tap any verse to check yourself
                  </div>
                </div>
                <button
                  onClick={onToggleHifdhBlur}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
                    isHifdhBlurMode
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {isHifdhBlurMode ? "Active" : "Enable"}
                </button>
              </div>

              {/* Single-Verse Repeat Count */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                <div className="text-xs font-bold text-white">Single-Verse Repeat Target</div>
                <p className="text-[11px] text-slate-400">
                  When you tap Repeat on any verse, loop it this many times:
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[3, 5, 10, 99].map((cnt) => (
                    <button
                      key={cnt}
                      onClick={() => onChangeHifzRepeatTarget(cnt)}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        hifzRepeatTarget === cnt
                          ? "bg-emerald-600 border-emerald-400 text-white"
                          : "bg-slate-900 border-slate-800 text-slate-300"
                      }`}
                    >
                      {cnt === 99 ? "Infinite" : `${cnt}x`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hifdh Repeat-Delay Slider (0s to 10s Pause Between Repeats) */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                    <label htmlFor="hifz-delay-slider" className="text-xs font-bold text-white">
                      Pause Between Repeats
                    </label>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold">
                    {hifzDelaySeconds === 0 ? "No pause" : `${hifzDelaySeconds}s`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Wait before repeating a looped verse so you can recite it aloud from memory.
                </p>
                <input
                  id="hifz-delay-slider"
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={hifzDelaySeconds}
                  onChange={(e) => onChangeHifzDelaySeconds(parseInt(e.target.value, 10) || 0)}
                  aria-label="Hifdh repeat delay in seconds"
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="grid grid-cols-5 gap-1.5">
                  {[0, 2, 4, 6, 10].map((sec) => (
                    <button
                      key={sec}
                      onClick={() => onChangeHifzDelaySeconds(sec)}
                      className={`min-h-9 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
                        hifzDelaySeconds === sec
                          ? "bg-emerald-600 border-emerald-400 text-white"
                          : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Ayah Range Loop (From X to Y) */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Repeat className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">Ayah-Range Loop</span>
                  </div>
                  <button
                    onClick={() => onToggleRangeLoop(!rangeLoopEnabled)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      rangeLoopEnabled
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {rangeLoopEnabled ? "Loop ON" : "Loop OFF"}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">From Ayah</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={totalAyahs}
                      value={rangeStartAyah}
                      onChange={(e) => {
                        const nextStart = Math.max(
                          1,
                          Math.min(totalAyahs, parseInt(e.target.value, 10) || 1)
                        );
                        onChangeRangeStart(nextStart);
                        if (nextStart > rangeEndAyah) {
                          onChangeRangeEnd(nextStart);
                        }
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">To Ayah</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={rangeStartAyah}
                      max={totalAyahs}
                      value={rangeEndAyah}
                      onChange={(e) =>
                        onChangeRangeEnd(
                          Math.max(
                            rangeStartAyah,
                            Math.min(totalAyahs, parseInt(e.target.value, 10) || rangeStartAyah)
                          )
                        )
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>

                <button
                  disabled={!hasOpenSurah}
                  onClick={() => {
                    onToggleRangeLoop(true);
                    onStartRangePlayback();
                    onClose();
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold active:scale-[0.98] transition ${
                    hasOpenSurah
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                      : "bg-slate-800 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {hasOpenSurah
                    ? `Start Looping Verses ${rangeStartAyah} to ${Math.max(rangeStartAyah, rangeEndAyah)}`
                    : "Open a Surah first to start verse looping"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
