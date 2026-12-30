"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronDown, Copy, Check, Search, Square, Volume2, X } from "lucide-react";
import { showToast } from "@/components/ToastHost";
import { getHisnAudioIdForChapterItem } from "@/data/adhkarAudioMap";
import type { AdhkarVoiceId } from "@/types";
import {
  createAdhkarAudioController,
  playHisnSupplicationByVoice,
  type AdhkarAudioController,
} from "@/utils/adhkarVoicePlayback";
import {
  ADHKAR_VOICE_STORAGE_KEY,
  DEFAULT_ADHKAR_VOICE_ID,
  normalizeAdhkarVoiceId,
} from "@/utils/notifications";

type HisnItem = [arabic: string, english: string, count: number];

interface HisnChapter {
  i: number;
  t: string;
  a: string;
  d: HisnItem[];
}

/** Strip Arabic diacritics and tatweel so search ignores vowel marks. */
function normalizeArabic(text: string): string {
  return text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625]/g, "\u0627")
    .replace(/\u0649/g, "\u064A");
}

function normalizeQuery(text: string): string {
  return normalizeArabic(text).toLowerCase().trim();
}

const MAX_OPEN_WHILE_SEARCHING = 8;

interface HisnLibraryProps {
  voiceId?: AdhkarVoiceId;
}

export const HisnLibrary: React.FC<HisnLibraryProps> = ({ voiceId }) => {
  const [chapters, setChapters] = useState<HisnChapter[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const audioCtrlRef = useRef<AdhkarAudioController | null>(null);

  useEffect(() => {
    return () => {
      audioCtrlRef.current?.stop();
      audioCtrlRef.current = null;
    };
  }, []);

  const handleToggleListen = async (
    key: string,
    chapterId: number,
    itemIndex: number,
    item: HisnItem
  ) => {
    if (playingKey === key) {
      audioCtrlRef.current?.stop();
      audioCtrlRef.current = null;
      setPlayingKey(null);
      return;
    }

    audioCtrlRef.current?.stop();
    const ctrl = createAdhkarAudioController();
    audioCtrlRef.current = ctrl;
    setPlayingKey(key);

    const activeVoice = normalizeAdhkarVoiceId(
      voiceId ||
        (typeof window !== "undefined"
          ? localStorage.getItem(ADHKAR_VOICE_STORAGE_KEY)
          : DEFAULT_ADHKAR_VOICE_ID)
    );
    const hisnAudioId = getHisnAudioIdForChapterItem(chapterId, itemIndex);
    const res = await playHisnSupplicationByVoice({
      hisnAudioId,
      arabic: item[0],
      englishFallback: item[1],
      voiceId: activeVoice,
      ctrl,
    });

    if (audioCtrlRef.current === ctrl) {
      audioCtrlRef.current = null;
      setPlayingKey(null);
      if (res.error) {
        showToast(res.error, "error");
      }
    }
  };

  useEffect(() => {
    let cancelled = false;
    import("@/data/hisnLibrary.json")
      .then((mod) => {
        if (!cancelled) setChapters(mod.default as unknown as HisnChapter[]);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const searchIndex = useMemo(() => {
    if (!chapters) return [];
    return chapters.map((c) => ({
      chapter: c,
      haystack: normalizeQuery(`${c.t} ${c.a} ${c.d.map((x) => `${x[0]} ${x[1]}`).join(" ")}`),
    }));
  }, [chapters]);

  const normalizedQuery = normalizeQuery(query);
  const visible = useMemo(() => {
    if (!normalizedQuery) return chapters ?? [];
    return searchIndex.filter((e) => e.haystack.includes(normalizedQuery)).map((e) => e.chapter);
  }, [chapters, searchIndex, normalizedQuery]);

  const isSearching = normalizedQuery.length > 0;

  const handleTap = (key: string, target: number) => {
    setCounts((prev) => {
      const current = prev[key] ?? 0;
      return { ...prev, [key]: current >= target ? 0 : current + 1 };
    });
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(8);
      } catch {
        // Vibration is optional
      }
    }
  };

  const handleCopy = async (key: string, item: HisnItem) => {
    const text = `${item[0]}\n\n${item[1]}${item[2] > 1 ? `\n\n(Repeat ${item[2]} times)` : ""}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1500);
    } catch {
      showToast("Could not copy on this device.", "error");
    }
  };

  if (loadError) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-300">
        The adhkar library could not be loaded. Please reopen the app and try again.
      </div>
    );
  }

  if (!chapters) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Loading adhkar library">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-14 rounded-2xl bg-slate-900/70 border border-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search 132 chapters (English or Arabic)"
          aria-label="Search the adhkar library"
          className="w-full rounded-2xl bg-slate-900/80 border border-slate-800 pl-9 pr-9 py-3 text-base sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="px-1 text-[11px] text-slate-500">
        {isSearching
          ? `${visible.length} chapter${visible.length === 1 ? "" : "s"} found`
          : `${chapters.length} chapters, ${chapters.reduce((n, c) => n + c.d.length, 0)} adhkar from Hisn al-Muslim`}
      </p>

      {visible.length === 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-400">
          No adhkar match &ldquo;{query}&rdquo;. Try a shorter word.
        </div>
      )}

      <div className="space-y-2">
        {visible.map((chapter, index) => {
          const isOpen = isSearching ? index < MAX_OPEN_WHILE_SEARCHING : openId === chapter.i;
          return (
            <section key={chapter.i} className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
              <button
                onClick={() => setOpenId(openId === chapter.i ? null : chapter.i)}
                aria-expanded={isOpen}
                className="w-full flex items-center gap-3 px-3.5 py-3 text-left active:bg-slate-800/60"
              >
                <span className="shrink-0 w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-bold flex items-center justify-center">
                  {chapter.i}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-100 leading-snug">{chapter.t}</span>
                  <span className="block font-arabic text-sm text-emerald-300/90 mt-0.5" dir="rtl">
                    {chapter.a}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] text-slate-500">{chapter.d.length}</span>
                <ChevronDown
                  className={`shrink-0 w-4 h-4 text-slate-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              </button>

              {isOpen && (
                <div className="border-t border-slate-800 divide-y divide-slate-800/70">
                  {chapter.d.map((item, itemIndex) => {
                    const key = `${chapter.i}-${itemIndex}`;
                    const target = item[2];
                    const done = counts[key] ?? 0;
                    return (
                      <article key={key} className="px-3.5 py-4 space-y-3">
                        <p className="font-arabic text-[1.35rem] leading-[2.2] text-slate-50 text-right" dir="rtl" lang="ar">
                          {item[0]}
                        </p>
                        <p className="text-sm leading-relaxed text-slate-300">{item[1]}</p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleTap(key, target)}
                            className="flex-1 min-h-11 rounded-xl bg-emerald-600/90 text-white text-sm font-semibold active:scale-[0.98] transition"
                          >
                            {target > 1 ? `Tap to count ${done}/${target}` : done ? "Done, tap to reset" : "Tap when read"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void handleToggleListen(key, chapter.i, itemIndex, item);
                            }}
                            aria-label={playingKey === key ? "Stop audio" : "Listen to this dhikr"}
                            title={playingKey === key ? "Stop audio" : "Listen in your selected Adhkar voice"}
                            className={`shrink-0 h-11 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border active:scale-95 transition ${
                              playingKey === key
                                ? "bg-rose-600 border-rose-400 text-white"
                                : "bg-slate-800 border-slate-700 text-emerald-300 hover:border-emerald-500/50"
                            }`}
                          >
                            {playingKey === key ? (
                              <>
                                <Square className="w-3.5 h-3.5" />
                                <span>Stop</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Listen</span>
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => handleCopy(key, item)}
                            aria-label="Copy this dhikr"
                            className="shrink-0 w-11 h-11 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center active:scale-95"
                          >
                            {copiedKey === key ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <p className="flex items-start gap-1.5 px-1 pt-1 text-[10px] leading-relaxed text-slate-500">
        <BookOpen className="w-3 h-3 mt-0.5 shrink-0" />
        <span>
          Library text from Hisn al-Muslim (Sa&apos;id al-Qahtani), via the MIT-licensed Islamic-Pro-azkar-API by
          YousefAsalya. Always verify practice with a trusted scholar.
        </span>
      </p>
    </div>
  );
};
