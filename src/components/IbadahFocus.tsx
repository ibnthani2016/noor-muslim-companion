"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  FocusAmbientMode,
  FocusLockConfig,
  FocusScheduleConfig,
  PrayerTimeItem,
} from "@/types";
import {
  DEFAULT_FOCUS_CONFIG,
  DISTRACTION_APPS,
  formatFocusTimer,
  generateFocusSalt,
  hashFocusPin,
  isValidFocusPin,
  isWithinFocusSchedule,
  loadFocusConfig,
  RAMADAN_FOCUS_PRESETS,
  saveFocusConfig,
  verifyFocusPin,
} from "@/utils/focusLock";
import {
  FocusGuardStatus,
  getFocusGuardStatus,
  isAndroidFocusGuardSupported,
  openOverlaySettings,
  openUsageAccessSettings,
  resolveBlockedPackages,
  startAndroidFocusGuard,
  stopAndroidFocusGuard,
} from "@/utils/focusGuard";
import { showToast } from "@/components/ToastHost";
import {
  ShieldCheck,
  Lock,
  Unlock,
  Clock,
  Volume2,
  VolumeX,
  Plus,
  Check,
  Sparkles,
  Play,
  Square,
  KeyRound,
  AlertCircle,
  CalendarClock,
  Smartphone,
  Flame,
  X,
} from "lucide-react";

interface IbadahFocusProps {
  prayers: PrayerTimeItem[];
  onActiveSessionChange?: (isActive: boolean) => void;
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120];

const FOCUS_REMINDERS = [
  {
    arabic: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
    english: "Unquestionably, by the remembrance of Allah hearts are assured.",
    ref: "Surah Ar-Ra'd (13:28)",
  },
  {
    arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
    english: "Glory be to Allah and praise Him; Glory be to Allah the Supreme.",
    ref: "Sahih al-Bukhari",
  },
  {
    arabic: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي",
    english: "My Lord, expand for me my chest and ease for me my task.",
    ref: "Surah Ta-Ha (20:25-26)",
  },
  {
    arabic: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي",
    english: "O Allah, You are Forgiving and love forgiveness, so forgive me.",
    ref: "Jami' at-Tirmidhi",
  },
];

const FOCUS_GUARD_AUTO_KEY = "noor_focus_guard_auto_v1";
type PinModalMode = "enable" | "disable" | "change" | "exit-session" | "stop-guard" | null;

export const IbadahFocus: React.FC<IbadahFocusProps> = ({
  prayers,
  onActiveSessionChange,
}) => {
  const [config, setConfig] = useState<FocusLockConfig>(DEFAULT_FOCUS_CONFIG);
  const [hydrated, setHydrated] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState<number>(30);
  const [ambientMode, setAmbientMode] = useState<FocusAmbientMode>("silence");
  const [isAmbientMuted, setIsAmbientMuted] = useState(false);
  const [customAppInput, setCustomAppInput] = useState("");
  const [nowMs, setNowMs] = useState<number>(0);
  const [isAndroidNative, setIsAndroidNative] = useState<boolean>(false);
  const [autoBlockEnabled, setAutoBlockEnabled] = useState<boolean>(true);
  const [guardStatus, setGuardStatus] = useState<FocusGuardStatus>({
    supported: false,
    hasUsageAccess: false,
    hasOverlayPermission: false,
    isRunning: false,
    endAtMs: 0,
    packageCount: 0,
  });

  const refreshGuardStatus = useCallback(async () => {
    const supported = isAndroidFocusGuardSupported();
    setIsAndroidNative(supported);
    if (!supported) return;
    const status = await getFocusGuardStatus();
    setGuardStatus(status);
  }, []);

  // PIN modal state
  const [pinModalMode, setPinModalMode] = useState<PinModalMode>(null);
  const [currentPinInput, setCurrentPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);

  // Offline Web Audio refs (rain noise & completion / reminder chimes)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rainSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const bellIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setNowMs(Date.now());
      const loaded = loadFocusConfig();
      // If an active session already ended while the tab was closed, finalize it cleanly
      if (loaded.activeSession && Date.now() >= loaded.activeSession.endAt) {
        const completedMins = loaded.activeSession.durationMinutes;
        const finalized: FocusLockConfig = {
          ...loaded,
          activeSession: null,
          totalFocusMinutes: loaded.totalFocusMinutes + completedMins,
          sessionsCompleted: loaded.sessionsCompleted + 1,
        };
        saveFocusConfig(finalized);
        setConfig(finalized);
      } else {
        setConfig(loaded);
      }
      setHydrated(true);
      const savedAuto = localStorage.getItem(FOCUS_GUARD_AUTO_KEY);
      if (savedAuto !== null) setAutoBlockEnabled(savedAuto === "true");
      void refreshGuardStatus();
    });
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshGuardStatus();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshGuardStatus]);

  const persistConfig = useCallback((updater: (prev: FocusLockConfig) => FocusLockConfig) => {
    setConfig((prev) => {
      const next = updater(prev);
      saveFocusConfig(next);
      return next;
    });
  }, []);

  const playGentleChime = useCallback((doubleTone = false) => {
    if (typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      const playTone = (freq: number, startOffset: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + startOffset + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + 1.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + startOffset);
        osc.stop(ctx.currentTime + startOffset + 1.85);
      };
      playTone(528, 0);
      if (doubleTone) {
        playTone(660, 0.35);
      }
    } catch {
      // Ignore Web Audio autoplay blocks
    }
  }, []);

  const stopAmbientAudio = useCallback(() => {
    if (rainSourceRef.current) {
      try {
        rainSourceRef.current.stop();
        rainSourceRef.current.disconnect();
      } catch {
        // Already stopped
      }
      rainSourceRef.current = null;
    }
    if (bellIntervalRef.current) {
      clearInterval(bellIntervalRef.current);
      bellIntervalRef.current = null;
    }
  }, []);

  const startAmbientAudio = useCallback(
    (mode: FocusAmbientMode) => {
      stopAmbientAudio();
      if (mode === "silence" || isAmbientMuted || typeof window === "undefined") return;

      if (mode === "dhikr-bell") {
        playGentleChime(false);
        bellIntervalRef.current = setInterval(() => playGentleChime(false), 5 * 60 * 1000);
        return;
      }

      // Soft Rain: filtered white noise generated 100% offline in Web Audio
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 0.35;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 650;

        const gain = ctx.createGain();
        gain.gain.value = 0.22;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
        rainSourceRef.current = noise;
      } catch {
        // Ignore browser audio errors
      }
    },
    [isAmbientMuted, playGentleChime, stopAmbientAudio]
  );

  // Sync Wake Lock notification to parent & manage ambient sound lifecycle
  useEffect(() => {
    const isActive = Boolean(config.activeSession);
    onActiveSessionChange?.(isActive);
    if (config.activeSession) {
      startAmbientAudio(config.activeSession.ambientMode);
    } else {
      stopAmbientAudio();
    }
    return () => {
      stopAmbientAudio();
    };
  }, [config.activeSession, isAmbientMuted, onActiveSessionChange, startAmbientAudio, stopAmbientAudio]);

  // 1-second timer tick for active focus session & live schedule indicator
  useEffect(() => {
    const interval = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (config.activeSession && current >= config.activeSession.endAt) {
        const finishedMins = config.activeSession.durationMinutes;
        stopAmbientAudio();
        playGentleChime(true);
        void stopAndroidFocusGuard().then(() => refreshGuardStatus());
        persistConfig((prev) => ({
          ...prev,
          activeSession: null,
          totalFocusMinutes: prev.totalFocusMinutes + finishedMins,
          sessionsCompleted: prev.sessionsCompleted + 1,
        }));
        showToast(`MashaAllah! Completed ${finishedMins} min Ibadah Focus session.`, "success");
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [config.activeSession, persistConfig, playGentleChime, refreshGuardStatus, stopAmbientAudio]);

  // Close PIN modal on Escape (except never bypass an active locked focus session!)
  useEffect(() => {
    if (!pinModalMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPinModalMode(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pinModalMode]);

  const fajrTime = prayers.find((p) => p.id === "fajr")?.time || null;
  const maghribTime = prayers.find((p) => p.id === "maghrib")?.time || null;

  const isScheduleCurrentlyActive = useMemo(
    () => isWithinFocusSchedule(config.schedule, new Date(nowMs), fajrTime, maghribTime),
    [config.schedule, nowMs, fajrTime, maghribTime]
  );

  const openPinModal = (mode: PinModalMode) => {
    setCurrentPinInput("");
    setNewPinInput("");
    setConfirmPinInput("");
    setPinError("");
    setPinModalMode(mode);
  };

  const handlePinModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isVerifyingPin || !pinModalMode) return;
    setPinError("");
    setIsVerifyingPin(true);

    try {
      if (pinModalMode === "enable") {
        if (!isValidFocusPin(newPinInput)) {
          setPinError("PIN must be 4 to 6 digits.");
          return;
        }
        if (newPinInput !== confirmPinInput) {
          setPinError("PIN entries do not match.");
          return;
        }
        const salt = generateFocusSalt();
        const hash = await hashFocusPin(newPinInput, salt);
        persistConfig((prev) => ({
          ...prev,
          enabled: true,
          pinSalt: salt,
          pinHash: hash,
        }));
        setPinModalMode(null);
        showToast("Focus PIN Lock enabled (stored securely as a salted hash).", "success");
      } else if (pinModalMode === "disable") {
        const ok = await verifyFocusPin(currentPinInput, config);
        if (!ok) {
          setPinError("Incorrect PIN. Try again.");
          return;
        }
        persistConfig((prev) => ({
          ...prev,
          enabled: false,
        }));
        setPinModalMode(null);
        showToast("Focus PIN Lock disabled.", "info");
      } else if (pinModalMode === "change") {
        const ok = await verifyFocusPin(currentPinInput, config);
        if (!ok) {
          setPinError("Current PIN is incorrect.");
          return;
        }
        if (!isValidFocusPin(newPinInput)) {
          setPinError("New PIN must be 4 to 6 digits.");
          return;
        }
        if (newPinInput !== confirmPinInput) {
          setPinError("New PIN entries do not match.");
          return;
        }
        const salt = generateFocusSalt();
        const hash = await hashFocusPin(newPinInput, salt);
        persistConfig((prev) => ({
          ...prev,
          pinSalt: salt,
          pinHash: hash,
        }));
        setPinModalMode(null);
        showToast("Focus PIN updated.", "success");
      } else if (pinModalMode === "exit-session") {
        const ok = await verifyFocusPin(currentPinInput, config);
        if (!ok) {
          setPinError("Incorrect PIN. Stay focused or enter your PIN.");
          return;
        }
        stopAmbientAudio();
        await stopAndroidFocusGuard();
        await refreshGuardStatus();
        persistConfig((prev) => ({ ...prev, activeSession: null }));
        setPinModalMode(null);
        showToast("Focus session ended.", "info");
      } else if (pinModalMode === "stop-guard") {
        const ok = await verifyFocusPin(currentPinInput, config);
        if (!ok) {
          setPinError("Incorrect PIN. App guard remains active.");
          return;
        }
        await stopAndroidFocusGuard();
        await refreshGuardStatus();
        setPinModalMode(null);
        showToast("Android App Blocking Guard stopped.", "info");
      }
    } finally {
      setIsVerifyingPin(false);
    }
  };

  const handleStartSession = () => {
    const startedAt = Date.now();
    const endAt = startedAt + selectedDuration * 60 * 1000;
    setIsAmbientMuted(false);
    persistConfig((prev) => ({
      ...prev,
      activeSession: {
        startedAt,
        durationMinutes: selectedDuration,
        endAt,
        ambientMode,
      },
    }));
    if (isAndroidNative && autoBlockEnabled) {
      void startAndroidFocusGuard({
        lockedAppIds: config.lockedApps,
        endAtMs: endAt,
        label: "Ibadah Focus",
      }).then((res) => {
        void refreshGuardStatus();
        if (res.started) {
          showToast(
            `Started ${selectedDuration} min session with Android app blocking (${res.packageCount} package(s)).`,
            "success"
          );
        } else if (res.reason === "permissions_missing") {
          showToast(
            "Session started. Grant Usage Access and Display Over Apps below to block other apps.",
            "info"
          );
        }
      });
      return;
    }
    showToast(`Started ${selectedDuration} min Ibadah Focus session.`, "success");
  };

  const handleRequestEndSession = () => {
    if (config.enabled) {
      openPinModal("exit-session");
    } else {
      stopAmbientAudio();
      void stopAndroidFocusGuard().then(() => refreshGuardStatus());
      persistConfig((prev) => ({ ...prev, activeSession: null }));
      showToast("Focus session ended.", "info");
    }
  };

  const handleToggleAutoBlock = () => {
    const next = !autoBlockEnabled;
    setAutoBlockEnabled(next);
    if (typeof window !== "undefined") {
      localStorage.setItem(FOCUS_GUARD_AUTO_KEY, String(next));
    }
  };

  const handleManualStartGuard = async () => {
    const endAt = config.activeSession?.endAt || 0;
    const res = await startAndroidFocusGuard({
      lockedAppIds: config.lockedApps,
      endAtMs: endAt,
      label: config.activeSession ? "Ibadah Focus" : "Scheduled Focus",
    });
    await refreshGuardStatus();
    if (res.started) {
      showToast(
        `App guard active for ${res.packageCount} selected app package(s).`,
        "success"
      );
    } else if (res.reason === "permissions_missing") {
      showToast("Grant both Usage Access and Display Over Apps first.", "error");
    } else if (res.reason === "no_packages") {
      showToast("Select at least one app below (or enter a package like com.reddit.frontpage).", "info");
    } else {
      showToast("Could not start Android App Blocking Guard.", "error");
    }
  };

  const handleManualStopGuard = async () => {
    if (config.enabled) {
      openPinModal("stop-guard");
      return;
    }
    await stopAndroidFocusGuard();
    await refreshGuardStatus();
    showToast("Android App Blocking Guard stopped.", "info");
  };

  const toggleDistractionApp = (appId: string) => {
    persistConfig((prev) => {
      const exists = prev.lockedApps.includes(appId);
      return {
        ...prev,
        lockedApps: exists
          ? prev.lockedApps.filter((id) => id !== appId)
          : [...prev.lockedApps, appId],
      };
    });
  };

  const handleAddCustomApp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customAppInput.trim();
    if (!cleaned) return;
    const key = `custom:${cleaned}`;
    if (!config.lockedApps.includes(key)) {
      persistConfig((prev) => ({
        ...prev,
        lockedApps: [...prev.lockedApps, key],
      }));
    }
    setCustomAppInput("");
  };

  const handleUpdateSchedule = (nextSchedule: FocusScheduleConfig) => {
    persistConfig((prev) => ({ ...prev, schedule: nextSchedule }));
  };

  const toggleScheduleDay = (dayIdx: number) => {
    const existing = config.schedule.days || [0, 1, 2, 3, 4, 5, 6];
    const next = existing.includes(dayIdx)
      ? existing.filter((d) => d !== dayIdx)
      : [...existing, dayIdx].sort((a, b) => a - b);
    handleUpdateSchedule({ ...config.schedule, days: next.length > 0 ? next : [dayIdx] });
  };

  const activeRemainingSec = config.activeSession
    ? Math.max(0, Math.ceil((config.activeSession.endAt - nowMs) / 1000))
    : 0;
  const activeTotalSec = config.activeSession ? config.activeSession.durationMinutes * 60 : 1;
  const activeProgressPct = config.activeSession
    ? Math.min(100, Math.max(0, ((activeTotalSec - activeRemainingSec) / activeTotalSec) * 100))
    : 0;

  const activeReminderIdx = config.activeSession
    ? Math.floor(((activeTotalSec - activeRemainingSec) || 0) / 30) % FOCUS_REMINDERS.length
    : 0;
  const activeReminder = FOCUS_REMINDERS[activeReminderIdx];

  const customApps = config.lockedApps
    .filter((id) => id.startsWith("custom:"))
    .map((id) => ({ id, name: id.slice("custom:".length) }));

  if (!hydrated) {
    return (
      <div className="py-12 flex items-center justify-center text-xs text-slate-400">
        Loading Ibadah Focus...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border border-emerald-700/40 p-6 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Ibadah Focus &amp; App Lock Mode</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Guard Your Worship Time
            </h2>
            <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
              Launch a full-screen, Wake-Lock-protected worship sanctuary with a PIN-locked exit,
              ambient soundscapes, and fasting-hours scheduling.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="rounded-2xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5 text-center">
              <div className="text-lg font-mono font-bold text-emerald-300">
                {config.sessionsCompleted}
              </div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Sessions</div>
            </div>
            <div className="rounded-2xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5 text-center">
              <div className="text-lg font-mono font-bold text-amber-300 flex items-center gap-1 justify-center">
                <Flame className="w-4 h-4" />
                <span>{config.totalFocusMinutes}m</span>
              </div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Focused</div>
            </div>
          </div>
        </div>

        {/* Live Schedule Indicator */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border text-xs ${
            isScheduleCurrentlyActive
              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
              : "bg-slate-950/60 border-slate-800 text-slate-300"
          }`}
        >
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Schedule Status:{" "}
              <strong className="text-white">
                {isScheduleCurrentlyActive ? "Active Focus Window" : "Outside Focus Window"}
              </strong>
              {config.schedule.type === "ramadan-hours" && fajrTime && maghribTime && (
                <span className="text-slate-300">
                  {" "}
                  (Fajr {fajrTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} to
                  Maghrib {maghribTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})
                </span>
              )}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
              config.enabled
                ? "bg-emerald-600/30 text-emerald-200 border border-emerald-500/40"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            {config.enabled ? "PIN Guard On" : "PIN Guard Off"}
          </span>
        </div>
      </div>

      {/* Honest Platform Scope Notice */}
      <div className="rounded-2xl bg-slate-900/70 border border-amber-500/30 p-3.5 flex items-start gap-2.5 text-xs text-slate-300">
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-amber-200">How blocking works:</strong>{" "}
          {isAndroidNative
            ? "On Android, grant Usage Access and Display Over Apps below so Noor can show a calm focus shield whenever you open selected distracting apps during a session. System Settings, calls, SMS, and your home screen are never blocked."
            : "On web browsers and iOS Safari, Ibadah Focus locks this full-screen worship timer with your PIN and keeps your screen awake. For OS-level app blocking on iPhone, pair it with Apple Focus Mode or Screen Time."}
        </p>
      </div>

      {/* Native Android App Blocking Guard Card */}
      {isAndroidNative && (
        <div className="rounded-3xl bg-slate-900/85 border border-emerald-500/35 p-5 space-y-4 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Android App Blocking Guard</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Uses Android Usage Access to detect app launches and Display Over Apps to place a calm Noor reminder shield over paused apps. Never reads messages or blocks calls.
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                guardStatus.isRunning
                  ? "bg-emerald-500/20 border border-emerald-400/50 text-emerald-200"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {guardStatus.isRunning ? "Guard Active" : "Guard Idle"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-white">Usage Access</div>
                <div className="text-[10px] text-slate-400">
                  {guardStatus.hasUsageAccess ? "Permission granted" : "Needed to detect paused apps"}
                </div>
              </div>
              {guardStatus.hasUsageAccess ? (
                <span className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold text-[10px]">
                  Granted
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void openUsageAccessSettings()}
                  className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[11px] transition shrink-0"
                >
                  Grant
                </button>
              )}
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-white">Display Over Apps</div>
                <div className="text-[10px] text-slate-400">
                  {guardStatus.hasOverlayPermission ? "Permission granted" : "Needed to show focus shield"}
                </div>
              </div>
              {guardStatus.hasOverlayPermission ? (
                <span className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold text-[10px]">
                  Granted
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void openOverlaySettings()}
                  className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[11px] transition shrink-0"
                >
                  Grant
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={autoBlockEnabled}
                onChange={handleToggleAutoBlock}
                className="w-4 h-4 accent-emerald-500"
              />
              <span>Auto-start blocking when I begin a focus session</span>
            </label>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400">
                {resolveBlockedPackages(config.lockedApps).length} package(s) ready
              </span>
              {guardStatus.isRunning ? (
                <button
                  type="button"
                  onClick={() => void handleManualStopGuard()}
                  className="px-3.5 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 text-xs font-bold transition"
                >
                  {config.enabled ? "Stop Guard (PIN)" : "Stop Guard"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleManualStartGuard()}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition"
                >
                  Start Guard Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Start Worship Session Card */}
      <div className="rounded-3xl bg-slate-900/85 border border-slate-800 p-5 sm:p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>Start Distraction-Free Session</span>
          </h3>
          <span className="text-xs font-mono text-emerald-300">{selectedDuration} minutes</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {DURATION_OPTIONS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => setSelectedDuration(mins)}
              className={`min-h-11 rounded-2xl text-xs font-bold border transition active:scale-95 ${
                selectedDuration === mins
                  ? "bg-emerald-600 border-emerald-400 text-white shadow-md shadow-emerald-700/30"
                  : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
              }`}
            >
              {mins >= 60 ? `${mins / 60}h${mins % 60 ? " 30m" : ""}` : `${mins}m`}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 block">
            Ambient Sanctuary Audio (100% Offline)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                { id: "silence", label: "Pure Silence", desc: "Zero audio distractions" },
                { id: "soft-rain", label: "Soft Rain", desc: "Gentle filtered white noise" },
                { id: "dhikr-bell", label: "Dhikr Chime", desc: "Soft bell every 5 minutes" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAmbientMode(opt.id)}
                className={`p-3 rounded-2xl border text-left transition ${
                  ambientMode === opt.id
                    ? "bg-emerald-950/70 border-emerald-500 text-white"
                    : "bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                <div className="text-xs font-bold">{opt.label}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartSession}
          className="w-full min-h-12 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-700/30 transition active:scale-[0.99]"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>Begin {selectedDuration}-Minute Ibadah Focus</span>
        </button>
      </div>

      {/* PIN Lock & Schedule Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* PIN Protection Card */}
        <div className="rounded-3xl bg-slate-900/85 border border-slate-800 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2.5 rounded-2xl ${
                  config.enabled
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {config.enabled ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">4-to-6 Digit PIN Lock</h3>
                <p className="text-xs text-slate-400">
                  {config.enabled
                    ? "Required to exit active focus sessions early"
                    : "Add a PIN so you cannot quit sessions impulsively"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!config.enabled ? (
              <button
                type="button"
                onClick={() => openPinModal("enable")}
                className="flex-1 min-h-10 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <KeyRound className="w-4 h-4" />
                <span>Enable PIN Lock</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openPinModal("change")}
                  className="flex-1 min-h-10 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition"
                >
                  Change PIN
                </button>
                <button
                  type="button"
                  onClick={() => openPinModal("disable")}
                  className="flex-1 min-h-10 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-semibold transition"
                >
                  Disable Lock
                </button>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Stored on your device as a salted cryptographic hash (never plaintext).
          </p>
        </div>

        {/* Ramadan & Custom Schedule Presets Card */}
        <div className="rounded-3xl bg-slate-900/85 border border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-emerald-400" />
            <span>Focus Schedule Presets</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {RAMADAN_FOCUS_PRESETS.map((preset) => {
              const selected =
                config.schedule.type === preset.schedule.type &&
                (preset.id !== "weekends" ||
                  (config.schedule.days?.length === 2 &&
                    config.schedule.days.includes(0) &&
                    config.schedule.days.includes(6))) &&
                (preset.id !== "custom" ||
                  !(
                    config.schedule.days?.length === 2 &&
                    config.schedule.days.includes(0) &&
                    config.schedule.days.includes(6)
                  ));
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleUpdateSchedule(preset.schedule)}
                  className={`p-3 rounded-2xl border text-left transition ${
                    selected
                      ? "bg-emerald-950/70 border-emerald-500 text-white"
                      : "bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <div className="text-xs font-bold">{preset.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    {preset.description}
                  </div>
                </button>
              );
            })}
          </div>

          {config.schedule.type === "scheduled" && (
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400 font-semibold block">Start Time</span>
                  <input
                    type="time"
                    value={config.schedule.startTime || "05:00"}
                    onChange={(e) =>
                      handleUpdateSchedule({ ...config.schedule, startTime: e.target.value })
                    }
                    className="w-full min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400 font-semibold block">End Time</span>
                  <input
                    type="time"
                    value={config.schedule.endTime || "19:00"}
                    onChange={(e) =>
                      handleUpdateSchedule({ ...config.schedule, endTime: e.target.value })
                    }
                    className="w-full min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DAY_LABELS.map((label, idx) => {
                  const active = (config.schedule.days || [0, 1, 2, 3, 4, 5, 6]).includes(idx);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleScheduleDay(idx)}
                      className={`min-h-8 px-2.5 rounded-lg text-[11px] font-semibold border transition ${
                        active
                          ? "bg-emerald-600/30 border-emerald-400 text-emerald-200"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Distraction Checklist */}
      <div className="rounded-3xl bg-slate-900/85 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-400" />
              <span>Distracting Apps Commitment List</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Select the apps you commit to staying away from during fasting and focus sessions.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
            {config.lockedApps.length} selected
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {DISTRACTION_APPS.map((app) => {
            const isLocked = config.lockedApps.includes(app.id);
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => toggleDistractionApp(app.id)}
                className={`p-3 rounded-2xl border text-left transition active:scale-95 flex flex-col justify-between gap-1.5 ${
                  isLocked
                    ? "bg-rose-950/40 border-rose-500/50 text-white"
                    : "bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    {app.category}
                  </span>
                  {isLocked ? (
                    <Lock className="w-3.5 h-3.5 text-rose-400" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-slate-600" />
                  )}
                </div>
                <span className="text-xs font-bold truncate">{app.name}</span>
              </button>
            );
          })}
        </div>

        {customApps.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {customApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => toggleDistractionApp(app.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 hover:bg-rose-900/50 transition"
              >
                <Lock className="w-3 h-3" />
                <span>{app.name}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleAddCustomApp} className="flex gap-2">
          <input
            type="text"
            value={customAppInput}
            onChange={(e) => setCustomAppInput(e.target.value)}
            placeholder="Add app name or Android package (e.g. com.reddit.frontpage)..."
            maxLength={64}
            className="flex-1 min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="min-h-10 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 text-xs font-semibold flex items-center gap-1 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </form>
      </div>

      {/* Full-Screen Distraction-Free Ibadah Focus Sanctuary Overlay */}
      {config.activeSession && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Active Ibadah Focus Session"
          className="preserve-dark fixed inset-0 z-50 bg-gradient-to-b from-slate-950 via-emerald-950/90 to-slate-950 flex flex-col items-center justify-between p-6 text-center"
        >
          <div className="w-full max-w-lg flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ibadah Sanctuary Active</span>
            </span>

            {config.activeSession.ambientMode !== "silence" && (
              <button
                type="button"
                onClick={() => setIsAmbientMuted((m) => !m)}
                className="min-h-9 px-3 rounded-xl bg-slate-900/80 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
              >
                {isAmbientMuted ? (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                )}
                <span>{isAmbientMuted ? "Muted" : "Ambient On"}</span>
              </button>
            )}
          </div>

          {/* Central Circular Progress Timer */}
          <div className="space-y-6 flex flex-col items-center max-w-md w-full">
            <div className="relative w-60 h-60 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="6"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 52}
                  strokeDashoffset={2 * Math.PI * 52 * (1 - activeProgressPct / 100)}
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-mono font-extrabold text-white tracking-tight">
                  {formatFocusTimer(activeRemainingSec)}
                </span>
                <span className="text-[11px] uppercase tracking-widest text-emerald-300 mt-1">
                  Remaining
                </span>
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900/60 border border-emerald-500/20 p-5 space-y-2 w-full">
              <p className="font-arabic text-xl text-emerald-200 leading-loose">
                {activeReminder.arabic}
              </p>
              <p className="text-xs text-slate-300 italic">&ldquo;{activeReminder.english}&rdquo;</p>
              <p className="text-[10px] text-emerald-400/80 font-semibold">{activeReminder.ref}</p>
            </div>
          </div>

          <div className="w-full max-w-sm space-y-2">
            <button
              type="button"
              onClick={handleRequestEndSession}
              className="w-full min-h-12 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition"
            >
              {config.enabled ? <Lock className="w-4 h-4 text-amber-400" /> : <Square className="w-4 h-4 text-rose-400" />}
              <span>{config.enabled ? "Unlock & End Early (PIN)" : "End Focus Session"}</span>
            </button>
            <p className="text-[11px] text-slate-400">
              Screen Wake Lock active while you stay on this page.
            </p>
          </div>
        </div>
      )}

      {/* PIN Modal (Enable / Change / Disable / Unlock Early Exit) */}
      {pinModalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Focus PIN Security"
          onClick={() => setPinModalMode(null)}
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handlePinModalSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <div className="text-center space-y-1">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-2">
                <KeyRound className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-white">
                {pinModalMode === "enable"
                  ? "Create Focus PIN"
                  : pinModalMode === "change"
                  ? "Change Focus PIN"
                  : pinModalMode === "disable"
                  ? "Disable PIN Lock"
                  : pinModalMode === "stop-guard"
                  ? "Enter PIN to Stop App Guard"
                  : "Enter PIN to Exit Early"}
              </h4>
              <p className="text-xs text-slate-400">
                {pinModalMode === "enable"
                  ? "Choose a 4 to 6 digit numeric PIN."
                  : "Verify your current PIN to continue."}
              </p>
            </div>

            {(pinModalMode === "disable" ||
              pinModalMode === "change" ||
              pinModalMode === "exit-session" ||
              pinModalMode === "stop-guard") && (
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                autoFocus
                value={currentPinInput}
                onChange={(e) => {
                  setCurrentPinInput(e.target.value.replace(/\D/g, ""));
                  setPinError("");
                }}
                placeholder="Current PIN"
                aria-label="Current PIN"
                className="w-full min-h-11 rounded-xl bg-slate-950 border border-slate-700 px-4 text-center text-lg font-mono tracking-[0.4em] text-white focus:outline-none focus:border-emerald-500"
              />
            )}

            {(pinModalMode === "enable" || pinModalMode === "change") && (
              <>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  autoFocus={pinModalMode === "enable"}
                  value={newPinInput}
                  onChange={(e) => {
                    setNewPinInput(e.target.value.replace(/\D/g, ""));
                    setPinError("");
                  }}
                  placeholder={pinModalMode === "change" ? "New PIN (4-6 digits)" : "Enter PIN (4-6 digits)"}
                  aria-label="New PIN"
                  className="w-full min-h-11 rounded-xl bg-slate-950 border border-slate-700 px-4 text-center text-lg font-mono tracking-[0.4em] text-white focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={confirmPinInput}
                  onChange={(e) => {
                    setConfirmPinInput(e.target.value.replace(/\D/g, ""));
                    setPinError("");
                  }}
                  placeholder="Confirm PIN"
                  aria-label="Confirm PIN"
                  className="w-full min-h-11 rounded-xl bg-slate-950 border border-slate-700 px-4 text-center text-lg font-mono tracking-[0.4em] text-white focus:outline-none focus:border-emerald-500"
                />
              </>
            )}

            {pinError && (
              <p className="text-xs text-rose-400 text-center font-medium">{pinError}</p>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPinModalMode(null)}
                className="flex-1 min-h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isVerifyingPin}
                className="flex-1 min-h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50"
              >
                {isVerifyingPin
                  ? "Checking..."
                  : pinModalMode === "exit-session"
                  ? "Unlock & Exit"
                  : pinModalMode === "stop-guard"
                  ? "Stop Guard"
                  : pinModalMode === "disable"
                  ? "Disable"
                  : "Save PIN"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
