import {
  Coordinates,
  CalculationMethod,
  CalculationParameters,
  PrayerTimes,
  Madhab,
  HighLatitudeRule,
} from "adhan";
import type {
  CalculationMethodKey,
  HighLatitudeRuleKey,
  LocationCoords,
  MadhabKey,
  PrayerOffsets,
} from "@/types";
import { getHijriDateDetails } from "@/utils/hijri";

export function buildCalculationParameters(
  methodKey: CalculationMethodKey,
  madhabKey: MadhabKey,
  highLatRule: HighLatitudeRuleKey,
  prayerOffsets: PrayerOffsets
): CalculationParameters {
  let params: CalculationParameters;
  switch (methodKey) {
    case "MuslimWorldLeague":
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case "Egyptian":
      params = CalculationMethod.Egyptian();
      break;
    case "Karachi":
      params = CalculationMethod.Karachi();
      break;
    case "UmmAlQura":
      params = CalculationMethod.UmmAlQura();
      break;
    case "Dubai":
      params = CalculationMethod.Dubai();
      break;
    case "Qatar":
      params = CalculationMethod.Qatar();
      break;
    case "Kuwait":
      params = CalculationMethod.Kuwait();
      break;
    case "Singapore":
      params = CalculationMethod.Singapore();
      break;
    case "NorthAmerica":
    case "ISNA":
    default:
      params = CalculationMethod.NorthAmerica();
      break;
  }

  params.madhab = madhabKey === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;

  if (highLatRule === "SeventhOfTheNight") {
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  } else if (highLatRule === "TwilightAngle") {
    params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  } else {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }

  params.adjustments.fajr = prayerOffsets.fajr || 0;
  params.adjustments.sunrise = prayerOffsets.sunrise || 0;
  params.adjustments.dhuhr = prayerOffsets.dhuhr || 0;
  params.adjustments.asr = prayerOffsets.asr || 0;
  params.adjustments.maghrib = prayerOffsets.maghrib || 0;
  params.adjustments.isha = prayerOffsets.isha || 0;

  return params;
}

export interface MonthlyPrayerDayRow {
  dateKey: string;
  dayNumber: number;
  weekdayShort: string;
  isFriday: boolean;
  hijriShort: string;
  imsak: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

function formatShortTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * Generates an entire Gregorian month's prayer timetable 100% offline via `adhan`.
 */
export function generateMonthlyPrayerSchedule(
  location: LocationCoords,
  year: number,
  monthIndex: number, // 0-11
  methodKey: CalculationMethodKey,
  madhabKey: MadhabKey,
  highLatRule: HighLatitudeRuleKey,
  prayerOffsets: PrayerOffsets,
  hijriOffset = 0
): MonthlyPrayerDayRow[] {
  const params = buildCalculationParameters(methodKey, madhabKey, highLatRule, prayerOffsets);
  const coords = new Coordinates(location.latitude, location.longitude);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const rows: MonthlyPrayerDayRow[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, monthIndex, day, 12, 0, 0);
    const pt = new PrayerTimes(coords, date, params);
    const imsakDate = new Date(pt.fajr.getTime() - 10 * 60 * 1000);
    const hijri = getHijriDateDetails(date, hijriOffset);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const dStr = String(day).padStart(2, "0");

    rows.push({
      dateKey: `${y}-${m}-${dStr}`,
      dayNumber: day,
      weekdayShort: weekdays[date.getDay()],
      isFriday: date.getDay() === 5,
      hijriShort: `${hijri.day} ${hijri.monthName.slice(0, 6)}`,
      imsak: formatShortTime(imsakDate),
      fajr: formatShortTime(pt.fajr),
      sunrise: formatShortTime(pt.sunrise),
      dhuhr: formatShortTime(pt.dhuhr),
      asr: formatShortTime(pt.asr),
      maghrib: formatShortTime(pt.maghrib),
      isha: formatShortTime(pt.isha),
    });
  }

  return rows;
}

export function scheduleToCsv(
  rows: MonthlyPrayerDayRow[],
  location: LocationCoords,
  monthLabel: string
): string {
  const header = [
    `# Noor Companion Prayer Timetable - ${location.city}, ${location.country} (${monthLabel})`,
    "Date,Day,Hijri,Imsak (-10m),Fajr,Sunrise,Dhuhr,Asr,Maghrib,Isha",
  ];
  const lines = rows.map(
    (r) =>
      `"${r.dateKey}","${r.weekdayShort}","${r.hijriShort}","${r.imsak}","${r.fajr}","${r.sunrise}","${r.dhuhr}","${r.asr}","${r.maghrib}","${r.isha}"`
  );
  return [...header, ...lines].join("\n");
}
