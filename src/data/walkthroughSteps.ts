/**
 * Noor Companion — Guided Spotlight Walkthrough Steps & Positioning Helpers
 */

import type { NavTab } from "@/components/BottomNav";

export const APP_WALKTHROUGH_DONE_KEY = "noor_walkthrough_v1_done";
export const HIFDH_MINI_TOUR_DONE_KEY = "noor_hifdh_mini_tour_v1_done";

export interface WalkthroughStep {
  id: string;
  targetId: string;
  fallbackTargetId?: string;
  switchToTab?: NavTab;
  title: string;
  arabicTitle: string;
  description: string;
  highlights: string[];
  actionLabel?: string;
  actionKind?: "open_settings" | "open_guide";
}

export interface HifdhMiniStep {
  stepNumber: number;
  title: string;
  detail: string;
}

export interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface SpotlightCardLayout {
  top: number;
  left: number;
  placement: "below" | "above" | "center";
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: "prayer",
    targetId: "tour-nav-prayer",
    switchToTab: "prayer",
    title: "Prayer Times & Custom Adhan",
    arabicTitle: "مواقيت الصلاة والأذان",
    description:
      "See accurate offline prayer countdowns, track your 5 daily Salah habits, and choose from 11 Muezzin voices plus separate alert modes for each prayer.",
    highlights: ["11 Muezzin Voices", "Per-Prayer Alert Rules", "100% Offline Math"],
  },
  {
    id: "quran",
    targetId: "tour-nav-quran",
    switchToTab: "quran",
    title: "Offline Quran & Live Hifdh Checker",
    arabicTitle: "القرآن والحفظ المباشر",
    description:
      "All 114 Surahs work offline with Tajweed colors, Tafsir, and 11 Qaris. Open any Surah and tap Recite from Memory so words appear on screen as you recite and mistakes are flagged.",
    highlights: ["114 Surahs Offline", "Live Word & Vowel Hifdh", "Sleep Timer"],
  },
  {
    id: "adhkar",
    targetId: "tour-nav-adhkar",
    switchToTab: "adhkar",
    title: "Daily Adhkar & Sheikh Voices",
    arabicTitle: "الأذكار والمسبحة",
    description:
      "Read or listen to Morning, Evening, After-Salah, Before Sleep, and all 132 Hisn al-Muslim chapters with 8 human Sheikh reciters, Save Offline, and a clear Stop button.",
    highlights: ["8 Human Sheikhs", "132 Hisn Chapters", "Digital Tasbih"],
  },
  {
    id: "qibla",
    targetId: "tour-nav-qibla",
    switchToTab: "qibla",
    title: "Qibla Compass & Solar Direction",
    arabicTitle: "اتجاه القبلة",
    description:
      "Find the Kaaba with your phone compass and Figure-8 calibration, or switch to the compass-free Solar Qibla guide when indoors or away from a sensor.",
    highlights: ["Live Compass", "Solar Fallback", "Distance to Makkah"],
  },
  {
    id: "more",
    targetId: "tour-nav-more",
    fallbackTargetId: "tour-nav-focus",
    switchToTab: "focus",
    title: "Ibadah Focus, Scholar Media & Tools",
    arabicTitle: "التركيز والمحتوى والأدوات",
    description:
      "Quiet distracting apps during prayer or Ramadan with Ibadah Focus, play Sunni scholar lectures inside Noor, track Sunnah fasts with Suhoor alarms, and calculate Zakat or Hijri dates.",
    highlights: ["Ibadah Focus", "Playable Scholar Hub", "Fasting & Zakat"],
  },
  {
    id: "settings",
    targetId: "tour-settings",
    fallbackTargetId: "tour-guide",
    title: "Settings, Offline Backups & Help",
    arabicTitle: "الإعدادات والنسخ الاحتياطي",
    description:
      "Set your exact location, customize Adhan voices and per-prayer alarms, switch themes or languages, export private JSON backups, and replay this tour anytime from the Help button.",
    highlights: ["Private JSON Backup", "5 Themes & 6 Languages", "Replay Anytime"],
    actionLabel: "Open Settings",
    actionKind: "open_settings",
  },
];

export const HIFDH_MINI_GUIDE_STEPS: HifdhMiniStep[] = [
  {
    stepNumber: 1,
    title: "Choose your listening mode",
    detail:
      "Use Instant Mode (0 MB) for fast word checking in Chrome or Android, or download Offline Quran AI (~126 MB) once for word and vowel-ending checking anywhere offline.",
  },
  {
    stepNumber: 2,
    title: "Recite aloud as words appear",
    detail:
      "Tap Start Reciting and read from memory. Each Uthmani word writes onto the screen as you speak. Tap Peek Word if you get stuck, or Retry Ayah to try a verse again.",
  },
  {
    stepNumber: 3,
    title: "Tap flagged words to review",
    detail:
      "Skipped words highlight in amber, wrong words in rose, and vowel-ending slips in violet. Tap any flagged word to inspect what was heard and loop that Ayah with your Qari.",
  },
];

/**
 * Compute a viewport-safe floating position for the walkthrough card next to the
 * spotlighted element so it never overflows on narrow phones (360px) or laptops.
 */
export function computeSpotlightCardPosition(params: {
  targetRect: SpotlightRect | null;
  viewportWidth: number;
  viewportHeight: number;
  cardWidth: number;
  cardHeight: number;
  margin?: number;
  gap?: number;
}): SpotlightCardLayout {
  const margin = params.margin ?? 12;
  const gap = params.gap ?? 14;
  const { targetRect, viewportWidth, viewportHeight, cardWidth, cardHeight } = params;

  const safeCardWidth = Math.min(cardWidth, Math.max(240, viewportWidth - margin * 2));
  const safeCardHeight = Math.min(cardHeight, Math.max(180, viewportHeight - margin * 2));

  if (!targetRect || targetRect.width <= 0 || targetRect.height <= 0) {
    return {
      left: Math.max(margin, Math.round((viewportWidth - safeCardWidth) / 2)),
      top: Math.max(margin, Math.round((viewportHeight - safeCardHeight) / 2)),
      placement: "center",
    };
  }

  const targetCenterX = targetRect.left + targetRect.width / 2;
  const clampedLeft = Math.round(
    Math.max(
      margin,
      Math.min(targetCenterX - safeCardWidth / 2, viewportWidth - safeCardWidth - margin)
    )
  );

  const spaceBelow = viewportHeight - (targetRect.top + targetRect.height) - margin;
  const spaceAbove = targetRect.top - margin;

  if (spaceBelow >= safeCardHeight + gap) {
    return {
      left: clampedLeft,
      top: Math.round(targetRect.top + targetRect.height + gap),
      placement: "below",
    };
  }

  if (spaceAbove >= safeCardHeight + gap) {
    return {
      left: clampedLeft,
      top: Math.round(targetRect.top - safeCardHeight - gap),
      placement: "above",
    };
  }

  // Fallback: place in whichever half has more vertical breathing room, clamped to viewport
  if (spaceAbove > spaceBelow) {
    return {
      left: clampedLeft,
      top: Math.max(margin, Math.round(targetRect.top - safeCardHeight - gap)),
      placement: "above",
    };
  }

  return {
    left: clampedLeft,
    top: Math.min(
      viewportHeight - safeCardHeight - margin,
      Math.max(margin, Math.round(targetRect.top + targetRect.height + gap))
    ),
    placement: "below",
  };
}
