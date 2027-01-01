"use client";

import React from "react";
import { LocationCoords, AppTheme } from "@/types";
import { getTranslations, UiLanguage } from "@/i18n/translations";
import { MapPin, Settings, Moon, Sun, BookOpen, Volume2, VolumeX, Smartphone, HelpCircle } from "lucide-react";

interface NavbarProps {
  location: LocationCoords;
  onOpenSettings: () => void;
  onOpenGuide?: () => void;
  hijriString: string;
  isAudioEnabled: boolean;
  onToggleAudio: () => void;
  theme: AppTheme;
  onCycleTheme: () => void;
  wakeLockSupported?: boolean;
  wakeLockActive?: boolean;
  wakeLockEnabled?: boolean;
  onToggleWakeLock?: () => void;
  uiLang?: UiLanguage;
}

const THEME_META: Record<AppTheme, { label: string; shortLabel: string; icon: React.ElementType }> = {
  "emerald-dark": { label: "Emerald Night Theme", shortLabel: "Emerald", icon: Moon },
  "oled-black": { label: "True OLED Pitch-Black Theme", shortLabel: "OLED", icon: Moon },
  sepia: { label: "Warm Dark (Sepia) Theme", shortLabel: "Warm Dark", icon: BookOpen },
  "dawn-light": { label: "Light (Daylight) Theme", shortLabel: "Light", icon: Sun },
  "warm-light": { label: "Warm Light (Ivory Parchment) Theme", shortLabel: "Warm", icon: Sun },
};

export const Navbar: React.FC<NavbarProps> = ({
  location,
  onOpenSettings,
  onOpenGuide,
  hijriString,
  isAudioEnabled,
  onToggleAudio,
  theme,
  onCycleTheme,
  wakeLockSupported = false,
  wakeLockActive = false,
  wakeLockEnabled = true,
  onToggleWakeLock,
  uiLang = "en",
}) => {
  const t = getTranslations(uiLang);
  const currentTheme = THEME_META[theme] || THEME_META["emerald-dark"];
  const ThemeIcon = currentTheme.icon;

  return (
    <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-xl border-b border-emerald-900/40 px-3.5 sm:px-4 pb-2.5 safe-area-pt shadow-md shadow-black/30">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-white font-bold text-lg sm:text-xl shrink-0">
            <span className="font-serif">ن</span>
          </div>
          <div className="min-w-0 overflow-hidden">
            <div className="flex items-center gap-1.5 min-w-0">
              <h1 className="font-bold text-base sm:text-lg text-white tracking-tight truncate">{t.appName}</h1>
              <span className="hidden sm:inline-flex shrink-0 text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-semibold border border-emerald-500/20">
                نُور
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate" suppressHydrationWarning>
              {hijriString}
            </p>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Location badge */}
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1 px-2.5 sm:px-3 min-h-[38px] rounded-full bg-slate-800/80 hover:bg-slate-800 text-xs text-slate-200 hover:text-white border border-slate-700/60 active:scale-95 transition shadow-sm"
            title="Change City & Calculation Authority"
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate max-w-[66px] sm:max-w-[140px] font-medium">{location.city}</span>
          </button>

          {/* Screen Wake Lock Toggle (Keep Screen On while reading/praying) */}
          {wakeLockSupported && onToggleWakeLock && (
            <button
              onClick={onToggleWakeLock}
              aria-label={wakeLockEnabled ? "Screen kept awake during reading" : "Enable keep screen awake"}
              title={
                wakeLockEnabled
                  ? `Keep Screen Awake: ON${wakeLockActive ? " (Active)" : ""}`
                  : "Keep Screen Awake: OFF"
              }
              className={`hidden sm:flex items-center justify-center min-w-[38px] min-h-[38px] p-2 rounded-xl border active:scale-95 transition ${
                wakeLockEnabled
                  ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-400"
                  : "bg-slate-800/60 border-slate-700/50 text-slate-400"
              }`}
            >
              <Smartphone className="w-4 h-4" />
            </button>
          )}

          {/* Theme Switcher Pill */}
          <button
            onClick={onCycleTheme}
            className={`flex items-center gap-1.5 px-2.5 min-h-[38px] rounded-xl border text-xs font-medium active:scale-95 transition ${
              theme === "oled-black"
                ? "bg-black border-emerald-500/50 text-emerald-300"
                : theme === "sepia"
                ? "bg-amber-950/60 border-amber-500/50 text-amber-300"
                : theme === "dawn-light"
                ? "bg-emerald-700 border-emerald-600 text-white"
                : theme === "warm-light"
                ? "bg-amber-700 border-amber-600 text-white"
                : "bg-slate-800/60 border-slate-700/50 text-slate-300 hover:text-white"
            }`}
            title={`Current: ${currentTheme.label} (Tap to switch)`}
            aria-label={`Switch visual theme (current: ${currentTheme.shortLabel})`}
          >
            <ThemeIcon className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline text-[11px]">{currentTheme.shortLabel}</span>
          </button>

          {/* Sound toggle */}
          <button
            onClick={onToggleAudio}
            aria-label={isAudioEnabled ? "Mute Athan Audio" : "Enable Athan Audio"}
            className={`min-w-[38px] min-h-[38px] p-2 rounded-xl border active:scale-95 transition flex items-center justify-center ${
              isAudioEnabled
                ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-400"
                : "bg-slate-800/60 border-slate-700/50 text-slate-400 hover:text-slate-200"
            }`}
            title={isAudioEnabled ? "Athan Audio On (Tap to Mute)" : "Athan Audio Muted (Tap to Enable)"}
          >
            {isAudioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* App Guide / Help button */}
          {onOpenGuide && (
            <button
              data-tour-id="tour-guide"
              onClick={onOpenGuide}
              aria-label="Open App Guide"
              className="min-w-[36px] min-h-[36px] sm:min-w-[38px] sm:min-h-[38px] p-1.5 sm:p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/50 active:scale-95 transition flex items-center justify-center"
              title="App Guide (Sections & Subsections)"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          )}

          {/* Settings button */}
          <button
            data-tour-id="tour-settings"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="min-w-[36px] min-h-[36px] sm:min-w-[38px] sm:min-h-[38px] p-1.5 sm:p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/50 active:scale-95 transition flex items-center justify-center"
            title="Settings & Preferences"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
