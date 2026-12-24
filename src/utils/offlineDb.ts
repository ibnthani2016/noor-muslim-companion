/**
 * Lightweight IndexedDB Offline Cache + Persistent Storage + Portable JSON Backup Utility
 * Eliminates the 5 MB localStorage ceiling for Quran Surah text, Tajweed, Transliteration, and Tafsir,
 * and allows 1-tap JSON backup/restore across mobile devices.
 */

const DB_NAME = "noor_offline_db_v1";
const STORE_NAME = "kv_cache";
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.reject(new Error("IndexedDB unavailable"));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onblocked = () => {
      dbPromise = null;
      reject(new Error("IndexedDB blocked"));
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });

  return dbPromise;
}

export async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Ignore quota exceeded fallback
      }
    }
  }
}

export async function idbGetAllByPrefix<T>(
  prefix: string,
  timeoutMs = 1200
): Promise<Array<{ key: string; value: T }>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const idbWork = (async () => {
      const db = await openDb();
      return await new Promise<Array<{ key: string; value: T }>>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const results: Array<{ key: string; value: T }> = [];
        const range =
          typeof IDBKeyRange !== "undefined" && prefix.length > 0
            ? IDBKeyRange.bound(prefix, `${prefix}\uffff`)
            : undefined;
        const req = range ? store.openCursor(range) : store.openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) {
            resolve(results);
            return;
          }
          const keyStr = String(cursor.key);
          if (keyStr.startsWith(prefix)) {
            results.push({ key: keyStr, value: cursor.value as T });
          }
          cursor.continue();
        };
        req.onerror = () => reject(req.error);
      });
    })();

    const timeoutGuard = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("IndexedDB prefix scan timeout")), timeoutMs);
    });

    return await Promise.race([idbWork, timeoutGuard]);
  } catch {
    if (typeof window === "undefined") return [];
    const results: Array<{ key: string; value: T }> = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            results.push({ key, value: JSON.parse(raw) as T });
          }
        } catch {
          // Ignore malformed entries
        }
      }
    }
    return results;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * Request persistent browser storage so mobile OS / WebKit ITP avoids evicting offline Quran & streaks
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) {
    return false;
  }
  try {
    const already = await navigator.storage.persisted();
    if (already) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export interface NoorBackupPayload {
  app: "noor-muslim-companion";
  version: 1;
  exportedAt: string;
  entries: Record<string, string>;
}

/**
 * Export all user preferences, Salah streaks, Adhkar history, Quran bookmarks, Khatmah, and Zakat inputs
 * Excludes bulky cached Surah text (`noor_surah_text_`, `noor_tafsir_`) so backup JSON stays tiny (<50 KB).
 */
export function exportNoorBackupJson(): string {
  const entries: Record<string, string> = {};
  if (typeof window !== "undefined") {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        key.startsWith("noor_") &&
        !key.startsWith("noor_surah_text_") &&
        !key.startsWith("noor_tafsir_") &&
        !key.startsWith("noor_wbw_")
      ) {
        const val = localStorage.getItem(key);
        if (val !== null) {
          entries[key] = val;
        }
      }
    }
  }
  const payload: NoorBackupPayload = {
    app: "noor-muslim-companion",
    version: 1,
    exportedAt: new Date().toISOString(),
    entries,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Import a previously exported Noor JSON backup file into localStorage
 */
const MAX_BACKUP_BYTES = 512 * 1024;
const MAX_BACKUP_ENTRIES = 100;
const MAX_VALUE_CHARS = 100_000;

export function importNoorBackupJson(rawJson: string): { restoredKeys: number } {
  if (typeof rawJson !== "string" || rawJson.length === 0 || rawJson.length > MAX_BACKUP_BYTES) {
    throw new Error("Backup file is empty or exceeds the 512 KB safety limit.");
  }

  const parsed = JSON.parse(rawJson) as Partial<NoorBackupPayload>;
  if (
    !parsed ||
    parsed.app !== "noor-muslim-companion" ||
    !parsed.entries ||
    typeof parsed.entries !== "object" ||
    Array.isArray(parsed.entries)
  ) {
    throw new Error("Invalid Noor backup file format.");
  }

  const rawEntries = Object.entries(parsed.entries);
  if (rawEntries.length > MAX_BACKUP_ENTRIES) {
    throw new Error("Backup file contains too many records.");
  }

  let count = 0;
  if (typeof window !== "undefined") {
    for (const [key, value] of rawEntries) {
      if (
        key.startsWith("noor_") &&
        !key.startsWith("noor_surah_text_") &&
        !key.startsWith("noor_tafsir_") &&
        !key.startsWith("noor_wbw_") &&
        typeof value === "string" &&
        value.length <= MAX_VALUE_CHARS
      ) {
        try {
          localStorage.setItem(key, value);
          count++;
        } catch {
          throw new Error("Browser storage quota exceeded while restoring backup.");
        }
      }
    }
  }
  return { restoredKeys: count };
}
