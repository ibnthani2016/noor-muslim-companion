import type { MediaCategory, MediaItem } from "@/types";

export const LIVE_SCHOLAR_FEEDS_ENDPOINT =
  "https://noor-scholar-feeds.ibnthani2018.workers.dev";
export const LIVE_SCHOLAR_FEEDS_CACHE_KEY = "noor_live_scholar_feeds_v1";
export const LIVE_SCHOLAR_FEEDS_TTL_MS = 15 * 60 * 1000;

export type LiveFeedScope = "nigeria" | "global" | "all";

export interface LiveScholarFeedItem {
  id: string;
  videoId: string;
  title: string;
  author: string;
  channelId: string;
  channelSlug: string;
  channelLabel: string;
  speaker: string;
  region: "nigeria" | "global";
  badge: string;
  category: "tafseer" | "lectures" | "kids";
  isMultiSpeaker: boolean;
  published: string;
  thumbnailUrl: string;
  watchUrl: string;
}

export interface LiveScholarFeedCache {
  scope: LiveFeedScope;
  fetchedAt: number;
  items: LiveScholarFeedItem[];
  channelsFailed?: string[];
}

const VALID_YT_ID = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Converts a verified live RSS item from the Cloudflare Worker into a Noor MediaItem.
 */
export function toMediaItemFromLiveFeed(entry: LiveScholarFeedItem): MediaItem {
  const safeCategory: Exclude<MediaCategory, "all"> =
    entry.category === "tafseer" || entry.category === "kids" ? entry.category : "lectures";
  return {
    id: entry.id,
    title: entry.title,
    speakerOrArtist: entry.isMultiSpeaker
      ? `${entry.channelLabel} (${entry.speaker})`
      : entry.speaker,
    category: safeCategory,
    duration: `Live RSS • ${entry.badge}`,
    youtubeId: entry.videoId,
    thumbnailUrl: `https://i.ytimg.com/vi/${entry.videoId}/hqdefault.jpg`,
    description: `Latest upload from ${entry.channelLabel} (published ${formatFeedPublishedDate(
      entry.published
    )}). Served from official YouTube channel RSS via Noor's allowlisted Cloudflare Worker proxy.`,
    seriesName: entry.region === "nigeria" ? "Live NG Sunni Feeds" : "Live Global Sunni Feeds",
  };
}

/**
 * Validates and sanitizes raw feed entries returned from the Worker or localStorage cache.
 */
export function sanitizeLiveFeedItems(raw: unknown): LiveScholarFeedItem[] {
  if (!Array.isArray(raw)) return [];
  const out: LiveScholarFeedItem[] = [];
  const seen = new Set<string>();
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const videoId = typeof rec.videoId === "string" ? rec.videoId.trim() : "";
    const title = typeof rec.title === "string" ? rec.title.trim() : "";
    const published = typeof rec.published === "string" ? rec.published.trim() : "";
    if (!VALID_YT_ID.test(videoId) || !title || !published || Number.isNaN(Date.parse(published))) {
      continue;
    }
    const id = typeof rec.id === "string" && rec.id.trim() ? rec.id.trim() : `rss-${videoId}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const region: "nigeria" | "global" = rec.region === "global" ? "global" : "nigeria";
    const category: "tafseer" | "lectures" | "kids" =
      rec.category === "tafseer" || rec.category === "kids" ? rec.category : "lectures";

    out.push({
      id,
      videoId,
      title,
      author: typeof rec.author === "string" ? rec.author.trim() : "",
      channelId: typeof rec.channelId === "string" ? rec.channelId.trim() : "",
      channelSlug: typeof rec.channelSlug === "string" ? rec.channelSlug.trim() : "",
      channelLabel: typeof rec.channelLabel === "string" ? rec.channelLabel.trim() : "Approved Channel",
      speaker: typeof rec.speaker === "string" ? rec.speaker.trim() : "Approved Scholar",
      region,
      badge: typeof rec.badge === "string" ? rec.badge.trim() : "Lecture",
      category,
      isMultiSpeaker: Boolean(rec.isMultiSpeaker),
      published,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    });
  }
  return out;
}

export function formatFeedPublishedDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  try {
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(ts));
  } catch {
    return iso.slice(0, 10);
  }
}

export function loadCachedScholarFeeds(scope: LiveFeedScope): LiveScholarFeedCache | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${LIVE_SCHOLAR_FEEDS_CACHE_KEY}_${scope}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LiveScholarFeedCache>;
    if (typeof parsed.fetchedAt !== "number" || !Array.isArray(parsed.items)) return null;
    return {
      scope,
      fetchedAt: parsed.fetchedAt,
      items: sanitizeLiveFeedItems(parsed.items),
      channelsFailed: Array.isArray(parsed.channelsFailed)
        ? parsed.channelsFailed.filter((x): x is string => typeof x === "string")
        : [],
    };
  } catch {
    return null;
  }
}

export function saveCachedScholarFeeds(cache: LiveScholarFeedCache): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      `${LIVE_SCHOLAR_FEEDS_CACHE_KEY}_${cache.scope}`,
      JSON.stringify(cache)
    );
  } catch {
    // Ignore storage quota failures
  }
}
