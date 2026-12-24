"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { MediaItem, MediaCategory } from "@/types";
import {
  buildScholarScopedSearchLinks,
  CURATED_MEDIA,
  CUSTOM_SCHOLARS_STORAGE_KEY,
  DEFAULT_SELECTED_SCHOLAR_IDS,
  extractYouTubeVideoId,
  isApprovedSunniMediaItem,
  isValidDirectAudioUrl,
  matchQuranRadioChannels,
  matchQuranReciters,
  matchQuranSurahs,
  PopularCreator,
  POPULAR_RECITERS,
  QURAN_RADIO_STREAMS,
  QuranRadioChannel,
  RECENT_MEDIA_KEY,
  RecentMediaEntry,
  recordRecentlyPlayed,
  sanitizeCustomScholars,
  sanitizeSelectedScholarIds,
  ScholarRegionScope,
  SELECTED_SCHOLARS_STORAGE_KEY,
  SUNNI_SCHOLAR_DIRECTORY,
} from "@/data/mediaData";
import { SunniScholarPicker } from "@/components/SunniScholarPicker";
import {
  cacheAudioUrl,
  getAllCachedAudioUrls,
  getOfflineAudioUrl,
  removeCachedAudioUrl,
} from "@/utils/audioCache";
import { RECITERS, SURAH_LIST, getSurahAudioUrl } from "@/data/quranData";
import { MediaQuranLibrary } from "@/components/MediaQuranLibrary";
import { LiveScholarFeeds } from "@/components/LiveScholarFeeds";
import { ScholarSearchResults } from "@/components/ScholarSearchResults";
import {
  parsePlayableMediaLink,
  ScholarSearchSourcesStatus,
  SearchPlayableMediaItem,
  searchPlayableScholarMedia,
  toMediaItemFromSearchResult,
} from "@/utils/scholarFeeds";
import { showToast } from "@/components/ToastHost";
import { startBackgroundAudio, stopBackgroundAudio } from "@/utils/backgroundAudio";
import { useSleepTimer } from "@/hooks/useSleepTimer";
import {
  Play,
  Search,
  Video,
  Clock,
  Sparkles,
  X,
  Tv,
  Heart,
  Volume2,
  Headphones,
  ExternalLink,
  Plus,
  CheckCircle2,
  Layers,
  Radio,
  Trash2,
  Loader2,
  Download,
  History,
  UserCheck,
  Pause,
  BookOpen,
} from "lucide-react";

const CUSTOM_MEDIA_KEY = "noor_custom_media_v1";
const WATCHED_MEDIA_KEY = "noor_watched_media_v1";

type MediaFilterCategory = MediaCategory | "favorites" | "personal";

const CATEGORIES: { id: MediaFilterCategory; label: string; arabicLabel: string }[] = [
  { id: "all", label: "All Media", arabicLabel: "الكل" },
  { id: "favorites", label: "Saved", arabicLabel: "المفضلة" },
  { id: "personal", label: "My Library", arabicLabel: "مكتبتي" },
  { id: "ramadan", label: "Ramadan Series", arabicLabel: "رمضان" },
  { id: "tafseer", label: "Tafseer & Quran", arabicLabel: "تفسير" },
  { id: "lectures", label: "Scholars & Lectures", arabicLabel: "محاضرات" },
  { id: "nasheeds", label: "Nasheeds & Vocals", arabicLabel: "أناشيد" },
  { id: "documentaries", label: "Documentaries", arabicLabel: "وثائقيات" },
  { id: "kids", label: "Kids Content", arabicLabel: "للأطفال" },
  { id: "family", label: "Family & Youth", arabicLabel: "الأسرة" },
];

interface MediaHubProps {
  isTabActive?: boolean;
}

export const MediaHub: React.FC<MediaHubProps> = ({ isTabActive = true }) => {
  const [activeCategory, setActiveCategory] = useState<MediaFilterCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [scholarScope, setScholarScope] = useState<ScholarRegionScope>("nigeria");
  const [customScholars, setCustomScholars] = useState<PopularCreator[]>([]);
  const [selectedScholarIds, setSelectedScholarIds] = useState<string[]>(DEFAULT_SELECTED_SCHOLAR_IDS);
  const [isScholarPickerOpen, setIsScholarPickerOpen] = useState<boolean>(false);
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [isAudioOnlyMode, setIsAudioOnlyMode] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [loadedThumbs, setLoadedThumbs] = useState<Record<string, boolean>>({});
  const [groupBySeries, setGroupBySeries] = useState<boolean>(false);

  // Personal YouTube Library state (hydrated post-mount for zero SSR mismatch)
  const [customMedia, setCustomMedia] = useState<MediaItem[]>([]);
  const [isAddFormOpen, setIsAddFormOpen] = useState<boolean>(false);
  const [modalOfflineAudioUrl, setModalOfflineAudioUrl] = useState<string | null>(null);
  const [newUrlInput, setNewUrlInput] = useState<string>("");
  const [newTitleInput, setNewTitleInput] = useState<string>("");
  const [newSpeakerInput, setNewSpeakerInput] = useState<string>("");
  const [newSeriesInput, setNewSeriesInput] = useState<string>("");
  const [newCategoryInput, setNewCategoryInput] = useState<Exclude<MediaCategory, "all">>("lectures");
  const [isFetchingOembed, setIsFetchingOembed] = useState<boolean>(false);

  // Watched lectures tracking
  const [watchedIds, setWatchedIds] = useState<string[]>([]);

  // Direct MP3 Quran Audio Radio / Full 114-Surah Library player + offline Cache Storage tracking
  const [selectedReciterId, setSelectedReciterId] = useState<string>("alafasy");
  const [activeRadioId, setActiveRadioId] = useState<string | null>(null);
  const [activeRadioMeta, setActiveRadioMeta] = useState<QuranRadioChannel | null>(null);
  const [isRadioPlaying, setIsRadioPlaying] = useState<boolean>(false);
  const [isRadioLoading, setIsRadioLoading] = useState<boolean>(false);
  const [cachedAudioMap, setCachedAudioMap] = useState<Record<string, boolean>>({});
  const [downloadingAudioMap, setDownloadingAudioMap] = useState<Record<string, boolean>>({});
  const [juz30Progress, setJuz30Progress] = useState<{ active: boolean; done: number; total: number }>({
    active: false,
    done: 0,
    total: 37,
  });
  const [activeSpeakerFilter, setActiveSpeakerFilter] = useState<string>("");
  const [quranLibraryFocus, setQuranLibraryFocus] = useState<{
    query: string;
    nonce: number;
    mode?: "all" | "quick";
  } | null>(null);
  const radioAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const activeSurahNumberRef = useRef<number | null>(null);
  const juz30CancelRef = useRef<boolean>(false);
  const lecturesGridRef = useRef<HTMLDivElement | null>(null);
  const unifiedAudioRef = useRef<HTMLDivElement | null>(null);
  const playableResultsRef = useRef<HTMLDivElement | null>(null);

  // Live playable scholar media search state (YouTube RSS + Podcasts + Archive.org MP3)
  const [playableSearchQuery, setPlayableSearchQuery] = useState<string>("");
  const [playableResults, setPlayableResults] = useState<SearchPlayableMediaItem[]>([]);
  const [isSearchingPlayable, setIsSearchingPlayable] = useState<boolean>(false);
  const [playableError, setPlayableError] = useState<string>("");
  const [playableSourcesStatus, setPlayableSourcesStatus] =
    useState<ScholarSearchSourcesStatus | null>(null);
  const [showHeaderExternalLinks, setShowHeaderExternalLinks] = useState<boolean>(false);

  const handleChangeReciterId = (reciterId: string) => {
    setSelectedReciterId(reciterId);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_media_quran_reciter_v1", reciterId);
    }
  };

  // Chronological Recently Played history
  const [recentHistory, setRecentHistory] = useState<RecentMediaEntry[]>([]);

  const pushRecentlyPlayed = (id: string, kind: "video" | "radio") => {
    setRecentHistory((prev) => {
      const next = recordRecentlyPlayed(prev, { id, kind });
      if (typeof window !== "undefined") {
        localStorage.setItem(RECENT_MEDIA_KEY, JSON.stringify(next));
      }
      return next;
    });
  };

  const clearRecentlyPlayed = () => {
    setRecentHistory([]);
    if (typeof window !== "undefined") {
      localStorage.removeItem(RECENT_MEDIA_KEY);
    }
  };

  const openVideoMedia = (item: MediaItem) => {
    pushRecentlyPlayed(item.id, "video");
    setSelectedMedia(item);
  };

  const runPlayableScholarSearch = useCallback(async (rawQuery: string) => {
    const clean = rawQuery.trim();
    if (clean.length < 2) {
      showToast("Enter at least 2 letters to search playable scholar lectures.", "info");
      return;
    }
    setPlayableSearchQuery(clean);
    setPlayableError("");
    setIsSearchingPlayable(true);
    setTimeout(() => {
      playableResultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsSearchingPlayable(false);
      setPlayableResults([]);
      setPlayableSourcesStatus(null);
      setPlayableError("You are offline. Connect to search new playable scholar lectures.");
      return;
    }

    try {
      const res = await searchPlayableScholarMedia(clean, 18);
      setPlayableResults(res.items);
      setPlayableSourcesStatus(res.sourcesStatus);
    } catch {
      setPlayableResults([]);
      setPlayableSourcesStatus(null);
      setPlayableError("Could not reach the scholar media search service right now. Try again shortly.");
    } finally {
      setIsSearchingPlayable(false);
    }
  }, []);

  const clearPlayableScholarSearch = useCallback(() => {
    setPlayableSearchQuery("");
    setPlayableResults([]);
    setPlayableError("");
    setPlayableSourcesStatus(null);
    setIsSearchingPlayable(false);
  }, []);

  const handleSaveDiscoveredMedia = useCallback(
    (entry: SearchPlayableMediaItem) => {
      const newKey =
        entry.youtubeId || entry.embedUrl || entry.videoUrl || entry.audioUrl || entry.id;
      const alreadySaved = customMedia.some(
        (m) => (m.youtubeId || m.embedUrl || m.videoUrl || m.audioUrl || m.id) === newKey
      );
      if (alreadySaved) {
        showToast("Already saved in My Library.", "info");
        return;
      }
      const savedItem = toMediaItemFromSearchResult(entry, true);
      const updated = [savedItem, ...customMedia];
      setCustomMedia(updated);
      if (typeof window !== "undefined") {
        localStorage.setItem(CUSTOM_MEDIA_KEY, JSON.stringify(updated));
      }
      showToast(`Saved "${entry.title}" to My Library.`, "success");
    },
    [customMedia]
  );

  const savedMediaKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const item of customMedia) {
      const k = item.youtubeId || item.embedUrl || item.videoUrl || item.audioUrl || item.id;
      if (k) keys.add(k);
    }
    return keys;
  }, [customMedia]);

  useEffect(() => {
    const audioEl = radioAudioRef.current;
    return () => {
      if (audioEl) {
        audioEl.pause();
        audioEl.removeAttribute("src");
      }
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }
      stopBackgroundAudio("media");
    };
  }, []);

  // Sync Android foreground service + lock-screen MediaSession for Direct Quran Audio Radio & Full 114-Surah MP3s
  useEffect(() => {
    const channel =
      activeRadioMeta ||
      (activeRadioId
        ? QURAN_RADIO_STREAMS.find((c) => c.id === activeRadioId) || null
        : null);

    if (isRadioPlaying && channel) {
      startBackgroundAudio("media", channel.title, `${channel.reciter} • Noor Quran Radio`);
    } else if (!selectedMedia?.audioUrl) {
      stopBackgroundAudio("media");
    }

    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !channel) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: channel.title,
        artist: channel.reciter,
        album: "Noor Companion • Full Quran MP3",
        artwork: [
          { src: "./icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "./icons/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      });
      navigator.mediaSession.playbackState = isRadioPlaying ? "playing" : "paused";
      navigator.mediaSession.setActionHandler("play", () => {
        const audio = radioAudioRef.current;
        if (audio && audio.paused) {
          audio.play().catch(() => {});
        }
      });
      navigator.mediaSession.setActionHandler("pause", () => {
        const audio = radioAudioRef.current;
        if (audio && !audio.paused) {
          audio.pause();
          setIsRadioPlaying(false);
        }
      });
      navigator.mediaSession.setActionHandler("stop", () => {
        const audio = radioAudioRef.current;
        if (audio) {
          audio.pause();
          audio.currentTime = 0;
        }
        activeSurahNumberRef.current = null;
        setIsRadioPlaying(false);
        setIsRadioLoading(false);
        stopBackgroundAudio("media");
      });
    } catch {
      // Ignore unsupported MediaSession implementations
    }
  }, [activeRadioId, activeRadioMeta, isRadioPlaying, selectedMedia]);

  // Hydrate saved reciter preference and scan Cache Storage once for all 114 surahs + custom URLs
  useEffect(() => {
    let cancelled = false;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("noor_media_quran_reciter_v1");
      if (saved && RECITERS.some((r) => r.id === saved)) {
        queueMicrotask(() => {
          if (!cancelled) setSelectedReciterId(saved);
        });
      }
    }
    getAllCachedAudioUrls().then((urlSet) => {
      if (cancelled) return;
      const map: Record<string, boolean> = {};
      for (const u of urlSet) map[u] = true;
      setCachedAudioMap(map);
    });
    return () => {
      cancelled = true;
    };
  }, [customMedia, selectedReciterId]);

  const handleMediaSleepExpire = useCallback(
    (reason: "countdown" | "end-of-surah" | "end-of-quran") => {
      const audio = radioAudioRef.current;
      if (audio) {
        audio.pause();
        try {
          audio.volume = 1;
        } catch {
          // Ignore read-only volume platforms
        }
      }
      activeSurahNumberRef.current = null;
      setIsRadioPlaying(false);
      setIsRadioLoading(false);
      stopBackgroundAudio("media");
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        try {
          navigator.mediaSession.playbackState = "paused";
        } catch {
          // Ignore unsupported MediaSession implementations
        }
      }
      showToast(
        reason === "end-of-quran"
          ? "Sleep timer ended at the end of the Quran (Surah An-Nas)."
          : reason === "end-of-surah"
          ? "Sleep timer ended at the end of the Surah."
          : "Sleep timer finished. Quran audio paused.",
        "info"
      );
    },
    []
  );

  const mediaSleepTimer = useSleepTimer({
    getAudioEl: useCallback(() => radioAudioRef.current, []),
    onExpire: handleMediaSleepExpire,
  });

  const handleToggleRadio = async (channel: QuranRadioChannel, surahNumber?: number) => {
    const audio = radioAudioRef.current;
    if (!audio) return;

    if (activeRadioId === channel.id && isRadioPlaying) {
      audio.pause();
      try {
        audio.volume = 1;
      } catch {
        // Ignore read-only volume platforms
      }
      setIsRadioPlaying(false);
      setIsRadioLoading(false);
      return;
    }

    try {
      audio.volume = 1;
    } catch {
      // Ignore read-only volume platforms
    }

    pushRecentlyPlayed(channel.id, "radio");
    setActiveRadioId(channel.id);
    setActiveRadioMeta(channel);
    activeSurahNumberRef.current = surahNumber ?? null;
    setIsRadioLoading(true);

    // Prefer offline cached Blob URL when available
    const offlineUrl = await getOfflineAudioUrl(channel.streamUrl);
    if (activeBlobUrlRef.current && activeBlobUrlRef.current !== offlineUrl) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    const targetSrc = offlineUrl || channel.streamUrl;
    if (offlineUrl) {
      activeBlobUrlRef.current = offlineUrl;
    }

    if (audio.src !== targetSrc) {
      audio.src = targetSrc;
      audio.load();
    }
    audio.play().catch(() => {
      setIsRadioLoading(false);
      setIsRadioPlaying(false);
      showToast(
        offlineUrl
          ? "Unable to start cached audio playback."
          : "Unable to start audio stream right now.",
        "info"
      );
    });
  };

  const handleDownloadJuz30 = async () => {
    const reciter = RECITERS.find((r) => r.id === selectedReciterId) || RECITERS[0];
    juz30CancelRef.current = false;
    setJuz30Progress({ active: true, done: 0, total: 37 });
    let saved = 0;
    for (let s = 78; s <= 114; s++) {
      if (juz30CancelRef.current) break;
      const url = getSurahAudioUrl(s, reciter.id);
      if (!cachedAudioMap[url]) {
        const ok = await cacheAudioUrl(url);
        if (ok) {
          saved++;
          setCachedAudioMap((prev) => ({ ...prev, [url]: true }));
        }
      } else {
        saved++;
      }
      setJuz30Progress({ active: true, done: s - 77, total: 37 });
    }
    const wasCancelled = juz30CancelRef.current;
    setJuz30Progress({ active: false, done: 0, total: 37 });
    showToast(
      wasCancelled
        ? `Paused Juz 30 download (${saved} saved for ${reciter.name}).`
        : `Juz 30 saved offline for ${reciter.name} (${saved}/37).`,
      wasCancelled ? "info" : "success"
    );
  };

  const handleCancelJuz30 = () => {
    juz30CancelRef.current = true;
  };

  const handleToggleCacheDirectAudio = async (
    url: string,
    title: string,
    e?: React.MouseEvent
  ) => {
    e?.stopPropagation();
    if (cachedAudioMap[url]) {
      await removeCachedAudioUrl(url);
      setCachedAudioMap((prev) => ({ ...prev, [url]: false }));
      showToast(`Removed offline copy of "${title}".`, "info");
      return;
    }
    setDownloadingAudioMap((prev) => ({ ...prev, [url]: true }));
    const ok = await cacheAudioUrl(url);
    setDownloadingAudioMap((prev) => ({ ...prev, [url]: false }));
    if (ok) {
      setCachedAudioMap((prev) => ({ ...prev, [url]: true }));
      showToast(`Saved "${title}" for offline listening.`, "success");
    } else {
      showToast("Could not cache this audio offline (CORS or network restriction).", "error");
    }
  };

  // Bookmarking favorites in localStorage (hydrated post-mount)
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const rawCustom = localStorage.getItem(CUSTOM_MEDIA_KEY);
        if (rawCustom) setCustomMedia(JSON.parse(rawCustom));
        const rawWatched = localStorage.getItem(WATCHED_MEDIA_KEY);
        if (rawWatched) setWatchedIds(JSON.parse(rawWatched));
        const rawRecent = localStorage.getItem(RECENT_MEDIA_KEY);
        if (rawRecent) setRecentHistory(JSON.parse(rawRecent) as RecentMediaEntry[]);
        const rawCustomScholars = localStorage.getItem(CUSTOM_SCHOLARS_STORAGE_KEY);
        const loadedCustomScholars = rawCustomScholars
          ? sanitizeCustomScholars(JSON.parse(rawCustomScholars))
          : [];
        if (loadedCustomScholars.length > 0) setCustomScholars(loadedCustomScholars);
        const rawScholars = localStorage.getItem(SELECTED_SCHOLARS_STORAGE_KEY);
        if (rawScholars) {
          setSelectedScholarIds(
            sanitizeSelectedScholarIds(JSON.parse(rawScholars), loadedCustomScholars)
          );
        }
        const rawFav = localStorage.getItem("noor_media_favorites");
        if (rawFav) setFavoriteIds(JSON.parse(rawFav));
      } catch {
        // Ignore malformed localStorage payloads
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let activeUrl: string | null = null;
    let cancelled = false;
    const targetUrl = selectedMedia?.audioUrl;
    if (!targetUrl) return;
    getOfflineAudioUrl(targetUrl).then((blobUrl) => {
      if (cancelled) {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        return;
      }
      activeUrl = blobUrl;
      setModalOfflineAudioUrl(blobUrl);
    });
    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      setModalOfflineAudioUrl(null);
    };
  }, [selectedMedia]);

  useEffect(() => {
    if (!selectedMedia) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedMedia(null);
        setIsAudioOnlyMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedMedia]);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    let updated: string[];
    if (favoriteIds.includes(id)) {
      updated = favoriteIds.filter((item) => item !== id);
    } else {
      updated = [...favoriteIds, id];
    }
    setFavoriteIds(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_media_favorites", JSON.stringify(updated));
    }
  };

  const toggleWatched = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = watchedIds.includes(id)
      ? watchedIds.filter((item) => item !== id)
      : [...watchedIds, id];
    setWatchedIds(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(WATCHED_MEDIA_KEY, JSON.stringify(updated));
    }
  };

  const handleFetchYouTubeMeta = async () => {
    const vid = extractYouTubeVideoId(newUrlInput);
    if (!vid) {
      showToast("Paste a valid YouTube link or 11-character video ID first.", "info");
      return;
    }
    setIsFetchingOembed(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const watchUrl = `https://www.youtube.com/watch?v=${vid}`;
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
        { signal: controller.signal }
      );
      if (!res.ok) throw new Error("oEmbed unavailable");
      const data = await res.json();
      if (data.title && !newTitleInput.trim()) setNewTitleInput(String(data.title));
      if (data.author_name && !newSpeakerInput.trim()) setNewSpeakerInput(String(data.author_name));
      showToast("Fetched video title from YouTube.", "success");
    } catch {
      showToast("Could not auto-fetch title offline; you can enter it manually below.", "info");
    } finally {
      clearTimeout(timer);
      setIsFetchingOembed(false);
    }
  };

  const handleSaveCustomVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLink = parsePlayableMediaLink(newUrlInput);
    const vid = parsedLink?.youtubeId || extractYouTubeVideoId(newUrlInput);
    const directAudio =
      parsedLink?.audioUrl || (!vid && isValidDirectAudioUrl(newUrlInput) ? newUrlInput.trim() : null);
    const directVideo = parsedLink?.videoUrl || null;
    const embedUrl = parsedLink?.embedUrl || null;
    if (!vid && !directAudio && !directVideo && !embedUrl) {
      showToast(
        "Paste a YouTube, Dailymotion, TikTok, Facebook video, Mixlr, SoundCloud, or HTTPS MP3/MP4 link.",
        "error"
      );
      return;
    }
    const label = parsedLink?.label || (vid ? "YouTube" : directAudio ? "Direct Audio" : "Media");
    const item: MediaItem = {
      id: `custom-${Date.now()}`,
      title: newTitleInput.trim() || `Saved ${label} Lecture`,
      speakerOrArtist: newSpeakerInput.trim() || "Personal Library",
      category: newCategoryInput,
      duration: directAudio
        ? "Direct Audio"
        : directVideo
        ? "Direct Video"
        : embedUrl
        ? `${label} Embed`
        : "Personal",
      youtubeId: vid || undefined,
      embedUrl: embedUrl || undefined,
      videoUrl: directVideo || undefined,
      audioUrl: directAudio || undefined,
      thumbnailUrl:
        parsedLink?.thumbnailUrl || (vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : ""),
      description: directAudio
        ? "Direct HTTPS audio stream saved to My Library (supports offline caching when server allows CORS)."
        : directVideo
        ? "Direct HTTPS MP4/WebM video lecture saved to My Library. Plays inside Noor."
        : embedUrl
        ? `Embedded ${label} media saved to My Library. Plays inside Noor.`
        : "Saved to your local personal media library (backed up with Noor JSON export).",
      seriesName: newSeriesInput.trim() || "My Personal Library",
      isCustom: true,
    };
    const updated = [item, ...customMedia];
    setCustomMedia(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(CUSTOM_MEDIA_KEY, JSON.stringify(updated));
    }
    setNewUrlInput("");
    setNewTitleInput("");
    setNewSpeakerInput("");
    setNewSeriesInput("");
    setIsAddFormOpen(false);
    showToast(`Added "${item.title}" to My Library.`, "success");
  };

  const handleDeleteCustomVideo = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customMedia.filter((m) => m.id !== id);
    setCustomMedia(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem(CUSTOM_MEDIA_KEY, JSON.stringify(updated));
    }
    showToast("Removed video from personal library.", "info");
  };

  const allMediaItems = useMemo(() => [...customMedia, ...CURATED_MEDIA], [customMedia]);

  const filteredMedia = useMemo(() => {
    return allMediaItems.filter((item) => {
      // Strictly limit showcased/searched catalog to approved Sunni scholars, custom added scholars, reciters, family media & saved items
      if (!isApprovedSunniMediaItem(item, customScholars)) return false;
      const matchesCategory =
        activeCategory === "all" ||
        (activeCategory === "favorites"
          ? favoriteIds.includes(item.id)
          : activeCategory === "personal"
          ? Boolean(item.isCustom)
          : item.category === activeCategory);
      const spk = activeSpeakerFilter.toLowerCase().trim();
      const matchesSpeaker =
        !spk ||
        item.speakerOrArtist.toLowerCase().includes(spk) ||
        item.title.toLowerCase().includes(spk);
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.speakerOrArtist.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.seriesName || "").toLowerCase().includes(q);
      return matchesCategory && matchesSpeaker && matchesQuery;
    });
  }, [allMediaItems, activeCategory, activeSpeakerFilter, searchQuery, favoriteIds, customScholars]);

  const resolvedRecentItems = useMemo(() => {
    const results: Array<
      | { kind: "video"; playedAt: number; item: MediaItem }
      | { kind: "radio"; playedAt: number; channel: QuranRadioChannel }
    > = [];
    for (const rec of recentHistory) {
      if (rec.kind === "video") {
        const found = allMediaItems.find((m) => m.id === rec.id);
        if (found) results.push({ kind: "video", playedAt: rec.playedAt, item: found });
      } else {
        const found = QURAN_RADIO_STREAMS.find((c) => c.id === rec.id);
        if (found) results.push({ kind: "radio", playedAt: rec.playedAt, channel: found });
      }
    }
    return results;
  }, [recentHistory, allMediaItems]);

  const groupedBySeries = useMemo(() => {
    const groups = new Map<string, MediaItem[]>();
    for (const item of filteredMedia) {
      const series = item.seriesName || "Standalone Talks";
      const list = groups.get(series) || [];
      list.push(item);
      groups.set(series, list);
    }
    return Array.from(groups.entries());
  }, [filteredMedia]);

  const allSunniScholars = useMemo(
    () => [...SUNNI_SCHOLAR_DIRECTORY, ...customScholars],
    [customScholars]
  );

  const handleChangeSelectedScholars = (nextIds: string[]) => {
    const clean = sanitizeSelectedScholarIds(nextIds, customScholars);
    setSelectedScholarIds(clean);
    if (typeof window !== "undefined") {
      localStorage.setItem(SELECTED_SCHOLARS_STORAGE_KEY, JSON.stringify(clean));
    }
    if (
      activeSpeakerFilter &&
      !allSunniScholars.some(
        (s) => s.query === activeSpeakerFilter && clean.includes(s.id)
      ) &&
      !POPULAR_RECITERS.some((r) => r.query === activeSpeakerFilter)
    ) {
      setActiveSpeakerFilter("");
    }
  };

  const handleAddCustomScholar = (scholar: PopularCreator) => {
    const nextCustom = sanitizeCustomScholars([...customScholars, scholar]);
    setCustomScholars(nextCustom);
    const nextSelected = sanitizeSelectedScholarIds([...selectedScholarIds, scholar.id], nextCustom);
    setSelectedScholarIds(nextSelected);
    if (typeof window !== "undefined") {
      localStorage.setItem(CUSTOM_SCHOLARS_STORAGE_KEY, JSON.stringify(nextCustom));
      localStorage.setItem(SELECTED_SCHOLARS_STORAGE_KEY, JSON.stringify(nextSelected));
    }
    showToast(`Added & pinned ${scholar.name}`, "success");
  };

  const handleRemoveCustomScholar = (id: string) => {
    const removed = customScholars.find((s) => s.id === id);
    const nextCustom = customScholars.filter((s) => s.id !== id);
    setCustomScholars(nextCustom);
    const nextSelected = sanitizeSelectedScholarIds(
      selectedScholarIds.filter((sid) => sid !== id),
      nextCustom
    );
    setSelectedScholarIds(nextSelected);
    if (removed && activeSpeakerFilter === removed.query) setActiveSpeakerFilter("");
    if (typeof window !== "undefined") {
      localStorage.setItem(CUSTOM_SCHOLARS_STORAGE_KEY, JSON.stringify(nextCustom));
      localStorage.setItem(SELECTED_SCHOLARS_STORAGE_KEY, JSON.stringify(nextSelected));
    }
    if (removed) showToast(`Removed ${removed.name}`, "info");
  };

  const pickedNigerianScholars = useMemo(() => {
    const set = new Set(selectedScholarIds);
    return allSunniScholars.filter((s) => s.region === "nigeria" && set.has(s.id));
  }, [allSunniScholars, selectedScholarIds]);

  const pickedGlobalScholars = useMemo(() => {
    const set = new Set(selectedScholarIds);
    return allSunniScholars.filter((s) => s.region === "global" && set.has(s.id));
  }, [allSunniScholars, selectedScholarIds]);

  const otherCategoryMatchCount = useMemo(() => {
    if (activeCategory === "all") return 0;
    const spk = activeSpeakerFilter.toLowerCase().trim();
    const q = searchQuery.toLowerCase().trim();
    if (!spk && !q) return 0;
    return allMediaItems.filter((item) => {
      if (!isApprovedSunniMediaItem(item, customScholars)) return false;
      const matchesSpeaker =
        !spk ||
        item.speakerOrArtist.toLowerCase().includes(spk) ||
        item.title.toLowerCase().includes(spk);
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.speakerOrArtist.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.seriesName || "").toLowerCase().includes(q);
      return matchesSpeaker && matchesQuery;
    }).length;
  }, [allMediaItems, activeCategory, activeSpeakerFilter, searchQuery, customScholars]);

  const scopedPlatformLinks = useMemo(() => {
    return buildScholarScopedSearchLinks(searchQuery, activeSpeakerFilter, scholarScope);
  }, [searchQuery, activeSpeakerFilter, scholarScope]);

  const selectedReciter = useMemo(
    () => RECITERS.find((r) => r.id === selectedReciterId) || RECITERS[0],
    [selectedReciterId]
  );

  const matchedRadioChannels = useMemo(
    () => matchQuranRadioChannels(QURAN_RADIO_STREAMS, searchQuery),
    [searchQuery]
  );

  const matchedSurahs = useMemo(
    () => matchQuranSurahs(SURAH_LIST, searchQuery),
    [searchQuery]
  );

  const matchedReciters = useMemo(
    () => matchQuranReciters(RECITERS, searchQuery),
    [searchQuery]
  );

  const hasUnifiedAudioMatches =
    Boolean(searchQuery.trim()) &&
    (matchedRadioChannels.length > 0 || matchedSurahs.length > 0 || matchedReciters.length > 0);

  const handleOpenQuranLibrary = (mode: "all" | "quick" = "all", query = searchQuery) => {
    setQuranLibraryFocus({ query: query.trim(), nonce: Date.now(), mode });
  };

  const featuredItem = useMemo(() => {
    return CURATED_MEDIA.find((item) => item.isFeatured) || CURATED_MEDIA[0];
  }, []);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <audio
        ref={radioAudioRef}
        preload="none"
        className="hidden"
        onPlaying={() => {
          setIsRadioLoading(false);
          setIsRadioPlaying(true);
        }}
        onEnded={() => {
          if (mediaSleepTimer.consumeEndOfSurah(activeSurahNumberRef.current ?? undefined)) {
            return;
          }
          const curNum = activeSurahNumberRef.current;
          if (curNum) {
            const nextNum = curNum >= 114 ? 1 : curNum + 1;
            const nextSurah = SURAH_LIST.find((s) => s.number === nextNum);
            const reciter = RECITERS.find((r) => r.id === selectedReciterId) || RECITERS[0];
            if (nextSurah) {
              const nextChannel: QuranRadioChannel = {
                id: `surah-${reciter.id}-${nextSurah.number}`,
                title: `${nextSurah.number}. Surah ${nextSurah.transliteration}`,
                reciter: reciter.name,
                arabicTitle: nextSurah.name,
                streamUrl: getSurahAudioUrl(nextSurah.number, reciter.id),
                badge: "Full Surah MP3",
              };
              handleToggleRadio(nextChannel, nextSurah.number);
              return;
            }
          }
          setIsRadioPlaying(false);
          setIsRadioLoading(false);
        }}
        onError={() => {
          setIsRadioPlaying(false);
          setIsRadioLoading(false);
          showToast("Quran MP3 stream unavailable offline. Connect to stream.", "error");
        }}
      />
      {/* Media Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border border-white/[0.08] shadow-2xl backdrop-blur-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            <Tv className="w-3.5 h-3.5 text-emerald-400" />
            <span>Islamic Media & Reflection Hub</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Curated Lectures, Tafseer & Nasheeds
          </h2>
          <p className="text-xs text-slate-400 max-w-xl">
            Distraction-free spiritual content from reputable scholars and reciters. Watch Ramadan series, Quranic reflections, and heart-softening reminders.
          </p>
        </div>

        {/* Unified Search Input (Lectures + 114 Surahs + Radio + Reciters) + Sunni Scholar-Scoped Links */}
        <div className="w-full md:w-96 space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchQuery.trim().length >= 2) {
                  e.preventDefault();
                  void runPlayableScholarSearch(searchQuery);
                }
              }}
              placeholder="Search lectures, surahs, radio, or scholars..."
              aria-label="Search lectures, Quran surahs, radio, and scholars"
              className="w-full bg-slate-950/80 border border-white/[0.08] rounded-2xl pl-10 pr-9 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {(searchQuery.trim() || activeSpeakerFilter) && (
            <div className="rounded-2xl bg-slate-950/75 border border-white/[0.08] p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => lecturesGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition"
                  >
                    {filteredMedia.length} lecture{filteredMedia.length === 1 ? "" : "s"}
                  </button>
                  {searchQuery.trim() && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleOpenQuranLibrary("all")}
                        className={`px-2 py-0.5 rounded-lg font-semibold transition ${
                          matchedSurahs.length > 0
                            ? "bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-600/45"
                            : "bg-slate-800/80 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {matchedSurahs.length} surah{matchedSurahs.length === 1 ? "" : "s"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (matchedRadioChannels.length > 0) {
                            unifiedAudioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }
                        }}
                        className={`px-2 py-0.5 rounded-lg font-semibold transition ${
                          matchedRadioChannels.length > 0
                            ? "bg-teal-600/30 border border-teal-500/40 text-teal-200 hover:bg-teal-600/45"
                            : "bg-slate-800/80 text-slate-400 cursor-default"
                        }`}
                      >
                        {matchedRadioChannels.length} radio
                      </button>
                      {matchedReciters.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            unifiedAudioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                          }
                          className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-500/35 text-emerald-200 hover:bg-emerald-500/35 font-semibold transition"
                        >
                          {matchedReciters.length} reciter{matchedReciters.length === 1 ? "" : "s"}
                        </button>
                      )}
                    </>
                  )}
                </div>
                {!activeSpeakerFilter && (
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: "nigeria", label: "NG Sunni" },
                        { id: "global", label: "Global" },
                        { id: "all", label: "All Sunni" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScholarScope(opt.id)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition ${
                          scholarScope === opt.id
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-800 text-slate-300 hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void runPlayableScholarSearch(searchQuery.trim() || activeSpeakerFilter)}
                  disabled={isSearchingPlayable}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-[11px] text-white font-bold shadow transition disabled:opacity-60"
                >
                  {isSearchingPlayable ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Play className="w-3 h-3 fill-white shrink-0" />
                  )}
                  <span>Find Playable Lectures (In-App)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHeaderExternalLinks((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200 font-semibold transition"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span>{showHeaderExternalLinks ? "Hide Sites" : `More Sites (${scopedPlatformLinks.length})`}</span>
                </button>
              </div>
              {showHeaderExternalLinks && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {scopedPlatformLinks.map((link) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] text-emerald-200 font-semibold transition"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span>{link.label}</span>
                    </a>
                  ))}
                </div>
              )}
              <p className="text-[10px] text-slate-400 leading-snug">
                Plays directly inside Noor using YouTube Official RSS, Apple Podcasts MP3, Internet Archive MP3/MP4, and Dailymotion for {activeSpeakerFilter || (scholarScope === "nigeria" ? "Nigerian Sunni scholars" : scholarScope === "global" ? "global Sunni scholars" : "Sunni scholars")}.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Live Playable Scholar Media Results (YouTube Official + Podcasts MP3 + Archive MP3) */}
      <div ref={playableResultsRef}>
        <ScholarSearchResults
          activeQuery={playableSearchQuery}
          items={playableResults}
          isLoading={isSearchingPlayable}
          errorMsg={playableError}
          sourcesStatus={playableSourcesStatus}
          savedMediaKeys={savedMediaKeys}
          platformLinks={scopedPlatformLinks}
          onPlayItem={openVideoMedia}
          onSaveItem={handleSaveDiscoveredMedia}
          onRetry={() => void runPlayableScholarSearch(playableSearchQuery)}
          onClear={clearPlayableScholarSearch}
        />
      </div>

      {/* Unified Quick Results (Surahs, Direct Radio, and Reciters matching top search) */}
      {hasUnifiedAudioMatches && (
        <div
          ref={unifiedAudioRef}
          data-testid="unified-audio-results"
          className="scroll-mt-20 rounded-3xl bg-slate-900/85 border border-emerald-500/35 p-4 space-y-4 shadow-xl"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Search className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Quran &amp; Radio Matches for &ldquo;{searchQuery.trim()}&rdquo;</span>
            </div>
            {matchedSurahs.length > 0 && (
              <button
                type="button"
                onClick={() => handleOpenQuranLibrary("all")}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[11px] font-bold text-emerald-200 transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  Open {matchedSurahs.length > 6 ? `all ${matchedSurahs.length} ` : ""}in Full 114
                </span>
              </button>
            )}
          </div>

          {matchedReciters.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Matching Quran Reciters</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {matchedReciters.map((rec) => {
                  const isActive = rec.id === selectedReciterId;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        handleChangeReciterId(rec.id);
                        handleOpenQuranLibrary("all", "");
                        showToast(`Switched Full Quran MP3 reciter to ${rec.name}.`, "success");
                      }}
                      className={`w-full sm:w-auto flex items-center justify-between gap-3 px-3.5 py-2 rounded-2xl border text-left text-xs font-semibold transition ${
                        isActive
                          ? "bg-emerald-700 border-emerald-400 text-white"
                          : "bg-slate-950/80 border-slate-700 text-emerald-200 hover:border-emerald-500/50"
                      }`}
                    >
                      <span className="flex flex-col sm:flex-row sm:items-center sm:gap-2 min-w-0">
                        <span className="truncate">{rec.name}</span>
                        <span className="font-arabic text-[11px] opacity-85 truncate">{rec.arabicName}</span>
                      </span>
                      {isActive && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {matchedRadioChannels.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-300">
                <Radio className="w-3.5 h-3.5 text-teal-400" />
                <span>Direct Quran Radio ({matchedRadioChannels.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedRadioChannels.map((ch) => {
                  const isCurrent = activeRadioId === ch.id;
                  const playingThis = isCurrent && isRadioPlaying;
                  const isCached = Boolean(cachedAudioMap[ch.streamUrl]);
                  const isDownloading = Boolean(downloadingAudioMap[ch.streamUrl]);
                  return (
                    <div
                      key={ch.id}
                      className={`rounded-2xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition ${
                        playingThis
                          ? "bg-emerald-950/80 border-emerald-400"
                          : "bg-slate-950/75 border-slate-800 hover:border-teal-500/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleRadio(ch)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <Radio className="w-4 h-4 text-teal-400 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">{ch.title}</span>
                            {isCached && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-300 uppercase shrink-0">
                                Offline
                              </span>
                            )}
                          </span>
                          <span className="block text-[11px] text-slate-400 truncate">
                            {ch.reciter}
                          </span>
                        </span>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleToggleCacheDirectAudio(ch.streamUrl, ch.title, e)}
                          disabled={isDownloading}
                          aria-label={isCached ? `Remove offline ${ch.title}` : `Download ${ch.title} offline`}
                          className={`w-8 h-8 rounded-full flex items-center justify-center border transition ${
                            isCached
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-rose-500/20 hover:text-rose-300"
                              : "bg-slate-900 border-slate-700 text-slate-300 hover:text-emerald-300"
                          }`}
                        >
                          {isDownloading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isCached ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleRadio(ch)}
                          aria-label={playingThis ? `Pause ${ch.title}` : `Play ${ch.title}`}
                          className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                            playingThis ? "bg-rose-600 text-white" : "bg-emerald-700 text-white"
                          }`}
                        >
                          {isCurrent && isRadioLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : playingThis ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {matchedSurahs.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                <span className="font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Full Surah MP3 ({matchedSurahs.length})</span>
                </span>
                <span className="text-slate-400">Reciter: {selectedReciter.name}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedSurahs.slice(0, 6).map((surah) => {
                  const url = getSurahAudioUrl(surah.number, selectedReciter.id);
                  const id = `surah-${selectedReciter.id}-${surah.number}`;
                  const isCurrent = activeRadioId === id;
                  const playingThis = isCurrent && isRadioPlaying;
                  const isCached = Boolean(cachedAudioMap[url]);
                  const isDownloading = Boolean(downloadingAudioMap[url]);
                  const channel: QuranRadioChannel = {
                    id,
                    title: `${surah.number}. Surah ${surah.transliteration}`,
                    reciter: selectedReciter.name,
                    arabicTitle: surah.name,
                    streamUrl: url,
                    badge: "Full Surah MP3",
                  };
                  return (
                    <div
                      key={surah.number}
                      className={`rounded-2xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition ${
                        playingThis
                          ? "bg-emerald-950/80 border-emerald-400"
                          : "bg-slate-950/75 border-slate-800 hover:border-emerald-500/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleRadio(channel, surah.number)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <span className="shrink-0 w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-bold flex items-center justify-center">
                          {surah.number}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">
                              {surah.transliteration}
                            </span>
                            {isCached && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-300 uppercase shrink-0">
                                Saved
                              </span>
                            )}
                          </span>
                          <span className="block text-[11px] text-slate-400 truncate">
                            {surah.translation} · {surah.totalAyahs} ayahs
                          </span>
                        </span>
                        <span className="hidden sm:inline font-arabic text-sm text-emerald-300 shrink-0">
                          {surah.name}
                        </span>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleToggleCacheDirectAudio(url, channel.title, e)}
                          disabled={isDownloading}
                          aria-label={isCached ? `Delete offline ${channel.title}` : `Download ${channel.title} offline`}
                          className={`w-8 h-8 rounded-full flex items-center justify-center border transition ${
                            isCached
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-rose-500/20 hover:text-rose-300"
                              : "bg-slate-900 border-slate-700 text-slate-300 hover:text-emerald-300"
                          }`}
                        >
                          {isDownloading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isCached ? (
                            <Trash2 className="w-3.5 h-3.5" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleRadio(channel, surah.number)}
                          aria-label={playingThis ? `Pause ${channel.title}` : `Play ${channel.title}`}
                          className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                            playingThis ? "bg-rose-600 text-white" : "bg-emerald-700 text-white"
                          }`}
                        >
                          {isCurrent && isRadioLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : playingThis ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {matchedSurahs.length > 6 && (
                <button
                  type="button"
                  onClick={() => handleOpenQuranLibrary("all")}
                  className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 underline underline-offset-4"
                >
                  Show all {matchedSurahs.length} matching surahs in the Full 114 Library
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Recently Played Chronological Strip */}
      {resolvedRecentItems.length > 0 && (
        <div className="rounded-3xl bg-slate-900/75 border border-white/[0.08] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
              <History className="w-4 h-4 text-emerald-400" />
              <span>Recently Played</span>
            </div>
            <button
              type="button"
              onClick={clearRecentlyPlayed}
              className="text-[11px] text-slate-400 hover:text-rose-300 font-medium transition"
            >
              Clear
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {resolvedRecentItems.map((entry) => {
              if (entry.kind === "radio") {
                return (
                  <button
                    key={`rec-radio-${entry.channel.id}`}
                    type="button"
                    onClick={() => handleToggleRadio(entry.channel)}
                    className="shrink-0 min-w-[180px] max-w-[210px] px-3 py-2 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/45 text-left transition flex items-center gap-2.5"
                  >
                    <Radio className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {entry.channel.title}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {entry.channel.reciter}
                      </div>
                    </div>
                  </button>
                );
              }
              return (
                <button
                  key={`rec-vid-${entry.item.id}`}
                  type="button"
                  onClick={() => openVideoMedia(entry.item)}
                  className="shrink-0 min-w-[180px] max-w-[220px] px-3 py-2 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/45 text-left transition flex items-center gap-2.5"
                >
                  <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {entry.item.title}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {entry.item.speakerOrArtist}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Direct Quran Audio Radio / Full 114-Surah Offline-Ready MP3 Library */}
      <MediaQuranLibrary
        selectedReciterId={selectedReciterId}
        onChangeReciterId={handleChangeReciterId}
        activeRadioId={activeRadioId}
        isRadioPlaying={isRadioPlaying}
        isRadioLoading={isRadioLoading}
        cachedAudioMap={cachedAudioMap}
        downloadingAudioMap={downloadingAudioMap}
        onTogglePlay={handleToggleRadio}
        onToggleCache={handleToggleCacheDirectAudio}
        juz30Progress={juz30Progress}
        onDownloadJuz30={handleDownloadJuz30}
        onCancelJuz30={handleCancelJuz30}
        focusRequest={quranLibraryFocus}
        sleepTimer={mediaSleepTimer}
      />

      {/* Sunni Scholars & Reciters Strip (Nigerian Sunni First, Then Global Sunni) */}
      <div className="space-y-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Nigerian Sunni Scholars</span>
            </div>
            <div className="flex items-center gap-2">
              {activeSpeakerFilter && (
                <button
                  type="button"
                  onClick={() => setActiveSpeakerFilter("")}
                  className="text-[11px] text-emerald-300 hover:underline font-medium"
                >
                  Clear filter ({activeSpeakerFilter})
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsScholarPickerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[11px] font-bold text-emerald-200 active:scale-95 transition"
              >
                <Search className="w-3 h-3" />
                <span>
                  Pick / Add Scholars ({selectedScholarIds.length})
                </span>
              </button>
            </div>
          </div>
          {pickedNigerianScholars.length === 0 ? (
            <button
              type="button"
              onClick={() => setIsScholarPickerOpen(true)}
              className="w-full p-3 rounded-2xl border border-dashed border-slate-700 text-xs text-slate-400 hover:text-emerald-300 hover:border-emerald-500/40 transition text-left"
            >
              No Nigerian Sunni scholars pinned yet. Tap to search &amp; pick from 34 scholars.
            </button>
          ) : (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {pickedNigerianScholars.map((spk) => {
              const active = activeSpeakerFilter === spk.query;
              return (
                <button
                  key={spk.id}
                  type="button"
                  onClick={() => {
                    if (active) {
                      setActiveSpeakerFilter("");
                      clearPlayableScholarSearch();
                    } else {
                      setActiveSpeakerFilter(spk.query);
                      void runPlayableScholarSearch(spk.query || spk.name);
                    }
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-2xl border flex items-center gap-2 text-left transition active:scale-95 ${
                    active
                      ? "bg-emerald-700/80 border-emerald-400 text-white"
                      : "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-emerald-500/40"
                  }`}
                >
                  <span className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/35 text-emerald-200 text-[11px] font-bold flex items-center justify-center">
                    {spk.name
                      .split(" ")
                      .filter((w) => !["Dr.", "Prof.", "Sheikh"].includes(w))
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </span>
                  <div>
                    <div className="text-xs font-semibold leading-tight">{spk.name}</div>
                    <div className="text-[10px] opacity-75">
                      NG • {spk.language || spk.badge} • {spk.badge}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <UserCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>Global Sunni Scholars &amp; Reciters</span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {pickedGlobalScholars.map((spk) => {
              const active = activeSpeakerFilter === spk.query;
              return (
                <button
                  key={spk.id}
                  type="button"
                  onClick={() => {
                    if (active) {
                      setActiveSpeakerFilter("");
                      clearPlayableScholarSearch();
                    } else {
                      setActiveSpeakerFilter(spk.query);
                      void runPlayableScholarSearch(spk.query || spk.name);
                    }
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-2xl border flex items-center gap-2 text-left transition active:scale-95 ${
                    active
                      ? "bg-emerald-700/80 border-emerald-400 text-white"
                      : "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-emerald-500/40"
                  }`}
                >
                  <span className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/35 text-emerald-200 text-[11px] font-bold flex items-center justify-center">
                    {spk.name
                      .split(" ")
                      .filter((w) => !["Dr.", "Prof.", "Sheikh"].includes(w))
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </span>
                  <div>
                    <div className="text-xs font-semibold leading-tight">{spk.name}</div>
                    <div className="text-[10px] opacity-75">{spk.badge}</div>
                  </div>
                </button>
              );
            })}
            {POPULAR_RECITERS.map((rec) => {
              const matchingRadio = QURAN_RADIO_STREAMS.find((ch) =>
                ch.reciter.toLowerCase().includes(rec.query.toLowerCase())
              );
              const active = activeSpeakerFilter === rec.query;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    if (matchingRadio && activeSpeakerFilter === rec.query) {
                      setActiveSpeakerFilter("");
                      return;
                    }
                    setActiveSpeakerFilter(active ? "" : rec.query);
                    if (matchingRadio && !active) {
                      showToast(`Tap play in Radio above for ${matchingRadio.reciter}.`, "info");
                    }
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-2xl border flex items-center gap-2 text-left transition active:scale-95 ${
                    active
                      ? "bg-teal-700/80 border-teal-400 text-white"
                      : "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-teal-500/40"
                  }`}
                >
                  <span className="w-7 h-7 rounded-full bg-teal-500/20 border border-teal-500/35 text-teal-200 text-[11px] font-bold flex items-center justify-center">
                    {rec.name
                      .split(" ")
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </span>
                  <div>
                    <div className="text-xs font-semibold leading-tight">{rec.name}</div>
                    <div className="text-[10px] opacity-75">Reciter • {rec.badge}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Official YouTube Scholar RSS Feeds (Cloudflare Worker Proxy) */}
      <LiveScholarFeeds isTabActive={isTabActive} onPlayItem={openVideoMedia} />

      {/* Categories Filter Bar + Personal YouTube Add + Group by Series Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none flex-1 min-w-0">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all duration-200 active:scale-95 border ${
                  isActive
                    ? "bg-gradient-to-r from-emerald-700 to-teal-700 border-emerald-500 text-white shadow-md shadow-emerald-700/25"
                    : "bg-slate-900/80 border-white/[0.06] text-slate-300 hover:text-white hover:border-white/[0.12]"
                }`}
              >
                <span>{cat.label}</span>
                <span className="font-arabic opacity-80 text-[11px]">{cat.arabicLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setGroupBySeries((prev) => !prev)}
            className={`min-h-10 px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
              groupBySeries
                ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Series View</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddFormOpen((prev) => !prev)}
            className="min-h-10 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Media</span>
          </button>
        </div>
      </div>

      {/* Add Personal YouTube or Direct MP3 Audio Form */}
      {isAddFormOpen && (
        <form
          onSubmit={handleSaveCustomVideo}
          className="rounded-3xl bg-slate-900/90 border border-emerald-500/35 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Add Any Playable Link (YouTube, TikTok, Facebook, Mixlr, SoundCloud, MP3/MP4)
            </h3>
            <button
              type="button"
              onClick={() => setIsAddFormOpen(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newUrlInput}
              onChange={(e) => setNewUrlInput(e.target.value)}
              placeholder="Paste YouTube, Dailymotion, TikTok, Facebook, Mixlr, SoundCloud, or MP3/MP4 URL..."
              aria-label="Playable media link or direct audio or video URL"
              className="flex-1 min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={handleFetchYouTubeMeta}
              disabled={isFetchingOembed}
              className={`min-h-10 px-3.5 py-2 rounded-xl text-xs font-semibold border transition shrink-0 ${
                isFetchingOembed
                  ? "bg-slate-800 border-slate-700 text-slate-400 cursor-wait"
                  : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-emerald-300"
              }`}
            >
              {isFetchingOembed ? "Looking up..." : "Auto-Fill Title"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <input
              type="text"
              value={newTitleInput}
              onChange={(e) => setNewTitleInput(e.target.value)}
              placeholder="Video Title (manual fallback)"
              aria-label="Personal video title"
              className="min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <input
              type="text"
              value={newSpeakerInput}
              onChange={(e) => setNewSpeakerInput(e.target.value)}
              placeholder="Speaker / Channel"
              aria-label="Personal video speaker"
              className="min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <input
              type="text"
              value={newSeriesInput}
              onChange={(e) => setNewSeriesInput(e.target.value)}
              placeholder="Series Name (optional)"
              aria-label="Personal video series"
              className="min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <select
              value={newCategoryInput}
              onChange={(e) =>
                setNewCategoryInput(e.target.value as Exclude<MediaCategory, "all">)
              }
              aria-label="Personal video category"
              className="min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="lectures">Scholars &amp; Lectures</option>
              <option value="tafseer">Tafseer &amp; Quran</option>
              <option value="ramadan">Ramadan Series</option>
              <option value="nasheeds">Nasheeds &amp; Vocals</option>
              <option value="documentaries">Documentaries</option>
              <option value="kids">Kids Content</option>
              <option value="family">Family &amp; Youth</option>
            </select>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-10 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition"
            >
              Save to My Library
            </button>
          </div>
        </form>
      )}

      {/* Featured Hero Media Card */}
      {activeCategory === "all" && !searchQuery && !activeSpeakerFilter && featuredItem && (
        <div
          onClick={() => openVideoMedia(featuredItem)}
          className="group relative cursor-pointer overflow-hidden rounded-3xl bg-slate-900/90 border border-white/[0.08] hover:border-emerald-500/60 transition-all duration-300 shadow-2xl active:scale-[0.99]"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            {/* Thumbnail with Decorative Cover Placeholder & Overlay */}
            <div className="md:col-span-7 relative h-56 md:h-80 overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950">
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[radial-gradient(circle_at_30%_30%,rgba(16,185,129,0.22),transparent_65%)]">
                <Tv className="w-10 h-10 text-emerald-400/40 mb-2" />
                <span className="text-xs font-semibold text-emerald-300/60 uppercase tracking-widest">
                  {featuredItem.category}
                </span>
              </div>
              {!failedThumbs[featuredItem.id] && (
                <img
                  src={featuredItem.thumbnailUrl}
                  alt={featuredItem.title}
                  decoding="async"
                  onLoad={() => setLoadedThumbs((prev) => ({ ...prev, [featuredItem.id]: true }))}
                  onError={() => setFailedThumbs((prev) => ({ ...prev, [featuredItem.id]: true }))}
                  className={`relative z-10 w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${
                    loadedThumbs[featuredItem.id] ? "opacity-85" : "opacity-0"
                  }`}
                />
              )}
              <div className="absolute inset-0 z-20 bg-gradient-to-t md:bg-gradient-to-r from-slate-950 via-slate-950/60 to-transparent" />

              <div className="absolute inset-0 z-20 flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-emerald-700/95 text-white flex items-center justify-center shadow-xl shadow-emerald-700/30 group-hover:scale-110 transition-transform">
                  <Play className="w-7 h-7 fill-white ml-1" />
                </div>
              </div>

              <span className="absolute bottom-4 left-4 z-20 px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-md text-[11px] font-mono text-emerald-300 font-semibold flex items-center gap-1.5 border border-white/10">
                <Clock className="w-3 h-3" />
                <span>{featuredItem.duration}</span>
              </span>
            </div>

            {/* Info details */}
            <div className="md:col-span-5 p-6 md:p-8 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                <Sparkles className="w-3 h-3" />
                <span>Featured Ramadan Pick</span>
              </div>

              <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight leading-snug group-hover:text-emerald-300 transition-colors">
                {featuredItem.title}
              </h3>

              <p className="text-xs font-semibold text-emerald-400">{featuredItem.speakerOrArtist}</p>

              <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                {featuredItem.description}
              </p>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Watch Lecture →
                </span>

                <button
                  onClick={(e) => toggleFavorite(featuredItem.id, e)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition-colors active:scale-90"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      favoriteIds.includes(featuredItem.id) ? "fill-rose-500 text-rose-500" : ""
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Media Cards Grid (Flat or Grouped by Series) */}
      <div ref={lecturesGridRef} className="scroll-mt-20 space-y-5">
      {(groupBySeries ? groupedBySeries : [["", filteredMedia] as [string, MediaItem[]]]).map(
        ([seriesTitle, groupItems]) => (
          <div key={seriesTitle || "flat-grid"} className="space-y-3">
            {seriesTitle && (
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>{seriesTitle}</span>
                </h3>
                <span className="text-xs text-slate-400">{groupItems.length} video(s)</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {groupItems.map((item) => {
                const isFav = favoriteIds.includes(item.id);
                const isWatched = watchedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => openVideoMedia(item)}
                    className={`group cursor-pointer flex flex-col justify-between overflow-hidden rounded-3xl bg-slate-900/90 border transition-all duration-200 active:scale-[0.98] shadow-lg hover:shadow-emerald-950/20 ${
                      isWatched
                        ? "border-emerald-500/35 opacity-90"
                        : "border-white/[0.07] hover:border-emerald-500/50"
                    }`}
                  >
                    <div>
                      {/* Thumbnail with Stylized Placeholder Backdrop */}
                      <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950">
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-[radial-gradient(circle_at_70%_25%,rgba(20,184,166,0.22),transparent_65%)]">
                          <Video className="w-8 h-8 text-emerald-400/45 mb-1.5" />
                          <span className="text-[11px] font-medium text-emerald-200/70 line-clamp-1 px-4">
                            {item.speakerOrArtist}
                          </span>
                        </div>
                        {!failedThumbs[item.id] && (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            onLoad={() => setLoadedThumbs((prev) => ({ ...prev, [item.id]: true }))}
                            onError={() => setFailedThumbs((prev) => ({ ...prev, [item.id]: true }))}
                            className={`relative z-10 w-full h-full object-cover transition-all duration-500 group-hover:scale-105 ${
                              loadedThumbs[item.id] ? "opacity-85" : "opacity-0"
                            }`}
                          />
                        )}
                        <div className="absolute inset-0 z-20 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />

                        <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 backdrop-blur-xs">
                          <div className="w-12 h-12 rounded-full bg-emerald-700 text-white flex items-center justify-center shadow-lg shadow-emerald-700/40">
                            <Play className="w-5 h-5 fill-white ml-0.5" />
                          </div>
                        </div>

                        {/* Duration badge */}
                        <span className="absolute bottom-3 right-3 z-20 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-sm text-[11px] font-mono text-slate-200 font-semibold border border-white/10">
                          {item.duration}
                        </span>

                        {/* Category & Watched tags */}
                        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-[11px] text-emerald-300 font-medium capitalize backdrop-blur-md">
                            {item.category}
                          </span>
                          {isWatched && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-600/90 text-white text-[10px] font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Watched
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Content info */}
                      <div className="p-4 space-y-1.5">
                        <p className="text-[11px] font-semibold text-emerald-400 truncate">
                          {item.speakerOrArtist}
                        </p>
                        <h4 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors line-clamp-2 leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="px-4 pb-4 pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
                      <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                        <Play className="w-3 h-3 fill-emerald-400" />
                        <span>Stream</span>
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => toggleWatched(item.id, e)}
                          className={`p-1.5 rounded-lg hover:bg-slate-800 transition-colors ${
                            isWatched ? "text-emerald-400" : "text-slate-400 hover:text-emerald-300"
                          }`}
                          title={isWatched ? "Mark as unwatched" : "Mark as watched"}
                          aria-label={isWatched ? `Mark ${item.title} unwatched` : `Mark ${item.title} watched`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => toggleFavorite(item.id, e)}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition-colors active:scale-90"
                          title="Save to favorites"
                          aria-label={`Favorite ${item.title}`}
                        >
                          <Heart className={`w-4 h-4 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                        </button>
                        {item.audioUrl && (
                          <button
                            type="button"
                            onClick={(e) =>
                              handleToggleCacheDirectAudio(item.audioUrl!, item.title, e)
                            }
                            disabled={Boolean(downloadingAudioMap[item.audioUrl])}
                            title={
                              cachedAudioMap[item.audioUrl]
                                ? "Remove offline audio"
                                : "Download audio offline"
                            }
                            aria-label={`Cache ${item.title}`}
                            className={`p-1.5 rounded-lg hover:bg-slate-800 transition-colors ${
                              cachedAudioMap[item.audioUrl]
                                ? "text-emerald-400"
                                : "text-slate-400 hover:text-emerald-300"
                            }`}
                          >
                            {downloadingAudioMap[item.audioUrl] ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Download className="w-4 h-4" />
                            )}
                          </button>
                        )}
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteCustomVideo(item.id, e)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition-colors"
                            title="Delete from personal library"
                            aria-label={`Remove ${item.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      )}

      {filteredMedia.length === 0 && (
        <div className="py-12 px-4 rounded-3xl bg-slate-900/50 border border-white/[0.06] text-center space-y-3">
          <Tv className="w-10 h-10 text-slate-600 mx-auto" />
          <h4 className="text-base font-semibold text-slate-200">
            {hasUnifiedAudioMatches ? "No matching lecture videos here" : "No local matches here"}
          </h4>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {otherCategoryMatchCount > 0
              ? `Found ${otherCategoryMatchCount} matching video(s) inside All Media.`
              : hasUnifiedAudioMatches
              ? `Your matching Quran Surahs, Radio streams, or reciters are shown in the results card at the top.`
              : activeSpeakerFilter
              ? `Search ${activeSpeakerFilter} directly on YouTube, Facebook, TikTok, Mixlr, and more below.`
              : "Try adjusting your search terms or selecting another Sunni scholar."}
          </p>
          {otherCategoryMatchCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition"
            >
              Show {otherCategoryMatchCount} match(es) in All Media
            </button>
          )}
          {(searchQuery.trim() || activeSpeakerFilter) && (
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {scopedPlatformLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs text-emerald-200 font-semibold transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>{link.label}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
      </div>

      {isScholarPickerOpen && (
        <SunniScholarPicker
          selectedIds={selectedScholarIds}
          customScholars={customScholars}
          onChangeSelectedIds={handleChangeSelectedScholars}
          onAddCustomScholar={handleAddCustomScholar}
          onRemoveCustomScholar={handleRemoveCustomScholar}
          onFindPlayableMedia={(q) => {
            setActiveSpeakerFilter(q);
            void runPlayableScholarSearch(q);
          }}
          onClose={() => setIsScholarPickerOpen(false)}
        />
      )}

      {/* Embedded Video/Audio Player Modal */}
      {selectedMedia && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedMedia.title}
          onClick={() => {
            if ((selectedMedia.audioUrl || selectedMedia.videoUrl) && !isRadioPlaying) {
              stopBackgroundAudio("media");
            }
            setSelectedMedia(null);
            setIsAudioOnlyMode(false);
          }}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="preserve-dark relative w-full max-w-4xl bg-slate-900 rounded-3xl overflow-hidden border border-white/[0.1] shadow-2xl space-y-4"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 px-6 border-b border-white/[0.06] bg-slate-950/70">
              <div className="space-y-0.5 pr-4 min-w-0">
                <h3 className="text-sm md:text-base font-bold text-white truncate">{selectedMedia.title}</h3>
                <p className="text-xs text-emerald-400 font-medium truncate">{selectedMedia.speakerOrArtist}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleWatched(selectedMedia.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition active:scale-95 ${
                    watchedIds.includes(selectedMedia.id)
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                      : "bg-slate-800 border-white/[0.06] text-slate-300 hover:text-white"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {watchedIds.includes(selectedMedia.id) ? "Watched" : "Mark Watched"}
                  </span>
                </button>

                {/* Focus Listen toggle (dims video visual while keeping controls playable on mobile) */}
                <button
                  onClick={() => setIsAudioOnlyMode(!isAudioOnlyMode)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition active:scale-95 ${
                    isAudioOnlyMode
                      ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                      : "bg-slate-800 border-white/[0.06] text-slate-300 hover:text-white"
                  }`}
                  title="Dim visual video to listen distraction-free"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{isAudioOnlyMode ? "Focus Listen" : "Video"}</span>
                </button>

                <button
                  onClick={() => {
                    if ((selectedMedia.audioUrl || selectedMedia.videoUrl) && !isRadioPlaying) {
                      stopBackgroundAudio("media");
                    }
                    setSelectedMedia(null);
                    setIsAudioOnlyMode(false);
                  }}
                  aria-label="Close Media Player"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shrink-0 active:scale-95"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Video Player Embed (keeps YouTube iframe visible enough for mobile playback & controls even in Focus Listen mode) */}
            <div className="px-4 md:px-6">
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-inner border border-white/[0.08]">
                {selectedMedia.youtubeId ? (
                  <>
                    {isTabActive && (
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${selectedMedia.youtubeId}?rel=0&modestbranding=1`}
                        title={selectedMedia.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className={`w-full h-full border-0 transition-opacity duration-300 ${
                          isAudioOnlyMode ? "opacity-15" : "opacity-100"
                        }`}
                      />
                    )}
                    {isAudioOnlyMode && (
                      <div className="pointer-events-none absolute inset-x-0 top-0 bottom-14 flex flex-col items-center justify-center space-y-2.5 bg-gradient-to-b from-slate-950/95 via-emerald-950/85 to-slate-950/60 text-slate-200 p-6 text-center">
                        <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                          <Headphones className="w-7 h-7" />
                        </div>
                        <p className="text-sm font-semibold text-white">Focus Listening Mode</p>
                        <p className="text-xs text-slate-300 max-w-sm">
                          YouTube pauses embeds when the screen locks (YouTube policy). Use Direct Quran Audio Radio for locked-screen listening.
                        </p>
                      </div>
                    )}
                  </>
                ) : selectedMedia.embedUrl ? (
                  isTabActive ? (
                    <iframe
                      src={selectedMedia.embedUrl}
                      title={selectedMedia.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className={`w-full h-full border-0 transition-opacity duration-300 ${
                        isAudioOnlyMode ? "opacity-15" : "opacity-100"
                      }`}
                    />
                  ) : null
                ) : selectedMedia.videoUrl ? (
                  <video
                    controls
                    autoPlay
                    playsInline
                    src={selectedMedia.videoUrl}
                    poster={selectedMedia.thumbnailUrl || undefined}
                    onPlay={() =>
                      startBackgroundAudio(
                        "media",
                        selectedMedia.title,
                        selectedMedia.speakerOrArtist || "Video Lecture"
                      )
                    }
                    onPause={() => {
                      if (!isRadioPlaying) stopBackgroundAudio("media");
                    }}
                    onEnded={() => {
                      if (!isRadioPlaying) stopBackgroundAudio("media");
                    }}
                    className="w-full h-full object-contain bg-black"
                  />
                ) : selectedMedia.audioUrl ? (
                  <div className="w-full h-full flex flex-col items-center justify-center space-y-4 bg-gradient-to-br from-slate-950 via-emerald-950/50 to-slate-950 p-6 text-slate-200">
                    <Volume2 className="w-12 h-12 text-emerald-400" />
                    <div className="text-center space-y-1">
                      <p className="text-sm font-bold text-white">{selectedMedia.title}</p>
                      <p className="text-xs text-slate-400">
                        {cachedAudioMap[selectedMedia.audioUrl]
                          ? "Cached offline ready"
                          : "Direct HTTPS audio stream"}
                      </p>
                    </div>
                    <audio
                      controls
                      autoPlay
                      src={modalOfflineAudioUrl || selectedMedia.audioUrl}
                      onPlay={() =>
                        startBackgroundAudio(
                          "media",
                          selectedMedia.title,
                          selectedMedia.speakerOrArtist || "Direct Audio"
                        )
                      }
                      onPause={() => stopBackgroundAudio("media")}
                      onEnded={() => stopBackgroundAudio("media")}
                      className="w-full max-w-md"
                    />
                    <button
                      type="button"
                      onClick={(e) =>
                        handleToggleCacheDirectAudio(
                          selectedMedia.audioUrl!,
                          selectedMedia.title,
                          e
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {cachedAudioMap[selectedMedia.audioUrl]
                          ? "Remove Offline Copy"
                          : "Download for Offline"}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center space-y-3 bg-slate-950 text-slate-400">
                    <Volume2 className="w-12 h-12 text-emerald-400 animate-pulse" />
                    <p className="text-sm">Audio stream ready</p>
                  </div>
                )}
              </div>
            </div>

            {/* Video Info Details & Direct YouTube Fallback */}
            <div className="p-4 px-6 pb-6 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="capitalize px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                    {selectedMedia.category}
                  </span>
                  <span className="font-mono text-slate-400">{selectedMedia.duration}</span>
                </div>

                {selectedMedia.youtubeId && (
                  <a
                    href={`https://www.youtube.com/watch?v=${selectedMedia.youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open on YouTube</span>
                  </a>
                )}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">{selectedMedia.description}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
