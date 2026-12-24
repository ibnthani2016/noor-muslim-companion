"use client";

import React, { useState } from "react";
import { MediaItem } from "@/types";
import { ScopedPlatformSearchLink } from "@/data/mediaData";
import {
  formatFeedPublishedDate,
  ScholarSearchSourcesStatus,
  SearchPlayableMediaItem,
  toMediaItemFromSearchResult,
} from "@/utils/scholarFeeds";
import {
  BookmarkPlus,
  Check,
  ExternalLink,
  Headphones,
  Loader2,
  Play,
  Sparkles,
  Tv,
  X,
} from "lucide-react";

interface ScholarSearchResultsProps {
  activeQuery: string;
  items: SearchPlayableMediaItem[];
  isLoading: boolean;
  loadingStage?: string;
  errorMsg: string;
  sourcesStatus: ScholarSearchSourcesStatus | null;
  savedMediaKeys: Set<string>;
  platformLinks?: ScopedPlatformSearchLink[];
  onPlayItem: (item: MediaItem) => void;
  onSaveItem: (entry: SearchPlayableMediaItem) => void;
  onRetry: () => void;
  onClear: () => void;
}

export const ScholarSearchResults: React.FC<ScholarSearchResultsProps> = ({
  activeQuery,
  items,
  isLoading,
  loadingStage,
  errorMsg,
  sourcesStatus,
  savedMediaKeys,
  platformLinks = [],
  onPlayItem,
  onSaveItem,
  onRetry,
  onClear,
}) => {
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [showExternalLinks, setShowExternalLinks] = useState<boolean>(false);

  if (!activeQuery && !isLoading && items.length === 0 && !errorMsg) {
    return null;
  }

  const videoCount = items.filter(
    (i) => i.kind === "youtube" || i.kind === "archive-video" || i.kind === "dailymotion"
  ).length;
  const audioCount = items.filter((i) => i.kind === "podcast" || i.kind === "archive").length;
  const failedSources = sourcesStatus
    ? Object.entries(sourcesStatus)
        .filter(([, st]) => st === "error")
        .map(([name]) => name)
    : [];

  return (
    <div
      data-testid="scholar-playable-results"
      className="scroll-mt-20 rounded-3xl bg-slate-900/85 border border-emerald-500/35 p-4 space-y-3 shadow-xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">
              Playable Lectures for &ldquo;{activeQuery}&rdquo;
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            {isLoading
              ? "Searching official YouTube RSS, Apple Podcasts MP3, Internet Archive MP3/MP4, and Dailymotion..."
              : items.length > 0
              ? `${items.length} in-app playable result${items.length === 1 ? "" : "s"} (${videoCount} video, ${audioCount} direct MP3 audio supporting locked-screen playback and offline download).`
              : "Direct in-app search across YouTube Official RSS, Apple Podcasts, Internet Archive audio/video, and Dailymotion."}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isLoading && (
            <button
              type="button"
              onClick={onRetry}
              className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-emerald-200 border border-slate-700 transition"
            >
              Refresh
            </button>
          )}
          <button
            type="button"
            onClick={onClear}
            aria-label="Close playable scholar search results"
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {failedSources.length > 0 && !isLoading && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-[11px] text-amber-200">
          Partial result: {failedSources.join(", ")} did not respond in time.
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {isLoading && items.length > 0 && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 flex items-center gap-2 text-[11px] text-emerald-200">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400 shrink-0" />
          <span>{loadingStage || "Checking remaining scholar media sources..."}</span>
        </div>
      )}

      {isLoading && items.length === 0 ? (
        <div className="py-7 flex flex-col items-center justify-center gap-3 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
            <span>{loadingStage || `Finding playable lectures for ${activeQuery}...`}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-slate-400">
            <span className="px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800">Apple Podcasts MP3</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800">YouTube Official RSS</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800">Archive MP3 / MP4</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800">Dailymotion</span>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="py-6 text-center space-y-2 text-xs text-slate-400">
          <p>
            No direct playable lectures matched &ldquo;{activeQuery}&rdquo; right now. Try a shorter name (for example &ldquo;Sani Umar&rdquo;, &ldquo;Mufti Menk&rdquo;, or &ldquo;Jafar&rdquo;), or use the platform links above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((entry) => {
            const mediaKey =
              entry.youtubeId || entry.embedUrl || entry.videoUrl || entry.audioUrl || entry.id;
            const isSaved = savedMediaKeys.has(mediaKey);
            const isVideo =
              entry.kind === "youtube" ||
              entry.kind === "archive-video" ||
              entry.kind === "dailymotion";
            return (
              <div
                key={entry.id}
                className="group rounded-2xl bg-slate-950/85 border border-slate-800 hover:border-emerald-500/45 overflow-hidden flex flex-col transition"
              >
                <button
                  type="button"
                  onClick={() => onPlayItem(toMediaItemFromSearchResult(entry))}
                  className="relative h-28 w-full overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 text-left"
                >
                  {entry.thumbnailUrl && !failedThumbs[entry.id] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={entry.thumbnailUrl}
                      alt={entry.title}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedThumbs((prev) => ({ ...prev, [entry.id]: true }))
                      }
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-emerald-300/75">
                      {isVideo ? (
                        <Tv className="w-7 h-7" />
                      ) : (
                        <Headphones className="w-7 h-7" />
                      )}
                      <span className="text-[10px] font-semibold uppercase tracking-wide">
                        {isVideo ? "In-App Video" : "Direct Audio MP3"}
                      </span>
                    </div>
                  )}
                  <span className="absolute inset-0 bg-black/25 flex items-center justify-center">
                    <span className="w-10 h-10 rounded-full bg-emerald-700/90 text-white flex items-center justify-center shadow-lg">
                      <Play className="w-4 h-4 fill-white ml-0.5" />
                    </span>
                  </span>
                  <span
                    className={`absolute top-2 left-2 px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase ${
                      entry.kind === "youtube"
                        ? "bg-rose-950/90 border border-rose-500/40 text-rose-200"
                        : entry.kind === "dailymotion"
                        ? "bg-sky-950/90 border border-sky-500/40 text-sky-200"
                        : entry.kind === "archive-video"
                        ? "bg-indigo-950/90 border border-indigo-500/40 text-indigo-200"
                        : entry.kind === "archive"
                        ? "bg-amber-950/90 border border-amber-500/40 text-amber-200"
                        : "bg-emerald-950/90 border border-emerald-500/40 text-emerald-200"
                    }`}
                  >
                    {entry.sourceLabel}
                  </span>
                </button>

                <div className="p-3 flex-1 flex flex-col gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onPlayItem(toMediaItemFromSearchResult(entry))}
                    className="text-xs font-bold text-white line-clamp-2 text-left hover:text-emerald-300 transition"
                  >
                    {entry.title}
                  </button>
                  <div className="text-[11px] text-emerald-300/90 truncate">
                    {entry.speaker}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {entry.duration}
                    {entry.published ? ` • ${formatFeedPublishedDate(entry.published)}` : ""}
                  </div>

                  <div className="mt-auto pt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPlayItem(toMediaItemFromSearchResult(entry))}
                      className="flex-1 min-h-8 px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition"
                    >
                      <Play className="w-3 h-3 fill-white" />
                      <span>Play</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={() => onSaveItem(entry)}
                      aria-label={isSaved ? `Saved ${entry.title}` : `Save ${entry.title} to My Library`}
                      className={`min-h-8 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1 transition ${
                        isSaved
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 cursor-default"
                          : "bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200"
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-3 h-3" />
                          <span>Save</span>
                        </>
                      )}
                    </button>
                    {entry.watchUrl && (
                      <a
                        href={entry.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open source for ${entry.title}`}
                        className="min-h-8 min-w-8 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-emerald-300 flex items-center justify-center transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {platformLinks.length > 0 && (
        <div className="pt-2 border-t border-white/[0.06] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              Need TikTok, Facebook, Mixlr, Instagram, Telegram, or Spotify? Paste any single post/channel link in <strong>+ Add</strong> to play inside Noor, or open external search:
            </span>
            <button
              type="button"
              onClick={() => setShowExternalLinks((prev) => !prev)}
              className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 transition shrink-0"
            >
              {showExternalLinks ? "Hide External Links" : `External Sites (${platformLinks.length})`}
            </button>
          </div>
          {showExternalLinks && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {platformLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/90 hover:bg-emerald-950/60 border border-slate-700 hover:border-emerald-500/45 text-[11px] text-emerald-200 font-semibold transition"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span>{link.label}</span>
                  </a>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">
                TikTok, Facebook, Instagram, Mixlr, X, Telegram, Audiomack, SoundCloud, and Spotify do not provide open zero-key search APIs that return playable streams without bypassing login or anti-bot protections.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
