import { LocalNotifications } from "@capacitor/local-notifications";
import { Capacitor, registerPlugin } from "@capacitor/core";
import type { AdhanAlertMode, AthanVoiceId, PrayerTimeItem } from "@/types";
import {
  ADHAN_ALERT_MODES,
  DEDICATED_FAJR_ATHAN,
  getAthanVoiceMeta,
  getEffectiveAdhanMode,
  normalizeAdhanMode,
  playSoftOfflineChime,
} from "@/utils/athanAudio";

export { ADHAN_ALERT_MODES, getEffectiveAdhanMode, normalizeAdhanMode };
export type { AdhanModeOption } from "@/utils/athanAudio";

export interface AndroidAlarmVolumeStatus {
  ok: boolean;
  alarmVolume: number;
  alarmMaxVolume: number;
  alarmPercent: number;
  canScheduleExactAlarms: boolean;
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
  getAlarmVolumeStatus(): Promise<AndroidAlarmVolumeStatus>;
}

const NoorAdhan = registerPlugin<NoorAdhanNativePlugin>("NoorAdhan");

function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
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

export interface NotificationSettings {
  enabled: boolean;
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
  adhkarMorning: boolean;
  adhkarEvening: boolean;
  prePrayerMinutes?: 0 | 5 | 10 | 15;
  athanVoice?: AthanVoiceId;
  dedicatedFajrAdhan?: boolean;
  adhanMode?: AdhanAlertMode;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: true,
  fajr: true,
  dhuhr: true,
  asr: true,
  maghrib: true,
  isha: true,
  adhkarMorning: true,
  adhkarEvening: true,
  prePrayerMinutes: 0,
  athanVoice: "makkah",
  dedicatedFajrAdhan: true,
  adhanMode: "uninterruptible",
};

let activeWebTimers: ReturnType<typeof setTimeout>[] = [];
let activeWebAthanAudio: HTMLAudioElement | null = null;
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

const ATHAN_CHANNEL_MAP: Record<
  AthanVoiceId,
  { id: string; name: string; sound: string; iosSound: string; importance: 4 | 5 }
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
  chime: {
    id: "noor_athan_chime_v4",
    name: "Athan (Gentle Chime)",
    sound: "athan.wav",
    iosSound: "athan_chime.caf",
    importance: 4,
  },
};

export function isNativeNotificationPlatform(): boolean {
  return Capacitor.isNativePlatform();
}

function getAthanChannel(voiceId: AthanVoiceId = "makkah") {
  return ATHAN_CHANNEL_MAP[voiceId] || ATHAN_CHANNEL_MAP.makkah;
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
  futureDays: DayPrayerTimes[] = []
) {
  clearWebTimers();
  if (!settings.enabled) {
    await cancelPendingNativeNotifications();
    return;
  }

  const now = new Date();
  const effectiveMode = getEffectiveAdhanMode(settings.adhanMode, isAudioEnabled);
  const shouldPlayAdhan = effectiveMode !== "notification";
  const nativeAlarmMode: "interruptible" | "uninterruptible" =
    effectiveMode === "interruptible" ? "interruptible" : "uninterruptible";
  const sunriseItem = prayers.find((p) => p.id === "sunrise");
  const asrItem = prayers.find((p) => p.id === "asr");
  const maghribItem = prayers.find((p) => p.id === "maghrib");

  // Build unified list of scheduled events (5 prayers + Morning/Evening Adhkar)
  const eventsToSchedule: {
    id: number;
    title: string;
    body: string;
    at: Date;
    playSound: boolean;
    isFajr?: boolean;
  }[] = [];

  const preMins = settings.prePrayerMinutes || 0;

  for (const prayer of prayers) {
    if (prayer.id === "sunrise") continue;
    const isEnabled = settings[prayer.id as keyof NotificationSettings];
    if (!isEnabled) continue;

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
        playSound: shouldPlayAdhan,
        isFajr: prayer.id === "fajr",
      });
    }
  }

  // Morning Adhkar: 30 minutes after Sunrise (matches Settings UI)
  if (settings.adhkarMorning && sunriseItem) {
    const morningTime = new Date(sunriseItem.time.getTime() + 30 * 60 * 1000);
    if (morningTime.getTime() > now.getTime()) {
      eventsToSchedule.push({
        id: 80001,
        title: "Morning Adhkar • أذكار الصباح",
        body: "Begin your morning with the remembrance of Allah and His daily fortress.",
        at: morningTime,
        playSound: false,
      });
    }
  }

  // Evening Adhkar: 30 minutes after Asr (or 30m before Maghrib if Asr is very close to Maghrib)
  if (settings.adhkarEvening && (asrItem || maghribItem)) {
    const eveningTime = asrItem
      ? new Date(asrItem.time.getTime() + 30 * 60 * 1000)
      : new Date(maghribItem!.time.getTime() - 30 * 60 * 1000);
    if (eveningTime.getTime() > now.getTime()) {
      eventsToSchedule.push({
        id: 80002,
        title: "Evening Adhkar • أذكار المساء",
        body: "Time for your evening supplications after Asr.",
        at: eveningTime,
        playSound: false,
      });
    }
  }

  // Look-ahead: schedule the following days too, so alerts (e.g. tomorrow's Fajr)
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
        eventsToSchedule.push({
          id: baseId + offset,
          title: `Time for ${meta.name} Prayer \u2022 \u062d\u0627\u0646 \u0627\u0644\u0622\u0646 \u0645\u0648\u0639\u062f \u0623\u0630\u0627\u0646 ${meta.arabic}`,
          body: `It is now time for ${meta.name} (${fmt(prayerTime)}) in ${cityName}.`,
          at: prayerTime,
          playSound: shouldPlayAdhan,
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
          body: "Begin your morning with the remembrance of Allah and His daily fortress.",
          at: morningTime,
          playSound: false,
        });
      }
    }

    if (settings.adhkarEvening) {
      const eveningTime = new Date(day.asr.getTime() + 30 * 60 * 1000);
      if (eveningTime.getTime() > now.getTime()) {
        eventsToSchedule.push({
          id: 80002 + offset,
          title: "Evening Adhkar \u2022 \u0623\u0630\u0643\u0627\u0631 \u0627\u0644\u0645\u0633\u0627\u0621",
          body: "Time for your evening supplications after Asr.",
          at: eveningTime,
          playSound: false,
        });
      }
    }
  });

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidNotificationChannels();
      await cancelPendingNativeNotifications();

      const voiceId: AthanVoiceId = settings.athanVoice || "makkah";
      const useDedicatedFajr = settings.dedicatedFajrAdhan !== false && voiceId !== "chime";
      const resolveVoice = (isFajr?: boolean): AthanVoiceId | "fajr" =>
        isFajr && useDedicatedFajr ? "fajr" : voiceId;
      const athanChannel = getAthanChannel(voiceId);
      const athanSound = getNotificationSound(voiceId);

      if (isAndroidNative()) {
        const adhanEvents = eventsToSchedule.filter((ev) => ev.playSound);
        const reminderEvents = eventsToSchedule.filter((ev) => !ev.playSound);

        // Route prayer-time Adhan calls through native AlarmManager so playback obeys
        // the chosen alert mode (interruptible Notification volume vs full Alarm volume).
        let scheduledViaNativeAlarm = adhanEvents.length === 0;
        if (adhanEvents.length > 0) {
          try {
            await NoorAdhan.scheduleAlarms({
              alarms: adhanEvents.map((ev) => ({
                id: ev.id,
                atMs: ev.at.getTime(),
                title: ev.title,
                body: ev.body,
                voice: resolveVoice(ev.isFajr),
                mode: nativeAlarmMode,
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
        await LocalNotifications.schedule({
          notifications: eventsToSchedule.map((ev) => ({
            id: ev.id,
            title: ev.title,
            body: ev.body,
            // allowWhileIdle forces setExactAndAllowWhileIdle so Doze does not swallow Fajr.
            schedule: { at: ev.at, allowWhileIdle: true },
            sound: ev.playSound
              ? ev.isFajr && useDedicatedFajr && Capacitor.getPlatform() === "ios"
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
    const useDedicatedFajr = settings.dedicatedFajrAdhan !== false && voiceId !== "chime";
    for (const ev of eventsToSchedule) {
      const delayMs = ev.at.getTime() - now.getTime();
      if (delayMs > 0 && delayMs <= 24 * 60 * 60 * 1000) {
        const chosenVoice: AthanVoiceId | "fajr" =
          ev.isFajr && useDedicatedFajr ? "fajr" : voiceId;
        const timer = setTimeout(() => {
          showWebNotification(ev.title, ev.body);
          if (ev.playSound && isAudioEnabled) {
            playWebAthanAudio(chosenVoice);
          }
        }, delayMs);
        activeWebTimers.push(timer);
      }
    }
  }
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
  }
}

export function playWebAthanAudio(voiceId: AthanVoiceId | "fajr" = "makkah") {
  if (typeof window === "undefined") return;
  stopWebAthanAudio();
  const targetUrl =
    voiceId === "fajr" ? DEDICATED_FAJR_ATHAN.url : getAthanVoiceMeta(voiceId).url;
  if (!targetUrl) {
    playSoftOfflineChime();
    return;
  }
  try {
    const audio = new Audio(targetUrl);
    activeWebAthanAudio = audio;
    audio.onended = () => {
      if (activeWebAthanAudio === audio) activeWebAthanAudio = null;
    };
    audio.play().catch(() => {
      if (activeWebAthanAudio === audio) activeWebAthanAudio = null;
      playSoftOfflineChime();
    });
  } catch {
    activeWebAthanAudio = null;
    playSoftOfflineChime();
  }
}

export async function scheduleTestAthanNotification(
  voiceId: AthanVoiceId | "fajr" = "makkah",
  cityName: string = "your city",
  delaySeconds: number = 10,
  mode: AdhanAlertMode = "uninterruptible"
): Promise<boolean> {
  const voiceLabel =
    voiceId === "fajr" ? DEDICATED_FAJR_ATHAN.name : getAthanVoiceMeta(voiceId).name;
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
      const fallbackId: AthanVoiceId = voiceId === "fajr" ? "makkah" : voiceId;
      const ch = getAthanChannel(fallbackId);
      const fireAt = new Date(Date.now() + delaySeconds * 1000);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_ATHAN_NOTIFICATION_ID,
            title: `Test Athan (${voiceLabel})`,
            body: `Testing prayer call audio for ${cityName}.`,
            schedule: { at: fireAt, allowWhileIdle: true },
            sound: voiceId === "fajr"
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
