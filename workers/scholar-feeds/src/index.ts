import {
  APPROVED_SCHOLAR_CHANNELS,
  CHANNEL_BY_ID,
  CHANNEL_BY_SLUG,
  type ApprovedScholarChannel,
  type FeedScope,
} from "./channels.ts";
import { parseYouTubeAtomFeed, type ScholarFeedItem } from "./rss.ts";

const MAX_FEED_BYTES = 512 * 1024;
const CACHE_TTL_SECONDS = 900; // 15 minutes
const UPSTREAM_TIMEOUT_MS = 6000;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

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

function resolveScope(raw: string | null): FeedScope {
  if (raw === "nigeria" || raw === "global" || raw === "all") return raw;
  return "all";
}

function clampInt(raw: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(raw || "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

const worker: ExportedHandler = {
  async fetch(request, _env, ctx): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== "GET") {
      return jsonResponse({ error: "Method not allowed" }, 405, { Allow: "GET, OPTIONS" });
    }

    const url = new URL(request.url);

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
