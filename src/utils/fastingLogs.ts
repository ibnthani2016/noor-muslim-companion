/**
 * Unified Fasting & Qaza Fast Storage (`noor_fasting_logs_v2`)
 * Shared cleanly between HijriCalendar and FastingTracker, migrating legacy `noor_fasting_logs`.
 */

export type FastTagType = "ramadan" | "sunnah" | "shawwal" | "qaza";

export interface UnifiedFastingStore {
  logs: Record<string, FastTagType>; // YYYY-MM-DD -> tag
  qazaOwedTarget: number; // total missed fasts to make up
  notes?: Record<string, string>; // YYYY-MM-DD -> short personal reflection/reason note
}

export const MAX_FASTING_NOTE_LENGTH = 280;

export const FASTING_LOGS_V2_KEY = "noor_fasting_logs_v2";
export const LEGACY_FASTING_KEY = "noor_fasting_logs";
export const FASTING_UPDATED_EVENT = "noor:fasting-updated";

export const FAST_TAG_META: Record<
  FastTagType,
  { label: string; shortLabel: string; dotClass: string; badgeClass: string }
> = {
  ramadan: {
    label: "Ramadan",
    shortLabel: "Ram",
    dotClass: "bg-emerald-400",
    badgeClass: "bg-emerald-500/20 border-emerald-400/60 text-emerald-200",
  },
  sunnah: {
    label: "Sunnah",
    shortLabel: "Sun",
    dotClass: "bg-teal-400",
    badgeClass: "bg-teal-500/20 border-teal-400/60 text-teal-200",
  },
  shawwal: {
    label: "Shawwal (6)",
    shortLabel: "Shw",
    dotClass: "bg-sky-400",
    badgeClass: "bg-sky-500/20 border-sky-400/60 text-sky-200",
  },
  qaza: {
    label: "Qaza Makeup",
    shortLabel: "Qaza",
    dotClass: "bg-amber-400",
    badgeClass: "bg-amber-500/20 border-amber-400/60 text-amber-200",
  },
};

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function migrateLegacyFastingLogs(
  legacyMap: Record<string, boolean>
): UnifiedFastingStore {
  const logs: Record<string, FastTagType> = {};
  for (const [dateKey, fasted] of Object.entries(legacyMap)) {
    if (fasted && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      logs[dateKey] = "sunnah";
    }
  }
  return { logs, qazaOwedTarget: 0, notes: {} };
}

export function setFastingDayNote(
  store: UnifiedFastingStore,
  dateKey: string,
  noteText: string
): UnifiedFastingStore {
  const nextNotes: Record<string, string> = { ...(store.notes || {}) };
  const cleaned = noteText.trim().slice(0, MAX_FASTING_NOTE_LENGTH);
  if (cleaned) {
    nextNotes[dateKey] = cleaned;
  } else {
    delete nextNotes[dateKey];
  }
  return { ...store, notes: nextNotes };
}

export function loadUnifiedFastingStore(): UnifiedFastingStore {
  if (typeof window === "undefined") {
    return { logs: {}, qazaOwedTarget: 0, notes: {} };
  }
  try {
    const rawV2 = localStorage.getItem(FASTING_LOGS_V2_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<UnifiedFastingStore>;
      if (parsed && parsed.logs && typeof parsed.logs === "object") {
        const cleanNotes: Record<string, string> = {};
        if (parsed.notes && typeof parsed.notes === "object" && !Array.isArray(parsed.notes)) {
          for (const [k, v] of Object.entries(parsed.notes)) {
            if (typeof v === "string" && v.trim()) {
              cleanNotes[k] = v.trim().slice(0, MAX_FASTING_NOTE_LENGTH);
            }
          }
        }
        return {
          logs: parsed.logs,
          qazaOwedTarget: Math.max(0, Number(parsed.qazaOwedTarget) || 0),
          notes: cleanNotes,
        };
      }
    }
    const rawLegacy = localStorage.getItem(LEGACY_FASTING_KEY);
    if (rawLegacy) {
      const legacyParsed = JSON.parse(rawLegacy) as Record<string, boolean>;
      const migrated = migrateLegacyFastingLogs(legacyParsed || {});
      localStorage.setItem(FASTING_LOGS_V2_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    // Ignore storage parse error
  }
  return { logs: {}, qazaOwedTarget: 0, notes: {} };
}

export function saveUnifiedFastingStore(store: UnifiedFastingStore): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FASTING_LOGS_V2_KEY, JSON.stringify(store));
    window.dispatchEvent(new Event(FASTING_UPDATED_EVENT));
  } catch {
    // Ignore quota errors
  }
}

export function summarizeFastingStore(store: UnifiedFastingStore): {
  totalFasted: number;
  ramadanCount: number;
  sunnahCount: number;
  shawwalCount: number;
  qazaCompletedCount: number;
  qazaRemaining: number;
} {
  let ramadanCount = 0;
  let sunnahCount = 0;
  let shawwalCount = 0;
  let qazaCompletedCount = 0;

  for (const tag of Object.values(store.logs)) {
    if (tag === "ramadan") ramadanCount++;
    else if (tag === "sunnah") sunnahCount++;
    else if (tag === "shawwal") shawwalCount++;
    else if (tag === "qaza") qazaCompletedCount++;
  }

  const totalFasted = ramadanCount + sunnahCount + shawwalCount + qazaCompletedCount;
  const qazaRemaining = Math.max(0, store.qazaOwedTarget - qazaCompletedCount);

  return {
    totalFasted,
    ramadanCount,
    sunnahCount,
    shawwalCount,
    qazaCompletedCount,
    qazaRemaining,
  };
}
