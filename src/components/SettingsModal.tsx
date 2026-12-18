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
  AthanVoiceId,
} from "@/types";
import {
  ATHAN_VOICES,
  cacheAthanVoice,
  getAthanVoiceMeta,
  playSoftOfflineChime,
} from "@/utils/athanAudio";
import {
  COUNTRY_DIRECTORY,
  WORLD_CITIES,
  WORLD_REGIONS,
  WorldRegion,
  getCountryMeta,
  searchWorldwideCityOnline,
} from "@/data/cities";
import {
  NotificationSettings,
  requestNotificationPermissions,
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
} from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  method: CalculationMethodKey;
  onChangeMethod: (method: CalculationMethodKey) => void;
  madhab: MadhabKey;
  onChangeMadhab: (madhab: MadhabKey) => void;
  location: LocationCoords;
  onSelectCity: (loc: LocationCoords) => void;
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
  method,
  onChangeMethod,
  madhab,
  onChangeMadhab,
  location,
  onSelectCity,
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
  >("location");
  const [notifPermission, setNotifPermission] = useState<string>("default");
  const [previewingVoice, setPreviewingVoice] = useState<AthanVoiceId | null>(null);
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
      showToast("No matching towns found online. Check spelling or internet connection.", "info");
    }
  };

  const toggleNotificationItem = (key: keyof NotificationSettings) => {
    const updated = { ...notificationSettings, [key]: !notificationSettings[key] };
    onUpdateNotifications(updated);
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

  const handlePreviewVoice = (voiceId: AthanVoiceId) => {
    if (athanPreviewRef.current) {
      athanPreviewRef.current.pause();
      athanPreviewRef.current = null;
    }
    if (previewingVoice === voiceId) {
      setPreviewingVoice(null);
      return;
    }
    const meta = getAthanVoiceMeta(voiceId);
    if (!meta.url) {
      playSoftOfflineChime();
      setPreviewingVoice(voiceId);
      setTimeout(() => setPreviewingVoice(null), 1600);
      return;
    }
    cacheAthanVoice(voiceId);
    const audio = new Audio(meta.url);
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
      showToast("Notification permissions enabled.", "success");
      showWebNotification(
        "Noor Prayer Alerts Active",
        `You will receive prayer reminders for ${location.city}.`
      );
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
              {/* Active Location Summary + Auto-Authority Switch */}
              <div className="p-3 rounded-2xl bg-slate-950/75 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="truncate">
                    <span className="font-bold text-white">{location.city}</span>
                    <span className="text-slate-400">, {location.country}</span>
                  </div>
                </div>

                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoMatchAuthority}
                    onChange={() => setAutoMatchAuthority(!autoMatchAuthority)}
                    className="accent-emerald-500"
                  />
                  <span>Auto-match prayer authority</span>
                </label>
              </div>

              {/* Search Bar across all 68 Countries & 280+ Offline Cities */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  enterKeyHint="search"
                  placeholder="Search any country or city (e.g., Nigeria, Kano, Bradford)..."
                  value={citySearch}
                  onChange={(e) => {
                    setCitySearch(e.target.value);
                    setOnlineResults([]);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && citySearch.trim().length >= 2) {
                      e.preventDefault();
                      if (filteredCities.length === 1) {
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
                /* Instant Search Results + Online Any-Town Fallback */
                <div className="space-y-2 max-h-72 sheet-scroll pr-1">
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
                      key={`online-${c.city}-${c.country}-${c.latitude}`}
                      onClick={() => handlePickLocation(c)}
                      className="w-full flex items-center justify-between p-3 rounded-xl border border-teal-500/35 bg-teal-950/30 hover:bg-teal-950/50 transition text-left text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <Globe className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                        <div>
                          <span className="font-semibold text-white">{c.city}</span>,{" "}
                          <span className="text-teal-200/80">{c.country}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-teal-300">
                        {c.latitude.toFixed(2)}°, {c.longitude.toFixed(2)}°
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
                        : `Not listed? Search worldwide map for "${citySearch.trim()}"`}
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
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-sm text-white">Prayer & Adhkar Reminders</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {notifPermission === "granted"
                      ? "Browser alerts are enabled for open sessions."
                      : notifPermission === "denied"
                      ? "Blocked in browser settings. Re-enable in site permissions."
                      : "Allow alerts when prayer windows begin."}
                  </p>
                </div>
                <button
                  onClick={handleRequestPermission}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow shrink-0 active:scale-95 transition"
                >
                  {notifPermission === "granted" ? "Test Alert" : "Allow Alerts"}
                </button>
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
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">Muezzin Athan Voice</h4>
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
