export type FeedRegion = "nigeria" | "global";
export type FeedScope = FeedRegion | "all";
export type FeedCategory = "tafseer" | "lectures" | "kids";

export interface ApprovedScholarChannel {
  id: string;
  channelId: string;
  label: string;
  speaker: string;
  region: FeedRegion;
  badge: string;
  category: FeedCategory;
  /** True for community/academy channels that feature multiple Sunni speakers. */
  isMultiSpeaker: boolean;
}

/**
 * Strictly allowlisted YouTube channel IDs verified on 2026-12-23 to return
 * live official Atom RSS feeds (`feeds/videos.xml?channel_id=...`).
 * Third-party mirror/commercial music channels are intentionally excluded.
 */
export const APPROVED_SCHOLAR_CHANNELS: readonly ApprovedScholarChannel[] = [
  // Nigerian Sunni Scholars (6 verified channels)
  {
    id: "ng-sani",
    channelId: "UCazfwXHNrFtkOhvGaUO1dNw",
    label: "Karatukan Prof. Sani Umar R/Lemo",
    speaker: "Prof. Sani Umar Rijiyar Lemo",
    region: "nigeria",
    badge: "Hadith & Sunnah",
    category: "lectures",
    isMultiSpeaker: false,
  },
  {
    id: "ng-raji",
    channelId: "UCmD8-iu184tQ1kbfkdXZYaQ",
    label: "Dr. Sharafuddeen Raji",
    speaker: "Dr. Sharafuddeen Gbadebo Raji",
    region: "nigeria",
    badge: "Sunnah & Khutbah",
    category: "lectures",
    isMultiSpeaker: false,
  },
  {
    id: "ng-alaro",
    channelId: "UCOFWs7DomjeLb2bA2P6FcWQ",
    label: "Assunnah Academy of Da'wah",
    speaker: "Prof. AbdulRazzaq Alaro",
    region: "nigeria",
    badge: "Fiqh & Khutbah",
    category: "lectures",
    isMultiSpeaker: true,
  },
  {
    id: "ng-pantami",
    channelId: "UCje9IBmWuBKxBPEgY79izkw",
    label: "I-Media TV",
    speaker: "Prof. Isa Ali Pantami",
    region: "nigeria",
    badge: "Tafsir & Khutbah",
    category: "tafseer",
    isMultiSpeaker: true,
  },
  {
    id: "ng-albani",
    channelId: "UCjg5RX35EPQNUGx79HEi1Bw",
    label: "Annasiha TV",
    speaker: "Sheikh Albani Zaria & Sunnah Lessons",
    region: "nigeria",
    badge: "Aqeedah & Tafsir",
    category: "lectures",
    isMultiSpeaker: true,
  },
  {
    id: "ng-jafar",
    channelId: "UCaVfKlVwUHdC9ScsyjdR4zA",
    label: "Tafarkin Sunnah TV",
    speaker: "Sheikh Ja'far Mahmud Adam (Archive)",
    region: "nigeria",
    badge: "Tafsir Archive",
    category: "tafseer",
    isMultiSpeaker: true,
  },
  // Global Sunni Scholars & Family Channel (4 verified channels)
  {
    id: "gl-yaqeen",
    channelId: "UC3vHW2h22WE-pNi5WJtRIjg",
    label: "Yaqeen Institute",
    speaker: "Dr. Omar Suleiman (Yaqeen Institute)",
    region: "global",
    badge: "Lectures & Series",
    category: "lectures",
    isMultiSpeaker: true,
  },
  {
    id: "gl-menk",
    channelId: "UCNB_OaI4524fASt8h0IL8dw",
    label: "Mufti Menk",
    speaker: "Mufti Menk",
    region: "global",
    badge: "Reminders",
    category: "lectures",
    isMultiSpeaker: false,
  },
  {
    id: "gl-epic",
    channelId: "UCa9qP2KdOiWsBzWe6YD2ILw",
    label: "EPIC Masjid",
    speaker: "Dr. Yasir Qadhi (EPIC Masjid)",
    region: "global",
    badge: "Khutbah & Lectures",
    category: "lectures",
    isMultiSpeaker: true,
  },
  {
    id: "gl-omar-hana",
    channelId: "UC178EmfQAV3OT-UpuO6WUMg",
    label: "Omar & Hana",
    speaker: "Omar & Hana - Islamic Cartoons for Kids",
    region: "global",
    badge: "Kids & Family",
    category: "kids",
    isMultiSpeaker: false,
  },
];

export const CHANNEL_BY_ID = new Map<string, ApprovedScholarChannel>(
  APPROVED_SCHOLAR_CHANNELS.map((c) => [c.channelId, c])
);

export const CHANNEL_BY_SLUG = new Map<string, ApprovedScholarChannel>(
  APPROVED_SCHOLAR_CHANNELS.map((c) => [c.id, c])
);
