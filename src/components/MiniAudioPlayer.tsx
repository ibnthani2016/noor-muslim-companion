"use client";

import React from "react";
import { MiniAudioSnapshot } from "@/types";
import { Play, Pause, SkipBack, SkipForward, X, Maximize2, Moon } from "lucide-react";

interface MiniAudioPlayerProps {
  snapshot: MiniAudioSnapshot;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onStop: () => void;
  onExpandReader: () => void;
}

export const MiniAudioPlayer: React.FC<MiniAudioPlayerProps> = ({
  snapshot,
  onTogglePlay,
  onPrev,
  onNext,
  onStop,
  onExpandReader,
}) => {
  if (!snapshot.hasSession) return null;

  const ayahLabel =
    snapshot.activeAyah === 0
      ? "Bismillah"
      : `Ayah ${snapshot.activeAyah} / ${snapshot.totalAyahs}`;

  return (
    <div
      role="region"
      aria-label="Active Quran Audio Mini Player"
      className="fixed left-2.5 right-2.5 bottom-[64px] md:bottom-4 md:left-auto md:right-6 md:w-[420px] z-40 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-emerald-500/35 shadow-[0_12px_32px_rgba(0,0,0,0.6)] overflow-hidden"
    >
      {/* Top Progress Hairline */}
      <div className="w-full h-1 bg-slate-800">
        <div
          className="h-full bg-emerald-400 transition-all duration-200"
          style={{ width: `${Math.min(100, Math.max(2, snapshot.progressPercent))}%` }}
        />
      </div>

      <div className="px-3 py-2 flex items-center justify-between gap-2">
        {/* Tap Title Area to Expand Full Reader */}
        <button
          onClick={onExpandReader}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left active:opacity-80 transition"
          title="Return to full Surah reader"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
            {snapshot.isPlaying ? (
              <div className="flex items-end gap-0.5 h-3.5">
                <span className="w-0.5 h-full bg-emerald-400 rounded-full animate-eq-1" />
                <span className="w-0.5 h-full bg-emerald-400 rounded-full animate-eq-2" />
                <span className="w-0.5 h-full bg-emerald-400 rounded-full animate-eq-3" />
              </div>
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white truncate">
                {snapshot.surahNumber}. {snapshot.surahName}
              </span>
              <span className="font-arabic text-xs text-emerald-400 shrink-0">
                {snapshot.surahArabic}
              </span>
              {snapshot.sleepTimerLabel && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-[10px] font-mono tabular-nums font-bold text-amber-200 shrink-0">
                  <Moon className="w-2.5 h-2.5" />
                  {snapshot.sleepTimerLabel}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {ayahLabel} • {snapshot.reciterName}
            </p>
          </div>
        </button>

        {/* Thumb-Zone Playback Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onPrev}
            aria-label="Previous Ayah"
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 active:scale-95 transition"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            onClick={onTogglePlay}
            aria-label={snapshot.isPlaying ? "Pause Recitation" : "Play Recitation"}
            className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/25 active:scale-95 transition"
          >
            {snapshot.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            onClick={onNext}
            aria-label="Next Ayah"
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 active:scale-95 transition"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            onClick={onStop}
            aria-label="Stop and close audio player"
            className="p-2 rounded-xl text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 active:scale-95 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
