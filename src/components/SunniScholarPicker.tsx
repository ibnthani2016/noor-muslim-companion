"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, RotateCcw, Search, ShieldCheck, X } from "lucide-react";
import {
  DEFAULT_SELECTED_SCHOLAR_IDS,
  filterSunniScholars,
  GLOBAL_SUNNI_SCHOLARS,
  NIGERIAN_SUNNI_SCHOLARS,
  ScholarDirectoryFilter,
  ScholarOrientation,
  SUNNI_SCHOLAR_DIRECTORY,
} from "@/data/mediaData";

interface SunniScholarPickerProps {
  selectedIds: string[];
  onChangeSelectedIds: (nextIds: string[]) => void;
  onClose: () => void;
}

const ORIENTATION_LABELS: Record<ScholarOrientation, { label: string; className: string }> = {
  "ahlus-sunnah": {
    label: "Ahlus-Sunnah",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  jibwis: {
    label: "JIBWIS",
    className: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  mainstream: {
    label: "Mainstream Sunni",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
};

export const SunniScholarPicker: React.FC<SunniScholarPickerProps> = ({
  selectedIds,
  onChangeSelectedIds,
  onClose,
}) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ScholarDirectoryFilter>("all");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const matches = useMemo(
    () => filterSunniScholars(query, filter, selectedIds),
    [query, filter, selectedIds]
  );

  const toggleScholar = (id: string) => {
    if (selectedSet.has(id)) {
      if (selectedIds.length <= 1) return; // Always keep at least one Sunni scholar active
      onChangeSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      onChangeSelectedIds([...selectedIds, id]);
    }
  };

  const applyPreset = (ids: string[]) => {
    if (ids.length > 0) onChangeSelectedIds(ids);
  };

  const filterChips: { id: ScholarDirectoryFilter; label: string }[] = [
    { id: "all", label: `All (${SUNNI_SCHOLAR_DIRECTORY.length})` },
    { id: "nigeria", label: `Nigeria (${NIGERIAN_SUNNI_SCHOLARS.length})` },
    { id: "global", label: `Global (${GLOBAL_SUNNI_SCHOLARS.length})` },
    { id: "selected", label: `Picked (${selectedIds.length})` },
    { id: "ahlus-sunnah", label: "Ahlus-Sunnah" },
    { id: "jibwis", label: "JIBWIS" },
    { id: "mainstream", label: "Mainstream" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pick Sunni Scholars"
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex flex-col justify-end sm:items-center sm:justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl max-h-[88dvh] bg-slate-900 border border-white/[0.1] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-white/[0.08] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Verified Sunni Scholar Directory</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Pick Your Scholars ({selectedIds.length} of {SUNNI_SCHOLAR_DIRECTORY.length})
            </h3>
            <p className="text-[11px] text-slate-400">
              Search by name, city, language, or group. Limited strictly to Sunni scholars.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scholar picker"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Filters + Presets */}
        <div className="px-5 py-3 border-b border-white/[0.06] space-y-2.5 bg-slate-950/40">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Kano, Yoruba, English, Fiqh, JIBWIS..."
              className="w-full bg-slate-900 border border-slate-700/80 rounded-2xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear scholar search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {filterChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition ${
                  filter === chip.id
                    ? "bg-emerald-600 border-emerald-500 text-white"
                    : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-400 font-medium mr-0.5">Quick picks:</span>
            <button
              type="button"
              onClick={() => applyPreset(DEFAULT_SELECTED_SCHOLAR_IDS)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold"
            >
              Starter (13)
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  SUNNI_SCHOLAR_DIRECTORY.filter((s) => s.orientation === "ahlus-sunnah").map(
                    (s) => s.id
                  )
                )
              }
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
            >
              Ahlus-Sunnah
            </button>
            <button
              type="button"
              onClick={() => applyPreset(NIGERIAN_SUNNI_SCHOLARS.map((s) => s.id))}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
            >
              All Nigeria (34)
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  SUNNI_SCHOLAR_DIRECTORY.filter((s) =>
                    (s.language || "").toLowerCase().includes("yoruba")
                  ).map((s) => s.id)
                )
              }
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
            >
              Yoruba
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  SUNNI_SCHOLAR_DIRECTORY.filter((s) =>
                    (s.language || "").toLowerCase().includes("english")
                  ).map((s) => s.id)
                )
              }
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
            >
              English
            </button>
          </div>
        </div>

        {/* Scrollable Scholar Rows */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {matches.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No matching Sunni scholar in the directory.
            </div>
          ) : (
            matches.map((spk) => {
              const isSelected = selectedSet.has(spk.id);
              const meta = spk.orientation ? ORIENTATION_LABELS[spk.orientation] : null;
              return (
                <button
                  key={spk.id}
                  type="button"
                  onClick={() => toggleScholar(spk.id)}
                  aria-pressed={isSelected}
                  className={`w-full min-h-[56px] p-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition active:scale-[0.99] ${
                    isSelected
                      ? "bg-emerald-950/50 border-emerald-500/50"
                      : "bg-slate-950/50 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-white leading-tight">{spk.name}</span>
                      {spk.isArchival && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 font-medium">
                          Archival
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <span>
                        {spk.region === "nigeria" ? "NG" : "Global"}
                        {spk.city && spk.city !== "Global" ? ` • ${spk.city}` : ""}
                        {spk.language ? ` • ${spk.language}` : ""}
                      </span>
                      {meta && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      )}
                    </div>
                  </div>
                  <div
                    className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition ${
                      isSelected
                        ? "bg-emerald-500 border-emerald-400 text-slate-950"
                        : "bg-slate-900 border-slate-700 text-transparent"
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/[0.08] bg-slate-950/60 flex items-center justify-between gap-2 safe-area-pb">
          <button
            type="button"
            onClick={() => applyPreset(DEFAULT_SELECTED_SCHOLAR_IDS)}
            className="inline-flex items-center gap-1.5 px-3 min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg shadow-emerald-700/25"
          >
            Done ({selectedIds.length} picked)
          </button>
        </div>
      </div>
    </div>
  );
};
