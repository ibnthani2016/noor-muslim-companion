"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Search,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  ArrowRight,
  Info,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { APP_GUIDE_SECTIONS, filterGuideSections } from "@/data/appGuideData";
import type { NavTab } from "@/components/BottomNav";

interface AppGuideSheetProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: NavTab;
  onNavigateTab: (tab: NavTab) => void;
  onOpenSettings: () => void;
  onStartWalkthrough?: () => void;
}

export const AppGuideSheet: React.FC<AppGuideSheetProps> = ({
  isOpen,
  onClose,
  activeTab,
  onNavigateTab,
  onOpenSettings,
  onStartWalkthrough,
}) => {
  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    "top-bar": true,
    [activeTab]: true,
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const filteredSections = useMemo(
    () => filterGuideSections(APP_GUIDE_SECTIONS, query),
    [query]
  );

  const totalSubsections = useMemo(
    () => filteredSections.reduce((sum, s) => sum + s.subsections.length, 0),
    [filteredSections]
  );

  if (!isOpen) return null;

  const isSearching = query.trim().length > 0;

  const toggleSection = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const s of APP_GUIDE_SECTIONS) next[s.id] = true;
    setExpandedIds(next);
  };

  const collapseAll = () => {
    setExpandedIds({});
  };

  const handleJumpToSection = (sectionId: string) => {
    setQuery("");
    setExpandedIds((prev) => ({ ...prev, [sectionId]: true }));
    const el = document.getElementById(`guide-section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleOpenTarget = (targetTab?: NavTab, opensSettings?: boolean) => {
    onClose();
    if (opensSettings) {
      onOpenSettings();
    } else if (targetTab) {
      onNavigateTab(targetTab);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Noor App Guide"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[92dvh] sm:max-h-[86dvh] bg-slate-900 border border-slate-700/70 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-800 bg-slate-950/70 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate">
                Noor App Guide
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {APP_GUIDE_SECTIONS.length} sections and{" "}
                {APP_GUIDE_SECTIONS.reduce((n, s) => n + s.subsections.length, 0)} subsections explained offline
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close App Guide"
            className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 flex items-center justify-center transition active:scale-95 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Quick Controls */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-800/80 bg-slate-900/95 space-y-2.5 shrink-0">
          {onStartWalkthrough && (
            <div className="rounded-2xl bg-emerald-950/50 border border-emerald-500/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Interactive 30-Second App Walkthrough</span>
                </p>
                <p className="text-[11px] text-slate-300">
                  Step through Prayer Times, Offline Quran &amp; Hifdh, Adhkar voices, Qibla, and Settings on screen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartWalkthrough();
                }}
                className="min-h-9 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 active:scale-95 transition"
              >
                Start Walkthrough
              </button>
            </div>
          )}

          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sections, features, or tips (e.g., Fajr, Focus, Zakat, Sleep Timer)..."
              className="w-full min-h-[42px] pl-10 pr-16 rounded-xl bg-slate-950 border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200"
              >
                Clear
              </button>
            )}
          </div>

          {/* Jump Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {APP_GUIDE_SECTIONS.map((sec) => {
              const isCurrent = sec.targetTab === activeTab;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleJumpToSection(sec.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition whitespace-nowrap ${
                    isCurrent
                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                      : "bg-slate-800/80 border-slate-700/60 text-slate-300 hover:text-white hover:border-slate-600"
                  }`}
                >
                  {sec.title.split("&")[0].trim()}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">
              Showing <span className="text-white font-semibold">{filteredSections.length}</span> sections,{" "}
              <span className="text-white font-semibold">{totalSubsections}</span> subsections
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAll}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700/60 transition"
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700/60 transition"
              >
                Collapse All
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Sections Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
          {filteredSections.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-white">No guide items matched &ldquo;{query.trim()}&rdquo;</p>
              <p className="text-xs text-slate-400">
                Try another keyword such as Prayer, Quran, Adhkar, Qibla, Zakat, Hijri, Cards, Media, Focus, or Alarms.
              </p>
            </div>
          ) : (
            filteredSections.map((section) => {
              const isExpanded = isSearching || Boolean(expandedIds[section.id]);
              const isCurrent = section.targetTab === activeTab;
              return (
                <section
                  key={section.id}
                  id={`guide-section-${section.id}`}
                  className={`rounded-2xl border overflow-hidden transition ${
                    isCurrent
                      ? "bg-slate-950/80 border-emerald-500/40"
                      : "bg-slate-950/60 border-slate-800"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleSection(section.id)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-base font-bold text-white">
                          {section.title}
                        </h3>
                        {section.arabicTitle && (
                          <span className="text-xs font-serif text-emerald-400/90">
                            {section.arabicTitle}
                          </span>
                        )}
                        {isCurrent && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                            Current Tab
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {section.overview}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline text-[11px] font-semibold text-slate-400">
                        {section.subsections.length} items
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-slate-800/80 space-y-3">
                      {(section.targetTab || section.opensSettings) && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenTarget(section.targetTab, section.opensSettings)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition active:scale-95"
                          >
                            {section.opensSettings ? (
                              <>
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                <span>Open Settings</span>
                              </>
                            ) : (
                              <>
                                <span>Open {section.title.split("&")[0].trim()}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-2.5">
                        {section.subsections.map((sub) => (
                          <div
                            key={sub.id}
                            className="rounded-xl bg-slate-900/90 border border-slate-800/90 p-3.5 space-y-1.5"
                          >
                            <h4 className="text-sm font-semibold text-white">
                              {sub.title}
                            </h4>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {sub.summary}
                            </p>
                            <p className="text-xs text-emerald-300/95 leading-relaxed">
                              <span className="font-semibold text-emerald-400">How to use: </span>
                              {sub.howToUse}
                            </p>
                            {sub.note && (
                              <div className="flex items-start gap-2 pt-1 text-[11px] text-amber-200/90 leading-relaxed">
                                <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                                <span>{sub.note}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-800 bg-slate-950/70 text-[11px] text-slate-400 flex items-center justify-between gap-2 shrink-0">
          <span>This guide is built into Noor and works offline.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700/60"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
