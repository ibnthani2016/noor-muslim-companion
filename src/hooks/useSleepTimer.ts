"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clampSleepMinutes,
  computeFadeVolume,
  createSleepTimerEndMs,
  formatSleepCountdown,
  SLEEP_TIMER_FADE_MS,
  type SleepTimerMode,
} from "@/utils/sleepTimer";

export type SleepTimerExpireReason = "countdown" | "end-of-surah" | "end-of-quran";

interface UseSleepTimerOptions {
  /** Returns the active HTMLAudioElement so gentle fade-out and volume reset work automatically. */
  getAudioEl: () => HTMLAudioElement | null;
  /** Called once when the countdown expires, End of Surah finishes, or Surah 114 completes. */
  onExpire: (reason: SleepTimerExpireReason) => void;
}

export interface SleepTimerController {
  mode: SleepTimerMode;
  remainingMs: number;
  label: string | null;
  isFading: boolean;
  startMinutes: (minutes: number) => void;
  startEndOfSurah: () => void;
  startEndOfQuran: () => void;
  addMinutes: (extraMinutes: number) => void;
  cancel: () => void;
  /**
   * Call when the current Surah finishes. Stops cleanly for "end-of-surah" on any Surah,
   * or for "end-of-quran" once Surah 114 (An-Nas) completes, returning true to stop auto-advance.
   */
  consumeEndOfSurah: (surahNumber?: number) => boolean;
}

/**
 * Wall-clock sleep timer with smooth fade-out in the final 6 seconds.
 * Using Date.now() prevents drift when mobile browsers throttle background tabs.
 */
export function useSleepTimer({
  getAudioEl,
  onExpire,
}: UseSleepTimerOptions): SleepTimerController {
  const [mode, setMode] = useState<SleepTimerMode>("off");
  const [endAtMs, setEndAtMs] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState<number>(0);

  const modeRef = useRef<SleepTimerMode>("off");
  const endAtRef = useRef<number | null>(null);
  const onExpireRef = useRef(onExpire);
  const getAudioElRef = useRef(getAudioEl);

  useEffect(() => {
    modeRef.current = mode;
    endAtRef.current = endAtMs;
  }, [mode, endAtMs]);

  useEffect(() => {
    onExpireRef.current = onExpire;
    getAudioElRef.current = getAudioEl;
  }, [onExpire, getAudioEl]);

  const restoreVolume = useCallback(() => {
    const el = getAudioElRef.current();
    if (el) {
      try {
        el.volume = 1;
      } catch {
        // Ignore read-only volume platforms (e.g. some iOS WebViews)
      }
    }
  }, []);

  const cancel = useCallback(() => {
    modeRef.current = "off";
    endAtRef.current = null;
    setMode("off");
    setEndAtMs(null);
    setRemainingMs(0);
    restoreVolume();
  }, [restoreVolume]);

  const startMinutes = useCallback(
    (minutes: number) => {
      const clamped = clampSleepMinutes(minutes);
      const nextEnd = createSleepTimerEndMs(clamped);
      modeRef.current = "countdown";
      endAtRef.current = nextEnd;
      setMode("countdown");
      setEndAtMs(nextEnd);
      setRemainingMs(clamped * 60 * 1000);
      restoreVolume();
    },
    [restoreVolume]
  );

  const startEndOfSurah = useCallback(() => {
    modeRef.current = "end-of-surah";
    endAtRef.current = null;
    setMode("end-of-surah");
    setEndAtMs(null);
    setRemainingMs(0);
    restoreVolume();
  }, [restoreVolume]);

  const startEndOfQuran = useCallback(() => {
    modeRef.current = "end-of-quran";
    endAtRef.current = null;
    setMode("end-of-quran");
    setEndAtMs(null);
    setRemainingMs(0);
    restoreVolume();
  }, [restoreVolume]);

  const addMinutes = useCallback(
    (extraMinutes: number) => {
      if (modeRef.current !== "countdown" || endAtRef.current === null) {
        startMinutes(extraMinutes);
        return;
      }
      const nextEnd = Math.max(Date.now(), endAtRef.current) + extraMinutes * 60 * 1000;
      const cappedEnd = Math.min(nextEnd, createSleepTimerEndMs(180));
      endAtRef.current = cappedEnd;
      setEndAtMs(cappedEnd);
      setRemainingMs(Math.max(0, cappedEnd - Date.now()));
      restoreVolume();
    },
    [startMinutes, restoreVolume]
  );

  const consumeEndOfSurah = useCallback(
    (surahNumber?: number) => {
      if (modeRef.current === "end-of-surah") {
        modeRef.current = "off";
        endAtRef.current = null;
        setMode("off");
        setEndAtMs(null);
        setRemainingMs(0);
        restoreVolume();
        onExpireRef.current("end-of-surah");
        return true;
      }
      if (modeRef.current === "end-of-quran" && surahNumber === 114) {
        modeRef.current = "off";
        endAtRef.current = null;
        setMode("off");
        setEndAtMs(null);
        setRemainingMs(0);
        restoreVolume();
        onExpireRef.current("end-of-quran");
        return true;
      }
      return false;
    },
    [restoreVolume]
  );

  useEffect(() => {
    if (mode !== "countdown" || endAtMs === null) return;

    const tick = () => {
      const target = endAtRef.current;
      if (modeRef.current !== "countdown" || target === null) return;
      const left = target - Date.now();
      if (left <= 0) {
        modeRef.current = "off";
        endAtRef.current = null;
        setMode("off");
        setEndAtMs(null);
        setRemainingMs(0);
        onExpireRef.current("countdown");
        restoreVolume();
        return;
      }
      setRemainingMs(left);
      const el = getAudioElRef.current();
      if (el) {
        try {
          el.volume = computeFadeVolume(left, SLEEP_TIMER_FADE_MS);
        } catch {
          // Ignore read-only volume platforms
        }
      }
    };

    const intervalId = window.setInterval(tick, 500);
    const onVisibility = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [mode, endAtMs, restoreVolume]);

  const label =
    mode === "countdown"
      ? formatSleepCountdown(remainingMs)
      : mode === "end-of-surah"
      ? "End Surah"
      : mode === "end-of-quran"
      ? "End Quran"
      : null;

  const isFading =
    mode === "countdown" && remainingMs > 0 && remainingMs < SLEEP_TIMER_FADE_MS;

  return {
    mode,
    remainingMs,
    label,
    isFading,
    startMinutes,
    startEndOfSurah,
    startEndOfQuran,
    addMinutes,
    cancel,
    consumeEndOfSurah,
  };
}
