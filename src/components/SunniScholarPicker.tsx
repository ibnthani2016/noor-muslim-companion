"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Play, Plus, RotateCcw, Search, ShieldCheck, Trash2, X } from "lucide-react";
import {
  createCustomScholar,
  DEFAULT_SELECTED_SCHOLAR_IDS,
  filterSunniScholars,
  GLOBAL_SUNNI_SCHOLARS,
  NIGERIAN_SUNNI_SCHOLARS,
  PopularCreator,
  ScholarDirectoryFilter,
  ScholarOrientation,
  SUNNI_SCHOLAR_DIRECTORY,
} from "@/data/mediaData";

interface SunniScholarPickerProps {
  selectedIds: string[];
  customScholars: PopularCreator[];
  onChangeSelectedIds: (nextIds: string[]) => void;
  onAddCustomScholar: (scholar: PopularCreator) => void;
  onRemoveCustomScholar: (id: string) => void;
  onFindPlayableMedia?: (scholarQuery: string) => void;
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
  customScholars,
  onChangeSelectedIds,
  onAddCustomScholar,
  onRemoveCustomScholar,
  onFindPlayableMedia,
  onClose,
}) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ScholarDirectoryFilter>("all");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCity, setCustomCity] = useState("");
  const [customLang, setCustomLang] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [customRegion, setCustomRegion] = useState<"nigeria" | "global">("nigeria");
  const [confirmedSunni, setConfirmedSunni] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const totalCount = SUNNI_SCHOLAR_DIRECTORY.length + customScholars.length;
  const nigeriaTotal =
    NIGERIAN_SUNNI_SCHOLARS.length + customScholars.filter((s) => s.region === "nigeria").length;
  const globalTotal =
    GLOBAL_SUNNI_SCHOLARS.length + customScholars.filter((s) => s.region === "global").length;

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const matches = useMemo(
    () => filterSunniScholars(query, filter, selectedIds, customScholars),
    [query, filter, selectedIds, customScholars]
  );

  const toggleScholar = (id: string) => {
    if (selectedSet.has(id)) {
      if (selectedIds.length <= 1) return;
      onChangeSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      onChangeSelectedIds([...selectedIds, id]);
    }
  };

  const applyPreset = (ids: string[]) => {
    if (ids.length > 0) onChangeSelectedIds(ids);
  };

  const handleOpenAddWithQuery = (prefill: string) => {
    setCustomName(prefill.trim());
    setFormError("");
    setIsAddOpen(true);
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!confirmedSunni) {
      setFormError("Please confirm this speaker is a trusted Sunni Muslim scholar.");
      return;
    }
    const created = createCustomScholar({
      name: customName,
      region: customRegion,
      city: customCity,
      language: customLang,
      badge: customTopic || "Custom Scholar",
    });
    if (!created) {
      setFormError("Enter a scholar name with at least 3 letters.");
      return;
    }
    const alreadyExists = [...SUNNI_SCHOLAR_DIRECTORY, ...customScholars].some(
      (s) => s.id === created.id
    );
    if (alreadyExists) {
      setFormError("This scholar is already in the list.");
      return;
    }
    onAddCustomScholar(created);
    setCustomName("");
    setCustomCity("");
    setCustomLang("");
    setCustomTopic("");
    setConfirmedSunni(false);
    setIsAddOpen(false);
    setQuery("");
  };

  const filterChips: { id: ScholarDirectoryFilter; label: string }[] = [
    { id: "all", label: `All (${totalCount})` },
    { id: "nigeria", label: `Nigeria (${nigeriaTotal})` },
    { id: "global", label: `Global (${globalTotal})` },
    { id: "selected", label: `Picked (${selectedIds.length})` },
    ...(customScholars.length > 0
      ? [{ id: "custom" as const, label: `Custom (${customScholars.length})` }]
      : []),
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
        className="w-full sm:max-w-xl max-h-[90dvh] bg-slate-900 border border-white/[0.1] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-white/[0.08] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Sunni Scholar Directory (Open-Ended)</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Pick or Add Scholars ({selectedIds.length} picked)
            </h3>
            <p className="text-[11px] text-slate-400">
              Start with {SUNNI_SCHOLAR_DIRECTORY.length} listed Sunni scholars or add any other trusted Sunni scholar below.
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

        {/* Search + Add Custom + Filters */}
        <div className="px-5 py-3 border-b border-white/[0.06] space-y-2.5 bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Kano, Yoruba, Fiqh, or scholar..."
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
            <button
              type="button"
              onClick={() => {
                setFormError("");
                if (!isAddOpen && query.trim()) setCustomName(query.trim());
                setIsAddOpen((prev) => !prev);
              }}
              className="shrink-0 inline-flex items-center gap-1 px-3 min-h-[42px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>

          {isAddOpen && (
            <form
              onSubmit={handleSubmitCustom}
              className="rounded-2xl bg-slate-900/95 border border-emerald-500/35 p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-300">Add Any Sunni Scholar</span>
                <div className="flex items-center gap-1">
                  {(["nigeria", "global"] as const).map((reg) => (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => setCustomRegion(reg)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                        customRegion === reg
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {reg === "nigeria" ? "Nigeria" : "Global"}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Scholar full name (required)"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                  placeholder="City (optional)"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  value={customLang}
                  onChange={(e) => setCustomLang(e.target.value)}
                  placeholder="Language (e.g. Hausa)"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="Topic (e.g. Tafsir)"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <label className="flex items-start gap-2 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedSunni}
                  onChange={(e) => setConfirmedSunni(e.target.checked)}
                  className="mt-0.5 accent-emerald-500"
                />
                <span>
                  I confirm this speaker is a trusted Sunni Muslim scholar or lecturer.
                </span>
              </label>

              {formError && <p className="text-[11px] text-rose-300 font-medium">{formError}</p>}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                >
                  Add &amp; Pin
                </button>
              </div>
            </form>
          )}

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
              onClick={() =>
                applyPreset(
                  [...NIGERIAN_SUNNI_SCHOLARS, ...customScholars.filter((s) => s.region === "nigeria")].map(
                    (s) => s.id
                  )
                )
              }
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
            >
              All Nigeria ({nigeriaTotal})
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  [...SUNNI_SCHOLAR_DIRECTORY, ...customScholars]
                    .filter((s) => (s.language || "").toLowerCase().includes("yoruba"))
                    .map((s) => s.id)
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
                  [...SUNNI_SCHOLAR_DIRECTORY, ...customScholars]
                    .filter((s) => (s.language || "").toLowerCase().includes("english"))
                    .map((s) => s.id)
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
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-slate-400">
                No matching scholar in the starter directory yet.
              </p>
              {query.trim().length >= 3 && (
                <button
                  type="button"
                  onClick={() => handleOpenAddWithQuery(query)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add &ldquo;{query.trim()}&rdquo; as a Sunni scholar</span>
                </button>
              )}
            </div>
          ) : (
            matches.map((spk) => {
              const isSelected = selectedSet.has(spk.id);
              const meta = spk.orientation ? ORIENTATION_LABELS[spk.orientation] : null;
              return (
                <div
                  key={spk.id}
                  className={`rounded-2xl border flex items-center gap-2 p-2.5 transition ${
                    isSelected
                      ? "bg-emerald-950/50 border-emerald-500/50"
                      : "bg-slate-950/50 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleScholar(spk.id)}
                    aria-pressed={isSelected}
                    className="flex-1 min-w-0 min-h-[44px] flex items-center justify-between gap-3 text-left active:scale-[0.99]"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-white leading-tight">{spk.name}</span>
                        {spk.isCustom && (
                          <span className="px-1.5 py-0.5 rounded bg-teal-500/20 border border-teal-500/35 text-[10px] text-teal-200 font-semibold">
                            Custom
                          </span>
                        )}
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
                  {onFindPlayableMedia && (
                    <button
                      type="button"
                      onClick={() => {
                        onFindPlayableMedia(spk.query || spk.name);
                        onClose();
                      }}
                      aria-label={`Play lectures by ${spk.name}`}
                      title={`Find playable lectures by ${spk.name}`}
                      className="min-w-[38px] min-h-[38px] rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 flex items-center justify-center shrink-0 transition"
                    >
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </button>
                  )}
                  {spk.isCustom && (
                    <button
                      type="button"
                      onClick={() => onRemoveCustomScholar(spk.id)}
                      aria-label={`Remove ${spk.name}`}
                      className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-900 hover:bg-rose-950/70 border border-slate-800 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 flex items-center justify-center shrink-0 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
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
            <span>Reset Picks</span>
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
