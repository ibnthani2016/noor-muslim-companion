"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MediaItem } from "@/types";
import {
  formatFeedPublishedDate,
  LIVE_SCHOLAR_FEEDS_ENDPOINT,
  LIVE_SCHOLAR_FEEDS_TTL_MS,
  LiveFeedScope,
  LiveScholarFeedItem,
  loadCachedScholarFeeds,
  sanitizeLiveFeedItems,
  saveCachedScholarFeeds,
  toMediaItemFromLiveFeed,
} from "@/utils/scholarFeeds";
import { ExternalLink, Loader2, Play, Radio, RefreshCw, Tv } from "lucide-react";

interface LiveScholarFeedsProps {
  isTabActive?: boolean;
  onPlayItem: (item: MediaItem) => void;
}

const SCOPE_OPTIONS: { id: LiveFeedScope; label: string }[] = [
  { id: "nigeria", label: "NG Sunni" },
  { id: "global", label: "Global" },
  { id: "all", label: "All (10)" },
];

export const LiveScholarFeeds: React.FC<LiveScholarFeedsProps> = ({
  isTabActive = true,
  onPlayItem,
}) => {
  const [scope, setScope] = useState<LiveFeedScope>("nigeria");
  const [items, setItems] = useState<LiveScholarFeedItem[]>([]);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const fetchFeeds = useCallback(async (targetScope: LiveFeedScope, force: boolean) => {
    const cached = loadCachedScholarFeeds(targetScope);
    if (cached) {
      setItems(cached.items);
      setFetchedAt(cached.fetchedAt);
      if (!force && Date.now() - cached.fetchedAt < LIVE_SCHOLAR_FEEDS_TTL_MS && cached.items.length > 0) {
        setErrorMsg("");
        return;
      }
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setErrorMsg(
        cached && cached.items.length > 0
          ? "Offline: showing last saved uploads."
          : "Connect to the internet to check live scholar uploads."
      );
      return;
    }

    setIsLoading(true);
    setErrorMsg("");
    try {
      const limit = targetScope === "all" ? 12 : 8;
      const res = await fetch(
        `${LIVE_SCHOLAR_FEEDS_ENDPOINT}/feeds?scope=${encodeURIComponent(targetScope)}&limit=${limit}&perChannel=2`,
        { signal: AbortSignal.timeout(9000) }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { items?: unknown; channelsFailed?: unknown };
      const cleaned = sanitizeLiveFeedItems(data.items);
      const now = Date.now();
      setItems(cleaned);
      setFetchedAt(now);
      saveCachedScholarFeeds({
        scope: targetScope,
        fetchedAt: now,
        items: cleaned,
        channelsFailed: Array.isArray(data.channelsFailed)
          ? data.channelsFailed.filter((x): x is string => typeof x === "string")
          : [],
      });
    } catch {
      setErrorMsg(
        cached && cached.items.length > 0
          ? "Live feed unreachable right now; showing cached uploads."
          : "Live scholar feeds are temporarily unreachable. Curated lectures below still work."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isTabActive || !isExpanded) return;
    queueMicrotask(() => {
      void fetchFeeds(scope, false);
    });
  }, [isTabActive, isExpanded, scope, fetchFeeds]);

  const handleToggleExpand = () => {
    setIsExpanded((prev) => !prev);
  };

  return (
    <div className="rounded-3xl bg-slate-900/75 border border-emerald-500/25 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Live Official Scholar Feeds (YouTube RSS)
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            Pulls latest uploads from 10 allowlisted Nigerian &amp; global Sunni channels via Noor&apos;s Cloudflare Worker proxy (free, zero API quota).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isExpanded && (
            <button
              type="button"
              onClick={() => void fetchFeeds(scope, true)}
              disabled={isLoading}
              aria-label="Refresh live scholar feeds"
              className="min-h-9 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-700 hover:border-emerald-500/50 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition disabled:opacity-60"
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>Refresh</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleExpand}
            className={`min-h-9 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              isExpanded
                ? "bg-emerald-700 border-emerald-500 text-white"
                : "bg-emerald-500/15 border-emerald-500/35 text-emerald-200 hover:bg-emerald-500/25"
            }`}
          >
            {isExpanded ? "Hide Feeds" : "Load Live Feeds"}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {SCOPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScope(opt.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold border transition ${
                    scope === opt.id
                      ? "bg-emerald-700 border-emerald-500 text-white"
                      : "bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {fetchedAt && (
              <span className="text-[11px] text-slate-400">
                Synced {new Date(fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
          </div>

          {errorMsg && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-200">
              {errorMsg}
            </div>
          )}

          {isLoading && items.length === 0 ? (
            <div className="flex items-center gap-2 py-6 justify-center text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              <span>Fetching official YouTube RSS feeds...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-4 text-center text-xs text-slate-400">
              No feed items loaded yet. Tap Refresh to check again.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {items.map((entry) => (
                <div
                  key={entry.id}
                  className="group rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/45 overflow-hidden flex flex-col transition"
                >
                  <button
                    type="button"
                    onClick={() => onPlayItem(toMediaItemFromLiveFeed(entry))}
                    className="relative aspect-video w-full overflow-hidden bg-slate-900 text-left"
                  >
                    {!failedThumbs[entry.id] ? (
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
                      <div className="w-full h-full flex items-center justify-center bg-emerald-950/60">
                        <Tv className="w-7 h-7 text-emerald-400/50" />
                      </div>
                    )}
                    <span className="absolute inset-0 bg-black/25 flex items-center justify-center">
                      <span className="w-10 h-10 rounded-full bg-emerald-700/90 text-white flex items-center justify-center shadow-lg">
                        <Play className="w-4 h-4 fill-white ml-0.5" />
                      </span>
                    </span>
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-black/75 text-[10px] font-bold text-emerald-300 uppercase">
                      {entry.region === "nigeria" ? "NG" : "Global"}
                    </span>
                  </button>

                  <div className="p-3 flex-1 flex flex-col gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onPlayItem(toMediaItemFromLiveFeed(entry))}
                      className="text-xs font-bold text-white line-clamp-2 text-left hover:text-emerald-300 transition"
                    >
                      {entry.title}
                    </button>
                    <div className="text-[11px] text-emerald-300/90 truncate">
                      {entry.channelLabel}
                    </div>
                    <div className="mt-auto pt-1 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span className="truncate">
                        {formatFeedPublishedDate(entry.published)}
                        {entry.isMultiSpeaker ? " · Multi-speaker" : ""}
                      </span>
                      <a
                        href={entry.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${entry.title} on YouTube`}
                        className="text-slate-400 hover:text-emerald-300 shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
