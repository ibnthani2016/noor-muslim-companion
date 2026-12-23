"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { RECITERS, SURAH_LIST, getSurahAudioUrl } from "@/data/quranData";
import { QURAN_RADIO_STREAMS, QuranRadioChannel, matchQuranSurahs } from "@/data/mediaData";
import { SleepTimerButton } from "@/components/SleepTimerButton";
import type { SleepTimerController } from "@/hooks/useSleepTimer";
import {
  CheckCircle2,
  Download,
  Loader2,
  Pause,
  Play,
  Radio,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";

const QUICK_SURAH_NUMBERS: Record<string, number> = {
  "radio-kahf": 18,
  "radio-yasin": 36,
  "radio-rahman": 55,
  "radio-mulk": 67,
  "radio-baqarah": 2,
};

interface MediaQuranLibraryProps {
  selectedReciterId: string;
  onChangeReciterId: (reciterId: string) => void;
  activeRadioId: string | null;
  isRadioPlaying: boolean;
  isRadioLoading: boolean;
  cachedAudioMap: Record<string, boolean>;
  downloadingAudioMap: Record<string, boolean>;
  onTogglePlay: (channel: QuranRadioChannel, surahNumber?: number) => void;
  onToggleCache: (url: string, title: string, e: React.MouseEvent) => void;
  juz30Progress: { active: boolean; done: number; total: number };
  onDownloadJuz30: () => void;
  onCancelJuz30: () => void;
  focusRequest?: { query: string; nonce: number; mode?: "all" | "quick" } | null;
  sleepTimer?: SleepTimerController;
}

export const MediaQuranLibrary: React.FC<MediaQuranLibraryProps> = ({
  selectedReciterId,
  onChangeReciterId,
  activeRadioId,
  isRadioPlaying,
  isRadioLoading,
  cachedAudioMap,
  downloadingAudioMap,
  onTogglePlay,
  onToggleCache,
  juz30Progress,
  onDownloadJuz30,
  onCancelJuz30,
  focusRequest = null,
  sleepTimer,
}) => {
  const [viewMode, setViewMode] = useState<"quick" | "all">("quick");
  const [search, setSearch] = useState("");
  const [offlineOnly, setOfflineOnly] = useState(false);
  const sectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!focusRequest) return;
    const { query, mode = "all" } = focusRequest;
    queueMicrotask(() => {
      setViewMode(mode);
      if (mode === "all") {
        setSearch(query);
        setOfflineOnly(false);
      }
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [focusRequest]);

  const selectedReciter =
    RECITERS.find((r) => r.id === selectedReciterId) || RECITERS[0];

  const quickChannels = useMemo<QuranRadioChannel[]>(() => {
    return QURAN_RADIO_STREAMS.map((ch) => {
      const surahNum = QUICK_SURAH_NUMBERS[ch.id];
      if (!surahNum) return ch;
      return {
        ...ch,
        id: `surah-${selectedReciter.id}-${surahNum}`,
        reciter: selectedReciter.name,
        streamUrl: getSurahAudioUrl(surahNum, selectedReciter.id),
      };
    });
  }, [selectedReciter]);

  const savedCountForReciter = useMemo(() => {
    let count = 0;
    for (const s of SURAH_LIST) {
      if (cachedAudioMap[getSurahAudioUrl(s.number, selectedReciter.id)]) {
        count++;
      }
    }
    return count;
  }, [cachedAudioMap, selectedReciter.id]);

  const filteredSurahs = useMemo(() => {
    const q = search.trim();
    const base = q ? matchQuranSurahs(SURAH_LIST, q) : SURAH_LIST;
    if (!offlineOnly) return base;
    return base.filter((s) => Boolean(cachedAudioMap[getSurahAudioUrl(s.number, selectedReciter.id)]));
  }, [search, offlineOnly, cachedAudioMap, selectedReciter.id]);

  return (
    <div
      ref={sectionRef}
      className="scroll-mt-20 rounded-3xl bg-slate-900/75 border border-emerald-500/25 p-4 space-y-3.5"
    >
      {/* Header + Status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-emerald-400 shrink-0" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Direct Quran Audio Radio (Offline-Ready MP3)
          </h3>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] text-slate-400">
            {isRadioPlaying
              ? "Playing in background (tab & lock-screen ready)"
              : "Plays in background & with screen locked"}
          </span>
          {sleepTimer && (
            <SleepTimerButton
              compact
              mode={sleepTimer.mode}
              label={sleepTimer.label}
              onStartMinutes={sleepTimer.startMinutes}
              onStartEndOfSurah={sleepTimer.startEndOfSurah}
              onStartEndOfQuran={sleepTimer.startEndOfQuran}
              onAddMinutes={sleepTimer.addMinutes}
              onCancel={sleepTimer.cancel}
              heading="Quran & Radio Sleep Timer"
            />
          )}
        </div>
      </div>

      {/* Reciter Switcher + Saved Count */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <label className="flex items-center gap-2 flex-1 min-w-0 rounded-2xl bg-slate-950/75 border border-slate-800 px-3 py-2">
          <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="sr-only">Choose Quran Reciter</span>
          <select
            value={selectedReciter.id}
            onChange={(e) => onChangeReciterId(e.target.value)}
            aria-label="Choose Quran Reciter"
            className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-white focus:outline-none"
          >
            {RECITERS.map((r) => (
              <option key={r.id} value={r.id} className="bg-slate-900 text-white">
                {r.name} — {r.arabicName}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("quick")}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
              viewMode === "quick"
                ? "bg-emerald-700 border-emerald-500 text-white"
                : "bg-slate-950/60 border-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            Quick Picks (5)
          </button>
          <button
            type="button"
            onClick={() => setViewMode("all")}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
              viewMode === "all"
                ? "bg-emerald-700 border-emerald-500 text-white"
                : "bg-slate-950/60 border-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            All 114 ({savedCountForReciter} saved)
          </button>
        </div>
      </div>

      {/* Mode 1: Quick Picks Horizontal Strip */}
      {viewMode === "quick" ? (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {quickChannels.map((ch) => {
            const surahNum = QUICK_SURAH_NUMBERS[
              QURAN_RADIO_STREAMS.find((q) => q.title === ch.title)?.id || ""
            ];
            const isCurrent = activeRadioId === ch.id;
            const playingThis = isCurrent && isRadioPlaying;
            const isCached = Boolean(cachedAudioMap[ch.streamUrl]);
            const isDownloading = Boolean(downloadingAudioMap[ch.streamUrl]);
            return (
              <div
                key={ch.id}
                onClick={() => onTogglePlay(ch, surahNum)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onTogglePlay(ch, surahNum);
                  }
                }}
                className={`shrink-0 min-w-[235px] p-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                  playingThis
                    ? "bg-emerald-950/80 border-emerald-400 ring-1 ring-emerald-500/40"
                    : "bg-slate-950/70 border-slate-800 hover:border-emerald-500/40"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-white truncate">{ch.title}</span>
                    {isCached && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-300 uppercase shrink-0">
                        Offline
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{ch.reciter}</div>
                  <div className="font-arabic text-xs text-emerald-300">{ch.arabicTitle}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => onToggleCache(ch.streamUrl, ch.title, e)}
                    disabled={isDownloading}
                    title={isCached ? "Remove offline copy" : "Save MP3 offline"}
                    aria-label={isCached ? `Remove offline ${ch.title}` : `Download ${ch.title} offline`}
                    className={`w-8 h-8 rounded-full flex items-center justify-center border transition ${
                      isCached
                        ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:bg-rose-500/20 hover:text-rose-300"
                        : "bg-slate-900 border-slate-700 text-slate-300 hover:text-emerald-300 hover:border-emerald-500/40"
                    }`}
                  >
                    {isDownloading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isCached ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      playingThis ? "bg-rose-600 text-white" : "bg-emerald-700 text-white"
                    }`}
                  >
                    {isCurrent && isRadioLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : playingThis ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Mode 2: Full 114-Surah Offline-Ready MP3 Library */
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Surah # or name..."
                aria-label="Search full Quran MP3 library"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 pl-8 pr-8 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear Surah search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOfflineOnly((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                offlineOnly
                  ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                  : "bg-slate-950 border-slate-800 text-slate-300 hover:text-white"
              }`}
            >
              Offline Only ({savedCountForReciter})
            </button>

            {juz30Progress.active ? (
              <button
                type="button"
                onClick={onCancelJuz30}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-rose-950/70 border border-rose-500/40 text-rose-200 flex items-center gap-1.5"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>
                  Juz 30 {juz30Progress.done}/{juz30Progress.total} · Cancel
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onDownloadJuz30}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-950 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/60 flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save Juz 30</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto pr-1 space-y-1.5">
            {filteredSurahs.length === 0 ? (
              <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-4 text-xs text-slate-400 text-center">
                {offlineOnly
                  ? `No surahs downloaded yet for ${selectedReciter.name}. Tap the download button on any surah to save it offline.`
                  : "No surahs match your search."}
              </div>
            ) : (
              filteredSurahs.map((surah) => {
                const url = getSurahAudioUrl(surah.number, selectedReciter.id);
                const id = `surah-${selectedReciter.id}-${surah.number}`;
                const isCurrent = activeRadioId === id;
                const playingThis = isCurrent && isRadioPlaying;
                const isCached = Boolean(cachedAudioMap[url]);
                const isDownloading = Boolean(downloadingAudioMap[url]);
                const channel: QuranRadioChannel = {
                  id,
                  title: `${surah.number}. Surah ${surah.transliteration}`,
                  reciter: selectedReciter.name,
                  arabicTitle: surah.name,
                  streamUrl: url,
                  badge: "Full Surah MP3",
                };

                return (
                  <div
                    key={surah.number}
                    className={`rounded-2xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition ${
                      playingThis
                        ? "bg-emerald-950/75 border-emerald-400"
                        : "bg-slate-950/65 border-slate-800/90 hover:border-emerald-500/35"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onTogglePlay(channel, surah.number)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                    >
                      <span className="shrink-0 w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-bold flex items-center justify-center">
                        {surah.number}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-white truncate">
                            {surah.transliteration}
                          </span>
                          {isCached && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-300 uppercase shrink-0">
                              Saved
                            </span>
                          )}
                        </span>
                        <span className="block text-[11px] text-slate-400 truncate">
                          {surah.translation} · {surah.totalAyahs} ayahs
                        </span>
                      </span>
                      <span className="hidden sm:inline font-arabic text-sm text-emerald-300 shrink-0">
                        {surah.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => onToggleCache(url, channel.title, e)}
                        disabled={isDownloading}
                        title={isCached ? "Delete offline MP3" : "Save full Surah MP3 offline"}
                        aria-label={
                          isCached
                            ? `Delete offline ${channel.title}`
                            : `Download ${channel.title} offline`
                        }
                        className={`w-8 h-8 rounded-full flex items-center justify-center border transition ${
                          isCached
                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-rose-500/20 hover:text-rose-300"
                            : "bg-slate-900 border-slate-700 text-slate-300 hover:text-emerald-300 hover:border-emerald-500/40"
                        }`}
                      >
                        {isDownloading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : isCached ? (
                          <Trash2 className="w-3.5 h-3.5" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onTogglePlay(channel, surah.number)}
                        aria-label={playingThis ? `Pause ${channel.title}` : `Play ${channel.title}`}
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                          playingThis ? "bg-rose-600 text-white" : "bg-emerald-700 text-white"
                        }`}
                      >
                        {isCurrent && isRadioLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : playingThis ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
