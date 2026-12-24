"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CalculationMethodKey,
  MadhabKey,
  LocationCoords,
  PrayerOffsets,
  HighLatitudeRuleKey,
  AppTheme,
  ThemeScheduleMode,
  AdhanAlertMode,
  AthanVoiceId,
} from "@/types";
import {
  ADHAN_ALERT_MODES,
  ATHAN_VOICES,
  cacheAthanVoice,
  DEDICATED_FAJR_ATHAN,
  getAthanVoiceMeta,
  normalizeAdhanMode,
  playSoftOfflineChime,
} from "@/utils/athanAudio";
import {
  COUNTRY_DIRECTORY,
  WORLD_CITIES,
  WORLD_REGIONS,
  WorldRegion,
  findNearestOfflineCity,
  getCountryMeta,
  loadSavedLocations,
  parseCoordinateInput,
  removeSavedLocation,
  reverseGeocodeSpecificPlace,
  SAVED_LOCATIONS_KEY,
  searchWorldwideCityOnline,
  upsertSavedLocation,
} from "@/data/cities";
import {
  getAndroidAlarmVolumeStatus,
  isNativeNotificationPlatform,
  NotificationSettings,
  requestNotificationPermissions,
  scheduleTestAthanNotification,
  showWebNotification,
} from "@/utils/notifications";
import {
  exportNoorBackupJson,
  importNoorBackupJson,
  requestPersistentStorage,
} from "@/utils/offlineDb";
import {
  getTranslations,
  SUPPORTED_UI_LANGUAGES,
  UiLanguage,
} from "@/i18n/translations";
import { showToast } from "@/components/ToastHost";
import {
  X,
  Check,
  MapPin,
  Sliders,
  Bell,
  Clock,
  Palette,
  Moon,
  Sun,
  BookOpen,
  Sparkles,
  RotateCcw,
  Plus,
  Minus,
  Download,
  Upload,
  ShieldCheck,
  Share2,
  ChevronDown,
  ChevronRight,
  Globe,
  Search,
  Languages,
  Type,
  Crosshair,
  Bookmark,
  Trash2,
} from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "location" | "calculation" | "adjustments" | "notifications" | "backup";
  method: CalculationMethodKey;
  onChangeMethod: (method: CalculationMethodKey) => void;
  madhab: MadhabKey;
  onChangeMadhab: (madhab: MadhabKey) => void;
  location: LocationCoords;
  onSelectCity: (loc: LocationCoords) => void;
  onRefreshLocation?: () => void;
  isLocating?: boolean;
  notificationSettings: NotificationSettings;
  onUpdateNotifications: (settings: NotificationSettings) => void;
  prayerOffsets: PrayerOffsets;
  onChangePrayerOffsets: (offsets: PrayerOffsets) => void;
  highLatRule: HighLatitudeRuleKey;
  onChangeHighLatRule: (rule: HighLatitudeRuleKey) => void;
  hijriOffset: number;
  onChangeHijriOffset: (offset: number) => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  themeSchedule?: ThemeScheduleMode;
  onChangeThemeSchedule?: (mode: ThemeScheduleMode) => void;
  uiLang?: UiLanguage;
  onChangeUiLang?: (lang: UiLanguage) => void;
  largeTextMode?: boolean;
  onToggleLargeTextMode?: () => void;
}

const METHODS: { key: CalculationMethodKey; name: string; region: string }[] = [
  { key: "MuslimWorldLeague", name: "Muslim World League (MWL)", region: "Europe, Far East, Global" },
  { key: "ISNA", name: "Islamic Society of North America (ISNA)", region: "USA, Canada" },
  { key: "UmmAlQura", name: "Umm Al-Qura University, Makkah", region: "Saudi Arabia, Arabian Peninsula" },
  { key: "Egyptian", name: "Egyptian General Authority of Survey", region: "Egypt, Africa, Middle East" },
  { key: "Karachi", name: "Univ. of Islamic Sciences, Karachi", region: "Pakistan, India, Bangladesh, Afghanistan" },
  { key: "Dubai", name: "Dubai / UAE Islamic Affairs", region: "United Arab Emirates" },
  { key: "Qatar", name: "Ministry of Awqaf, Qatar", region: "Qatar" },
  { key: "Kuwait", name: "Kuwait Ministry of Awqaf", region: "Kuwait" },
  { key: "Singapore", name: "MUIS, Singapore", region: "Singapore, Malaysia" },
];

const HIGH_LAT_RULES: { key: HighLatitudeRuleKey; name: string; desc: string }[] = [
  {
    key: "MiddleOfTheNight",
    name: "Middle of the Night",
    desc: "Fajr/Isha never exceed half the night (Standard)",
  },
  {
    key: "SeventhOfTheNight",
    name: "One-Seventh of the Night",
    desc: "Recommended for Northern Europe & UK",
  },
  {
    key: "TwilightAngle",
    name: "Angle-Based (Twilight)",
    desc: "Proportional to solar depression angle",
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  initialTab = "location",
  method,
  onChangeMethod,
  madhab,
  onChangeMadhab,
  location,
  onSelectCity,
  onRefreshLocation,
  isLocating = false,
  notificationSettings,
  onUpdateNotifications,
  prayerOffsets,
  onChangePrayerOffsets,
  highLatRule,
  onChangeHighLatRule,
  hijriOffset,
  onChangeHijriOffset,
  theme,
  onChangeTheme,
  themeSchedule = "manual",
  onChangeThemeSchedule,
  uiLang = "en",
  onChangeUiLang,
  largeTextMode = false,
  onToggleLargeTextMode,
}) => {
  const dict = getTranslations(uiLang);
  const [citySearch, setCitySearch] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<"All" | WorldRegion>("All");
  const [expandedCountry, setExpandedCountry] = useState<string>(location.country || "Saudi Arabia");
  const [autoMatchAuthority, setAutoMatchAuthority] = useState<boolean>(true);
  const [onlineResults, setOnlineResults] = useState<LocationCoords[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<
    "location" | "calculation" | "adjustments" | "notifications" | "backup"
  >(initialTab);
  const [savedLocations, setSavedLocations] = useState<LocationCoords[]>(() =>
    loadSavedLocations()
  );
  const [isExactFormOpen, setIsExactFormOpen] = useState<boolean>(false);
  const [coordPasteInput, setCoordPasteInput] = useState<string>("");
  const [manualLat, setManualLat] = useState<string>(() => location.latitude.toFixed(5));
  const [manualLon, setManualLon] = useState<string>(() => location.longitude.toFixed(5));
  const [manualLabel, setManualLabel] = useState<string>(() => location.label || "");
  const [isReverseLookingUp, setIsReverseLookingUp] = useState<boolean>(false);
  const [notifPermission, setNotifPermission] = useState<string>("default");
  const [previewingVoice, setPreviewingVoice] = useState<AthanVoiceId | "fajr" | null>(null);
  const athanPreviewRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPermission(Notification.permission);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (athanPreviewRef.current) {
        athanPreviewRef.current.pause();
        athanPreviewRef.current = null;
      }
      setPreviewingVoice(null);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const query = citySearch.trim().toLowerCase();
  const filteredCities = query
    ? WORLD_CITIES.filter(
        (c) =>
          c.city.toLowerCase().includes(query) ||
          c.country.toLowerCase().includes(query)
      )
    : [];

  const visibleCountries = COUNTRY_DIRECTORY.filter((entry) =>
    selectedRegion === "All" ? true : entry.region === selectedRegion
  ).sort((a, b) => {
    if (a.country === location.country) return -1;
    if (b.country === location.country) return 1;
    return a.country.localeCompare(b.country);
  });

  const handlePickLocation = (loc: LocationCoords) => {
    onSelectCity(loc);
    if (autoMatchAuthority) {
      const meta = getCountryMeta(loc.country);
      if (meta) {
        onChangeMethod(meta.recommendedMethod);
        if (meta.recommendedMadhab) {
          onChangeMadhab(meta.recommendedMadhab);
        }
      }
    }
    showToast(`Location set to ${loc.city}, ${loc.country}`, "success");
    onClose();
  };

  const handleOnlineCityLookup = async () => {
    if (citySearch.trim().length < 2) return;
    setIsSearchingOnline(true);
    const found = await searchWorldwideCityOnline(citySearch);
    setOnlineResults(found);
    setIsSearchingOnline(false);
    if (found.length === 0) {
      showToast("No matching places found online. Check spelling or paste coordinates below.", "info");
    }
  };

  const parsedSearchCoords = parseCoordinateInput(citySearch);

  const persistSavedLocations = (nextList: LocationCoords[]) => {
    setSavedLocations(nextList);
    if (typeof window !== "undefined") {
      localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(nextList));
    }
  };

  const handleSaveCurrentPin = () => {
    const nextList = upsertSavedLocation(savedLocations, location);
    persistSavedLocations(nextList);
    showToast(`Saved "${location.label || location.city}" to quick locations.`, "success");
  };

  const handleRemoveSavedPin = (target: LocationCoords, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextList = removeSavedLocation(savedLocations, target);
    persistSavedLocations(nextList);
    showToast("Removed saved location.", "info");
  };

  const handlePasteCoordsOrLink = (raw: string) => {
    setCoordPasteInput(raw);
    const parsed = parseCoordinateInput(raw);
    if (parsed) {
      setManualLat(parsed.latitude.toFixed(6));
      setManualLon(parsed.longitude.toFixed(6));
    }
  };

  const handleLookupManualCoords = async () => {
    const lat = parseFloat(manualLat);
    const lon = parseFloat(manualLon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      showToast("Enter valid latitude (-90 to 90) and longitude (-180 to 180).", "error");
      return;
    }
    setIsReverseLookingUp(true);
    const place = await reverseGeocodeSpecificPlace(lat, lon);
    setIsReverseLookingUp(false);
    if (place) {
      setManualLabel(place.label || `${place.city}, ${place.country}`);
      showToast(`Found: ${place.label || place.city}`, "success");
    } else {
      const nearest = findNearestOfflineCity(lat, lon, 55);
      if (nearest) {
        setManualLabel(`Near ${nearest.city}, ${nearest.country}`);
        showToast(`Offline match: Near ${nearest.city}`, "info");
      } else {
        showToast("Address lookup unavailable offline; you can name it manually.", "info");
      }
    }
  };

  const handleApplyExactCoordinates = async (
    lat: number,
    lon: number,
    customLabel?: string,
    closeAfter = true
  ) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      showToast("Enter valid latitude (-90 to 90) and longitude (-180 to 180).", "error");
      return;
    }
    const nearest = findNearestOfflineCity(lat, lon, 55);
    let city = nearest?.city || "Custom Location";
    let country = nearest?.country || `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`;
    let resolvedLabel = customLabel?.trim() || undefined;

    if (typeof navigator !== "undefined" && navigator.onLine) {
      const exact = await reverseGeocodeSpecificPlace(lat, lon);
      if (exact) {
        city = exact.city;
        country = exact.country;
        if (!resolvedLabel) resolvedLabel = exact.label;
      }
    }

    const loc: LocationCoords = {
      latitude: lat,
      longitude: lon,
      city,
      country,
      label: resolvedLabel,
      source: "manual",
    };
    const nextList = upsertSavedLocation(savedLocations, loc);
    persistSavedLocations(nextList);
    onSelectCity(loc);
    if (autoMatchAuthority) {
      const meta = getCountryMeta(country);
      if (meta) {
        onChangeMethod(meta.recommendedMethod);
        if (meta.recommendedMadhab) onChangeMadhab(meta.recommendedMadhab);
      }
    }
    showToast(`Exact location set: ${resolvedLabel || city} (${lat.toFixed(4)}°, ${lon.toFixed(4)}°)`, "success");
    if (closeAfter) onClose();
  };

  const toggleNotificationItem = (key: keyof NotificationSettings) => {
    const updated = { ...notificationSettings, [key]: !notificationSettings[key] };
    onUpdateNotifications(updated);
  };

  const selectedAdhanMode: AdhanAlertMode = normalizeAdhanMode(
    notificationSettings.adhanMode
  );

  const handleSelectAdhanMode = (mode: AdhanAlertMode) => {
    onUpdateNotifications({ ...notificationSettings, adhanMode: mode });
    const meta = ADHAN_ALERT_MODES.find((m) => m.id === mode) || ADHAN_ALERT_MODES[2];
    showToast(`Prayer alert mode set to ${meta.shortLabel}.`, "success");
  };

  const handleSelectAthanVoice = async (voiceId: AthanVoiceId) => {
    onUpdateNotifications({ ...notificationSettings, athanVoice: voiceId });
    const meta = getAthanVoiceMeta(voiceId);
    const cached = await cacheAthanVoice(voiceId);
    showToast(
      cached
        ? `${meta.name} selected and ready offline.`
        : `${meta.name} selected.`,
      "success"
    );
  };

  const handlePreviewVoice = (voiceId: AthanVoiceId | "fajr") => {
    if (athanPreviewRef.current) {
      athanPreviewRef.current.pause();
      athanPreviewRef.current = null;
    }
    if (previewingVoice === voiceId) {
      setPreviewingVoice(null);
      return;
    }
    const targetUrl =
      voiceId === "fajr" ? DEDICATED_FAJR_ATHAN.url : getAthanVoiceMeta(voiceId).url;
    if (!targetUrl) {
      playSoftOfflineChime();
      setPreviewingVoice(voiceId);
      setTimeout(() => setPreviewingVoice(null), 1600);
      return;
    }
    if (voiceId !== "fajr") {
      cacheAthanVoice(voiceId);
    }
    const audio = new Audio(targetUrl);
    athanPreviewRef.current = audio;
    setPreviewingVoice(voiceId);
    audio.onended = () => setPreviewingVoice(null);
    audio.onerror = () => {
      setPreviewingVoice(null);
      showToast("Could not play this Muezzin preview offline yet.", "error");
    };
    audio.play().catch(() => setPreviewingVoice(null));
  };

  const handleRequestPermission = async () => {
    const granted = await requestNotificationPermissions();
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPermission(Notification.permission);
    }
    if (granted) {
      if (isNativeNotificationPlatform()) {
        const ok = await scheduleTestAthanNotification(
          notificationSettings.athanVoice || "makkah",
          location.city,
          10,
          selectedAdhanMode
        );
        if (ok) {
          if (selectedAdhanMode === "notification") {
            showToast(
              "Test prayer notification scheduled in 10s (no Adhan audio).",
              "success"
            );
          } else if (selectedAdhanMode === "interruptible") {
            showToast(
              "Test interruptible Adhan scheduled in 10s on Notification volume. Swipe away or tap Stop Adhan to silence.",
              "success"
            );
          } else {
            const vol = await getAndroidAlarmVolumeStatus();
            if (vol && vol.alarmPercent < 80) {
              showToast(
                `Test Athan scheduled in 10s on Alarm volume (${vol.alarmPercent}%). Raise your phone's Alarm slider for maximum loudness.`,
                "info"
              );
            } else {
              showToast(
                "Test Athan scheduled in 10s on Alarm volume. Lock your screen to test.",
                "success"
              );
            }
          }
        } else {
          showToast("Could not schedule test alert. Check app notification settings.", "error");
        }
      } else {
        showToast("Notification permissions enabled.", "success");
        showWebNotification(
          "Noor Prayer Alerts Active",
          `You will receive prayer reminders for ${location.city}.`
        );
      }
    } else {
      showToast("Notifications are disabled in browser or OS settings.", "error");
    }
  };

  const adjustPrayerMinute = (key: keyof PrayerOffsets, delta: number) => {
    const nextVal = Math.max(-30, Math.min(30, (prayerOffsets[key] || 0) + delta));
    onChangePrayerOffsets({
      ...prayerOffsets,
      [key]: nextVal,
    });
  };

  const resetPrayerOffsets = () => {
    onChangePrayerOffsets({
      fajr: 0,
      sunrise: 0,
      dhuhr: 0,
      asr: 0,
      maghrib: 0,
      isha: 0,
    });
    showToast("Reset all mosque minute offsets to 0m.", "info");
  };

  const handleExportBackup = async (useShareSheet = false) => {
    try {
      const jsonStr = exportNoorBackupJson();
      const dateTag = new Date().toISOString().slice(0, 10);
      const fileName = `noor-backup-${dateTag}.json`;

      if (useShareSheet && typeof navigator !== "undefined" && navigator.share) {
        const file = new File([jsonStr], fileName, { type: "application/json" });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "Noor Worship & Bookmarks Backup",
            files: [file],
          });
          showToast("Backup shared.", "success");
          return;
        }
      }

      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${fileName}`, "success");
    } catch {
      showToast("Backup export cancelled or unsupported.", "info");
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { restoredKeys } = importNoorBackupJson(text);
      showToast(`Restored ${restoredKeys} saved records. Reloading...`, "success");
      setTimeout(() => {
        window.location.reload();
      }, 900);
    } catch {
      showToast("Could not read backup file. Ensure it is a Noor JSON backup.", "error");
    } finally {
      e.target.value = "";
    }
  };

  const handleProtectStorage = async () => {
    const granted = await requestPersistentStorage();
    if (granted) {
      showToast("Browser granted durable offline storage protection.", "success");
    } else {
      showToast("Add Noor to your Home Screen for full OS storage protection.", "info");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="App Settings and Preferences"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 border-t sm:border border-white/[0.1] rounded-t-3xl sm:rounded-3xl w-full sm:max-w-xl max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden safe-area-pb"
      >
        {/* Mobile Drag Pill & Header */}
        <div className="px-5 pt-3 pb-3 border-b border-slate-800 space-y-2 shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-700/80 mx-auto sm:hidden" />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <h2 className="font-bold text-base sm:text-lg text-white">{dict.settingsTitle}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white active:scale-95 transition"
              aria-label="Close Settings"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Momentum Setting Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 py-2 bg-slate-950/60 border-b border-slate-800 text-xs font-semibold shrink-0">
          {[
            { id: "location", label: dict.tabLocation },
            { id: "calculation", label: dict.tabCalculation },
            { id: "adjustments", label: dict.tabThemeOffsets },
            { id: "notifications", label: dict.tabAlarms },
            { id: "backup", label: dict.tabDataBackup },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`px-3.5 py-2 rounded-xl whitespace-nowrap transition active:scale-95 ${
                activeTab === t.id
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Sheet Scroll Body */}
        <div className="p-5 sheet-scroll space-y-5 flex-1">
          {activeTab === "location" && (
            <div className="space-y-3.5">
              {/* Active Location Summary + Precise GPS + Save Pin + Auto-Authority Switch */}
              <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-emerald-500/25 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-white truncate">
                          {location.label || location.city}
                        </span>
                        {location.label && (
                          <span className="text-[11px] text-slate-400 truncate">
                            ({location.city}, {location.country})
                          </span>
                        )}
                        {!location.label && (
                          <span className="text-slate-400">, {location.country}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] font-mono text-slate-400">
                        <span>
                          {location.latitude.toFixed(5)}°, {location.longitude.toFixed(5)}°
                        </span>
                        {location.source === "gps" && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-sans text-[10px] font-semibold">
                            GPS{location.accuracyMeters ? ` ±${location.accuracyMeters}m` : ""}
                          </span>
                        )}
                        {location.source === "manual" && (
                          <span className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-300 font-sans text-[10px] font-semibold">
                            Exact Pin
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveCurrentPin}
                    className="inline-flex items-center gap-1 min-h-8 px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-emerald-300 shrink-0 transition"
                    title="Save active location for quick switching"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Save Pin</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-2">
                    {onRefreshLocation && (
                      <button
                        type="button"
                        onClick={onRefreshLocation}
                        disabled={isLocating}
                        className="inline-flex items-center gap-1.5 min-h-8 px-3 py-1 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        <Crosshair className={`w-3.5 h-3.5 ${isLocating ? "animate-spin" : ""}`} />
                        <span>{isLocating ? "Locking GPS..." : "Use Precise GPS"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setManualLat(location.latitude.toFixed(6));
                        setManualLon(location.longitude.toFixed(6));
                        setManualLabel(location.label || "");
                        setIsExactFormOpen((o) => !o);
                      }}
                      className={`inline-flex items-center gap-1.5 min-h-8 px-3 py-1 rounded-xl border text-[11px] font-semibold transition ${
                        isExactFormOpen
                          ? "bg-teal-600/25 border-teal-400 text-teal-200"
                          : "bg-slate-900 border-slate-700 text-slate-200 hover:border-slate-500"
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5 text-teal-400" />
                      <span>Exact Coords / Map Link</span>
                    </button>
                  </div>

                  <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoMatchAuthority}
                      onChange={() => setAutoMatchAuthority(!autoMatchAuthority)}
                      className="accent-emerald-500"
                    />
                    <span>Auto-match authority</span>
                  </label>
                </div>

                {/* Collapsible Exact Coordinates / Google Maps Link Form */}
                {isExactFormOpen && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleApplyExactCoordinates(
                        parseFloat(manualLat),
                        parseFloat(manualLon),
                        manualLabel
                      );
                    }}
                    className="pt-2.5 border-t border-slate-800 space-y-2.5"
                  >
                    <input
                      type="text"
                      value={coordPasteInput}
                      onChange={(e) => handlePasteCoordsOrLink(e.target.value)}
                      placeholder="Paste Google Maps link, DMS, or lat, lon (e.g. 6.5942, 3.3515)"
                      aria-label="Paste map link or coordinates"
                      className="w-full min-h-9 rounded-xl bg-slate-900 border border-slate-700 px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1 text-[11px] text-slate-400">
                        <span>Latitude (-90 to 90)</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={manualLat}
                          onChange={(e) => setManualLat(e.target.value)}
                          placeholder="6.59420"
                          className="w-full min-h-9 rounded-xl bg-slate-900 border border-slate-700 px-3 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
                        />
                      </label>
                      <label className="space-y-1 text-[11px] text-slate-400">
                        <span>Longitude (-180 to 180)</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={manualLon}
                          onChange={(e) => setManualLon(e.target.value)}
                          placeholder="3.35150"
                          className="w-full min-h-9 rounded-xl bg-slate-900 border border-slate-700 px-3 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
                        />
                      </label>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={manualLabel}
                        onChange={(e) => setManualLabel(e.target.value)}
                        placeholder="Label (e.g. Home, Wuse II Masjid, Office)"
                        aria-label="Custom location label"
                        className="flex-1 min-h-9 rounded-xl bg-slate-900 border border-slate-700 px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                      />
                      <button
                        type="button"
                        onClick={handleLookupManualCoords}
                        disabled={isReverseLookingUp}
                        className="min-h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-teal-300 shrink-0 disabled:opacity-50"
                      >
                        {isReverseLookingUp ? "Looking up..." : "Find Address"}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-400">
                        Times display in your device timezone; fine-tune high-altitude minutes under Theme &amp; Offsets.
                      </span>
                      <button
                        type="submit"
                        className="min-h-9 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shrink-0 transition"
                      >
                        Apply Exact Spot
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Saved Quick-Switch Locations */}
              {savedLocations.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block px-0.5">
                    Saved Specific Locations ({savedLocations.length})
                  </span>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {savedLocations.map((pin) => {
                      const isCurrent =
                        Math.abs(pin.latitude - location.latitude) < 0.0005 &&
                        Math.abs(pin.longitude - location.longitude) < 0.0005;
                      return (
                        <div
                          key={`${pin.label || pin.city}-${pin.latitude.toFixed(4)}-${pin.longitude.toFixed(4)}`}
                          onClick={() => handlePickLocation(pin)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handlePickLocation(pin);
                            }
                          }}
                          className={`shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs cursor-pointer transition ${
                            isCurrent
                              ? "bg-emerald-600/20 border-emerald-400 text-emerald-200 font-semibold"
                              : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600"
                          }`}
                        >
                          <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span className="max-w-[140px] truncate">{pin.label || pin.city}</span>
                          <button
                            type="button"
                            onClick={(e) => handleRemoveSavedPin(pin, e)}
                            aria-label={`Remove saved location ${pin.label || pin.city}`}
                            className="p-0.5 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-300"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Search Bar across all 68 Countries, Streets, Neighborhoods & Pasted Coords */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  enterKeyHint="search"
                  placeholder="Search street, area, city, or paste lat, lon / map link..."
                  value={citySearch}
                  onChange={(e) => {
                    setCitySearch(e.target.value);
                    setOnlineResults([]);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && citySearch.trim().length >= 2) {
                      e.preventDefault();
                      if (parsedSearchCoords) {
                        handleApplyExactCoordinates(
                          parsedSearchCoords.latitude,
                          parsedSearchCoords.longitude
                        );
                      } else if (filteredCities.length === 1) {
                        handlePickLocation(filteredCities[0]);
                      } else if (filteredCities.length === 0) {
                        handleOnlineCityLookup();
                      }
                    }
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-10 pr-14 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
                {citySearch && (
                  <button
                    onClick={() => {
                      setCitySearch("");
                      setOnlineResults([]);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>

              {query ? (
                /* Instant Search Results + Pasted Coordinate Shortcut + Online Street/Area Lookup */
                <div className="space-y-2 max-h-72 sheet-scroll pr-1">
                  {parsedSearchCoords && (
                    <button
                      type="button"
                      onClick={() =>
                        handleApplyExactCoordinates(
                          parsedSearchCoords.latitude,
                          parsedSearchCoords.longitude
                        )
                      }
                      className="w-full flex items-center justify-between p-3 rounded-xl border border-emerald-400/60 bg-emerald-950/50 hover:bg-emerald-900/50 transition text-left text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <Crosshair className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div>
                          <span className="font-bold text-white block">
                            Use exact coordinates from input
                          </span>
                          <span className="font-mono text-[11px] text-emerald-300">
                            {parsedSearchCoords.latitude.toFixed(5)}°,{" "}
                            {parsedSearchCoords.longitude.toFixed(5)}°
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-300 shrink-0">Apply</span>
                    </button>
                  )}

                  {filteredCities.map((c) => {
                    const isSelected =
                      c.city === location.city && c.country === location.country;
                    return (
                      <button
                        key={`${c.city}-${c.country}`}
                        onClick={() => handlePickLocation(c)}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border transition text-left text-xs active:scale-[0.99] ${
                          isSelected
                            ? "bg-emerald-950/50 border-emerald-500 text-emerald-300 font-semibold"
                            : "bg-slate-950/50 border-slate-800/80 hover:bg-slate-800/60 text-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <div>
                            <span className="font-semibold text-white">{c.city}</span>,{" "}
                            <span className="text-slate-400">{c.country}</span>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-400" />}
                      </button>
                    );
                  })}

                  {onlineResults.map((c) => (
                    <button
                      key={`online-${c.label || c.city}-${c.latitude.toFixed(4)}-${c.longitude.toFixed(4)}`}
                      onClick={() => handlePickLocation(c)}
                      className="w-full flex items-center justify-between p-3 rounded-xl border border-teal-500/35 bg-teal-950/30 hover:bg-teal-950/50 transition text-left text-xs gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Globe className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="font-semibold text-white block truncate">
                            {c.label || c.city}
                          </span>
                          <span className="text-[11px] text-teal-200/80 truncate block">
                            {c.label ? `${c.city}, ` : ""}
                            {c.country}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-teal-300 shrink-0">
                        {c.latitude.toFixed(4)}°, {c.longitude.toFixed(4)}°
                      </span>
                    </button>
                  ))}

                  <button
                    onClick={handleOnlineCityLookup}
                    disabled={isSearchingOnline}
                    className="w-full py-2.5 px-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-emerald-300 flex items-center justify-center gap-2 active:scale-[0.99] transition"
                  >
                    <Globe className={`w-3.5 h-3.5 ${isSearchingOnline ? "animate-spin" : ""}`} />
                    <span>
                      {isSearchingOnline
                        ? `Searching worldwide map for "${citySearch.trim()}"...`
                        : `Search specific street, area, or town for "${citySearch.trim()}"`}
                    </span>
                  </button>
                </div>
              ) : (
                /* Country -> City Hierarchy Browser */
                <>
                  {/* Horizontal Region Filter Rail */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-xs">
                    {(["All", ...WORLD_REGIONS] as const).map((reg) => {
                      const active = selectedRegion === reg;
                      return (
                        <button
                          key={reg}
                          onClick={() => setSelectedRegion(reg)}
                          className={`px-3 py-1.5 rounded-xl whitespace-nowrap font-semibold border transition active:scale-95 ${
                            active
                              ? "bg-emerald-600 border-emerald-400 text-white"
                              : "bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          {reg === "All" ? `All (${COUNTRY_DIRECTORY.length})` : reg}
                        </button>
                      );
                    })}
                  </div>

                  {/* Expandable Country Accordion List with Cities Grid */}
                  <div className="space-y-2 max-h-72 sheet-scroll pr-1">
                    {visibleCountries.map((entry) => {
                      const isExpanded = expandedCountry === entry.country;
                      const isCurrentCountry = location.country === entry.country;
                      return (
                        <div
                          key={entry.country}
                          className={`rounded-2xl border transition overflow-hidden ${
                            isCurrentCountry
                              ? "bg-emerald-950/20 border-emerald-500/40"
                              : "bg-slate-950/50 border-slate-800/90"
                          }`}
                        >
                          <button
                            onClick={() =>
                              setExpandedCountry(isExpanded ? "" : entry.country)
                            }
                            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-xs hover:bg-slate-800/40 transition"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-7 h-6 rounded-lg bg-slate-800 border border-slate-700/80 text-[10px] font-mono font-bold text-emerald-300 flex items-center justify-center shrink-0">
                                {entry.iso2}
                              </span>
                              <div className="truncate">
                                <span className="font-bold text-white">{entry.country}</span>
                                <span className="text-[11px] text-slate-400 ml-2">
                                  {entry.cities.length}{" "}
                                  {entry.cities.length === 1 ? "city" : "cities"}
                                </span>
                              </div>
                            </div>

                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="px-3 pb-3 pt-1.5 border-t border-slate-800/70 grid grid-cols-2 gap-1.5">
                              {entry.cities.map((c) => {
                                const isSelected =
                                  c.city === location.city && entry.country === location.country;
                                return (
                                  <button
                                    key={`${entry.country}-${c.city}`}
                                    onClick={() =>
                                      handlePickLocation({
                                        city: c.city,
                                        country: entry.country,
                                        latitude: c.latitude,
                                        longitude: c.longitude,
                                      })
                                    }
                                    className={`p-2.5 rounded-xl border text-left text-xs flex items-center justify-between gap-1.5 active:scale-95 transition ${
                                      isSelected
                                        ? "bg-emerald-600/25 border-emerald-400 text-emerald-200 font-bold"
                                        : "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white"
                                    }`}
                                  >
                                    <span className="truncate flex items-center gap-1.5">
                                      <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                                      {c.city}
                                    </span>
                                    {isSelected && (
                                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "calculation" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">Asr Calculation (Madhab)</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => onChangeMadhab("shafi")}
                    className={`p-3 rounded-xl border text-left transition ${
                      madhab === "shafi"
                        ? "bg-emerald-950/40 border-emerald-500 text-emerald-300 font-semibold"
                        : "bg-slate-950/40 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    <div className="font-bold text-white mb-0.5">Shafi / Standard</div>
                    <div className="text-[10px] text-slate-400">
                      Shafi, Maliki, Hanbali (Shadow = 1x)
                    </div>
                  </button>

                  <button
                    onClick={() => onChangeMadhab("hanafi")}
                    className={`p-3 rounded-xl border text-left transition ${
                      madhab === "hanafi"
                        ? "bg-emerald-950/40 border-emerald-500 text-emerald-300 font-semibold"
                        : "bg-slate-950/40 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    <div className="font-bold text-white mb-0.5">Hanafi</div>
                    <div className="text-[10px] text-slate-400">
                      Hanafi jurisprudence (Shadow = 2x)
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">High-Latitude Rule (Above 48°N/S)</h4>
                <div className="grid grid-cols-1 gap-1.5 text-xs">
                  {HIGH_LAT_RULES.map((r) => {
                    const isSelected = highLatRule === r.key;
                    return (
                      <button
                        key={r.key}
                        onClick={() => onChangeHighLatRule(r.key)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition text-left ${
                          isSelected
                            ? "bg-emerald-950/50 border-emerald-500 text-emerald-300 font-semibold"
                            : "bg-slate-950/40 border-slate-800 hover:bg-slate-800/60 text-slate-300"
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-white">{r.name}</div>
                          <div className="text-[10px] text-slate-400">{r.desc}</div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">Calculation Authority</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {METHODS.map((m) => {
                    const isSelected = method === m.key;
                    return (
                      <button
                        key={m.key}
                        onClick={() => onChangeMethod(m.key)}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border transition text-left text-xs ${
                          isSelected
                            ? "bg-emerald-950/50 border-emerald-500 text-emerald-300 font-semibold"
                            : "bg-slate-950/40 border-slate-800 hover:bg-slate-800/60 text-slate-300"
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-white">{m.name}</div>
                          <div className="text-[10px] text-slate-400">{m.region}</div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === "adjustments" && (
            <div className="space-y-5">
              {/* UI Language Switcher (English, Arabic RTL, French) */}
              {onChangeUiLang && (
                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                    <Languages className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{dict.languageSection}</span>
                  </div>
                  <p className="text-[11px] text-slate-400">{dict.languageHelp}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {SUPPORTED_UI_LANGUAGES.map((lang) => {
                      const active = uiLang === lang.code;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => onChangeUiLang(lang.code)}
                          className={`min-h-11 py-2 px-2.5 rounded-xl border text-xs font-semibold transition text-center ${
                            active
                              ? "bg-emerald-600 border-emerald-400 text-white"
                              : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                          }`}
                        >
                          <span className={lang.code === "ar" ? "font-arabic text-sm block" : "block"}>
                            {lang.nativeLabel}
                          </span>
                          <span className="text-[10px] opacity-80">{lang.dir.toUpperCase()}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Senior / Large-Text Accessibility Mode */}
              {onToggleLargeTextMode && (
                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Type className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold text-white">{dict.largeTextTitle}</div>
                      <div className="text-[11px] text-slate-400">{dict.largeTextDesc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleLargeTextMode}
                    aria-label="Toggle Senior Large-Text Mode"
                    className={`min-h-10 px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
                      largeTextMode
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {largeTextMode ? "ON" : "OFF"}
                  </button>
                </div>
              )}

              {/* 4-Theme Engine + Auto Sunrise/Maghrib Schedule */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{dict.displayTheme}</span>
                  </h4>
                  {onChangeThemeSchedule && (
                    <button
                      onClick={() =>
                        onChangeThemeSchedule(themeSchedule === "auto-sun" ? "manual" : "auto-sun")
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                        themeSchedule === "auto-sun"
                          ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                          : "bg-slate-800 border-slate-700 text-slate-400"
                      }`}
                    >
                      {themeSchedule === "auto-sun" ? "Auto-Sun: ON" : "Auto Sunrise/Maghrib"}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    {
                      id: "emerald-dark" as AppTheme,
                      title: "Emerald Night",
                      subtitle: "Signature Dark",
                      swatch: ["#022c22", "#0f172a"],
                      icon: Sparkles,
                    },
                    {
                      id: "oled-black" as AppTheme,
                      title: "OLED Pitch",
                      subtitle: "Zero Glare Night",
                      swatch: ["#000000", "#10b981"],
                      icon: Moon,
                    },
                    {
                      id: "sepia" as AppTheme,
                      title: "Warm Dark",
                      subtitle: "Espresso Mushaf",
                      swatch: ["#1c1813", "#d97706"],
                      icon: BookOpen,
                    },
                    {
                      id: "dawn-light" as AppTheme,
                      title: "Light",
                      subtitle: "Crisp Daylight",
                      swatch: ["#ffffff", "#047857"],
                      icon: Sun,
                    },
                    {
                      id: "warm-light" as AppTheme,
                      title: "Warm Light",
                      subtitle: "Ivory Parchment",
                      swatch: ["#faf4e8", "#b45309"],
                      icon: Sun,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = theme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onChangeThemeSchedule?.("manual");
                          onChangeTheme(item.id);
                        }}
                        className={`p-3 rounded-xl border text-left transition flex flex-col justify-between gap-1 active:scale-95 ${
                          active
                            ? "bg-emerald-950/50 border-emerald-500 text-emerald-300"
                            : "bg-slate-950/40 border-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <Icon className="w-4 h-4 text-emerald-400" />
                          <span
                            className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${item.swatch[0]} 50%, ${item.swatch[1]} 50%)`,
                            }}
                          />
                        </div>
                        <div className="font-bold text-white">{item.title}</div>
                        <div className="text-[10px] text-slate-400">{item.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Per-Prayer Minute Offsets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Local Mosque Minute Adjustments (±30m)</span>
                  </h4>
                  <button
                    onClick={resetPrayerOffsets}
                    className="flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {(
                    [
                      { key: "fajr", label: "Fajr" },
                      { key: "sunrise", label: "Sunrise" },
                      { key: "dhuhr", label: "Dhuhr" },
                      { key: "asr", label: "Asr" },
                      { key: "maghrib", label: "Maghrib" },
                      { key: "isha", label: "Isha" },
                    ] as { key: keyof PrayerOffsets; label: string }[]
                  ).map((p) => {
                    const val = prayerOffsets[p.key] || 0;
                    return (
                      <div
                        key={p.key}
                        className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800 flex items-center justify-between"
                      >
                        <span className="font-semibold text-white">{p.label}</span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => adjustPrayerMinute(p.key, -1)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 active:scale-95"
                            aria-label={`Subtract 1 minute from ${p.label}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span
                            className={`font-mono font-bold min-w-[32px] text-center ${
                              val !== 0 ? "text-emerald-400" : "text-slate-400"
                            }`}
                          >
                            {val > 0 ? `+${val}m` : `${val}m`}
                          </span>
                          <button
                            onClick={() => adjustPrayerMinute(p.key, 1)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 active:scale-95"
                            aria-label={`Add 1 minute to ${p.label}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Hijri Moon-Sighting Offset */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">Hijri Moon-Sighting Offset</h4>
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950/50 border border-slate-800 text-xs">
                  <div>
                    <div className="font-semibold text-white">Moon-Sighting Day Offset</div>
                    <div className="text-[10px] text-slate-400">
                      Align dates with your local moon-sighting (-2 to +2 days)
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[-2, -1, 0, 1, 2].map((off) => (
                      <button
                        key={off}
                        onClick={() => onChangeHijriOffset(off)}
                        className={`px-2.5 py-1.5 rounded-lg font-mono font-bold transition active:scale-95 ${
                          hijriOffset === off
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        {off > 0 ? `+${off}` : off}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-5">
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-white">Prayer & Adhkar Reminders</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {isNativeNotificationPlatform()
                        ? selectedAdhanMode === "notification"
                          ? "Sends prayer-time notifications without Adhan audio."
                          : selectedAdhanMode === "interruptible"
                          ? "Plays Adhan on Notification volume and yields to calls or other audio."
                          : "Uses exact wake-up alarms on Alarm volume with your chosen Muezzin voice."
                        : notifPermission === "granted"
                        ? "Browser alerts are enabled for open tabs."
                        : notifPermission === "denied"
                        ? "Blocked in browser settings. Re-enable in site permissions."
                        : "Allow alerts when prayer windows begin."}
                    </p>
                  </div>
                  <button
                    onClick={handleRequestPermission}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow shrink-0 active:scale-95 transition"
                  >
                    {isNativeNotificationPlatform()
                      ? selectedAdhanMode === "notification"
                        ? "Test Notification (10s)"
                        : "Test Athan (10s)"
                      : notifPermission === "granted"
                      ? "Test Alert"
                      : "Allow Alerts"}
                  </button>
                </div>
                <p className="text-[11px] text-amber-300/90 leading-snug">
                  On Infinix, Xiaomi, Tecno, and Samsung phones, set Noor&apos;s Battery setting to{" "}
                  <strong>Unrestricted</strong> so Athan still calls when the screen is off.
                </p>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/40 border border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-sm text-white">Enable All Reminders</h5>
                    <p className="text-[11px] text-slate-400">Master alarm switch</p>
                  </div>
                </div>

                <input
                  type="checkbox"
                  checked={notificationSettings.enabled}
                  onChange={() => toggleNotificationItem("enabled")}
                  className="w-5 h-5 accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Prayer Alert Mode: Notification Only / Interruptible / Full Uninterruptible */}
              <div className={`space-y-2 transition-opacity ${notificationSettings.enabled ? "" : "opacity-50 pointer-events-none"}`}>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-200">Prayer Alert Mode</h4>
                  <span className="text-[10px] text-emerald-300 font-semibold">
                    {ADHAN_ALERT_MODES.find((m) => m.id === selectedAdhanMode)?.shortLabel}
                  </span>
                </div>
                <div className="space-y-2 text-xs" role="radiogroup" aria-label="Prayer Alert Mode">
                  {ADHAN_ALERT_MODES.map((mode) => {
                    const isSelected = selectedAdhanMode === mode.id;
                    return (
                      <button
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        key={mode.id}
                        disabled={!notificationSettings.enabled}
                        onClick={() => handleSelectAdhanMode(mode.id)}
                        className={`w-full p-3 rounded-xl border text-left transition active:scale-[0.99] flex items-start justify-between gap-3 ${
                          isSelected
                            ? "bg-emerald-950/50 border-emerald-500 text-emerald-100"
                            : "bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span>{mode.label}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-300/90 leading-snug">
                            {mode.description}
                          </p>
                        </div>
                        <span
                          className={`mt-1 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                            isSelected ? "border-emerald-400" : "border-slate-600"
                          }`}
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  On iPhone, Apple caps local prayer sounds at 30 seconds and obeys the Silent switch.
                </p>
              </div>

              {/* Pre-Prayer Reminder Lead Time */}
              <div className={`space-y-2 transition-opacity ${notificationSettings.enabled ? "" : "opacity-50 pointer-events-none"}`}>
                <h4 className="text-xs font-bold text-slate-200">Pre-Prayer Reminder Offset</h4>
                <div className="grid grid-cols-4 gap-1.5 text-xs">
                  {([0, 5, 10, 15] as const).map((mins) => {
                    const active = (notificationSettings.prePrayerMinutes || 0) === mins;
                    return (
                      <button
                        type="button"
                        key={mins}
                        disabled={!notificationSettings.enabled}
                        onClick={() =>
                          onUpdateNotifications({
                            ...notificationSettings,
                            prePrayerMinutes: mins,
                          })
                        }
                        className={`py-2 px-2 rounded-xl border font-semibold transition active:scale-95 ${
                          active
                            ? "bg-emerald-600 border-emerald-400 text-white"
                            : "bg-slate-950/50 border-slate-800 text-slate-300 hover:text-white"
                        }`}
                      >
                        {mins === 0 ? "At Time" : `${mins}m Early`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selectable Muezzin Athan Voice (Offline Cached) */}
              <div className={`space-y-2 transition-opacity ${selectedAdhanMode === "notification" ? "opacity-65" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-200">Muezzin Athan Voice</h4>
                  {selectedAdhanMode === "notification" && (
                    <span className="text-[10px] text-amber-300">
                      Preview only in Notification Only mode
                    </span>
                  )}
                </div>
                <div className="space-y-2 text-xs">
                  {ATHAN_VOICES.map((voice) => {
                    const isSelected = (notificationSettings.athanVoice || "makkah") === voice.id;
                    const isPlaying = previewingVoice === voice.id;
                    return (
                      <div
                        key={voice.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition ${
                          isSelected
                            ? "bg-emerald-950/50 border-emerald-500 text-emerald-200"
                            : "bg-slate-950/50 border-slate-800 text-slate-300"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectAthanVoice(voice.id)}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span className="truncate">{voice.name}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{voice.subtitle}</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePreviewVoice(voice.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border shrink-0 active:scale-95 transition ${
                            isPlaying
                              ? "bg-rose-600 border-rose-500 text-white"
                              : "bg-slate-800 border-slate-700 text-emerald-300 hover:text-white"
                          }`}
                        >
                          {isPlaying ? "Stop" : "Test"}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Dedicated Fajr Adhan Option (includes As-salatu khayrun min an-nawm) */}
                <div className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-950/25 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateNotifications({
                          ...notificationSettings,
                          dedicatedFajrAdhan: notificationSettings.dedicatedFajrAdhan === false,
                        })
                      }
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <span>Dedicated Fajr Adhan</span>
                        {notificationSettings.dedicatedFajrAdhan !== false && (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-300 leading-snug">
                        {DEDICATED_FAJR_ATHAN.name}: {DEDICATED_FAJR_ATHAN.subtitle}
                      </div>
                    </button>
                    <input
                      type="checkbox"
                      aria-label="Use dedicated Fajr Adhan"
                      checked={notificationSettings.dedicatedFajrAdhan !== false}
                      onChange={(e) =>
                        onUpdateNotifications({
                          ...notificationSettings,
                          dedicatedFajrAdhan: e.target.checked,
                        })
                      }
                      className="accent-emerald-500 mt-0.5 shrink-0"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePreviewVoice("fajr")}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                        previewingVoice === "fajr"
                          ? "bg-rose-600 border-rose-500 text-white"
                          : "bg-slate-800 border-slate-700 text-emerald-300 hover:text-white"
                      }`}
                    >
                      {previewingVoice === "fajr" ? "Stop Preview" : "Preview Fajr"}
                    </button>
                    {isNativeNotificationPlatform() && selectedAdhanMode !== "notification" && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await scheduleTestAthanNotification(
                            "fajr",
                            location.city,
                            10,
                            selectedAdhanMode
                          );
                          showToast(
                            ok
                              ? selectedAdhanMode === "interruptible"
                                ? "Test interruptible Fajr Adhan scheduled in 10s on Notification volume."
                                : "Test Fajr Adhan scheduled in 10s on Alarm volume."
                              : "Could not schedule test Fajr Adhan.",
                            ok ? "success" : "error"
                          );
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border bg-slate-800 border-emerald-500/40 text-emerald-200 hover:text-white transition"
                      >
                        {selectedAdhanMode === "interruptible"
                          ? "Test Fajr Adhan (10s)"
                          : "Test Fajr Alarm (10s)"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className={`space-y-2 transition-opacity ${notificationSettings.enabled ? "" : "opacity-50 pointer-events-none"}`}>
                <h4 className="text-xs font-bold text-slate-200">Individual Prayer Alarms</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { key: "fajr", name: "Fajr (الفجر)" },
                    { key: "dhuhr", name: "Dhuhr (الظهر)" },
                    { key: "asr", name: "Asr (العصر)" },
                    { key: "maghrib", name: "Maghrib (المغرب)" },
                    { key: "isha", name: "Isha (العشاء)" },
                  ].map((p) => {
                    const isChecked = notificationSettings[
                      p.key as keyof NotificationSettings
                    ] as boolean;
                    return (
                      <button
                        type="button"
                        key={p.key}
                        disabled={!notificationSettings.enabled}
                        onClick={() =>
                          toggleNotificationItem(p.key as keyof NotificationSettings)
                        }
                        className={`cursor-pointer p-3 rounded-xl border flex items-center justify-between transition text-left ${
                          isChecked && notificationSettings.enabled
                            ? "bg-emerald-950/40 border-emerald-500/60 text-emerald-300"
                            : "bg-slate-950/40 border-slate-800/80 text-slate-400"
                        }`}
                      >
                        <span className="font-semibold text-white">{p.name}</span>
                        <input
                          type="checkbox"
                          checked={isChecked && notificationSettings.enabled}
                          readOnly
                          tabIndex={-1}
                          className="accent-emerald-500 pointer-events-none"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`space-y-2 transition-opacity ${notificationSettings.enabled ? "" : "opacity-50 pointer-events-none"}`}>
                <h4 className="text-xs font-bold text-slate-200">Daily Supplications Reminders</h4>
                <div className="space-y-2 text-xs">
                  <button
                    type="button"
                    disabled={!notificationSettings.enabled}
                    onClick={() => toggleNotificationItem("adhkarMorning")}
                    className={`w-full cursor-pointer p-3 rounded-xl border flex items-center justify-between transition text-left ${
                      notificationSettings.adhkarMorning && notificationSettings.enabled
                        ? "bg-teal-950/40 border-teal-500/60 text-teal-300"
                        : "bg-slate-950/40 border-slate-800/80 text-slate-400"
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-white">Morning Adhkar (أذكار الصباح)</div>
                      <div className="text-[10px] text-slate-400">30 mins after Sunrise</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notificationSettings.adhkarMorning && notificationSettings.enabled}
                      readOnly
                      tabIndex={-1}
                      className="accent-teal-500 pointer-events-none"
                    />
                  </button>

                  <button
                    type="button"
                    disabled={!notificationSettings.enabled}
                    onClick={() => toggleNotificationItem("adhkarEvening")}
                    className={`w-full cursor-pointer p-3 rounded-xl border flex items-center justify-between transition text-left ${
                      notificationSettings.adhkarEvening && notificationSettings.enabled
                        ? "bg-teal-950/40 border-teal-500/60 text-teal-300"
                        : "bg-slate-950/40 border-slate-800/80 text-slate-400"
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-white">Evening Adhkar (أذكار المساء)</div>
                      <div className="text-[10px] text-slate-400">30 mins after Asr</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notificationSettings.adhkarEvening && notificationSettings.enabled}
                      readOnly
                      tabIndex={-1}
                      className="accent-teal-500 pointer-events-none"
                    />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "backup" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950/75 border border-emerald-500/30 space-y-2">
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>100% On-Device Data Sovereignty</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Your Salah streaks, excused days, Quran bookmarks, Khatmah progress, and Zakat
                  inputs stay private on your device. Export a tiny backup file anytime to move
                  phones or save to iCloud/Google Drive.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={() => handleExportBackup(false)}
                  className="p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Backup (.json)</span>
                </button>

                <button
                  onClick={() => handleExportBackup(true)}
                  className="p-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share Backup to Cloud</span>
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white">Restore from Backup File</div>
                  <div className="text-[11px] text-slate-400">
                    Import a previously saved noor-backup.json file
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95 transition"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Import</span>
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white">Durable Browser Storage</div>
                  <div className="text-[11px] text-slate-400">
                    Ask browser OS not to auto-clear offline Quran & streaks
                  </div>
                </div>
                <button
                  onClick={handleProtectStorage}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-bold shrink-0 active:scale-95 transition"
                >
                  Protect
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/80 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md active:scale-95 transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
