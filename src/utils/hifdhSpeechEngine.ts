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
  onaudiostart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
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
  onAudioLevel?: (level01: number) => void;
  onStatusText?: (status: string) => void;
  onError?: (message: string) => void;
}): Promise<InstantSpeechSessionHandle> {
  let stopped = false;
  let committedPrefix = "";
  let latestSegment = "";

  // --------------------------- Path A: Capacitor Native Android / iOS
  if (Capacitor.isNativePlatform()) {
    const support = await detectInstantSpeechSupport();
    if (!support.supported) {
      throw new Error(support.reason || "Instant Speech Mode is not supported on this device.");
    }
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
        callbacks.onStatusText?.("Hearing Arabic recitation...");
        callbacks.onTranscript(combined, false);
      }
    );

    const startNativeListening = async () => {
      if (stopped || isRestarting) return;
      isRestarting = true;
      try {
        callbacks.onListeningChange?.(true);
        callbacks.onStatusText?.("Mic active · recite aloud");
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

  // --------------------------- Path B: Web Speech API (Synchronous user-gesture start!)
  if (typeof window === "undefined") {
    throw new Error("Instant Speech Mode is only available in a browser or mobile app.");
  }
  const win = window as WindowWithSpeechRecognition;
  const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!SpeechCtor) {
    throw new Error(
      "This browser does not support Web Speech API. Switch to Offline Quran AI Mode, which runs locally inside this browser."
    );
  }

  let recognition: BrowserSpeechRecognitionInstance | null = null;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;
  let stallCheckTimer: ReturnType<typeof setTimeout> | null = null;
  let receivedAnyResult = false;
  let sawVoiceEnergy = false;

  // Optional parallel live microphone volume meter so the user immediately sees
  // whether their PC/phone microphone is unmuted and capturing their voice.
  let meterStream: MediaStream | null = null;
  let meterAudioCtx: AudioContext | null = null;
  let meterRafId: number | null = null;

  const stopMicMeter = () => {
    if (meterRafId !== null) {
      cancelAnimationFrame(meterRafId);
      meterRafId = null;
    }
    if (meterStream) {
      meterStream.getTracks().forEach((t) => t.stop());
      meterStream = null;
    }
    if (meterAudioCtx) {
      void meterAudioCtx.close().catch(() => {});
      meterAudioCtx = null;
    }
    callbacks.onAudioLevel?.(0);
  };

  const startMicMeter = () => {
    if (!callbacks.onAudioLevel || !navigator.mediaDevices?.getUserMedia) return;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        meterStream = stream;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        meterAudioCtx = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        const buf = new Float32Array(analyser.fftSize);
        const tick = () => {
          if (stopped) return;
          analyser.getFloatTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i += 2) sum += buf[i] * buf[i];
          const rms = Math.sqrt(sum / (buf.length / 2));
          const lvl = Math.min(1, rms * 7);
          if (lvl > 0.08) sawVoiceEnergy = true;
          callbacks.onAudioLevel?.(lvl);
          meterRafId = requestAnimationFrame(tick);
        };
        meterRafId = requestAnimationFrame(tick);
      })
      .catch(() => {
        // Ignore meter permission failures; SpeechRecognition handles its own mic prompt
      });
  };

  const clearStallTimer = () => {
    if (stallCheckTimer) {
      clearTimeout(stallCheckTimer);
      stallCheckTimer = null;
    }
  };

  const scheduleStallCheck = () => {
    clearStallTimer();
    stallCheckTimer = setTimeout(() => {
      if (stopped || receivedAnyResult) return;
      if (sawVoiceEnergy) {
        callbacks.onError?.(
          "Your microphone is picking up sound, but your browser's cloud speech server did not return Arabic text (common when Chrome sync is paused or blocked). Tap Switch to Offline Quran AI to run recognition locally right here."
        );
      } else {
        callbacks.onStatusText?.(
          "Mic is listening, but no voice detected yet. Check your microphone input or speak closer."
        );
      }
    }, 6500);
  };

  const launchWebRecognizer = () => {
    if (stopped) return;
    const rec = new SpeechCtor();
    rec.lang = "ar-SA";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onstart = () => {
      if (!stopped) {
        callbacks.onListeningChange?.(true);
        callbacks.onStatusText?.("Mic active · recite aloud in Arabic");
        scheduleStallCheck();
      }
    };

    rec.onaudiostart = () => {
      if (!stopped) {
        callbacks.onStatusText?.("Mic capturing audio · recite aloud");
      }
    };

    rec.onspeechstart = () => {
      if (!stopped) {
        sawVoiceEnergy = true;
        callbacks.onStatusText?.("Hearing your voice...");
      }
    };

    rec.onresult = (event) => {
      if (stopped) return;
      receivedAnyResult = true;
      clearStallTimer();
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
        callbacks.onStatusText?.("Hearing Arabic recitation...");
        callbacks.onTranscript(committedPrefix, true);
      }

      if (interim) {
        latestSegment = interim;
        const combined = committedPrefix ? `${committedPrefix} ${interim}` : interim;
        callbacks.onStatusText?.("Hearing Arabic recitation...");
        callbacks.onTranscript(combined, false);
      }
    };

    rec.onerror = (ev) => {
      if (stopped) return;
      clearStallTimer();
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        stopped = true;
        if (restartTimer) clearTimeout(restartTimer);
        stopMicMeter();
        try {
          rec.abort();
        } catch {
          // ignore
        }
        callbacks.onListeningChange?.(false);
        callbacks.onError?.(
          "Microphone access was blocked. Click the site settings icon beside the address bar, allow Microphone, and try again."
        );
      } else if (ev.error === "network") {
        stopped = true;
        if (restartTimer) clearTimeout(restartTimer);
        stopMicMeter();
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
            ? "Your browser's built-in Arabic speech service could not connect (common in Microsoft Edge and Brave). Switch to Offline Quran AI below, which runs directly in this browser with word and vowel checking, or use the Noor Android app."
            : "Chrome could not reach Google's online Arabic speech server (check internet or Chrome profile sign-in), or switch to Offline Quran AI below to run 100% locally."
        );
      } else if (ev.error === "audio-capture") {
        stopped = true;
        if (restartTimer) clearTimeout(restartTimer);
        stopMicMeter();
        callbacks.onListeningChange?.(false);
        callbacks.onError?.(
          "No working microphone was detected. Check that your PC microphone is plugged in and not held by another tab."
        );
      } else if (ev.error === "language-not-supported") {
        stopped = true;
        if (restartTimer) clearTimeout(restartTimer);
        stopMicMeter();
        callbacks.onListeningChange?.(false);
        callbacks.onError?.(
          "Arabic (ar-SA) is not supported by this browser's built-in speech service. Switch to Offline Quran AI below."
        );
      } else if (ev.error === "no-speech") {
        callbacks.onStatusText?.("No speech heard yet · speak closer to the mic");
      } else if (ev.error !== "aborted") {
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
    } catch (err) {
      stopped = true;
      stopMicMeter();
      callbacks.onListeningChange?.(false);
      throw new Error(
        err instanceof Error
          ? `Could not start browser microphone: ${err.message}`
          : "Could not start browser speech recognition."
      );
    }
  };

  // Start synchronously inside the user click gesture!
  callbacks.onStatusText?.("Connecting microphone...");
  launchWebRecognizer();
  startMicMeter();

  return {
    resetAccumulated: () => {
      committedPrefix = "";
      latestSegment = "";
    },
    stop: async () => {
      if (stopped) return;
      stopped = true;
      clearStallTimer();
      stopMicMeter();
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
