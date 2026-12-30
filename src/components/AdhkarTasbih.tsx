"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  ADHKAR_CATEGORIES,
  HISN_DAILY_CATEGORIES,
  HISN_CHAPTER_TOTAL,
  HISN_LIBRARY_TOTAL,
  type AdhkarCategoryId,
} from "@/data/adhkarData";
import { getAyahAudioUrl, RECITERS } from "@/data/quranData";
import {
  getSheikhSessionTrackForCategory,
  isHumanSheikhVoiceId,
} from "@/data/adhkarAudioMap";
import { HisnLibrary } from "@/components/HisnLibrary";
import {
  cacheAudioUrl,
  isAudioUrlCached,
} from "@/utils/audioCache";
import {
  areHisnClipsCached,
  cacheHisnClipsOffline,
  createAdhkarAudioController,
  playHisnSupplicationByVoice,
  playMp3WithFailover,
  previewAdhkarVoiceSample,
  type AdhkarAudioController,
} from "@/utils/adhkarVoicePlayback";
import {
  ADHKAR_VOICE_GROUPS,
  ADHKAR_VOICE_STORAGE_KEY,
  cacheNativeSheikhAlarmAudio,
  DEFAULT_ADHKAR_VOICE_ID,
  extractDeviceVoiceName,
  getAdhkarVoiceProfile,
  isAndroidNativePlatform,
  listAvailableAdhkarDeviceVoices,
  normalizeAdhkarVoiceId,
  openNativeTtsVoiceInstaller,
  speakAdhkarTextAloud,
  stopAdhkarTextSpeech,
  type DiscoveredDeviceVoice,
} from "@/utils/notifications";
import type { AdhkarVoiceId, DhikrItem, CustomTasbihPreset } from "@/types";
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
  Square,
  Plus,
  Trash2,
  BookOpen,
  Play,
  Download,
  Check,
  Headphones,
} from "lucide-react";

type AdhkarTab = AdhkarCategoryId | "tasbih" | "library";

const PRIMARY_TABS: { id: AdhkarTab; label: string; arabic: string }[] = [
  { id: "morning", label: "Morning", arabic: "الصباح" },
  { id: "evening", label: "Evening", arabic: "المساء" },
  { id: "after-salah", label: "After Salah", arabic: "الصلاة" },
  { id: "sleep", label: "Before Sleep", arabic: "النوم" },
  { id: "library", label: "Library", arabic: "الحصن" },
  { id: "tasbih", label: "Tasbih", arabic: "المسبحة" },
];

const BUILT_IN_TASBIH_PRESETS: CustomTasbihPreset[] = [
  { id: "subhanallah", label: "Subhanallah", arabic: "سُبْحَانَ اللَّهِ", target: 33 },
  { id: "alhamdulillah", label: "Alhamdulillah", arabic: "الْحَمْدُ لِلَّهِ", target: 33 },
  { id: "allahuakbar", label: "Allahu Akbar", arabic: "اللَّهُ أَكْبَرُ", target: 33 },
  { id: "astaghfirullah", label: "Astaghfirullah", arabic: "أَسْتَغْفِرُ اللَّهَ", target: 100 },
  { id: "tahlil", label: "La ilaha illallah", arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ", target: 100 },
  { id: "salawat", label: "Salawat on Prophet", arabic: "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ", target: 100 },
];

const CUSTOM_TASBIH_STORAGE_KEY = "noor_custom_tasbih_v1";

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getSmartDefaultAdhkarTab(hour: number): AdhkarCategoryId {
  if (hour >= 4 && hour <= 12) return "morning";
  if (hour >= 15 && hour <= 20) return "evening";
  if (hour >= 21 || hour <= 3) return "sleep";
  return "after-salah";
}

export const AdhkarTasbih: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdhkarTab>(() => {
    if (typeof window !== "undefined") {
      return getSmartDefaultAdhkarTab(new Date().getHours());
    }
    return "morning";
  });
  const [viewMode, setViewMode] = useState<"deck" | "list">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("noor_adhkar_view_mode") as "deck" | "list") || "deck";
    }
    return "deck";
  });
  const [deckIndex, setDeckIndex] = useState(0);
  const [isEyesFreeOpen, setIsEyesFreeOpen] = useState(false);

  // Hybrid Audio & Read-Aloud state (EveryAyah Qari for Quranic Adhkar, Native Android/Web TTS for Duas)
  const [adhkarVoiceMode, setAdhkarVoiceMode] = useState<"silent" | "aloud">(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("noor_adhkar_voice_mode") === "aloud" ? "aloud" : "silent";
    }
    return "silent";
  });
  const [adhkarVoicePreset, setAdhkarVoicePreset] = useState<AdhkarVoiceId>(() => {
    if (typeof window !== "undefined") {
      return normalizeAdhkarVoiceId(localStorage.getItem(ADHKAR_VOICE_STORAGE_KEY));
    }
    return DEFAULT_ADHKAR_VOICE_ID;
  });
  const [adhkarQariId, setAdhkarQariId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return (
        localStorage.getItem("noor_adhkar_qari") ||
        localStorage.getItem("noor_reciter") ||
        "alafasy"
      );
    }
    return "alafasy";
  });
  const adhkarVoicePresetRef = useRef<AdhkarVoiceId>(adhkarVoicePreset);
  const adhkarQariIdRef = useRef<string>(adhkarQariId);
  const [playingDhikrId, setPlayingDhikrId] = useState<string | null>(null);
  const [isReadingAll, setIsReadingAll] = useState<boolean>(false);
  const [isPreviewingVoice, setIsPreviewingVoice] = useState<boolean>(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [deviceVoices, setDeviceVoices] = useState<DiscoveredDeviceVoice[]>([]);
  const [savedOfflineKeys, setSavedOfflineKeys] = useState<Record<string, boolean>>({});
  const [offlineSaveProgress, setOfflineSaveProgress] = useState<string | null>(null);
  const dhikrAudioRef = useRef<HTMLAudioElement | null>(null);
  const sharedAudioCtrlRef = useRef<AdhkarAudioController | null>(null);
  const activeBlobUrlsRef = useRef<string[]>([]);
  const playbackRunIdRef = useRef<number>(0);

  // Swipe gesture state for Focus Deck
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const audioCtxRef = useRef<AudioContext | null>(null);
  const pointerHandledRef = useRef<boolean>(false);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Custom Tasbih Presets
  const [customPresets, setCustomPresets] = useState<CustomTasbihPreset[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(CUSTOM_TASBIH_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        return [];
      }
    }
    return [];
  });
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customLabel, setCustomLabel] = useState("");
  const [customArabic, setCustomArabic] = useState("");
  const [customTarget, setCustomTarget] = useState<number>(33);

  const allTasbihPresets = useMemo(
    () => [...BUILT_IN_TASBIH_PRESETS, ...customPresets],
    [customPresets]
  );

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
      localStorage.setItem(CUSTOM_TASBIH_STORAGE_KEY, JSON.stringify(customPresets));
    }
  }, [customPresets]);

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

  const stopDhikrAudio = useCallback(() => {
    playbackRunIdRef.current += 1;
    if (sharedAudioCtrlRef.current) {
      sharedAudioCtrlRef.current.stop();
      sharedAudioCtrlRef.current = null;
    }
    if (dhikrAudioRef.current) {
      dhikrAudioRef.current.pause();
      dhikrAudioRef.current.onended = null;
      dhikrAudioRef.current.onerror = null;
      dhikrAudioRef.current = null;
    }
    for (const blobUrl of activeBlobUrlsRef.current) {
      URL.revokeObjectURL(blobUrl);
    }
    activeBlobUrlsRef.current = [];
    void stopAdhkarTextSpeech();
    setPlayingDhikrId(null);
    setIsReadingAll(false);
    setIsPreviewingVoice(false);
  }, []);

  // Discover distinct voices installed on this Android phone, iPhone, or browser
  useEffect(() => {
    let cancelled = false;
    void listAvailableAdhkarDeviceVoices().then((list) => {
      if (!cancelled) setDeviceVoices(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectTab = (nextTab: AdhkarTab) => {
    setActiveTab(nextTab);
    setDeckIndex(0);
    stopDhikrAudio();
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopDhikrAudio();
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, [stopDhikrAudio]);

  useEffect(() => {
    if (!audioNotice) return;
    const timer = setTimeout(() => setAudioNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [audioNotice]);

  useEffect(() => {
    if (!isEyesFreeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsEyesFreeOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isEyesFreeOpen]);

  const handleToggleViewMode = (nextMode: "deck" | "list") => {
    setViewMode(nextMode);
    setDeckIndex(0);
    stopDhikrAudio();
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_adhkar_view_mode", nextMode);
    }
  };

  // Plays one Dhikr item aloud across Human Studio Sheikh voices, EveryAyah Qari reciters,
  // Bilingual Arabic+English mode, and distinct Neural/Device speakers.
  const playDhikrItemWithRunId = useCallback(
    async (dhikr: DhikrItem, runId: number): Promise<boolean> => {
      if (playbackRunIdRef.current !== runId) return false;
      setPlayingDhikrId(dhikr.id);
      setAudioNotice(null);

      const chosenVoice = adhkarVoicePresetRef.current;
      const customDevice = extractDeviceVoiceName(chosenVoice);
      const profile = getAdhkarVoiceProfile(chosenVoice);
      const englishFallback = `${dhikr.title}. ${
        dhikr.transliteration ? `${dhikr.transliteration}. ` : ""
      }${dhikr.translation}`;

      const ctrl = createAdhkarAudioController();
      sharedAudioCtrlRef.current = ctrl;

      // 1. Pure English Meaning narrator -> read transliteration & meaning directly
      if (!customDevice && profile.langMode === "en") {
        const res = await speakAdhkarTextAloud({
          arabic: dhikr.arabic,
          fallbackText: englishFallback,
          voiceId: chosenVoice,
        });
        if (playbackRunIdRef.current !== runId) return false;
        if (res.error) setAudioNotice(res.error);
        return res.completed;
      }

      // 2. Quranic Adhkar verse (when not explicitly choosing Hisn Studio per-card Sheikh or custom TTS speaker)
      const useQariForVerse =
        Boolean(dhikr.quranAudioRef && dhikr.quranAudioRef.length > 0) &&
        !customDevice &&
        chosenVoice !== "hisn_studio";

      if (useQariForVerse && dhikr.quranAudioRef) {
        const savedReciter = profile.preferredQariId || adhkarQariIdRef.current || "alafasy";
        const refs = dhikr.quranAudioRef;
        let allAyahsOk = true;

        for (let idx = 0; idx < refs.length; idx++) {
          if (playbackRunIdRef.current !== runId || ctrl.cancelled) return false;
          const ref = refs[idx];
          const remoteUrl = getAyahAudioUrl(ref.surah, ref.ayah, savedReciter);
          const played = await playMp3WithFailover([remoteUrl], ctrl);
          if (playbackRunIdRef.current !== runId || played === "stopped") {
            return false;
          }
          if (played === "fallback") {
            allAyahsOk = false;
            break;
          }
        }

        if (allAyahsOk) {
          if (profile.isBilingual && englishFallback.trim()) {
            const enRes = await speakAdhkarTextAloud({
              arabic: "",
              fallbackText: englishFallback,
              voiceId: "en_male",
            });
            if (playbackRunIdRef.current !== runId) return false;
            return enRes.completed;
          }
          return true;
        }
      }

      // 3. Prophetic Duas (and Hisn Studio / Bilingual / Distinct Neural / Device Voices)
      const res = await playHisnSupplicationByVoice({
        hisnAudioId: dhikr.hisnAudioId,
        arabic: dhikr.arabic,
        englishFallback,
        voiceId: chosenVoice,
        ctrl,
      });
      if (playbackRunIdRef.current !== runId) return false;
      if (res.error) setAudioNotice(res.error);
      return res.completed;
    },
    []
  );

  const startSingleDhikrPlayback = useCallback(
    async (dhikr: DhikrItem) => {
      stopDhikrAudio();
      const runId = playbackRunIdRef.current;
      await playDhikrItemWithRunId(dhikr, runId);
      if (playbackRunIdRef.current === runId) {
        setPlayingDhikrId(null);
      }
    },
    [playDhikrItemWithRunId, stopDhikrAudio]
  );

  const handleToggleDhikrAudio = async (dhikr: DhikrItem) => {
    if (playingDhikrId === dhikr.id) {
      stopDhikrAudio();
      return;
    }
    await startSingleDhikrPlayback(dhikr);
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
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + (isMilestone ? 0.09 : 0.045)
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (isMilestone ? 0.09 : 0.045));
    } catch {
      // Ignore if blocked before user gesture
    }
  };

  const activeCategory = useMemo(() => {
    if (activeTab === "tasbih" || activeTab === "library") return null;
    return ADHKAR_CATEGORIES.find((c) => c.id === activeTab) || ADHKAR_CATEGORIES[0];
  }, [activeTab]);

  const activeList: DhikrItem[] = useMemo(
    () => (activeCategory ? activeCategory.items : []),
    [activeCategory]
  );

  const sheikhSessionTrack = useMemo(
    () =>
      activeCategory
        ? getSheikhSessionTrackForCategory(adhkarVoicePreset, activeCategory.id)
        : null,
    [activeCategory, adhkarVoicePreset]
  );

  const categoryHisnIds = useMemo(
    () =>
      activeList
        .map((it) => it.hisnAudioId)
        .filter((id): id is number => typeof id === "number" && id > 0),
    [activeList]
  );

  const offlineVoiceKey = activeCategory ? `${activeCategory.id}:${adhkarVoicePreset}` : "";
  const isVoiceOfflineSaved = Boolean(offlineVoiceKey && savedOfflineKeys[offlineVoiceKey]);

  // Check whether the active voice's human audio for this category is already cached offline
  useEffect(() => {
    let cancelled = false;
    if (!activeCategory || !offlineVoiceKey) {
      return;
    }
    const key = offlineVoiceKey;
    if (adhkarVoicePreset === "hisn_studio" || adhkarVoicePreset === "bilingual") {
      void areHisnClipsCached(categoryHisnIds).then((cached) => {
        if (!cancelled) {
          setSavedOfflineKeys((prev) => (prev[key] === cached ? prev : { ...prev, [key]: cached }));
        }
      });
      return () => {
        cancelled = true;
      };
    }
    if (sheikhSessionTrack) {
      void isAudioUrlCached(sheikhSessionTrack.url).then((cached) => {
        if (!cancelled) {
          setSavedOfflineKeys((prev) => (prev[key] === cached ? prev : { ...prev, [key]: cached }));
        }
      });
      return () => {
        cancelled = true;
      };
    }
    return () => {
      cancelled = true;
    };
  }, [activeCategory, adhkarVoicePreset, categoryHisnIds, offlineVoiceKey, sheikhSessionTrack]);

  const handleChangeAdhkarVoicePreset = (nextPreset: AdhkarVoiceId) => {
    const normalized = normalizeAdhkarVoiceId(nextPreset);
    setAdhkarVoicePreset(normalized);
    adhkarVoicePresetRef.current = normalized;
    const profile = getAdhkarVoiceProfile(normalized);
    if (profile.preferredQariId) {
      setAdhkarQariId(profile.preferredQariId);
      adhkarQariIdRef.current = profile.preferredQariId;
      if (typeof window !== "undefined") {
        localStorage.setItem("noor_adhkar_qari", profile.preferredQariId);
      }
    }
    if (typeof window !== "undefined") {
      localStorage.setItem(ADHKAR_VOICE_STORAGE_KEY, normalized);
      try {
        const rawNotif = localStorage.getItem("noor_notifications");
        if (rawNotif) {
          const parsed = JSON.parse(rawNotif);
          localStorage.setItem(
            "noor_notifications",
            JSON.stringify({ ...parsed, adhkarVoice: normalized })
          );
          window.dispatchEvent(new Event("noor:notifications-updated"));
        }
      } catch {
        // Ignore malformed localStorage
      }
    }
    if (activeTab !== "library" && activeTab !== "tasbih" && (adhkarVoiceMode === "aloud" || playingDhikrId !== null)) {
      const targetIdx = Math.min(deckIndex, Math.max(0, activeList.length - 1));
      const currentItem = activeList[targetIdx];
      if (currentItem) {
        void startSingleDhikrPlayback(currentItem);
      }
    }
  };

  const handlePreviewSelectedVoice = async () => {
    if (isPreviewingVoice) {
      stopDhikrAudio();
      return;
    }
    stopDhikrAudio();
    const runId = playbackRunIdRef.current;
    const ctrl = createAdhkarAudioController();
    sharedAudioCtrlRef.current = ctrl;
    setIsPreviewingVoice(true);
    setAudioNotice(null);

    const catKey = activeCategory?.id || "morning";
    const res = await previewAdhkarVoiceSample(adhkarVoicePresetRef.current, catKey, ctrl);
    if (playbackRunIdRef.current === runId) {
      setIsPreviewingVoice(false);
      if (res.error) setAudioNotice(res.error);
    }
  };

  const handleToggleFullSheikhSession = async () => {
    if (!sheikhSessionTrack) return;
    if (playingDhikrId === "__sheikh_session__") {
      stopDhikrAudio();
      return;
    }
    stopDhikrAudio();
    const runId = playbackRunIdRef.current;
    const ctrl = createAdhkarAudioController();
    sharedAudioCtrlRef.current = ctrl;
    setPlayingDhikrId("__sheikh_session__");
    setAudioNotice(null);

    const res = await playMp3WithFailover([sheikhSessionTrack.url], ctrl);
    if (playbackRunIdRef.current === runId) {
      setPlayingDhikrId(null);
      if (res === "fallback") {
        setAudioNotice(
          "Could not stream this Sheikh offline yet. Connect once and tap Save Offline."
        );
      } else if (res === "ok" && offlineVoiceKey) {
        setSavedOfflineKeys((prev) => ({ ...prev, [offlineVoiceKey]: true }));
      }
    }
  };

  const handleSaveVoiceOffline = async () => {
    if (offlineSaveProgress) return;
    setAudioNotice(null);
    const targetKey = offlineVoiceKey;

    if (adhkarVoicePreset === "hisn_studio" || adhkarVoicePreset === "bilingual") {
      if (categoryHisnIds.length === 0) return;
      setOfflineSaveProgress(`0/${categoryHisnIds.length}`);
      const res = await cacheHisnClipsOffline(categoryHisnIds, (done, total) => {
        setOfflineSaveProgress(`${done}/${total}`);
      });
      if (isAndroidNativePlatform() && adhkarVoicePreset === "hisn_studio") {
        void cacheNativeSheikhAlarmAudio("hisn_studio");
      }
      setOfflineSaveProgress(null);
      if (res.cachedCount === res.total && res.total > 0 && targetKey) {
        setSavedOfflineKeys((prev) => ({ ...prev, [targetKey]: true }));
      } else {
        setAudioNotice(
          `Saved ${res.cachedCount} of ${res.total} clips. Check internet to finish remaining clips.`
        );
      }
      return;
    }

    if (sheikhSessionTrack) {
      setOfflineSaveProgress("Saving...");
      const webCached = await cacheAudioUrl(sheikhSessionTrack.url);
      if (isAndroidNativePlatform() && isHumanSheikhVoiceId(adhkarVoicePreset)) {
        await cacheNativeSheikhAlarmAudio(adhkarVoicePreset);
      }
      setOfflineSaveProgress(null);
      if (webCached && targetKey) {
        setSavedOfflineKeys((prev) => ({ ...prev, [targetKey]: true }));
      } else {
        setAudioNotice("Connect to the internet once to save this Sheikh for offline listening.");
      }
    }
  };

  const handleChangeAdhkarQari = (nextQariId: string) => {
    setAdhkarQariId(nextQariId);
    adhkarQariIdRef.current = nextQariId;
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_adhkar_qari", nextQariId);
    }
    if (adhkarVoiceMode === "aloud" || playingDhikrId !== null) {
      const targetIdx = Math.min(deckIndex, Math.max(0, activeList.length - 1));
      const currentItem = activeList[targetIdx];
      if (currentItem) {
        void startSingleDhikrPlayback(currentItem);
      }
    }
  };

  const adhkarAyahReciters = useMemo(
    () => RECITERS.filter((r) => r.playbackMode !== "full-surah"),
    []
  );

  const handleSelectVoiceMode = (mode: "silent" | "aloud") => {
    setAdhkarVoiceMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_adhkar_voice_mode", mode);
    }
    if (mode === "silent") {
      stopDhikrAudio();
      return;
    }
    const targetIdx = Math.min(deckIndex, Math.max(0, activeList.length - 1));
    const currentItem = activeList[targetIdx];
    if (currentItem) {
      void startSingleDhikrPlayback(currentItem);
    }
  };

  const renderVoiceSelectOptions = () => (
    <>
      {ADHKAR_VOICE_GROUPS.map((grp) => (
        <optgroup
          key={grp.id}
          label={grp.label}
          className="bg-slate-900 text-slate-300 font-semibold"
        >
          {grp.options.map((v) => (
            <option key={v.id} value={v.id} className="bg-slate-900 text-white">
              {v.label}
            </option>
          ))}
        </optgroup>
      ))}
      {deviceVoices.length > 0 && (
        <optgroup
          label="Installed Voices on This Device"
          className="bg-slate-900 text-slate-300 font-semibold"
        >
          {deviceVoices.map((dv) => (
            <option key={dv.id} value={dv.id} className="bg-slate-900 text-white">
              {dv.label}
            </option>
          ))}
        </optgroup>
      )}
    </>
  );

  const handleStartReadAllAloud = async () => {
    if (activeList.length === 0) return;
    setAdhkarVoiceMode("aloud");
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_adhkar_voice_mode", "aloud");
    }

    stopDhikrAudio();
    const runId = playbackRunIdRef.current;
    setIsReadingAll(true);

    // If a full-session Sheikh (other than card-by-card hisn_studio) is chosen and this category
    // has that Sheikh's complete continuous track, stream/play the Sheikh first!
    if (
      sheikhSessionTrack &&
      adhkarVoicePresetRef.current !== "hisn_studio" &&
      isHumanSheikhVoiceId(adhkarVoicePresetRef.current)
    ) {
      const ctrl = createAdhkarAudioController();
      sharedAudioCtrlRef.current = ctrl;
      setPlayingDhikrId("__sheikh_session__");
      const sheikhRes = await playMp3WithFailover([sheikhSessionTrack.url], ctrl);
      if (playbackRunIdRef.current !== runId || sheikhRes === "stopped") {
        return;
      }
      if (sheikhRes === "ok") {
        setPlayingDhikrId(null);
        setIsReadingAll(false);
        if (offlineVoiceKey) {
          setSavedOfflineKeys((prev) => ({ ...prev, [offlineVoiceKey]: true }));
        }
        return;
      }
    }

    const startIdx =
      viewMode === "deck" ? Math.min(deckIndex, Math.max(0, activeList.length - 1)) : 0;

    for (let idx = startIdx; idx < activeList.length; idx++) {
      if (playbackRunIdRef.current !== runId) break;
      const item = activeList[idx];
      if (!item) break;
      if (viewMode === "deck") {
        setDeckIndex(idx);
      } else {
        cardRefs.current[item.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      const completed = await playDhikrItemWithRunId(item, runId);
      if (!completed || playbackRunIdRef.current !== runId) {
        break;
      }
    }

    if (playbackRunIdRef.current === runId) {
      setPlayingDhikrId(null);
      setIsReadingAll(false);
    }
  };

  const moveDeck = (delta: number) => {
    const next = Math.max(0, Math.min(activeList.length - 1, deckIndex + delta));
    if (next === deckIndex) return;
    setDeckIndex(next);
    if (adhkarVoiceMode === "aloud" && activeList[next]) {
      void startSingleDhikrPlayback(activeList[next]);
    } else {
      stopDhikrAudio();
    }
  };

  // Horizontal swipe gestures on the Focus Deck card
  const handleDeckTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.changedTouches[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleDeckTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    const touch = e.changedTouches[0];
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0 && deckIndex < activeList.length - 1) {
        moveDeck(1);
      } else if (dx > 0 && deckIndex > 0) {
        moveDeck(-1);
      }
    }
  };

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

        if (autoAdvanceTimerRef.current) {
          clearTimeout(autoAdvanceTimerRef.current);
        }
        if (viewMode === "deck") {
          const targetNextIdx =
            nextIncompleteIdx !== -1
              ? nextIncompleteIdx
              : currentIndex < activeList.length - 1
                ? currentIndex + 1
                : -1;
          if (targetNextIdx !== -1) {
            autoAdvanceTimerRef.current = setTimeout(() => {
              setDeckIndex(targetNextIdx);
              if (adhkarVoiceMode === "aloud" && activeList[targetNextIdx]) {
                void startSingleDhikrPlayback(activeList[targetNextIdx]);
              } else {
                stopDhikrAudio();
              }
            }, 240);
          }
        } else if (nextIncompleteIdx !== -1) {
          const nextItem = activeList[nextIncompleteIdx];
          if (nextItem && cardRefs.current[nextItem.id]) {
            autoAdvanceTimerRef.current = setTimeout(() => {
              cardRefs.current[nextItem.id]?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              });
              if (adhkarVoiceMode === "aloud") {
                void startSingleDhikrPlayback(nextItem);
              }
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
    stopDhikrAudio();
  };

  const safePresetIndex = Math.min(selectedPresetIndex, Math.max(0, allTasbihPresets.length - 1));
  const currentPreset = allTasbihPresets[safePresetIndex] || BUILT_IN_TASBIH_PRESETS[0];
  const isCurrentPresetCustom = safePresetIndex >= BUILT_IN_TASBIH_PRESETS.length;
  const tasbihCount = presetCounts[currentPreset.id] || 0;
  const isGoalReached = tasbihCount > 0 && tasbihCount % currentPreset.target === 0;

  const handleCreateCustomPreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedLabel = customLabel.trim();
    if (!trimmedLabel) return;
    const safeTarget = Math.max(1, Math.min(10000, Math.round(Number(customTarget) || 33)));
    const newPreset: CustomTasbihPreset = {
      id: `custom-${Date.now()}`,
      label: trimmedLabel,
      arabic: customArabic.trim() || trimmedLabel,
      target: safeTarget,
    };
    const nextCustom = [...customPresets, newPreset];
    setCustomPresets(nextCustom);
    setSelectedPresetIndex(BUILT_IN_TASBIH_PRESETS.length + nextCustom.length - 1);
    setCustomLabel("");
    setCustomArabic("");
    setCustomTarget(33);
    setShowCustomForm(false);
  };

  const handleDeleteCurrentCustomPreset = () => {
    if (!isCurrentPresetCustom) return;
    const targetId = currentPreset.id;
    setCustomPresets((prev) => prev.filter((p) => p.id !== targetId));
    setSelectedPresetIndex(0);
  };

  // Instant Finger-Contact Tasbih Increment (zero release lag)
  const triggerTasbihIncrement = () => {
    const newCount = tasbihCount + 1;
    const hitTarget = newCount % currentPreset.target === 0;
    const hit33Milestone =
      newCount === 33 || newCount === 66 || newCount === 99 || newCount === 100;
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
    setTimeout(() => {
      pointerHandledRef.current = false;
    }, 350);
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
    <div className="space-y-3.5 sm:space-y-4">
      {/* Primary Category Pill Rail */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800">
        {PRIMARY_TABS.map((item) => {
          const isActive = activeTab === item.id;
          const tabCount =
            item.id === "library"
              ? HISN_LIBRARY_TOTAL
              : item.id === "tasbih"
              ? null
              : ADHKAR_CATEGORIES.find((c) => c.id === item.id)?.items.length ?? null;
          return (
            <button
              key={item.id}
              onClick={() => handleSelectTab(item.id)}
              className={`snap-start shrink-0 flex items-center gap-1.5 py-2 px-3.5 rounded-xl text-xs font-semibold active:scale-95 transition ${
                isActive
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-700/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span>{item.label}</span>
              <span className="font-arabic opacity-80">{item.arabic}</span>
              {tabCount !== null && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono leading-none ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-800 text-emerald-300/90"
                  }`}
                >
                  {tabCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Hisn al-Muslim Daily Situation Duas Strip (8 Authentic Categories) */}
      {activeTab !== "tasbih" && activeTab !== "library" && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400/90">
            <BookOpen className="w-3 h-3" />
            <span>Hisn:</span>
          </span>
          {HISN_DAILY_CATEGORIES.map((cat) => {
            const isActive = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleSelectTab(cat.id)}
                className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border active:scale-95 transition ${
                  isActive
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                    : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                <span>{cat.shortLabel}</span>
                <span className="font-arabic text-xs opacity-80">{cat.arabicTitle}</span>
                <span className="text-[10px] font-mono opacity-75">({cat.items.length})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content Area */}
      {activeTab === "library" ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 min-w-0 flex-1 text-xs">
              <span className="text-slate-400 font-semibold shrink-0">Library Voice:</span>
              <select
                aria-label="Select Hisn Library Voice"
                value={adhkarVoicePreset}
                onChange={(e) => handleChangeAdhkarVoicePreset(e.target.value as AdhkarVoiceId)}
                className="bg-slate-950/90 border border-slate-800 rounded-xl px-2.5 py-1.5 text-emerald-300 font-semibold focus:outline-none min-w-0 flex-1 cursor-pointer"
              >
                {renderVoiceSelectOptions()}
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                void handlePreviewSelectedVoice();
              }}
              aria-label="Preview Hisn Library Voice"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border active:scale-95 transition ${
                isPreviewingVoice
                  ? "bg-rose-600 border-rose-400 text-white"
                  : "bg-slate-950 border-emerald-500/40 text-emerald-300 hover:border-emerald-400"
              }`}
            >
              {isPreviewingVoice ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </>
              )}
            </button>
          </div>
          <HisnLibrary voiceId={adhkarVoicePreset} />
        </div>
      ) : activeTab === "tasbih" ? (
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

          {/* Preset Selector + Add Custom Dhikr */}
          <div className="space-y-2.5">
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {allTasbihPresets.map((preset, idx) => {
                const savedCount = presetCounts[preset.id] || 0;
                return (
                  <button
                    key={preset.id}
                    onClick={() => setSelectedPresetIndex(idx)}
                    className={`whitespace-nowrap px-3.5 py-1.5 rounded-xl text-xs font-medium border active:scale-95 transition ${
                      safePresetIndex === idx
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-300 font-semibold"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {preset.label} ({savedCount}/{preset.target})
                  </button>
                );
              })}

              <button
                onClick={() => setShowCustomForm((prev) => !prev)}
                className="whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-emerald-500/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 flex items-center gap-1 active:scale-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Custom Dhikr</span>
              </button>
            </div>

            {showCustomForm && (
              <form
                onSubmit={handleCreateCustomPreset}
                className="p-3.5 rounded-2xl bg-slate-900/90 border border-emerald-500/30 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Create Custom Dhikr Target</span>
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(false)}
                    aria-label="Close Custom Dhikr Form"
                    className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <input
                  type="text"
                  required
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Label (e.g., Hasbunallah wa Ni'mal Wakeel)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />

                <input
                  type="text"
                  dir="rtl"
                  value={customArabic}
                  onChange={(e) => setCustomArabic(e.target.value)}
                  placeholder="Optional Arabic text (حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 font-arabic focus:outline-none focus:border-emerald-500"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 mr-1">Target:</span>
                  {[33, 100, 313, 1000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCustomTarget(val)}
                      className={`px-2.5 py-1 rounded-lg font-mono font-bold border transition ${
                        customTarget === val
                          ? "bg-emerald-600 border-emerald-400 text-white"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={customTarget}
                    onChange={(e) => setCustomTarget(Number(e.target.value))}
                    aria-label="Custom target count"
                    className="w-20 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono text-center"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold active:scale-[0.98] transition"
                >
                  Save Custom Preset
                </button>
              </form>
            )}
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

            {/* Reset, Sound & Custom Delete Action Bar */}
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

              {isCurrentPresetCustom && (
                <button
                  onClick={handleDeleteCurrentCustomPreset}
                  className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 hover:bg-rose-900/50 active:scale-95 transition"
                  title="Delete Custom Preset"
                  aria-label="Delete Custom Preset"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Daily Adhkar Section: Focus Swipe Deck vs All-Cards List */
        <div className="space-y-4">
          {audioNotice && (
            <div className="px-3.5 py-2 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-2">
              <span>{audioNotice}</span>
              <button
                onClick={() => setAudioNotice(null)}
                aria-label="Dismiss audio notice"
                className="text-amber-300 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Category Progress, Layout Switcher & Daily Streak Bar */}
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-emerald-400">
                  {activeCategory?.shortLabel}: {completedCategoryCount} of {activeList.length}{" "}
                  ({categoryPercent}%)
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

            {/* Read-Aloud Options (Read Aloud vs Not Read Aloud) + Read All + Dedicated Stop Button */}
            <div className="pt-2 border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-300 mr-0.5">
                  {activeTab === "morning"
                    ? "Morning Adhkar Voice:"
                    : activeTab === "evening"
                      ? "Evening Adhkar Voice:"
                      : `${activeCategory?.shortLabel || "Adhkar"} Voice:`}
                </span>
                <div
                  role="radiogroup"
                  aria-label="Adhkar Read Aloud Option"
                  className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5 text-xs"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={adhkarVoiceMode === "silent"}
                    onClick={() => handleSelectVoiceMode("silent")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold transition ${
                      adhkarVoiceMode === "silent"
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Not Read Aloud</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={adhkarVoiceMode === "aloud"}
                    onClick={() => handleSelectVoiceMode("aloud")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold transition ${
                      adhkarVoiceMode === "aloud"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Read Aloud</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    void handleStartReadAllAloud();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border active:scale-95 transition ${
                    isReadingAll
                      ? "bg-emerald-600 border-emerald-400 text-white"
                      : "bg-slate-950 border-emerald-500/40 text-emerald-300 hover:border-emerald-400 hover:text-white"
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{isReadingAll ? "Reading All..." : "Read All"}</span>
                </button>

                <button
                  type="button"
                  onClick={stopDhikrAudio}
                  aria-label="Stop Adhkar reading"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border active:scale-95 transition ${
                    playingDhikrId !== null || isReadingAll
                      ? "bg-rose-600 hover:bg-rose-500 border-rose-400 text-white shadow-md shadow-rose-900/40"
                      : "bg-rose-950/40 hover:bg-rose-950/70 border-rose-500/35 text-rose-200"
                  }`}
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              </div>
            </div>

            {/* Multi-Voice Adhkar Selector (8 Human Sheikhs + Neural Male/Female + Bilingual + Device Voices + Preview) */}
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5">
                  <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] min-w-0 flex-1">
                    <span className="text-slate-400 font-semibold shrink-0">Dua Voice:</span>
                    <select
                      aria-label="Select Adhkar Spoken Voice"
                      value={adhkarVoicePreset}
                      onChange={(e) =>
                        handleChangeAdhkarVoicePreset(e.target.value as AdhkarVoiceId)
                      }
                      className="bg-transparent text-emerald-300 font-semibold focus:outline-none min-w-0 flex-1 text-right cursor-pointer"
                    >
                      {renderVoiceSelectOptions()}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      void handlePreviewSelectedVoice();
                    }}
                    aria-label="Preview Adhkar Voice"
                    title="Audition selected Adhkar voice"
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border active:scale-95 transition ${
                      isPreviewingVoice
                        ? "bg-rose-600 border-rose-400 text-white"
                        : "bg-slate-950 border-emerald-500/40 text-emerald-300 hover:border-emerald-400"
                    }`}
                  >
                    {isPreviewingVoice ? (
                      <>
                        <Square className="w-3 h-3" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3 h-3" />
                        <span>Preview</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] min-w-0 flex-1">
                    <span className="text-slate-400 font-semibold shrink-0">Quranic Voice:</span>
                    <select
                      aria-label="Select Adhkar Quranic Qari"
                      value={adhkarQariId}
                      onChange={(e) => handleChangeAdhkarQari(e.target.value)}
                      className="bg-transparent text-teal-300 font-semibold focus:outline-none min-w-0 flex-1 text-right cursor-pointer"
                    >
                      {adhkarAyahReciters.map((r) => (
                        <option key={r.id} value={r.id} className="bg-slate-900 text-white">
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  {isAndroidNativePlatform() && !isHumanSheikhVoiceId(adhkarVoicePreset) && (
                    <button
                      type="button"
                      onClick={() => {
                        void openNativeTtsVoiceInstaller();
                      }}
                      title="Download more offline Arabic and English voices from Google Speech Services"
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white active:scale-95 transition"
                    >
                      <Download className="w-3 h-3 text-emerald-400" />
                      <span>+ Voices</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Human Sheikh Full-Session Player & 1-Tap Offline Pack Saver */}
              {(sheikhSessionTrack ||
                adhkarVoicePreset === "hisn_studio" ||
                adhkarVoicePreset === "bilingual") && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-950/25 border border-emerald-500/25 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <Headphones className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="text-slate-200 font-medium truncate">
                      {sheikhSessionTrack ? (
                        <>
                          <strong className="text-emerald-300">
                            {sheikhSessionTrack.sheikhName}
                          </strong>{" "}
                          • {sheikhSessionTrack.trackLabel}
                        </>
                      ) : (
                        <>
                          <strong className="text-emerald-300">Studio Human Audio</strong> •{" "}
                          {categoryHisnIds.length} cards ready
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {sheikhSessionTrack && (
                      <button
                        type="button"
                        onClick={() => {
                          void handleToggleFullSheikhSession();
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold border active:scale-95 transition ${
                          playingDhikrId === "__sheikh_session__"
                            ? "bg-rose-600 border-rose-400 text-white"
                            : "bg-emerald-600 hover:bg-emerald-500 border-emerald-400/60 text-white"
                        }`}
                      >
                        {playingDhikrId === "__sheikh_session__" ? (
                          <>
                            <Square className="w-3 h-3" />
                            <span>Stop Sheikh</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3" />
                            <span>Play Full Sheikh</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={Boolean(offlineSaveProgress)}
                      onClick={() => {
                        void handleSaveVoiceOffline();
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold border active:scale-95 transition ${
                        isVoiceOfflineSaved
                          ? "bg-slate-900/90 border-emerald-500/40 text-emerald-300"
                          : "bg-slate-950 border-slate-700 text-slate-200 hover:border-emerald-500/50"
                      }`}
                    >
                      {offlineSaveProgress ? (
                        <span>Saving {offlineSaveProgress}</span>
                      ) : isVoiceOfflineSaved ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Saved Offline</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3 h-3 text-emerald-400" />
                          <span>Save Offline</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {viewMode === "deck" && activeDeckCard ? (
            /* ONE-HANDED FOCUS CARD MODE (with Horizontal Swipe Gestures & Hybrid Audio) */
            <div
              onTouchStart={handleDeckTouchStart}
              onTouchEnd={handleDeckTouchEnd}
              className="rounded-3xl bg-slate-900/85 border border-emerald-500/30 p-5 sm:p-6 shadow-xl space-y-4"
            >
              {/* Deck Navigation Header */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <button
                  onClick={() => moveDeck(-1)}
                  disabled={deckIndex === 0}
                  className="p-2 rounded-xl bg-slate-800 disabled:opacity-30 text-slate-200 active:scale-95 transition"
                  aria-label="Previous Dhikr"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="text-center min-w-0 flex-1">
                  <h3 className="font-bold text-sm text-white truncate">{activeDeckCard.title}</h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    Card {deckIndex + 1} of {activeList.length} • {activeDeckCard.reference}
                  </p>
                </div>

                <button
                  onClick={() => moveDeck(1)}
                  disabled={deckIndex >= activeList.length - 1}
                  className="p-2 rounded-xl bg-slate-800 disabled:opacity-30 text-slate-200 active:scale-95 transition"
                  aria-label="Next Dhikr"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Hybrid Audio Control Row */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  Swipe left or right to switch cards
                </span>
                <button
                  onClick={() => handleToggleDhikrAudio(activeDeckCard)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border active:scale-95 transition ${
                    playingDhikrId === activeDeckCard.id
                      ? "bg-emerald-600 border-emerald-400 text-white"
                      : "bg-slate-950 border-slate-800 text-emerald-300 hover:border-emerald-500/50"
                  }`}
                >
                  {playingDhikrId === activeDeckCard.id ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span>Stop Audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{activeDeckCard.quranAudioRef ? "Listen (Qari)" : "Listen (Arabic)"}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Card Body */}
              <p
                dir="rtl"
                className="font-arabic text-2xl sm:text-3xl text-emerald-300 font-bold leading-[2.3] py-2 text-right"
              >
                {activeDeckCard.arabic}
              </p>

              {activeDeckCard.transliteration && (
                <p className="text-xs text-slate-400 italic leading-relaxed">
                  {activeDeckCard.transliteration}
                </p>
              )}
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
                        onClick={() => incrementDhikr(activeDeckCard)}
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
                const isPlaying = playingDhikrId === dhikr.id;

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
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80 mb-3">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <h3 className="font-bold text-sm text-white">{dhikr.title}</h3>
                        <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                          {dhikr.reference}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleToggleDhikrAudio(dhikr)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                            isPlaying
                              ? "bg-emerald-600 border-emerald-400 text-white"
                              : "bg-slate-950 border-slate-800 text-emerald-300 hover:border-emerald-500/40"
                          }`}
                          title={dhikr.quranAudioRef ? "Listen with Qari audio" : "Listen in Arabic"}
                        >
                          {isPlaying ? (
                            <Square className="w-3 h-3" />
                          ) : (
                            <Volume2 className="w-3 h-3" />
                          )}
                          <span>{isPlaying ? "Stop" : "Listen"}</span>
                        </button>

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
                    </div>

                    <p
                      dir="rtl"
                      className="font-arabic text-2xl sm:text-3xl text-emerald-300 font-bold leading-loose py-2 text-right"
                    >
                      {dhikr.arabic}
                    </p>

                    {dhikr.transliteration && (
                      <p className="text-xs text-slate-400 italic mb-2">{dhikr.transliteration}</p>
                    )}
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
                        onClick={() => incrementDhikr(dhikr)}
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

          {/* Direct jump to full searchable 132-chapter Hisn al-Muslim library */}
          <button
            type="button"
            onClick={() => handleSelectTab("library")}
            className="w-full flex items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-emerald-500/25 text-left transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white">
                  Full Hisn al-Muslim Library
                </div>
                <div className="text-[11px] text-slate-400">
                  Search all {HISN_CHAPTER_TOTAL} chapters ({HISN_LIBRARY_TOTAL} authentic adhkar) offline
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-400 shrink-0" />
          </button>
        </div>
      )}

      {/* Fullscreen Eyes-Free OLED Tasbih Surface */}
      {isEyesFreeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Eyes-Free Fullscreen Tasbih Counter"
          className="preserve-dark fixed inset-0 z-[75] bg-black text-white flex flex-col justify-between safe-area-pt safe-area-pb select-none"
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
