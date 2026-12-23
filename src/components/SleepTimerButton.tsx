"use client";

import React, { useEffect, useState } from "react";
import {
  clampSleepMinutes,
  SLEEP_TIMER_PRESETS,
  type SleepTimerMode,
} from "@/utils/sleepTimer";
import { Moon, Plus, Timer, X } from "lucide-react";

interface SleepTimerButtonProps {
  mode: SleepTimerMode;
  label: string | null;
  onStartMinutes: (minutes: number) => void;
  onStartEndOfSurah: () => void;
  onStartEndOfQuran?: () => void;
  onAddMinutes: (extra: number) => void;
  onCancel: () => void;
  compact?: boolean;
  /** Label shown in the dialog heading, e.g. "Quran Sleep Timer" or "Radio Sleep Timer". */
  heading?: string;
}

export const SleepTimerButton: React.FC<SleepTimerButtonProps> = ({
  mode,
  label,
  onStartMinutes,
  onStartEndOfSurah,
  onStartEndOfQuran,
  onAddMinutes,
  onCancel,
  compact = false,
  heading = "Quran Sleep Timer",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("20");

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const isActive = mode !== "off";

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = clampSleepMinutes(Number.parseInt(customMinutes, 10));
    onStartMinutes(parsed);
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={
          isActive
            ? `Sleep timer active (${label}). Tap to adjust`
            : "Set Quran sleep timer"
        }
        title="Sleep / Session Timer"
        className={`flex items-center gap-1.5 rounded-xl border text-xs font-semibold transition whitespace-nowrap active:scale-95 ${
          compact ? "min-h-9 px-2.5 py-1" : "min-h-11 px-2.5 py-1.5"
        } ${
          isActive
            ? "bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30"
            : "bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:border-emerald-500/40"
        }`}
      >
        <Moon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-amber-300" : "text-emerald-400"}`} />
        <span className={isActive ? "font-mono tabular-nums" : ""}>
          {isActive ? label : "Timer"}
        </span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
          onClick={() => setIsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={heading}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-slate-900 border border-emerald-500/35 shadow-2xl p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-white">{heading}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close sleep timer"
                className="p-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-snug">
              Gently fades out over the last 6 seconds before pausing recitation.
            </p>

            {isActive && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/35 px-3 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-200">
                  Active: <span className="font-mono tabular-nums">{label}</span>
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {mode === "countdown" && (
                    <button
                      type="button"
                      onClick={() => onAddMinutes(5)}
                      className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-emerald-200"
                    >
                      <Plus className="w-3 h-3" />
                      5m
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onCancel();
                      setIsOpen(false);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-[11px] font-semibold text-white"
                  >
                    Turn Off
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              {SLEEP_TIMER_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => {
                    onStartMinutes(mins);
                    setIsOpen(false);
                  }}
                  className="min-h-10 rounded-xl bg-slate-950/80 hover:bg-emerald-700 border border-slate-700 hover:border-emerald-400 text-xs font-bold text-slate-200 hover:text-white transition active:scale-95"
                >
                  {mins} min
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                onStartEndOfSurah();
                setIsOpen(false);
              }}
              className={`w-full min-h-10 rounded-xl border text-xs font-bold transition active:scale-95 ${
                mode === "end-of-surah"
                  ? "bg-amber-500/20 border-amber-400 text-amber-200"
                  : "bg-slate-950/80 border-slate-700 hover:border-emerald-400 text-emerald-200"
              }`}
            >
              Stop at End of Current Surah
            </button>

            {onStartEndOfQuran && (
              <button
                type="button"
                onClick={() => {
                  onStartEndOfQuran();
                  setIsOpen(false);
                }}
                className={`w-full min-h-10 rounded-xl border text-xs font-bold transition active:scale-95 ${
                  mode === "end-of-quran"
                    ? "bg-amber-500/20 border-amber-400 text-amber-200"
                    : "bg-slate-950/80 border-slate-700 hover:border-emerald-400 text-emerald-200"
                }`}
              >
                Stop at End of Quran (Surah 114)
              </button>
            )}

            <form onSubmit={handleCustomSubmit} className="flex items-center gap-2 pt-1">
              <label className="sr-only" htmlFor="noor-custom-sleep-mins">
                Custom minutes (1 to 180)
              </label>
              <input
                id="noor-custom-sleep-mins"
                type="number"
                min={1}
                max={180}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                placeholder="Minutes"
                className="flex-1 min-w-0 min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="min-h-10 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white transition shrink-0"
              >
                Set
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
