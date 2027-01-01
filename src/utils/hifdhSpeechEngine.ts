/**
 * Noor Companion — Instant 0 MB Arabic Speech Recognition Engine
 *
 * Bridges:
 * 1. Native Android/iOS via `@capacitor-community/speech-recognition` (`ar-SA`, `partialResults: true`)
 *    with automatic silence-restart loop and fallback to Cloudflare Workers AI if native speech is absent.
 * 2. All Web browsers (Chrome, Edge, Safari, Firefox, Brave) via live microphone PCM capture
 *    + Voice Activity Detection (VAD) phrase chunking -> Cloudflare Workers AI (`@cf/openai/whisper-large-v3-turbo`)
 *    at `https://noor-scholar-feeds.ibnthani2018.workers.dev/hifdh-asr`, eliminating desktop browser
 *    cloud-speech lock-in (`network` errors in Edge/Brave and silent stalls in paused Chrome).
 */

import { Capacitor } from "@capacitor/core";
import { SpeechRecognition as CapacitorSpeechRecognition } from "@capacitor-community/speech-recognition";

export const CLOUDFLARE_HIFDH_ASR_URL =
  "https://noor-scholar-feeds.ibnthani2018.workers.dev/hifdh-asr";

const TARGET_SAMPLE_RATE = 16000;
const SPEECH_RMS_THRESHOLD = 0.006; // Clean voice threshold after 95 Hz laptop-hum high-pass filter
const MIN_PEAK_TO_UPLOAD = 0.004; // Ignore pure room/fan noise floors
const MIN_UTTERANCE_SAMPLES = Math.round(TARGET_SAMPLE_RATE * 0.5); // 500 ms minimum speech
const SILENCE_FLUSH_SAMPLES = Math.round(TARGET_SAMPLE_RATE * 0.6); // 600 ms pause flushes phrase
const MAX_CHUNK_SAMPLES = Math.round(TARGET_SAMPLE_RATE * 3.2); // 3.2 s continuous phrase window

export interface InstantSpeechSupportInfo {
  supported: boolean;
  backend: "capacitor-native" | "cloudflare-whisper" | "none";
  reason?: string;
}

export interface InstantSpeechSessionHandle {
  stop: () => Promise<void>;
  resetAccumulated: () => void;
}

/** Known Whisper silence/music hallucination tags that should never be treated as Quran recitation */
const WHISPER_NOISE_PATTERNS: RegExp[] = [
  /\[?\(?موسيق[ىي]\)?\]?/g,
  /\[?\(?الموسيق[ىي]\)?\]?/g,
  /\[?\(?تصفيق\)?\]?/g,
  /\[?\(?ضحك\)?\]?/g,
  /\[?\(?صمت\)?\]?/g,
  /\[?\(?غناء\)?\]?/g,
  /\[?\(?music\)?\]?/gi,
  /اشتركوا\s+في\s+القناة/g,
  /شكراً?\s+للمشاهدة/g,
  /شكرا\s+على\s+المشاهدة/g,
  /ترجمة\s+نانسي/g,
  /لا\s+تنسوا\s+الاشتراك/g,
  /^[\s.,،؛؟!ـ\-–—\[\]()]+$/g,
];

/**
 * Clean raw Whisper Arabic output by stripping empty punctuation and known
 * silence hallucinations (including lone echoes of our domain hint).
 */
export function sanitizeAsrArabicText(raw: string): string {
  if (!raw) return "";
  let text = raw.trim();
  for (const pat of WHISPER_NOISE_PATTERNS) {
    text = text.replace(pat, " ");
  }
  text = text.replace(/\s+/g, " ").trim();
  // Drop lone echo of generic domain prompt when room is silent
  if (text === "القرآن الكريم" || text === "القران الكريم" || text === "القرآن") {
    return "";
  }
  return text;
}

/**
 * Encode mono 16 kHz float32 audio samples (`-1..1`) into a compact 16-bit PCM WAV byte array,
 * automatically normalizing quiet laptop microphone signals (up to +26 dB) so soft recitations
 * arrive at Whisper at clear studio volume without clipping.
 */
export function encodeMono16kWav(samples: Float32Array): Uint8Array {
  const numSamples = samples.length;
  const dataBytes = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = PCM
  view.setUint16(22, 1, true); // NumChannels = 1 (mono)
  view.setUint32(24, TARGET_SAMPLE_RATE, true);
  view.setUint32(28, TARGET_SAMPLE_RATE * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeAscii(36, "data");
  view.setUint32(40, dataBytes, true);

  // Compute peak amplitude so quiet laptop mics get cleanly boosted toward -2.5 dBFS
  // (capped at 8x so room/fan hum is never over-amplified into "music" artifacts)
  let peak = 0;
  for (let i = 0; i < numSamples; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  const gain = peak >= MIN_PEAK_TO_UPLOAD ? Math.min(8, 0.75 / peak) : 1;

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const boosted = samples[i] * gain;
    const clamped = Math.max(-1, Math.min(1, boosted));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

/**
 * Anti-aliased averaging downsampler to 16 kHz (prevents 48 kHz -> 16 kHz aliasing distortion
 * that turns clear speech into robotic noise for Whisper).
 */
export function resampleTo16kBox(input: Float32Array, fromRate: number): Float32Array {
  if (fromRate === TARGET_SAMPLE_RATE || input.length === 0) return input;
  const ratio = fromRate / TARGET_SAMPLE_RATE;
  const outLen = Math.max(1, Math.floor(input.length / ratio));
  const out = new Float32Array(outLen);
  if (ratio > 1) {
    for (let i = 0; i < outLen; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(input.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
      let sum = 0;
      for (let j = start; j < end; j++) sum += input[j];
      out[i] = sum / (end - start);
    }
    return out;
  }
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
    out[i] = s0 + (s1 - s0) * frac;
  }
  return out;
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
    } catch {
      // Fall through to Cloudflare Workers AI mic capture
    }
  }

  if (typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia)) {
    return { supported: true, backend: "cloudflare-whisper" };
  }

  return {
    supported: false,
    backend: "none",
    reason:
      "Microphone capture is unavailable in this browser context (requires HTTPS). Open Noor via https://noor.ibnthani2018.workers.dev or the Android app.",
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
 * Start a continuous Instant 0 MB Arabic Hifdh session.
 * - On Android/iOS native: uses native `SpeechRecognizer` / `SFSpeechRecognizer` (`ar-SA`) if available.
 * - On Web browsers (Chrome, Edge, Safari, Firefox) or phones without native speech services:
 *   captures live microphone audio with VAD chunking and transcribes via Noor's Cloudflare Workers AI
 *   (`@cf/openai/whisper-large-v3-turbo`) endpoint.
 */
export interface InstantSpeechDiagnostics {
  micLabel: string;
  maxPeakPct: number;
  chunksSent: number;
  lastRawText: string;
  sampleRate: number;
}

export async function startInstantSpeechSession(callbacks: {
  onTranscript: (fullSessionTranscript: string, isFinalSegment: boolean) => void;
  onListeningChange?: (listening: boolean) => void;
  onAudioLevel?: (level01: number) => void;
  onStatusText?: (status: string) => void;
  onDiagnostics?: (diag: InstantSpeechDiagnostics) => void;
  onError?: (message: string) => void;
}): Promise<InstantSpeechSessionHandle> {
  const support = await detectInstantSpeechSupport();
  if (!support.supported) {
    throw new Error(support.reason || "Instant Speech Mode is not supported on this device.");
  }

  let stopped = false;
  let committedPrefix = "";
  let latestSegment = "";

  // --------------------------- Path A: Capacitor Native Android / iOS SpeechRecognizer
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
        callbacks.onStatusText?.("Hearing Arabic recitation...");
        callbacks.onAudioLevel?.(0.65);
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
          if (latestSegment) {
            committedPrefix = committedPrefix
              ? `${committedPrefix} ${latestSegment}`
              : latestSegment;
            latestSegment = "";
            callbacks.onTranscript(committedPrefix, true);
          }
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

  // --------------------------- Path B: Universal Web / Cross-Browser Cloudflare Workers AI ASR
  callbacks.onStatusText?.("Requesting microphone access...");
  let stream: MediaStream;
  try {
    // Disable WebRTC voice-call echoCancellation/noiseSuppression because they aggressively
    // cancel melodic Quranic recitation and quiet laptop microphones; keep autoGainControl on.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: true,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      /denied|notallowed/i.test(msg)
        ? "Microphone access was blocked. Click the site settings icon next to the address bar, allow Microphone, and try again."
        : `Could not open microphone: ${msg}`
    );
  }

  const micTrackLabel = stream.getAudioTracks()[0]?.label || "Microphone";

  // Always use the OS hardware sample rate (e.g. 48 kHz on Windows Realtek) and resample in JS.
  // Forcing { sampleRate: 16000 } on Windows WASAPI can deliver silent or corrupted frames.
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === "suspended") {
    await audioCtx.resume();
  }

  const source = audioCtx.createMediaStreamSource(stream);
  // 95 Hz high-pass filter removes laptop fan rumble and 50/60 Hz hum without affecting speech
  const highPass = audioCtx.createBiquadFilter();
  highPass.type = "highpass";
  highPass.frequency.value = 95;
  source.connect(highPass);

  let workletNode: AudioWorkletNode | null = null;
  let scriptNode: ScriptProcessorNode | null = null;
  let muteGain: GainNode | null = null;

  // Phrase accumulator with VAD silence detection & zero-signal hardware mute detector
  let phraseChunks: Float32Array[] = [];
  let phraseSamples = 0;
  let phrasePeak = 0;
  let hasSpeechInPhrase = false;
  let trailingSilenceSamples = 0;
  let sessionMaxPeak = 0;
  let chunksSentCount = 0;
  let lastRawAsrText = "";
  let uploadQueue: Promise<void> = Promise.resolve();
  let generation = 0;

  const emitDiagnostics = () => {
    callbacks.onDiagnostics?.({
      micLabel: micTrackLabel,
      maxPeakPct: Math.min(100, Math.round(sessionMaxPeak * 100)),
      chunksSent: chunksSentCount,
      lastRawText: lastRawAsrText,
      sampleRate: audioCtx.sampleRate,
    });
  };
  emitDiagnostics();

  const muteCheckTimer = setTimeout(() => {
    if (stopped) return;
    emitDiagnostics();
    if (sessionMaxPeak < MIN_PEAK_TO_UPLOAD) {
      callbacks.onError?.(
        `Your microphone ("${micTrackLabel}") is sending 0% sound (pure silence). Check your laptop's physical Mic Mute button (F6/F8) or Windows Settings -> System -> Sound -> Input volume, then recite again.`
      );
    }
  }, 3000);

  const enqueueChunkUpload = (samples: Float32Array, genAtEnqueue: number) => {
    const wavBytes = encodeMono16kWav(samples);
    const bodyCopy = new Uint8Array(wavBytes.byteLength);
    bodyCopy.set(wavBytes);
    chunksSentCount++;
    emitDiagnostics();

    uploadQueue = uploadQueue.then(async () => {
      if (genAtEnqueue !== generation) return;
      if (!stopped) {
        callbacks.onStatusText?.(`Checking phrase #${chunksSentCount}...`);
      }
      try {
        const resp = await fetch(CLOUDFLARE_HIFDH_ASR_URL, {
          method: "POST",
          headers: { "Content-Type": "audio/wav" },
          body: bodyCopy,
        });
        if (!resp.ok) {
          if (resp.status === 429) {
            throw new Error(
              "Free daily cloud speech limit reached. Switch to Offline Quran AI to continue with unlimited offline checking."
            );
          }
          throw new Error(`Speech service returned HTTP ${resp.status}`);
        }
        const data = (await resp.json()) as { text?: string; error?: string };
        if (data.error) {
          throw new Error(data.error);
        }
        if (genAtEnqueue !== generation) return;
        lastRawAsrText = (data.text || "").trim();
        emitDiagnostics();
        const cleaned = sanitizeAsrArabicText(lastRawAsrText);
        if (cleaned) {
          committedPrefix = committedPrefix ? `${committedPrefix} ${cleaned}` : cleaned;
          callbacks.onTranscript(committedPrefix, true);
        }
        if (!stopped) {
          callbacks.onStatusText?.(
            cleaned
              ? `Heard: ${cleaned.slice(-28)}`
              : `Mic active (Peak ${Math.min(100, Math.round(sessionMaxPeak * 100))}%) · recite clearly`
          );
        }
      } catch (err) {
        if (genAtEnqueue !== generation) return;
        const msg = err instanceof Error ? err.message : "Could not reach speech service";
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          callbacks.onError?.(
            "You are offline. Switch to Offline Quran AI to recite with no internet connection."
          );
        } else {
          callbacks.onError?.(msg);
        }
      }
    });
  };

  const flushCurrentPhrase = (force: boolean) => {
    const minPeak = force ? 0.0002 : MIN_PEAK_TO_UPLOAD;
    if (phraseSamples === 0 || (!hasSpeechInPhrase && phrasePeak < minPeak)) {
      phraseChunks = [];
      phraseSamples = 0;
      phrasePeak = 0;
      trailingSilenceSamples = 0;
      hasSpeechInPhrase = false;
      return;
    }
    if (!force && phraseSamples < MIN_UTTERANCE_SAMPLES) {
      return;
    }
    const merged = new Float32Array(phraseSamples);
    let offset = 0;
    for (const c of phraseChunks) {
      merged.set(c, offset);
      offset += c.length;
    }
    phraseChunks = [];
    phraseSamples = 0;
    phrasePeak = 0;
    trailingSilenceSamples = 0;
    hasSpeechInPhrase = false;

    enqueueChunkUpload(merged, generation);
  };

  const handlePcmBlock = (rawBlock: Float32Array) => {
    if (stopped || rawBlock.length === 0) return;

    let sumSq = 0;
    let blockPeak = 0;
    for (let i = 0; i < rawBlock.length; i += 2) {
      const s = rawBlock[i];
      sumSq += s * s;
      const a = Math.abs(s);
      if (a > blockPeak) blockPeak = a;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, rawBlock.length / 2));
    if (blockPeak > sessionMaxPeak) {
      sessionMaxPeak = blockPeak;
      emitDiagnostics();
    }
    // Scale meter generously so even quiet laptop mics show visible live movement
    callbacks.onAudioLevel?.(Math.min(1, Math.max(rms * 14, blockPeak * 4)));

    const pcm16k =
      audioCtx.sampleRate === TARGET_SAMPLE_RATE
        ? rawBlock
        : resampleTo16kBox(rawBlock, audioCtx.sampleRate);

    if (rms >= SPEECH_RMS_THRESHOLD || blockPeak >= 0.015) {
      if (!hasSpeechInPhrase) {
        callbacks.onStatusText?.("Hearing your voice...");
      }
      hasSpeechInPhrase = true;
      trailingSilenceSamples = 0;
      if (blockPeak > phrasePeak) phrasePeak = blockPeak;
      phraseChunks.push(pcm16k);
      phraseSamples += pcm16k.length;
      if (phraseSamples >= MAX_CHUNK_SAMPLES) {
        flushCurrentPhrase(true);
      }
    } else if (hasSpeechInPhrase) {
      phraseChunks.push(pcm16k);
      phraseSamples += pcm16k.length;
      trailingSilenceSamples += pcm16k.length;
      if (
        trailingSilenceSamples >= SILENCE_FLUSH_SAMPLES ||
        phraseSamples >= MAX_CHUNK_SAMPLES
      ) {
        flushCurrentPhrase(false);
      }
    }
  };

  try {
    if (audioCtx.audioWorklet) {
      const workletUrl = new URL("./audio/pcm-worklet.js", window.location.href).href;
      await audioCtx.audioWorklet.addModule(workletUrl);
      workletNode = new AudioWorkletNode(audioCtx, "noor-pcm-capture");
      workletNode.port.onmessage = (event: MessageEvent) => {
        if (event.data?.type === "chunk" && event.data.buffer) {
          handlePcmBlock(new Float32Array(event.data.buffer));
        }
      };
      highPass.connect(workletNode);
      muteGain = audioCtx.createGain();
      // Inaudible non-zero gain (-120 dB) prevents Chromium from pruning the audio graph as dead silence
      muteGain.gain.value = 0.000001;
      workletNode.connect(muteGain);
      muteGain.connect(audioCtx.destination);
    } else {
      throw new Error("AudioWorklet unsupported");
    }
  } catch {
    scriptNode = audioCtx.createScriptProcessor(4096, 1, 1);
    scriptNode.onaudioprocess = (ev) => {
      handlePcmBlock(new Float32Array(ev.inputBuffer.getChannelData(0)));
    };
    highPass.connect(scriptNode);
    muteGain = audioCtx.createGain();
    muteGain.gain.value = 0.000001;
    scriptNode.connect(muteGain);
    muteGain.connect(audioCtx.destination);
  }

  callbacks.onListeningChange?.(true);
  callbacks.onStatusText?.(`Mic active (${micTrackLabel.slice(0, 26)}) · recite aloud`);

  return {
    resetAccumulated: () => {
      generation++;
      committedPrefix = "";
      latestSegment = "";
      phraseChunks = [];
      phraseSamples = 0;
      phrasePeak = 0;
      trailingSilenceSamples = 0;
      hasSpeechInPhrase = false;
    },
    stop: async () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(muteCheckTimer);
      try {
        workletNode?.port.postMessage("flush");
      } catch {
        // ignore
      }
      // Flush any last spoken phrase right before closing audio graph
      flushCurrentPhrase(true);
      try {
        source.disconnect();
        highPass.disconnect();
        workletNode?.disconnect();
        scriptNode?.disconnect();
        muteGain?.disconnect();
      } catch {
        // ignore
      }
      stream.getTracks().forEach((t) => t.stop());
      try {
        await audioCtx.close();
      } catch {
        // ignore
      }
      callbacks.onAudioLevel?.(0);
      callbacks.onListeningChange?.(false);
      await uploadQueue;
    },
  };
}
