import type { CardTemplate } from "@/types";

export const DEFAULT_CARD_TEMPLATES: CardTemplate[] = [
  {
    id: "card_ramadan_mubarak",
    category: "ramadan",
    title: "Ramadan Mubarak Crescent",
    arabicText: "رَمَضَانُ مُبَارَكٌ كُلُّ عَامٍ وَأَنْتُمْ بِخَيْرٍ",
    englishText: "Wishing you and your family a blessed Ramadan filled with peace, light, and answered prayers.",
    attribution: "Noor Companion • Ramadan 1447",
    palette: "emerald",
  },
  {
    id: "card_ayah_quran",
    category: "ayah",
    title: "Month of the Quran",
    arabicText: "شَهْرُ رَمَضَانَ الَّذِي أُنْزِلَ فِيهِ الْقُرْآنُ هُدًى لِلنَّاسِ وَبَيِّنَاتٍ مِنَ الْهُدَىٰ وَالْفُرْقَانِ",
    englishText: "The month of Ramadan in which was revealed the Qur'an, a guidance for the people and clear proofs of guidance and criterion.",
    attribution: "Surah Al-Baqarah (2:185)",
    palette: "gold",
  },
  {
    id: "card_iftar_joy",
    category: "ramadan",
    title: "Two Joys of the Fasting Person",
    arabicText: "لِلصَّائِمِ فَرْحَتَانِ: فَرْحَةٌ عِنْدَ فِطْرِهِ، وَفَرْحَةٌ عِنْدَ لِقَاءِ رَبِّهِ",
    englishText: "The fasting person has two moments of joy: one when he breaks his fast, and the other when he meets his Lord.",
    attribution: "Sahih al-Bukhari & Muslim",
    palette: "indigo",
  },
  {
    id: "card_laylatul_qadr",
    category: "ramadan",
    title: "Night of Decree",
    arabicText: "لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ",
    englishText: "The Night of Decree is better than a thousand months.",
    attribution: "Surah Al-Qadr (97:3)",
    palette: "indigo",
  },
  {
    id: "card_jummah",
    category: "jummah",
    title: "Blessed Friday (Jummah Mubarak)",
    arabicText: "جُمُعَةٌ مُبَارَكَةٌ • اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ",
    englishText: "May this blessed Friday bring tranquility to your heart and forgiveness to your soul. Don't forget Surat Al-Kahf.",
    attribution: "Jummah Reminders",
    palette: "emerald",
  },
  {
    id: "card_dhikr_hasbi",
    category: "dhikr",
    title: "Allah is Sufficient",
    arabicText: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
    englishText: "Allah is sufficient for us, and He is the best disposer of affairs.",
    attribution: "Surah Ali 'Imran (3:173)",
    palette: "sand",
  },
  {
    id: "card_meme_iftar",
    category: "meme",
    title: "When Iftar is in 5 Minutes",
    arabicText: "إِنَّ مَعَ الْعُسْرِ يُسْرًا 🍽️",
    englishText: "Sitting around the table at 6:40 PM waiting for the Maghrib Adhan like... Stay patient, the reward is almost served!",
    attribution: "Halal Ramadan Humour",
    palette: "crimson",
  },
  {
    id: "card_meme_suhoor",
    category: "meme",
    title: "The Suhoor Alarm",
    arabicText: "تَسَحَّرُوا فَإِنَّ فِي السُّحُورِ بَرَكَةً ⏰",
    englishText: "Waking up at 4:45 AM drinking 3 litres of water in 4 minutes like a camel preparing for a desert trek.",
    attribution: "Halal Ramadan Humour",
    palette: "gold",
  },
];

export type MemeLayoutFormat = "card" | "classic" | "single-top" | "single-bottom" | "dialogue";
export type MemeStickerId = "crescent" | "lantern" | "mosque" | "star" | "dates" | "water";
export type StickerPlacement = "corners" | "bottom" | "sides";

export const MEME_LAYOUT_FORMATS: { id: MemeLayoutFormat; label: string; desc: string }[] = [
  { id: "card", label: "Greeting Card", desc: "Calligraphy & Ayah poster" },
  { id: "classic", label: "Classic Meme", desc: "Bold top & bottom captions" },
  { id: "single-top", label: "Top Only", desc: "Single bold headline" },
  { id: "single-bottom", label: "Bottom Only", desc: "Caption at the bottom" },
  { id: "dialogue", label: "4-Line Dialogue", desc: "Back-and-forth conversation" },
];

export const MEME_TEXT_SUGGESTIONS = {
  top: [
    "When you realize Ramadan is tomorrow",
    "Me trying to wake up for Suhoor",
    "That feeling when Maghrib adhan starts",
    "My stomach during Asr prayer",
    "When someone offers you food during fasting",
    "Trying to read the entire Quran this Ramadan",
    "When you accidentally smell warm samosas",
    "Me after eating too much at Iftar",
    "That moment when you smell food cooking",
    "When Ramadan ends and you miss it already",
  ],
  bottom: [
    "Ramadan Mubarak!",
    "Alhamdulillah for another Ramadan",
    "May Allah accept our fasts",
    "The struggle is real",
    "But the reward is greater",
    "Patience is key",
    "Stay strong, stay blessed",
    "Ramadan vibes only",
    "Fasting with a smile",
    "Making every moment count",
  ],
  dialogue: [
    [
      "Me at 4:40 AM: I'll wake up refreshed for Suhoor.",
      "Alarm at 4:42 AM: Time to hydrate, champion.",
      "Me drinking 3 glasses of water in 30 seconds:",
      "Ready for a 14-hour marathon. Bismillah!",
    ],
    [
      "Family at 6:30 PM: How long until Iftar?",
      "Me checking Noor countdown: 12 minutes left.",
      "Everyone at 6:41 PM: Staring at the dates.",
      "Maghrib Adhan: Alhamdulillah, best sip of water ever.",
    ],
    [
      "Day 1 me: I'm finishing 20 pages right after Fajr!",
      "Day 12 me: Slowly catching up after Asr...",
      "Inner reminder: Consistency beats perfection.",
      "May Allah bless every letter we recite.",
    ],
  ],
};

export const MEME_STICKER_OPTIONS: { id: MemeStickerId; label: string }[] = [
  { id: "crescent", label: "Crescent" },
  { id: "lantern", label: "Lantern" },
  { id: "mosque", label: "Mosque" },
  { id: "star", label: "Star" },
  { id: "dates", label: "Dates" },
  { id: "water", label: "Water Drop" },
];

export const MEME_FONT_OPTIONS = [
  { id: "impact", label: "Impact Bold", stack: "Impact, 'Arial Black', sans-serif" },
  { id: "sans", label: "Clean Sans", stack: "system-ui, Arial, Helvetica, sans-serif" },
  { id: "serif", label: "Classic Serif", stack: "Georgia, 'Times New Roman', serif" },
] as const;

export function getRandomMemeSuggestion(
  previousTop?: string,
  rng: () => number = Math.random
): { top: string; bottom: string } {
  const tops = MEME_TEXT_SUGGESTIONS.top;
  const bottoms = MEME_TEXT_SUGGESTIONS.bottom;
  let topIdx = Math.floor(rng() * tops.length) % tops.length;
  if (previousTop && tops.length > 1 && tops[topIdx] === previousTop) {
    topIdx = (topIdx + 1) % tops.length;
  }
  const bottomIdx = Math.floor(rng() * bottoms.length) % bottoms.length;
  return { top: tops[topIdx], bottom: bottoms[bottomIdx] };
}

export function getRandomDialogueSuggestion(
  previousFirstLine?: string,
  rng: () => number = Math.random
): string[] {
  const list = MEME_TEXT_SUGGESTIONS.dialogue;
  let idx = Math.floor(rng() * list.length) % list.length;
  if (previousFirstLine && list.length > 1 && list[idx][0] === previousFirstLine) {
    idx = (idx + 1) % list.length;
  }
  return [...list[idx]];
}
