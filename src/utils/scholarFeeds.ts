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

export type SearchMediaKind =
  | "youtube"
  | "podcast"
  | "archive"
  | "archive-video"
  | "dailymotion";

export interface SearchPlayableMediaItem {
  id: string;
  kind: SearchMediaKind;
  title: string;
  speaker: string;
  sourceLabel: string;
  duration: string;
  published: string;
  youtubeId?: string;
  embedUrl?: string;
  videoUrl?: string;
  audioUrl?: string;
  thumbnailUrl: string;
  watchUrl: string;
  description: string;
  category: "tafseer" | "lectures" | "kids";
}

export interface ScholarSearchSourcesStatus {
  youtube: "ok" | "error";
  podcasts: "ok" | "error";
  archive: "ok" | "error";
  archiveVideo: "ok" | "error";
  dailymotion: "ok" | "error";
}

export interface ScholarSearchResponse {
  query: string;
  fetchedAt: number;
  items: SearchPlayableMediaItem[];
  sourcesStatus: ScholarSearchSourcesStatus;
}

const VALID_HTTPS_PREFIX = "https://";
const ALLOWED_EMBED_HOSTS = new Set([
  "www.dailymotion.com",
  "www.youtube-nocookie.com",
  "www.tiktok.com",
  "www.facebook.com",
  "w.soundcloud.com",
  "mixlr.com",
]);

function isSafeHttps(url: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith(VALID_HTTPS_PREFIX)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function isSafeEmbedUrl(url: unknown): url is string {
  if (!isSafeHttps(url)) return false;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_EMBED_HOSTS.has(host) || host.endsWith(".mixlr.com");
  } catch {
    return false;
  }
}

export interface ParsedPlayableLink {
  kind: "youtube" | "dailymotion" | "tiktok" | "facebook" | "mixlr" | "soundcloud" | "video" | "audio";
  label: string;
  youtubeId?: string;
  embedUrl?: string;
  videoUrl?: string;
  audioUrl?: string;
  thumbnailUrl?: string;
}

/**
 * Extracts an official in-app playable embed or direct stream URL from a user-pasted
 * YouTube, Dailymotion, TikTok, Facebook, Mixlr, SoundCloud, or direct MP3/MP4 link.
 */
export function parsePlayableMediaLink(rawInput: string): ParsedPlayableLink | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const bareYt = trimmed.match(/^[a-zA-Z0-9_-]{11}$/);
  if (bareYt) {
    return {
      kind: "youtube",
      label: "YouTube",
      youtubeId: trimmed,
      thumbnailUrl: `https://i.ytimg.com/vi/${trimmed}/hqdefault.jpg`,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  // Reject credential-embedded URLs (https://user:pass@host/…) — they have no
  // legitimate use here and can mask phishing or leak secrets into embeds.
  if (parsed.username || parsed.password) return null;
  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname;

  // YouTube
  if (host === "youtu.be" || host === "youtube.com" || host.endsWith(".youtube.com")) {
    let vid = "";
    if (host === "youtu.be") {
      vid = pathname.slice(1).split("/")[0] || "";
    } else if (pathname.startsWith("/shorts/") || pathname.startsWith("/embed/") || pathname.startsWith("/live/")) {
      vid = pathname.split("/")[2] || "";
    } else {
      vid = parsed.searchParams.get("v") || "";
    }
    if (VALID_YT_ID.test(vid)) {
      return {
        kind: "youtube",
        label: "YouTube",
        youtubeId: vid,
        thumbnailUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      };
    }
  }

  // Dailymotion
  if (host === "dai.ly" || host === "dailymotion.com" || host.endsWith(".dailymotion.com")) {
    const dmMatch =
      host === "dai.ly"
        ? pathname.match(/^\/([a-zA-Z0-9]{5,12})/)
        : pathname.match(/\/video\/([a-zA-Z0-9]{5,12})/);
    if (dmMatch) {
      return {
        kind: "dailymotion",
        label: "Dailymotion",
        embedUrl: `https://www.dailymotion.com/embed/video/${dmMatch[1]}`,
      };
    }
  }

  // TikTok video post URL
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    const ttMatch = pathname.match(/\/video\/(\d{6,25})/);
    if (ttMatch) {
      return {
        kind: "tiktok",
        label: "TikTok",
        embedUrl: `https://www.tiktok.com/embed/v2/${ttMatch[1]}`,
      };
    }
  }

  // Facebook video / reel / watch URL
  if (host === "fb.watch" || host === "facebook.com" || host.endsWith(".facebook.com")) {
    const isFbVideo =
      host === "fb.watch" ||
      /\/videos\/|\/reel\/|\/watch/.test(pathname) ||
      parsed.searchParams.has("v");
    if (isFbVideo) {
      return {
        kind: "facebook",
        label: "Facebook",
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
          trimmed
        )}&show_text=false`,
      };
    }
  }

  // Mixlr live/channel URL
  if (host.endsWith(".mixlr.com") && host !== "www.mixlr.com") {
    const base = `https://${host}`;
    return {
      kind: "mixlr",
      label: "Mixlr",
      embedUrl: `${base}/embed`,
    };
  }
  if (host === "mixlr.com" || host === "www.mixlr.com") {
    const slug = pathname.split("/").filter(Boolean)[0] || "";
    if (/^[a-zA-Z0-9_-]{2,64}$/.test(slug) && !["search", "explore", "login", "signup"].includes(slug)) {
      return {
        kind: "mixlr",
        label: "Mixlr",
        embedUrl: `https://mixlr.com/users/${encodeURIComponent(slug)}/embed`,
      };
    }
  }

  // SoundCloud track/set URL
  if (host === "soundcloud.com" || host === "www.soundcloud.com" || host === "m.soundcloud.com") {
    const parts = pathname.split("/").filter(Boolean);
    if (parts.length >= 2) {
      return {
        kind: "soundcloud",
        label: "SoundCloud",
        embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(
          trimmed
        )}&color=%2310b981&auto_play=true`,
      };
    }
  }

  // Direct MP4/WebM video file
  if (/\.(mp4|webm|m4v)(\?.*)?$/i.test(pathname)) {
    return {
      kind: "video",
      label: "Direct Video",
      videoUrl: trimmed,
    };
  }

  // Direct audio stream
  if (/\.(mp3|m4a|ogg|aac|wav|opus)(\?.*)?$/i.test(pathname)) {
    return {
      kind: "audio",
      label: "Direct Audio",
      audioUrl: trimmed,
    };
  }

  return null;
}

export function sanitizeSearchPlayableItems(raw: unknown): SearchPlayableMediaItem[] {
  if (!Array.isArray(raw)) return [];
  const out: SearchPlayableMediaItem[] = [];
  const seen = new Set<string>();
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const title = typeof rec.title === "string" ? rec.title.trim() : "";
    if (!title) continue;
    const kind: SearchMediaKind =
      rec.kind === "youtube" ||
      rec.kind === "podcast" ||
      rec.kind === "archive" ||
      rec.kind === "archive-video" ||
      rec.kind === "dailymotion"
        ? rec.kind
        : "podcast";
    const youtubeId =
      typeof rec.youtubeId === "string" && VALID_YT_ID.test(rec.youtubeId.trim())
        ? rec.youtubeId.trim()
        : undefined;
    const embedUrl = isSafeEmbedUrl(rec.embedUrl) ? rec.embedUrl.trim() : undefined;
    const videoUrl = isSafeHttps(rec.videoUrl) ? rec.videoUrl.trim() : undefined;
    const audioUrl = isSafeHttps(rec.audioUrl) ? rec.audioUrl.trim() : undefined;

    if (kind === "youtube" && !youtubeId) continue;
    if (kind === "dailymotion" && !embedUrl) continue;
    if (kind === "archive-video" && !videoUrl) continue;
    if ((kind === "podcast" || kind === "archive") && !audioUrl) continue;

    const dedupeKey = youtubeId || embedUrl || videoUrl || audioUrl || "";
    if (!dedupeKey || seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const category: "tafseer" | "lectures" | "kids" =
      rec.category === "tafseer" || rec.category === "kids" ? rec.category : "lectures";
    const watchUrl = isSafeHttps(rec.watchUrl)
      ? rec.watchUrl.trim()
      : youtubeId
      ? `https://www.youtube.com/watch?v=${youtubeId}`
      : videoUrl || audioUrl || embedUrl || "";

    out.push({
      id: typeof rec.id === "string" && rec.id.trim() ? rec.id.trim() : `srch-${seen.size}`,
      kind,
      title,
      speaker: typeof rec.speaker === "string" && rec.speaker.trim() ? rec.speaker.trim() : "Sunni Scholar",
      sourceLabel:
        typeof rec.sourceLabel === "string" && rec.sourceLabel.trim()
          ? rec.sourceLabel.trim()
          : kind === "youtube"
          ? "YouTube Official"
          : kind === "dailymotion"
          ? "Dailymotion"
          : kind === "archive-video"
          ? "Archive Video"
          : kind === "archive"
          ? "Archive MP3"
          : "Podcast MP3",
      duration: typeof rec.duration === "string" && rec.duration.trim() ? rec.duration.trim() : "Media",
      published: typeof rec.published === "string" ? rec.published.trim() : "",
      youtubeId,
      embedUrl,
      videoUrl,
      audioUrl,
      thumbnailUrl: isSafeHttps(rec.thumbnailUrl)
        ? rec.thumbnailUrl.trim()
        : youtubeId
        ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
        : "",
      watchUrl,
      description:
        typeof rec.description === "string" && rec.description.trim()
          ? rec.description.trim()
          : "Playable scholar lecture discovered via Noor search.",
      category,
    });
  }
  return out;
}

export function toMediaItemFromSearchResult(
  entry: SearchPlayableMediaItem,
  markCustom: boolean = false
): MediaItem {
  const safeCategory: Exclude<MediaCategory, "all"> =
    entry.category === "tafseer" || entry.category === "kids" ? entry.category : "lectures";
  return {
    id: markCustom ? `custom-srch-${Date.now()}-${entry.id}` : entry.id,
    title: entry.title,
    speakerOrArtist: entry.speaker,
    category: safeCategory,
    duration: entry.duration,
    youtubeId: entry.youtubeId,
    embedUrl: entry.embedUrl,
    videoUrl: entry.videoUrl,
    audioUrl: entry.audioUrl,
    thumbnailUrl: entry.thumbnailUrl,
    description: entry.description,
    seriesName:
      entry.kind === "youtube"
        ? "Official YouTube Search"
        : entry.kind === "dailymotion"
        ? "Dailymotion Video"
        : entry.kind === "archive-video"
        ? "Internet Archive Video"
        : entry.kind === "archive"
        ? "Internet Archive Audio"
        : "Islamic Podcast Audio",
    isCustom: markCustom || undefined,
  };
}

const sessionSearchCache = new Map<string, ScholarSearchResponse>();

const SCHOLAR_STOP_WORDS = new Set([
  "sheikh",
  "shaikh",
  "shaykh",
  "prof",
  "professor",
  "dr",
  "doctor",
  "imam",
  "mufti",
  "ustadh",
  "ustaz",
  "mallam",
  "malam",
  "alhaji",
  "al",
  "bin",
  "ibn",
  "abu",
  "umm",
  "tv",
  "official",
  "lecture",
  "lectures",
  "archive",
  "and",
  "the",
  "of",
  "for",
  "da",
]);

const ISLAMIC_PODCAST_KEYWORDS = [
  "islam",
  "islamic",
  "muslim",
  "quran",
  "qur'an",
  "quraan",
  "tafsir",
  "tafsirin",
  "tafseer",
  "hadith",
  "hadeeth",
  "sunnah",
  "sunna",
  "surah",
  "sura",
  "fiqh",
  "aqeedah",
  "aqidah",
  "tawheed",
  "tawhid",
  "khutbah",
  "khutba",
  "jummah",
  "jumuah",
  "waazi",
  "wa'azi",
  "dawah",
  "da'wah",
  "da'awah",
  "masjid",
  "mosque",
  "ramadan",
  "seerah",
  "sirah",
  "salah",
  "salat",
  "zakat",
  "hajj",
  "hisnul",
  "adhkar",
  "dua",
  "allah",
  "prophet",
  "muhammad",
  "sahaba",
  "fatawa",
  "fatwa",
  "fatawowin",
  "salaf",
  "sheikh",
  "shaikh",
  "shaykh",
  "mufti",
  "imam",
  "ustadh",
  "ustaz",
  "mallam",
  "malaman",
  "karatu",
  "karatun",
  "karatukan",
  "halal",
  "الدعوة",
  "الإسلامية",
  "تفسير",
  "حديث",
  "سنة",
  "القرآن",
  "خطبة",
  "محاضرة",
];

const BLOCKED_PODCAST_NOISE = [
  "music video",
  "official audio",
  "lyrics",
  "instrumental",
  "rapper",
  "hip hop",
  "afrobeat",
  "remix",
];

function extractScholarTokens(query: string): string[] {
  const cleaned = query
    .toLowerCase()
    .replace(/['’`\-_./()]+/g, " ")
    .replace(/[^a-z0-9\u0600-\u06ff\s]/gi, " ")
    .trim();
  const raw = cleaned.split(/\s+/).filter((t) => t.length >= 2);
  const meaningful = raw.filter((t) => !SCHOLAR_STOP_WORDS.has(t) && t.length >= 3);
  return Array.from(new Set(meaningful.length > 0 ? meaningful : raw));
}

function formatMsDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "Audio";
  const totalSec = Math.round(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, "0")}m`;
  if (mins > 0) return `${mins}m`;
  return `${totalSec}s`;
}

export function parseItunesPodcastSearchResults(
  rawJson: unknown,
  query: string,
  limit: number = 10
): SearchPlayableMediaItem[] {
  if (!rawJson || typeof rawJson !== "object") return [];
  const results = (rawJson as { results?: unknown }).results;
  if (!Array.isArray(results)) return [];

  const tokens = extractScholarTokens(query);
  const out: SearchPlayableMediaItem[] = [];
  const seen = new Set<string>();

  for (const row of results) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const episodeUrl = typeof rec.episodeUrl === "string" ? rec.episodeUrl.trim() : "";
    if (!isSafeHttps(episodeUrl) || seen.has(episodeUrl)) continue;

    const title = typeof rec.trackName === "string" ? rec.trackName.trim() : "";
    const collection = typeof rec.collectionName === "string" ? rec.collectionName.trim() : "";
    const artist = typeof rec.artistName === "string" ? rec.artistName.trim() : "";
    const description =
      typeof rec.description === "string"
        ? rec.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 260)
        : "";
    if (!title) continue;

    const genresRaw = Array.isArray(rec.genres) ? rec.genres : [];
    const genres = genresRaw
      .map((g) =>
        typeof g === "string"
          ? g
          : g && typeof g === "object" && "name" in g
          ? String((g as { name?: unknown }).name || "")
          : ""
      )
      .filter(Boolean);

    const lowerAll = `${collection} ${artist} ${title} ${description}`.toLowerCase();
    if (BLOCKED_PODCAST_NOISE.some((n) => lowerAll.includes(n))) continue;
    const isIslamic =
      genres.some((g) => /islam|religion|spirituality/i.test(g)) ||
      ISLAMIC_PODCAST_KEYWORDS.some((kw) => lowerAll.includes(kw));
    if (!isIslamic) continue;

    const lowerHead = `${collection} ${artist} ${title}`.toLowerCase().replace(/['’`\-_./()]+/g, " ");
    if (tokens.length > 0 && !tokens.some((t) => lowerHead.includes(t))) continue;

    seen.add(episodeUrl);
    const ms = typeof rec.trackTimeMillis === "number" ? rec.trackTimeMillis : 0;
    const thumbRaw =
      typeof rec.artworkUrl600 === "string"
        ? rec.artworkUrl600
        : typeof rec.artworkUrl160 === "string"
        ? rec.artworkUrl160
        : "";
    const category: "tafseer" | "lectures" | "kids" = /tafsir|tafseer|surah/i.test(
      `${collection} ${title}`
    )
      ? "tafseer"
      : /kids|children|cartoon/i.test(`${collection} ${title}`)
      ? "kids"
      : "lectures";

    out.push({
      id: `pod-${typeof rec.trackId === "number" || typeof rec.trackId === "string" ? rec.trackId : seen.size}`,
      kind: "podcast",
      title,
      speaker: collection || artist || "Islamic Podcast",
      sourceLabel: "Podcast MP3",
      duration: formatMsDuration(ms),
      published: typeof rec.releaseDate === "string" ? rec.releaseDate : "",
      audioUrl: episodeUrl,
      thumbnailUrl: isSafeHttps(thumbRaw) ? thumbRaw : "",
      watchUrl: isSafeHttps(rec.trackViewUrl) ? rec.trackViewUrl.trim() : episodeUrl,
      description:
        description ||
        `Direct podcast audio from ${collection || "Apple Podcasts index"}. Supports locked-screen playback and offline download.`,
      category,
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function fetchItunesPodcastsDirect(
  query: string,
  limit: number = 8
): Promise<SearchPlayableMediaItem[]> {
  const res = await fetch(
    `https://itunes.apple.com/search?media=podcast&entity=podcastEpisode&limit=16&term=${encodeURIComponent(
      query
    )}`,
    { signal: AbortSignal.timeout(5500) }
  );
  if (!res.ok) throw new Error(`iTunes HTTP ${res.status}`);
  const data = await res.json();
  return parseItunesPodcastSearchResults(data, query, limit);
}

export async function searchPlayableScholarMedia(
  rawQuery: string,
  limit: number = 18,
  onProgress?: (partial: { items: SearchPlayableMediaItem[]; stageLabel: string }) => void
): Promise<ScholarSearchResponse> {
  const query = rawQuery.trim();
  const key = `${query.toLowerCase()}::${limit}`;
  const cached = sessionSearchCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < LIVE_SCHOLAR_FEEDS_TTL_MS) {
    return cached;
  }

  let workerFinished = false;
  let podcastsFinished = false;

  const workerPromise = fetch(
    `${LIVE_SCHOLAR_FEEDS_ENDPOINT}/search?q=${encodeURIComponent(query)}&limit=${limit}`,
    { signal: AbortSignal.timeout(8500) }
  ).then(async (res) => {
    if (!res.ok) throw new Error(`Worker HTTP ${res.status}`);
    const data = (await res.json()) as {
      items?: unknown;
      sourcesStatus?: Partial<ScholarSearchSourcesStatus>;
    };
    workerFinished = true;
    if (!podcastsFinished && onProgress) {
      const earlyItems = sanitizeSearchPlayableItems(data.items).slice(0, limit);
      if (earlyItems.length > 0) {
        onProgress({
          items: earlyItems,
          stageLabel: "YouTube, Archive & Dailymotion ready • finishing Apple Podcasts...",
        });
      }
    }
    return data;
  });

  const podcastPromise = fetchItunesPodcastsDirect(query, 8).then((items) => {
    podcastsFinished = true;
    if (!workerFinished && onProgress && items.length > 0) {
      onProgress({
        items: items.slice(0, limit),
        stageLabel: "Podcast MP3s ready to play • loading YouTube, Archive & Dailymotion...",
      });
    }
    return items;
  });

  // Run Worker (YouTube Official RSS + Archive.org MP3/MP4 + Dailymotion) and Apple Podcasts CORS API in parallel
  const [workerRes, podcastRes] = await Promise.allSettled([workerPromise, podcastPromise]);

  if (workerRes.status === "rejected" && podcastRes.status === "rejected") {
    throw new Error("All scholar media search sources failed.");
  }

  const workerItems =
    workerRes.status === "fulfilled" ? sanitizeSearchPlayableItems(workerRes.value.items) : [];
  const ytItems = workerItems.filter((i) => i.kind === "youtube");
  const archiveItems = workerItems.filter((i) => i.kind === "archive");
  const archiveVideoItems = workerItems.filter((i) => i.kind === "archive-video");
  const dailymotionItems = workerItems.filter((i) => i.kind === "dailymotion");
  const podcastItems = podcastRes.status === "fulfilled" ? podcastRes.value : [];

  const merged: SearchPlayableMediaItem[] = [];
  const seen = new Set<string>();
  for (const item of [
    ...ytItems,
    ...podcastItems,
    ...archiveItems,
    ...archiveVideoItems,
    ...dailymotionItems,
  ]) {
    const dedupeKey = item.youtubeId || item.embedUrl || item.videoUrl || item.audioUrl || item.id;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    merged.push(item);
    if (merged.length >= limit) break;
  }

  const payload: ScholarSearchResponse = {
    query,
    fetchedAt: Date.now(),
    items: merged,
    sourcesStatus: {
      youtube:
        workerRes.status === "fulfilled" && workerRes.value.sourcesStatus?.youtube !== "error"
          ? "ok"
          : "error",
      podcasts: podcastRes.status === "fulfilled" ? "ok" : "error",
      archive:
        workerRes.status === "fulfilled" && workerRes.value.sourcesStatus?.archive !== "error"
          ? "ok"
          : "error",
      archiveVideo:
        workerRes.status === "fulfilled" && workerRes.value.sourcesStatus?.archiveVideo !== "error"
          ? "ok"
          : "error",
      dailymotion:
        workerRes.status === "fulfilled" && workerRes.value.sourcesStatus?.dailymotion !== "error"
          ? "ok"
          : "error",
    },
  };
  sessionSearchCache.set(key, payload);
  return payload;
}
