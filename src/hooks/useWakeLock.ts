"use client";

import { useEffect, useRef, useState, useCallback } from "react";

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: "release", listener: () => void) => void;
}

/**
 * Screen Wake Lock Hook
 * Keeps the phone screen awake while actively reading Quran, reciting Adhkar, or aligning Qibla.
 * Supported on Android Chrome and iOS 16.4+ / iOS 18.4+ Standalone Home Screen PWAs.
 */
export function useWakeLock(shouldAcquire: boolean) {
  const [userEnabled, setUserEnabled] = useState<boolean>(true);
  const [isWakeLocked, setIsWakeLocked] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    const timerId = setTimeout(() => {
      setIsSupported(typeof navigator !== "undefined" && "wakeLock" in navigator);
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem("noor_wake_lock_enabled");
        if (saved !== null) {
          setUserEnabled(saved === "true");
        }
      }
    }, 0);
    return () => clearTimeout(timerId);
  }, []);

  const acquireLock = useCallback(async () => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    if (document.visibilityState !== "visible") return;
    if (sentinelRef.current && !sentinelRef.current.released) return;

    try {
      const nav = navigator as Navigator & {
        wakeLock: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
      };
      const sentinel = await nav.wakeLock.request("screen");
      sentinelRef.current = sentinel;
      setIsWakeLocked(true);
      sentinel.addEventListener("release", () => {
        setIsWakeLocked(false);
      });
    } catch {
      setIsWakeLocked(false);
    }
  }, []);

  const releaseLock = useCallback(async () => {
    if (sentinelRef.current && !sentinelRef.current.released) {
      try {
        await sentinelRef.current.release();
      } catch {
        // Ignore release race
      }
    }
    sentinelRef.current = null;
    setIsWakeLocked(false);
  }, []);

  useEffect(() => {
    const active = shouldAcquire && userEnabled;
    const timerId = setTimeout(() => {
      if (active) {
        void acquireLock();
      } else {
        void releaseLock();
      }
    }, 0);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && shouldAcquire && userEnabled) {
        void acquireLock();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      clearTimeout(timerId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (sentinelRef.current && !sentinelRef.current.released) {
        sentinelRef.current.release().catch(() => {});
      }
      sentinelRef.current = null;
    };
  }, [shouldAcquire, userEnabled, acquireLock, releaseLock]);

  const toggleWakeLockPreference = useCallback(() => {
    setUserEnabled((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("noor_wake_lock_enabled", String(next));
      }
      return next;
    });
  }, []);

  return {
    isSupported,
    isWakeLocked,
    wakeLockEnabled: userEnabled,
    toggleWakeLockPreference,
  };
}
