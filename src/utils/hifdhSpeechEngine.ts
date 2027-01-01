/**
 * Noor Companion — Instant 0 MB Arabic Speech Recognition Engine
 *
 * Bridges:
 * 1. Native Android/iOS via `@capacitor-community/speech-recognition` (`ar-SA`, `partialResults: true`)
 *    with an automatic silence-restart loop so pausing to recall an Ayah never kills the session.
 * 2. Desktop/Mobile Web browsers via `SpeechRecognition` / `webkitSpeechRecognition` (`ar-SA`).
 */

import { Capacitor } from "@capacitor/core";
import { SpeechRecognition as CapacitorSpeechRecognition } from "@capacitor-community/speech-recognition";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

interface BrowserSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: new () => BrowserSpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognitionInstance;
}

export interface InstantSpeechSupportInfo {
  supported: boolean;
  backend: "capacitor-native" | "web-speech-api" | "none";
  reason?: string;
}

export interface InstantSpeechSessionHandle {
  stop: () => Promise<void>;
  resetAccumulated: () => void;
}

export async function detectInstantSpeechSupport(): Promise<InstantSpeechSupportInfo> {
  if (typeof window === "undefined") {
    return { supported: false, backend: "none", reason: "Not running in a browser context." };
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const { available } = await CapacitorSpeechRecognition.available();
      if (available) {
        return { supported: true, backend: "capacitor-native" };
      }
      return {
        supported: false,
        backend: "none",
        reason:
          "Device speech service is unavailable on this phone. Switch to Offline Quran AI Mode instead.",
      };
    } catch {
      return {
        supported: false,
        backend: "none",
        reason: "Could not reach device speech service. Switch to Offline Quran AI Mode instead.",
      };
    }
  }

  const win = window as WindowWithSpeechRecognition;
  if (win.SpeechRecognition || win.webkitSpeechRecognition) {
    return { supported: true, backend: "web-speech-api" };
  }

  return {
    supported: false,
    backend: "none",
    reason:
      "This browser does not support Web Speech API. Use Chrome/Edge/Safari, the Noor Android app, or Offline Quran AI Mode.",
  };
}

export function triggerHifdhMistakeHaptic(enabled: boolean): void {
  if (!enabled || typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    navigator.vibrate([40, 35, 45]);
  } catch {
    // ignore unsupported haptic calls
  }
}

/**
 * Start a continuous Instant 0 MB Arabic (`ar-SA`) speech session that emits
 * live partial & finalized transcripts for real-time word-by-word Hifdh reveal.
 */
export async function startInstantSpeechSession(callbacks: {
  onTranscript: (fullSessionTranscript: string, isFinalSegment: boolean) => void;
  onListeningChange?: (listening: boolean) => void;
  onError?: (message: string) => void;
}): Promise<InstantSpeechSessionHandle> {
  const support = await detectInstantSpeechSupport();
  if (!support.supported) {
    throw new Error(support.reason || "Instant Speech Mode is not supported on this device.");
  }

  let stopped = false;
  let committedPrefix = "";
  let latestSegment = "";

  // --------------------------- Path A: Capacitor Native Android / iOS
  if (support.backend === "capacitor-native") {
    const perms = await CapacitorSpeechRecognition.checkPermissions();
    if (perms.speechRecognition !== "granted") {
      const requested = await CapacitorSpeechRecognition.requestPermissions();
      if (requested.speechRecognition !== "granted") {
        throw new Error(
          "Microphone permission is required for Hifdh Recite & Reveal. Allow microphone access and try again."
        );
      }
    }

    let restartTimer: ReturnType<typeof setTimeout> | null = null;
    let isRestarting = false;

    const partialListener = await CapacitorSpeechRecognition.addListener(
      "partialResults",
      (data: { matches?: string[] }) => {
        if (stopped) return;
        const best = (data.matches && data.matches[0]) || "";
        if (!best.trim()) return;
        latestSegment = best.trim();
        const combined = committedPrefix
          ? `${committedPrefix} ${latestSegment}`
          : latestSegment;
        callbacks.onTranscript(combined, false);
      }
    );

    const startNativeListening = async () => {
      if (stopped || isRestarting) return;
      isRestarting = true;
      try {
        callbacks.onListeningChange?.(true);
        await CapacitorSpeechRecognition.start({
          language: "ar-SA",
          maxResults: 3,
          partialResults: true,
          popup: false,
          prompt: "Recite from memory...",
        });
      } catch (err) {
        if (!stopped) {
          const msg = err instanceof Error ? err.message : String(err);
          // Android throws brief "No match" / "Speech timeout" when learner pauses to recall
          if (!/no match|timeout|busy|client/i.test(msg)) {
            callbacks.onError?.(msg);
          }
        }
      } finally {
        isRestarting = false;
      }
    };

    const stateListener = await CapacitorSpeechRecognition.addListener(
      "listeningState",
      (data: { status: "started" | "stopped" }) => {
        if (stopped) return;
        if (data.status === "started") {
          callbacks.onListeningChange?.(true);
        } else if (data.status === "stopped") {
          // Commit the finished utterance segment so alignment settles before restarting
          if (latestSegment) {
            committedPrefix = committedPrefix
              ? `${committedPrefix} ${latestSegment}`
              : latestSegment;
            latestSegment = "";
            callbacks.onTranscript(committedPrefix, true);
          }
          // Auto-restart after short breath so learner can pause to recall without losing session
          if (restartTimer) clearTimeout(restartTimer);
          restartTimer = setTimeout(() => {
            if (!stopped) {
              void startNativeListening();
            }
          }, 220);
        }
      }
    );

    void startNativeListening();

    return {
      resetAccumulated: () => {
        committedPrefix = "";
        latestSegment = "";
      },
      stop: async () => {
        if (stopped) return;
        stopped = true;
        if (restartTimer) clearTimeout(restartTimer);
        if (latestSegment) {
          committedPrefix = committedPrefix
            ? `${committedPrefix} ${latestSegment}`
            : latestSegment;
          latestSegment = "";
          callbacks.onTranscript(committedPrefix, true);
        }
        try {
          await partialListener.remove();
        } catch {
          // ignore
        }
        try {
          await stateListener.remove();
        } catch {
          // ignore
        }
        try {
          await CapacitorSpeechRecognition.stop();
        } catch {
          // ignore
        }
        callbacks.onListeningChange?.(false);
      },
    };
  }

  // --------------------------- Path B: Web Speech API (Desktop/Mobile Chrome, Edge, Safari)
  const win = window as WindowWithSpeechRecognition;
  const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!SpeechCtor) {
    throw new Error("Web Speech API is unavailable in this browser.");
  }

  let recognition: BrowserSpeechRecognitionInstance | null = null;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;

  const launchWebRecognizer = () => {
    if (stopped) return;
    const rec = new SpeechCtor();
    rec.lang = "ar-SA";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onstart = () => {
      if (!stopped) callbacks.onListeningChange?.(true);
    };

    rec.onresult = (event) => {
      if (stopped) return;
      let interim = "";
      let newlyFinalized = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = (res[0]?.transcript || "").trim();
        if (!text) continue;
        if (res.isFinal) {
          newlyFinalized = newlyFinalized ? `${newlyFinalized} ${text}` : text;
        } else {
          interim = interim ? `${interim} ${text}` : text;
        }
      }

      if (newlyFinalized) {
        committedPrefix = committedPrefix
          ? `${committedPrefix} ${newlyFinalized}`
          : newlyFinalized;
        latestSegment = "";
        callbacks.onTranscript(committedPrefix, true);
      }

      if (interim) {
        latestSegment = interim;
        const combined = committedPrefix ? `${committedPrefix} ${interim}` : interim;
        callbacks.onTranscript(combined, false);
      }
    };

    rec.onerror = (ev) => {
      if (stopped) return;
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        stopped = true;
        if (restartTimer) clearTimeout(restartTimer);
        try {
          rec.abort();
        } catch {
          // ignore
        }
        callbacks.onListeningChange?.(false);
        callbacks.onError?.(
          "Microphone access was blocked. Allow microphone permission in your browser settings and try again."
        );
      } else if (ev.error === "network") {
        stopped = true;
        if (restartTimer) clearTimeout(restartTimer);
        try {
          rec.abort();
        } catch {
          // ignore
        }
        callbacks.onListeningChange?.(false);
        const isEdgeOrNonChrome =
          typeof navigator !== "undefined" &&
          (/Edg\//.test(navigator.userAgent) || !/Chrome\//.test(navigator.userAgent));
        callbacks.onError?.(
          isEdgeOrNonChrome
            ? "Your browser's built-in Arabic speech service could not connect (common in Microsoft Edge and Brave). Switch to Offline Quran AI below, which runs directly in this browser with word and vowel checking, or use Google Chrome / the Noor Android app."
            : "Could not reach the browser's online Arabic speech server. Check your internet connection, or switch to Offline Quran AI below to recite 100% offline."
        );
      } else if (ev.error === "audio-capture") {
        stopped = true;
        if (restartTimer) clearTimeout(restartTimer);
        callbacks.onListeningChange?.(false);
        callbacks.onError?.(
          "No working microphone was detected. Check your device microphone input and try again."
        );
      } else if (ev.error === "language-not-supported") {
        stopped = true;
        if (restartTimer) clearTimeout(restartTimer);
        callbacks.onListeningChange?.(false);
        callbacks.onError?.(
          "Arabic (ar-SA) is not supported by this browser's built-in speech service. Switch to Offline Quran AI below."
        );
      } else if (ev.error !== "no-speech" && ev.error !== "aborted") {
        callbacks.onError?.(`Speech recognition notice: ${ev.error}`);
      }
    };

    rec.onend = () => {
      if (stopped) return;
      if (latestSegment) {
        committedPrefix = committedPrefix
          ? `${committedPrefix} ${latestSegment}`
          : latestSegment;
        latestSegment = "";
        callbacks.onTranscript(committedPrefix, true);
      }
      if (restartTimer) clearTimeout(restartTimer);
      restartTimer = setTimeout(() => {
        if (!stopped) launchWebRecognizer();
      }, 400);
    };

    recognition = rec;
    try {
      rec.start();
    } catch {
      // ignore double-start race
    }
  };

  launchWebRecognizer();

  return {
    resetAccumulated: () => {
      committedPrefix = "";
      latestSegment = "";
    },
    stop: async () => {
      if (stopped) return;
      stopped = true;
      if (restartTimer) clearTimeout(restartTimer);
      if (latestSegment) {
        committedPrefix = committedPrefix
          ? `${committedPrefix} ${latestSegment}`
          : latestSegment;
        latestSegment = "";
        callbacks.onTranscript(committedPrefix, true);
      }
      try {
        recognition?.stop();
      } catch {
        // ignore
      }
      recognition = null;
      callbacks.onListeningChange?.(false);
    },
  };
}
