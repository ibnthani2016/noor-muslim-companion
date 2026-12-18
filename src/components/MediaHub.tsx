"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { MediaItem, MediaCategory } from "@/types";
import {
  CURATED_MEDIA,
  extractYouTubeVideoId,
  QURAN_RADIO_STREAMS,
  QuranRadioChannel,
} from "@/data/mediaData";
import { showToast } from "@/components/ToastHost";
import {
  Play,
  Pause,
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
  { id: "family", label: "Family & Youth", arabicLabel: "الأسرة" },
];

export const MediaHub: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<MediaFilterCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [isAudioOnlyMode, setIsAudioOnlyMode] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [loadedThumbs, setLoadedThumbs] = useState<Record<string, boolean>>({});
  const [groupBySeries, setGroupBySeries] = useState<boolean>(false);

  // Personal YouTube Library state
  const [customMedia, setCustomMedia] = useState<MediaItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(CUSTOM_MEDIA_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch {
        return [];
      }
    }
    return [];
  });
  const [isAddFormOpen, setIsAddFormOpen] = useState<boolean>(false);
  const [newUrlInput, setNewUrlInput] = useState<string>("");
  const [newTitleInput, setNewTitleInput] = useState<string>("");
  const [newSpeakerInput, setNewSpeakerInput] = useState<string>("");
  const [newSeriesInput, setNewSeriesInput] = useState<string>("");
  const [newCategoryInput, setNewCategoryInput] = useState<Exclude<MediaCategory, "all">>("lectures");
  const [isFetchingOembed, setIsFetchingOembed] = useState<boolean>(false);

  // Watched lectures tracking
  const [watchedIds, setWatchedIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(WATCHED_MEDIA_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch {
        return [];
      }
    }
    return [];
  });

  // Direct MP3 Quran Audio Radio Strip player
  const [activeRadioId, setActiveRadioId] = useState<string | null>(null);
  const [isRadioPlaying, setIsRadioPlaying] = useState<boolean>(false);
  const [isRadioLoading, setIsRadioLoading] = useState<boolean>(false);
  const radioAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audioEl = radioAudioRef.current;
    return () => {
      if (audioEl) {
        audioEl.pause();
        audioEl.removeAttribute("src");
      }
    };
  }, []);

  const handleToggleRadio = (channel: QuranRadioChannel) => {
    const audio = radioAudioRef.current;
    if (!audio) return;

    if (activeRadioId === channel.id && isRadioPlaying) {
      audio.pause();
      setIsRadioPlaying(false);
      setIsRadioLoading(false);
      return;
    }

    setActiveRadioId(channel.id);
    setIsRadioLoading(true);
    if (audio.src !== channel.streamUrl) {
      audio.src = channel.streamUrl;
      audio.load();
    }
    audio.play().catch(() => {
      setIsRadioLoading(false);
      setIsRadioPlaying(false);
      showToast("Unable to start audio stream right now.", "info");
    });
  };

  // Bookmarking favorites in localStorage
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("noor_media_favorites");
        return saved ? JSON.parse(saved) : [];
      } catch {
        return [];
      }
    }
    return [];
  });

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
    const vid = extractYouTubeVideoId(newUrlInput);
    if (!vid) {
      showToast("Please paste a valid YouTube link (e.g. youtube.com/watch?v=...).", "error");
      return;
    }
    const item: MediaItem = {
      id: `custom-${Date.now()}`,
      title: newTitleInput.trim() || `Saved YouTube Lecture (${vid})`,
      speakerOrArtist: newSpeakerInput.trim() || "Personal Library",
      category: newCategoryInput,
      duration: "Personal",
      youtubeId: vid,
      thumbnailUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      description: "Saved to your local personal media library (backed up with Noor JSON export).",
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
      const matchesCategory =
        activeCategory === "all" ||
        (activeCategory === "favorites"
          ? favoriteIds.includes(item.id)
          : activeCategory === "personal"
          ? Boolean(item.isCustom)
          : item.category === activeCategory);
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.speakerOrArtist.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.seriesName || "").toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [allMediaItems, activeCategory, searchQuery, favoriteIds]);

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

        {/* Search Input in Header */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search scholars, topics..."
            className="w-full bg-slate-950/80 border border-white/[0.08] rounded-2xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Direct Quran Audio Radio / MP3 Strip (works even where YouTube embeds are blocked) */}
      <div className="rounded-3xl bg-slate-900/75 border border-emerald-500/25 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Direct Quran Audio Radio (No YouTube Required)
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            {isRadioPlaying ? "Playing MP3 Stream" : "Tap any Surah for instant direct MP3"}
          </span>
        </div>
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {QURAN_RADIO_STREAMS.map((ch) => {
            const isCurrent = activeRadioId === ch.id;
            const playingThis = isCurrent && isRadioPlaying;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleToggleRadio(ch)}
                className={`shrink-0 min-w-[210px] p-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition ${
                  playingThis
                    ? "bg-emerald-950/80 border-emerald-400 ring-1 ring-emerald-500/40"
                    : "bg-slate-950/70 border-slate-800 hover:border-emerald-500/40"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{ch.title}</div>
                  <div className="text-[11px] text-slate-400 truncate">{ch.reciter}</div>
                  <div className="font-arabic text-xs text-emerald-300">{ch.arabicTitle}</div>
                </div>
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    playingThis
                      ? "bg-rose-600 text-white"
                      : "bg-emerald-700 text-white"
                  }`}
                >
                  {isCurrent && isRadioLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : playingThis ? (
                    <Pause className="w-4 h-4 fill-white" />
                  ) : (
                    <Play className="w-4 h-4 fill-white ml-0.5" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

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
            <span>Add YouTube</span>
          </button>
        </div>
      </div>

      {/* Add Personal YouTube Video Form */}
      {isAddFormOpen && (
        <form
          onSubmit={handleSaveCustomVideo}
          className="rounded-3xl bg-slate-900/90 border border-emerald-500/35 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Add to Your Personal YouTube Library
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
              placeholder="Paste YouTube URL (e.g. https://youtu.be/yUvp5FblDl4)..."
              aria-label="YouTube video URL"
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
      {activeCategory === "all" && !searchQuery && featuredItem && (
        <div
          onClick={() => setSelectedMedia(featuredItem)}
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
                    onClick={() => setSelectedMedia(item)}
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
        <div className="py-16 text-center space-y-3">
          <Tv className="w-10 h-10 text-slate-600 mx-auto" />
          <h4 className="text-base font-semibold text-slate-300">No media found</h4>
          <p className="text-xs text-slate-500">Try adjusting your search terms or selecting another category.</p>
        </div>
      )}

      {/* Embedded Video/Audio Player Modal */}
      {selectedMedia && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedMedia.title}
          onClick={() => {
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
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${selectedMedia.youtubeId}?rel=0&modestbranding=1`}
                      title={selectedMedia.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className={`w-full h-full border-0 transition-opacity duration-300 ${
                        isAudioOnlyMode ? "opacity-15" : "opacity-100"
                      }`}
                    />
                    {isAudioOnlyMode && (
                      <div className="pointer-events-none absolute inset-x-0 top-0 bottom-14 flex flex-col items-center justify-center space-y-2.5 bg-gradient-to-b from-slate-950/95 via-emerald-950/85 to-slate-950/60 text-slate-200 p-6 text-center">
                        <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                          <Headphones className="w-7 h-7" />
                        </div>
                        <p className="text-sm font-semibold text-white">Focus Listening Mode</p>
                        <p className="text-xs text-slate-300 max-w-sm">
                          Use the player bar below to play, pause, or scrub while keeping the screen calm.
                        </p>
                      </div>
                    )}
                  </>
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
