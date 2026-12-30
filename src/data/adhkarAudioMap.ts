import type { AdhkarVoiceId, BuiltInAdhkarVoiceId } from "@/types";

/**
 * Canonical Hisn al-Muslim per-supplication studio audio track IDs (1..267)
 * across all 132 chapters, matching src/data/hisnLibrary.json 1-to-1.
 */
export const HISN_CHAPTER_AUDIO_IDS: Readonly<Record<number, readonly number[]>> = {
  1: [1, 2, 3, 4], 2: [5], 3: [6], 4: [7, 8], 5: [9], 6: [10], 7: [11], 8: [12],
  9: [13, 14, 15], 10: [16, 17], 11: [18], 12: [19], 13: [20], 14: [21],
  15: [22, 23, 24, 25, 26], 16: [27, 28, 29, 30, 31, 32], 17: [33, 34, 35, 36, 37],
  18: [38, 39, 40], 19: [41, 42, 43, 44, 45, 46, 47], 20: [48, 49], 21: [50, 51],
  22: [52], 23: [53, 54], 24: [55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65],
  25: [66, 67, 68, 69, 70, 71, 72, 73], 26: [74],
  27: [75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98],
  28: [99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111],
  29: [112], 30: [113], 31: [114, 115], 32: [116, 117, 118], 33: [119], 34: [120, 121],
  35: [122, 123, 124, 125], 36: [126, 127, 128], 37: [129, 130], 38: [131], 39: [132],
  40: [133, 134, 135], 41: [136, 137], 42: [138], 43: [139], 44: [140],
  45: [141, 142, 143], 46: [144], 47: [145], 48: [146], 49: [147, 148], 50: [149],
  51: [150, 151, 152], 52: [153], 53: [154], 54: [155], 55: [156, 157, 158, 159],
  56: [160, 161], 57: [162], 58: [163], 59: [164], 60: [165], 61: [166, 167], 62: [168],
  63: [169, 170, 171], 64: [172], 65: [173], 66: [174], 67: [175], 68: [176, 177],
  69: [178, 179], 70: [180, 181], 71: [182], 72: [183], 73: [184], 74: [185], 75: [186],
  76: [187], 77: [188], 78: [189], 79: [190], 80: [191], 81: [192], 82: [193], 83: [194],
  84: [195], 85: [196], 86: [197], 87: [198], 88: [199], 89: [200], 90: [201], 91: [202],
  92: [203], 93: [204], 94: [205], 95: [206], 96: [207], 97: [208], 98: [209], 99: [210],
  100: [211], 101: [212, 213], 102: [214], 103: [215], 104: [216], 105: [217], 106: [218],
  107: [219, 220, 221, 222, 223], 108: [224, 225, 226], 109: [227], 110: [228],
  111: [229], 112: [230], 113: [231], 114: [232], 115: [233], 116: [234], 117: [235],
  118: [236], 119: [237], 120: [238], 121: [239], 122: [240, 241], 123: [242], 124: [243],
  125: [244], 126: [245], 127: [246], 128: [247], 129: [248, 249, 250, 251, 252, 253],
  130: [254, 255, 256, 257, 258, 259, 260, 261, 262, 263, 264, 265], 131: [266], 132: [267],
};

/**
 * Exact verified Hisn al-Muslim studio audio track IDs for curated base Adhkar items
 * in src/data/adhkarData.ts (items not present here rely on quranAudioRef or spoken TTS).
 */
export const BASE_ADHKAR_HISN_AUDIO_IDS: Readonly<Record<string, number>> = {
  "m-1": 75,
  "m-2": 77,
  "m-3": 79,
  "m-4": 86,
  "m-5": 87,
  "m-6": 91,
  "e-1": 77,
  "e-2": 75,
  "e-3": 97,
  "e-4": 79,
  "s-1": 66,
  "s-2": 66,
  "s-3": 240,
  "s-4": 69,
  "s-5": 241,
  "n-1": 105,
  "n-2": 99,
  "n-3": 106,
  "n-4": 111,
  "w-1": 1,
  "w-2": 3,
  "mj-1": 20,
  "mj-2": 21,
  "tr-1": 207,
  "tr-2": 207,
  "ax-1": 124,
  "ax-2": 137,
  "ax-3": 88,
  "is-1": 74,
  "is-2": 74,
  "et-1": 178,
  "et-2": 180,
  "rn-1": 172,
  "rn-2": 173,
  "rq-3": 101,
};

export function getHisnAudioIdForChapterItem(
  chapterId: number,
  itemIndex: number
): number | undefined {
  const list = HISN_CHAPTER_AUDIO_IDS[chapterId];
  if (!list || itemIndex < 0 || itemIndex >= list.length) return undefined;
  return list[itemIndex];
}

/**
 * Returns 3 CORS-enabled HTTPS MP3 URLs in failover order for a single Hisn al-Muslim Dua.
 */
export function getHisnItemAudioUrls(hisnAudioId: number): string[] {
  if (!Number.isInteger(hisnAudioId) || hisnAudioId < 1 || hisnAudioId > 300) return [];
  return [
    `https://cdn.jsdelivr.net/gh/YousefAsalya/Islamic-Pro-azkar-API@main/audio/${hisnAudioId}.mp3`,
    `https://cdn.jsdelivr.net/gh/rn0x/Adhkar-json@main/audio/${hisnAudioId}.mp3`,
    `https://www.hisnmuslim.com/audio/ar/${hisnAudioId}.mp3`,
  ];
}

export type HumanSheikhVoiceId = Extract<
  BuiltInAdhkarVoiceId,
  | "hisn_studio"
  | "sheikh_alafasy"
  | "sheikh_fares"
  | "sheikh_utaybi"
  | "sheikh_qatami"
  | "sheikh_muaiqly"
  | "sheikh_jibreel"
  | "sheikh_rifai"
>;

export interface AdhkarSheikhSessionSpec {
  id: HumanSheikhVoiceId;
  sheikhName: string;
  arabicName: string;
  styleBadge: string;
  preferredQariId?: string;
  tracks: {
    morning: string;
    evening: string;
    afterSalah?: string;
    sleep?: string;
    waking?: string;
  };
  previewHisnId?: number;
}

const ARCHIVE_ADKAR_BASE = "https://archive.org/download/adkar-Morning-Evening";
const HISN_DOORS_BASE = "https://www.hisnmuslim.com/audio/ar";

export const ADHKAR_SHEIKH_SESSIONS: readonly AdhkarSheikhSessionSpec[] = [
  {
    id: "hisn_studio",
    sheikhName: "Sheikh Hamad Al-Durayhim",
    arabicName: "الشيخ حمد الدريهم (حصن المسلم)",
    styleBadge: "Card-by-Card Studio Human",
    tracks: {
      morning: `${HISN_DOORS_BASE}/ar_7esn_AlMoslem_by_Doors_028.mp3`,
      evening: `${HISN_DOORS_BASE}/ar_7esn_AlMoslem_by_Doors_028.mp3`,
      afterSalah: `${HISN_DOORS_BASE}/ar_7esn_AlMoslem_by_Doors_026.mp3`,
      sleep: `${HISN_DOORS_BASE}/ar_7esn_AlMoslem_by_Doors_029.mp3`,
      waking: `${HISN_DOORS_BASE}/ar_7esn_AlMoslem_by_Doors_002.mp3`,
    },
    previewHisnId: 77,
  },
  {
    id: "sheikh_alafasy",
    sheikhName: "Sheikh Mishary Rashid Alafasy",
    arabicName: "الشيخ مشاري راشد العفاسي",
    styleBadge: "Kuwait • Melodious & Clear",
    preferredQariId: "alafasy",
    tracks: {
      morning: `${ARCHIVE_ADKAR_BASE}/athkar_03.mp3`,
      evening: `${ARCHIVE_ADKAR_BASE}/athkar_04.mp3`,
      sleep: `${ARCHIVE_ADKAR_BASE}/athkar_11.mp3`,
      waking: `${ARCHIVE_ADKAR_BASE}/athkar_23.mp3`,
    },
  },
  {
    id: "sheikh_fares",
    sheikhName: "Sheikh Fares Abbad",
    arabicName: "الشيخ فارس عباد",
    styleBadge: "Warm & Rhythmic",
    tracks: {
      morning: `${ARCHIVE_ADKAR_BASE}/athkar_05.mp3`,
      evening: `${ARCHIVE_ADKAR_BASE}/athkar_06.mp3`,
    },
  },
  {
    id: "sheikh_utaybi",
    sheikhName: "Sheikh Salman Al-Utaybi",
    arabicName: "الشيخ سلمان العتيبي",
    styleBadge: "Riyadh • Gentle & Serene",
    tracks: {
      morning: `${ARCHIVE_ADKAR_BASE}/athkar_21.mp3`,
      evening: `${ARCHIVE_ADKAR_BASE}/athkar_22.mp3`,
    },
  },
  {
    id: "sheikh_qatami",
    sheikhName: "Sheikh Nasser Al-Qatami",
    arabicName: "الشيخ ناصر القطامي",
    styleBadge: "Riyadh • Contemplative",
    tracks: {
      morning: `${ARCHIVE_ADKAR_BASE}/athkar_20.mp3`,
      evening: `${ARCHIVE_ADKAR_BASE}/athkar_02.mp3`,
    },
  },
  {
    id: "sheikh_muaiqly",
    sheikhName: "Sheikh Maher Al-Muaiqly",
    arabicName: "الشيخ ماهر المعيقلي",
    styleBadge: "Imam of Masjid al-Haram",
    preferredQariId: "maher",
    tracks: {
      morning: `${ARCHIVE_ADKAR_BASE}/athkar_25.mp3`,
      evening: `${ARCHIVE_ADKAR_BASE}/athkar_12.mp3`,
    },
  },
  {
    id: "sheikh_jibreel",
    sheikhName: "Sheikh Muhammad Jibreel",
    arabicName: "الشيخ محمد جبريل",
    styleBadge: "Cairo • Classic Deep Recitation",
    tracks: {
      morning: `${ARCHIVE_ADKAR_BASE}/athkar_07.mp3`,
      evening: `${ARCHIVE_ADKAR_BASE}/athkar_08.mp3`,
    },
  },
  {
    id: "sheikh_rifai",
    sheikhName: "Sheikh Hani Ar-Rifai",
    arabicName: "الشيخ هاني الرفاعي",
    styleBadge: "Jeddah • Heartfelt & Soft",
    tracks: {
      morning: `${ARCHIVE_ADKAR_BASE}/athkar_30.mp3`,
      evening: `${ARCHIVE_ADKAR_BASE}/athkar_30.mp3`,
    },
  },
];

export function isHumanSheikhVoiceId(voiceId?: unknown): voiceId is HumanSheikhVoiceId {
  return ADHKAR_SHEIKH_SESSIONS.some((s) => s.id === voiceId);
}

export function getSheikhSpecByVoiceId(
  voiceId?: AdhkarVoiceId | string | null
): AdhkarSheikhSessionSpec | null {
  if (!voiceId) return null;
  return ADHKAR_SHEIKH_SESSIONS.find((s) => s.id === voiceId) || null;
}

export interface ResolvedSheikhSessionTrack {
  sheikhId: HumanSheikhVoiceId;
  sheikhName: string;
  arabicName: string;
  styleBadge: string;
  url: string;
  trackLabel: string;
}

export function getSheikhSessionTrackForCategory(
  voiceId: AdhkarVoiceId | string | null | undefined,
  categoryId: string
): ResolvedSheikhSessionTrack | null {
  const spec = getSheikhSpecByVoiceId(voiceId);
  if (!spec) return null;

  if (categoryId === "morning") {
    return {
      sheikhId: spec.id,
      sheikhName: spec.sheikhName,
      arabicName: spec.arabicName,
      styleBadge: spec.styleBadge,
      url: spec.tracks.morning,
      trackLabel: "Complete Morning Adhkar",
    };
  }
  if (categoryId === "evening") {
    return {
      sheikhId: spec.id,
      sheikhName: spec.sheikhName,
      arabicName: spec.arabicName,
      styleBadge: spec.styleBadge,
      url: spec.tracks.evening,
      trackLabel: "Complete Evening Adhkar",
    };
  }
  if (categoryId === "after-salah" && spec.tracks.afterSalah) {
    return {
      sheikhId: spec.id,
      sheikhName: spec.sheikhName,
      arabicName: spec.arabicName,
      styleBadge: spec.styleBadge,
      url: spec.tracks.afterSalah,
      trackLabel: "After-Salah Adhkar",
    };
  }
  if (categoryId === "sleep" && spec.tracks.sleep) {
    return {
      sheikhId: spec.id,
      sheikhName: spec.sheikhName,
      arabicName: spec.arabicName,
      styleBadge: spec.styleBadge,
      url: spec.tracks.sleep,
      trackLabel: "Before-Sleep Adhkar",
    };
  }
  if (categoryId === "waking" && spec.tracks.waking) {
    return {
      sheikhId: spec.id,
      sheikhName: spec.sheikhName,
      arabicName: spec.arabicName,
      styleBadge: spec.styleBadge,
      url: spec.tracks.waking,
      trackLabel: "Waking-Up Adhkar",
    };
  }
  return null;
}
