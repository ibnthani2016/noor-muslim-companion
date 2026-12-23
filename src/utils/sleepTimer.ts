export const SLEEP_TIMER_PRESETS = [10, 15, 20, 30, 45, 60] as const;
export const SLEEP_TIMER_FADE_MS = 6000;
export const MIN_SLEEP_MINUTES = 1;
export const MAX_SLEEP_MINUTES = 180;

export type SleepTimerMode = "off" | "countdown" | "end-of-surah" | "end-of-quran";

/**
 * Clamps a user-entered sleep timer duration to a safe integer minute range (1-180).
 */
export function clampSleepMinutes(raw: number): number {
  if (!Number.isFinite(raw)) return 20;
  return Math.min(MAX_SLEEP_MINUTES, Math.max(MIN_SLEEP_MINUTES, Math.round(raw)));
}

/**
 * Computes the wall-clock expiration timestamp for a sleep timer duration.
 */
export function createSleepTimerEndMs(minutes: number, nowMs: number = Date.now()): number {
  return nowMs + clampSleepMinutes(minutes) * 60 * 1000;
}

/**
 * Smoothly lowers playback volume during the final fade window so recitation stops gently.
 */
export function computeFadeVolume(
  remainingMs: number,
  fadeWindowMs: number = SLEEP_TIMER_FADE_MS
): number {
  if (remainingMs <= 0) return 0;
  if (fadeWindowMs <= 0 || remainingMs >= fadeWindowMs) return 1;
  const ratio = remainingMs / fadeWindowMs;
  return Math.max(0.05, Math.min(1, Number(ratio.toFixed(3))));
}

/**
 * Formats remaining milliseconds as `M:SS` or `H:MM:SS` for compact audio bar display.
 */
export function formatSleepCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
