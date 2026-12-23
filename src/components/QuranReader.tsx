"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  SurahDetail,
  ArabicFontId,
  ArabicScriptType,
  ArabicFontSize,
  AutoScrollPace,
  EnglishTafsirEditionId,
  QuranReadingMode,
  QuranBookmark,
  QuranSearchHit,
  QuranVerseNote,
  QuranVerseWordsMap,
  TafsirEntryData,
  MiniAudioSnapshot,
  QuranJumpRequest,
} from "@/types";
import type { QuranAudioController } from "@/app/page";
import { ARABIC_FONT_VARIABLES, ALL_OPTIONAL_ARABIC_VARIABLES } from "@/app/fonts";
import { renderTajweedText, stripTajweedTags, TajweedLegendBar } from "@/utils/tajweed";
import { ReaderSettingsSheet } from "@/components/ReaderSettingsSheet";
import { QuranToolbar } from "@/components/quran/QuranToolbar";
import { QuranAudioBar } from "@/components/quran/QuranAudioBar";
import { QuranMushafView } from "@/components/quran/QuranMushafView";
import { QuranVerseCard } from "@/components/quran/QuranVerseCard";
import { showToast } from "@/components/ToastHost";
import { startBackgroundAudio, stopBackgroundAudio } from "@/utils/backgroundAudio";
import { useSleepTimer } from "@/hooks/useSleepTimer";
import {
  SURAH_LIST,
  JUZ_DATA,
  isSurahInJuz,
  fetchSurahDetail,
  fetchAyahTafsir,
  fetchSurahWordByWord,
  isSurahTextCached,
  isFullSurahReciter,
  isEnglishTafsirEditionId,
  TAFSIR_EDITION_STORAGE_KEY,
  ENGLISH_TAFSIR_EDITIONS,
  getAyahAudioUrl,
  getSurahAudioUrl,
  searchQuranVerses,
  RECITERS,
  TRANSLATION_EDITIONS,
  ARABIC_FONTS,
} from "@/data/quranData";
import {
  AUTOSCROLL_PACE_KEY,
  autoScrollPixelsPerSecond,
  BOOKMARK_FOLDERS_KEY,
  clampHifzDelay,
  DEFAULT_BOOKMARK_FOLDERS,
  getAyahMadaniPage,
  getNoteKey,
  HIFZ_DELAY_STORAGE_KEY,
  normalizeBookmarkFolder,
  NOTES_STORAGE_KEY,
  parseVerseReference,
  upsertVerseNote,
  WBW_ENABLED_KEY,
} from "@/utils/quranStudy";
import {
  getOfflineAudioUrl,
  cacheAudioUrl,
  getSurahCacheStatus,
  downloadSurahAudio,
  deleteSurahAudio,
  getCachedSurahMap,
} from "@/utils/audioCache";
import {
  Search,
  BookOpen,
  Play,
  Pause,
  Bookmark,
  X,
  Languages,
  Mic,
  Sparkles,
  CheckCircle2,
  Type,
  Repeat1,
  Trophy,
  Loader2,
  Folder,
  Plus,
  StickyNote,
} from "lucide-react";
import { KhatmahTracker } from "@/components/KhatmahTracker";

interface QuranReaderProps {
  onOpenCardStudio?: (ayahData: { arabic: string; english: string; reference: string }) => void;
  isTabActive?: boolean;
  jumpRequest?: QuranJumpRequest;
  onAudioSnapshotChange?: (snapshot: MiniAudioSnapshot) => void;
  controllerRef?: React.MutableRefObject<QuranAudioController | null>;
}

const QUICK_SURAHS = [
  { label: "Ayat al-Kursi", surah: 2, ayah: 255 },
  { label: "Al-Kahf", surah: 18, ayah: 1 },
  { label: "Ya-Sin", surah: 36, ayah: 1 },
  { label: "Ar-Rahman", surah: 55, ayah: 1 },
  { label: "Al-Waqi'ah", surah: 56, ayah: 1 },
  { label: "Al-Mulk", surah: 67, ayah: 1 },
];

export const QuranReader: React.FC<QuranReaderProps> = ({
  onOpenCardStudio,
  jumpRequest,
  onAudioSnapshotChange,
  controllerRef,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number | null>(null);
  const [isReaderMinimized, setIsReaderMinimized] = useState<boolean>(false);
  const [showTransliteration, setShowTransliteration] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("noor_show_translit") === "true";
    }
    return false;
  });
  const [surahDetail, setSurahDetail] = useState<SurahDetail | null>(null);
  const [isKhatmahModalOpen, setIsKhatmahModalOpen] = useState(false);
  const [completedJuzCount, setCompletedJuzCount] = useState<number>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("noor_khatmah_juz");
        return saved ? JSON.parse(saved).length : 0;
      } catch {
        return 0;
      }
    }
    return 0;
  });

  // Reading View Mode: Verse-by-Verse Cards vs Mushaf Flowing Page
  const [readingMode, setReadingMode] = useState<QuranReadingMode>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("noor_quran_reading_mode") as QuranReadingMode) || "cards";
    }
    return "cards";
  });

  // Hifdh Self-Test Blur Mode
  const [isHifdhBlurMode, setIsHifdhBlurMode] = useState<boolean>(false);
  const [revealedAyahs, setRevealedAyahs] = useState<Record<number, boolean>>({});

  // Ayah Range Loop State (From Verse X to Verse Y)
  const [rangeLoopEnabled, setRangeLoopEnabled] = useState<boolean>(false);
  const [rangeStartAyah, setRangeStartAyah] = useState<number>(1);
  const [rangeEndAyah, setRangeEndAyah] = useState<number>(5);
  const rangeLoopRef = useRef<{ enabled: boolean; start: number; end: number }>({
    enabled: false,
    start: 1,
    end: 5,
  });

  useEffect(() => {
    rangeLoopRef.current = {
      enabled: rangeLoopEnabled,
      start: rangeStartAyah,
      end: rangeEndAyah,
    };
  }, [rangeLoopEnabled, rangeStartAyah, rangeEndAyah]);

  // Hifz Single-Verse Looper State (Repeat Count & Persisted Inter-Repeat Delay)
  const [hifzRepeatTarget, setHifzRepeatTarget] = useState<number>(3); // 1, 3, 5, 10, or 99
  const [hifzCurrentLoop, setHifzCurrentLoop] = useState<number>(1);
  const [hifzDelaySeconds, setHifzDelaySeconds] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(HIFZ_DELAY_STORAGE_KEY);
      if (saved !== null) {
        return clampHifzDelay(parseInt(saved, 10));
      }
    }
    return 1;
  });
  const hifzRepeatTargetRef = useRef<number>(3);
  const hifzCurrentLoopRef = useRef<number>(1);
  const hifzDelaySecondsRef = useRef<number>(hifzDelaySeconds);

  // Phase 8: Word-by-Word, Hands-Free Auto-Scroll, Full-Text Verse Search, Bookmark Folders & Private Verse Notes
  const [isWordByWordEnabled, setIsWordByWordEnabled] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem(WBW_ENABLED_KEY) === "true";
    }
    return false;
  });
  const [wordByWordMap, setWordByWordMap] = useState<Record<number, QuranVerseWordsMap>>({});
  const wordAudioRef = useRef<HTMLAudioElement | null>(null);

  const [autoScrollPace, setAutoScrollPace] = useState<AutoScrollPace>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(AUTOSCROLL_PACE_KEY);
      if (saved === "off" || saved === "slow" || saved === "medium" || saved === "fast") {
        return saved;
      }
    }
    return "off";
  });
  const readerScrollRef = useRef<HTMLDivElement | null>(null);
  const userScrollPauseUntilRef = useRef<number>(0);

  const [searchMode, setSearchMode] = useState<"surahs" | "verses">("surahs");
  const [verseSearchResults, setVerseSearchResults] = useState<QuranSearchHit[]>([]);
  const [verseSearchMeta, setVerseSearchMeta] = useState<{
    mode: "reference" | "offline" | "hybrid";
    localSurahCount: number;
  } | null>(null);
  const [isSearchingVerses, setIsSearchingVerses] = useState<boolean>(false);

  const [verseNotes, setVerseNotes] = useState<Record<string, QuranVerseNote>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(NOTES_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    }
    return {};
  });

  const [customFolders, setCustomFolders] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(BOOKMARK_FOLDERS_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch {
        return [];
      }
    }
    return [];
  });
  const [activeBookmarkFolder, setActiveBookmarkFolder] = useState<string>("All");
  const [newFolderInput, setNewFolderInput] = useState<string>("");
  const [storageRefreshTick, setStorageRefreshTick] = useState<number>(0);

  useEffect(() => {
    hifzRepeatTargetRef.current = hifzRepeatTarget;
  }, [hifzRepeatTarget]);

  useEffect(() => {
    hifzCurrentLoopRef.current = hifzCurrentLoop;
  }, [hifzCurrentLoop]);

  useEffect(() => {
    hifzDelaySecondsRef.current = hifzDelaySeconds;
  }, [hifzDelaySeconds]);

  const refreshKhatmahCount = () => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("noor_khatmah_juz");
        setCompletedJuzCount(saved ? JSON.parse(saved).length : 0);
      } catch {
        setCompletedJuzCount(0);
      }
    }
  };

  const [isLoading, setIsLoading] = useState(false);
  const [filterType, setFilterType] = useState<"all" | "Meccan" | "Medinan">("all");
  const [selectedJuzFilter, setSelectedJuzFilter] = useState<number>(0); // 0 = All Juz

  // Exact { surah, ayah } Last-Read Position & Multi-Ayah Bookmarks
  const [lastReadPos, setLastReadPos] = useState<{ surah: number; ayah: number }>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("noor_last_read_pos");
        if (saved) return JSON.parse(saved);
        const legacySurah = localStorage.getItem("noor_last_surah");
        if (legacySurah) return { surah: parseInt(legacySurah, 10) || 1, ayah: 1 };
      } catch {
        // Ignore
      }
    }
    return { surah: 1, ayah: 1 };
  });

  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("noor_quran_bookmarks");
        return saved ? JSON.parse(saved) : [];
      } catch {
        return [];
      }
    }
    return [];
  });

  const [showBookmarksPanel, setShowBookmarksPanel] = useState(false);
  const pendingJumpAyahRef = useRef<number | null>(null);

  // Copy & Scholarly Multi-Edition Tafsir Drawer State
  const [copiedAyahNum, setCopiedAyahNum] = useState<number | null>(null);
  const [openTafsirAyah, setOpenTafsirAyah] = useState<number | null>(null);
  const [selectedTafsirEdition, setSelectedTafsirEdition] = useState<EnglishTafsirEditionId>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(TAFSIR_EDITION_STORAGE_KEY);
      if (isEnglishTafsirEditionId(saved)) return saved;
    }
    return "en-tafsir-al-mukhtasar";
  });
  const selectedTafsirEditionRef = useRef<EnglishTafsirEditionId>(selectedTafsirEdition);
  const openTafsirAyahRef = useRef<number | null>(openTafsirAyah);
  const [tafsirDataMap, setTafsirDataMap] = useState<Record<string, TafsirEntryData>>({});

  // Arabic Typography & Script State
  const [selectedFontId, setSelectedFontId] = useState<ArabicFontId>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("noor_arabic_font") as ArabicFontId) || "uthmani";
    }
    return "uthmani";
  });

  const [selectedScriptType, setSelectedScriptType] = useState<ArabicScriptType>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("noor_arabic_script") as ArabicScriptType) || "quran-uthmani";
    }
    return "quran-uthmani";
  });

  const [arabicFontSize, setArabicFontSize] = useState<ArabicFontSize>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("noor_arabic_size") as ArabicFontSize) || "large";
    }
    return "large";
  });

  const [isTypographyModalOpen, setIsTypographyModalOpen] = useState(false);

  // Reciter & Translation state
  const [selectedReciterId, setSelectedReciterId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("noor_reciter") || "alafasy";
    }
    return "alafasy";
  });

  const [selectedTranslationId, setSelectedTranslationId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("noor_translation") || "en.sahih";
    }
    return "en.sahih";
  });

  // Synchronized Audio Player State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);
  const [activeAyahNumber, setActiveAyahNumber] = useState<number>(1);
  const [isContinuousPlay, setIsContinuousPlay] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("noor_continuous_play");
      return saved !== null ? saved === "true" : true;
    }
    return true;
  });
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [audioProgress, setAudioProgress] = useState<{ currentTime: number; duration: number }>({
    currentTime: 0,
    duration: 0,
  });

  // Notice for queued reciter change on next verse
  const [reciterChangeNotice, setReciterChangeNotice] = useState<string | null>(null);
  const reciterChangeNoticeTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Offline Recitation Audio State
  const [isSurahAudioDownloaded, setIsSurahAudioDownloaded] = useState<boolean>(false);
  const [isDownloadingAudio, setIsDownloadingAudio] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<{
    completed: number;
    total: number;
    percentage: number;
  }>({ completed: 0, total: 0, percentage: 0 });
  const [cachedSurahsMap, setCachedSurahsMap] = useState<Record<number, boolean>>({});

  // Single Verse Infinite Repeat Mode (Repeat Until Stopped)
  const [loopingAyahNumber, setLoopingAyahNumber] = useState<number | null>(null);
  const loopingAyahNumberRef = useRef<number | null>(null);

  // Cross-Surah auto-advancing transition state & explicit jump autoplay
  const [surahTransitionNotice, setSurahTransitionNotice] = useState<string | null>(null);
  const surahTransitionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isAutoAdvancingNextSurahRef = useRef<boolean>(false);
  const pendingAutoPlayRef = useRef<boolean>(false);
  const consecutiveAudioErrorsRef = useRef<number>(0);
  const tafsirRequestedKeysRef = useRef<Set<string>>(new Set());

  // Persistent audio elements, active Blob URL tracker, and ref mirrors
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const nextAudioPreloadRef = useRef<HTMLAudioElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const preloadBlobUrlRef = useRef<string | null>(null);
  const playRequestIdRef = useRef<number>(0);

  const isContinuousPlayRef = useRef<boolean>(isContinuousPlay);
  const surahDetailRef = useRef<SurahDetail | null>(surahDetail);
  const selectedReciterIdRef = useRef<string>(selectedReciterId);
  const activeAyahNumberRef = useRef<number>(activeAyahNumber);
  const playbackSpeedRef = useRef<number>(playbackSpeed);
  const isPlayingRef = useRef<boolean>(isPlaying);

  const revokeActiveBlobUrls = () => {
    if (activeBlobUrlRef.current && activeBlobUrlRef.current.startsWith("blob:")) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    if (preloadBlobUrlRef.current && preloadBlobUrlRef.current.startsWith("blob:")) {
      URL.revokeObjectURL(preloadBlobUrlRef.current);
      preloadBlobUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokeActiveBlobUrls();
    };
  }, []);

  useEffect(() => {
    loopingAyahNumberRef.current = loopingAyahNumber;
  }, [loopingAyahNumber]);

  useEffect(() => {
    isContinuousPlayRef.current = isContinuousPlay;
  }, [isContinuousPlay]);

  useEffect(() => {
    surahDetailRef.current = surahDetail;
  }, [surahDetail]);

  useEffect(() => {
    selectedReciterIdRef.current = selectedReciterId;
  }, [selectedReciterId]);

  useEffect(() => {
    activeAyahNumberRef.current = activeAyahNumber;
    // Persist exact { surah, ayah } reading position and increment daily Ayah micro-goal counter
    if (selectedSurahNumber && activeAyahNumber >= 1) {
      const nextPos = { surah: selectedSurahNumber, ayah: activeAyahNumber };
      setLastReadPos(nextPos);
      if (typeof window !== "undefined") {
        localStorage.setItem("noor_last_read_pos", JSON.stringify(nextPos));
        localStorage.setItem("noor_last_surah", String(selectedSurahNumber));

        // Track unique Surahs:Ayahs engaged today for Daily Micro-Goal & 90-Day Consistency Heatmap
        try {
          const now = new Date();
          const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
            now.getDate()
          ).padStart(2, "0")}`;
          const seenRaw = sessionStorage.getItem("noor_seen_ayahs_today");
          const seenSet: Record<string, boolean> = seenRaw ? JSON.parse(seenRaw) : {};
          const ayahUid = `${todayKey}:${selectedSurahNumber}:${activeAyahNumber}`;
          if (!seenSet[ayahUid]) {
            seenSet[ayahUid] = true;
            sessionStorage.setItem("noor_seen_ayahs_today", JSON.stringify(seenSet));
            const histRaw = localStorage.getItem("noor_daily_quran_ayahs_v1");
            const hist: Record<string, number> = histRaw ? JSON.parse(histRaw) : {};
            hist[todayKey] = (hist[todayKey] || 0) + 1;
            localStorage.setItem("noor_daily_quran_ayahs_v1", JSON.stringify(hist));
            window.dispatchEvent(new Event("noor:quran-progress"));
          }
        } catch {
          // Ignore storage errors
        }
      }
    }
  }, [activeAyahNumber, selectedSurahNumber]);

  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed;
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const activeReciter = RECITERS.find((r) => r.id === selectedReciterId) || RECITERS[0];
  const isFullSurahMode = isFullSurahReciter(selectedReciterId);
  const activeTranslation =
    TRANSLATION_EDITIONS.find((t) => t.id === selectedTranslationId) || TRANSLATION_EDITIONS[0];
  const activeFont = ARABIC_FONTS.find((f) => f.id === selectedFontId) || ARABIC_FONTS[0];
  const allBookmarkFolders = Array.from(
    new Set<string>([...DEFAULT_BOOKMARK_FOLDERS, ...customFolders])
  );

  const handleChangeHifzDelaySeconds = (seconds: number) => {
    const clamped = clampHifzDelay(seconds);
    setHifzDelaySeconds(clamped);
    hifzDelaySecondsRef.current = clamped;
    if (typeof window !== "undefined") {
      localStorage.setItem(HIFZ_DELAY_STORAGE_KEY, String(clamped));
    }
  };

  const handleToggleWordByWord = () => {
    setIsWordByWordEnabled((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem(WBW_ENABLED_KEY, String(next));
      }
      if (next) {
        showToast("Word-by-Word enabled. Tap any Arabic word to inspect meaning & audio.", "info");
      }
      return next;
    });
  };

  const handleChangeAutoScrollPace = (pace: AutoScrollPace) => {
    setAutoScrollPace(pace);
    if (typeof window !== "undefined") {
      localStorage.setItem(AUTOSCROLL_PACE_KEY, pace);
    }
  };

  const handleCycleAutoScrollPace = useCallback(() => {
    const order: AutoScrollPace[] = ["off", "slow", "medium", "fast"];
    setAutoScrollPace((prev) => {
      const next = order[(order.indexOf(prev) + 1) % order.length];
      if (typeof window !== "undefined") {
        localStorage.setItem(AUTOSCROLL_PACE_KEY, next);
      }
      return next;
    });
  }, []);

  const handlePlayWordAudio = useCallback((audioUrl: string) => {
    if (!audioUrl) return;
    if (!wordAudioRef.current) {
      wordAudioRef.current = new Audio();
    }
    const audio = wordAudioRef.current;
    audio.pause();
    audio.src = audioUrl;
    audio.currentTime = 0;
    audio.play().catch(() => {
      showToast("Word pronunciation audio requires an active connection.", "info");
    });
  }, []);

  const handleSaveVerseNote = useCallback((ayahNum: number, text: string) => {
    const cur = surahDetailRef.current;
    if (!cur) return;
    setVerseNotes((prev) => {
      const updated = upsertVerseNote(prev, cur.number, ayahNum, text, cur.transliteration);
      if (typeof window !== "undefined") {
        localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(updated));
      }
      return updated;
    });
    showToast(
      text.trim()
        ? `Saved reflection for ${cur.transliteration} ${cur.number}:${ayahNum}`
        : `Removed reflection for ${cur.number}:${ayahNum}`,
      "success"
    );
  }, []);

  const handleUpdateBookmarkFolder = (surahNum: number, ayahNum: number, folder: string) => {
    const normalized = normalizeBookmarkFolder(folder);
    const updated = bookmarks.map((b) =>
      b.surahNumber === surahNum && b.ayahNumber === ayahNum ? { ...b, folder: normalized } : b
    );
    setBookmarks(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_quran_bookmarks", JSON.stringify(updated));
    }
  };

  const handleAddCustomFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFolderInput.trim().slice(0, 32);
    if (!cleaned) return;
    if (
      cleaned.toLowerCase() === "all" ||
      cleaned.toLowerCase() === "notes" ||
      allBookmarkFolders.some((f) => f.toLowerCase() === cleaned.toLowerCase())
    ) {
      setNewFolderInput("");
      return;
    }
    const next = [...customFolders, cleaned];
    setCustomFolders(next);
    if (typeof window !== "undefined") {
      localStorage.setItem(BOOKMARK_FOLDERS_KEY, JSON.stringify(next));
    }
    setActiveBookmarkFolder(cleaned);
    setNewFolderInput("");
  };

  // Load Word-by-Word data per Surah into IndexedDB when opted in
  useEffect(() => {
    if (!isWordByWordEnabled || selectedSurahNumber === null) return;
    if (selectedSurahNumber in wordByWordMap) return;
    let active = true;
    fetchSurahWordByWord(selectedSurahNumber).then((words) => {
      if (!active) return;
      setWordByWordMap((prev) => ({ ...prev, [selectedSurahNumber]: words }));
    });
    return () => {
      active = false;
    };
  }, [isWordByWordEnabled, selectedSurahNumber, wordByWordMap]);

  // Hands-free silent reading Auto-Scroll loop
  useEffect(() => {
    if (autoScrollPace === "off" || selectedSurahNumber === null || isReaderMinimized) {
      return;
    }
    const el = readerScrollRef.current;
    if (!el) return;

    const pxPerSec = autoScrollPixelsPerSecond(autoScrollPace);
    if (pxPerSec <= 0) return;

    const pauseBriefly = () => {
      userScrollPauseUntilRef.current = performance.now() + 2500;
    };
    el.addEventListener("touchstart", pauseBriefly, { passive: true });
    el.addEventListener("wheel", pauseBriefly, { passive: true });
    el.addEventListener("mousedown", pauseBriefly, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();
    let carry = 0;

    const step = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      if (now >= userScrollPauseUntilRef.current) {
        carry += pxPerSec * dt;
        const delta = Math.floor(carry);
        if (delta >= 1) {
          carry -= delta;
          const maxScroll = el.scrollHeight - el.clientHeight;
          if (el.scrollTop < maxScroll - 1) {
            el.scrollTop += delta;
          }
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener("touchstart", pauseBriefly);
      el.removeEventListener("wheel", pauseBriefly);
      el.removeEventListener("mousedown", pauseBriefly);
    };
  }, [autoScrollPace, selectedSurahNumber, isReaderMinimized]);

  // Debounced Full-Text Verse Search (Instant Local IndexedDB Results + Online AlQuran.cloud Merge)
  useEffect(() => {
    if (searchMode !== "verses") return;
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    let active = true;
    const timer = setTimeout(() => {
      setIsSearchingVerses(true);
      searchQuranVerses(trimmed, selectedTranslationId, (localRes) => {
        if (!active) return;
        setVerseSearchResults(localRes.results);
        setVerseSearchMeta({ mode: localRes.mode, localSurahCount: localRes.localSurahCount });
      })
        .then((res) => {
          if (!active) return;
          setVerseSearchResults(res.results);
          setVerseSearchMeta({ mode: res.mode, localSurahCount: res.localSurahCount });
          setIsSearchingVerses(false);
        })
        .catch(() => {
          if (!active) return;
          setIsSearchingVerses(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchMode, searchQuery, selectedTranslationId]);

  const FONT_SIZE_MAP: Record<ArabicFontSize, { arabic: string; label: string; previewPx: string }> = {
    normal: { arabic: "text-xl sm:text-2xl leading-[2.3]", label: "Normal", previewPx: "24px" },
    large: { arabic: "text-2xl sm:text-3xl leading-[2.5]", label: "Large", previewPx: "30px" },
    xl: { arabic: "text-3xl sm:text-4xl leading-[2.7]", label: "Extra Large", previewPx: "36px" },
    "2xl": { arabic: "text-4xl sm:text-5xl leading-[2.9]", label: "Huge", previewPx: "44px" },
  };

  const handleReadingModeChange = (mode: QuranReadingMode) => {
    setReadingMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_quran_reading_mode", mode);
    }
  };

  const handleFontChange = (id: ArabicFontId) => {
    setSelectedFontId(id);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_arabic_font", id);
    }
  };

  const handleScriptChange = (script: ArabicScriptType) => {
    setSelectedScriptType(script);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_arabic_script", script);
    }
  };

  const handleFontSizeChange = (size: ArabicFontSize) => {
    setArabicFontSize(size);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_arabic_size", size);
    }
  };

  const toggleContinuousPlay = () => {
    setIsContinuousPlay((prev) => {
      const next = !prev;
      isContinuousPlayRef.current = next;
      if (typeof window !== "undefined") {
        localStorage.setItem("noor_continuous_play", String(next));
      }
      return next;
    });
  };

  // Multi-Ayah Bookmark Toggle
  const isAyahBookmarked = (surahNum: number, ayahNum: number) => {
    return bookmarks.some((b) => b.surahNumber === surahNum && b.ayahNumber === ayahNum);
  };

  const toggleBookmarkAyah = (surahNum: number, surahName: string, ayahNum: number) => {
    const exists = isAyahBookmarked(surahNum, ayahNum);
    const defaultFolder =
      activeBookmarkFolder !== "All" && activeBookmarkFolder !== "Notes"
        ? activeBookmarkFolder
        : "General";
    const updated = exists
      ? bookmarks.filter((b) => !(b.surahNumber === surahNum && b.ayahNumber === ayahNum))
      : [
          {
            surahNumber: surahNum,
            surahName,
            ayahNumber: ayahNum,
            folder: defaultFolder,
            timestamp: Date.now(),
          },
          ...bookmarks,
        ];
    setBookmarks(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_quran_bookmarks", JSON.stringify(updated));
    }
  };

  const openSurahAtAyah = (surahNum: number, ayahNum?: number, autoPlay: boolean = false) => {
    setIsReaderMinimized(false);
    // If target Surah is already loaded, jump immediately without waiting for re-fetch
    if (surahDetailRef.current?.number === surahNum && selectedSurahNumber === surahNum) {
      const defaultStart = surahNum === 9 || surahNum === 1 ? 1 : 0;
      const targetAyah = ayahNum !== undefined ? ayahNum : defaultStart;
      setActiveAyahNumber(targetAyah);
      activeAyahNumberRef.current = targetAyah;
      if (autoPlay) {
        playSynchronizedAyah(targetAyah, true);
      }
      return;
    }

    pendingJumpAyahRef.current = ayahNum !== undefined ? ayahNum : null;
    pendingAutoPlayRef.current = autoPlay;
    setSelectedSurahNumber(surahNum);
  };

  // Copy Ayah to clipboard (stripping Tajweed markup if active)
  const handleCopyAyah = useCallback((ayahNum: number, arabic: string, english: string) => {
    const cur = surahDetailRef.current;
    if (!cur || typeof navigator === "undefined") return;
    const cleanArabic = stripTajweedTags(arabic);
    const text = `${cleanArabic}\n\n"${english}"\n(Surah ${cur.transliteration} ${cur.number}:${ayahNum})`;
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedAyahNum(ayahNum);
        showToast(`Copied Surah ${cur.transliteration} ${cur.number}:${ayahNum}`, "success");
        setTimeout(() => setCopiedAyahNum(null), 2000);
      })
      .catch(() => {
        showToast("Clipboard copy unavailable in this browser.", "error");
      });
  }, []);

  const loadTafsirForAyah = useCallback(
    (surahNum: number, ayahNum: number, editionId: EnglishTafsirEditionId) => {
      const key = `${editionId}:${surahNum}:${ayahNum}`;
      if (tafsirRequestedKeysRef.current.has(key)) return;

      const meta =
        ENGLISH_TAFSIR_EDITIONS.find((e) => e.id === editionId) || ENGLISH_TAFSIR_EDITIONS[0];
      tafsirRequestedKeysRef.current.add(key);
      setTafsirDataMap((prev) => ({
        ...prev,
        [key]: {
          arabicTafsir: "",
          englishTafsir: "",
          editionId: meta.id,
          editionName: meta.name,
          author: meta.author,
          loading: true,
        },
      }));

      fetchAyahTafsir(surahNum, ayahNum, editionId).then((data) => {
        setTafsirDataMap((latest) => ({
          ...latest,
          [key]: { ...data, loading: false },
        }));
      });
    },
    []
  );

  // Toggle Tafsir Drawer for a verse (pure state updater, side effect triggered outside updater)
  const handleToggleTafsir = useCallback(
    (ayahNum: number) => {
      const cur = surahDetailRef.current;
      if (!cur) return;
      const nextOpen = openTafsirAyahRef.current === ayahNum ? null : ayahNum;
      openTafsirAyahRef.current = nextOpen;
      setOpenTafsirAyah(nextOpen);
      if (nextOpen !== null) {
        loadTafsirForAyah(cur.number, ayahNum, selectedTafsirEditionRef.current);
      }
    },
    [loadTafsirForAyah]
  );

  const handleChangeTafsirEdition = useCallback(
    (editionId: EnglishTafsirEditionId) => {
      setSelectedTafsirEdition(editionId);
      selectedTafsirEditionRef.current = editionId;
      if (typeof window !== "undefined") {
        localStorage.setItem(TAFSIR_EDITION_STORAGE_KEY, editionId);
      }
      const cur = surahDetailRef.current;
      const openAyah = openTafsirAyahRef.current;
      if (cur && openAyah !== null) {
        loadTafsirForAyah(cur.number, openAyah, editionId);
      }
    },
    [loadTafsirForAyah]
  );

  const handleCloseTafsir = useCallback(() => {
    openTafsirAyahRef.current = null;
    setOpenTafsirAyah(null);
  }, []);

  // Auto-scroll to active Ayah once Surah DOM nodes have painted
  useEffect(() => {
    if (
      activeAyahNumber !== null &&
      isAutoScrollEnabled &&
      surahDetail &&
      !isReaderMinimized &&
      typeof document !== "undefined"
    ) {
      const raf = requestAnimationFrame(() => {
        const el = document.getElementById(`ayah-${activeAyahNumber}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [activeAyahNumber, isAutoScrollEnabled, readingMode, surahDetail?.number, isReaderMinimized]);

  // Stop & clear all audio elements
  const stopAudio = () => {
    playRequestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      try {
        audioRef.current.volume = 1;
      } catch {
        // Ignore read-only volume platforms
      }
    }
    revokeActiveBlobUrls();
    setIsAudioLoading(false);
    setIsPlaying(false);
    isPlayingRef.current = false;
    setAudioProgress({ currentTime: 0, duration: 0 });
    setReciterChangeNotice(null);
    if (reciterChangeNoticeTimerRef.current) {
      clearTimeout(reciterChangeNoticeTimerRef.current);
    }
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "paused";
    }
  };

  const handleSleepTimerExpire = useCallback(
    (reason: "countdown" | "end-of-surah" | "end-of-quran") => {
      if (audioRef.current) {
        audioRef.current.pause();
        try {
          audioRef.current.volume = 1;
        } catch {
          // Ignore read-only volume platforms
        }
      }
      setIsAudioLoading(false);
      setIsPlaying(false);
      isPlayingRef.current = false;
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "paused";
      }
      stopBackgroundAudio("quran");
      showToast(
        reason === "end-of-quran"
          ? "Sleep timer ended at the end of the Quran (Surah An-Nas)."
          : reason === "end-of-surah"
          ? "Sleep timer ended at the end of the Surah."
          : "Sleep timer finished. Recitation paused.",
        "info"
      );
    },
    []
  );

  const sleepTimer = useSleepTimer({
    getAudioEl: useCallback(() => audioRef.current, []),
    onExpire: handleSleepTimerExpire,
  });

  const consumeEndOfSurahRef = useRef(sleepTimer.consumeEndOfSurah);
  const sleepTimerModeRef = useRef(sleepTimer.mode);
  useEffect(() => {
    consumeEndOfSurahRef.current = sleepTimer.consumeEndOfSurah;
    sleepTimerModeRef.current = sleepTimer.mode;
  }, [sleepTimer.consumeEndOfSurah, sleepTimer.mode]);

  // Advance to next or target Surah (supports cross-Surah auto-advance)
  const advanceToNextSurah = (targetSurahNum: number, autoStartRecite: boolean = true) => {
    if (targetSurahNum < 1 || targetSurahNum > 114) return;
    const nextMeta = SURAH_LIST.find((s) => s.number === targetSurahNum);

    if (autoStartRecite) {
      isAutoAdvancingNextSurahRef.current = true;
    }
    setLoopingAyahNumber(null);
    loopingAyahNumberRef.current = null;

    if (nextMeta) {
      setSurahTransitionNotice(
        `Surah ${nextMeta.number}: ${nextMeta.transliteration} (${nextMeta.name})`
      );
      if (surahTransitionTimerRef.current) {
        clearTimeout(surahTransitionTimerRef.current);
      }
      surahTransitionTimerRef.current = setTimeout(() => {
        setSurahTransitionNotice(null);
      }, 5000);
    }

    setSelectedSurahNumber(targetSurahNum);
  };

  // Toggle single-verse repeat loop (Hifz memorization looper)
  const handleToggleLoopAyah = (ayahNum: number) => {
    if (loopingAyahNumber === ayahNum) {
      setLoopingAyahNumber(null);
      loopingAyahNumberRef.current = null;
      setHifzCurrentLoop(1);
      hifzCurrentLoopRef.current = 1;
    } else {
      setLoopingAyahNumber(ayahNum);
      loopingAyahNumberRef.current = ayahNum;
      setHifzCurrentLoop(1);
      hifzCurrentLoopRef.current = 1;
      if (!isPlaying || activeAyahNumber !== ayahNum) {
        playSynchronizedAyah(ayahNum, true);
      }
    }
  };

  // Check if current Surah has downloaded offline audio
  useEffect(() => {
    if (selectedSurahNumber && surahDetail) {
      getSurahCacheStatus(selectedSurahNumber, surahDetail.totalAyahs, selectedReciterId).then(
        (status) => {
          setIsSurahAudioDownloaded(status.isFullyCached);
          if (status.isFullyCached) {
            setCachedSurahsMap((prev) => ({ ...prev, [selectedSurahNumber]: true }));
          }
        }
      );
    }
  }, [selectedSurahNumber, surahDetail, selectedReciterId, storageRefreshTick]);

  // Scan cached surahs on mount and after storage manager changes
  useEffect(() => {
    getCachedSurahMap().then((map) => {
      setCachedSurahsMap(map);
    });
  }, [storageRefreshTick]);

  // Handle Download current Surah for offline listening
  const handleDownloadSurahAudio = async () => {
    if (!surahDetail || isDownloadingAudio) return;

    setIsDownloadingAudio(true);
    setDownloadProgress({ completed: 0, total: surahDetail.totalAyahs, percentage: 0 });

    const result = await downloadSurahAudio(
      surahDetail.number,
      surahDetail.totalAyahs,
      selectedReciterId,
      (completed, total) => {
        const pct = Math.round((completed / total) * 100);
        setDownloadProgress({ completed, total, percentage: pct });
      }
    );

    setIsDownloadingAudio(false);
    if (result.success) {
      setIsSurahAudioDownloaded(true);
      setCachedSurahsMap((prev) => ({ ...prev, [surahDetail.number]: true }));
      showToast(
        `Saved ${surahDetail.transliteration} (${result.downloaded} tracks) for offline playback.`,
        "success"
      );
    } else if (result.downloaded > 0) {
      showToast(
        `Saved ${result.downloaded} verses, ${result.failed} could not be downloaded. Try again online.`,
        "info"
      );
    } else {
      showToast(
        "Could not download audio. Check your internet connection and try again.",
        "error"
      );
    }
  };

  // Handle Delete downloaded audio for current Surah
  const handleDeleteSurahAudio = async () => {
    if (!surahDetail) return;
    await deleteSurahAudio(surahDetail.number, surahDetail.totalAyahs, selectedReciterId);
    setIsSurahAudioDownloaded(false);
    setCachedSurahsMap((prev) => {
      const copy = { ...prev };
      delete copy[surahDetail.number];
      return copy;
    });
  };

  // Play a specific Ayah using persistent HTMLAudioElement with synchronous user-gesture preservation
  const playSynchronizedAyah = async (ayahNum: number, startPlaying: boolean = true) => {
    const detail = surahDetailRef.current;
    if (!detail) return;

    const reqId = ++playRequestIdRef.current;

    setReciterChangeNotice(null);
    if (reciterChangeNoticeTimerRef.current) {
      clearTimeout(reciterChangeNoticeTimerRef.current);
    }

    const minAyah = detail.number === 9 || detail.number === 1 ? 1 : 0;
    const clampedAyah = Math.max(minAyah, Math.min(detail.totalAyahs, ayahNum));
    setActiveAyahNumber(clampedAyah);
    activeAyahNumberRef.current = clampedAyah;

    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio();
      audio.preload = "auto";
      audioRef.current = audio;
    }

    const fullSurahPlayback = isFullSurahReciter(selectedReciterIdRef.current);
    const currentUrl = fullSurahPlayback
      ? getSurahAudioUrl(detail.number, selectedReciterIdRef.current)
      : getAyahAudioUrl(detail.number, clampedAyah, selectedReciterIdRef.current);

    if (activeBlobUrlRef.current && activeBlobUrlRef.current.startsWith("blob:")) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }

    let audioSrcToPlay = currentUrl;
    const likelyCachedOffline =
      Boolean(cachedSurahsMap[detail.number]) ||
      (typeof navigator !== "undefined" && !navigator.onLine);

    if (likelyCachedOffline) {
      try {
        const offlineBlobUrl = await getOfflineAudioUrl(currentUrl);
        if (reqId !== playRequestIdRef.current) return;
        if (offlineBlobUrl) {
          activeBlobUrlRef.current = offlineBlobUrl;
          audioSrcToPlay = offlineBlobUrl;
        }
      } catch {
        audioSrcToPlay = currentUrl;
      }
    }

    audio.ontimeupdate = () => {
      if (reqId !== playRequestIdRef.current) return;
      setAudioProgress({
        currentTime: audio?.currentTime || 0,
        duration: audio?.duration || 0,
      });
    };

    audio.onloadedmetadata = () => {
      if (reqId !== playRequestIdRef.current) return;
      setAudioProgress((prev) => ({
        ...prev,
        duration: audio?.duration || 0,
      }));
    };

    audio.onplaying = () => {
      if (reqId !== playRequestIdRef.current) return;
      consecutiveAudioErrorsRef.current = 0;
      setIsAudioLoading(false);
      setIsPlaying(true);
      isPlayingRef.current = true;
    };

    audio.onwaiting = () => {
      if (reqId !== playRequestIdRef.current) return;
      if (isPlayingRef.current) setIsAudioLoading(true);
    };

    // Auto-advance to next verse, single-verse loop, range loop, or advance to next Surah
    audio.onended = () => {
      setIsAudioLoading(false);
      // Cache completed stream in background without competing with live playback
      if (!audioSrcToPlay.startsWith("blob:") && !fullSurahPlayback) {
        cacheAudioUrl(currentUrl);
      }

      const curDetail = surahDetailRef.current;
      const curAyah = activeAyahNumberRef.current;
      const autoAdvance = isContinuousPlayRef.current;

      // Full-Surah Live Reciters (Ali Jaber Haram Taraweeh): advance directly to the next Surah when finished
      if (fullSurahPlayback) {
        if (consumeEndOfSurahRef.current(curDetail?.number)) {
          setAudioProgress({ currentTime: 0, duration: 0 });
          return;
        }
        if ((autoAdvance || sleepTimerModeRef.current === "end-of-quran") && curDetail && curDetail.number < 114) {
          advanceToNextSurah(curDetail.number + 1, true);
          return;
        }
        setIsPlaying(false);
        isPlayingRef.current = false;
        setAudioProgress({ currentTime: 0, duration: 0 });
        if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
          navigator.mediaSession.playbackState = "paused";
        }
        return;
      }

      const loopAyah = loopingAyahNumberRef.current;
      const rLoop = rangeLoopRef.current;

      // 1. Single-Verse Hifz Repeat Mode (Repeat N times or infinite)
      if (loopAyah !== null && loopAyah === curAyah) {
        const targetLoops = hifzRepeatTargetRef.current;
        const curLoop = hifzCurrentLoopRef.current;
        const delayMs = hifzDelaySecondsRef.current * 1000;

        if (targetLoops === 99 || curLoop < targetLoops) {
          const nextLoop = curLoop + 1;
          setHifzCurrentLoop(nextLoop);
          hifzCurrentLoopRef.current = nextLoop;
          setTimeout(() => {
            playSynchronizedAyah(curAyah, true);
          }, Math.max(120, delayMs));
          return;
        } else {
          setHifzCurrentLoop(1);
          hifzCurrentLoopRef.current = 1;
          setLoopingAyahNumber(null);
          loopingAyahNumberRef.current = null;
        }
      }

      // 2. Ayah-Range Loop Mode (From Verse X to Verse Y)
      if (rLoop.enabled && curDetail) {
        const validStart = Math.max(1, Math.min(curDetail.totalAyahs, rLoop.start));
        const validEnd = Math.max(validStart, Math.min(curDetail.totalAyahs, rLoop.end));
        if (curAyah >= validEnd) {
          playSynchronizedAyah(validStart, true);
          return;
        } else if (curAyah < validEnd) {
          playSynchronizedAyah(curAyah + 1, true);
          return;
        }
      }

      // 3. Opening Bismillah (Ayah 0) transitions to Ayah 1; or Normal Auto-Advance within Current Surah
      if (curAyah === 0 || (autoAdvance && curDetail && curAyah < curDetail.totalAyahs)) {
        if (curDetail && curAyah < curDetail.totalAyahs) {
          playSynchronizedAyah(curAyah + 1, true);
          return;
        }
      }

      // 4. Current Surah Completed -> Honor End-of-Surah / End-of-Quran Sleep Timer or Cross-Surah Auto-Advance
      if (curDetail && curAyah >= curDetail.totalAyahs && consumeEndOfSurahRef.current(curDetail.number)) {
        return;
      }
      if (
        (autoAdvance || sleepTimerModeRef.current === "end-of-quran") &&
        curDetail &&
        curAyah >= curDetail.totalAyahs &&
        curDetail.number < 114
      ) {
        advanceToNextSurah(curDetail.number + 1, true);
        return;
      }

      setIsPlaying(false);
      isPlayingRef.current = false;
      setAudioProgress({ currentTime: 0, duration: 0 });
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "paused";
      }
    };

    audio.onerror = (e) => {
      if (reqId !== playRequestIdRef.current) return;
      console.warn(`[Quran Audio] Verse ${clampedAyah} stream error:`, e);
      setIsAudioLoading(false);
      consecutiveAudioErrorsRef.current += 1;

      const isOfflineNow = typeof navigator !== "undefined" && !navigator.onLine;
      if (isOfflineNow || consecutiveAudioErrorsRef.current >= 2) {
        setIsPlaying(false);
        isPlayingRef.current = false;
        setLoopingAyahNumber(null);
        loopingAyahNumberRef.current = null;
        showToast(
          isOfflineNow
            ? "Audio unavailable offline. Download this Surah in Options while online."
            : "Recitation stream failed to load. Check your connection or try another Qari.",
          "error"
        );
        return;
      }

      const curDetail = surahDetailRef.current;
      const loopAyah = loopingAyahNumberRef.current;

      if (loopAyah !== null && loopAyah === clampedAyah) {
        setTimeout(() => playSynchronizedAyah(clampedAyah, true), 1000);
        return;
      }

      if (isContinuousPlayRef.current && curDetail) {
        if (clampedAyah < curDetail.totalAyahs) {
          setTimeout(() => {
            playSynchronizedAyah(clampedAyah + 1, true);
          }, 400);
        } else if (curDetail.number < 114) {
          advanceToNextSurah(curDetail.number + 1, true);
        }
      } else {
        setIsPlaying(false);
        isPlayingRef.current = false;
      }
    };

    setAudioProgress({ currentTime: 0, duration: 0 });
    audio.src = audioSrcToPlay;
    audio.load();
    audio.playbackRate = playbackSpeedRef.current;

    // Preload next verse gently after active verse begins loading (verse-by-verse reciters only)
    if (!fullSurahPlayback && clampedAyah < detail.totalAyahs) {
      const nextUrl = getAyahAudioUrl(detail.number, clampedAyah + 1, selectedReciterIdRef.current);
      getOfflineAudioUrl(nextUrl).then((cachedNext) => {
        if (preloadBlobUrlRef.current && preloadBlobUrlRef.current.startsWith("blob:")) {
          URL.revokeObjectURL(preloadBlobUrlRef.current);
          preloadBlobUrlRef.current = null;
        }
        if (cachedNext) {
          preloadBlobUrlRef.current = cachedNext;
        }
        if (!nextAudioPreloadRef.current) {
          nextAudioPreloadRef.current = new Audio();
        }
        nextAudioPreloadRef.current.src = cachedNext || nextUrl;
        nextAudioPreloadRef.current.preload = "auto";
      });
    }

    if (startPlaying) {
      setIsAudioLoading(true);
      const attemptPlay = () => {
        if (!audio || reqId !== playRequestIdRef.current) return;
        audio
          .play()
          .then(() => {
            if (reqId !== playRequestIdRef.current) return;
            setIsAudioLoading(false);
            setIsPlaying(true);
            isPlayingRef.current = true;
            if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
              navigator.mediaSession.playbackState = "playing";
            }
          })
          .catch((err: unknown) => {
            if (reqId !== playRequestIdRef.current) return;
            const errName = err instanceof Error ? err.name : "";
            // Retry once on canplay if initial network buffer had not arrived yet
            if (errName !== "NotAllowedError" && audio && audio.readyState < 3) {
              const retryOnCanPlay = () => {
                if (!audio || reqId !== playRequestIdRef.current) return;
                audio
                  .play()
                  .then(() => {
                    if (reqId !== playRequestIdRef.current) return;
                    setIsAudioLoading(false);
                    setIsPlaying(true);
                    isPlayingRef.current = true;
                  })
                  .catch(() => {
                    setIsAudioLoading(false);
                    setIsPlaying(false);
                    isPlayingRef.current = false;
                  });
              };
              audio.addEventListener("canplay", retryOnCanPlay, { once: true });
              return;
            }
            console.warn("[Quran Audio] Autoplay interrupted:", err);
            setIsAudioLoading(false);
            setIsPlaying(false);
            isPlayingRef.current = false;
          });
      };
      attemptPlay();
    } else {
      setIsAudioLoading(false);
      audio.pause();
      setIsPlaying(false);
      isPlayingRef.current = false;
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        Object.assign(navigator.mediaSession, { playbackState: "paused" });
      }
    }
  };

  // Toggle Play / Pause for the active Ayah
  const togglePlayPause = () => {
    if (!surahDetail) return;

    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      isPlayingRef.current = false;
    } else if (audioRef.current && !isPlaying && audioRef.current.src && !audioRef.current.ended) {
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          isPlayingRef.current = true;
        })
        .catch(() => playSynchronizedAyah(activeAyahNumber, true));
    } else {
      playSynchronizedAyah(activeAyahNumber, true);
    }
  };

  // Previous Ayah (or -15s / previous Surah in Full-Surah Haram Taraweeh mode)
  const playPreviousAyah = () => {
    if (!surahDetail) return;
    if (isFullSurahReciter(selectedReciterIdRef.current)) {
      const curTime = audioRef.current?.currentTime || 0;
      if (curTime > 4) {
        handleSeekAudio(Math.max(0, curTime - 15));
      } else if (surahDetail.number > 1) {
        advanceToNextSurah(surahDetail.number - 1, isPlaying);
      }
      return;
    }
    const minAyah = surahDetail.number === 9 || surahDetail.number === 1 ? 1 : 0;
    if (activeAyahNumber > minAyah) {
      const target = activeAyahNumber - 1;
      playSynchronizedAyah(target, isPlaying);
    } else if (surahDetail.number > 1) {
      advanceToNextSurah(surahDetail.number - 1, isPlaying);
    }
  };

  // Next Ayah (or +15s / next Surah in Full-Surah Haram Taraweeh mode)
  const playNextAyah = () => {
    if (!surahDetail) return;
    if (isFullSurahReciter(selectedReciterIdRef.current)) {
      const curTime = audioRef.current?.currentTime || 0;
      const dur = audioRef.current?.duration || 0;
      if (dur > 0 && curTime + 15 < dur) {
        handleSeekAudio(curTime + 15);
      } else if (surahDetail.number < 114) {
        advanceToNextSurah(surahDetail.number + 1, isPlaying);
      }
      return;
    }
    if (activeAyahNumber < surahDetail.totalAyahs) {
      const target = activeAyahNumber + 1;
      playSynchronizedAyah(target, isPlaying);
    } else if (surahDetail.number < 114) {
      advanceToNextSurah(surahDetail.number + 1, isPlaying);
    }
  };

  // Seek directly inside active audio (primarily for Ali Jaber Haram Taraweeh full-Surah transport)
  const handleSeekAudio = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    const clamped = Math.max(0, audio.duration ? Math.min(audio.duration, seconds) : seconds);
    audio.currentTime = clamped;
    setAudioProgress((prev) => ({ ...prev, currentTime: clamped }));
  };

  // Change playback speed
  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    playbackSpeedRef.current = speed;
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  };

  // Reciter switch handler - immediately transitions when toggling Full-Surah vs Studio; otherwise smoothly transitions next verse
  const handleReciterChange = (id: string) => {
    const prevWasFullSurah = isFullSurahReciter(selectedReciterIdRef.current);
    const nextIsFullSurah = isFullSurahReciter(id);

    setSelectedReciterId(id);
    selectedReciterIdRef.current = id;
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_reciter", id);
    }

    const isCurrentlyPlaying = isPlayingRef.current;
    const detail = surahDetailRef.current;
    const currentAyah = activeAyahNumberRef.current;
    const newReciter = RECITERS.find((r) => r.id === id);

    if (prevWasFullSurah !== nextIsFullSurah) {
      setLoopingAyahNumber(null);
      loopingAyahNumberRef.current = null;
      if (isCurrentlyPlaying && detail) {
        playSynchronizedAyah(currentAyah, true);
        setReciterChangeNotice(
          nextIsFullSurah
            ? `${newReciter?.name || "Haram Taraweeh"} — Full-Surah Live Stream`
            : `${newReciter?.name || id} — Verse-by-Verse Sync`
        );
        if (reciterChangeNoticeTimerRef.current) {
          clearTimeout(reciterChangeNoticeTimerRef.current);
        }
        reciterChangeNoticeTimerRef.current = setTimeout(() => {
          setReciterChangeNotice(null);
        }, 4500);
        return;
      }
    }

    if (isCurrentlyPlaying && detail && !nextIsFullSurah) {
      if (currentAyah < detail.totalAyahs) {
        const nextUrl = getAyahAudioUrl(detail.number, currentAyah + 1, id);
        if (!nextAudioPreloadRef.current) {
          nextAudioPreloadRef.current = new Audio();
        }
        nextAudioPreloadRef.current.src = nextUrl;
        nextAudioPreloadRef.current.preload = "auto";

        if (reciterChangeNoticeTimerRef.current) {
          clearTimeout(reciterChangeNoticeTimerRef.current);
        }
        setReciterChangeNotice(
          `${newReciter?.name || id} begins on Verse ${currentAyah + 1}`
        );
        reciterChangeNoticeTimerRef.current = setTimeout(() => {
          setReciterChangeNotice(null);
        }, 5000);
      }
    } else {
      // Clear cached paused src so tapping Play immediately streams the newly selected Qari
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute("src");
        audioRef.current.load();
      }
      setAudioProgress({ currentTime: 0, duration: 0 });
      setReciterChangeNotice(null);
      if (reciterChangeNoticeTimerRef.current) {
        clearTimeout(reciterChangeNoticeTimerRef.current);
      }
    }
  };

  // Translation switch handler
  const handleTranslationChange = (id: string) => {
    setSelectedTranslationId(id);
    localStorage.setItem("noor_translation", id);
  };

  // Filtered surah list (by search, Meccan/Medinan type, and full spanning Juz filter)
  const filteredSurahs = SURAH_LIST.filter((s) => {
    const matchesSearch =
      s.transliteration.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.translation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.name.includes(searchQuery) ||
      s.number.toString() === searchQuery.trim();
    const matchesType = filterType === "all" || s.type === filterType;
    const matchesJuz = selectedJuzFilter === 0 || isSurahInJuz(s.number, selectedJuzFilter);
    return matchesSearch && matchesType && matchesJuz;
  });

  // Load surah when selected or when translation/script changes
  useEffect(() => {
    if (selectedSurahNumber === null) {
      setSurahDetail(null);
      surahDetailRef.current = null;
      return;
    }

    let isMounted = true;
    const isSameSurah = surahDetailRef.current?.number === selectedSurahNumber;
    setIsLoading(true);
    if (!isSameSurah) {
      openTafsirAyahRef.current = null;
      setOpenTafsirAyah(null);
      setRevealedAyahs({});
      if (!isAutoAdvancingNextSurahRef.current) {
        stopAudio();
      }
    }

    fetchSurahDetail(
      selectedSurahNumber,
      selectedTranslationId,
      selectedReciterIdRef.current,
      selectedScriptType
    ).then((data) => {
      if (isMounted) {
        setSurahDetail(data);
        surahDetailRef.current = data;
        setIsLoading(false);
        if (!isSameSurah) {
          setRangeStartAyah(1);
          setRangeEndAyah(Math.min(5, data.totalAyahs));

          const defaultStartAyah = data.number === 9 || data.number === 1 ? 1 : 0;
          const targetStartAyah =
            pendingJumpAyahRef.current !== null ? pendingJumpAyahRef.current : defaultStartAyah;
          pendingJumpAyahRef.current = null;

          setActiveAyahNumber(targetStartAyah);
          activeAyahNumberRef.current = targetStartAyah;

          if (isAutoAdvancingNextSurahRef.current) {
            isAutoAdvancingNextSurahRef.current = false;
            pendingAutoPlayRef.current = false;
            setTimeout(() => {
              playSynchronizedAyah(defaultStartAyah, true);
            }, 350);
          } else if (pendingAutoPlayRef.current) {
            pendingAutoPlayRef.current = false;
            setTimeout(() => {
              playSynchronizedAyah(targetStartAyah, true);
            }, 250);
          }
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, [selectedSurahNumber, selectedTranslationId, selectedScriptType]);

  // Minimize reader modal (keeps audio playing in persistent MiniAudioPlayer!)
  const minimizeReader = () => {
    setIsReaderMinimized(true);
  };

  // Stop audio and completely close reader session
  const closeReader = () => {
    stopAudio();
    setLoopingAyahNumber(null);
    loopingAyahNumberRef.current = null;
    setRangeLoopEnabled(false);
    isAutoAdvancingNextSurahRef.current = false;
    pendingAutoPlayRef.current = false;
    setIsReaderMinimized(false);
    setSelectedSurahNumber(null);
    setActiveAyahNumber(1);
    activeAyahNumberRef.current = 1;
  };

  const handleToggleTransliteration = () => {
    setShowTransliteration((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("noor_show_translit", String(next));
      }
      return next;
    });
  };

  // External Jump Request from Prayer Home "Continue Quran" card
  useEffect(() => {
    if (!jumpRequest) return;
    openSurahAtAyah(jumpRequest.surah, jumpRequest.ayah, Boolean(jumpRequest.autoPlay));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpRequest]);

  // Expose audio controller & live snapshot to persistent MiniAudioPlayer
  useEffect(() => {
    if (controllerRef) {
      controllerRef.current = {
        togglePlay: togglePlayPause,
        prevAyah: playPreviousAyah,
        nextAyah: playNextAyah,
        stopAndClose: closeReader,
        expandReader: () => setIsReaderMinimized(false),
      };
    }
  });

  useEffect(() => {
    if (!onAudioSnapshotChange) return;
    if (!surahDetail || selectedSurahNumber === null) {
      onAudioSnapshotChange({
        hasSession: false,
        isPlaying: false,
        isReaderOpen: false,
        surahNumber: 1,
        surahName: "Al-Fatihah",
        surahArabic: "الفاتحة",
        activeAyah: 1,
        totalAyahs: 7,
        reciterName: activeReciter.name,
        progressPercent: 0,
      });
      return;
    }

    const progressPct =
      audioProgress.duration > 0
        ? Math.min(100, (audioProgress.currentTime / audioProgress.duration) * 100)
        : surahDetail.totalAyahs > 0
        ? Math.round((Math.max(1, activeAyahNumber) / surahDetail.totalAyahs) * 100)
        : 0;

    onAudioSnapshotChange({
      hasSession: true,
      isPlaying,
      isReaderOpen: !isReaderMinimized,
      surahNumber: surahDetail.number,
      surahName: surahDetail.transliteration,
      surahArabic: surahDetail.name,
      activeAyah: activeAyahNumber,
      totalAyahs: surahDetail.totalAyahs,
      reciterName: activeReciter.name,
      progressPercent: progressPct,
      sleepTimerLabel: sleepTimer.label,
    });
  }, [
    onAudioSnapshotChange,
    surahDetail,
    selectedSurahNumber,
    isPlaying,
    isReaderMinimized,
    activeAyahNumber,
    activeReciter.name,
    audioProgress.currentTime,
    audioProgress.duration,
    sleepTimer.label,
  ]);

  // Web Media Session API + Android Foreground Service for Background Playback & OS Lockscreen Controls
  useEffect(() => {
    if (!surahDetail) {
      stopBackgroundAudio("quran");
      return;
    }

    const reciter = RECITERS.find((r) => r.id === selectedReciterId) || RECITERS[0];
    const isLooping = loopingAyahNumber === activeAyahNumber;
    const ayahLabel = activeAyahNumber === 0 ? "Bismillah (Opening)" : `Verse ${activeAyahNumber}`;
    const title = `Surah ${surahDetail.transliteration} (${surahDetail.name}) — ${ayahLabel}${
      isLooping ? " [Repeating]" : ""
    }`;
    const artist = `${reciter.name} (${reciter.arabicName})`;

    if (isPlaying) {
      startBackgroundAudio("quran", title, artist);
    } else {
      stopBackgroundAudio("quran");
    }

    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist,
        album: "Noor Companion • Holy Quran",
        artwork: [
          { src: "./icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "./icons/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      });

      navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
      // Explicit play/pause handlers prevent OS audio-focus events from accidentally toggling state backward.
      navigator.mediaSession.setActionHandler("play", () => {
        if (!isPlayingRef.current) togglePlayPause();
      });
      navigator.mediaSession.setActionHandler("pause", () => {
        if (isPlayingRef.current) togglePlayPause();
      });
      navigator.mediaSession.setActionHandler("stop", () => {
        if (audioRef.current) {
          audioRef.current.pause();
        }
        setIsPlaying(false);
        isPlayingRef.current = false;
        stopBackgroundAudio("quran");
      });
      navigator.mediaSession.setActionHandler("previoustrack", () => playPreviousAyah());
      navigator.mediaSession.setActionHandler("nexttrack", () => playNextAyah());
    } catch (err) {
      console.warn("[MediaSession] Error setting metadata/handlers:", err);
    }
  }, [isPlaying, activeAyahNumber, selectedSurahNumber, selectedReciterId, surahDetail, loopingAyahNumber]);

  const lastReadSurahMeta = SURAH_LIST.find((s) => s.number === lastReadPos.surah) || SURAH_LIST[0];
  const activeFontVariableClass = isTypographyModalOpen
    ? ALL_OPTIONAL_ARABIC_VARIABLES
    : ARABIC_FONT_VARIABLES[selectedFontId] || "";

  const handleSelectVerse = useCallback((ayahNum: number) => {
    setRevealedAyahs((prev) =>
      isHifdhBlurMode ? { ...prev, [ayahNum]: !prev[ayahNum] } : prev
    );
    if (isPlayingRef.current && activeAyahNumberRef.current !== ayahNum) {
      playSynchronizedAyah(ayahNum, true);
    } else {
      setActiveAyahNumber(ayahNum);
    }
  }, [isHifdhBlurMode]);

  const handleBookmarkFromView = useCallback((ayahNum: number) => {
    const cur = surahDetailRef.current;
    if (!cur) return;
    toggleBookmarkAyah(cur.number, cur.transliteration, ayahNum);
  }, [bookmarks]);

  const handleCycleRepeatTarget = useCallback(() => {
    setHifzRepeatTarget((prev) => {
      const targets = [3, 5, 10, 99];
      return targets[(targets.indexOf(prev) + 1) % targets.length];
    });
  }, []);

  const handlePlayOrPauseAyahCard = useCallback(
    (ayahNum: number, isCurrentlyActive: boolean) => {
      if (isCurrentlyActive) {
        togglePlayPause();
      } else {
        if (loopingAyahNumberRef.current !== null && loopingAyahNumberRef.current !== ayahNum) {
          setLoopingAyahNumber(null);
          loopingAyahNumberRef.current = null;
        }
        playSynchronizedAyah(ayahNum, true);
      }
    },
    [surahDetail, isPlaying]
  );

  const directVerseJump = parseVerseReference(searchQuery);
  const directVerseJumpMeta = directVerseJump
    ? SURAH_LIST.find((s) => s.number === directVerseJump.surah) || null
    : null;
  const savedNotesList = Object.values(verseNotes).sort((a, b) => b.updatedAt - a.updatedAt);
  const filteredBookmarks =
    activeBookmarkFolder === "All"
      ? bookmarks
      : bookmarks.filter((b) => normalizeBookmarkFolder(b.folder) === activeBookmarkFolder);
  const isLoadingCurrentWbw =
    isWordByWordEnabled && selectedSurahNumber !== null && !(selectedSurahNumber in wordByWordMap);
  const currentSurahWords =
    selectedSurahNumber !== null ? wordByWordMap[selectedSurahNumber] : undefined;

  const isUpdatingSameSurah =
    isLoading && surahDetail !== null && surahDetail.number === selectedSurahNumber;

  return (
    <div className={`space-y-6 min-w-0 max-w-full overflow-x-hidden ${activeFontVariableClass}`}>
      {/* Top Row: Continue Reading Resume Card + 30-Day Khatmah Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Continue Reading Exact Surah:Ayah Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950/70 to-slate-900 border border-emerald-500/40 p-5 shadow-xl flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold">
              <Bookmark className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>Last Read Position</span>
            </div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>Surah {lastReadSurahMeta.transliteration}</span>
              <span className="font-arabic text-emerald-400">{lastReadSurahMeta.name}</span>
            </h3>
            <p className="text-xs text-slate-300">
              Verse <strong className="text-emerald-300">{lastReadPos.ayah}</strong> of{" "}
              {lastReadSurahMeta.totalAyahs} • Juz {lastReadSurahMeta.juz}
            </p>
          </div>

          <button
            onClick={() => openSurahAtAyah(lastReadPos.surah, lastReadPos.ayah)}
            className="flex items-center gap-2 min-h-11 px-4 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-xs shadow-lg shadow-emerald-700/25 transition shrink-0"
          >
            <BookOpen className="w-4 h-4" />
            <span>Resume {lastReadPos.surah}:{lastReadPos.ayah}</span>
          </button>
        </div>

        {/* 30-Day Ramadan Khatmah Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-teal-950/80 border border-emerald-700/40 p-5 shadow-xl flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Khatmah Planner</span>
            </div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              {completedJuzCount} of 30 Juz Completed ({Math.round((completedJuzCount / 30) * 100)}%)
            </h3>
            <p className="text-xs text-slate-300">
              Track your daily Juz goals and complete the Holy Quran at your own pace.
            </p>
          </div>

          <button
            onClick={() => setIsKhatmahModalOpen(true)}
            className="flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold text-xs shadow-lg shadow-emerald-700/25 transition-all shrink-0"
          >
            <Trophy className="w-4 h-4 text-amber-300" />
            <span>Khatmah</span>
          </button>
        </div>
      </div>

      {/* Quick-Access Sunnah Surahs & Saved Bookmarks Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/50 border border-slate-800/80 rounded-2xl p-2.5 min-w-0 max-w-full overflow-hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 max-w-full flex-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 shrink-0">
            Quick Jump:
          </span>
          {QUICK_SURAHS.map((q) => (
            <button
              key={q.label}
              onClick={() => openSurahAtAyah(q.surah, q.ayah)}
              className="px-3 py-1 rounded-xl bg-slate-800/90 hover:bg-emerald-950/80 border border-slate-700/70 hover:border-emerald-500/50 text-xs font-medium text-slate-200 hover:text-emerald-300 transition whitespace-nowrap"
            >
              {q.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowBookmarksPanel(!showBookmarksPanel)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border transition ${
            showBookmarksPanel
              ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
              : "bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white"
          }`}
        >
          <Bookmark className="w-3.5 h-3.5 text-amber-400" />
          <span>
            Saved ({bookmarks.length}
            {savedNotesList.length > 0 ? ` • ${savedNotesList.length} Notes` : ""})
          </span>
        </button>
      </div>

      {/* Expandable Saved Bookmarks Folders & Private Reflection Notes Drawer */}
      {showBookmarksPanel && (
        <div className="rounded-2xl bg-slate-900/90 border border-amber-500/30 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>Bookmarks &amp; Reflection Notes</span>
            </h4>
            <button
              onClick={() => setShowBookmarksPanel(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>

          {/* Folder Filter Pills + Notes Tab */}
          <div className="flex flex-wrap items-center gap-1.5">
            {["All", ...allBookmarkFolders, "Notes"].map((folder) => {
              const isSelected = activeBookmarkFolder === folder;
              const count =
                folder === "All"
                  ? bookmarks.length
                  : folder === "Notes"
                  ? savedNotesList.length
                  : bookmarks.filter((b) => normalizeBookmarkFolder(b.folder) === folder).length;
              return (
                <button
                  key={folder}
                  onClick={() => setActiveBookmarkFolder(folder)}
                  className={`min-h-9 px-3 py-1 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                    isSelected
                      ? "bg-amber-500/20 border-amber-400 text-amber-200"
                      : "bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white"
                  }`}
                >
                  {folder === "Notes" ? (
                    <StickyNote className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Folder className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>
                    {folder} ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Add Custom Folder Row */}
          <form onSubmit={handleAddCustomFolder} className="flex items-center gap-2">
            <input
              type="text"
              value={newFolderInput}
              onChange={(e) => setNewFolderInput(e.target.value)}
              placeholder="New folder (e.g. Jumu'ah, Tafsir)..."
              aria-label="New bookmark folder name"
              className="flex-1 min-h-10 rounded-xl bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-900/60 border border-slate-700 text-xs font-semibold text-emerald-300 flex items-center gap-1 shrink-0 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Folder</span>
            </button>
          </form>

          {activeBookmarkFolder === "Notes" ? (
            savedNotesList.length === 0 ? (
              <p className="text-xs text-slate-400">
                No reflection notes yet. Tap the Note button on any verse while reading to save a private reflection.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {savedNotesList.map((note) => (
                  <div
                    key={getNoteKey(note.surahNumber, note.ayahNumber)}
                    onClick={() => openSurahAtAyah(note.surahNumber, note.ayahNumber)}
                    className="cursor-pointer p-3 rounded-xl bg-slate-950/80 hover:bg-amber-950/30 border border-slate-800 hover:border-amber-500/40 space-y-1.5 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-300">
                        Surah {note.surahName || note.surahNumber} ({note.surahNumber}:{note.ayahNumber})
                      </span>
                      <span className="text-[10px] text-slate-400">Tap to open</span>
                    </div>
                    <p className="text-xs text-slate-200 line-clamp-3 whitespace-pre-wrap">
                      {note.text}
                    </p>
                  </div>
                ))}
              </div>
            )
          ) : filteredBookmarks.length === 0 ? (
            <p className="text-xs text-slate-400">
              {bookmarks.length === 0
                ? "No bookmarked verses yet. Tap the bookmark icon on any verse inside a Surah to save it here."
                : `No verses saved in "${activeBookmarkFolder}" yet.`}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {filteredBookmarks.map((b) => {
                const folderValue = normalizeBookmarkFolder(b.folder);
                const notePreview = verseNotes[getNoteKey(b.surahNumber, b.ayahNumber)]?.text;
                return (
                  <div
                    key={`${b.surahNumber}:${b.ayahNumber}`}
                    onClick={() => openSurahAtAyah(b.surahNumber, b.ayahNumber)}
                    className="cursor-pointer p-3 rounded-xl bg-slate-950/70 hover:bg-emerald-950/40 border border-slate-800 hover:border-emerald-500/40 space-y-2 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          Surah {b.surahName} ({b.surahNumber}:{b.ayahNumber})
                        </div>
                        <div className="text-[10px] text-slate-400">Tap to jump to verse</div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleBookmarkAyah(b.surahNumber, b.surahName, b.ayahNumber);
                        }}
                        className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                        title="Remove Bookmark"
                        aria-label={`Remove bookmark ${b.surahNumber}:${b.ayahNumber}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {notePreview && (
                      <p className="text-[11px] text-amber-200/90 line-clamp-2 border-l-2 border-amber-500/50 pl-2">
                        {notePreview}
                      </p>
                    )}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80"
                    >
                      <span className="text-[10px] text-slate-400">Folder:</span>
                      <select
                        value={folderValue}
                        onChange={(e) =>
                          handleUpdateBookmarkFolder(b.surahNumber, b.ayahNumber, e.target.value)
                        }
                        aria-label={`Folder for ${b.surahNumber}:${b.ayahNumber}`}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-emerald-300 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="General">General</option>
                        {allBookmarkFolders.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Khatmah Tracker Modal */}
      <KhatmahTracker
        isOpen={isKhatmahModalOpen}
        onClose={() => {
          setIsKhatmahModalOpen(false);
          refreshKhatmahCount();
        }}
        onSelectSurah={(surahNum, ayahNum) => openSurahAtAyah(surahNum, ayahNum)}
      />

      {/* Top Controls: Surahs / Full-Text Verses Search + Juz Filter + Reciter & Language Selectors */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {/* Search Mode Toggle (Surahs vs Full-Text Verses) */}
          <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 text-xs shrink-0">
            <button
              onClick={() => setSearchMode("surahs")}
              className={`min-h-10 px-3 py-1.5 rounded-lg font-semibold transition ${
                searchMode === "surahs"
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Surahs
            </button>
            <button
              onClick={() => setSearchMode("verses")}
              className={`min-h-10 px-3 py-1.5 rounded-lg font-semibold transition ${
                searchMode === "verses"
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Verses Search
            </button>
          </div>

          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder={
                searchMode === "verses"
                  ? "Search verses (e.g., mercy, patience, 2:255, الرحمن)..."
                  : "Search Surah or jump (e.g., Al-Mulk, 2:255, البقرة)..."
              }
              aria-label={searchMode === "verses" ? "Search Quran Verses" : "Search Quran Surahs"}
              value={searchQuery}
              onChange={(e) => {
                const next = e.target.value;
                setSearchQuery(next);
                if (!next.trim()) {
                  setVerseSearchResults([]);
                  setVerseSearchMeta(null);
                  setIsSearchingVerses(false);
                }
              }}
              className="w-full min-h-11 pl-10 pr-14 py-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setVerseSearchResults([]);
                  setVerseSearchMeta(null);
                  setIsSearchingVerses(false);
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
              >
                Clear
              </button>
            )}
          </div>

          {searchMode === "surahs" && (
            <>
              {/* Juz Filter Dropdown */}
              <select
                value={selectedJuzFilter}
                onChange={(e) => setSelectedJuzFilter(parseInt(e.target.value, 10))}
                className="bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500"
                aria-label="Filter by Juz"
              >
                <option value={0}>All 30 Juz</option>
                {Array.from({ length: 30 }, (_, i) => i + 1).map((juzNum) => (
                  <option key={juzNum} value={juzNum}>
                    Juz {juzNum}
                  </option>
                ))}
              </select>

              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800 text-xs">
                {(["all", "Meccan", "Medinan"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setFilterType(t)}
                    className={`min-h-10 px-3 py-1.5 rounded-lg capitalize font-medium transition ${
                      filterType === t
                        ? "bg-emerald-700 text-white shadow-sm"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {t === "all" ? "All (114)" : t}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Instant Surah:Ayah Reference Jump Pill when typing e.g. "2:255" in Surahs mode */}
        {searchMode === "surahs" && directVerseJump && directVerseJumpMeta && (
          <button
            onClick={() => openSurahAtAyah(directVerseJump.surah, directVerseJump.ayah)}
            className="w-full min-h-11 px-4 py-2.5 rounded-2xl bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-500/50 text-left flex items-center justify-between gap-3 transition"
          >
            <div className="flex items-center gap-2 text-xs text-emerald-200">
              <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Jump directly to{" "}
                <strong className="text-white">
                  Surah {directVerseJumpMeta.transliteration} ({directVerseJump.surah}:
                  {directVerseJump.ayah})
                </strong>
              </span>
            </div>
            <span className="font-arabic text-base text-emerald-300 shrink-0">
              {directVerseJumpMeta.name}
            </span>
          </button>
        )}

        {/* Global Reciter, Translation & Typography Pickers */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800/80 text-xs min-w-0 max-w-full overflow-hidden">
          {/* Reciter selector */}
          <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
            <Mic className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <label htmlFor="quran-browse-qari" className="text-slate-300 font-medium shrink-0">
              Qari:
            </label>
            <select
              id="quran-browse-qari"
              aria-label="Select Quran Reciter"
              value={selectedReciterId}
              onChange={(e) => handleReciterChange(e.target.value)}
              className="min-h-10 flex-1 sm:flex-initial min-w-0 w-full sm:max-w-[240px] bg-slate-950 border border-slate-700/80 text-emerald-300 font-semibold rounded-xl pl-3 pr-8 py-1.5 focus:outline-none focus:border-emerald-500"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 min-w-0 w-full sm:w-auto">
            {/* Translation language selector */}
            <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
              <Languages className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <label htmlFor="quran-browse-translation" className="text-slate-300 font-medium shrink-0">
                Translation:
              </label>
              <select
                id="quran-browse-translation"
                aria-label="Select Quran Translation"
                value={selectedTranslationId}
                onChange={(e) => handleTranslationChange(e.target.value)}
                className="min-h-10 flex-1 sm:flex-initial min-w-0 w-full sm:max-w-[240px] bg-slate-950 border border-slate-700/80 text-slate-200 rounded-xl pl-3 pr-8 py-1.5 focus:outline-none focus:border-emerald-500"
              >
                {TRANSLATION_EDITIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.language} - {t.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Typography Customizer Button */}
            <button
              onClick={() => setIsTypographyModalOpen(true)}
              className="flex items-center justify-between sm:justify-start gap-1.5 min-h-10 px-3 py-1.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 font-semibold transition shadow-sm max-w-full"
              title="Change Arabic Calligraphy Font, Script, and Text Size"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Type className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">
                  Arabic Style: <strong className="text-white">{activeFont.name}</strong>
                </span>
              </span>
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono shrink-0">
                {FONT_SIZE_MAP[arabicFontSize].previewPx}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Full-Text Verse Search Results OR Surah List Grid */}
      {searchMode === "verses" ? (
        <div className="space-y-3">
          {!searchQuery.trim() ? (
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 text-center space-y-2">
              <Search className="w-6 h-6 text-emerald-400 mx-auto" />
              <p className="text-sm font-semibold text-white">
                Search Across Quran Verses (Online &amp; Offline)
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Type an English phrase (like &quot;Merciful&quot; or &quot;patience&quot;), an Arabic word without vowels, or a verse reference like <strong className="text-emerald-300">2:255</strong>. Works automatically across your cached Surahs even offline.
              </p>
            </div>
          ) : isSearchingVerses && verseSearchResults.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 flex items-center justify-center gap-2 text-xs text-emerald-300">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Searching Quran verses...</span>
            </div>
          ) : verseSearchResults.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 text-center space-y-1.5">
              <p className="text-sm font-semibold text-white">
                No matching verses found for &quot;{searchQuery.trim()}&quot;
              </p>
              <p className="text-xs text-slate-400">
                Try a shorter keyword or download all 114 Surahs in Reader Settings for complete offline search.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-300">
                <span className="flex items-center gap-2">
                  <span>
                    Found <strong className="text-white">{verseSearchResults.length}</strong>{" "}
                    matching verse{verseSearchResults.length === 1 ? "" : "s"}
                  </span>
                  {isSearchingVerses && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Checking online...
                    </span>
                  )}
                </span>
                {verseSearchMeta && (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-[11px] text-emerald-300">
                    {verseSearchMeta.mode === "hybrid"
                      ? `Online + ${verseSearchMeta.localSurahCount} Offline Surahs`
                      : verseSearchMeta.mode === "reference"
                      ? "Direct Verse Jump"
                      : `Offline Local Index (${verseSearchMeta.localSurahCount} Surahs)`}
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                {verseSearchResults.map((hit) => (
                  <button
                    key={`${hit.surahNumber}:${hit.ayahNumber}`}
                    onClick={() => openSurahAtAyah(hit.surahNumber, hit.ayahNumber)}
                    className="w-full text-left rounded-2xl bg-slate-900/80 hover:bg-emerald-950/40 border border-slate-800 hover:border-emerald-500/50 p-4 space-y-2 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold shrink-0">
                          {hit.surahNumber}:{hit.ayahNumber}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          Surah {hit.surahName}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 uppercase shrink-0">
                          {hit.source}
                        </span>
                      </div>
                      <span className="font-arabic text-base text-emerald-400 shrink-0">
                        {hit.surahArabic}
                      </span>
                    </div>
                    {hit.textArabic && (
                      <p dir="rtl" className="font-arabic text-lg text-white text-right leading-loose">
                        {stripTajweedTags(hit.textArabic)}
                      </p>
                    )}
                    <p className="text-xs text-slate-300 leading-relaxed">{hit.textEnglish}</p>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredSurahs.map((surah) => {
          const isOfflineCached = isSurahTextCached(
            surah.number,
            selectedScriptType,
            selectedTranslationId
          );
          const isLastRead = lastReadPos.surah === surah.number;

          const activeJuzEntry = selectedJuzFilter > 0 ? JUZ_DATA[selectedJuzFilter - 1] : null;
          const juzTargetAyah =
            activeJuzEntry && activeJuzEntry.startSurah === surah.number
              ? activeJuzEntry.startAyah
              : undefined;

          return (
            <div
              key={surah.number}
              onClick={() => openSurahAtAyah(surah.number, juzTargetAyah)}
              className="group cursor-pointer rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800/80 hover:border-emerald-500/50 p-4 transition-all active:scale-[0.99] hover:shadow-lg hover:shadow-emerald-950/30 flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                {/* Surah Number Icon */}
                <div className="w-10 h-10 rounded-xl bg-slate-800 group-hover:bg-emerald-500/15 border border-slate-700/60 group-hover:border-emerald-500/30 flex items-center justify-center font-mono font-bold text-sm text-slate-300 group-hover:text-emerald-400 transition">
                  {surah.number}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="font-semibold text-white group-hover:text-emerald-300 transition text-sm">
                      {surah.transliteration}
                    </h3>
                    {isOfflineCached && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-medium">
                        Offline Text
                      </span>
                    )}
                    {cachedSurahsMap[surah.number] && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-teal-500/20 border border-teal-500/40 text-teal-300 font-medium flex items-center gap-0.5">
                        <CheckCircle2 className="w-2.5 h-2.5 text-teal-400" />
                        Audio Saved
                      </span>
                    )}
                    {isLastRead && (
                      <Bookmark className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    {surah.translation} • {surah.totalAyahs} ayahs • Juz {surah.juz}
                  </p>
                </div>
              </div>

              {/* Arabic Name */}
              <div className="text-right">
                <span className="font-arabic text-xl font-bold text-slate-300 group-hover:text-emerald-400 transition">
                  {surah.name}
                </span>
                <span className="block text-[11px] text-slate-400 uppercase tracking-wider">
                  {surah.type}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Full Surah Reader Modal with Slim Mobile Header, Mushaf/Tajweed View & Bottom-Sheet Controls */}
      {selectedSurahNumber !== null && !isReaderMinimized && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col overflow-x-hidden max-w-full">
          <QuranToolbar
            surahDetail={surahDetail}
            isPlaying={isPlaying}
            isUpdatingEdition={isUpdatingSameSurah}
            readingMode={readingMode}
            selectedScriptType={selectedScriptType}
            isHifdhBlurMode={isHifdhBlurMode}
            rangeLoopEnabled={rangeLoopEnabled}
            rangeStartAyah={rangeStartAyah}
            rangeEndAyah={rangeEndAyah}
            autoScrollPace={autoScrollPace}
            onMinimize={minimizeReader}
            onClose={closeReader}
            onAdvanceSurah={advanceToNextSurah}
            onChangeReadingMode={handleReadingModeChange}
            onToggleTajweed={() =>
              handleScriptChange(
                selectedScriptType === "quran-tajweed" ? "quran-uthmani" : "quran-tajweed"
              )
            }
            onToggleHifdh={() => {
              setIsHifdhBlurMode((prev) => !prev);
              setRevealedAyahs({});
            }}
            onCycleAutoScrollPace={handleCycleAutoScrollPace}
            onOpenOptions={() => setIsTypographyModalOpen(true)}
          />

          {/* Reader Content Area with Smooth Auto-Scrolling */}
          <div
            ref={readerScrollRef}
            className="flex-1 sheet-scroll overflow-x-hidden min-w-0 px-3.5 sm:px-4 py-5 max-w-4xl mx-auto w-full space-y-5 pb-28"
          >
            {selectedScriptType === "quran-tajweed" && <TajweedLegendBar />}

            {isLoading && !isUpdatingSameSurah ? (
              <div className="space-y-4 py-4" aria-live="polite" aria-busy="true">
                <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-6 space-y-3 animate-pulse">
                  <div className="h-6 w-40 bg-slate-800 rounded-lg mx-auto" />
                  <div className="h-4 w-56 bg-slate-800/80 rounded-lg mx-auto" />
                </div>
                {[1, 2, 3].map((sk) => (
                  <div
                    key={sk}
                    className="rounded-2xl bg-slate-900/50 border border-slate-800/70 p-5 space-y-3 animate-pulse"
                  >
                    <div className="h-7 w-3/4 bg-slate-800 rounded-lg ml-auto" />
                    <div className="h-4 w-5/6 bg-slate-800/70 rounded-lg" />
                  </div>
                ))}
              </div>
            ) : surahDetail ? (
              <>
                {/* Surah Header Card */}
                <div className="rounded-3xl bg-gradient-to-b from-emerald-950/60 to-slate-900 border border-emerald-800/40 p-5 sm:p-6 text-center space-y-3 shadow-xl">
                  <h3 className="text-2xl font-bold text-white">
                    {surahDetail.transliteration}
                  </h3>
                  <p className="text-sm text-emerald-300">
                    {surahDetail.translation} • {surahDetail.type} ({surahDetail.totalAyahs} Ayahs)
                  </p>
                  <p className="text-xs text-slate-300">
                    Qari: <strong className="text-white">{activeReciter.name}</strong> • Translation:{" "}
                    <strong className="text-white">
                      {activeTranslation.language} ({activeTranslation.name})
                    </strong>
                  </p>

                  {/* Opening Bismillah Card (Surahs 2-114, except Surah 1 Al-Fatihah and Surah 9 At-Tawbah) */}
                  {surahDetail.number !== 9 && surahDetail.number !== 1 && (
                    <div
                      id="ayah-0"
                      onClick={() => {
                        if (isPlaying && activeAyahNumber !== 0) {
                          playSynchronizedAyah(0, true);
                        } else if (!isPlaying && activeAyahNumber !== 0) {
                          setActiveAyahNumber(0);
                        }
                      }}
                      className={`pt-4 pb-3 px-4 sm:px-5 rounded-2xl border transition-all duration-300 cursor-pointer ${
                        loopingAyahNumber === 0
                          ? "bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/60 border-amber-500/70 ring-2 ring-amber-500/50 shadow-2xl shadow-amber-950/80"
                          : activeAyahNumber === 0
                          ? "bg-gradient-to-r from-emerald-950/80 via-slate-900 to-emerald-950/80 border-emerald-400 ring-2 ring-emerald-500/60 shadow-2xl shadow-emerald-950/90"
                          : "bg-slate-900/50 border-emerald-900/40 hover:border-emerald-700/60 hover:bg-slate-900/70"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-emerald-900/40">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition ${
                              loopingAyahNumber === 0
                                ? "bg-amber-500 text-slate-950 border-amber-400"
                                : activeAyahNumber === 0
                                ? "bg-emerald-500 text-slate-950 border-emerald-400"
                                : "bg-slate-800 text-emerald-300 border-slate-700"
                            }`}
                          >
                            Opening • بداية
                          </span>

                          {loopingAyahNumber === 0 ? (
                            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-semibold animate-pulse">
                              <Repeat1 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                              <span>Repeating</span>
                            </div>
                          ) : activeAyahNumber === 0 && isPlaying ? (
                            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                              <span className="flex items-end gap-0.5 h-3">
                                <span className="w-0.5 h-2 bg-emerald-400 animate-eq-1" />
                                <span className="w-0.5 h-3 bg-emerald-400 animate-eq-2" />
                                <span className="w-0.5 h-1.5 bg-emerald-400 animate-eq-3" />
                              </span>
                              <span>Reciting Bismillah</span>
                            </div>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleLoopAyah(0);
                            }}
                            className={`min-h-11 min-w-11 px-3 py-1.5 rounded-xl border text-xs transition flex items-center justify-center gap-1.5 ${
                              loopingAyahNumber === 0
                                ? "bg-amber-500 text-slate-950 border-amber-400 font-bold"
                                : "bg-slate-800/80 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-amber-300"
                            }`}
                            title={
                              loopingAyahNumber === 0
                                ? "Stop repeating Bismillah"
                                : "Repeat Bismillah until stopped"
                            }
                            aria-label="Repeat Bismillah"
                          >
                            <Repeat1 className={`w-4 h-4 ${loopingAyahNumber === 0 ? "animate-spin" : ""}`} />
                            <span className="hidden sm:inline text-xs">Repeat</span>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (activeAyahNumber === 0 && isPlaying) {
                                togglePlayPause();
                              } else {
                                playSynchronizedAyah(0, true);
                              }
                            }}
                            className={`min-h-11 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                              activeAyahNumber === 0 && isPlaying
                                ? "bg-rose-600 hover:bg-rose-500 text-white border-rose-500"
                                : "bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-600"
                            }`}
                            title={activeAyahNumber === 0 && isPlaying ? "Pause Bismillah" : "Listen to Bismillah"}
                          >
                            {activeAyahNumber === 0 && isAudioLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : activeAyahNumber === 0 && isPlaying ? (
                              <Pause className="w-3.5 h-3.5 fill-white" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                            )}
                            <span className="text-xs">
                              {activeAyahNumber === 0 && isPlaying ? "Pause" : "Listen"}
                            </span>
                          </button>
                        </div>
                      </div>

                      <p
                        dir="rtl"
                        className={`${activeFont.fontFamilyClass} ${FONT_SIZE_MAP[arabicFontSize].arabic} text-emerald-300 font-bold text-center leading-relaxed`}
                      >
                        {selectedScriptType === "quran-tajweed"
                          ? renderTajweedText("بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ [h:3[ٱ][l[ل]رَّح[p[ِي]مِ")
                          : selectedScriptType === "quran-uthmani"
                          ? "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ"
                          : "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"}
                      </p>
                      <p className="text-xs text-slate-300 text-center mt-1">
                        In the Name of Allah, the Entirely Merciful, the Especially Merciful
                      </p>
                    </div>
                  )}
                </div>

                {readingMode === "mushaf" ? (
                  <QuranMushafView
                    surahDetail={surahDetail}
                    fontFamilyClass={activeFont.fontFamilyClass}
                    arabicSizeClass={FONT_SIZE_MAP[arabicFontSize].arabic}
                    selectedScriptType={selectedScriptType}
                    activeAyahNumber={activeAyahNumber}
                    isHifdhBlurMode={isHifdhBlurMode}
                    revealedAyahs={revealedAyahs}
                    showTransliteration={showTransliteration}
                    translationName={activeTranslation.name}
                    isBookmarked={isAyahBookmarked(surahDetail.number, Math.max(1, activeAyahNumber))}
                    openTafsirAyah={openTafsirAyah}
                    selectedTafsirEdition={selectedTafsirEdition}
                    activeNoteText={
                      verseNotes[getNoteKey(surahDetail.number, Math.max(1, activeAyahNumber))]
                        ?.text || ""
                    }
                    tafsirEntry={
                      tafsirDataMap[
                        `${selectedTafsirEdition}:${surahDetail.number}:${Math.max(1, activeAyahNumber)}`
                      ]
                    }
                    onSelectVerse={handleSelectVerse}
                    onToggleBookmark={handleBookmarkFromView}
                    onToggleTafsir={handleToggleTafsir}
                    onChangeTafsirEdition={handleChangeTafsirEdition}
                    onCloseTafsir={handleCloseTafsir}
                    onSaveNote={handleSaveVerseNote}
                  />
                ) : (
                  <div className="space-y-4">
                    {surahDetail.ayahs.map((ayah, idx) => {
                      const isEmphasized = activeAyahNumber === ayah.numberInSurah;
                      const madaniPage = getAyahMadaniPage(surahDetail.number, ayah);
                      const prevPage =
                        idx > 0
                          ? getAyahMadaniPage(surahDetail.number, surahDetail.ayahs[idx - 1])
                          : null;
                      const showPageDivider =
                        madaniPage !== null && (idx === 0 || madaniPage !== prevPage);
                      return (
                        <QuranVerseCard
                          key={ayah.numberInSurah}
                          surahNumber={surahDetail.number}
                          surahTransliteration={surahDetail.transliteration}
                          ayah={ayah}
                          madaniPage={madaniPage}
                          showPageDivider={showPageDivider}
                          fontFamilyClass={activeFont.fontFamilyClass}
                          arabicSizeClass={FONT_SIZE_MAP[arabicFontSize].arabic}
                          isTajweed={selectedScriptType === "quran-tajweed"}
                          isEmphasized={isEmphasized}
                          isAudioActive={isEmphasized && isPlaying}
                          isAudioLoading={isAudioLoading}
                          isFullSurahMode={isFullSurahMode}
                          isLoopingThisAyah={loopingAyahNumber === ayah.numberInSurah}
                          isBookmarked={isAyahBookmarked(surahDetail.number, ayah.numberInSurah)}
                          isBlurred={isHifdhBlurMode && !revealedAyahs[ayah.numberInSurah]}
                          isCopied={copiedAyahNum === ayah.numberInSurah}
                          isTafsirOpen={openTafsirAyah === ayah.numberInSurah}
                          showTransliteration={showTransliteration}
                          isWordByWordEnabled={isWordByWordEnabled}
                          wordByWordItems={currentSurahWords?.[ayah.numberInSurah]}
                          isLoadingWordByWord={isLoadingCurrentWbw}
                          noteText={
                            verseNotes[getNoteKey(surahDetail.number, ayah.numberInSurah)]?.text ||
                            ""
                          }
                          hifzCurrentLoop={hifzCurrentLoop}
                          hifzRepeatTarget={hifzRepeatTarget}
                          selectedTafsirEdition={selectedTafsirEdition}
                          tafsirEntry={
                            tafsirDataMap[
                              `${selectedTafsirEdition}:${surahDetail.number}:${ayah.numberInSurah}`
                            ]
                          }
                          onSelectCard={handleSelectVerse}
                          onToggleBookmark={handleBookmarkFromView}
                          onCopyAyah={handleCopyAyah}
                          onToggleTafsir={handleToggleTafsir}
                          onChangeTafsirEdition={handleChangeTafsirEdition}
                          onCloseTafsir={handleCloseTafsir}
                          onSaveNote={handleSaveVerseNote}
                          onPlayWordAudio={handlePlayWordAudio}
                          onToggleLoop={handleToggleLoopAyah}
                          onCycleRepeatTarget={handleCycleRepeatTarget}
                          onOpenCardStudio={onOpenCardStudio}
                          onPlayOrPauseAyah={handlePlayOrPauseAyahCard}
                        />
                      );
                    })}
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Docked Synchronized Audio Player Bar */}
          {surahDetail && (
            <QuranAudioBar
              surahDetail={surahDetail}
              isPlaying={isPlaying}
              isAudioLoading={isAudioLoading}
              activeAyahNumber={activeAyahNumber}
              loopingAyahNumber={loopingAyahNumber}
              isSurahAudioDownloaded={isSurahAudioDownloaded}
              isFullSurahMode={isFullSurahMode}
              selectedReciterId={selectedReciterId}
              audioProgress={audioProgress}
              isContinuousPlay={isContinuousPlay}
              isAutoScrollEnabled={isAutoScrollEnabled}
              playbackSpeed={playbackSpeed}
              surahTransitionNotice={surahTransitionNotice}
              reciterChangeNotice={reciterChangeNotice}
              onCancelLoop={() => {
                setLoopingAyahNumber(null);
                loopingAyahNumberRef.current = null;
              }}
              onChangeReciter={handleReciterChange}
              onPrevAyah={playPreviousAyah}
              onTogglePlayPause={togglePlayPause}
              onNextAyah={playNextAyah}
              onSeekAudio={handleSeekAudio}
              onToggleContinuousPlay={toggleContinuousPlay}
              onToggleAutoScroll={() => setIsAutoScrollEnabled((prev) => !prev)}
              onChangeSpeed={handleSpeedChange}
              sleepTimer={sleepTimer}
            />
          )}
        </div>
      )}

      {/* Unified Mobile Bottom Sheet for Reader, Script/Tajweed, Qari, Offline Audio & Hifdh */}
      <ReaderSettingsSheet
        isOpen={isTypographyModalOpen}
        onClose={() => setIsTypographyModalOpen(false)}
        hasOpenSurah={Boolean(surahDetail)}
        totalAyahs={surahDetail?.totalAyahs || 286}
        readingMode={readingMode}
        onChangeReadingMode={handleReadingModeChange}
        showTransliteration={showTransliteration}
        onToggleTransliteration={handleToggleTransliteration}
        isWordByWordEnabled={isWordByWordEnabled}
        onToggleWordByWord={handleToggleWordByWord}
        autoScrollPace={autoScrollPace}
        onChangeAutoScrollPace={handleChangeAutoScrollPace}
        selectedFontId={selectedFontId}
        onChangeFont={handleFontChange}
        selectedScriptType={selectedScriptType}
        onChangeScript={handleScriptChange}
        arabicFontSize={arabicFontSize}
        onChangeFontSize={handleFontSizeChange}
        selectedReciterId={selectedReciterId}
        onChangeReciter={handleReciterChange}
        selectedTranslationId={selectedTranslationId}
        onChangeTranslation={handleTranslationChange}
        playbackSpeed={playbackSpeed}
        onChangeSpeed={handleSpeedChange}
        isContinuousPlay={isContinuousPlay}
        onToggleContinuousPlay={toggleContinuousPlay}
        isAutoScrollEnabled={isAutoScrollEnabled}
        onToggleAutoScroll={() => setIsAutoScrollEnabled(!isAutoScrollEnabled)}
        isDownloadingAudio={isDownloadingAudio}
        downloadPercentage={downloadProgress.percentage}
        isSurahAudioDownloaded={isSurahAudioDownloaded}
        onDownloadSurahAudio={handleDownloadSurahAudio}
        onDeleteSurahAudio={handleDeleteSurahAudio}
        onStorageChanged={() => setStorageRefreshTick((t) => t + 1)}
        isHifdhBlurMode={isHifdhBlurMode}
        onToggleHifdhBlur={() => {
          setIsHifdhBlurMode(!isHifdhBlurMode);
          setRevealedAyahs({});
        }}
        rangeLoopEnabled={rangeLoopEnabled}
        onToggleRangeLoop={setRangeLoopEnabled}
        rangeStartAyah={rangeStartAyah}
        rangeEndAyah={rangeEndAyah}
        onChangeRangeStart={setRangeStartAyah}
        onChangeRangeEnd={setRangeEndAyah}
        onStartRangePlayback={() => {
          if (surahDetail) {
            playSynchronizedAyah(rangeStartAyah, true);
          }
        }}
        hifzRepeatTarget={hifzRepeatTarget}
        onChangeHifzRepeatTarget={setHifzRepeatTarget}
        hifzDelaySeconds={hifzDelaySeconds}
        onChangeHifzDelaySeconds={handleChangeHifzDelaySeconds}
      />
    </div>
  );
};
