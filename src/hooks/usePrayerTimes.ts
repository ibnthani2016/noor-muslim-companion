"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Coordinates,
  CalculationParameters,
  PrayerTimes,
  SunnahTimes,
  Prayer,
} from "adhan";
import {
  LocationCoords,
  CalculationMethodKey,
  MadhabKey,
  PrayerTimeItem,
  PrayerOffsets,
  HighLatitudeRuleKey,
} from "@/types";
import { formatHijriDate } from "@/utils/hijri";
import { buildCalculationParameters } from "@/utils/prayerSchedule";
import { showToast } from "@/components/ToastHost";

const MAKKAH_DEFAULT_LOCATION: LocationCoords = {
  city: "Makkah",
  country: "Saudi Arabia",
  latitude: 21.4225,
  longitude: 39.8262,
};

const SSR_REFERENCE_DATE = new Date("2026-01-01T09:00:00Z");

export const DEFAULT_PRAYER_OFFSETS: PrayerOffsets = {
  fajr: 0,
  sunrise: 0,
  dhuhr: 0,
  asr: 0,
  maghrib: 0,
  isha: 0,
};

export function usePrayerTimes() {
  const [location, setLocation] = useState<LocationCoords>(MAKKAH_DEFAULT_LOCATION);
  const [methodKey, setMethodKey] = useState<CalculationMethodKey>("UmmAlQura");
  const [madhabKey, setMadhabKey] = useState<MadhabKey>("shafi");
  const [prayerOffsets, setPrayerOffsets] = useState<PrayerOffsets>(DEFAULT_PRAYER_OFFSETS);
  const [highLatRule, setHighLatRule] = useState<HighLatitudeRuleKey>("MiddleOfTheNight");
  const [hijriOffset, setHijriOffset] = useState<number>(0);

  // Deterministic initial date for zero-CLS static HTML hydration; synced on client mount
  const [isHydrated, setIsHydrated] = useState(false);
  const [currentTime, setCurrentTime] = useState<Date>(SSR_REFERENCE_DATE);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Load saved preferences from localStorage and set live device clock on mount
  useEffect(() => {
    const timerId = setTimeout(() => {
      setIsHydrated(true);
      setCurrentTime(new Date());
      try {
        const savedLoc = localStorage.getItem("noor_location");
        if (savedLoc) setLocation(JSON.parse(savedLoc));

        const savedMethod = localStorage.getItem("noor_method") as CalculationMethodKey;
        if (savedMethod) setMethodKey(savedMethod);

        const savedMadhab = localStorage.getItem("noor_madhab") as MadhabKey;
        if (savedMadhab) setMadhabKey(savedMadhab);

        const savedOffsets = localStorage.getItem("noor_prayer_offsets");
        if (savedOffsets) {
          setPrayerOffsets({ ...DEFAULT_PRAYER_OFFSETS, ...JSON.parse(savedOffsets) });
        }

        const savedHighLat = localStorage.getItem("noor_high_lat_rule") as HighLatitudeRuleKey;
        if (savedHighLat) setHighLatRule(savedHighLat);

        const savedHijriOffset = localStorage.getItem("noor_hijri_offset");
        if (savedHijriOffset !== null) {
          setHijriOffset(parseInt(savedHijriOffset, 10) || 0);
        }
      } catch (e) {
        console.warn("Error reading localStorage:", e);
      }
    }, 0);
    return () => clearTimeout(timerId);
  }, []);

  // Refresh minute boundary every 30s (countdown display handles 1Hz locally in PrayerTimes)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Resolve calculation method parameters including minute adjustments & high-latitude rules
  const calculationParameters = useMemo<CalculationParameters>(
    () => buildCalculationParameters(methodKey, madhabKey, highLatRule, prayerOffsets),
    [methodKey, madhabKey, highLatRule, prayerOffsets]
  );

  // Compute offline astronomical prayer times
  const prayerTimes = useMemo(() => {
    const coords = new Coordinates(location.latitude, location.longitude);
    return new PrayerTimes(coords, currentTime, calculationParameters);
  }, [location, currentTime, calculationParameters]);

  // Compute sunnah times (Midnight, Last Third / Tahajjud, and Duha)
  const sunnahTimes = useMemo(() => {
    const st = new SunnahTimes(prayerTimes);
    const duha = new Date(prayerTimes.sunrise.getTime() + 20 * 60 * 1000);
    return {
      middleOfTheNight: st.middleOfTheNight,
      lastThirdOfTheNight: st.lastThirdOfTheNight,
      duha,
    };
  }, [prayerTimes]);

  // Determine next and current prayer deterministically against currentTime
  const nextPrayerKey = useMemo(() => {
    return prayerTimes.nextPrayer(currentTime);
  }, [prayerTimes, currentTime]);

  const currentPrayerKey = useMemo(() => {
    return prayerTimes.currentPrayer(currentTime);
  }, [prayerTimes, currentTime]);

  // Format single date to HH:MM AM/PM (deterministic placeholder before client hydration)
  const formatTime = useCallback(
    (date: Date | null) => {
      if (!date || !isHydrated) return "--:--";
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    },
    [isHydrated]
  );

  // Construct structured prayer items
  const prayersList = useMemo<PrayerTimeItem[]>(() => {
    const now = currentTime.getTime();
    const isNext = (p: typeof nextPrayerKey) => nextPrayerKey === p;
    const isPast = (date: Date) => date.getTime() < now;

    // If after Isha (nextPrayerKey === Prayer.None), Fajr is highlighted as next
    const isAfterIsha = nextPrayerKey === Prayer.None;

    return [
      {
        id: "fajr",
        name: "Fajr",
        arabicName: "الفَجْر",
        time: prayerTimes.fajr,
        formattedTime: formatTime(prayerTimes.fajr),
        isNext: isNext(Prayer.Fajr) || isAfterIsha,
        isPast: isPast(prayerTimes.fajr) && !isAfterIsha,
      },
      {
        id: "sunrise",
        name: "Sunrise",
        arabicName: "الشُّرُوق",
        time: prayerTimes.sunrise,
        formattedTime: formatTime(prayerTimes.sunrise),
        isNext: isNext(Prayer.Sunrise),
        isPast: isPast(prayerTimes.sunrise),
      },
      {
        id: "dhuhr",
        name: "Dhuhr",
        arabicName: "الظُّهْر",
        time: prayerTimes.dhuhr,
        formattedTime: formatTime(prayerTimes.dhuhr),
        isNext: isNext(Prayer.Dhuhr),
        isPast: isPast(prayerTimes.dhuhr),
      },
      {
        id: "asr",
        name: "Asr",
        arabicName: "العَصْر",
        time: prayerTimes.asr,
        formattedTime: formatTime(prayerTimes.asr),
        isNext: isNext(Prayer.Asr),
        isPast: isPast(prayerTimes.asr),
      },
      {
        id: "maghrib",
        name: "Maghrib",
        arabicName: "المَغْرِب",
        time: prayerTimes.maghrib,
        formattedTime: formatTime(prayerTimes.maghrib),
        isNext: isNext(Prayer.Maghrib),
        isPast: isPast(prayerTimes.maghrib),
      },
      {
        id: "isha",
        name: "Isha",
        arabicName: "العِشَاء",
        time: prayerTimes.isha,
        formattedTime: formatTime(prayerTimes.isha),
        isNext: isNext(Prayer.Isha),
        isPast: isPast(prayerTimes.isha),
      },
    ];
  }, [prayerTimes, nextPrayerKey, currentTime, formatTime]);

  // Resolve exact target Date for next prayer (including tomorrow's Fajr if after Isha)
  const nextPrayerTargetTime = useMemo<Date>(() => {
    const nextTime = prayerTimes.timeForPrayer(nextPrayerKey);
    if (nextTime) return nextTime;

    const tomorrow = new Date(currentTime);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const coords = new Coordinates(location.latitude, location.longitude);
    const tomorrowPT = new PrayerTimes(coords, tomorrow, calculationParameters);
    return tomorrowPT.fajr;
  }, [prayerTimes, nextPrayerKey, currentTime, location, calculationParameters]);

  // Initial countdown snapshot (components needing 1Hz precision compute against nextPrayerTargetTime)
  const countdown = useMemo(() => {
    const diff = nextPrayerTargetTime.getTime() - currentTime.getTime();
    return Math.max(0, Math.floor(diff / 1000));
  }, [nextPrayerTargetTime, currentTime]);

  const formattedCountdown = useMemo(() => {
    if (!isHydrated) return "00:00:00";
    const hrs = Math.floor(countdown / 3600);
    const mins = Math.floor((countdown % 3600) / 60);
    const secs = countdown % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }, [countdown, isHydrated]);

  // Detect user GPS location
  const detectLocation = useCallback(() => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      const msg = "GPS is not supported by this browser. Pick your city in Settings.";
      setLocationError(msg);
      showToast(msg, "error");
      return;
    }

    setIsDetectingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const accuracyMeters = Number.isFinite(pos.coords.accuracy)
          ? Math.round(pos.coords.accuracy)
          : undefined;
        const {
          findNearestOfflineCity,
          getCountryMeta,
          reverseGeocodeSpecificPlace,
        } = await import("@/data/cities");
        const nearest = findNearestOfflineCity(lat, lon, 55);

        let resolvedCity = nearest?.city || "GPS Coordinates";
        let resolvedCountry = nearest?.country || `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`;
        let resolvedLabel: string | undefined;

        if (typeof navigator !== "undefined" && navigator.onLine) {
          const exactPlace = await reverseGeocodeSpecificPlace(lat, lon);
          if (exactPlace) {
            resolvedCity = exactPlace.city;
            resolvedCountry = exactPlace.country;
            resolvedLabel = exactPlace.label;
          }
        }

        const newLoc: LocationCoords = {
          latitude: lat,
          longitude: lon,
          city: resolvedCity,
          country: resolvedCountry,
          label: resolvedLabel,
          accuracyMeters,
          source: "gps",
        };
        setLocation(newLoc);
        localStorage.setItem("noor_location", JSON.stringify(newLoc));

        const countryMeta = getCountryMeta(resolvedCountry);
        if (countryMeta && !localStorage.getItem("noor_method")) {
          setMethodKey(countryMeta.recommendedMethod);
          localStorage.setItem("noor_method", countryMeta.recommendedMethod);
        }

        setIsDetectingLocation(false);
        const accuracyTag = accuracyMeters ? ` (±${accuracyMeters}m)` : "";
        showToast(
          `GPS locked${accuracyTag}: ${resolvedLabel || resolvedCity}, ${resolvedCountry}`,
          "success"
        );
      },
      (err) => {
        setIsDetectingLocation(false);
        const msg =
          err.code === 1
            ? "Location permission denied. Choose your city or enter coordinates in Settings."
            : err.message || "Unable to acquire GPS coordinates.";
        setLocationError(msg);
        showToast(msg, "error");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, []);

  const updateLocation = useCallback((newLoc: LocationCoords) => {
    setLocation(newLoc);
    localStorage.setItem("noor_location", JSON.stringify(newLoc));
  }, []);

  const updateMethod = useCallback((newMethod: CalculationMethodKey) => {
    setMethodKey(newMethod);
    localStorage.setItem("noor_method", newMethod);
  }, []);

  const updateMadhab = useCallback((newMadhab: MadhabKey) => {
    setMadhabKey(newMadhab);
    localStorage.setItem("noor_madhab", newMadhab);
  }, []);

  const updatePrayerOffsets = useCallback((newOffsets: PrayerOffsets) => {
    setPrayerOffsets(newOffsets);
    localStorage.setItem("noor_prayer_offsets", JSON.stringify(newOffsets));
  }, []);

  const updateHighLatRule = useCallback((newRule: HighLatitudeRuleKey) => {
    setHighLatRule(newRule);
    localStorage.setItem("noor_high_lat_rule", newRule);
  }, []);

  const updateHijriOffset = useCallback((newOffset: number) => {
    const clamped = Math.max(-2, Math.min(2, newOffset));
    setHijriOffset(clamped);
    localStorage.setItem("noor_hijri_offset", String(clamped));
  }, []);

  const nextPrayerItem = prayersList.find((p) => p.isNext) || prayersList[0];

  // Prayer times for any other date (used to schedule alerts days ahead)
  const getTimesForDate = useCallback(
    (date: Date) => {
      const coords = new Coordinates(location.latitude, location.longitude);
      const pt = new PrayerTimes(coords, date, calculationParameters);
      return {
        fajr: pt.fajr,
        sunrise: pt.sunrise,
        dhuhr: pt.dhuhr,
        asr: pt.asr,
        maghrib: pt.maghrib,
        isha: pt.isha,
      };
    },
    [location, calculationParameters]
  );

  return {
    getTimesForDate,
    location,
    setLocation: updateLocation,
    updateLocation,
    method: methodKey,
    methodKey,
    setMethod: updateMethod,
    updateMethod,
    madhab: madhabKey,
    madhabKey,
    setMadhab: updateMadhab,
    updateMadhab,
    prayerOffsets,
    setPrayerOffsets: updatePrayerOffsets,
    highLatRule,
    setHighLatRule: updateHighLatRule,
    hijriOffset,
    setHijriOffset: updateHijriOffset,
    currentTime,
    prayers: prayersList,
    prayersList,
    nextPrayer: nextPrayerItem,
    nextPrayerItem,
    nextPrayerTargetTime,
    timeRemaining: formattedCountdown,
    formattedCountdown,
    countdownSeconds: countdown,
    currentPrayerKey,
    sunnahTimes: {
      midnight: isHydrated ? sunnahTimes.middleOfTheNight : null,
      lastThird: isHydrated ? sunnahTimes.lastThirdOfTheNight : null,
      duha: isHydrated ? sunnahTimes.duha : null,
      middleOfTheNight: formatTime(sunnahTimes.middleOfTheNight),
      lastThirdOfTheNight: formatTime(sunnahTimes.lastThirdOfTheNight),
    },
    hijriDateString: isHydrated ? formatHijriDate(currentTime, hijriOffset) : "Islamic Hijri Calendar",
    refreshLocation: detectLocation,
    detectLocation,
    isLocating: isDetectingLocation,
    isDetectingLocation,
    locationError,
  };
}
