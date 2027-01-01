"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SurahDetail } from "@/types";
import { toArabicIndicDigits } from "@/data/quranData";
import {
  alignInstantWords,
  alignPhonemeStream,
  buildSurahHifdhWords,
  getVowelDisplayInfo,
  HIFDH_ENGINE_MODE_KEY,
  HIFDH_HAPTIC_KEY,
  HIFDH_QML_ACK_KEY,
  HifdhEngineMode,
  HifdhMistakeRecord,
  HifdhWordEvaluation,
  HifdhWordTarget,
  loadSavedHifdhMistakes,
  normalizeMuaalemPhonemes,
  saveHifdhMistakes,
} from "@/utils/hifdhAlignment";
import {
  detectInstantSpeechSupport,
  InstantSpeechDiagnostics,
  InstantSpeechSessionHandle,
  InstantSpeechSupportInfo,
  startInstantSpeechSession,
  triggerHifdhMistakeHaptic,
} from "@/utils/hifdhSpeechEngine";
import {
  deleteOfflineModel,
  downloadAndInitOfflineModel,
  getOfflineModelStatus,
  OfflineModelProgress,
  OfflineModelStatus,
  OfflineStreamingSessionHandle,
  startOfflineQuranAiSession,
} from "@/utils/muaalemOfflineEngine";
import {
  HIFDH_MINI_GUIDE_STEPS,
  HIFDH_MINI_TOUR_DONE_KEY,
} from "@/data/walkthroughSteps";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  GraduationCap,
  HelpCircle,
  Info,
  Loader2,
  Mic,
  Repeat1,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Vibrate,
  WifiOff,
  X,
  Zap,
} from "lucide-react";

interface QuranHifdhRecitePanelProps {
  surahDetail: SurahDetail;
  initialAyahNumber: number;
  fontFamilyClass: string;
  arabicSizeClass: string;
  onClose: () => void;
  onPlayAndLoopAyah: (ayahNumber: number) => void;
}

const QML_ADVISORY_EN =
  "This Quranic Teacher is an artificial-intelligence model that may make mistakes. It is intended for assistance only and must not be relied upon. It is not a replacement for a proficient, authorized teacher, because the Quran is only received through oral transmission (mushafahah).";

const QML_ADVISORY_AR =
  "هذا المعلّم القرآني نموذج ذكاء اصطناعي قد يخطئ؛ فهو للإعانة فقط ولا يُعتمد عليه، وليس بديلاً عن معلّمٍ مُتقِنٍ مُجاز؛ لأنّ القرآن لا يُؤخذ إلا بالمشافهة.";

const VISIBLE_AYAHS_WINDOW = 12;

export const QuranHifdhRecitePanel: React.FC<QuranHifdhRecitePanelProps> = ({
  surahDetail,
  initialAyahNumber,
  fontFamilyClass,
  arabicSizeClass,
  onClose,
  onPlayAndLoopAyah,
}) => {
  // User-selectable listening engine ("instant" 0 MB vs "offline_ai" 126 MB word + vowel endings)
  const [engineMode, setEngineMode] = useState<HifdhEngineMode>(() => {
    if (typeof window === "undefined") return "instant";
    const saved = localStorage.getItem(HIFDH_ENGINE_MODE_KEY);
    return saved === "offline_ai" ? "offline_ai" : "instant";
  });

  const [qmlAcknowledged, setQmlAcknowledged] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(HIFDH_QML_ACK_KEY) === "1";
  });
  const [showQmlNoticeInfo, setShowQmlNoticeInfo] = useState(false);

  const [showHifdhMiniGuide, setShowHifdhMiniGuide] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(HIFDH_MINI_TOUR_DONE_KEY) !== "1";
  });

  const [hapticEnabled, setHapticEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem(HIFDH_HAPTIC_KEY) !== "0";
  });

  const [startAyah, setStartAyah] = useState<number>(() =>
    Math.max(1, Math.min(initialAyahNumber || 1, surahDetail.totalAyahs))
  );
  const [visibleAyahLimit, setVisibleAyahLimit] = useState<number>(VISIBLE_AYAHS_WINDOW);

  // Build flat word index for the selected slice of this Surah
  const allSurahWords = useMemo(
    () => buildSurahHifdhWords(surahDetail.number, surahDetail.ayahs),
    [surahDetail.number, surahDetail.ayahs]
  );

  const startGlobalIndex = useMemo(() => {
    const idx = allSurahWords.findIndex((w) => w.ayahNumber >= startAyah);
    return idx >= 0 ? idx : 0;
  }, [allSurahWords, startAyah]);

  // Session state
  const [evaluations, setEvaluations] = useState<Record<number, HifdhWordEvaluation>>({});
  const [cursorIndex, setCursorIndex] = useState<number>(startGlobalIndex);
  const [isListening, setIsListening] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveHeardPreview, setLiveHeardPreview] = useState("");
  const [micStatusText, setMicStatusText] = useState("");
  const [micDiag, setMicDiag] = useState<InstantSpeechDiagnostics | null>(null);
  const micDiagRef = useRef<InstantSpeechDiagnostics | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [selectedWordGlobalIdx, setSelectedWordGlobalIdx] = useState<number | null>(null);
  const [showMistakeDrawer, setShowMistakeDrawer] = useState(false);

  // Engine capabilities & offline model download state
  const [instantSupport, setInstantSupport] = useState<InstantSpeechSupportInfo | null>(null);
  const [offlineStatus, setOfflineStatus] = useState<OfflineModelStatus>({
    isDownloaded: false,
    isLoadedInMemory: false,
    totalBytesCached: 0,
    cachedFiles: 0,
  });
  const [downloadProgress, setDownloadProgress] = useState<OfflineModelProgress | null>(null);
  const [isDownloadingModel, setIsDownloadingModel] = useState(false);

  // Refs to keep streaming callbacks in sync without stale closures
  const evaluationsRef = useRef<Record<number, HifdhWordEvaluation>>({});
  const sessionStartIdxRef = useRef<number>(startGlobalIndex);
  const cursorIndexRef = useRef<number>(startGlobalIndex);
  const hapticEnabledRef = useRef<boolean>(hapticEnabled);
  const alertedMistakesRef = useRef<Set<number>>(new Set());
  const instantHandleRef = useRef<InstantSpeechSessionHandle | null>(null);
  const offlineHandleRef = useRef<OfflineStreamingSessionHandle | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    hapticEnabledRef.current = hapticEnabled;
  }, [hapticEnabled]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([detectInstantSpeechSupport(), getOfflineModelStatus()]).then(
      ([instantInfo, offStatus]) => {
        if (cancelled) return;
        setInstantSupport(instantInfo);
        setOfflineStatus(offStatus);
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const stopActiveSession = useCallback(async () => {
    const wasListening = Boolean(instantHandleRef.current || offlineHandleRef.current);
    const wordsBeforeStop = Object.keys(evaluationsRef.current).length;

    const inst = instantHandleRef.current;
    instantHandleRef.current = null;
    if (inst) {
      await inst.stop();
    }

    const off = offlineHandleRef.current;
    offlineHandleRef.current = null;
    if (off) {
      const finalPhonemes = await off.stop();
      if (finalPhonemes) {
        const res = alignPhonemeStream({
          targets: allSurahWords,
          startGlobalIndex: sessionStartIdxRef.current,
          rawPhonemes: finalPhonemes,
          isFinalFlush: true,
          existingEvaluations: evaluationsRef.current,
        });
        evaluationsRef.current = res.evaluations;
        cursorIndexRef.current = res.cursorIndex;
        setEvaluations(res.evaluations);
        setCursorIndex(res.cursorIndex);
      }
    }

    setIsListening(false);
    setAudioLevel(0);
    const wordsAfterStop = Object.keys(evaluationsRef.current).length;
    if (wasListening && wordsAfterStop === wordsBeforeStop && wordsAfterStop === 0) {
      const d = micDiagRef.current;
      if (d) {
        const rawNote = d.lastRawText ? ` · Raw: "${d.lastRawText.slice(0, 32)}"` : "";
        setMicStatusText(
          `Peak ${d.maxPeakPct}% · Sent ${d.chunksSent} clip(s)${rawNote}${
            d.maxPeakPct === 0 ? " (Mic is muted in Windows or 0% input)" : ""
          }`
        );
      } else {
        setMicStatusText(
          "No Arabic words heard. Check that your mic is unmuted and watch the green bar move as you speak."
        );
      }
    } else {
      setMicStatusText("");
    }
  }, [allSurahWords]);

  // Clean up mic on unmount or Surah switch
  useEffect(() => {
    return () => {
      downloadAbortRef.current?.abort();
      void instantHandleRef.current?.stop();
      void offlineHandleRef.current?.stop();
    };
  }, []);

  const persistSessionMistakes = useCallback(
    (
      newMistakes: Array<{
        globalIndex: number;
        ayahNumber: number;
        wordIndex: number;
        displayUthmani: string;
        kind: "wrong_word" | "skipped" | "vowel_mistake";
        heardText?: string;
        vowelSlip?: HifdhWordEvaluation["vowelSlip"];
      }>
    ) => {
      if (newMistakes.length === 0) return;
      const unseen = newMistakes.filter((m) => !alertedMistakesRef.current.has(m.globalIndex));
      if (unseen.length === 0) return;

      for (const m of unseen) {
        alertedMistakesRef.current.add(m.globalIndex);
      }
      triggerHifdhMistakeHaptic(hapticEnabledRef.current);

      const existing = loadSavedHifdhMistakes();
      const now = Date.now();
      const additions: HifdhMistakeRecord[] = unseen.map((m) => ({
        id: `${surahDetail.number}:${m.ayahNumber}:${m.wordIndex}:${now}`,
        surahNumber: surahDetail.number,
        ayahNumber: m.ayahNumber,
        wordIndex: m.wordIndex,
        displayUthmani: m.displayUthmani,
        kind: m.kind,
        heardText: m.heardText,
        vowelSlip: m.vowelSlip,
        timestamp: now,
      }));
      saveHifdhMistakes([...additions, ...existing]);
    },
    [surahDetail.number]
  );

  const resetSessionFromAyah = useCallback(
    async (targetAyah: number) => {
      await stopActiveSession();
      const clampedAyah = Math.max(1, Math.min(targetAyah, surahDetail.totalAyahs));
      const newStartIdx = allSurahWords.findIndex((w) => w.ayahNumber >= clampedAyah);
      const safeStart = newStartIdx >= 0 ? newStartIdx : 0;

      setStartAyah(clampedAyah);
      setVisibleAyahLimit(VISIBLE_AYAHS_WINDOW);
      evaluationsRef.current = {};
      sessionStartIdxRef.current = safeStart;
      cursorIndexRef.current = safeStart;
      alertedMistakesRef.current = new Set();
      setEvaluations({});
      setCursorIndex(safeStart);
      setLiveHeardPreview("");
      setSelectedWordGlobalIdx(null);
      setStatusError(null);
    },
    [allSurahWords, stopActiveSession, surahDetail.totalAyahs]
  );

  const handleSwitchEngine = useCallback(
    async (nextMode: HifdhEngineMode) => {
      if (nextMode === engineMode) return;
      await stopActiveSession();
      setEngineMode(nextMode);
      setStatusError(null);
      try {
        localStorage.setItem(HIFDH_ENGINE_MODE_KEY, nextMode);
      } catch {
        // ignore
      }
    },
    [engineMode, stopActiveSession]
  );

  const handleAcknowledgeQml = useCallback(() => {
    setQmlAcknowledged(true);
    try {
      localStorage.setItem(HIFDH_QML_ACK_KEY, "1");
    } catch {
      // ignore
    }
  }, []);

  const handleDownloadOfflineModel = useCallback(async () => {
    if (isDownloadingModel) return;
    setStatusError(null);
    setIsDownloadingModel(true);
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    try {
      await downloadAndInitOfflineModel((prog) => {
        setDownloadProgress(prog);
      }, controller.signal);
      const updated = await getOfflineModelStatus();
      setOfflineStatus(updated);
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setStatusError(
          err instanceof Error
            ? err.message
            : "Could not download the Offline Quran AI model. Check your connection and try again."
        );
      }
    } finally {
      downloadAbortRef.current = null;
      setIsDownloadingModel(false);
    }
  }, [isDownloadingModel]);

  const handleCancelDownload = useCallback(() => {
    downloadAbortRef.current?.abort();
    setIsDownloadingModel(false);
    setDownloadProgress(null);
  }, []);

  const handleDeleteOfflineModel = useCallback(async () => {
    await stopActiveSession();
    await deleteOfflineModel();
    const updated = await getOfflineModelStatus();
    setOfflineStatus(updated);
    setDownloadProgress(null);
  }, [stopActiveSession]);

  const handleStartListening = useCallback(async () => {
    setStatusError(null);

    if (engineMode === "offline_ai") {
      if (!qmlAcknowledged) {
        setStatusError("Please read and accept the Quranic AI notice below before starting.");
        return;
      }

      // Ensure model is compiled in memory (instant if already cached in OPFS)
      if (!offlineStatus.isLoadedInMemory) {
        setIsDownloadingModel(true);
        try {
          await downloadAndInitOfflineModel((p) => setDownloadProgress(p));
          const updated = await getOfflineModelStatus();
          setOfflineStatus(updated);
        } catch (err) {
          setStatusError(
            err instanceof Error
              ? err.message
              : "Failed to initialize Offline Quran AI model."
          );
          setIsDownloadingModel(false);
          return;
        } finally {
          setIsDownloadingModel(false);
        }
      }

      sessionStartIdxRef.current = cursorIndexRef.current;
      setMicStatusText("Starting Offline Quran AI microphone...");

      try {
        const handle = await startOfflineQuranAiSession({
          onAudioLevel: (lvl) => setAudioLevel(lvl),
          onError: (msg) => setStatusError(msg),
          onPhonemes: (rawPhonemes) => {
            const norm = normalizeMuaalemPhonemes(rawPhonemes);
            setLiveHeardPreview(norm.slice(-48));

            const res = alignPhonemeStream({
              targets: allSurahWords,
              startGlobalIndex: sessionStartIdxRef.current,
              rawPhonemes,
              isFinalFlush: false,
              existingEvaluations: evaluationsRef.current,
            });

            evaluationsRef.current = res.evaluations;
            cursorIndexRef.current = res.cursorIndex;
            setEvaluations(res.evaluations);
            setCursorIndex(res.cursorIndex);
            persistSessionMistakes(res.mistakes);
          },
        });
        offlineHandleRef.current = handle;
        setIsListening(true);
        setMicStatusText("Offline Quran AI active · recite aloud");
      } catch (err) {
        setMicStatusText("");
        setStatusError(
          err instanceof Error
            ? err.message
            : "Could not access microphone for Offline Quran AI."
        );
      }
      return;
    }

    // Engine Mode: Instant 0 MB Speech Recognition
    sessionStartIdxRef.current = cursorIndexRef.current;
    micDiagRef.current = null;
    setMicDiag(null);
    setMicStatusText("Connecting microphone...");
    try {
      const handle = await startInstantSpeechSession({
        onListeningChange: (active) => {
          setIsListening(active);
          if (!active) {
            setAudioLevel(0);
          }
        },
        onAudioLevel: (lvl) => setAudioLevel(lvl),
        onStatusText: (txt) => setMicStatusText(txt),
        onDiagnostics: (diag) => {
          micDiagRef.current = diag;
          setMicDiag(diag);
        },
        onError: (msg) => setStatusError(msg),
        onTranscript: (fullTranscript, isFinalSegment) => {
          setLiveHeardPreview(fullTranscript.slice(-60));

          const res = alignInstantWords({
            targets: allSurahWords,
            startGlobalIndex: sessionStartIdxRef.current,
            spokenTranscript: fullTranscript,
            isFinalSegment,
            existingEvaluations: evaluationsRef.current,
          });

          evaluationsRef.current = res.evaluations;
          cursorIndexRef.current = res.cursorIndex;
          setEvaluations(res.evaluations);
          setCursorIndex(res.cursorIndex);
          persistSessionMistakes(res.mistakes);
        },
      });
      instantHandleRef.current = handle;
      setIsListening(true);
    } catch (err) {
      setMicStatusText("");
      setStatusError(
        err instanceof Error ? err.message : "Could not start Instant Speech Mode."
      );
    }
  }, [
    allSurahWords,
    engineMode,
    offlineStatus.isLoadedInMemory,
    persistSessionMistakes,
    qmlAcknowledged,
  ]);

  const handlePeekNextWord = useCallback(() => {
    const idx = cursorIndexRef.current;
    if (idx >= allSurahWords.length) return;
    const nextEval: Record<number, HifdhWordEvaluation> = {
      ...evaluationsRef.current,
      [idx]: { status: "peeked" },
    };
    evaluationsRef.current = nextEval;
    const nextCursor = idx + 1;
    cursorIndexRef.current = nextCursor;
    sessionStartIdxRef.current = nextCursor;
    instantHandleRef.current?.resetAccumulated();
    offlineHandleRef.current?.resetUtterance();
    setEvaluations(nextEval);
    setCursorIndex(nextCursor);
  }, [allSurahWords.length]);

  const handleRetryCurrentAyah = useCallback(() => {
    const currentWord =
      allSurahWords[Math.min(cursorIndexRef.current, allSurahWords.length - 1)];
    if (!currentWord) return;
    const ayahNum = currentWord.ayahNumber;
    const ayahFirstIdx = allSurahWords.findIndex((w) => w.ayahNumber === ayahNum);
    if (ayahFirstIdx < 0) return;

    const cleaned: Record<number, HifdhWordEvaluation> = { ...evaluationsRef.current };
    for (const w of allSurahWords) {
      if (w.ayahNumber === ayahNum) {
        delete cleaned[w.globalIndex];
        alertedMistakesRef.current.delete(w.globalIndex);
      }
    }
    evaluationsRef.current = cleaned;
    cursorIndexRef.current = ayahFirstIdx;
    sessionStartIdxRef.current = ayahFirstIdx;
    instantHandleRef.current?.resetAccumulated();
    offlineHandleRef.current?.resetUtterance();
    setEvaluations(cleaned);
    setCursorIndex(ayahFirstIdx);
    setLiveHeardPreview("");
    setSelectedWordGlobalIdx(null);
  }, [allSurahWords]);

  // Group visible Ayahs from `startAyah` up to `visibleAyahLimit` (auto-expanding as cursor advances)
  const visibleAyahGroups = useMemo(() => {
    const currentWord = allSurahWords[Math.min(cursorIndex, allSurahWords.length - 1)];
    const activeAyah = currentWord ? currentWord.ayahNumber : startAyah;
    const endAyah = Math.min(
      surahDetail.totalAyahs,
      Math.max(startAyah + visibleAyahLimit - 1, activeAyah + 3)
    );

    const groups: Array<{ ayahNumber: number; words: HifdhWordTarget[] }> = [];
    let currentGroup: { ayahNumber: number; words: HifdhWordTarget[] } | null = null;

    for (const w of allSurahWords) {
      if (w.ayahNumber < startAyah || w.ayahNumber > endAyah) continue;
      if (!currentGroup || currentGroup.ayahNumber !== w.ayahNumber) {
        currentGroup = { ayahNumber: w.ayahNumber, words: [] };
        groups.push(currentGroup);
      }
      currentGroup.words.push(w);
    }
    return { groups, endAyah };
  }, [allSurahWords, cursorIndex, startAyah, surahDetail.totalAyahs, visibleAyahLimit]);

  // Live session counts & flagged mistake list
  const sessionStats = useMemo(() => {
    let correct = 0;
    let vowelSlips = 0;
    let skipped = 0;
    let wrongWords = 0;
    let peeked = 0;
    const flagged: Array<{ target: HifdhWordTarget; evalData: HifdhWordEvaluation }> = [];

    for (const [key, ev] of Object.entries(evaluations)) {
      const idx = Number(key);
      const target = allSurahWords[idx];
      if (!target) continue;
      if (ev.status === "correct") correct++;
      else if (ev.status === "peeked") peeked++;
      else if (ev.status === "vowel_mistake") {
        vowelSlips++;
        flagged.push({ target, evalData: ev });
      } else if (ev.status === "skipped") {
        skipped++;
        flagged.push({ target, evalData: ev });
      } else if (ev.status === "wrong_word") {
        wrongWords++;
        flagged.push({ target, evalData: ev });
      }
    }
    return { correct, vowelSlips, skipped, wrongWords, peeked, flagged };
  }, [allSurahWords, evaluations]);

  const selectedWordInfo = useMemo(() => {
    if (selectedWordGlobalIdx === null) return null;
    const target = allSurahWords[selectedWordGlobalIdx];
    const evalData = evaluations[selectedWordGlobalIdx];
    if (!target || !evalData) return null;
    return { target, evalData };
  }, [allSurahWords, evaluations, selectedWordGlobalIdx]);

  const totalRemainingWords = Math.max(0, allSurahWords.length - startGlobalIndex);
  const revealedCount = Object.keys(evaluations).length;
  const cachedSizeMb = (offlineStatus.totalBytesCached / 1_048_576).toFixed(0);

  return (
    <div className="rounded-3xl bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border-2 border-emerald-500/45 p-4 sm:p-6 shadow-2xl space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300">
              <GraduationCap className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                Hifdh Recite &amp; Reveal
              </h3>
              <p className="text-xs text-slate-300">
                Recite from memory: words appear on screen as you read and mistakes are highlighted.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHifdhMiniGuide((v) => !v)}
            className={`min-h-10 px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
              showHifdhMiniGuide
                ? "bg-emerald-950/70 border-emerald-500/50 text-emerald-200"
                : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
            }`}
            aria-label="Toggle Hifdh quick guide"
          >
            <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span>How it works</span>
          </button>

          <button
            onClick={async () => {
              await stopActiveSession();
              onClose();
            }}
            className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
            aria-label="Close Hifdh Recite Mode"
          >
            <X className="w-4 h-4" />
            <span>Exit Hifdh</span>
          </button>
        </div>
      </div>

      {/* First-Time 3-Step Hifdh Mini-Guide (Dismissible & Replayable via "How it works") */}
      {showHifdhMiniGuide && (
        <div className="rounded-2xl bg-emerald-950/35 border border-emerald-500/40 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>3-Step Quick Guide to Hifdh Recite &amp; Reveal</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setShowHifdhMiniGuide(false);
                try {
                  localStorage.setItem(HIFDH_MINI_TOUR_DONE_KEY, "1");
                } catch {
                  // ignore
                }
              }}
              className="min-h-8 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
            >
              Got it
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {HIFDH_MINI_GUIDE_STEPS.map((item) => (
              <div
                key={item.stepNumber}
                className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5 space-y-1"
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                    {item.stepNumber}
                  </span>
                  <span className="text-xs font-bold text-white leading-snug">
                    {item.title}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Choice of Speech Engine: Instant 0 MB vs Offline Quran AI (Word + Vowel Endings) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => void handleSwitchEngine("instant")}
          className={`text-left rounded-2xl p-3 border transition ${
            engineMode === "instant"
              ? "bg-emerald-950/60 border-emerald-400 ring-1 ring-emerald-400/50"
              : "bg-slate-900/70 border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Instant Mode (0 MB)
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-200 border border-slate-700">
              Words
            </span>
          </div>
          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
            Starts right away with zero download across Chrome, Edge, Safari, and Android. Checks skipped and wrong words.
          </p>
        </button>

        <button
          type="button"
          onClick={() => void handleSwitchEngine("offline_ai")}
          className={`text-left rounded-2xl p-3 border transition ${
            engineMode === "offline_ai"
              ? "bg-emerald-950/60 border-emerald-400 ring-1 ring-emerald-400/50"
              : "bg-slate-900/70 border-slate-800 hover:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Offline Quran AI (~126 MB)
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/20 text-violet-200 border border-violet-400/40">
              Words + Vowels
            </span>
          </div>
          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
            Checks words and vowel endings (harakat). Audio stays 100% on your phone and works offline in mosques.
          </p>
        </button>
      </div>

      {/* Offline Quran AI Setup, QML v1.1 Advisory Notice & Model Manager */}
      {engineMode === "offline_ai" && (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-3">
          {/* Mandatory QML v1.1 Bilingual AI Advisory Notice before first use */}
          {!qmlAcknowledged ? (
            <div className="rounded-xl bg-amber-950/35 border border-amber-500/45 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Important Quranic AI Notice (Before First Use)</span>
              </div>
              <p className="text-sm text-slate-100 leading-relaxed">{QML_ADVISORY_EN}</p>
              <p
                dir="rtl"
                className="font-arabic text-base text-amber-100 leading-loose text-right bg-slate-950/60 rounded-xl p-2.5 border border-amber-500/20"
              >
                {QML_ADVISORY_AR}
              </p>
              <button
                type="button"
                onClick={handleAcknowledgeQml}
                className="min-h-11 w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
              >
                I Understand, Continue to Offline Quran AI
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                {offlineStatus.isDownloaded ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-semibold">
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>Saved Offline ({cachedSizeMb} MB)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-slate-300">
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>One-time download (~126 MB) for offline word &amp; vowel checking</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {!offlineStatus.isDownloaded && !isDownloadingModel && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadOfflineModel()}
                    className="min-h-10 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Model</span>
                  </button>
                )}

                {offlineStatus.isDownloaded && !isDownloadingModel && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteOfflineModel()}
                    className="min-h-10 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 border border-slate-700 text-slate-300 hover:text-rose-300 text-xs flex items-center gap-1"
                    title="Remove locally stored Offline Quran AI files"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowQmlNoticeInfo((v) => !v)}
                  className="min-h-10 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs flex items-center gap-1"
                >
                  <Info className="w-3.5 h-3.5 text-amber-400" />
                  <span>AI Notice</span>
                </button>
              </div>
            </div>
          )}

          {/* Download / Compile Progress Bar */}
          {isDownloadingModel && downloadProgress && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  {downloadProgress.label}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-emerald-300">
                    {downloadProgress.percent}%
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelDownload}
                    className="text-[11px] text-rose-300 hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${Math.max(3, downloadProgress.percent)}%` }}
                />
              </div>
            </div>
          )}

          {/* Expandable QML v1.1 AI Notice always accessible */}
          {qmlAcknowledged && showQmlNoticeInfo && (
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-2 text-xs text-slate-200">
              <p className="leading-relaxed">{QML_ADVISORY_EN}</p>
              <p dir="rtl" className="font-arabic text-sm text-amber-200 text-right leading-loose">
                {QML_ADVISORY_AR}
              </p>
              <p className="text-[11px] text-slate-400">
                Powered on-device by obadx/muaalem-fastconformer-base-v1 (Quran Muaalem License v1.1).
              </p>
            </div>
          )}
        </div>
      )}

      {/* Instant Mode Capability Warning if browser/device lacks speech API */}
      {engineMode === "instant" && instantSupport && !instantSupport.supported && (
        <div className="rounded-xl bg-amber-950/40 border border-amber-500/40 p-3 flex items-start gap-2 text-xs text-amber-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <div className="space-y-1">
            <p>{instantSupport.reason}</p>
            <button
              type="button"
              onClick={() => void handleSwitchEngine("offline_ai")}
              className="underline font-bold text-emerald-300"
            >
              Switch to Offline Quran AI Mode
            </button>
          </div>
        </div>
      )}

      {/* Sticky Primary Action Controls, Live Status & Error Dock (stays visible while scrolling verses) */}
      <div className="sticky top-0 z-20 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-slate-700/80 p-3 shadow-xl space-y-2.5">
        {statusError && (
          <div className="rounded-xl bg-rose-950/60 border border-rose-500/50 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-100">
            <div className="flex items-start gap-2 flex-1 min-w-[200px]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span className="leading-relaxed">{statusError}</span>
            </div>
            {engineMode === "instant" && (
              <button
                type="button"
                onClick={() => void handleSwitchEngine("offline_ai")}
                className="min-h-9 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0 flex items-center gap-1.5 transition"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Switch to Offline Quran AI</span>
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {!isListening ? (
              <button
                type="button"
                disabled={isDownloadingModel}
                onClick={() => void handleStartListening()}
                className="min-h-11 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-emerald-950/60 active:scale-95 transition"
              >
                {isDownloadingModel ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
                <span>
                  {isDownloadingModel
                    ? "Preparing Offline AI..."
                    : engineMode === "offline_ai" && !offlineStatus.isDownloaded
                    ? "Download & Start Reciting"
                    : "Start Reciting"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void stopActiveSession()}
                className="min-h-11 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-rose-950/60 active:scale-95 transition"
              >
                <Square className="w-3.5 h-3.5 fill-white" />
                <span>Stop Listening</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePeekNextWord}
              disabled={cursorIndex >= allSurahWords.length}
              className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 border border-slate-700 text-sky-300 font-semibold text-xs flex items-center gap-1.5"
              title="Reveal just the next hidden word if you are stuck"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Peek Word</span>
            </button>

            <button
              type="button"
              onClick={handleRetryCurrentAyah}
              className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5"
              title="Clear the current Ayah and recite it again"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Ayah</span>
            </button>

            <button
              type="button"
              onClick={() => void resetSessionFromAyah(startAyah)}
              className="min-h-10 px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold text-xs"
              title="Hide all words and start over"
            >
              Reset
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs">
              <label htmlFor="hifdh-start-ayah" className="text-slate-400 font-medium">
                Start:
              </label>
              <select
                id="hifdh-start-ayah"
                value={startAyah}
                onChange={(e) => void resetSessionFromAyah(Number(e.target.value))}
                className="min-h-10 rounded-xl bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs text-white font-semibold focus:outline-none focus:border-emerald-400"
              >
                {surahDetail.ayahs.map((a) => (
                  <option key={a.numberInSurah} value={a.numberInSurah}>
                    Ayah {a.numberInSurah}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !hapticEnabled;
                setHapticEnabled(next);
                try {
                  localStorage.setItem(HIFDH_HAPTIC_KEY, next ? "1" : "0");
                } catch {
                  // ignore
                }
              }}
              className={`min-h-10 px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                hapticEnabled
                  ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
              title="Gentle vibration when a mistake is detected"
              aria-label="Toggle mistake vibration"
            >
              <Vibrate className="w-3.5 h-3.5" />
            </button>

            {sessionStats.flagged.length > 0 && (
              <button
                type="button"
                onClick={() => setShowMistakeDrawer((v) => !v)}
                className="min-h-10 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 font-bold text-xs flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Mistakes ({sessionStats.flagged.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Progress Pills & Live Heard Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[11px]">
              {revealedCount}/{totalRemainingWords} words
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold text-[11px]">
              {sessionStats.correct} ok
            </span>
            {sessionStats.vowelSlips > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-400/45 text-violet-200 font-semibold text-[11px]">
                {sessionStats.vowelSlips} vowel
              </span>
            )}
            {sessionStats.skipped > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-200 font-semibold text-[11px]">
                {sessionStats.skipped} skipped
              </span>
            )}
            {sessionStats.wrongWords > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/45 text-rose-200 font-semibold text-[11px]">
                {sessionStats.wrongWords} wrong
              </span>
            )}
          </div>

          {(isListening || liveHeardPreview || micStatusText) ? (
            <div className="flex items-center gap-2 min-w-0 max-w-full sm:max-w-[60%]">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isListening ? "bg-emerald-400 animate-pulse" : "bg-slate-600"
                }`}
              />
              {isListening && (
                <div
                  className="w-14 h-2 rounded-full bg-slate-800 overflow-hidden shrink-0 border border-slate-700"
                  title="Live microphone input level"
                >
                  <div
                    className={`h-full transition-all duration-75 ${
                      audioLevel > 0.08 ? "bg-emerald-400" : "bg-slate-600"
                    }`}
                    style={{ width: `${Math.max(8, Math.round(audioLevel * 100))}%` }}
                  />
                </div>
              )}
              {liveHeardPreview ? (
                <p
                  dir="rtl"
                  className="font-arabic text-sm text-emerald-200/95 truncate"
                >
                  {liveHeardPreview}
                </p>
              ) : (
                <p className="text-[11px] text-emerald-300/90 truncate font-medium">
                  {micStatusText ||
                    (isListening
                      ? `Mic live${micDiag ? ` · Peak ${micDiag.maxPeakPct}% · Sent ${micDiag.chunksSent}` : ""}`
                      : "")}
                </p>
              )}
            </div>
          ) : (
            <span className="text-[11px] text-slate-400">
              Tap <strong className="text-emerald-300">Start Reciting</strong> to turn on your mic
            </span>
          )}
        </div>
      </div>

      {/* Live Recite & Reveal Mushaf Canvas */}
      <div className="rounded-2xl bg-slate-950/90 border border-emerald-700/35 p-4 sm:p-5 shadow-inner">
        <div
          dir="rtl"
          className={`${fontFamilyClass} ${arabicSizeClass} text-right leading-[2.3] tracking-normal select-none`}
        >
          {visibleAyahGroups.groups.map((group) => (
            <React.Fragment key={group.ayahNumber}>
              {group.words.map((word) => {
                const ev = evaluations[word.globalIndex];
                const isCursor = word.globalIndex === cursorIndex;
                const isRevealed = Boolean(ev);
                const isSelected = selectedWordGlobalIdx === word.globalIndex;

                let slotClass =
                  "inline-flex items-center justify-center align-middle mx-1 my-1 px-2 py-0.5 rounded-xl leading-normal transition-all duration-200 ";

                if (!isRevealed) {
                  if (isCursor) {
                    slotClass += isListening
                      ? "bg-emerald-500/20 border-b-2 border-emerald-400 ring-1 ring-emerald-400/50 animate-pulse"
                      : "bg-emerald-500/10 border-b-2 border-emerald-500/50";
                  } else {
                    slotClass += "bg-slate-800/45 border-b-2 border-slate-700/70";
                  }
                } else if (ev.status === "correct") {
                  slotClass += "text-emerald-100 bg-emerald-500/10";
                } else if (ev.status === "peeked") {
                  slotClass += "text-sky-200 bg-sky-500/15 border-b border-sky-400/60";
                } else if (ev.status === "vowel_mistake") {
                  slotClass +=
                    "text-violet-100 bg-violet-500/25 ring-1 ring-violet-400/80 underline decoration-wavy decoration-amber-400 cursor-pointer";
                } else if (ev.status === "skipped") {
                  slotClass +=
                    "text-amber-200 bg-amber-500/20 border border-dashed border-amber-400/80 cursor-pointer";
                } else if (ev.status === "wrong_word") {
                  slotClass +=
                    "text-rose-200 bg-rose-500/25 ring-1 ring-rose-400/80 cursor-pointer";
                }

                if (isSelected) {
                  slotClass += " ring-2 ring-white";
                }

                return (
                  <span
                    key={word.id}
                    onClick={() => {
                      if (isRevealed) {
                        setSelectedWordGlobalIdx(
                          isSelected ? null : word.globalIndex
                        );
                      }
                    }}
                    className={slotClass}
                    title={
                      ev?.status === "vowel_mistake" && ev.vowelSlip
                        ? `Vowel ending slip: expected ${getVowelDisplayInfo(ev.vowelSlip.expected).label}, heard ${getVowelDisplayInfo(ev.vowelSlip.heard).label}`
                        : ev?.status === "skipped"
                        ? "Skipped word (tap for details)"
                        : ev?.status === "wrong_word"
                        ? `Wrong word (heard: ${ev.heardText || "?"})`
                        : undefined
                    }
                  >
                    <span className={isRevealed ? "opacity-100" : "opacity-0"}>
                      {word.displayUthmani}
                    </span>
                  </span>
                );
              })}

              {/* Ayah number ornament remains visible as a calm Mushaf landmark */}
              <span className="inline-flex items-center justify-center align-middle px-1.5 mx-1 text-emerald-400/90 font-normal text-[0.72em]">
                ﴿{toArabicIndicDigits(group.ayahNumber)}﴾
              </span>
            </React.Fragment>
          ))}
        </div>

        {visibleAyahGroups.endAyah < surahDetail.totalAyahs && (
          <div className="pt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleAyahLimit((prev) => prev + VISIBLE_AYAHS_WINDOW)}
              className="min-h-10 px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300"
            >
              Show More Ayahs (currently through Ayah {visibleAyahGroups.endAyah} of{" "}
              {surahDetail.totalAyahs})
            </button>
          </div>
        )}
      </div>

      {/* Selected Highlighted Word Mistake Inspector */}
      {selectedWordInfo && selectedWordInfo.evalData.status !== "correct" && (
        <div className="rounded-2xl bg-slate-900 border border-slate-700 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {selectedWordInfo.evalData.status === "vowel_mistake"
                  ? "Vowel Ending Slip"
                  : selectedWordInfo.evalData.status === "skipped"
                  ? "Skipped Word"
                  : selectedWordInfo.evalData.status === "peeked"
                  ? "Hint Peeked"
                  : "Wrong Word"}
              </span>
              <span className="text-xs text-slate-400">
                Ayah {selectedWordInfo.target.ayahNumber}
              </span>
            </div>
            <p className="text-sm text-white flex flex-wrap items-center gap-2">
              <span className="text-slate-300">Expected:</span>
              <span className="font-arabic text-xl text-emerald-300">
                {selectedWordInfo.target.displayUthmani}
              </span>
              {selectedWordInfo.evalData.vowelSlip && (
                <span className="text-xs text-violet-200 bg-violet-500/20 border border-violet-400/40 rounded-lg px-2 py-0.5">
                  Expected{" "}
                  <strong>
                    {getVowelDisplayInfo(selectedWordInfo.evalData.vowelSlip.expected).label} (
                    {getVowelDisplayInfo(selectedWordInfo.evalData.vowelSlip.expected).mark})
                  </strong>{" "}
                  · Heard{" "}
                  <strong>
                    {getVowelDisplayInfo(selectedWordInfo.evalData.vowelSlip.heard).label} (
                    {getVowelDisplayInfo(selectedWordInfo.evalData.vowelSlip.heard).mark})
                  </strong>
                </span>
              )}
              {selectedWordInfo.evalData.status === "wrong_word" &&
                selectedWordInfo.evalData.heardText && (
                  <span className="text-xs text-rose-200 bg-rose-500/20 border border-rose-400/40 rounded-lg px-2 py-0.5">
                    Heard: <span className="font-arabic text-sm">{selectedWordInfo.evalData.heardText}</span>
                  </span>
                )}
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              await stopActiveSession();
              onPlayAndLoopAyah(selectedWordInfo.target.ayahNumber);
            }}
            className="min-h-10 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
          >
            <Repeat1 className="w-3.5 h-3.5" />
            <span>Listen &amp; Loop Ayah {selectedWordInfo.target.ayahNumber}</span>
          </button>
        </div>
      )}

      {/* Color Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          Correct
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-violet-400" />
          Vowel Ending Slip (Offline AI)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          Skipped Word
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
          Wrong Word
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
          Peeked
        </span>
      </div>

      {/* Session Mistake Review List */}
      {showMistakeDrawer && sessionStats.flagged.length > 0 && (
        <div className="rounded-2xl bg-slate-900/95 border border-amber-500/35 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Session Mistake Review ({sessionStats.flagged.length})
            </h4>
            <button
              type="button"
              onClick={() => setShowMistakeDrawer(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Hide
            </button>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {sessionStats.flagged.map(({ target, evalData }) => (
              <div
                key={target.id}
                className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-arabic text-lg text-white">
                    {target.displayUthmani}
                  </span>
                  <div className="text-[11px]">
                    <span className="font-bold text-slate-200">Ayah {target.ayahNumber}</span>
                    <span className="text-slate-400"> · </span>
                    {evalData.status === "vowel_mistake" && evalData.vowelSlip ? (
                      <span className="text-violet-300">
                        Expected {getVowelDisplayInfo(evalData.vowelSlip.expected).label} (
                        {getVowelDisplayInfo(evalData.vowelSlip.expected).mark}), heard{" "}
                        {getVowelDisplayInfo(evalData.vowelSlip.heard).label} (
                        {getVowelDisplayInfo(evalData.vowelSlip.heard).mark})
                      </span>
                    ) : evalData.status === "skipped" ? (
                      <span className="text-amber-300">Skipped word</span>
                    ) : (
                      <span className="text-rose-300">
                        Wrong word
                        {evalData.heardText ? ` (heard ${evalData.heardText})` : ""}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await stopActiveSession();
                    onPlayAndLoopAyah(target.ayahNumber);
                  }}
                  className="min-h-9 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-300 text-xs font-semibold flex items-center gap-1 transition"
                >
                  <Repeat1 className="w-3 h-3" />
                  <span>Loop Ayah</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
