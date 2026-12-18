"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Coordinates,
  CalculationMethod,
  CalculationParameters,
  PrayerTimes,
  Madhab,
  SunnahTimes,
  Prayer,
  HighLatitudeRule,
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
  }, []);

  // Refresh minute boundary every 30s (countdown display handles 1Hz locally in PrayerTimes)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Resolve calculation method parameters including minute adjustments & high-latitude rules
  const calculationParameters = useMemo<CalculationParameters>(() => {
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

    // Set Madhab for Asr
    params.madhab = madhabKey === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;

    // Set High-Latitude Rule
    if (highLatRule === "SeventhOfTheNight") {
      params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
    } else if (highLatRule === "TwilightAngle") {
      params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
    } else {
      params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
    }

    // Apply per-prayer manual minute adjustments
    params.adjustments.fajr = prayerOffsets.fajr || 0;
    params.adjustments.sunrise = prayerOffsets.sunrise || 0;
    params.adjustments.dhuhr = prayerOffsets.dhuhr || 0;
    params.adjustments.asr = prayerOffsets.asr || 0;
    params.adjustments.maghrib = prayerOffsets.maghrib || 0;
    params.adjustments.isha = prayerOffsets.isha || 0;

    return params;
  }, [methodKey, madhabKey, highLatRule, prayerOffsets]);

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

  // Determine next and current prayer
  const nextPrayerKey = useMemo(() => {
    return prayerTimes.nextPrayer();
  }, [prayerTimes]);

  const currentPrayerKey = useMemo(() => {
    return prayerTimes.currentPrayer();
  }, [prayerTimes]);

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
    const isNext = (p: any) => nextPrayerKey === p;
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
        const { findNearestOfflineCity, getCountryMeta } = await import("@/data/cities");
        const nearest = findNearestOfflineCity(lat, lon, 55);

        let resolvedCity = nearest?.city || "GPS Coordinates";
        let resolvedCountry = nearest?.country || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;

        if (!nearest && typeof navigator !== "undefined" && navigator.onLine) {
          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&accept-language=en&lat=${lat}&lon=${lon}`
            );
            if (res.ok) {
              const data = await res.json();
              const addr = data?.address || {};
              resolvedCity =
                addr.city || addr.town || addr.village || addr.county || addr.state || resolvedCity;
              resolvedCountry = addr.country || resolvedCountry;
            }
          } catch {
            // Keep offline GPS coordinates fallback
          }
        }

        const newLoc: LocationCoords = {
          latitude: lat,
          longitude: lon,
          city: resolvedCity,
          country: resolvedCountry,
        };
        setLocation(newLoc);
        localStorage.setItem("noor_location", JSON.stringify(newLoc));

        const countryMeta = getCountryMeta(resolvedCountry);
        if (countryMeta && !localStorage.getItem("noor_method")) {
          setMethodKey(countryMeta.recommendedMethod);
          localStorage.setItem("noor_method", countryMeta.recommendedMethod);
        }

        setIsDetectingLocation(false);
        showToast(`GPS locked: ${resolvedCity}, ${resolvedCountry}`, "success");
      },
      (err) => {
        setIsDetectingLocation(false);
        const msg =
          err.code === 1
            ? "Location permission denied. Choose your city in Settings."
            : err.message || "Unable to acquire GPS coordinates.";
        setLocationError(msg);
        showToast(msg, "error");
      },
      { enableHighAccuracy: true, timeout: 10000 }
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

  return {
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
      midnight: sunnahTimes.middleOfTheNight,
      lastThird: sunnahTimes.lastThirdOfTheNight,
      duha: sunnahTimes.duha,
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
