/**
 * Audio Cache Utility (Offline Quran Recitations)
 * Uses browser Cache Storage API to store & retrieve EveryAyah verse audio files offline.
 */

import {
  getAyahAudioUrl,
  getSurahAudioUrl,
  isFullSurahReciter,
  RECITERS,
  SURAH_LIST,
} from "@/data/quranData";

export const AUDIO_CACHE_NAME = "noor-quran-audio-v1";

/** Return all cached MP3 URLs in one pass so full 114-surah lists render offline badges instantaneously. */
export async function getAllCachedAudioUrls(): Promise<Set<string>> {
  const result = new Set<string>();
  if (!isCacheStorageAvailable()) return result;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    for (const req of keys) {
      result.add(req.url);
    }
  } catch {
    // Ignore Cache Storage errors
  }
  return result;
}

// Check if Cache Storage API is supported in the current environment
export function isCacheStorageAvailable(): boolean {
  return typeof window !== "undefined" && "caches" in window;
}

/**
 * Check if a specific audio URL is cached, returning a Blob Object URL if present
 */
export async function getOfflineAudioUrl(url: string): Promise<string | null> {
  if (!isCacheStorageAvailable()) return null;

  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const response = await cache.match(url);
    if (!response) return null;

    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error) {
    console.warn("[AudioCache] Error retrieving cached audio:", error);
    return null;
  }
}

/**
 * Cache an audio file from a remote URL in the background
 */
export async function cacheAudioUrl(url: string): Promise<boolean> {
  if (!isCacheStorageAvailable()) return false;

  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const existing = await cache.match(url);
    if (existing) return true; // Already cached

    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return false;

    await cache.put(url, res.clone());
    return true;
  } catch (error) {
    console.warn("[AudioCache] Error caching audio URL:", error);
    return false;
  }
}

/**
 * Check whether a specific direct audio URL is already stored in offline cache
 */
export async function isAudioUrlCached(url: string): Promise<boolean> {
  if (!isCacheStorageAvailable()) return false;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const match = await cache.match(url);
    return Boolean(match);
  } catch {
    return false;
  }
}

/**
 * Remove a cached direct audio URL from offline cache
 */
export async function removeCachedAudioUrl(url: string): Promise<boolean> {
  if (!isCacheStorageAvailable()) return false;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    return await cache.delete(url);
  } catch {
    return false;
  }
}

/**
 * Check how many ayahs of a surah are cached locally for a specific reciter
 */
export async function getSurahCacheStatus(
  surahNumber: number,
  totalAyahs: number,
  reciterId: string
): Promise<{ cachedCount: number; totalAyahs: number; isFullyCached: boolean }> {
  if (!isCacheStorageAvailable()) {
    return { cachedCount: 0, totalAyahs, isFullyCached: false };
  }

  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    if (isFullSurahReciter(reciterId)) {
      const fullUrl = getSurahAudioUrl(surahNumber, reciterId);
      const match = await cache.match(fullUrl);
      return {
        cachedCount: match ? 1 : 0,
        totalAyahs: 1,
        isFullyCached: Boolean(match),
      };
    }
    let cachedCount = 0;
    const startAyah = (surahNumber !== 9 && surahNumber !== 1) ? 0 : 1;
    const expectedTotal = hasBismillah(surahNumber) ? totalAyahs + 1 : totalAyahs;

    for (let ayah = startAyah; ayah <= totalAyahs; ayah++) {
      const url = getAyahAudioUrl(surahNumber, ayah, reciterId);
      const match = await cache.match(url);
      if (match) cachedCount++;
    }

    return {
      cachedCount,
      totalAyahs: expectedTotal,
      isFullyCached: cachedCount >= totalAyahs && totalAyahs > 0,
    };
  } catch (error) {
    console.warn("[AudioCache] Error checking surah cache status:", error);
    return { cachedCount: 0, totalAyahs, isFullyCached: false };
  }
}

function hasBismillah(surahNum: number): boolean {
  return surahNum !== 9 && surahNum !== 1;
}

/**
 * Download and cache an entire Surah for offline listening with live progress updates
 */
export async function downloadSurahAudio(
  surahNumber: number,
  totalAyahs: number,
  reciterId: string,
  onProgress?: (completed: number, total: number) => void
): Promise<{ success: boolean; downloaded: number; failed: number }> {
  if (!isCacheStorageAvailable()) {
    return { success: false, downloaded: 0, failed: totalAyahs };
  }

  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    if (isFullSurahReciter(reciterId)) {
      const fullUrl = getSurahAudioUrl(surahNumber, reciterId);
      const existing = await cache.match(fullUrl);
      if (existing) {
        onProgress?.(1, 1);
        return { success: true, downloaded: 1, failed: 0 };
      }
      try {
        const res = await fetch(fullUrl, { mode: "cors" });
        if (res.ok) {
          await cache.put(fullUrl, res.clone());
          onProgress?.(1, 1);
          return { success: true, downloaded: 1, failed: 0 };
        }
      } catch {
        // Archive.org may disallow CORS blob caching in some browsers
      }
      onProgress?.(1, 1);
      return { success: false, downloaded: 0, failed: 1 };
    }
    let processed = 0;
    let cachedCount = 0;
    let failedCount = 0;

    // Process with concurrency limit of 3 for smooth network handling
    const concurrency = 3;
    const withBismillah = hasBismillah(surahNumber);
    const ayahIndices = withBismillah
      ? [0, ...Array.from({ length: totalAyahs }, (_, i) => i + 1)]
      : Array.from({ length: totalAyahs }, (_, i) => i + 1);

    const totalToDownload = ayahIndices.length;

    for (let i = 0; i < ayahIndices.length; i += concurrency) {
      const batch = ayahIndices.slice(i, i + concurrency);
      await Promise.all(
        batch.map(async (ayah) => {
          const url = getAyahAudioUrl(surahNumber, ayah, reciterId);
          if (!url) return;
          try {
            const existing = await cache.match(url);
            if (existing) {
              cachedCount++;
            } else {
              const res = await fetch(url, { mode: "cors" });
              if (res.ok) {
                await cache.put(url, res.clone());
                cachedCount++;
              } else {
                failedCount++;
              }
            }
          } catch (e) {
            failedCount++;
            console.warn(`[AudioCache] Failed to download ayah ${ayah}:`, e);
          } finally {
            processed++;
            if (onProgress) {
              onProgress(processed, totalToDownload);
            }
          }
        })
      );
    }

    return {
      success: cachedCount >= totalAyahs && failedCount === 0,
      downloaded: cachedCount,
      failed: failedCount,
    };
  } catch (error) {
    console.error("[AudioCache] Error downloading surah audio:", error);
    return { success: false, downloaded: 0, failed: totalAyahs };
  }
}

/**
 * Remove downloaded audio files for a specific Surah and reciter from cache
 */
export async function deleteSurahAudio(
  surahNumber: number,
  totalAyahs: number,
  reciterId: string
): Promise<boolean> {
  if (!isCacheStorageAvailable()) return false;

  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    if (isFullSurahReciter(reciterId)) {
      const fullUrl = getSurahAudioUrl(surahNumber, reciterId);
      await cache.delete(fullUrl);
      return true;
    }
    const startAyah = hasBismillah(surahNumber) ? 0 : 1;
    for (let ayah = startAyah; ayah <= totalAyahs; ayah++) {
      const url = getAyahAudioUrl(surahNumber, ayah, reciterId);
      if (url) {
        await cache.delete(url);
      }
    }
    return true;
  } catch (error) {
    console.warn("[AudioCache] Error deleting surah audio:", error);
    return false;
  }
}

/**
 * Calculate total storage used by cached Quran audio files
 */
export async function getAudioCacheStorageUsage(): Promise<{
  entryCount: number;
  formattedSize: string;
}> {
  if (!isCacheStorageAvailable()) {
    return { entryCount: 0, formattedSize: "0 KB" };
  }

  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    let totalBytes = 0;

    // Sample or compute sizes
    for (const request of keys) {
      const res = await cache.match(request);
      if (res) {
        const blob = await res.blob();
        totalBytes += blob.size;
      }
    }

    let formatted = "0 KB";
    if (totalBytes > 1024 * 1024) {
      formatted = `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;
    } else if (totalBytes > 0) {
      formatted = `${Math.round(totalBytes / 1024)} KB`;
    }

    return {
      entryCount: keys.length,
      formattedSize: formatted,
    };
  } catch (error) {
    console.warn("[AudioCache] Error calculating storage:", error);
    return { entryCount: 0, formattedSize: "0 KB" };
  }
}

/**
 * Purge all cached audio
 */
export async function clearAllAudioCache(): Promise<boolean> {
  if (!isCacheStorageAvailable()) return false;
  try {
    return await caches.delete(AUDIO_CACHE_NAME);
  } catch (error) {
    console.warn("[AudioCache] Error purging cache:", error);
    return false;
  }
}

/**
 * Quick scan to find which Surahs have cached audio verses in Cache Storage
 */
export async function getCachedSurahMap(): Promise<Record<number, boolean>> {
  if (!isCacheStorageAvailable()) return {};
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const requests = await cache.keys();
    const map: Record<number, boolean> = {};
    for (const req of requests) {
      const match = req.url.match(/\/(\d{3})\d{3}\.mp3$/) || req.url.match(/\/(\d{3})\.mp3$/);
      if (match) {
        const surahNum = parseInt(match[1], 10);
        if (surahNum >= 1 && surahNum <= 114) {
          map[surahNum] = true;
        }
      }
    }
    return map;
  } catch {
    return {};
  }
}

export interface CachedSurahAudioEntry {
  key: string;
  surahNumber: number;
  surahName: string;
  reciterId: string;
  reciterName: string;
  trackCount: number;
  bytes: number;
  formattedSize: string;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes > 0) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return "0 KB";
}

/**
 * Group all cached Quran audio files by (reciter, surah) with exact size for the Downloads Manager.
 */
export async function getCachedSurahsBreakdown(): Promise<CachedSurahAudioEntry[]> {
  if (!isCacheStorageAvailable()) return [];
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const requests = await cache.keys();
    const grouped = new Map<
      string,
      { surahNumber: number; reciterId: string; reciterName: string; trackCount: number; bytes: number }
    >();

    for (const req of requests) {
      const ayahMatch = req.url.match(/\/data\/([^/]+)\/(\d{3})\d{3}\.mp3$/);
      const fullMatch = req.url.match(/ali-jaber_202205\/(\d{3})\.mp3$/);
      let surahNumber = 0;
      let reciterId = "alafasy";
      let reciterName = "Saved Qari";

      if (ayahMatch) {
        const folder = ayahMatch[1];
        surahNumber = parseInt(ayahMatch[2], 10);
        const reciter = RECITERS.find((r) => r.everyAyahFolder === folder && r.playbackMode !== "full-surah");
        if (reciter) {
          reciterId = reciter.id;
          reciterName = reciter.name;
        } else {
          reciterId = folder;
          reciterName = folder.replace(/_/g, " ");
        }
      } else if (fullMatch) {
        surahNumber = parseInt(fullMatch[1], 10);
        reciterId = "ali_jaber_haram";
        reciterName = "Ali Jaber (Haram Taraweeh)";
      } else {
        continue;
      }

      if (surahNumber < 1 || surahNumber > 114) continue;
      let bytes = 0;
      try {
        const res = await cache.match(req);
        if (res) {
          const blob = await res.blob();
          bytes = blob.size;
        }
      } catch {
        // Ignore individual blob read error
      }

      const key = `${reciterId}:${surahNumber}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.trackCount += 1;
        existing.bytes += bytes;
      } else {
        grouped.set(key, {
          surahNumber,
          reciterId,
          reciterName,
          trackCount: 1,
          bytes,
        });
      }
    }

    return Array.from(grouped.entries())
      .map(([key, item]) => {
        const meta = SURAH_LIST[item.surahNumber - 1];
        return {
          key,
          surahNumber: item.surahNumber,
          surahName: meta?.transliteration || `Surah ${item.surahNumber}`,
          reciterId: item.reciterId,
          reciterName: item.reciterName,
          trackCount: item.trackCount,
          bytes: item.bytes,
          formattedSize: formatBytes(item.bytes),
        };
      })
      .sort((a, b) => a.surahNumber - b.surahNumber || a.reciterName.localeCompare(b.reciterName));
  } catch (error) {
    console.warn("[AudioCache] Error building cached surahs breakdown:", error);
    return [];
  }
}

/**
 * Download all 37 Surahs of Juz 30 (Surahs 78 An-Naba through 114 An-Nas) for the selected Qari.
 */
export async function downloadJuz30Audio(
  reciterId: string,
  onProgress?: (completedSurahs: number, totalSurahs: number, currentSurahName: string) => void,
  signal?: AbortSignal
): Promise<{ completedSurahs: number; failedSurahs: number; aborted: boolean }> {
  const juz30Surahs = SURAH_LIST.filter((s) => s.number >= 78 && s.number <= 114);
  let completedSurahs = 0;
  let failedSurahs = 0;

  for (let i = 0; i < juz30Surahs.length; i++) {
    if (signal?.aborted) {
      return { completedSurahs, failedSurahs, aborted: true };
    }
    const surah = juz30Surahs[i];
    onProgress?.(i, juz30Surahs.length, surah.transliteration);
    const res = await downloadSurahAudio(surah.number, surah.totalAyahs, reciterId);
    if (res.success || res.downloaded > 0) {
      completedSurahs++;
    } else {
      failedSurahs++;
    }
    onProgress?.(i + 1, juz30Surahs.length, surah.transliteration);
  }

  return { completedSurahs, failedSurahs, aborted: Boolean(signal?.aborted) };
}
