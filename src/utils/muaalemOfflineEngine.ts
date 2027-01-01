/**
 * Noor Companion — Offline Quran AI Engine (`obadx/muaalem-fastconformer-base-v1`)
 *
 * Runs the cache-aware streaming FastConformer int8 LiteRT model 100% locally
 * inside the browser or Capacitor Android/iOS WebView via `@litertjs/core`.
 *
 * - One-time download (~126 MB total: 1.13 MB mel processor + 114.6 MB int8 model
 *   + ~10.8 MB LiteRT WASM runtime), persisted locally in OPFS (with CacheStorage fallback).
 * - Zero API keys, zero server costs, 100% private (audio never leaves the device).
 * - Emits live Quranic consonants + short vowels (َ Fatha, ُ Damma, ِ Kasra) every ~535 ms.
 * - Model licensed under Quran Muaalem License (QML v1.1).
 */

import type { CompiledModel, Tensor } from "@litertjs/core";

export const MUAALEM_HF_REPO = "obadx/muaalem-fastconformer-base-v1";
export const MUAALEM_PROCESSOR_FILE = "fastconformer_streaming_processor_f32.tflite";
export const MUAALEM_MODEL_FILE = "fastconformer_streaming_int8.tflite";
export const LITERT_VERSION = "2.6.0";
export const LITERT_WASM_CDN_BASE = `https://cdn.jsdelivr.net/npm/@litertjs/core@${LITERT_VERSION}/wasm`;

const OPFS_DIR_NAME = "noor-muaalem-offline-v1";
const CACHE_STORAGE_NAME = "noor-muaalem-model-v1";

/** Verified phoneme vocabulary from `obadx/muaalem-fastconformer-base-v1/vocab.json` */
const PHONEME_ID_TO_CHAR: Record<number, string> = {
  2: "ء",
  3: "ب",
  4: "ت",
  5: "ث",
  6: "ج",
  7: "ح",
  8: "خ",
  9: "د",
  10: "ذ",
  11: "ر",
  12: "ز",
  13: "س",
  14: "ش",
  15: "ص",
  16: "ض",
  17: "ط",
  18: "ظ",
  19: "ع",
  20: "غ",
  21: "ف",
  22: "ق",
  23: "ك",
  24: "ل",
  25: "م",
  26: "ن",
  27: "ه",
  28: "و",
  29: "ي",
  30: "ا",
  31: "ۦ",
  32: "ۥ",
  33: "َ",
  34: "ُ",
  35: "ِ",
  36: "۪",
  37: "ـ",
  38: "ٲ",
  39: "ڇ",
  40: "ں",
  41: "۾",
  42: "ۜ",
  43: "ؙ",
};

/** Exact streaming geometry from `obadx/muaalem-fastconformer-base-v1/LITERT_STREAMING.md` */
const TARGET_SAMPLE_RATE = 16000;
const HOP = 160;
const FRONT_PAD = 120;
const PROCESSOR_CHUNK = 8560;
const PROCESSOR_OVERLAP = 240;
const PROCESSOR_SAMPLES = 8680;
const PROCESSOR_FRAMES = 55;
const DROP_START = 2;
const DROP_END = 1;
const FIRST_FRAMES = 49;
const CHUNK_FRAMES = 52;
const OVERLAP_FRAMES = 5;
const MODEL_FRAMES = 57;
const WARMUP_FRAMES = 8;
const ENCODER_FRAMES = 13;

const LEVELS = [
  "ghonna",
  "hams_or_jahr",
  "istitala",
  "itbaq",
  "phonemes",
  "qalqla",
  "safeer",
  "shidda_or_rakhawa",
  "tafashie",
  "tafkheem_or_taqeeq",
  "tikraar",
] as const;
const PHONEMES_OUTPUT_IDX = LEVELS.indexOf("phonemes");

export interface OfflineModelStatus {
  isDownloaded: boolean;
  isLoadedInMemory: boolean;
  totalBytesCached: number;
  cachedFiles: number;
}

export interface OfflineModelProgress {
  stage:
    | "checking"
    | "downloading_runtime"
    | "downloading_processor"
    | "downloading_model"
    | "compiling"
    | "ready";
  label: string;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
}

export interface OfflineStreamingSessionHandle {
  stop: () => Promise<string>;
  resetUtterance: () => void;
}

type LiteRtModule = typeof import("@litertjs/core");

interface InputDetailLike {
  shape: readonly number[];
  dtype: string;
}

// Singleton runtime & compiled models in memory
let liteRtCore: LiteRtModule | null = null;
let liteRtLoaded = false;
let compiledProcessor: CompiledModel | null = null;
let compiledAsrModel: CompiledModel | null = null;
let cacheInputDetails: InputDetailLike[] = [];
let activeWasmBlobUrl: string | null = null;
let activeJsBlobUrl: string | null = null;

// ------------------------------------------------------------ Storage (OPFS + CacheStorage)

async function openOpfsDir(): Promise<FileSystemDirectoryHandle | null> {
  if (typeof navigator === "undefined" || !navigator.storage?.getDirectory) {
    return null;
  }
  try {
    const root = await navigator.storage.getDirectory();
    return await root.getDirectoryHandle(OPFS_DIR_NAME, { create: true });
  } catch {
    return null;
  }
}

async function readCachedBytes(fileName: string): Promise<Uint8Array | null> {
  const dir = await openOpfsDir();
  if (dir) {
    try {
      const fh = await dir.getFileHandle(fileName);
      const file = await fh.getFile();
      if (file.size > 0) {
        return new Uint8Array(await file.arrayBuffer());
      }
    } catch {
      // Not in OPFS; check CacheStorage fallback
    }
  }

  if (typeof caches !== "undefined") {
    try {
      const cache = await caches.open(CACHE_STORAGE_NAME);
      const match = await cache.match(`https://noor-offline.local/${fileName}`);
      if (match) {
        const buf = await match.arrayBuffer();
        if (buf.byteLength > 0) return new Uint8Array(buf);
      }
    } catch {
      // Ignore cache read error
    }
  }
  return null;
}

async function writeCachedBytes(
  fileName: string,
  bytes: Uint8Array,
  contentType = "application/octet-stream"
): Promise<void> {
  const dir = await openOpfsDir();
  if (dir) {
    try {
      const fh = await dir.getFileHandle(fileName, { create: true });
      const writable = await fh.createWritable();
      // Copy into fresh ArrayBuffer to satisfy strict DOM BufferSource typing
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      await writable.write(copy);
      await writable.close();
      return;
    } catch {
      // Fall back to CacheStorage
    }
  }

  if (typeof caches !== "undefined") {
    try {
      const cache = await caches.open(CACHE_STORAGE_NAME);
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      await cache.put(
        `https://noor-offline.local/${fileName}`,
        new Response(copy, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Content-Length": String(copy.byteLength),
          },
        })
      );
    } catch {
      // Ignore quota errors; model still runs for current session
    }
  }
}

async function getCachedFileSize(fileName: string): Promise<number> {
  const dir = await openOpfsDir();
  if (dir) {
    try {
      const fh = await dir.getFileHandle(fileName);
      const f = await fh.getFile();
      if (f.size > 0) return f.size;
    } catch {
      // continue to CacheStorage
    }
  }
  if (typeof caches !== "undefined") {
    try {
      const cache = await caches.open(CACHE_STORAGE_NAME);
      const match = await cache.match(`https://noor-offline.local/${fileName}`);
      if (match) {
        const len = Number(match.headers.get("content-length") || 0);
        if (len > 0) return len;
        return (await match.arrayBuffer()).byteLength;
      }
    } catch {
      // ignore
    }
  }
  return 0;
}

async function downloadFileWithProgress(
  url: string,
  fileName: string,
  contentType: string,
  onBytes?: (loaded: number, total: number) => void,
  signal?: AbortSignal
): Promise<Uint8Array> {
  const cached = await readCachedBytes(fileName);
  if (cached) {
    onBytes?.(cached.byteLength, cached.byteLength);
    return cached;
  }

  const resp = await fetch(url, { signal });
  if (!resp.ok) {
    throw new Error(`Download failed for ${fileName} (HTTP ${resp.status})`);
  }
  const total = Number(resp.headers.get("content-length") || 0);
  if (!resp.body) {
    const buf = new Uint8Array(await resp.arrayBuffer());
    onBytes?.(buf.byteLength, buf.byteLength);
    await writeCachedBytes(fileName, buf, contentType);
    return buf;
  }

  const reader = resp.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      onBytes?.(loaded, total || loaded);
    }
  }

  const merged = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  await writeCachedBytes(fileName, merged, contentType);
  return merged;
}

/** Check whether the Offline Quran AI model is already saved locally on this device */
export async function getOfflineModelStatus(): Promise<OfflineModelStatus> {
  const [procSize, modelSize, wasmInternal, wasmCompat] = await Promise.all([
    getCachedFileSize(MUAALEM_PROCESSOR_FILE),
    getCachedFileSize(MUAALEM_MODEL_FILE),
    getCachedFileSize("litert_wasm_internal.wasm"),
    getCachedFileSize("litert_wasm_compat_internal.wasm"),
  ]);

  const wasmSize = wasmInternal || wasmCompat;
  const cachedFiles = [procSize, modelSize, wasmSize].filter((n) => n > 0).length;
  const totalBytesCached = procSize + modelSize + wasmSize;
  const isDownloaded = procSize > 100_000 && modelSize > 50_000_000 && wasmSize > 1_000_000;

  return {
    isDownloaded,
    isLoadedInMemory: Boolean(compiledProcessor && compiledAsrModel),
    totalBytesCached,
    cachedFiles,
  };
}

/** Delete all locally cached Offline Quran AI files to reclaim storage (~126 MB) */
export async function deleteOfflineModel(): Promise<void> {
  try {
    compiledProcessor?.delete();
  } catch {
    // ignore
  }
  try {
    compiledAsrModel?.delete();
  } catch {
    // ignore
  }
  compiledProcessor = null;
  compiledAsrModel = null;
  cacheInputDetails = [];

  if (typeof navigator !== "undefined" && navigator.storage?.getDirectory) {
    try {
      const root = await navigator.storage.getDirectory();
      await root.removeEntry(OPFS_DIR_NAME, { recursive: true });
    } catch {
      // ignore if absent
    }
  }
  if (typeof caches !== "undefined") {
    try {
      await caches.delete(CACHE_STORAGE_NAME);
    } catch {
      // ignore
    }
  }
}

// ------------------------------------------------------------ Runtime Initialization

async function ensureLiteRtLoaded(
  onProgress?: (p: OfflineModelProgress) => void,
  signal?: AbortSignal
): Promise<LiteRtModule> {
  if (!liteRtCore) {
    liteRtCore = await import("@litertjs/core");
  }
  if (liteRtLoaded) return liteRtCore;

  // Detect whether this device supports WebAssembly relaxed SIMD
  let useRelaxedSimd = false;
  try {
    if (typeof liteRtCore.supportsFeature === "function") {
      useRelaxedSimd = await liteRtCore.supportsFeature("relaxedSimd");
    }
  } catch {
    useRelaxedSimd = false;
  }

  const baseName = useRelaxedSimd ? "litert_wasm_internal" : "litert_wasm_compat_internal";
  const jsFile = `${baseName}.js`;
  const wasmFile = `${baseName}.wasm`;

  onProgress?.({
    stage: "downloading_runtime",
    label: "Preparing offline AI runtime (~11 MB)...",
    loadedBytes: 0,
    totalBytes: 11_000_000,
    percent: 2,
  });

  const jsBytes = await downloadFileWithProgress(
    `${LITERT_WASM_CDN_BASE}/${jsFile}`,
    jsFile,
    "text/javascript",
    undefined,
    signal
  );

  const wasmBytes = await downloadFileWithProgress(
    `${LITERT_WASM_CDN_BASE}/${wasmFile}`,
    wasmFile,
    "application/wasm",
    (loaded, total) => {
      const pct = total > 0 ? Math.min(10, Math.round((loaded / total) * 10)) : 5;
      onProgress?.({
        stage: "downloading_runtime",
        label: "Downloading offline AI runtime...",
        loadedBytes: loaded,
        totalBytes: total,
        percent: pct,
      });
    },
    signal
  );

  if (activeJsBlobUrl) URL.revokeObjectURL(activeJsBlobUrl);
  if (activeWasmBlobUrl) URL.revokeObjectURL(activeWasmBlobUrl);

  const jsCopy = new Uint8Array(jsBytes.byteLength);
  jsCopy.set(jsBytes);
  const wasmCopy = new Uint8Array(wasmBytes.byteLength);
  wasmCopy.set(wasmBytes);

  activeJsBlobUrl = URL.createObjectURL(new Blob([jsCopy], { type: "text/javascript" }));
  activeWasmBlobUrl = URL.createObjectURL(new Blob([wasmCopy], { type: "application/wasm" }));

  // Point Emscripten's locateFile at our locally cached WASM blob so 100% offline boot never hits the network.
  // Appending `#<jsFile>` makes the URL end in `.js`, satisfying `@litertjs/core`'s path check cleanly.
  const emscriptenHost = window as unknown as {
    Module?: { locateFile: (path: string) => string };
  };
  emscriptenHost.Module = {
    locateFile: () => activeWasmBlobUrl || `${LITERT_WASM_CDN_BASE}/${wasmFile}`,
  };

  await liteRtCore.loadLiteRt(`${activeJsBlobUrl}#${jsFile}`, { threads: false });
  liteRtLoaded = true;
  return liteRtCore;
}

/**
 * Download (if not already cached) and compile the Offline Quran AI model
 * (`obadx/muaalem-fastconformer-base-v1`) into WebAssembly memory.
 */
export async function downloadAndInitOfflineModel(
  onProgress?: (p: OfflineModelProgress) => void,
  signal?: AbortSignal
): Promise<void> {
  if (compiledProcessor && compiledAsrModel && cacheInputDetails.length === 3) {
    onProgress?.({
      stage: "ready",
      label: "Offline Quran AI ready",
      loadedBytes: 1,
      totalBytes: 1,
      percent: 100,
    });
    return;
  }

  onProgress?.({
    stage: "checking",
    label: "Checking local offline storage...",
    loadedBytes: 0,
    totalBytes: 1,
    percent: 1,
  });

  const core = await ensureLiteRtLoaded(onProgress, signal);

  // 1. Download mel spectrogram processor (~1.13 MB)
  onProgress?.({
    stage: "downloading_processor",
    label: "Downloading audio processor (1.1 MB)...",
    loadedBytes: 0,
    totalBytes: 1_187_284,
    percent: 11,
  });
  const procBytes = await downloadFileWithProgress(
    `https://huggingface.co/${MUAALEM_HF_REPO}/resolve/main/${MUAALEM_PROCESSOR_FILE}`,
    MUAALEM_PROCESSOR_FILE,
    "application/octet-stream",
    (loaded, total) => {
      const pct = 10 + (total > 0 ? Math.min(4, Math.round((loaded / total) * 4)) : 2);
      onProgress?.({
        stage: "downloading_processor",
        label: "Downloading audio processor (1.1 MB)...",
        loadedBytes: loaded,
        totalBytes: total,
        percent: pct,
      });
    },
    signal
  );

  // 2. Download streaming FastConformer int8 model (~114.6 MB)
  const modelBytes = await downloadFileWithProgress(
    `https://huggingface.co/${MUAALEM_HF_REPO}/resolve/main/${MUAALEM_MODEL_FILE}`,
    MUAALEM_MODEL_FILE,
    "application/octet-stream",
    (loaded, total) => {
      const mbDone = (loaded / 1_048_576).toFixed(1);
      const mbTotal = ((total || 120_192_384) / 1_048_576).toFixed(0);
      const pct = 15 + Math.min(78, Math.round((loaded / (total || 120_192_384)) * 78));
      onProgress?.({
        stage: "downloading_model",
        label: `Downloading Offline Quran AI (${mbDone} / ${mbTotal} MB)...`,
        loadedBytes: loaded,
        totalBytes: total || 120_192_384,
        percent: pct,
      });
    },
    signal
  );

  // 3. Compile models inside LiteRT WASM
  onProgress?.({
    stage: "compiling",
    label: "Compiling on-device Quran model...",
    loadedBytes: 95,
    totalBytes: 100,
    percent: 95,
  });

  if (!compiledProcessor) {
    compiledProcessor = await core.loadAndCompile(procBytes, {
      accelerator: "wasm",
    });
  }
  if (!compiledAsrModel) {
    compiledAsrModel = await core.loadAndCompile(modelBytes, {
      accelerator: "wasm",
    });
  }

  const inputDetails = compiledAsrModel.getInputDetails() as unknown as InputDetailLike[];
  if (inputDetails.length !== 4) {
    throw new Error(`Unexpected Muaalem model input count: ${inputDetails.length}`);
  }
  cacheInputDetails = inputDetails.slice(1);

  onProgress?.({
    stage: "ready",
    label: "Offline Quran AI ready",
    loadedBytes: 100,
    totalBytes: 100,
    percent: 100,
  });
}

// ------------------------------------------------------------ Streaming Inference

function decodeCtcPhonemeIds(ids: number[]): string {
  let prev = -1;
  let out = "";
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    if (id !== prev && id !== 0 && id !== 1) {
      out += PHONEME_ID_TO_CHAR[id] || "";
    }
    prev = id;
  }
  return out;
}

function preEncodeLength(frames: number): number {
  return Math.floor((Math.floor(frames / 2) + 1) / 2) + 1;
}

function createZeroCacheTensors(core: LiteRtModule, details: InputDetailLike[]): Tensor[] {
  return details.map((detail) => {
    const shape = Array.from(detail.shape);
    const size = shape.reduce((a, b) => a * b, 1);
    const data = detail.dtype === "int32" ? new Int32Array(size) : new Float32Array(size);
    return new core.Tensor(data, shape);
  });
}

/** Anti-aliased averaging downsampler to 16 kHz for clean 48 kHz laptop mic capture */
function resampleLinear(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate || input.length === 0) return input;
  const ratio = fromRate / toRate;
  const outLength = Math.max(1, Math.floor(input.length / ratio));
  const out = new Float32Array(outLength);
  if (ratio > 1) {
    for (let i = 0; i < outLength; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(input.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
      let sum = 0;
      for (let j = start; j < end; j++) sum += input[j];
      out[i] = sum / (end - start);
    }
    return out;
  }
  for (let i = 0; i < outLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
    out[i] = s0 + (s1 - s0) * frac;
  }
  return out;
}

class MuaalemStreamingRecognizer {
  private core: LiteRtModule;
  private processor: CompiledModel;
  private model: CompiledModel;
  private onPhonemes: (phonemes: string) => void;
  private queue: Promise<void> = Promise.resolve();
  private audio = new Float32Array(TARGET_SAMPLE_RATE * 16);
  private audioLength = 0;
  private processedChunks = 0;
  private melFrames: Float32Array[] = [];
  private nextModelStep = 0;
  private frameIds: number[] = [];
  private caches: Tensor[] = [];
  private finalized = false;

  constructor(
    core: LiteRtModule,
    processor: CompiledModel,
    model: CompiledModel,
    onPhonemes: (phonemes: string) => void
  ) {
    this.core = core;
    this.processor = processor;
    this.model = model;
    this.onPhonemes = onPhonemes;
    this.reset();
  }

  reset(): void {
    this.deleteCaches();
    this.audio = new Float32Array(TARGET_SAMPLE_RATE * 16);
    this.audioLength = 0;
    this.processedChunks = 0;
    this.melFrames = [];
    this.nextModelStep = 0;
    this.frameIds = [];
    this.finalized = false;
    this.caches = createZeroCacheTensors(this.core, cacheInputDetails);
  }

  private deleteCaches(): void {
    for (const t of this.caches) {
      try {
        t.delete();
      } catch {
        // ignore
      }
    }
    this.caches = [];
  }

  feed(samples16k: Float32Array): Promise<void> {
    this.queue = this.queue.then(() => this.feedInternal(samples16k));
    return this.queue;
  }

  flush(): Promise<string> {
    let finalText = "";
    this.queue = this.queue.then(async () => {
      finalText = await this.flushInternal();
    });
    return this.queue.then(() => finalText);
  }

  dispose(): void {
    this.finalized = true;
    this.deleteCaches();
  }

  private appendAudio(samples: Float32Array): void {
    const need = this.audioLength + samples.length;
    if (need > this.audio.length) {
      let capacity = this.audio.length;
      while (capacity < need) capacity *= 2;
      const grown = new Float32Array(capacity);
      grown.set(this.audio.subarray(0, this.audioLength));
      this.audio = grown;
    }
    this.audio.set(samples, this.audioLength);
    this.audioLength = need;
  }

  private async feedInternal(samples: Float32Array): Promise<void> {
    if (this.finalized || samples.length === 0) return;
    this.appendAudio(samples);
    while (this.canProcessChunk(false)) {
      await this.processNextChunk(false);
    }
    while (this.canRunModelStep(false)) {
      await this.runNextModelStep();
    }
  }

  private async flushInternal(): Promise<string> {
    if (this.finalized) return decodeCtcPhonemeIds(this.frameIds);
    while (this.canProcessChunk(true)) {
      await this.processNextChunk(true);
    }
    const totalFrames = Math.floor((this.audioLength + FRONT_PAD) / HOP) + 1;
    if (this.melFrames.length > totalFrames) {
      this.melFrames.length = totalFrames;
    }
    while (this.canRunModelStep(true)) {
      await this.runNextModelStep();
    }
    const valid = Math.min(this.frameIds.length, preEncodeLength(totalFrames));
    this.frameIds = this.frameIds.slice(0, valid);
    this.finalized = true;
    this.deleteCaches();
    const decoded = decodeCtcPhonemeIds(this.frameIds);
    this.onPhonemes(decoded);
    return decoded;
  }

  private canProcessChunk(isLast: boolean): boolean {
    const start = this.processedChunks * (PROCESSOR_CHUNK - PROCESSOR_OVERLAP);
    if (isLast) return start < this.audioLength;
    return this.audioLength > start + PROCESSOR_CHUNK;
  }

  private async processNextChunk(isLast: boolean): Promise<void> {
    const chunkIndex = this.processedChunks;
    const start = chunkIndex * (PROCESSOR_CHUNK - PROCESSOR_OVERLAP);
    const available = Math.min(PROCESSOR_CHUNK, this.audioLength - start);
    const segment = new Float32Array(PROCESSOR_CHUNK);
    if (available > 0) {
      segment.set(this.audio.subarray(start, start + available));
    }

    const input = new Float32Array(PROCESSOR_SAMPLES);
    input.set(segment, FRONT_PAD);
    const audioT = new this.core.Tensor(input, [1, PROCESSOR_SAMPLES]);
    const lenT = new this.core.Tensor(new Int32Array([PROCESSOR_SAMPLES]), [1]);
    let outs: Tensor[] = [];
    try {
      outs = await this.processor.run([audioT, lenT]);
    } finally {
      audioT.delete();
      lenT.delete();
    }

    const mel = outs[0];
    const melLen = outs[1];
    try {
      const data = (await mel.data()) as Float32Array;
      const isFirst = chunkIndex === 0;
      const isFinal = isLast && start + PROCESSOR_CHUNK >= this.audioLength;
      const keepStart = isFirst ? 0 : DROP_START;
      const keepEnd = isFirst
        ? PROCESSOR_FRAMES - DROP_END
        : isFinal
        ? PROCESSOR_FRAMES
        : PROCESSOR_FRAMES - DROP_END;

      for (let t = keepStart; t < keepEnd; t++) {
        const frame = new Float32Array(80);
        for (let b = 0; b < 80; b++) {
          frame[b] = data[b * PROCESSOR_FRAMES + t];
        }
        this.melFrames.push(frame);
      }
    } finally {
      mel.delete();
      melLen.delete();
    }
    this.processedChunks++;
  }

  private canRunModelStep(isLast: boolean): boolean {
    const offset =
      this.nextModelStep === 0
        ? 0
        : FIRST_FRAMES - OVERLAP_FRAMES + CHUNK_FRAMES * (this.nextModelStep - 1);
    if (isLast) return offset < this.melFrames.length;
    const needed = this.nextModelStep === 0 ? FIRST_FRAMES : MODEL_FRAMES;
    return offset + needed <= this.melFrames.length;
  }

  private async runNextModelStep(): Promise<void> {
    const step = this.nextModelStep;
    const offset =
      step === 0
        ? 0
        : FIRST_FRAMES - OVERLAP_FRAMES + CHUNK_FRAMES * (step - 1);
    const warmup = step === 0 ? WARMUP_FRAMES : 0;
    const mel = new Float32Array(80 * MODEL_FRAMES);

    for (let t = 0; t < MODEL_FRAMES; t++) {
      const frameIndex = offset + (t - warmup);
      if (t < warmup || frameIndex >= this.melFrames.length) continue;
      const frame = this.melFrames[frameIndex];
      for (let b = 0; b < 80; b++) {
        mel[b * MODEL_FRAMES + t] = frame[b];
      }
    }

    const melT = new this.core.Tensor(mel, [1, 80, MODEL_FRAMES]);
    const oldCaches = this.caches;
    let outs: Tensor[] = [];
    try {
      outs = await this.model.run([melT, ...oldCaches]);
    } finally {
      melT.delete();
      for (const c of oldCaches) c.delete();
    }

    const logits = outs[PHONEMES_OUTPUT_IDX];
    const logitsData = (await logits.data()) as Float32Array;
    const shape = logits.type.layout.dimensions;
    const vocabSize = shape[2] || 44;

    for (let t = 0; t < ENCODER_FRAMES; t++) {
      let best = 0;
      let bestVal = logitsData[t * vocabSize];
      for (let v = 1; v < vocabSize; v++) {
        const val = logitsData[t * vocabSize + v];
        if (val > bestVal) {
          bestVal = val;
          best = v;
        }
      }
      this.frameIds.push(best);
    }

    for (let i = 0; i < LEVELS.length; i++) outs[i].delete();
    outs[LEVELS.length].delete();
    this.caches = outs.slice(LEVELS.length + 1, LEVELS.length + 4);
    this.nextModelStep++;
    this.onPhonemes(decodeCtcPhonemeIds(this.frameIds));
  }
}

/**
 * Start live microphone capture + Offline Quran AI streaming recognition.
 * Emits raw Muaalem phoneme strings every ~535 ms as the learner recites.
 */
export async function startOfflineQuranAiSession(callbacks: {
  onPhonemes: (rawPhonemes: string) => void;
  onAudioLevel?: (level01: number) => void;
  onError?: (message: string) => void;
}): Promise<OfflineStreamingSessionHandle> {
  if (!liteRtCore || !compiledProcessor || !compiledAsrModel) {
    throw new Error("Offline Quran AI model is not loaded yet. Download it first.");
  }

  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("Microphone capture is not available in this browser.");
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: true,
    },
  });

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === "suspended") {
    await audioCtx.resume();
  }

  const source = audioCtx.createMediaStreamSource(stream);
  const recognizer = new MuaalemStreamingRecognizer(
    liteRtCore,
    compiledProcessor,
    compiledAsrModel,
    callbacks.onPhonemes
  );

  let workletNode: AudioWorkletNode | null = null;
  let scriptNode: ScriptProcessorNode | null = null;
  let muteGain: GainNode | null = null;
  let stopped = false;

  const handleRawPcm = (chunk: Float32Array) => {
    if (stopped) return;
    // Compute smooth RMS audio level for live mic meter
    if (callbacks.onAudioLevel) {
      let sumSq = 0;
      for (let i = 0; i < chunk.length; i += 4) {
        sumSq += chunk[i] * chunk[i];
      }
      const rms = Math.sqrt(sumSq / Math.max(1, chunk.length / 4));
      callbacks.onAudioLevel(Math.min(1, rms * 6));
    }

    const pcm16k =
      audioCtx.sampleRate === TARGET_SAMPLE_RATE
        ? chunk
        : resampleLinear(chunk, audioCtx.sampleRate, TARGET_SAMPLE_RATE);

    recognizer.feed(pcm16k).catch((err) => {
      callbacks.onError?.(err instanceof Error ? err.message : "Offline AI processing error");
    });
  };

  try {
    if (audioCtx.audioWorklet) {
      const workletUrl = new URL("./audio/pcm-worklet.js", window.location.href).href;
      await audioCtx.audioWorklet.addModule(workletUrl);
      workletNode = new AudioWorkletNode(audioCtx, "noor-pcm-capture");
      workletNode.port.onmessage = (event: MessageEvent) => {
        if (event.data?.type === "chunk" && event.data.buffer) {
          handleRawPcm(new Float32Array(event.data.buffer));
        }
      };
      source.connect(workletNode);
      // Connect via inaudible non-zero gain node so Chromium keeps the audio graph ticking
      muteGain = audioCtx.createGain();
      muteGain.gain.value = 0.000001;
      workletNode.connect(muteGain);
      muteGain.connect(audioCtx.destination);
    } else {
      throw new Error("AudioWorklet unsupported");
    }
  } catch {
    // Graceful fallback to ScriptProcessorNode for older WebViews
    scriptNode = audioCtx.createScriptProcessor(4096, 1, 1);
    scriptNode.onaudioprocess = (ev) => {
      const inputData = ev.inputBuffer.getChannelData(0);
      handleRawPcm(new Float32Array(inputData));
    };
    source.connect(scriptNode);
    muteGain = audioCtx.createGain();
    muteGain.gain.value = 0.000001;
    scriptNode.connect(muteGain);
    muteGain.connect(audioCtx.destination);
  }

  return {
    resetUtterance: () => {
      if (!stopped) {
        recognizer.reset();
      }
    },
    stop: async () => {
      if (stopped) return "";
      stopped = true;
      try {
        workletNode?.port.postMessage("flush");
      } catch {
        // ignore
      }
      try {
        source.disconnect();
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
      try {
        const finalText = await recognizer.flush();
        recognizer.dispose();
        return finalText;
      } catch {
        recognizer.dispose();
        return "";
      }
    },
  };
}
