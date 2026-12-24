import type { ApprovedScholarChannel } from "./channels.ts";
import type { ScholarFeedItem } from "./rss.ts";

export type SearchMediaKind = "youtube" | "podcast" | "archive" | "archive-video" | "dailymotion";

export interface SearchPlayableItem {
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

const HONORIFIC_STOP_WORDS = new Set([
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

const ISLAMIC_KEYWORDS = [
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
  "zakath",
  "hajj",
  "umrah",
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

const BLOCKED_NOISE_TERMS = [
  "music video",
  "official audio",
  "lyrics",
  "instrumental",
  "rapper",
  "hip hop",
  "afrobeat",
  "remix",
];

function isSafeHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("https://")) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function sanitizeSearchQuery(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

/**
 * Normalizes query tokens by stripping punctuation and honorifics for fuzzy scholar matching.
 */
export function extractMeaningfulTokens(query: string): string[] {
  const cleaned = query
    .toLowerCase()
    .replace(/['’`\-_./()]+/g, " ")
    .replace(/[^a-z0-9\u0600-\u06ff\s]/gi, " ")
    .trim();
  const rawTokens = cleaned.split(/\s+/).filter((t) => t.length >= 2);
  const meaningful = rawTokens.filter((t) => !HONORIFIC_STOP_WORDS.has(t) && t.length >= 3);
  return Array.from(new Set(meaningful.length > 0 ? meaningful : rawTokens));
}

export function isIslamicScholarResult(
  textBlob: string,
  genres: string[] = []
): boolean {
  const lower = textBlob.toLowerCase();
  for (const noise of BLOCKED_NOISE_TERMS) {
    if (lower.includes(noise)) return false;
  }
  const genreMatch = genres.some((g) => {
    const gl = g.toLowerCase();
    return gl.includes("islam") || gl.includes("religion") || gl.includes("spirituality");
  });
  if (genreMatch) return true;
  return ISLAMIC_KEYWORDS.some((kw) => lower.includes(kw));
}

function inferCategory(text: string): "tafseer" | "lectures" | "kids" {
  const lower = text.toLowerCase();
  if (lower.includes("tafsir") || lower.includes("tafseer") || lower.includes("surah")) {
    return "tafseer";
  }
  if (lower.includes("kids") || lower.includes("children") || lower.includes("cartoon") || lower.includes("omar & hana")) {
    return "kids";
  }
  return "lectures";
}

function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "Audio";
  const rounded = Math.round(seconds);
  const hrs = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, "0")}m`;
  if (mins > 0) return `${mins}m`;
  return `${secs}s`;
}

function formatIsoDate(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return "";
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return "";
  return new Date(ts).toISOString();
}

function countTokenMatches(haystack: string, tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const lower = haystack.toLowerCase().replace(/['’`\-_./()]+/g, " ");
  let hits = 0;
  for (const t of tokens) {
    if (lower.includes(t)) hits += 1;
  }
  return hits;
}

export function findMatchingApprovedChannels(
  channels: readonly ApprovedScholarChannel[],
  query: string,
  maxChannels: number = 4
): ApprovedScholarChannel[] {
  const tokens = extractMeaningfulTokens(query);
  if (tokens.length === 0) return [];
  const scored: { channel: ApprovedScholarChannel; score: number }[] = [];
  for (const ch of channels) {
    const blob = `${ch.id} ${ch.label} ${ch.speaker} ${ch.badge}`;
    const score = countTokenMatches(blob, tokens);
    if (score > 0) {
      scored.push({ channel: ch, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxChannels).map((s) => s.channel);
}

export function filterYouTubeFeedMatches(
  items: ScholarFeedItem[],
  query: string,
  limit: number = 8
): SearchPlayableItem[] {
  const tokens = extractMeaningfulTokens(query);
  if (tokens.length === 0) return [];
  const out: SearchPlayableItem[] = [];
  for (const entry of items) {
    const blob = `${entry.channelLabel} ${entry.speaker} ${entry.title} ${entry.badge}`;
    if (countTokenMatches(blob, tokens) === 0) continue;
    out.push({
      id: `yt-${entry.videoId}`,
      kind: "youtube",
      title: entry.title,
      speaker: entry.isMultiSpeaker
        ? `${entry.channelLabel} (${entry.speaker})`
        : entry.speaker,
      sourceLabel: "YouTube Official",
      duration: entry.badge,
      published: entry.published,
      youtubeId: entry.videoId,
      thumbnailUrl: entry.thumbnailUrl,
      watchUrl: entry.watchUrl,
      description: `Official YouTube upload from ${entry.channelLabel}. Plays inside Noor.`,
      category: entry.category,
    });
    if (out.length >= limit) break;
  }
  return out;
}

export function parseItunesEpisodes(
  rawJson: unknown,
  query: string,
  limit: number = 10
): SearchPlayableItem[] {
  if (!rawJson || typeof rawJson !== "object") return [];
  const results = (rawJson as { results?: unknown }).results;
  if (!Array.isArray(results)) return [];

  const tokens = extractMeaningfulTokens(query);
  const out: SearchPlayableItem[] = [];
  const seenUrls = new Set<string>();

  for (const row of results) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const episodeUrl = typeof rec.episodeUrl === "string" ? rec.episodeUrl.trim() : "";
    if (!isSafeHttpsUrl(episodeUrl) || seenUrls.has(episodeUrl)) continue;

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
      .map((g) => (typeof g === "string" ? g : g && typeof g === "object" && "name" in g ? String((g as { name?: unknown }).name || "") : ""))
      .filter(Boolean);

    const textBlob = `${collection} ${artist} ${title} ${description}`;
    if (!isIslamicScholarResult(textBlob, genres)) continue;
    if (tokens.length > 0 && countTokenMatches(`${collection} ${artist} ${title}`, tokens) === 0) {
      continue;
    }

    seenUrls.add(episodeUrl);
    const ms = typeof rec.trackTimeMillis === "number" ? rec.trackTimeMillis : 0;
    const thumbRaw =
      typeof rec.artworkUrl600 === "string"
        ? rec.artworkUrl600
        : typeof rec.artworkUrl160 === "string"
        ? rec.artworkUrl160
        : "";
    const watchRaw =
      typeof rec.trackViewUrl === "string" && isSafeHttpsUrl(rec.trackViewUrl)
        ? rec.trackViewUrl
        : episodeUrl;

    out.push({
      id: `pod-${typeof rec.trackId === "number" || typeof rec.trackId === "string" ? rec.trackId : seenUrls.size}`,
      kind: "podcast",
      title,
      speaker: collection || artist || "Islamic Podcast",
      sourceLabel: "Podcast MP3",
      duration: formatDurationSeconds(ms / 1000),
      published: formatIsoDate(rec.releaseDate),
      audioUrl: episodeUrl,
      thumbnailUrl: isSafeHttpsUrl(thumbRaw) ? thumbRaw : "",
      watchUrl: watchRaw,
      description:
        description ||
        `Direct podcast audio from ${collection || "Apple Podcasts index"}. Supports locked-screen playback and offline download.`,
      category: inferCategory(`${collection} ${title}`),
    });
    if (out.length >= limit) break;
  }
  return out;
}

export function buildArchiveSearchUrl(query: string, rows: number = 5): string {
  const tokens = extractMeaningfulTokens(query)
    .map((t) => t.replace(/[^a-z0-9\u0600-\u06ff]/gi, ""))
    .filter((t) => t.length >= 2)
    .slice(0, 4);
  const safeTerms =
    tokens.length > 0 ? tokens.map((t) => `"${t}"`).join(" AND ") : `"${query.replace(/["\\]/g, "")}"`;
  const lucene = `(${safeTerms}) AND (islam OR islamic OR tafsir OR hadith OR sunnah OR quran OR lecture OR waazi OR khutbah OR sheikh OR dawah OR masjid OR ramadan) AND mediatype:audio`;
  const params = new URLSearchParams({
    q: lucene,
    rows: String(Math.min(10, Math.max(1, rows))),
    output: "json",
  });
  params.append("fl[]", "identifier");
  params.append("fl[]", "title");
  params.append("fl[]", "creator");
  params.append("fl[]", "publicdate");
  params.append("sort[]", "downloads desc");
  return `https://archive.org/advancedsearch.php?${params.toString()}`;
}

function cleanAudioFilename(filename: string): string {
  const base = filename.split("/").pop() || filename;
  return base
    .replace(/\.(mp3|m4a)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function parseArchiveLengthSeconds(rawLength: unknown): number {
  if (typeof rawLength === "number") return rawLength;
  if (typeof rawLength !== "string") return 0;
  const trimmed = rawLength.trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Number.parseFloat(trimmed);
  const parts = trimmed.split(":").map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

export function parseArchiveAudioFiles(
  identifier: string,
  itemTitle: string,
  itemCreator: string,
  rawMeta: unknown,
  perItemLimit: number = 3
): SearchPlayableItem[] {
  if (!identifier || !/^[a-zA-Z0-9._-]+$/.test(identifier)) return [];
  if (!rawMeta || typeof rawMeta !== "object") return [];
  const files = (rawMeta as { files?: unknown }).files;
  if (!Array.isArray(files)) return [];

  const metaObj = (rawMeta as { metadata?: Record<string, unknown> }).metadata || {};
  const fallbackDate = formatIsoDate(metaObj.publicdate || metaObj.date);
  const out: SearchPlayableItem[] = [];

  for (const row of files) {
    if (!row || typeof row !== "object") continue;
    const f = row as Record<string, unknown>;
    const name = typeof f.name === "string" ? f.name : "";
    if (!name || !/\.(mp3|m4a)$/i.test(name)) continue;
    if (name.toLowerCase().includes("sample")) continue;

    const sizeBytes = typeof f.size === "string" ? Number.parseInt(f.size, 10) : typeof f.size === "number" ? f.size : 0;
    if (Number.isFinite(sizeBytes) && sizeBytes > 200 * 1024 * 1024) continue;

    const encodedPath = name
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
    const audioUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedPath}`;
    if (!isSafeHttpsUrl(audioUrl)) continue;

    const rawTitle = typeof f.title === "string" && f.title.trim() ? f.title.trim() : "";
    const title = rawTitle || cleanAudioFilename(name) || itemTitle;
    const lowerCombined = `${itemTitle} ${itemCreator} ${title}`.toLowerCase();
    if (BLOCKED_NOISE_TERMS.some((noise) => lowerCombined.includes(noise))) continue;

    const duration = formatDurationSeconds(parseArchiveLengthSeconds(f.length));
    out.push({
      id: `arc-${identifier}-${out.length + 1}`,
      kind: "archive",
      title,
      speaker: itemCreator || itemTitle || "Internet Archive",
      sourceLabel: "Archive MP3",
      duration,
      published: fallbackDate,
      audioUrl,
      thumbnailUrl: "",
      watchUrl: `https://archive.org/details/${encodeURIComponent(identifier)}`,
      description: `Direct audio lecture from Internet Archive collection "${itemTitle}". Supports locked-screen playback and offline download.`,
      category: inferCategory(`${itemTitle} ${title}`),
    });
    if (out.length >= perItemLimit) break;
  }
  return out;
}

export function buildArchiveVideoSearchUrl(query: string, rows: number = 4): string {
  const tokens = extractMeaningfulTokens(query)
    .map((t) => t.replace(/[^a-z0-9\u0600-\u06ff]/gi, ""))
    .filter((t) => t.length >= 2)
    .slice(0, 4);
  const safeTerms =
    tokens.length > 0 ? tokens.map((t) => `"${t}"`).join(" AND ") : `"${query.replace(/["\\]/g, "")}"`;
  const lucene = `(${safeTerms}) AND (islam OR islamic OR tafsir OR hadith OR sunnah OR quran OR lecture OR waazi OR khutbah OR sheikh OR dawah OR masjid OR ramadan) AND mediatype:movies`;
  const params = new URLSearchParams({
    q: lucene,
    rows: String(Math.min(8, Math.max(1, rows))),
    output: "json",
  });
  params.append("fl[]", "identifier");
  params.append("fl[]", "title");
  params.append("fl[]", "creator");
  params.append("fl[]", "publicdate");
  params.append("sort[]", "downloads desc");
  return `https://archive.org/advancedsearch.php?${params.toString()}`;
}

export function parseArchiveVideoFiles(
  identifier: string,
  itemTitle: string,
  itemCreator: string,
  rawMeta: unknown,
  perItemLimit: number = 2
): SearchPlayableItem[] {
  if (!identifier || !/^[a-zA-Z0-9._-]+$/.test(identifier)) return [];
  if (!rawMeta || typeof rawMeta !== "object") return [];
  const files = (rawMeta as { files?: unknown }).files;
  if (!Array.isArray(files)) return [];

  const metaObj = (rawMeta as { metadata?: Record<string, unknown> }).metadata || {};
  const fallbackDate = formatIsoDate(metaObj.publicdate || metaObj.date);
  const out: SearchPlayableItem[] = [];

  for (const row of files) {
    if (!row || typeof row !== "object") continue;
    const f = row as Record<string, unknown>;
    const name = typeof f.name === "string" ? f.name : "";
    if (!name || !/\.mp4$/i.test(name)) continue;
    if (name.toLowerCase().includes("sample")) continue;

    const sizeBytes = typeof f.size === "string" ? Number.parseInt(f.size, 10) : typeof f.size === "number" ? f.size : 0;
    if (Number.isFinite(sizeBytes) && sizeBytes > 250 * 1024 * 1024) continue;

    const encodedPath = name
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
    const videoUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedPath}`;
    if (!isSafeHttpsUrl(videoUrl)) continue;

    const rawTitle = typeof f.title === "string" && f.title.trim() ? f.title.trim() : "";
    const title = rawTitle || cleanAudioFilename(name.replace(/\.mp4$/i, "")) || itemTitle;
    const lowerCombined = `${itemTitle} ${itemCreator} ${title}`.toLowerCase();
    if (BLOCKED_NOISE_TERMS.some((noise) => lowerCombined.includes(noise))) continue;

    const duration = formatDurationSeconds(parseArchiveLengthSeconds(f.length));
    out.push({
      id: `arcv-${identifier}-${out.length + 1}`,
      kind: "archive-video",
      title,
      speaker: itemCreator || itemTitle || "Internet Archive Video",
      sourceLabel: "Archive Video",
      duration,
      published: fallbackDate,
      videoUrl,
      thumbnailUrl: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
      watchUrl: `https://archive.org/details/${encodeURIComponent(identifier)}`,
      description: `Direct MP4 video lecture from Internet Archive collection "${itemTitle}". Plays inside Noor.`,
      category: inferCategory(`${itemTitle} ${title}`),
    });
    if (out.length >= perItemLimit) break;
  }
  return out;
}

const VALID_DM_ID = /^[a-zA-Z0-9]{5,12}$/;

export function parseDailymotionVideos(
  rawJson: unknown,
  query: string,
  limit: number = 6
): SearchPlayableItem[] {
  if (!rawJson || typeof rawJson !== "object") return [];
  const list = (rawJson as { list?: unknown }).list;
  if (!Array.isArray(list)) return [];

  const tokens = extractMeaningfulTokens(query);
  const out: SearchPlayableItem[] = [];
  const seen = new Set<string>();

  for (const row of list) {
    if (!row || typeof row !== "object") continue;
    const rec = row as Record<string, unknown>;
    const id = typeof rec.id === "string" ? rec.id.trim() : "";
    if (!VALID_DM_ID.test(id) || seen.has(id)) continue;

    const title = typeof rec.title === "string" ? rec.title.trim() : "";
    const owner =
      typeof rec["owner.screenname"] === "string"
        ? rec["owner.screenname"].trim()
        : typeof rec.owner === "string"
        ? rec.owner.trim()
        : "";
    if (!title) continue;

    const lowerAll = `${title} ${owner}`.toLowerCase();
    if (BLOCKED_NOISE_TERMS.some((noise) => lowerAll.includes(noise))) continue;
    if (tokens.length > 0 && countTokenMatches(`${title} ${owner}`, tokens) === 0) continue;

    seen.add(id);
    const durSec = typeof rec.duration === "number" ? rec.duration : 0;
    const createdTs = typeof rec.created_time === "number" ? rec.created_time * 1000 : NaN;
    const thumbRaw = typeof rec.thumbnail_360_url === "string" ? rec.thumbnail_360_url : "";
    out.push({
      id: `dm-${id}`,
      kind: "dailymotion",
      title,
      speaker: owner || "Dailymotion",
      sourceLabel: "Dailymotion",
      duration: formatDurationSeconds(durSec),
      published: Number.isFinite(createdTs) ? new Date(createdTs).toISOString() : "",
      embedUrl: `https://www.dailymotion.com/embed/video/${id}`,
      thumbnailUrl: isSafeHttpsUrl(thumbRaw) ? thumbRaw : "",
      watchUrl: `https://www.dailymotion.com/video/${id}`,
      description: `Embedded video from Dailymotion (${owner || "public upload"}). Plays inside Noor.`,
      category: inferCategory(`${title} ${owner}`),
    });
    if (out.length >= limit) break;
  }
  return out;
}
