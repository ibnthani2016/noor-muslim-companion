import type { ApprovedScholarChannel } from "./channels.ts";

export interface ScholarFeedItem {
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

const VALID_YT_ID = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Decodes standard XML entities safely (single pass, no double-unescaping hazards).
 */
export function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&(lt|gt|quot|apos|amp);/g, (entity, name: string) => {
      switch (name) {
        case "lt":
          return "<";
        case "gt":
          return ">";
        case "quot":
          return '"';
        case "apos":
          return "'";
        case "amp":
          return "&";
        default:
          return entity;
      }
    });
}

function extractTag(block: string, tag: string): string {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)</${escaped}>`));
  return match ? decodeXmlEntities(match[1].trim()) : "";
}

/**
 * Parses YouTube Atom RSS XML (`<feed><entry>...</entry></feed>`) into normalized items.
 */
export function parseYouTubeAtomFeed(
  xml: string,
  channel: ApprovedScholarChannel,
  maxPerChannel: number = 4
): ScholarFeedItem[] {
  if (!xml || !xml.includes("<entry>")) return [];
  const items: ScholarFeedItem[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(xml)) !== null && items.length < maxPerChannel) {
    const block = match[1];
    const videoId = extractTag(block, "yt:videoId");
    if (!VALID_YT_ID.test(videoId)) continue;

    const title = extractTag(block, "title").replace(/\s+/g, " ").trim();
    if (!title) continue;

    const authorBlockMatch = block.match(/<author>([\s\S]*?)<\/author>/);
    const author = authorBlockMatch ? extractTag(authorBlockMatch[1], "name") : channel.label;
    const published = extractTag(block, "published");
    if (!published || Number.isNaN(Date.parse(published))) continue;

    items.push({
      id: `rss-${videoId}`,
      videoId,
      title,
      author: author || channel.label,
      channelId: channel.channelId,
      channelSlug: channel.id,
      channelLabel: channel.label,
      speaker: channel.speaker,
      region: channel.region,
      badge: channel.badge,
      category: channel.category,
      isMultiSpeaker: channel.isMultiSpeaker,
      published,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    });
  }

  return items;
}
