"use client";

import React from "react";
import { SurahDetail } from "@/types";
import { RECITERS } from "@/data/quranData";
import { SleepTimerButton } from "@/components/SleepTimerButton";
import type { SleepTimerController } from "@/hooks/useSleepTimer";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";

interface QuranAudioBarProps {
  surahDetail: SurahDetail;
  isPlaying: boolean;
  isAudioLoading: boolean;
  activeAyahNumber: number;
  loopingAyahNumber: number | null;
  isSurahAudioDownloaded: boolean;
  isFullSurahMode: boolean;
  selectedReciterId: string;
  audioProgress: { currentTime: number; duration: number };
  isContinuousPlay: boolean;
  isAutoScrollEnabled: boolean;
  playbackSpeed: number;
  surahTransitionNotice: string | null;
  reciterChangeNotice: string | null;
  onCancelLoop: () => void;
  onChangeReciter: (id: string) => void;
  onPrevAyah: () => void;
  onTogglePlayPause: () => void;
  onNextAyah: () => void;
  onSeekAudio: (seconds: number) => void;
  onToggleContinuousPlay: () => void;
  onToggleAutoScroll: () => void;
  onChangeSpeed: (speed: number) => void;
  sleepTimer?: SleepTimerController;
}

const SPEEDS = [0.75, 1.0, 1.25, 1.5];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || isNaN(seconds) || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export const QuranAudioBar: React.FC<QuranAudioBarProps> = ({
  surahDetail,
  isPlaying,
  isAudioLoading,
  activeAyahNumber,
  loopingAyahNumber,
  isSurahAudioDownloaded,
  isFullSurahMode,
  selectedReciterId,
  audioProgress,
  isContinuousPlay,
  isAutoScrollEnabled,
  playbackSpeed,
  surahTransitionNotice,
  reciterChangeNotice,
  onCancelLoop,
  onChangeReciter,
  onPrevAyah,
  onTogglePlayPause,
  onNextAyah,
  onSeekAudio,
  onToggleContinuousPlay,
  onToggleAutoScroll,
  onChangeSpeed,
  sleepTimer,
}) => {
  const minAyah = surahDetail.number === 9 || surahDetail.number === 1 ? 1 : 0;

  const handleCycleSpeed = () => {
    const idx = SPEEDS.indexOf(playbackSpeed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    onChangeSpeed(next);
  };

  return (
    <div className="sticky bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-emerald-500/30 shadow-[0_-8px_30px_rgba(0,0,0,0.6)] safe-area-pb relative max-w-full overflow-x-hidden">
      {surahTransitionNotice && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-50 bg-emerald-950/95 text-emerald-300 border border-emerald-500/60 px-4 py-1.5 rounded-full text-xs font-semibold shadow-xl backdrop-blur-md flex items-center gap-1.5 max-w-[92vw] truncate">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">Advancing to {surahTransitionNotice}</span>
        </div>
      )}

      {reciterChangeNotice && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-50 bg-emerald-950/95 text-emerald-300 border border-emerald-500/60 px-3.5 py-1 rounded-full text-xs font-semibold shadow-xl backdrop-blur-md flex items-center gap-1.5 max-w-[92vw] truncate">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">{reciterChangeNotice}</span>
        </div>
      )}

      {/* Audio Progress Bar (Interactive Seek Scrub Bar in Full-Surah Haram Taraweeh Mode) */}
      {isFullSurahMode ? (
        <div className="w-full px-3 pt-1.5 bg-slate-900/80 flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={Math.max(1, Math.floor(audioProgress.duration || 0))}
            step={1}
            value={Math.min(
              Math.floor(audioProgress.currentTime || 0),
              Math.max(1, Math.floor(audioProgress.duration || 0))
            )}
            onChange={(e) => onSeekAudio(parseFloat(e.target.value) || 0)}
            aria-label="Seek full-Surah Haram Taraweeh recording"
            className="w-full h-1.5 accent-amber-400 cursor-pointer"
          />
        </div>
      ) : (
        <div className="w-full bg-slate-800 h-1 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-200"
            style={{
              width: `${
                audioProgress.duration > 0
                  ? Math.min(100, (audioProgress.currentTime / audioProgress.duration) * 100)
                  : 0
              }%`,
            }}
          />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-2 flex flex-col md:flex-row md:items-center justify-between gap-2 min-w-0">
        {/* Row 1 (Left on Desktop): Active Verse Info, Qari Picker & Non-Wrapping Timer */}
        <div className="flex items-center justify-between md:justify-start gap-2.5 min-w-0 flex-1">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              {isAudioLoading ? (
                <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
              ) : isPlaying ? (
                <div className="flex items-end gap-0.5 h-3.5">
                  <span className="w-0.5 h-2 bg-emerald-400 animate-eq-1" />
                  <span className="w-0.5 h-3.5 bg-emerald-400 animate-eq-2" />
                  <span className="w-0.5 h-1.5 bg-emerald-400 animate-eq-3" />
                </div>
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h4 className="font-bold text-white text-xs sm:text-sm truncate">
                  {surahDetail.transliteration}
                </h4>
                {isFullSurahMode ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-semibold shrink-0 whitespace-nowrap">
                    Full Surah Live
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[11px] font-semibold shrink-0 whitespace-nowrap">
                    {activeAyahNumber === 0
                      ? "Bismillah"
                      : `${activeAyahNumber}/${surahDetail.totalAyahs}`}
                  </span>
                )}
                {loopingAyahNumber !== null && (
                  <button
                    onClick={onCancelLoop}
                    className="flex items-center gap-1 text-[11px] text-amber-300 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 px-2 py-0.5 rounded-md font-semibold transition shrink-0"
                    title="Cancel verse repeat loop"
                  >
                    <Repeat1 className="w-3 h-3 text-amber-400" />
                    <X className="w-3 h-3" />
                  </button>
                )}
                {isSurahAudioDownloaded && (
                  <span
                    className="hidden lg:inline-flex items-center gap-1 text-[11px] text-teal-300 bg-teal-500/15 border border-teal-500/30 px-1.5 py-0.5 rounded-md font-medium shrink-0"
                    title="Playing from local offline storage"
                  >
                    <CheckCircle2 className="w-3 h-3 text-teal-400" />
                    Offline
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-300 min-w-0 mt-0.5">
                <div className="flex items-center gap-1 bg-slate-800/90 hover:bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-700/60 min-w-0 max-w-[165px] sm:max-w-[210px]">
                  <Mic className="w-3 h-3 text-emerald-400 shrink-0" />
                  <select
                    value={selectedReciterId}
                    onChange={(e) => onChangeReciter(e.target.value)}
                    aria-label="Select Quran Reciter"
                    className="bg-transparent text-emerald-300 font-medium focus:outline-none cursor-pointer text-xs pr-4 min-w-0 w-full truncate"
                    title="Change reciter mid-recitation"
                  >
                    {RECITERS.map((r) => (
                      <option key={r.id} value={r.id} className="bg-slate-900 text-slate-200">
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="font-mono tabular-nums whitespace-nowrap text-xs text-slate-300 shrink-0">
                  {formatTime(audioProgress.currentTime)} / {formatTime(audioProgress.duration)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2 (Center + Right on Desktop): 44px Touch Transport & Speed Controls */}
        <div className="flex flex-wrap items-center justify-between md:justify-end gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={
                isFullSurahMode
                  ? () => onSeekAudio(Math.max(0, audioProgress.currentTime - 15))
                  : onPrevAyah
              }
              disabled={!isFullSurahMode && activeAyahNumber <= minAyah && surahDetail.number <= 1}
              className="min-h-11 min-w-11 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 transition flex items-center justify-center gap-0.5"
              title={isFullSurahMode ? "Rewind 15 seconds" : "Previous Verse"}
              aria-label={isFullSurahMode ? "Rewind 15 seconds" : "Previous Verse"}
            >
              <SkipBack className="w-4 h-4" />
              {isFullSurahMode && <span className="text-[10px] font-mono">15s</span>}
            </button>

            <button
              onClick={onTogglePlayPause}
              className={`min-h-11 min-w-11 rounded-full flex items-center justify-center font-bold transition shadow-lg ${
                isPlaying
                  ? "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/50"
                  : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-950/60 ring-2 ring-emerald-400/50"
              }`}
              title={
                isPlaying
                  ? "Pause Recitation"
                  : isFullSurahMode
                  ? "Play Full-Surah Haram Taraweeh"
                  : "Start Synchronized Recitation"
              }
              aria-label={isPlaying ? "Pause Recitation" : "Start Recitation"}
            >
              {isAudioLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-white" />
              ) : (
                <Play className="w-4 h-4 fill-slate-950 ml-0.5" />
              )}
            </button>

            <button
              onClick={
                isFullSurahMode
                  ? () =>
                      onSeekAudio(
                        audioProgress.duration > 0
                          ? Math.min(audioProgress.duration, audioProgress.currentTime + 15)
                          : audioProgress.currentTime + 15
                      )
                  : onNextAyah
              }
              disabled={
                !isFullSurahMode && activeAyahNumber >= surahDetail.totalAyahs && surahDetail.number >= 114
              }
              className="min-h-11 min-w-11 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 transition flex items-center justify-center gap-0.5"
              title={isFullSurahMode ? "Forward 15 seconds" : "Next Verse"}
              aria-label={isFullSurahMode ? "Forward 15 seconds" : "Next Verse"}
            >
              {isFullSurahMode && <span className="text-[10px] font-mono">15s</span>}
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleContinuousPlay}
              className={`min-h-11 px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition whitespace-nowrap ${
                isContinuousPlay
                  ? "bg-emerald-500/20 border-emerald-500/60 text-emerald-300 font-semibold"
                  : "bg-slate-800 border-slate-700 text-slate-300 hover:text-white"
              }`}
              title="Continuous Play: Automatically move to next verse"
            >
              <Repeat className={`w-3.5 h-3.5 ${isContinuousPlay ? "text-emerald-400" : ""}`} />
              <span className="text-xs font-medium">
                Auto: {isContinuousPlay ? "ON" : "OFF"}
              </span>
            </button>

            {sleepTimer && (
              <SleepTimerButton
                mode={sleepTimer.mode}
                label={sleepTimer.label}
                onStartMinutes={sleepTimer.startMinutes}
                onStartEndOfSurah={sleepTimer.startEndOfSurah}
                onStartEndOfQuran={sleepTimer.startEndOfQuran}
                onAddMinutes={sleepTimer.addMinutes}
                onCancel={sleepTimer.cancel}
                heading="Quran Sleep Timer"
              />
            )}

            {/* Compact 1-tap Speed Cycle on Mobile (<lg); Full controls on lg+ */}
            <button
              onClick={handleCycleSpeed}
              className="lg:hidden min-h-11 min-w-11 px-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-emerald-300 hover:text-white transition whitespace-nowrap"
              title="Tap to change playback speed"
              aria-label={`Playback speed ${playbackSpeed}x`}
            >
              {playbackSpeed}x
            </button>

            <button
              onClick={onToggleAutoScroll}
              className={`hidden lg:flex items-center gap-1.5 min-h-11 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition whitespace-nowrap ${
                isAutoScrollEnabled
                  ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800 border-slate-700 text-slate-300 hover:text-white"
              }`}
              title={
                isAutoScrollEnabled
                  ? "Auto-center view on reciting verse: Enabled"
                  : "Auto-center view: Disabled"
              }
            >
              {isAutoScrollEnabled ? (
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              <span>{isAutoScrollEnabled ? "Auto-Center" : "Manual"}</span>
            </button>

            <div className="hidden lg:flex items-center bg-slate-800/80 border border-slate-700/80 rounded-xl p-0.5 text-xs">
              {SPEEDS.map((speed) => (
                <button
                  key={speed}
                  onClick={() => onChangeSpeed(speed)}
                  className={`min-h-9 px-2 py-1 rounded-lg font-medium transition ${
                    playbackSpeed === speed
                      ? "bg-emerald-700 text-white font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
