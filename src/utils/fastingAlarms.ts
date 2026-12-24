import type { FastTagType } from "@/utils/fastingLogs";
import { toLocalDateKey } from "@/utils/fastingLogs";
import { getHijriDate, type HijriDateInfo } from "@/utils/hijri";

export const SUHOOR_LEAD_OPTIONS = [20, 30, 45, 60] as const;
export type SuhoorLeadMinutes = (typeof SUHOOR_LEAD_OPTIONS)[number];
export type SuhoorAlarmScope = "fasting-days" | "every-day";
export type SuhoorAlarmMode = "alarm" | "notification";

export interface FastingAlarmConfig {
  suhoorAlarmEnabled?: boolean;
  suhoorLeadMinutes?: SuhoorLeadMinutes;
  suhoorAlarmScope?: SuhoorAlarmScope;
  suhoorAlarmMode?: SuhoorAlarmMode;
  sunnahFastingReminders?: boolean;
  sunnahMonThuReminder?: boolean;
  sunnahWhiteDaysReminder?: boolean;
}

export type FastingQualificationReason =
  | "ramadan"
  | "tagged"
  | "arafah"
  | "ashura"
  | "white-day"
  | "mon-thu"
  | null;

export interface EvaluatedFastingDay {
  dateKey: string;
  hijri: HijriDateInfo;
  isProhibited: boolean;
  prohibitedReason: string | null;
  qualifiesForFast: boolean;
  qualifiesForSunnahReminder: boolean;
  reason: FastingQualificationReason;
  label: string;
}

export interface ScheduledFastingAlertEvent {
  id: number;
  title: string;
  body: string;
  at: Date;
  playSound: boolean;
  customVoice?: "suhoor_alarm";
}

export function normalizeSuhoorLeadMinutes(raw?: number | null): SuhoorLeadMinutes {
  if (raw === 20 || raw === 30 || raw === 45 || raw === 60) return raw;
  return 45;
}

export function normalizeSuhoorAlarmScope(raw?: string | null): SuhoorAlarmScope {
  return raw === "every-day" ? "every-day" : "fasting-days";
}

export function normalizeSuhoorAlarmMode(raw?: string | null): SuhoorAlarmMode {
  return raw === "notification" ? "notification" : "alarm";
}

/**
 * Checks Sunni fiqh days on which voluntary/obligatory fasting is prohibited:
 * - Eid al-Fitr (1 Shawwal)
 * - Eid al-Adha (10 Dhul-Hijjah)
 * - Days of Tashreeq (11, 12, 13 Dhul-Hijjah)
 */
export function getProhibitedFastingReason(hijri: Pick<HijriDateInfo, "month" | "day">): string | null {
  if (hijri.month === 10 && hijri.day === 1) {
    return "Eid al-Fitr (1 Shawwal)";
  }
  if (hijri.month === 12 && hijri.day === 10) {
    return "Eid al-Adha (10 Dhul-Hijjah)";
  }
  if (hijri.month === 12 && hijri.day >= 11 && hijri.day <= 13) {
    return `Days of Tashreeq (${hijri.day} Dhul-Hijjah)`;
  }
  return null;
}

/**
 * Evaluates whether a given calendar day qualifies for Suhoor wake-up or night-before Sunnah reminder.
 */
export function evaluateFastingDayStatus(
  date: Date,
  hijriOffset: number = 0,
  options?: {
    fastingLogs?: Record<string, FastTagType>;
    includeMonThu?: boolean;
    includeWhiteDays?: boolean;
  }
): EvaluatedFastingDay {
  const dateKey = toLocalDateKey(date);
  const hijri = getHijriDate(date, hijriOffset);
  const prohibitedReason = getProhibitedFastingReason(hijri);
  const isProhibited = Boolean(prohibitedReason);

  if (isProhibited) {
    return {
      dateKey,
      hijri,
      isProhibited: true,
      prohibitedReason,
      qualifiesForFast: false,
      qualifiesForSunnahReminder: false,
      reason: null,
      label: prohibitedReason || "Eid / Tashreeq",
    };
  }

  // 1. Obligatory Ramadan fast
  if (hijri.month === 9) {
    return {
      dateKey,
      hijri,
      isProhibited: false,
      prohibitedReason: null,
      qualifiesForFast: true,
      qualifiesForSunnahReminder: false,
      reason: "ramadan",
      label: `Ramadan Day ${hijri.day}`,
    };
  }

  const includeMonThu = options?.includeMonThu !== false;
  const includeWhiteDays = options?.includeWhiteDays !== false;
  const tagged = options?.fastingLogs?.[dateKey];

  // 2. Day of Arafah (9 Dhul-Hijjah)
  if (hijri.month === 12 && hijri.day === 9) {
    return {
      dateKey,
      hijri,
      isProhibited: false,
      prohibitedReason: null,
      qualifiesForFast: true,
      qualifiesForSunnahReminder: true,
      reason: "arafah",
      label: "Day of Arafah (9 Dhul-Hijjah)",
    };
  }

  // 3. Tasu'a & Ashura (9 & 10 Muharram)
  if (hijri.month === 1 && (hijri.day === 9 || hijri.day === 10)) {
    const ashuraLabel = hijri.day === 10 ? "Day of Ashura (10 Muharram)" : "Tasu'a (9 Muharram)";
    return {
      dateKey,
      hijri,
      isProhibited: false,
      prohibitedReason: null,
      qualifiesForFast: true,
      qualifiesForSunnahReminder: true,
      reason: "ashura",
      label: ashuraLabel,
    };
  }

  // 4. White Days / Ayyam al-Beed (13th, 14th, 15th of Hijri month; 13 Dhul-Hijjah already excluded above)
  if (includeWhiteDays && (hijri.day === 13 || hijri.day === 14 || hijri.day === 15)) {
    return {
      dateKey,
      hijri,
      isProhibited: false,
      prohibitedReason: null,
      qualifiesForFast: true,
      qualifiesForSunnahReminder: true,
      reason: "white-day",
      label: `White Day (${hijri.day} ${hijri.monthNameEn})`,
    };
  }

  // 5. Sunnah Monday & Thursday
  const dow = date.getDay();
  if (includeMonThu && (dow === 1 || dow === 4)) {
    const dayName = dow === 1 ? "Monday" : "Thursday";
    return {
      dateKey,
      hijri,
      isProhibited: false,
      prohibitedReason: null,
      qualifiesForFast: true,
      qualifiesForSunnahReminder: true,
      reason: "mon-thu",
      label: `Sunnah ${dayName} Fast`,
    };
  }

  // 6. User explicitly tagged this date in FastingTracker (e.g., Qaza or Shawwal fast)
  if (tagged) {
    return {
      dateKey,
      hijri,
      isProhibited: false,
      prohibitedReason: null,
      qualifiesForFast: true,
      qualifiesForSunnahReminder: false,
      reason: "tagged",
      label: "Planned Fast",
    };
  }

  return {
    dateKey,
    hijri,
    isProhibited: false,
    prohibitedReason: null,
    qualifiesForFast: false,
    qualifiesForSunnahReminder: false,
    reason: null,
    label: "",
  };
}

/**
 * Builds Pre-Fajr Suhoor alarm and Night-Before Sunnah Fasting reminder events for a single day.
 */
export function buildDayFastingAlerts(params: {
  dayDate: Date;
  fajr: Date;
  maghrib: Date;
  nextDayDate?: Date;
  nextDayFajr?: Date;
  now: Date;
  cityName: string;
  hijriOffset?: number;
  config: FastingAlarmConfig;
  fastingLogs?: Record<string, FastTagType>;
  isAudioEnabled?: boolean;
  idOffset?: number;
}): ScheduledFastingAlertEvent[] {
  const {
    dayDate,
    fajr,
    maghrib,
    nextDayDate,
    nextDayFajr,
    now,
    cityName,
    hijriOffset = 0,
    config,
    fastingLogs,
    isAudioEnabled = true,
    idOffset = 0,
  } = params;

  const events: ScheduledFastingAlertEvent[] = [];
  const fmt = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // 1. Pre-Fajr Suhoor Wake-Up Alarm
  if (config.suhoorAlarmEnabled) {
    const leadMins = normalizeSuhoorLeadMinutes(config.suhoorLeadMinutes);
    const scope = normalizeSuhoorAlarmScope(config.suhoorAlarmScope);
    const mode = normalizeSuhoorAlarmMode(config.suhoorAlarmMode);

    const status = evaluateFastingDayStatus(dayDate, hijriOffset, {
      fastingLogs,
      includeMonThu: config.sunnahMonThuReminder !== false,
      includeWhiteDays: config.sunnahWhiteDaysReminder !== false,
    });

    const shouldRingToday =
      !status.isProhibited && (scope === "every-day" || status.qualifiesForFast);

    if (shouldRingToday) {
      const suhoorAt = new Date(fajr.getTime() - leadMins * 60 * 1000);
      if (suhoorAt.getTime() > now.getTime()) {
        const playWakeChime = mode === "alarm" && isAudioEnabled;
        const contextLabel = status.label ? ` (${status.label})` : "";
        events.push({
          id: 81001 + idOffset,
          title: `Suhoor Wake-Up • وقت السحور`,
          body: playWakeChime
            ? `${leadMins} mins before Fajr (${fmt(fajr)}) in ${cityName}${contextLabel}. Tap Stop Suhoor to silence.`
            : `${leadMins} mins before Fajr (${fmt(fajr)}) in ${cityName}${contextLabel}.`,
          at: suhoorAt,
          playSound: playWakeChime,
          customVoice: playWakeChime ? "suhoor_alarm" : undefined,
        });
      }
    }
  }

  // 2. Night-Before Sunnah Fasting Reminder (35 mins after Maghrib for tomorrow's Sunnah fast)
  if (config.sunnahFastingReminders && nextDayDate) {
    const tomorrowStatus = evaluateFastingDayStatus(nextDayDate, hijriOffset, {
      fastingLogs,
      includeMonThu: config.sunnahMonThuReminder !== false,
      includeWhiteDays: config.sunnahWhiteDaysReminder !== false,
    });

    if (tomorrowStatus.qualifiesForSunnahReminder) {
      const reminderAt = new Date(maghrib.getTime() + 35 * 60 * 1000);
      if (reminderAt.getTime() > now.getTime()) {
        const nextFajrNote = nextDayFajr ? ` Fajr cutoff is at ${fmt(nextDayFajr)}.` : "";
        events.push({
          id: 82001 + idOffset,
          title: `Sunnah Fast Tomorrow • ${tomorrowStatus.label}`,
          body: `Tomorrow is ${tomorrowStatus.label} (${tomorrowStatus.hijri.formattedEn}). Make intention tonight if fasting.${nextFajrNote}`,
          at: reminderAt,
          playSound: false,
        });
      }
    }
  }

  return events;
}
