import type { AdhkarVoiceId } from "@/types";
import {
  getHisnItemAudioUrls,
  getSheikhSessionTrackForCategory,
  isHumanSheikhVoiceId,
} from "@/data/adhkarAudioMap";
import {
  cacheAudioUrl,
  getOfflineAudioUrl,
  isAudioUrlCached,
} from "@/utils/audioCache";
import {
  extractDeviceVoiceName,
  getAdhkarVoiceProfile,
  normalizeAdhkarVoiceId,
} from "@/utils/athanAudio";
import {
  speakAdhkarTextAloud,
  stopAdhkarTextSpeech,
} from "@/utils/notifications";

export interface AdhkarAudioController {
  cancelled: boolean;
  activeAudio: HTMLAudioElement | null;
  blobUrls: string[];
  stop: () => void;
}

export function createAdhkarAudioController(): AdhkarAudioController {
  const ctrl: AdhkarAudioController = {
    cancelled: false,
    activeAudio: null,
    blobUrls: [],
    stop() {
      ctrl.cancelled = true;
      if (ctrl.activeAudio) {
        try {
          ctrl.activeAudio.pause();
          ctrl.activeAudio.onended = null;
          ctrl.activeAudio.onerror = null;
        } catch {
          // Safe cleanup
        }
        ctrl.activeAudio = null;
      }
      for (const b of ctrl.blobUrls) {
        try {
          URL.revokeObjectURL(b);
        } catch {
          // Safe cleanup
        }
      }
      ctrl.blobUrls = [];
      void stopAdhkarTextSpeech();
    },
  };
  return ctrl;
}

/**
 * Plays the first reachable URL in `urls` (checking offline CacheStorage first, and caching
 * into CacheStorage in the background on successful stream).
 */
export async function playMp3WithFailover(
  urls: string[],
  ctrl: AdhkarAudioController,
  options?: { maxPreviewSeconds?: number }
): Promise<"ok" | "fallback" | "stopped"> {
  for (const remoteUrl of urls) {
    if (ctrl.cancelled) return "stopped";
    const cachedBlobUrl = await getOfflineAudioUrl(remoteUrl);
    if (ctrl.cancelled) {
      if (cachedBlobUrl) URL.revokeObjectURL(cachedBlobUrl);
      return "stopped";
    }
    if (cachedBlobUrl) {
      ctrl.blobUrls.push(cachedBlobUrl);
    }

    const outcome = await new Promise<"ok" | "next" | "stopped">((resolve) => {
      const audio = new Audio(cachedBlobUrl || remoteUrl);
      ctrl.activeAudio = audio;
      let previewTimer: ReturnType<typeof setTimeout> | null = null;
      let settled = false;

      const finish = (res: "ok" | "next" | "stopped") => {
        if (settled) return;
        settled = true;
        if (previewTimer) clearTimeout(previewTimer);
        if (ctrl.activeAudio === audio) ctrl.activeAudio = null;
        resolve(res);
      };

      audio.onplaying = () => {
        if (!cachedBlobUrl) {
          void cacheAudioUrl(remoteUrl);
        }
        if (options?.maxPreviewSeconds && options.maxPreviewSeconds > 0) {
          previewTimer = setTimeout(() => {
            try {
              audio.pause();
            } catch {
              // Safe pause
            }
            finish("ok");
          }, options.maxPreviewSeconds * 1000);
        }
      };

      audio.onended = () => finish("ok");
      audio.onerror = () => finish(ctrl.cancelled ? "stopped" : "next");

      audio.play().catch(() => {
        finish(ctrl.cancelled ? "stopped" : "next");
      });
    });

    if (ctrl.cancelled || outcome === "stopped") return "stopped";
    if (outcome === "ok") return "ok";
  }
  return "fallback";
}

/**
 * Plays a single Hisn al-Muslim supplication using the user's chosen AdhkarVoiceId:
 * - Human Sheikh voices -> Studio human Arabic MP3 (`hisnAudioId`) with spoken TTS offline fallback
 * - Bilingual (`bilingual`) -> Studio human Arabic MP3 (or Arabic TTS) followed by spoken English meaning
 * - Distinct Spoken Voices (`clear`, `deep`, `gentle`, `reflective`, `en_male`, `en_female`, `device:*`)
 *   -> Speaks directly in that distinct neural/device speaker!
 */
export async function playHisnSupplicationByVoice(options: {
  hisnAudioId?: number;
  arabic: string;
  englishFallback: string;
  voiceId: AdhkarVoiceId;
  ctrl: AdhkarAudioController;
}): Promise<{ completed: boolean; error?: string }> {
  const normalized = normalizeAdhkarVoiceId(options.voiceId);
  const customDevice = extractDeviceVoiceName(normalized);
  const profile = getAdhkarVoiceProfile(normalized);

  // 1. Custom device voice or pure neural/spoken voice -> speak directly in that chosen speaker
  if (customDevice || !profile.isHumanAudio) {
    const res = await speakAdhkarTextAloud({
      arabic: options.arabic,
      fallbackText: options.englishFallback,
      voiceId: normalized,
    });
    return ctrlAwareResult(options.ctrl, res);
  }

  // 2. Bilingual Dual Voice: Human studio Arabic first (if available), then spoken English meaning
  if (profile.isBilingual) {
    let playedHumanArabic = false;
    if (options.hisnAudioId) {
      const mp3Res = await playMp3WithFailover(
        getHisnItemAudioUrls(options.hisnAudioId),
        options.ctrl
      );
      if (options.ctrl.cancelled || mp3Res === "stopped") {
        return { completed: false };
      }
      playedHumanArabic = mp3Res === "ok";
    }

    if (!playedHumanArabic) {
      // Offline without cached MP3: use built-in bilingual TTS (Arabic + English)
      const ttsRes = await speakAdhkarTextAloud({
        arabic: options.arabic,
        fallbackText: options.englishFallback,
        voiceId: "bilingual",
      });
      return ctrlAwareResult(options.ctrl, ttsRes);
    }

    if (options.ctrl.cancelled) return { completed: false };
    if (options.englishFallback.trim()) {
      const enRes = await speakAdhkarTextAloud({
        arabic: "",
        fallbackText: options.englishFallback,
        voiceId: "en_male",
      });
      return ctrlAwareResult(options.ctrl, enRes);
    }
    return { completed: true };
  }

  // 3. Human Sheikh voice: play studio human Arabic MP3 when hisnAudioId is available
  if (options.hisnAudioId) {
    const mp3Res = await playMp3WithFailover(
      getHisnItemAudioUrls(options.hisnAudioId),
      options.ctrl
    );
    if (options.ctrl.cancelled || mp3Res === "stopped") {
      return { completed: false };
    }
    if (mp3Res === "ok") {
      return { completed: true };
    }
  }

  // Offline fallback to Arabic TTS if MP3 is not cached yet
  const fallbackRes = await speakAdhkarTextAloud({
    arabic: options.arabic,
    fallbackText: options.englishFallback,
    voiceId: "clear",
  });
  return ctrlAwareResult(options.ctrl, fallbackRes);
}

function ctrlAwareResult(
  ctrl: AdhkarAudioController,
  res: { completed: boolean; error?: string }
): { completed: boolean; error?: string } {
  if (ctrl.cancelled) return { completed: false };
  return res;
}

const PREVIEW_SAMPLE_ARABIC =
  "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ. رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا.";
const PREVIEW_SAMPLE_ENGLISH =
  "Raditu billahi Rabba, wa bil-Islami dina, wa bi-Muhammadin sallallahu alayhi wa sallama Nabiyya. I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad, peace be upon him, as my Prophet.";
const PREVIEW_SAMPLE_HISN_ID = 87; // Short 11-second studio human Dua clip ("Raditu billahi Rabba...")

/**
 * Plays a quick 10–14 second audition sample of ANY selected AdhkarVoiceId so the user can
 * immediately hear the exact Sheikh or distinct spoken speaker.
 */
export async function previewAdhkarVoiceSample(
  voiceId: AdhkarVoiceId,
  categoryId: string,
  ctrl: AdhkarAudioController
): Promise<{ completed: boolean; error?: string }> {
  const normalized = normalizeAdhkarVoiceId(voiceId);

  if (isHumanSheikhVoiceId(normalized) && normalized !== "hisn_studio") {
    const track =
      getSheikhSessionTrackForCategory(normalized, categoryId) ||
      getSheikhSessionTrackForCategory(normalized, "morning");
    if (track) {
      const res = await playMp3WithFailover([track.url], ctrl, { maxPreviewSeconds: 14 });
      if (ctrl.cancelled || res === "stopped") return { completed: false };
      if (res === "ok") return { completed: true };
      return {
        completed: false,
        error: "Connect to the internet once to preview or save this Sheikh offline.",
      };
    }
  }

  return playHisnSupplicationByVoice({
    hisnAudioId: PREVIEW_SAMPLE_HISN_ID,
    arabic: PREVIEW_SAMPLE_ARABIC,
    englishFallback: PREVIEW_SAMPLE_ENGLISH,
    voiceId: normalized,
    ctrl,
  });
}

/**
 * Checks whether all per-card Hisn al-Muslim studio clips for a list of Hisn IDs are cached offline.
 */
export async function areHisnClipsCached(hisnIds: number[]): Promise<boolean> {
  const unique = Array.from(new Set(hisnIds.filter((n) => Number.isInteger(n) && n > 0)));
  if (unique.length === 0) return false;
  for (const id of unique) {
    const urls = getHisnItemAudioUrls(id);
    let anyHit = false;
    for (const u of urls) {
      if (await isAudioUrlCached(u)) {
        anyHit = true;
        break;
      }
    }
    if (!anyHit) return false;
  }
  return true;
}

/**
 * Downloads and caches per-card studio human audio clips in CacheStorage for 100% offline use.
 */
export async function cacheHisnClipsOffline(
  hisnIds: number[],
  onProgress?: (done: number, total: number) => void
): Promise<{ cachedCount: number; total: number }> {
  const unique = Array.from(new Set(hisnIds.filter((n) => Number.isInteger(n) && n > 0)));
  let cachedCount = 0;
  for (let i = 0; i < unique.length; i++) {
    const urls = getHisnItemAudioUrls(unique[i]);
    let ok = false;
    for (const u of urls) {
      if (await cacheAudioUrl(u)) {
        ok = true;
        break;
      }
    }
    if (ok) cachedCount += 1;
    onProgress?.(i + 1, unique.length);
  }
  return { cachedCount, total: unique.length };
}
