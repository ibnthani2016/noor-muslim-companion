import {
  APPROVED_SCHOLAR_CHANNELS,
  CHANNEL_BY_ID,
  CHANNEL_BY_SLUG,
  type ApprovedScholarChannel,
  type FeedScope,
} from "./channels.ts";
import { parseYouTubeAtomFeed, type ScholarFeedItem } from "./rss.ts";
import {
  buildArchiveSearchUrl,
  buildArchiveVideoSearchUrl,
  filterYouTubeFeedMatches,
  findMatchingApprovedChannels,
  parseArchiveAudioFiles,
  parseArchiveVideoFiles,
  parseDailymotionVideos,
  sanitizeSearchQuery,
  type SearchPlayableItem,
} from "./search.ts";

const MAX_FEED_BYTES = 512 * 1024;
const MAX_ARCHIVE_META_BYTES = 1024 * 1024;
const MAX_ASR_AUDIO_BYTES = 1536 * 1024; // 1.5 MB cap (~45s of 16 kHz mono WAV)
const CACHE_TTL_SECONDS = 1800; // 30 minutes
const UPSTREAM_TIMEOUT_MS = 3800;
const ARCHIVE_SEARCH_TIMEOUT_MS = 2800;
const ARCHIVE_META_TIMEOUT_MS = 2400;

interface WorkerEnv {
  AI?: {
    run: (
      model: string,
      input: Record<string, unknown>
    ) => Promise<{ text?: string; word_count?: number }>;
  };
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function jsonResponse(
  body: unknown,
  status: number = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

/**
 * Reads an upstream response stream up to `maxBytes` so memory stays bounded.
 */
async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  const contentLengthHeader = response.headers.get("Content-Length");
  if (contentLengthHeader) {
    const contentLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      await response.body?.cancel();
      throw new Error(`Feed exceeded ${maxBytes} bytes`);
    }
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error(`Feed stream exceeded ${maxBytes} bytes`);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8").decode(combined);
}

async function fetchChannelFeed(
  channel: ApprovedScholarChannel,
  perChannel: number
): Promise<ScholarFeedItem[]> {
  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(
    channel.channelId
  )}`;
  const res = await fetch(rssUrl, {
    headers: {
      Accept: "application/atom+xml, application/xml, text/xml",
      "User-Agent": "NoorCompanionScholarFeed/1.0",
    },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    cf: { cacheTtl: CACHE_TTL_SECONDS, cacheEverything: true },
  });
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`YouTube RSS returned ${res.status}`);
  }
  const xml = await readBoundedText(res, MAX_FEED_BYTES);
  return parseYouTubeAtomFeed(xml, channel, perChannel);
}

async function fetchArchiveScholarAudio(
  query: string,
  limit: number
): Promise<SearchPlayableItem[]> {
  const searchRes = await fetch(buildArchiveSearchUrl(query, 4), {
    headers: {
      Accept: "application/json",
      "User-Agent": "NoorCompanionScholarFeed/1.0",
    },
    signal: AbortSignal.timeout(ARCHIVE_SEARCH_TIMEOUT_MS),
    cf: { cacheTtl: CACHE_TTL_SECONDS, cacheEverything: true },
  });
  if (!searchRes.ok) {
    await searchRes.body?.cancel();
    throw new Error(`Archive.org Search returned ${searchRes.status}`);
  }
  const searchJson = JSON.parse(await readBoundedText(searchRes, MAX_FEED_BYTES)) as {
    response?: {
      docs?: Array<{ identifier?: unknown; title?: unknown; creator?: unknown }>;
    };
  };
  const docs = Array.isArray(searchJson.response?.docs)
    ? searchJson.response!.docs!.slice(0, 2)
    : [];
  if (docs.length === 0) return [];

  const settled = await Promise.allSettled(
    docs.map(async (doc) => {
      const id = typeof doc.identifier === "string" ? doc.identifier.trim() : "";
      if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) return [] as SearchPlayableItem[];
      const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, {
        headers: {
          Accept: "application/json",
          "User-Agent": "NoorCompanionScholarFeed/1.0",
        },
        signal: AbortSignal.timeout(ARCHIVE_META_TIMEOUT_MS),
        cf: { cacheTtl: CACHE_TTL_SECONDS, cacheEverything: true },
      });
      if (!metaRes.ok) {
        await metaRes.body?.cancel();
        return [] as SearchPlayableItem[];
      }
      const metaText = await readBoundedText(metaRes, MAX_ARCHIVE_META_BYTES);
      const itemTitle = typeof doc.title === "string" ? doc.title : id;
      const itemCreator = Array.isArray(doc.creator)
        ? doc.creator.filter((c): c is string => typeof c === "string").join(", ")
        : typeof doc.creator === "string"
        ? doc.creator
        : "";
      return parseArchiveAudioFiles(id, itemTitle, itemCreator, JSON.parse(metaText), 3);
    })
  );

  const items: SearchPlayableItem[] = [];
  for (const r of settled) {
    if (r.status === "fulfilled") items.push(...r.value);
    if (items.length >= limit) break;
  }
  return items.slice(0, limit);
}

async function fetchArchiveScholarVideo(
  query: string,
  limit: number
): Promise<SearchPlayableItem[]> {
  const searchRes = await fetch(buildArchiveVideoSearchUrl(query, 3), {
    headers: {
      Accept: "application/json",
      "User-Agent": "NoorCompanionScholarFeed/1.0",
    },
    signal: AbortSignal.timeout(ARCHIVE_SEARCH_TIMEOUT_MS),
    cf: { cacheTtl: CACHE_TTL_SECONDS, cacheEverything: true },
  });
  if (!searchRes.ok) {
    await searchRes.body?.cancel();
    throw new Error(`Archive.org Video Search returned ${searchRes.status}`);
  }
  const searchJson = JSON.parse(await readBoundedText(searchRes, MAX_FEED_BYTES)) as {
    response?: {
      docs?: Array<{ identifier?: unknown; title?: unknown; creator?: unknown }>;
    };
  };
  const docs = Array.isArray(searchJson.response?.docs)
    ? searchJson.response!.docs!.slice(0, 2)
    : [];
  if (docs.length === 0) return [];

  const settled = await Promise.allSettled(
    docs.map(async (doc) => {
      const id = typeof doc.identifier === "string" ? doc.identifier.trim() : "";
      if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) return [] as SearchPlayableItem[];
      const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, {
        headers: {
          Accept: "application/json",
          "User-Agent": "NoorCompanionScholarFeed/1.0",
        },
        signal: AbortSignal.timeout(ARCHIVE_META_TIMEOUT_MS),
        cf: { cacheTtl: CACHE_TTL_SECONDS, cacheEverything: true },
      });
      if (!metaRes.ok) {
        await metaRes.body?.cancel();
        return [] as SearchPlayableItem[];
      }
      const metaText = await readBoundedText(metaRes, MAX_ARCHIVE_META_BYTES);
      const itemTitle = typeof doc.title === "string" ? doc.title : id;
      const itemCreator = Array.isArray(doc.creator)
        ? doc.creator.filter((c): c is string => typeof c === "string").join(", ")
        : typeof doc.creator === "string"
        ? doc.creator
        : "";
      return parseArchiveVideoFiles(id, itemTitle, itemCreator, JSON.parse(metaText), 2);
    })
  );

  const items: SearchPlayableItem[] = [];
  for (const r of settled) {
    if (r.status === "fulfilled") items.push(...r.value);
    if (items.length >= limit) break;
  }
  return items.slice(0, limit);
}

async function fetchDailymotionScholarVideos(
  query: string,
  limit: number
): Promise<SearchPlayableItem[]> {
  const apiUrl = `https://api.dailymotion.com/videos?search=${encodeURIComponent(
    query
  )}&fields=id,title,owner.screenname,duration,thumbnail_360_url,created_time&limit=10`;
  const res = await fetch(apiUrl, {
    headers: {
      Accept: "application/json",
      "User-Agent": "NoorCompanionScholarFeed/1.0",
    },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    cf: { cacheTtl: CACHE_TTL_SECONDS, cacheEverything: true },
  });
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`Dailymotion API returned ${res.status}`);
  }
  const text = await readBoundedText(res, MAX_FEED_BYTES);
  return parseDailymotionVideos(JSON.parse(text), query, limit);
}

function resolveScope(raw: string | null): FeedScope {
  if (raw === "nigeria" || raw === "global" || raw === "all") return raw;
  return "all";
}

function clampInt(raw: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(raw || "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

const worker: ExportedHandler<WorkerEnv> = {
  async fetch(request, env, ctx): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // Real-time 0 MB Instant Hifdh Arabic ASR via Cloudflare Workers AI (Whisper Large v3 Turbo)
    if (url.pathname === "/hifdh-asr") {
      if (request.method !== "POST") {
        return jsonResponse({ error: "Use POST with raw audio bytes" }, 405, {
          Allow: "POST, OPTIONS",
        });
      }
      if (!env?.AI) {
        return jsonResponse({ error: "Workers AI binding is not configured" }, 503);
      }

      const contentLen = Number.parseInt(request.headers.get("Content-Length") || "0", 10);
      if (Number.isFinite(contentLen) && contentLen > MAX_ASR_AUDIO_BYTES) {
        return jsonResponse({ error: "Audio chunk exceeds 1.5 MB limit" }, 413);
      }

      const rawBuf = await request.arrayBuffer();
      if (rawBuf.byteLength < 800) {
        return jsonResponse({ text: "", skipped: "too_short" }, 200, {
          "Cache-Control": "no-store",
        });
      }
      if (rawBuf.byteLength > MAX_ASR_AUDIO_BYTES) {
        return jsonResponse({ error: "Audio chunk exceeds 1.5 MB limit" }, 413);
      }

      const startedAt = Date.now();
      try {
        const base64Audio = uint8ToBase64(new Uint8Array(rawBuf));
        const aiResult = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
          audio: base64Audio,
          task: "transcribe",
          language: "ar",
          // Client already gates silence; disabling server VAD avoids dropping melodic/reverberant Quran recitation
          vad_filter: false,
          // Generic domain hint ONLY (never pass expected Ayah words so mistakes are never masked)
          initial_prompt: "القرآن الكريم",
        });

        const text = typeof aiResult?.text === "string" ? aiResult.text.trim() : "";
        console.log(
          JSON.stringify({
            event: "hifdh_asr_transcribe",
            bytes: rawBuf.byteLength,
            chars: text.length,
            latencyMs: Date.now() - startedAt,
          })
        );

        return jsonResponse(
          {
            text,
            latencyMs: Date.now() - startedAt,
            model: "whisper-large-v3-turbo",
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Transcription error";
        console.error("hifdh_asr_error:", msg);
        return jsonResponse({ error: msg }, 502, { "Cache-Control": "no-store" });
      }
    }

    if (request.method !== "GET") {
      return jsonResponse({ error: "Method not allowed" }, 405, { Allow: "GET, OPTIONS" });
    }

    if (url.pathname === "/health") {
      return jsonResponse({
        ok: true,
        service: "noor-scholar-feeds",
        channels: APPROVED_SCHOLAR_CHANNELS.length,
        cacheTtlSeconds: CACHE_TTL_SECONDS,
      });
    }

    if (url.pathname === "/channels") {
      return jsonResponse(
        {
          channels: APPROVED_SCHOLAR_CHANNELS,
          count: APPROVED_SCHOLAR_CHANNELS.length,
        },
        200,
        { "Cache-Control": `public, max-age=3600, s-maxage=3600` }
      );
    }

    if (url.pathname === "/search") {
      const query = sanitizeSearchQuery(url.searchParams.get("q") || "");
      if (query.length < 2) {
        return jsonResponse(
          { error: "Provide at least 2 characters in ?q= to search scholar media." },
          400
        );
      }
      const limit = clampInt(url.searchParams.get("limit"), 18, 1, 24);
      const normalizedKeyUrl = new URL(url.origin + "/search");
      normalizedKeyUrl.searchParams.set("q", query.toLowerCase());
      normalizedKeyUrl.searchParams.set("limit", String(limit));
      const searchCacheKey = new Request(normalizedKeyUrl.toString(), { method: "GET" });

      const edgeCache = caches.default;
      const cachedSearch = await edgeCache.match(searchCacheKey);
      if (cachedSearch) {
        const hitHeaders = new Headers(cachedSearch.headers);
        hitHeaders.set("X-Noor-Cache", "HIT");
        return new Response(cachedSearch.body, { status: cachedSearch.status, headers: hitHeaders });
      }

      const startedAt = Date.now();
      const matchedChannels = findMatchingApprovedChannels(APPROVED_SCHOLAR_CHANNELS, query, 4);

      const [ytResult, archiveResult, archiveVideoResult, dailymotionResult] = await Promise.allSettled([
        matchedChannels.length > 0
          ? Promise.allSettled(matchedChannels.map((ch) => fetchChannelFeed(ch, 5))).then(
              (settled) => {
                const rawItems: ScholarFeedItem[] = [];
                for (const s of settled) {
                  if (s.status === "fulfilled") rawItems.push(...s.value);
                }
                rawItems.sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
                return filterYouTubeFeedMatches(rawItems, query, 8);
              }
            )
          : Promise.resolve([] as SearchPlayableItem[]),
        fetchArchiveScholarAudio(query, 8),
        fetchArchiveScholarVideo(query, 4),
        fetchDailymotionScholarVideos(query, 6),
      ]);

      const ytItems = ytResult.status === "fulfilled" ? ytResult.value : [];
      const archiveItems = archiveResult.status === "fulfilled" ? archiveResult.value : [];
      const archiveVideoItems =
        archiveVideoResult.status === "fulfilled" ? archiveVideoResult.value : [];
      const dailymotionItems =
        dailymotionResult.status === "fulfilled" ? dailymotionResult.value : [];

      const seenMediaKeys = new Set<string>();
      const combined: SearchPlayableItem[] = [];
      for (const item of [...ytItems, ...archiveItems, ...archiveVideoItems, ...dailymotionItems]) {
        const dedupeKey = item.youtubeId || item.embedUrl || item.videoUrl || item.audioUrl || item.id;
        if (seenMediaKeys.has(dedupeKey)) continue;
        seenMediaKeys.add(dedupeKey);
        combined.push(item);
        if (combined.length >= limit) break;
      }

      console.log(
        JSON.stringify({
          event: "scholar_media_search",
          queryLength: query.length,
          ytCount: ytItems.length,
          archiveCount: archiveItems.length,
          archiveVideoCount: archiveVideoItems.length,
          dailymotionCount: dailymotionItems.length,
          totalCount: combined.length,
          sourcesOk: {
            youtube: ytResult.status === "fulfilled",
            archive: archiveResult.status === "fulfilled",
            archiveVideo: archiveVideoResult.status === "fulfilled",
            dailymotion: dailymotionResult.status === "fulfilled",
          },
          latencyMs: Date.now() - startedAt,
        })
      );

      const allFailed =
        ytResult.status === "rejected" &&
        archiveResult.status === "rejected" &&
        archiveVideoResult.status === "rejected" &&
        dailymotionResult.status === "rejected";

      const searchPayload = {
        query,
        fetchedAt: new Date().toISOString(),
        cacheTtlSeconds: CACHE_TTL_SECONDS,
        count: combined.length,
        sourcesStatus: {
          youtube: ytResult.status === "fulfilled" ? "ok" : "error",
          archive: archiveResult.status === "fulfilled" ? "ok" : "error",
          archiveVideo: archiveVideoResult.status === "fulfilled" ? "ok" : "error",
          dailymotion: dailymotionResult.status === "fulfilled" ? "ok" : "error",
        },
        items: combined,
      };

      const searchResponse = jsonResponse(searchPayload, allFailed ? 502 : 200, {
        "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}, s-maxage=${CACHE_TTL_SECONDS}`,
        "X-Noor-Cache": "MISS",
      });
      if (searchResponse.status === 200) {
        ctx.waitUntil(edgeCache.put(searchCacheKey, searchResponse.clone()));
      }
      return searchResponse;
    }

    if (url.pathname !== "/feeds" && url.pathname !== "/") {
      return jsonResponse({ error: "Not found" }, 404);
    }

    const requestedChannel = url.searchParams.get("channel")?.trim() || "";
    const scope = resolveScope(url.searchParams.get("scope"));
    const limit = clampInt(url.searchParams.get("limit"), 24, 1, 40);
    const perChannel = requestedChannel
      ? clampInt(url.searchParams.get("perChannel"), 10, 1, 15)
      : clampInt(url.searchParams.get("perChannel"), 3, 1, 6);

    let targets: readonly ApprovedScholarChannel[];
    if (requestedChannel) {
      const found = CHANNEL_BY_SLUG.get(requestedChannel) || CHANNEL_BY_ID.get(requestedChannel);
      if (!found) {
        return jsonResponse(
          { error: "Channel is not in the approved Sunni scholar allowlist." },
          400
        );
      }
      targets = [found];
    } else if (scope === "all") {
      targets = APPROVED_SCHOLAR_CHANNELS;
    } else {
      targets = APPROVED_SCHOLAR_CHANNELS.filter((c) => c.region === scope);
    }

    const normalizedCacheUrl = new URL(url.origin + "/feeds");
    normalizedCacheUrl.searchParams.set("scope", requestedChannel ? "single" : scope);
    if (requestedChannel) normalizedCacheUrl.searchParams.set("channel", targets[0].id);
    normalizedCacheUrl.searchParams.set("limit", String(limit));
    normalizedCacheUrl.searchParams.set("perChannel", String(perChannel));
    const cacheKey = new Request(normalizedCacheUrl.toString(), { method: "GET" });

    const edgeCache = caches.default;
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      const hitHeaders = new Headers(cached.headers);
      hitHeaders.set("X-Noor-Cache", "HIT");
      return new Response(cached.body, { status: cached.status, headers: hitHeaders });
    }

    const startedAt = Date.now();
    const settled = await Promise.allSettled(
      targets.map((channel) => fetchChannelFeed(channel, perChannel))
    );

    const items: ScholarFeedItem[] = [];
    const failedChannels: string[] = [];

    settled.forEach((result, idx) => {
      const channel = targets[idx];
      if (result.status === "fulfilled") {
        items.push(...result.value);
      } else {
        failedChannels.push(channel.id);
      }
    });

    items.sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
    const sliced = items.slice(0, limit);

    console.log(
      JSON.stringify({
        event: "scholar_feeds_fetch",
        scope: requestedChannel || scope,
        targetCount: targets.length,
        itemCount: sliced.length,
        failedCount: failedChannels.length,
        failedChannels,
        latencyMs: Date.now() - startedAt,
      })
    );

    const payload = {
      scope: requestedChannel ? "single" : scope,
      fetchedAt: new Date().toISOString(),
      cacheTtlSeconds: CACHE_TTL_SECONDS,
      channelsTotal: targets.length,
      channelsFailed: failedChannels,
      count: sliced.length,
      items: sliced,
    };

    const response = jsonResponse(payload, failedChannels.length === targets.length ? 502 : 200, {
      "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}, s-maxage=${CACHE_TTL_SECONDS}`,
      "X-Noor-Cache": "MISS",
    });

    if (response.status === 200) {
      ctx.waitUntil(edgeCache.put(cacheKey, response.clone()));
    }
    return response;
  },
};

export default worker;
