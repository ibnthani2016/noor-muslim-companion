import { LocalNotifications } from "@capacitor/local-notifications";
import { Capacitor, registerPlugin } from "@capacitor/core";
import type {
  AdhanAlertMode,
  AdhkarAlertMode,
  AdhkarVoiceId,
  AthanVoiceId,
  FajrAthanVoiceId,
  MorningAdhkarAlertMode,
  PerPrayerAdhanModes,
  PrayerAlertKey,
  PrayerTimeItem,
} from "@/types";
import {
  ADHAN_ALERT_MODES,
  ADHKAR_ALERT_MODES,
  ADHKAR_VOICE_GROUPS,
  ADHKAR_VOICE_OPTIONS,
  ADHKAR_VOICE_STORAGE_KEY,
  DEFAULT_ADHKAR_VOICE_ID,
  extractDeviceVoiceName,
  FAJR_ATHAN_VOICES,
  formatDeviceAdhkarVoiceId,
  getAdhkarVoiceProfile,
  getCachedAthanPlaybackUrl,
  getEffectiveAdhanMode,
  getEffectivePrayerAdhanMode,
  getFajrAthanMeta,
  isDeviceCustomAdhkarVoice,
  MORNING_ADHKAR_ALERT_MODES,
  normalizeAdhanMode,
  normalizeAdhkarAlertMode,
  normalizeAdhkarVoiceId,
  normalizeFajrAthanVoiceId,
  normalizeMorningAdhkarMode,
  playSoftOfflineChime,
  resolveAnyAthanVoiceMeta,
  WORKDAY_SMART_PRAYER_MODES,
} from "@/utils/athanAudio";
import {
  getSheikhSessionTrackForCategory,
  isHumanSheikhVoiceId,
} from "@/data/adhkarAudioMap";
import { getOfflineAudioUrl } from "@/utils/audioCache";
import {
  buildDayFastingAlerts,
  normalizeSuhoorAlarmMode,
  normalizeSuhoorAlarmScope,
  normalizeSuhoorLeadMinutes,
  SUHOOR_LEAD_OPTIONS,
  type SuhoorAlarmMode,
  type SuhoorAlarmScope,
  type SuhoorLeadMinutes,
} from "@/utils/fastingAlarms";
import { loadUnifiedFastingStore } from "@/utils/fastingLogs";

export {
  ADHAN_ALERT_MODES,
  ADHKAR_ALERT_MODES,
  ADHKAR_VOICE_GROUPS,
  ADHKAR_VOICE_OPTIONS,
  ADHKAR_VOICE_STORAGE_KEY,
  DEFAULT_ADHKAR_VOICE_ID,
  extractDeviceVoiceName,
  FAJR_ATHAN_VOICES,
  formatDeviceAdhkarVoiceId,
  getAdhkarVoiceProfile,
  getEffectiveAdhanMode,
  getEffectivePrayerAdhanMode,
  getFajrAthanMeta,
  isDeviceCustomAdhkarVoice,
  MORNING_ADHKAR_ALERT_MODES,
  normalizeAdhanMode,
  normalizeAdhkarAlertMode,
  normalizeAdhkarVoiceId,
  normalizeFajrAthanVoiceId,
  normalizeMorningAdhkarMode,
  normalizeSuhoorAlarmMode,
  normalizeSuhoorAlarmScope,
  normalizeSuhoorLeadMinutes,
  SUHOOR_LEAD_OPTIONS,
  WORKDAY_SMART_PRAYER_MODES,
};
export type {
  AdhanModeOption,
  AdhkarVoiceGroup,
  AdhkarVoiceProfile,
  MorningAdhkarModeOption,
} from "@/utils/athanAudio";
export type { SuhoorAlarmMode, SuhoorAlarmScope, SuhoorLeadMinutes };

export interface AndroidAlarmVolumeStatus {
  ok: boolean;
  alarmVolume: number;
  alarmMaxVolume: number;
  alarmPercent: number;
  canScheduleExactAlarms: boolean;
}

export interface NativeAdhanPlaybackStatus {
  isPlaying: boolean;
  title: string;
  mode: string;
  voice?: string;
}

interface NativeSpeechResult {
  completed: boolean;
  reason?: string;
}

export interface WidgetDaySchedule {
  dateKey: string;
  hijri: string;
  fajrMs: number;
  sunriseMs: number;
  dhuhrMs: number;
  asrMs: number;
  maghribMs: number;
  ishaMs: number;
}

export interface AndroidWidgetAudioState {
  audioEnabled: boolean;
  toggledAtMs: number;
  activeWidgets: number;
}

export interface AndroidWidgetPinResult {
  supported: boolean;
  pinRequested: boolean;
  activeWidgets: number;
}

export interface DiscoveredDeviceVoice {
  id: AdhkarVoiceId;
  voiceName: string;
  label: string;
  lang: string;
  gender: "male" | "female" | "neutral";
  offlineReady: boolean;
}

export interface NativeSheikhCacheStatus {
  voicePreset: string;
  morningCached: boolean;
  eveningCached: boolean;
  fullyCached: boolean;
}

interface NoorAdhanNativePlugin {
  scheduleAlarms(options: {
    alarms: {
      id: number;
      atMs: number;
      title: string;
      body: string;
      voice: string;
      mode: "interruptible" | "uninterruptible";
    }[];
  }): Promise<void>;
  cancelAlarms(): Promise<void>;
  testAdhan(options: {
    voice: string;
    title: string;
    body: string;
    delaySeconds: number;
    mode: "interruptible" | "uninterruptible";
  }): Promise<AndroidAlarmVolumeStatus>;
  stopAdhan(): Promise<void>;
  speakText(options: {
    arabic: string;
    fallbackText: string;
    rate?: number;
    pitch?: number;
    voicePreset?: string;
  }): Promise<NativeSpeechResult>;
  stopSpeech(): Promise<void>;
  getAvailableVoices(): Promise<{ voices: DiscoveredDeviceVoice[] }>;
  openTtsVoiceSettings(): Promise<{ launched: boolean }>;
  getCachedSheikhStatus(options: { voicePreset: string }): Promise<NativeSheikhCacheStatus>;
  cacheSheikhAdhkar(options: {
    voicePreset: string;
  }): Promise<{ ok: boolean; morningCached: boolean; eveningCached: boolean }>;
  cacheAthanVoiceNative(options: { voiceId: string }): Promise<{ ok: boolean; cached: boolean }>;
  getCachedAthanVoicesNative(): Promise<{ cachedIds: string[] }>;
  getPlaybackStatus(): Promise<NativeAdhanPlaybackStatus>;
  getAlarmVolumeStatus(): Promise<AndroidAlarmVolumeStatus>;
  syncWidgetData(options: {
    city: string;
    hijri: string;
    audioEnabled: boolean;
    userToggledAudio?: boolean;
    days: WidgetDaySchedule[];
  }): Promise<{ ok: boolean; activeWidgets: number }>;
  getWidgetAudioState(): Promise<AndroidWidgetAudioState>;
  requestPinWidget(): Promise<AndroidWidgetPinResult>;
}

const NoorAdhan = registerPlugin<NoorAdhanNativePlugin>("NoorAdhan");

const WEB_MORNING_ADHKAR_PASSAGES: { arabic: string; fallbackText: string }[] = [
  {
    arabic: "أَذْكَارُ الصَّبَاحِ. بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ.",
    fallbackText: "Morning Adhkar. Bismillahir Rahmanir Raheem.",
  },
  {
    arabic:
      "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ، لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ، لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ.",
    fallbackText:
      "Ayat al-Kursi. Allahu la ilaha illa Huwa, Al-Hayyul Qayyum. Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence.",
  },
  {
    arabic:
      "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.",
    fallbackText:
      "Asbahna wa asbahal mulku lillah, wal hamdu lillah. We have entered the morning and the dominion belongs to Allah.",
  },
  {
    arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.",
    fallbackText: "Subhanallahi wa bihamdih. Glory be to Allah and all praise is due to Him.",
  },
];

const WEB_EVENING_ADHKAR_PASSAGES: { arabic: string; fallbackText: string }[] = [
  {
    arabic: "أَذْكَارُ المَسَاءِ. بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ.",
    fallbackText: "Evening Adhkar. Bismillahir Rahmanir Raheem.",
  },
  {
    arabic:
      "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.",
    fallbackText:
      "Amsayna wa amsal mulku lillah, wal hamdu lillah. We have entered the evening and the dominion belongs to Allah.",
  },
  {
    arabic:
      "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ، لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ، لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ.",
    fallbackText:
      "Ayat al-Kursi. Allahu la ilaha illa Huwa, Al-Hayyul Qayyum. Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence.",
  },
  {
    arabic: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.",
    fallbackText:
      "A'udhu bikalimatil-lahit-tammati min sharri ma khalaq. I seek refuge in the perfect words of Allah from the evil of what He has created.",
  },
];

function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export function isAndroidWidgetSupported(): boolean {
  return isAndroidNative();
}

export async function syncAndroidPrayerWidget(options: {
  city: string;
  hijri: string;
  audioEnabled: boolean;
  userToggledAudio?: boolean;
  days: WidgetDaySchedule[];
}): Promise<{ ok: boolean; activeWidgets: number }> {
  if (!isAndroidNative()) return { ok: false, activeWidgets: 0 };
  try {
    return await NoorAdhan.syncWidgetData(options);
  } catch {
    return { ok: false, activeWidgets: 0 };
  }
}

export async function getAndroidWidgetAudioState(): Promise<AndroidWidgetAudioState | null> {
  if (!isAndroidNative()) return null;
  try {
    return await NoorAdhan.getWidgetAudioState();
  } catch {
    return null;
  }
}

export async function requestPinAndroidPrayerWidget(): Promise<AndroidWidgetPinResult | null> {
  if (!isAndroidNative()) return null;
  try {
    return await NoorAdhan.requestPinWidget();
  } catch {
    return null;
  }
}

export async function getAndroidAlarmVolumeStatus(): Promise<AndroidAlarmVolumeStatus | null> {
  if (!isAndroidNative()) return null;
  try {
    return await NoorAdhan.getAlarmVolumeStatus();
  } catch {
    return null;
  }
}

export async function stopNativeAdhanPlayback(): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NoorAdhan.stopAdhan();
  } catch {
    // Safe if native service is idle
  }
}

export function isAndroidNativePlatform(): boolean {
  return isAndroidNative();
}

function inferBrowserVoiceGender(name: string): "male" | "female" | "neutral" {
  const n = name.toLowerCase();
  if (
    n.includes("female") ||
    n.includes("zariyah") ||
    n.includes("salma") ||
    n.includes("laila") ||
    n.includes("amira") ||
    n.includes("fatima") ||
    n.includes("rana") ||
    n.includes("sana") ||
    n.includes("zira") ||
    n.includes("samantha") ||
    n.includes("aria") ||
    n.includes("jenny") ||
    n.includes("sonia") ||
    n.includes("libby") ||
    n.includes("susan") ||
    n.includes("karen") ||
    n.includes("victoria")
  ) {
    return "female";
  }
  if (
    n.includes("male") ||
    n.includes("hamed") ||
    n.includes("shakir") ||
    n.includes("maged") ||
    n.includes("tarik") ||
    n.includes("naayf") ||
    n.includes("hamdan") ||
    n.includes("fahed") ||
    n.includes("omar") ||
    n.includes("david") ||
    n.includes("mark") ||
    n.includes("guy") ||
    n.includes("ryan") ||
    n.includes("daniel") ||
    n.includes("alex") ||
    n.includes("george")
  ) {
    return "male";
  }
  return "neutral";
}

function pickWebSpeechVoiceByGenderAndSlot(
  pool: SpeechSynthesisVoice[],
  gender: "male" | "female",
  slot: number
): SpeechSynthesisVoice | null {
  if (pool.length === 0) return null;
  const matched: SpeechSynthesisVoice[] = [];
  const neutral: SpeechSynthesisVoice[] = [];
  const opposite: SpeechSynthesisVoice[] = [];
  for (const v of pool) {
    const g = inferBrowserVoiceGender(v.name);
    if (g === gender) matched.push(v);
    else if (g === "neutral") neutral.push(v);
    else opposite.push(v);
  }
  const ordered = [...matched, ...neutral, ...opposite];
  return ordered[Math.abs(slot) % ordered.length] || pool[0];
}

/**
 * Discovers distinct Arabic and English spoken voices installed on this Android phone, iPhone, or browser.
 */
export async function listAvailableAdhkarDeviceVoices(): Promise<DiscoveredDeviceVoice[]> {
  if (isAndroidNative()) {
    try {
      const res = await NoorAdhan.getAvailableVoices();
      const raw = Array.isArray(res?.voices) ? res.voices : [];
      return raw
        .filter((v) => v && typeof v.voiceName === "string" && v.voiceName.trim().length > 0)
        .map((v) => ({
          id: formatDeviceAdhkarVoiceId(v.voiceName),
          voiceName: v.voiceName,
          label: v.label || v.voiceName,
          lang: v.lang || "",
          gender: v.gender === "male" || v.gender === "female" ? v.gender : "neutral",
          offlineReady: Boolean(v.offlineReady),
        }));
    } catch {
      return [];
    }
  }

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return [];
  }

  let voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) {
    voices = await new Promise<SpeechSynthesisVoice[]>((resolve) => {
      const done = () => resolve(window.speechSynthesis.getVoices());
      const timer = setTimeout(done, 450);
      window.speechSynthesis.addEventListener(
        "voiceschanged",
        () => {
          clearTimeout(timer);
          done();
        },
        { once: true }
      );
    });
  }

  const ar = voices.filter((v) => v.lang.toLowerCase().startsWith("ar"));
  const en = voices.filter((v) => v.lang.toLowerCase().startsWith("en")).slice(0, 10);
  const seen = new Set<string>();
  const result: DiscoveredDeviceVoice[] = [];
  for (const v of [...ar, ...en]) {
    const cleanName = v.name.trim();
    if (!cleanName || seen.has(cleanName)) continue;
    seen.add(cleanName);
    const gender = inferBrowserVoiceGender(cleanName);
    const langPrefix = v.lang.toLowerCase().startsWith("ar") ? "Arabic" : "English";
    result.push({
      id: formatDeviceAdhkarVoiceId(cleanName),
      voiceName: cleanName,
      label: `${langPrefix} • ${cleanName}${v.localService ? " (Offline)" : ""}`,
      lang: v.lang,
      gender,
      offlineReady: Boolean(v.localService),
    });
  }
  return result;
}

export async function openNativeTtsVoiceInstaller(): Promise<boolean> {
  if (!isAndroidNative()) return false;
  try {
    const res = await NoorAdhan.openTtsVoiceSettings();
    return Boolean(res?.launched);
  } catch {
    return false;
  }
}

export async function getNativeSheikhAlarmCacheStatus(
  voiceId: AdhkarVoiceId
): Promise<NativeSheikhCacheStatus | null> {
  if (!isAndroidNative() || !isHumanSheikhVoiceId(voiceId)) return null;
  try {
    return await NoorAdhan.getCachedSheikhStatus({ voicePreset: voiceId });
  } catch {
    return null;
  }
}

export async function cacheNativeAthanVoice(
  voiceId: AthanVoiceId | FajrAthanVoiceId
): Promise<boolean> {
  if (!isAndroidNative()) return false;
  try {
    const res = await NoorAdhan.cacheAthanVoiceNative({ voiceId });
    return Boolean(res?.ok || res?.cached);
  } catch {
    return false;
  }
}

export async function getNativeCachedAthanVoices(): Promise<string[]> {
  if (!isAndroidNative()) return [];
  try {
    const res = await NoorAdhan.getCachedAthanVoicesNative();
    return Array.isArray(res?.cachedIds) ? res.cachedIds : [];
  } catch {
    return [];
  }
}

export async function cacheNativeSheikhAlarmAudio(
  voiceId: AdhkarVoiceId
): Promise<{ ok: boolean; morningCached: boolean; eveningCached: boolean }> {
  if (!isAndroidNative() || !isHumanSheikhVoiceId(voiceId)) {
    return { ok: false, morningCached: false, eveningCached: false };
  }
  try {
    return await NoorAdhan.cacheSheikhAdhkar({ voicePreset: voiceId });
  } catch {
    return { ok: false, morningCached: false, eveningCached: false };
  }
}

function speakSingleWebUtterance(
  text: string,
  langFallback: string,
  voice: SpeechSynthesisVoice | null,
  rate: number,
  pitch: number
): Promise<{ completed: boolean; error?: string }> {
  return new Promise((resolve) => {
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = pitch;
      utterance.lang = voice?.lang || langFallback;
      if (voice) utterance.voice = voice;

      let settled = false;
      const finish = (completed: boolean, error?: string) => {
        if (settled) return;
        settled = true;
        resolve({ completed, error });
      };

      utterance.onend = () => finish(true);
      utterance.onerror = (ev) => {
        const errCode = (ev as SpeechSynthesisErrorEvent).error;
        if (errCode === "canceled" || errCode === "interrupted") {
          finish(false);
          return;
        }
        finish(false, "Device voice synthesis is unavailable on this system.");
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      resolve({
        completed: false,
        error: "Could not start voice synthesis on this device.",
      });
    }
  });
}

/**
 * Speaks an Adhkar supplication aloud using native Android TextToSpeech inside the Android app
 * (selecting distinct installed or neural male/female speakers, bilingual Arabic+English, or exact
 * user-chosen device voices) or Web Speech API in browsers.
 */
export async function speakAdhkarTextAloud(options: {
  arabic: string;
  fallbackText: string;
  rate?: number;
  pitch?: number;
  voiceId?: AdhkarVoiceId;
}): Promise<{ completed: boolean; error?: string }> {
  const savedVoice = normalizeAdhkarVoiceId(
    options.voiceId ||
      (typeof window !== "undefined"
        ? localStorage.getItem(ADHKAR_VOICE_STORAGE_KEY)
        : DEFAULT_ADHKAR_VOICE_ID)
  );
  const customDeviceVoiceName = extractDeviceVoiceName(savedVoice);
  const profile = getAdhkarVoiceProfile(savedVoice);
  const rate = options.rate ?? (customDeviceVoiceName ? 0.9 : profile.rate);
  const pitch = options.pitch ?? (customDeviceVoiceName ? 1.0 : profile.pitch);
  const nativePreset = customDeviceVoiceName ? `device:${customDeviceVoiceName}` : profile.id;

  if (isAndroidNative()) {
    try {
      const res = await NoorAdhan.speakText({
        arabic: options.arabic,
        fallbackText: options.fallbackText,
        rate,
        pitch,
        voicePreset: nativePreset,
      });
      if (!res?.completed && res?.reason && res.reason !== "stopped") {
        return {
          completed: false,
          error: "Voice engine is unavailable on this device. Check Google Speech Services.",
        };
      }
      return { completed: Boolean(res?.completed) };
    } catch {
      return {
        completed: false,
        error: "Could not start Android voice reader on this device.",
      };
    }
  }

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return {
      completed: false,
      error: "Voice reading is unavailable in this browser.",
    };
  }

  try {
    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const arabicVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("ar"));
    const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
    const englishPool = englishVoices.length > 0 ? englishVoices : voices;

    if (customDeviceVoiceName) {
      const exact = voices.find((v) => v.name.trim() === customDeviceVoiceName) || null;
      const isAr = exact ? exact.lang.toLowerCase().startsWith("ar") : false;
      const textToRead =
        isAr || !options.fallbackText.trim() ? options.arabic : options.fallbackText;
      return await speakSingleWebUtterance(
        textToRead,
        exact?.lang || (isAr ? "ar-SA" : "en-US"),
        exact,
        rate,
        pitch
      );
    }

    if (profile.langMode === "en") {
      const chosenEn = pickWebSpeechVoiceByGenderAndSlot(
        englishPool,
        profile.speakerGender,
        profile.voiceSlot
      );
      const textToRead = options.fallbackText.trim() || options.arabic;
      return await speakSingleWebUtterance(textToRead, "en-US", chosenEn, rate, pitch);
    }

    const chosenAr = pickWebSpeechVoiceByGenderAndSlot(
      arabicVoices,
      profile.speakerGender,
      profile.voiceSlot
    );
    const chosenEnFallback = pickWebSpeechVoiceByGenderAndSlot(
      englishPool,
      profile.speakerGender,
      profile.voiceSlot
    );
    const shouldUseFallbackEn =
      !chosenAr && voices.length > 0 && Boolean(options.fallbackText.trim());

    if (shouldUseFallbackEn) {
      return await speakSingleWebUtterance(
        options.fallbackText,
        chosenEnFallback?.lang || "en-US",
        chosenEnFallback,
        rate,
        pitch
      );
    }

    const arRes = await speakSingleWebUtterance(
      options.arabic,
      chosenAr?.lang || "ar-SA",
      chosenAr,
      rate,
      pitch
    );
    if (!arRes.completed || !profile.isBilingual || !options.fallbackText.trim()) {
      return arRes;
    }

    const followUpEn = pickWebSpeechVoiceByGenderAndSlot(englishPool, "male", 0);
    return await speakSingleWebUtterance(
      options.fallbackText,
      followUpEn?.lang || "en-US",
      followUpEn,
      0.94,
      0.98
    );
  } catch {
    return {
      completed: false,
      error: "Could not start voice synthesis on this device.",
    };
  }
}

export async function stopAdhkarTextSpeech(): Promise<void> {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Safe on restricted browsers
    }
  }
  if (isAndroidNative()) {
    try {
      await NoorAdhan.stopSpeech();
    } catch {
      // Safe if plugin idle
    }
  }
}

export async function getActiveAdhanPlaybackStatus(): Promise<NativeAdhanPlaybackStatus> {
  if (activeWebMorningSpeechRunId > 0) {
    return {
      isPlaying: true,
      title:
        activeWebAdhkarPeriod === "evening"
          ? "Evening Adhkar • أذكار المساء"
          : "Morning Adhkar • أذكار الصباح",
      mode: "web",
      voice: activeWebAdhkarPeriod === "evening" ? "evening_adhkar" : "morning_adhkar",
    };
  }
  if (activeWebAthanAudio && !activeWebAthanAudio.paused) {
    return { isPlaying: true, title: "Time for Prayer", mode: "web" };
  }
  if (!isAndroidNative()) {
    return { isPlaying: false, title: "", mode: "" };
  }
  try {
    return await NoorAdhan.getPlaybackStatus();
  } catch {
    return { isPlaying: false, title: "", mode: "" };
  }
}

export async function stopAllAthanAudio(): Promise<void> {
  stopWebAthanAudio();
  stopWebMorningAdhkarAloud();
  await stopAdhkarTextSpeech();
  await stopNativeAdhanPlayback();
}

export const NOTIFICATION_SETTINGS_UPDATED_EVENT = "noor:notification-settings-updated";

export interface NotificationSettings {
  enabled: boolean;
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
  adhkarMorning: boolean;
  morningAdhkarMode?: MorningAdhkarAlertMode;
  adhkarEvening: boolean;
  eveningAdhkarMode?: AdhkarAlertMode;
  adhkarVoice?: AdhkarVoiceId;
  prePrayerMinutes?: 0 | 5 | 10 | 15;
  athanVoice?: AthanVoiceId;
  dedicatedFajrAdhan?: boolean;
  fajrAdhanVoice?: FajrAthanVoiceId;
  adhanMode?: AdhanAlertMode;
  usePerPrayerModes?: boolean;
  perPrayerModes?: PerPrayerAdhanModes;
  suhoorAlarmEnabled?: boolean;
  suhoorLeadMinutes?: SuhoorLeadMinutes;
  suhoorAlarmScope?: SuhoorAlarmScope;
  suhoorAlarmMode?: SuhoorAlarmMode;
  sunnahFastingReminders?: boolean;
  sunnahMonThuReminder?: boolean;
  sunnahWhiteDaysReminder?: boolean;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: true,
  fajr: true,
  dhuhr: true,
  asr: true,
  maghrib: true,
  isha: true,
  adhkarMorning: true,
  morningAdhkarMode: "notification",
  adhkarEvening: true,
  eveningAdhkarMode: "notification",
  adhkarVoice: DEFAULT_ADHKAR_VOICE_ID,
  prePrayerMinutes: 0,
  athanVoice: "makkah",
  dedicatedFajrAdhan: true,
  fajrAdhanVoice: "fajr",
  adhanMode: "uninterruptible",
  usePerPrayerModes: false,
  perPrayerModes: {
    fajr: "uninterruptible",
    dhuhr: "uninterruptible",
    asr: "uninterruptible",
    maghrib: "uninterruptible",
    isha: "uninterruptible",
  },
  suhoorAlarmEnabled: false,
  suhoorLeadMinutes: 45,
  suhoorAlarmScope: "fasting-days",
  suhoorAlarmMode: "alarm",
  sunnahFastingReminders: false,
  sunnahMonThuReminder: true,
  sunnahWhiteDaysReminder: true,
};

let activeWebTimers: ReturnType<typeof setTimeout>[] = [];
let activeWebAthanAudio: HTMLAudioElement | null = null;
let activeWebMorningSpeechRunId = 0;
let activeWebAdhkarPeriod: "morning" | "evening" = "morning";
let webMorningSpeechCounter = 0;
let androidChannelReady = false;

const PRAYER_NOTIFICATION_IDS: Record<string, number> = {
  fajr: 70001,
  dhuhr: 70002,
  asr: 70003,
  maghrib: 70004,
  isha: 70005,
};

/** Raw prayer times for one extra day, used to schedule alerts ahead of time. */
export interface DayPrayerTimes {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

const FUTURE_PRAYER_META = [
  { id: "fajr", name: "Fajr", arabic: "\u0627\u0644\u0641\u062c\u0631" },
  { id: "dhuhr", name: "Dhuhr", arabic: "\u0627\u0644\u0638\u0647\u0631" },
  { id: "asr", name: "Asr", arabic: "\u0627\u0644\u0639\u0635\u0631" },
  { id: "maghrib", name: "Maghrib", arabic: "\u0627\u0644\u0645\u063a\u0631\u0628" },
  { id: "isha", name: "Isha", arabic: "\u0627\u0644\u0639\u0634\u0627\u0621" },
] as const;

const LEGACY_CHANNEL_IDS = [
  "prayer_athan_channel",
  "noor_athan_makkah_v2",
  "noor_athan_madinah_v2",
  "noor_athan_aqsa_v2",
  "noor_athan_chime_v2",
  "noor_athan_makkah_v3",
  "noor_athan_madinah_v3",
  "noor_athan_aqsa_v3",
  "noor_athan_chime_v3",
];
const REMINDER_CHANNEL_ID = "noor_adhkar_reminders_v2";
const TEST_ATHAN_NOTIFICATION_ID = 99999;

const ATHAN_CHANNEL_MAP: Partial<
  Record<
    AthanVoiceId,
    { id: string; name: string; sound: string; iosSound: string; importance: 4 | 5 }
  >
> = {
  makkah: {
    id: "noor_athan_makkah_v4",
    name: "Athan (Makkah)",
    sound: "athan_makkah.m4a",
    iosSound: "athan_makkah.caf",
    importance: 5,
  },
  madinah: {
    id: "noor_athan_madinah_v4",
    name: "Athan (Madinah)",
    sound: "athan_madinah.m4a",
    iosSound: "athan_madinah.caf",
    importance: 5,
  },
  aqsa: {
    id: "noor_athan_aqsa_v4",
    name: "Athan (Classic - Aaqib Azeez)",
    sound: "athan_classic.m4a",
    iosSound: "athan_classic.caf",
    importance: 5,
  },
  takbir: {
    id: "noor_athan_takbir_v4",
    name: "Athan (Short Takbir)",
    sound: "athan_takbir.m4a",
    iosSound: "athan_takbir.caf",
    importance: 5,
  },
  chime: {
    id: "noor_athan_chime_v4",
    name: "Athan (Gentle Chime)",
    // Maps to bundled android/app/src/main/res/raw/athan.wav (R.raw.athan)
    sound: "athan.wav",
    iosSound: "athan_chime.caf",
    importance: 4,
  },
};

export function isNativeNotificationPlatform(): boolean {
  return Capacitor.isNativePlatform();
}

function getAthanChannel(voiceId: AthanVoiceId = "makkah") {
  return ATHAN_CHANNEL_MAP[voiceId] || ATHAN_CHANNEL_MAP.makkah!;
}

function getNotificationSound(voiceId: AthanVoiceId = "makkah"): string {
  const ch = getAthanChannel(voiceId);
  return Capacitor.getPlatform() === "ios" ? ch.iosSound : ch.sound;
}

function clearWebTimers() {
  activeWebTimers.forEach((t) => clearTimeout(t));
  activeWebTimers = [];
}

async function ensureAndroidNotificationChannels() {
  if (androidChannelReady || Capacitor.getPlatform() !== "android") return;
  try {
    // Remove older channels so Android binds the loudness-normalized v3 audio files.
    for (const oldId of LEGACY_CHANNEL_IDS) {
      try {
        await LocalNotifications.deleteChannel({ id: oldId });
      } catch {
        // Ignore if legacy channel never existed
      }
    }

    for (const ch of Object.values(ATHAN_CHANNEL_MAP)) {
      await LocalNotifications.createChannel({
        id: ch.id,
        name: ch.name,
        description: "Exact prayer time call to prayer with selected Muezzin audio.",
        importance: ch.importance,
        visibility: 1,
        sound: ch.sound,
        vibration: true,
        lights: true,
        lightColor: "#10B981",
      });
    }

    await LocalNotifications.createChannel({
      id: REMINDER_CHANNEL_ID,
      name: "Adhkar & Pre-Prayer Reminders",
      description: "Quiet reminders before Salah and for Morning/Evening Adhkar.",
      importance: 3,
      visibility: 1,
      vibration: true,
    });

    androidChannelReady = true;
  } catch (e) {
    console.warn("Failed to create Android notification channels:", e);
  }
}

async function cancelPendingNativeNotifications() {
  if (!Capacitor.isNativePlatform()) return;
  if (isAndroidNative()) {
    try {
      await NoorAdhan.cancelAlarms();
    } catch {
      // Safe if plugin unavailable
    }
  }
  try {
    const pending = await LocalNotifications.getPending();
    const toCancel = pending.notifications.filter((n) => n.id !== TEST_ATHAN_NOTIFICATION_ID);
    if (toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: toCancel });
    }
  } catch (e) {
    console.warn("Failed to cancel pending native notifications:", e);
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await LocalNotifications.requestPermissions();
      return status.display === "granted";
    } catch (e) {
      console.warn("Native notification permission error:", e);
      return false;
    }
  } else if (typeof window !== "undefined" && "Notification" in window) {
    try {
      const permission = await Notification.requestPermission();
      return permission === "granted";
    } catch (e) {
      console.warn("Web notification permission error:", e);
      return false;
    }
  }
  return false;
}

export async function schedulePrayerNotifications(
  prayers: PrayerTimeItem[],
  settings: NotificationSettings,
  cityName: string,
  isAudioEnabled: boolean = true,
  futureDays: DayPrayerTimes[] = [],
  hijriOffset: number = 0
) {
  clearWebTimers();
  if (!settings.enabled) {
    await cancelPendingNativeNotifications();
    return;
  }

  const now = new Date();
  const effectiveMode = getEffectiveAdhanMode(settings.adhanMode, isAudioEnabled);
  const resolvePrayerMode = (prayerKey: PrayerAlertKey): AdhanAlertMode =>
    getEffectivePrayerAdhanMode({
      globalMode: settings.adhanMode,
      usePerPrayerModes: settings.usePerPrayerModes,
      perPrayerModes: settings.perPrayerModes,
      prayerKey,
      isAudioEnabled,
    });
  const shouldReadMorningAdhkarAloud =
    normalizeAdhkarAlertMode(settings.morningAdhkarMode) === "read-aloud" && isAudioEnabled;
  const shouldReadEveningAdhkarAloud =
    normalizeAdhkarAlertMode(settings.eveningAdhkarMode) === "read-aloud" && isAudioEnabled;
  const nativeAlarmMode: "interruptible" | "uninterruptible" =
    effectiveMode === "interruptible" ? "interruptible" : "uninterruptible";
  const fajrItem = prayers.find((p) => p.id === "fajr");
  const sunriseItem = prayers.find((p) => p.id === "sunrise");
  const asrItem = prayers.find((p) => p.id === "asr");
  const maghribItem = prayers.find((p) => p.id === "maghrib");
  const fastingLogs =
    typeof window !== "undefined" ? loadUnifiedFastingStore().logs : {};

  // Build unified list of scheduled events (5 prayers + Morning/Evening Adhkar + Suhoor/Fasting)
  const eventsToSchedule: {
    id: number;
    title: string;
    body: string;
    at: Date;
    playSound: boolean;
    alarmMode?: "interruptible" | "uninterruptible";
    isFajr?: boolean;
    customVoice?: "morning_adhkar" | "evening_adhkar" | "suhoor_alarm";
  }[] = [];

  const preMins = settings.prePrayerMinutes || 0;

  for (const prayer of prayers) {
    if (prayer.id === "sunrise") continue;
    const isEnabled = settings[prayer.id as keyof NotificationSettings];
    if (!isEnabled) continue;

    const prayerKey = prayer.id as PrayerAlertKey;
    const prayerMode = resolvePrayerMode(prayerKey);
    const shouldPlayThisPrayer = prayerMode !== "notification";
    const prayerTime = new Date(prayer.time);
    const id = PRAYER_NOTIFICATION_IDS[prayer.id] ?? 70099;

    if (preMins > 0) {
      const preTime = new Date(prayerTime.getTime() - preMins * 60 * 1000);
      if (preTime.getTime() > now.getTime()) {
        eventsToSchedule.push({
          id: id + 100,
          title: `${prayer.name} in ${preMins} minutes`,
          body: `Prepare for ${prayer.name} (${prayer.formattedTime}) in ${cityName}.`,
          at: preTime,
          playSound: false,
        });
      }
    }

    if (prayerTime.getTime() > now.getTime()) {
      eventsToSchedule.push({
        id,
        title: `Time for ${prayer.name} Prayer • حان الآن موعد أذان ${prayer.arabicName}`,
        body: `It is now time for ${prayer.name} (${prayer.formattedTime}) in ${cityName}.`,
        at: prayerTime,
        playSound: shouldPlayThisPrayer,
        alarmMode: prayerMode === "interruptible" ? "interruptible" : "uninterruptible",
        isFajr: prayer.id === "fajr",
      });
    }
  }

  // Morning Adhkar: 30 minutes after Sunrise (optional silent reminder OR read aloud with Stop button)
  if (settings.adhkarMorning && sunriseItem) {
    const morningTime = new Date(sunriseItem.time.getTime() + 30 * 60 * 1000);
    if (morningTime.getTime() > now.getTime()) {
      eventsToSchedule.push({
        id: 80001,
        title: "Morning Adhkar • أذكار الصباح",
        body: shouldReadMorningAdhkarAloud
          ? "Reading Morning Adhkar aloud. Tap Stop Adhkar to silence."
          : "Begin your morning with the remembrance of Allah and His daily fortress.",
        at: morningTime,
        playSound: shouldReadMorningAdhkarAloud,
        customVoice: shouldReadMorningAdhkarAloud ? "morning_adhkar" : undefined,
      });
    }
  }

  // Evening Adhkar: 30 minutes after Asr (optional silent reminder OR read aloud with Stop button)
  if (settings.adhkarEvening && (asrItem || maghribItem)) {
    const eveningTime = asrItem
      ? new Date(asrItem.time.getTime() + 30 * 60 * 1000)
      : new Date(maghribItem!.time.getTime() - 30 * 60 * 1000);
    if (eveningTime.getTime() > now.getTime()) {
      eventsToSchedule.push({
        id: 80002,
        title: "Evening Adhkar • أذكار المساء",
        body: shouldReadEveningAdhkarAloud
          ? "Reading Evening Adhkar aloud. Tap Stop Adhkar to silence."
          : "Time for your evening supplications after Asr.",
        at: eveningTime,
        playSound: shouldReadEveningAdhkarAloud,
        customVoice: shouldReadEveningAdhkarAloud ? "evening_adhkar" : undefined,
      });
    }
  }

  // Today's Pre-Fajr Suhoor Alarm & Tonight's Sunnah Fasting Reminder
  if (fajrItem && maghribItem) {
    const tomorrowDay = futureDays[0];
    const tomorrowDate = tomorrowDay
      ? tomorrowDay.fajr
      : new Date(fajrItem.time.getTime() + 24 * 60 * 60 * 1000);
    const todayFastingAlerts = buildDayFastingAlerts({
      dayDate: fajrItem.time,
      fajr: fajrItem.time,
      maghrib: maghribItem.time,
      nextDayDate: tomorrowDate,
      nextDayFajr: tomorrowDay?.fajr,
      now,
      cityName,
      hijriOffset,
      config: settings,
      fastingLogs,
      isAudioEnabled,
      idOffset: 0,
    });
    eventsToSchedule.push(...todayFastingAlerts);
  }

  // Look-ahead: schedule the following days too, so alerts (e.g. tomorrow's Fajr & Morning Adhkar)
  // still fire if the app is not opened again. IDs are offset by 10 per day.
  futureDays.forEach((day, index) => {
    const offset = (index + 1) * 10;
    const fmt = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    for (const meta of FUTURE_PRAYER_META) {
      if (!settings[meta.id]) continue;
      const prayerTime = day[meta.id];
      const baseId = PRAYER_NOTIFICATION_IDS[meta.id];

      if (preMins > 0) {
        const preTime = new Date(prayerTime.getTime() - preMins * 60 * 1000);
        if (preTime.getTime() > now.getTime()) {
          eventsToSchedule.push({
            id: baseId + 100 + offset,
            title: `${meta.name} in ${preMins} minutes`,
            body: `Prepare for ${meta.name} (${fmt(prayerTime)}) in ${cityName}.`,
            at: preTime,
            playSound: false,
          });
        }
      }

      if (prayerTime.getTime() > now.getTime()) {
        const dayPrayerMode = resolvePrayerMode(meta.id as PrayerAlertKey);
        eventsToSchedule.push({
          id: baseId + offset,
          title: `Time for ${meta.name} Prayer \u2022 \u062d\u0627\u0646 \u0627\u0644\u0622\u0646 \u0645\u0648\u0639\u062f \u0623\u0630\u0627\u0646 ${meta.arabic}`,
          body: `It is now time for ${meta.name} (${fmt(prayerTime)}) in ${cityName}.`,
          at: prayerTime,
          playSound: dayPrayerMode !== "notification",
          alarmMode: dayPrayerMode === "interruptible" ? "interruptible" : "uninterruptible",
          isFajr: meta.id === "fajr",
        });
      }
    }

    if (settings.adhkarMorning) {
      const morningTime = new Date(day.sunrise.getTime() + 30 * 60 * 1000);
      if (morningTime.getTime() > now.getTime()) {
        eventsToSchedule.push({
          id: 80001 + offset,
          title: "Morning Adhkar \u2022 \u0623\u0630\u0643\u0627\u0631 \u0627\u0644\u0635\u0628\u0627\u062d",
          body: shouldReadMorningAdhkarAloud
            ? "Reading Morning Adhkar aloud. Tap Stop Adhkar to silence."
            : "Begin your morning with the remembrance of Allah and His daily fortress.",
          at: morningTime,
          playSound: shouldReadMorningAdhkarAloud,
          customVoice: shouldReadMorningAdhkarAloud ? "morning_adhkar" : undefined,
        });
      }
    }

    if (settings.adhkarEvening) {
      const eveningTime = new Date(day.asr.getTime() + 30 * 60 * 1000);
      if (eveningTime.getTime() > now.getTime()) {
        eventsToSchedule.push({
          id: 80002 + offset,
          title: "Evening Adhkar \u2022 \u0623\u0630\u0643\u0627\u0631 \u0627\u0644\u0645\u0633\u0627\u0621",
          body: shouldReadEveningAdhkarAloud
            ? "Reading Evening Adhkar aloud. Tap Stop Adhkar to silence."
            : "Time for your evening supplications after Asr.",
          at: eveningTime,
          playSound: shouldReadEveningAdhkarAloud,
          customVoice: shouldReadEveningAdhkarAloud ? "evening_adhkar" : undefined,
        });
      }
    }

    const followingDay = futureDays[index + 1];
    const followingDate = followingDay
      ? followingDay.fajr
      : new Date(day.fajr.getTime() + 24 * 60 * 60 * 1000);
    const futureFastingAlerts = buildDayFastingAlerts({
      dayDate: day.fajr,
      fajr: day.fajr,
      maghrib: day.maghrib,
      nextDayDate: followingDate,
      nextDayFajr: followingDay?.fajr,
      now,
      cityName,
      hijriOffset,
      config: settings,
      fastingLogs,
      isAudioEnabled,
      idOffset: offset,
    });
    eventsToSchedule.push(...futureFastingAlerts);
  });

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidNotificationChannels();
      await cancelPendingNativeNotifications();

      const voiceId: AthanVoiceId = settings.athanVoice || "makkah";
      const fajrVoiceId: FajrAthanVoiceId = normalizeFajrAthanVoiceId(settings.fajrAdhanVoice);
      const adhkarVoicePreset: AdhkarVoiceId = normalizeAdhkarVoiceId(
        settings.adhkarVoice ||
          (typeof window !== "undefined" ? localStorage.getItem(ADHKAR_VOICE_STORAGE_KEY) : DEFAULT_ADHKAR_VOICE_ID)
      );
      const useDedicatedFajr = settings.dedicatedFajrAdhan !== false && voiceId !== "chime";
      const resolveVoice = (isFajr?: boolean): AthanVoiceId | FajrAthanVoiceId =>
        isFajr && useDedicatedFajr ? fajrVoiceId : voiceId;
      const athanChannel = getAthanChannel(voiceId);
      const athanSound = getNotificationSound(voiceId);

      if (isAndroidNative()) {
        const adhanEvents = eventsToSchedule.filter((ev) => ev.playSound);
        const reminderEvents = eventsToSchedule.filter((ev) => !ev.playSound);

        // Route prayer-time Adhan calls, read-aloud Adhkar, and Suhoor wake-up alarms through native AlarmManager
        let scheduledViaNativeAlarm = adhanEvents.length === 0;
        if (adhanEvents.length > 0) {
          try {
            await NoorAdhan.scheduleAlarms({
              alarms: adhanEvents.map((ev) => ({
                id: ev.id,
                atMs: ev.at.getTime(),
                title: ev.title,
                body: ev.body,
                voice:
                  ev.customVoice === "suhoor_alarm"
                    ? "suhoor_alarm"
                    : ev.customVoice
                      ? `${ev.customVoice}:${adhkarVoicePreset}`
                      : resolveVoice(ev.isFajr),
                mode:
                  ev.customVoice === "suhoor_alarm"
                    ? "uninterruptible"
                    : ev.alarmMode || nativeAlarmMode,
              })),
            });
            scheduledViaNativeAlarm = true;
          } catch (e) {
            console.warn("Native Adhan alarm scheduler unavailable, falling back:", e);
          }
        }

        const localBatch = scheduledViaNativeAlarm ? reminderEvents : eventsToSchedule;
        if (localBatch.length > 0) {
          await LocalNotifications.schedule({
            notifications: localBatch.map((ev) => ({
              id: ev.id,
              title: ev.title,
              body: ev.body,
              schedule: { at: ev.at, allowWhileIdle: true },
              sound: ev.playSound ? athanSound : undefined,
              smallIcon: "ic_stat_name",
              iconColor: "#10B981",
              channelId: ev.playSound ? athanChannel.id : REMINDER_CHANNEL_ID,
            })),
          });
        }
      } else if (eventsToSchedule.length > 0) {
        // Keep chronological nearest 60 items on iOS to respect Apple's 64-pending-notification limit
        const iosSafeBatch = [...eventsToSchedule]
          .sort((a, b) => a.at.getTime() - b.at.getTime())
          .slice(0, 60);
        await LocalNotifications.schedule({
          notifications: iosSafeBatch.map((ev) => ({
            id: ev.id,
            title: ev.title,
            body: ev.body,
            // allowWhileIdle forces setExactAndAllowWhileIdle so Doze does not swallow Fajr.
            schedule: { at: ev.at, allowWhileIdle: true },
            sound: ev.playSound
              ? ev.customVoice === "morning_adhkar" ||
                ev.customVoice === "evening_adhkar" ||
                ev.customVoice === "suhoor_alarm"
                ? getNotificationSound("chime")
                : ev.isFajr && useDedicatedFajr && Capacitor.getPlatform() === "ios"
                  ? "athan_fajr.caf"
                  : athanSound
              : undefined,
            smallIcon: "ic_stat_name",
            iconColor: "#10B981",
            channelId: ev.playSound ? athanChannel.id : REMINDER_CHANNEL_ID,
          })),
        });
      }
    } catch (e) {
      console.warn("Failed to schedule native notifications:", e);
    }
  } else if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
    // Schedule in-session Web Notifications for open browser/PWA tabs
    const voiceId: AthanVoiceId = settings.athanVoice || "makkah";
    const fajrVoiceId: FajrAthanVoiceId = normalizeFajrAthanVoiceId(settings.fajrAdhanVoice);
    const useDedicatedFajr = settings.dedicatedFajrAdhan !== false && voiceId !== "chime";
    for (const ev of eventsToSchedule) {
      const delayMs = ev.at.getTime() - now.getTime();
      if (delayMs > 0 && delayMs <= 24 * 60 * 60 * 1000) {
        const chosenVoice: AthanVoiceId | FajrAthanVoiceId =
          ev.isFajr && useDedicatedFajr ? fajrVoiceId : voiceId;
        const timer = setTimeout(() => {
          showWebNotification(ev.title, ev.body);
          if (ev.playSound && isAudioEnabled) {
            if (ev.customVoice === "morning_adhkar") {
              void playWebAdhkarAloud("morning");
            } else if (ev.customVoice === "evening_adhkar") {
              void playWebAdhkarAloud("evening");
            } else if (ev.customVoice === "suhoor_alarm") {
              playWebAthanAudio("chime");
            } else {
              playWebAthanAudio(chosenVoice);
            }
          }
        }, delayMs);
        activeWebTimers.push(timer);
      }
    }
  }
}

function notifyWebAthanStateChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("noor:athan-state"));
  }
}

export function stopWebMorningAdhkarAloud() {
  if (activeWebMorningSpeechRunId !== 0) {
    activeWebMorningSpeechRunId = 0;
    if (activeWebAthanAudio) {
      try {
        activeWebAthanAudio.pause();
        activeWebAthanAudio.currentTime = 0;
      } catch {
        // Safe if audio element already stopped
      }
      activeWebAthanAudio = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Safe if speechSynthesis unavailable
      }
    }
    notifyWebAthanStateChanged();
  }
}

export async function playWebAdhkarAloud(period: "morning" | "evening" = "morning"): Promise<void> {
  if (typeof window === "undefined") return;
  stopWebAthanAudio();
  stopWebMorningAdhkarAloud();

  const savedVoice = normalizeAdhkarVoiceId(
    localStorage.getItem(ADHKAR_VOICE_STORAGE_KEY) || DEFAULT_ADHKAR_VOICE_ID
  );

  webMorningSpeechCounter += 1;
  const runId = webMorningSpeechCounter;
  activeWebAdhkarPeriod = period;
  activeWebMorningSpeechRunId = runId;
  notifyWebAthanStateChanged();

  if (isHumanSheikhVoiceId(savedVoice)) {
    const sheikhTrack = getSheikhSessionTrackForCategory(savedVoice, period);
    if (sheikhTrack) {
      const cachedUrl = await getOfflineAudioUrl(sheikhTrack.url);
      if (activeWebMorningSpeechRunId !== runId) {
        if (cachedUrl) URL.revokeObjectURL(cachedUrl);
        return;
      }
      const playedSheikh = await new Promise<boolean>((resolve) => {
        const audio = new Audio(cachedUrl || sheikhTrack.url);
        activeWebAthanAudio = audio;
        const cleanupBlob = () => {
          if (cachedUrl) URL.revokeObjectURL(cachedUrl);
        };
        audio.onended = () => {
          cleanupBlob();
          if (activeWebAthanAudio === audio) activeWebAthanAudio = null;
          resolve(true);
        };
        audio.onerror = () => {
          cleanupBlob();
          if (activeWebAthanAudio === audio) activeWebAthanAudio = null;
          resolve(false);
        };
        audio.play().catch(() => {
          cleanupBlob();
          if (activeWebAthanAudio === audio) activeWebAthanAudio = null;
          resolve(false);
        });
      });

      if (playedSheikh || activeWebMorningSpeechRunId !== runId) {
        if (activeWebMorningSpeechRunId === runId) {
          activeWebMorningSpeechRunId = 0;
          notifyWebAthanStateChanged();
        }
        return;
      }
    }
  }

  const passages =
    period === "evening" ? WEB_EVENING_ADHKAR_PASSAGES : WEB_MORNING_ADHKAR_PASSAGES;
  for (const item of passages) {
    if (activeWebMorningSpeechRunId !== runId) break;
    const res = await speakAdhkarTextAloud({
      arabic: item.arabic,
      fallbackText: item.fallbackText,
      voiceId: savedVoice,
    });
    if (!res.completed || activeWebMorningSpeechRunId !== runId) {
      break;
    }
  }

  if (activeWebMorningSpeechRunId === runId) {
    activeWebMorningSpeechRunId = 0;
    notifyWebAthanStateChanged();
  }
}

export function playWebMorningAdhkarAloud(): Promise<void> {
  return playWebAdhkarAloud("morning");
}

export function stopWebAthanAudio() {
  if (activeWebAthanAudio) {
    try {
      activeWebAthanAudio.pause();
      activeWebAthanAudio.currentTime = 0;
    } catch {
      // Safe if audio element already stopped
    }
    activeWebAthanAudio = null;
    notifyWebAthanStateChanged();
  }
}

export function playWebAthanAudio(voiceId: AthanVoiceId | FajrAthanVoiceId = "makkah") {
  if (typeof window === "undefined") return;
  stopWebAthanAudio();
  stopWebMorningAdhkarAloud();
  const meta = resolveAnyAthanVoiceMeta(voiceId);
  if (!meta.url) {
    playSoftOfflineChime();
    return;
  }
  void getCachedAthanPlaybackUrl(voiceId).then((resolvedSrc) => {
    const src = resolvedSrc || meta.url;
    if (!src) {
      playSoftOfflineChime();
      return;
    }
    const isBlob = src.startsWith("blob:");
    try {
      const audio = new Audio(src);
      activeWebAthanAudio = audio;
      notifyWebAthanStateChanged();
      audio.onended = () => {
        if (isBlob) URL.revokeObjectURL(src);
        if (activeWebAthanAudio === audio) {
          activeWebAthanAudio = null;
          notifyWebAthanStateChanged();
        }
      };
      audio.play().catch(() => {
        if (isBlob) URL.revokeObjectURL(src);
        if (activeWebAthanAudio === audio) {
          activeWebAthanAudio = null;
          notifyWebAthanStateChanged();
        }
        playSoftOfflineChime();
      });
    } catch {
      if (isBlob) URL.revokeObjectURL(src);
      activeWebAthanAudio = null;
      notifyWebAthanStateChanged();
      playSoftOfflineChime();
    }
  });
}

export async function scheduleTestAdhkarNotification(
  period: "morning" | "evening",
  cityName: string = "your city",
  delaySeconds: number = 10,
  adhkarMode: AdhkarAlertMode = "read-aloud",
  adhanAlertMode: AdhanAlertMode = "uninterruptible",
  adhkarVoiceId?: AdhkarVoiceId
): Promise<boolean> {
  const effectiveAdhkarMode = normalizeAdhkarAlertMode(adhkarMode);
  const nativeMode: "interruptible" | "uninterruptible" =
    normalizeAdhanMode(adhanAlertMode) === "interruptible" ? "interruptible" : "uninterruptible";
  const chosenPreset = normalizeAdhkarVoiceId(
    adhkarVoiceId ||
      (typeof window !== "undefined" ? localStorage.getItem(ADHKAR_VOICE_STORAGE_KEY) : "clear")
  );
  const isEvening = period === "evening";
  const title = isEvening
    ? "Evening Adhkar • أذكار المساء"
    : "Morning Adhkar • أذكار الصباح";
  const label = isEvening ? "Evening Adhkar" : "Morning Adhkar";
  const voiceKey = `${isEvening ? "evening_adhkar" : "morning_adhkar"}:${chosenPreset}`;

  if (Capacitor.isNativePlatform()) {
    try {
      const granted = await requestNotificationPermissions();
      if (!granted) return false;
      await ensureAndroidNotificationChannels();

      if (effectiveAdhkarMode === "notification") {
        const fireAt = new Date(Date.now() + delaySeconds * 1000);
        await LocalNotifications.schedule({
          notifications: [
            {
              id: TEST_ATHAN_NOTIFICATION_ID,
              title,
              body: `Silent ${label} reminder test for ${cityName}.`,
              schedule: { at: fireAt, allowWhileIdle: true },
              sound: undefined,
              smallIcon: "ic_stat_name",
              iconColor: "#10B981",
              channelId: REMINDER_CHANNEL_ID,
            },
          ],
        });
        return true;
      }

      if (isAndroidNative()) {
        const res = await NoorAdhan.testAdhan({
          voice: voiceKey,
          title,
          body: `Reading ${label} aloud for ${cityName}. Tap Stop Adhkar to silence.`,
          delaySeconds,
          mode: nativeMode,
        });
        return Boolean(res?.ok);
      }

      const fireAt = new Date(Date.now() + delaySeconds * 1000);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_ATHAN_NOTIFICATION_ID,
            title,
            body: `${label} reminder for ${cityName}.`,
            schedule: { at: fireAt, allowWhileIdle: true },
            sound: getNotificationSound("chime"),
            smallIcon: "ic_stat_name",
            iconColor: "#10B981",
            channelId: getAthanChannel("chime").id,
          },
        ],
      });
      return true;
    } catch (e) {
      console.warn(`Failed to schedule test ${label} notification:`, e);
      return false;
    }
  }

  const granted = await requestNotificationPermissions();
  if (!granted) {
    if (effectiveAdhkarMode === "read-aloud") {
      void playWebAdhkarAloud(period);
      return true;
    }
    return false;
  }

  showWebNotification(
    title,
    effectiveAdhkarMode === "read-aloud"
      ? `Reading ${label} aloud. Tap Stop Adhkar to silence.`
      : `Silent ${label} reminder test for ${cityName}.`
  );
  if (effectiveAdhkarMode === "read-aloud") {
    void playWebAdhkarAloud(period);
  }
  return true;
}

export async function scheduleTestMorningAdhkarNotification(
  cityName: string = "your city",
  delaySeconds: number = 10,
  morningMode: MorningAdhkarAlertMode = "read-aloud",
  adhanAlertMode: AdhanAlertMode = "uninterruptible"
): Promise<boolean> {
  return scheduleTestAdhkarNotification("morning", cityName, delaySeconds, morningMode, adhanAlertMode);
}

export async function scheduleTestSuhoorNotification(
  cityName: string = "your city",
  delaySeconds: number = 10,
  suhoorMode: SuhoorAlarmMode = "alarm",
  leadMinutes: SuhoorLeadMinutes = 45
): Promise<boolean> {
  const mode = normalizeSuhoorAlarmMode(suhoorMode);
  const title = "Suhoor Wake-Up • وقت السحور";
  if (Capacitor.isNativePlatform()) {
    try {
      const granted = await requestNotificationPermissions();
      if (!granted) return false;
      await ensureAndroidNotificationChannels();

      if (mode === "notification") {
        const fireAt = new Date(Date.now() + delaySeconds * 1000);
        await LocalNotifications.schedule({
          notifications: [
            {
              id: TEST_ATHAN_NOTIFICATION_ID,
              title,
              body: `Silent Suhoor reminder test (${leadMinutes}m before Fajr in ${cityName}).`,
              schedule: { at: fireAt, allowWhileIdle: true },
              sound: undefined,
              smallIcon: "ic_stat_name",
              iconColor: "#10B981",
              channelId: REMINDER_CHANNEL_ID,
            },
          ],
        });
        return true;
      }

      if (isAndroidNative()) {
        const res = await NoorAdhan.testAdhan({
          voice: "suhoor_alarm",
          title,
          body: `Testing pre-Fajr Suhoor alarm (${leadMinutes}m before Fajr in ${cityName}). Tap Stop Suhoor to silence.`,
          delaySeconds,
          mode: "uninterruptible",
        });
        return Boolean(res?.ok);
      }

      const fireAt = new Date(Date.now() + delaySeconds * 1000);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_ATHAN_NOTIFICATION_ID,
            title,
            body: `Pre-Fajr Suhoor reminder (${leadMinutes}m before Fajr in ${cityName}).`,
            schedule: { at: fireAt, allowWhileIdle: true },
            sound: getNotificationSound("chime"),
            smallIcon: "ic_stat_name",
            iconColor: "#10B981",
            channelId: getAthanChannel("chime").id,
          },
        ],
      });
      return true;
    } catch (e) {
      console.warn("Failed to schedule test Suhoor notification:", e);
      return false;
    }
  }

  const granted = await requestNotificationPermissions();
  if (!granted) {
    if (mode === "alarm") {
      playWebAthanAudio("chime");
      return true;
    }
    return false;
  }

  showWebNotification(
    title,
    mode === "alarm"
      ? `Testing pre-Fajr Suhoor wake-up chime (${leadMinutes}m before Fajr in ${cityName}).`
      : `Silent Suhoor reminder test (${leadMinutes}m before Fajr in ${cityName}).`
  );
  if (mode === "alarm") {
    playWebAthanAudio("chime");
  }
  return true;
}

export async function scheduleTestAthanNotification(
  voiceId: AthanVoiceId | FajrAthanVoiceId = "makkah",
  cityName: string = "your city",
  delaySeconds: number = 10,
  mode: AdhanAlertMode = "uninterruptible"
): Promise<boolean> {
  const voiceLabel = resolveAnyAthanVoiceMeta(voiceId).name;
  const isFajrVoice = voiceId === "fajr" || voiceId === "fajr_makkah" || voiceId === "fajr_alafasy";
  const normalizedMode = normalizeAdhanMode(mode);
  if (Capacitor.isNativePlatform()) {
    try {
      const granted = await requestNotificationPermissions();
      if (!granted) return false;
      await ensureAndroidNotificationChannels();
      if (normalizedMode === "notification") {
        const fireAt = new Date(Date.now() + delaySeconds * 1000);
        await LocalNotifications.schedule({
          notifications: [
            {
              id: TEST_ATHAN_NOTIFICATION_ID,
              title: "Test Prayer Notification",
              body: `Notification-only prayer alert test for ${cityName}.`,
              schedule: { at: fireAt, allowWhileIdle: true },
              sound: undefined,
              smallIcon: "ic_stat_name",
              iconColor: "#10B981",
              channelId: REMINDER_CHANNEL_ID,
            },
          ],
        });
        return true;
      }
      if (isAndroidNative()) {
        try {
          const isInterruptible = normalizedMode === "interruptible";
          const res = await NoorAdhan.testAdhan({
            voice: voiceId,
            title: `Test Athan (${voiceLabel})`,
            body: isInterruptible
              ? `Testing interruptible Adhan on Notification volume for ${cityName}. Swipe away or tap Stop Adhan to silence.`
              : `Playing on Alarm volume for ${cityName}. Tap Stop Adhan to silence.`,
            delaySeconds,
            mode: normalizedMode,
          });
          return Boolean(res?.ok);
        } catch (e) {
          console.warn("Native testAdhan unavailable, falling back to LocalNotifications:", e);
        }
      }
      const fallbackId: AthanVoiceId = isFajrVoice ? "makkah" : voiceId;
      const ch = getAthanChannel(fallbackId);
      const fireAt = new Date(Date.now() + delaySeconds * 1000);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_ATHAN_NOTIFICATION_ID,
            title: `Test Athan (${voiceLabel})`,
            body: `Testing prayer call audio for ${cityName}.`,
            schedule: { at: fireAt, allowWhileIdle: true },
            sound: isFajrVoice
              ? Capacitor.getPlatform() === "ios"
                ? "athan_fajr.caf"
                : Capacitor.getPlatform() === "android"
                  ? "athan_fajr.m4a"
                  : getNotificationSound(fallbackId)
              : getNotificationSound(fallbackId),
            smallIcon: "ic_stat_name",
            iconColor: "#10B981",
            channelId: ch.id,
          },
        ],
      });
      return true;
    } catch (e) {
      console.warn("Failed to schedule test Athan notification:", e);
      return false;
    }
  }

  const granted = await requestNotificationPermissions();
  if (!granted) return false;
  if (normalizedMode === "notification") {
    showWebNotification(
      "Test Prayer Notification",
      `Notification-only prayer alert test for ${cityName}.`
    );
    return true;
  }
  showWebNotification(
    `Test Athan (${voiceLabel})`,
    `Playing test prayer call for ${cityName}.`
  );
  playWebAthanAudio(voiceId);
  return true;
}

export function showWebNotification(title: string, body: string) {
  if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, {
        body,
        icon: "./icons/icon-192.png",
        badge: "./icons/icon-192.png",
      });
    } catch (e) {
      console.warn("Web notification error:", e);
    }
  }
}
