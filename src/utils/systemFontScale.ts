/**
 * Pure clamping and combination helpers for mirroring Android's Display Font Size
 * (`Configuration.fontScale`) into the app's root `--noor-sys-font-scale` CSS variable.
 */
export const MIN_SYSTEM_FONT_SCALE = 0.9;
export const MAX_SYSTEM_FONT_SCALE = 1.35;
export const BASE_ROOT_FONT_PERCENT = 106.25;
export const LARGE_TEXT_ROOT_FONT_PERCENT = 118.75;
export const MAX_COMBINED_ROOT_FONT_PERCENT = 143.44; // ~22.95px max root font size

export function clampSystemFontScale(rawScale: number): number {
  if (!Number.isFinite(rawScale) || rawScale <= 0) return 1;
  return Math.min(MAX_SYSTEM_FONT_SCALE, Math.max(MIN_SYSTEM_FONT_SCALE, rawScale));
}

export function computeEffectiveSystemScale(rawScale: number, largeTextMode: boolean): number {
  const clamped = clampSystemFontScale(rawScale);
  if (!largeTextMode) return clamped;
  // Cap combined scaling when both Android Large Font and Noor Large-Text Mode are active
  const maxWithLarge = MAX_COMBINED_ROOT_FONT_PERCENT / LARGE_TEXT_ROOT_FONT_PERCENT;
  return Math.min(clamped, Number(maxWithLarge.toFixed(4)));
}
