"use client";

import React, { useEffect, useMemo, useState } from "react";
import { DailySalahRecord, SalahStatus } from "@/types";
import { ShieldCheck, X } from "lucide-react";

interface WorshipHeatmapProps {
  salahHistory: Record<string, DailySalahRecord>;
  onUpdateDayRecord?: (dateKey: string, updated: DailySalahRecord) => void;
}

const OBLIGATORY_KEYS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;
const STATUS_CYCLE: SalahStatus[] = ["unlogged", "on-time", "jamaah", "late", "qaza"];

const EMPTY_RECORD: DailySalahRecord = {
  fajr: "unlogged",
  dhuhr: "unlogged",
  asr: "unlogged",
  maghrib: "unlogged",
  isha: "unlogged",
  excused: false,
};

const STATUS_SHORT: Record<SalahStatus, { text: string; cls: string }> = {
  unlogged: { text: "Unlogged", cls: "bg-slate-800 text-slate-300 border-slate-700" },
  "on-time": { text: "On Time", cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/50" },
  jamaah: { text: "Jama'ah", cls: "bg-teal-500/25 text-teal-200 border-teal-400/50" },
  late: { text: "Late", cls: "bg-amber-500/20 text-amber-300 border-amber-500/50" },
  qaza: { text: "Qaza", cls: "bg-rose-500/20 text-rose-300 border-rose-500/50" },
};

export const WorshipHeatmap: React.FC<WorshipHeatmapProps> = ({
  salahHistory,
  onUpdateDayRecord,
}) => {
  const [rangeDays, setRangeDays] = useState<28 | 84>(28);
  const [mountedRevision, setMountedRevision] = useState(0);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  useEffect(() => {
    setMountedRevision((v) => v + 1);
    const onProgress = () => setMountedRevision((v) => v + 1);
    window.addEventListener("noor:quran-progress", onProgress);
    return () => window.removeEventListener("noor:quran-progress", onProgress);
  }, []);

  const { cells, fullSalahDays, quranActiveDays, adhkarActiveDays } = useMemo(() => {
    if (mountedRevision === 0) {
      return {
        cells: Array.from({ length: rangeDays }, (_, i) => ({
          dateKey: `placeholder-${i}`,
          label: "",
          salahCount: 0,
          excused: false,
          quranAyahs: 0,
          adhkarCount: 0,
          level: 0 as const,
        })),
        fullSalahDays: 0,
        quranActiveDays: 0,
        adhkarActiveDays: 0,
      };
    }

    let quranMap: Record<string, number> = {};
    let adhkarMap: Record<string, Record<string, number>> = {};

    if (typeof window !== "undefined") {
      try {
        const qRaw = localStorage.getItem("noor_daily_quran_ayahs_v1");
        if (qRaw) quranMap = JSON.parse(qRaw);
        const aRaw = localStorage.getItem("noor_adhkar_daily_v2");
        if (aRaw) adhkarMap = JSON.parse(aRaw);
      } catch {
        // Ignore parse errors
      }
    }

    const list: {
      dateKey: string;
      label: string;
      salahCount: number;
      excused: boolean;
      quranAyahs: number;
      adhkarCount: number;
      level: 0 | 1 | 2 | 3 | 4;
    }[] = [];

    let fullDays = 0;
    let qDays = 0;
    let aDays = 0;

    const today = new Date();
    for (let offset = rangeDays - 1; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const key = `${y}-${m}-${day}`;

      const rec = salahHistory[key];
      const excused = Boolean(rec?.excused);
      const salahCount = rec
        ? OBLIGATORY_KEYS.filter(
            (k) => rec[k] === "on-time" || rec[k] === "jamaah" || rec[k] === "late"
          ).length
        : 0;
      const quranAyahs = quranMap[key] || 0;
      const adhkarObj = adhkarMap[key];
      const adhkarCount = adhkarObj
        ? Object.values(adhkarObj).filter((v) => v > 0).length
        : 0;

      if (salahCount === 5 || excused) fullDays++;
      if (quranAyahs > 0) qDays++;
      if (adhkarCount > 0) aDays++;

      let score = salahCount;
      if (quranAyahs > 0) score += 1;
      if (adhkarCount > 0) score += 1;

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (excused) level = 3;
      else if (score >= 6 || salahCount === 5) level = 4;
      else if (score >= 4) level = 3;
      else if (score >= 2) level = 2;
      else if (score >= 1) level = 1;

      list.push({
        dateKey: key,
        label: d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
        salahCount,
        excused,
        quranAyahs,
        adhkarCount,
        level,
      });
    }

    return {
      cells: list,
      fullSalahDays: fullDays,
      quranActiveDays: qDays,
      adhkarActiveDays: aDays,
    };
  }, [salahHistory, rangeDays, mountedRevision]);

  const getCellClass = (level: 0 | 1 | 2 | 3 | 4, excused: boolean) => {
    if (excused) return "bg-teal-500/45 border-teal-400/50";
    switch (level) {
      case 4:
        return "bg-emerald-400 border-emerald-300/60";
      case 3:
        return "bg-emerald-500/70 border-emerald-400/40";
      case 2:
        return "bg-emerald-600/45 border-emerald-500/30";
      case 1:
        return "bg-emerald-800/45 border-emerald-700/30";
      default:
        return "bg-slate-800/70 border-slate-700/40";
    }
  };

  const selectedCell = selectedDayKey
    ? cells.find((c) => c.dateKey === selectedDayKey) || null
    : null;
  const selectedRecord: DailySalahRecord =
    (selectedDayKey && salahHistory[selectedDayKey]) || EMPTY_RECORD;

  const handleCyclePastPrayer = (prayerId: (typeof OBLIGATORY_KEYS)[number]) => {
    if (!selectedDayKey || !onUpdateDayRecord) return;
    const cur = selectedRecord[prayerId] || "unlogged";
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(cur) + 1) % STATUS_CYCLE.length];
    onUpdateDayRecord(selectedDayKey, { ...selectedRecord, [prayerId]: next });
  };

  const handleTogglePastExcused = () => {
    if (!selectedDayKey || !onUpdateDayRecord) return;
    onUpdateDayRecord(selectedDayKey, {
      ...selectedRecord,
      excused: !selectedRecord.excused,
    });
  };

  return (
    <div className="mt-4 pt-4 border-t border-white/[0.06] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-white">Worship Consistency Rhythm</h4>
          <p className="text-[11px] text-slate-400">
            5/5 Salah: <strong className="text-emerald-300">{fullSalahDays}d</strong> • Quran:{" "}
            <strong className="text-emerald-300">{quranActiveDays}d</strong> • Adhkar:{" "}
            <strong className="text-emerald-300">{adhkarActiveDays}d</strong>
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-950/80 border border-slate-800 rounded-xl p-0.5 text-xs">
          <button
            onClick={() => setRangeDays(28)}
            className={`px-2.5 py-1 rounded-lg font-semibold transition ${
              rangeDays === 28 ? "bg-emerald-700 text-white" : "text-slate-300 hover:text-white"
            }`}
          >
            4 Weeks
          </button>
          <button
            onClick={() => setRangeDays(84)}
            className={`px-2.5 py-1 rounded-lg font-semibold transition ${
              rangeDays === 84 ? "bg-emerald-700 text-white" : "text-slate-300 hover:text-white"
            }`}
          >
            12 Weeks
          </button>
        </div>
      </div>

      {/* Responsive Interactive Heatmap Grid (Tap any day to inspect or edit prayers) */}
      <div
        className={`grid gap-1.5 ${
          rangeDays === 28 ? "grid-cols-7 sm:grid-cols-14" : "grid-cols-14 sm:grid-cols-21"
        }`}
      >
        {cells.map((c) => {
          const isPlaceholder = c.dateKey.startsWith("placeholder-");
          const isSelected = selectedDayKey === c.dateKey;
          return (
            <button
              type="button"
              key={c.dateKey}
              disabled={isPlaceholder}
              onClick={() =>
                setSelectedDayKey((prev) => (prev === c.dateKey ? null : c.dateKey))
              }
              aria-label={
                isPlaceholder
                  ? "Loading day"
                  : `Inspect or edit ${c.label}: ${c.salahCount} of 5 prayers`
              }
              title={
                isPlaceholder
                  ? ""
                  : `${c.label}: ${
                      c.excused ? "Excused (Streak Protected)" : `${c.salahCount}/5 Salah`
                    }, ${c.quranAyahs} Ayahs, ${c.adhkarCount} Adhkar (Tap to edit)`
              }
              className={`h-5 sm:h-5 rounded-[5px] border transition active:scale-90 ${getCellClass(
                c.level,
                c.excused
              )} ${isSelected ? "ring-2 ring-white scale-110 z-10" : ""}`}
            />
          );
        })}
      </div>

      {/* Tap-to-Edit Past Day Backfill Drawer */}
      {selectedCell && (
        <div className="rounded-2xl bg-slate-950/85 border border-emerald-500/35 p-3.5 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-bold text-white">{selectedCell.label}</span>
              <span className="text-[11px] text-slate-400 ml-2">
                {selectedCell.quranAyahs} Ayahs • {selectedCell.adhkarCount} Adhkar
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {onUpdateDayRecord && (
                <button
                  type="button"
                  onClick={handleTogglePastExcused}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    selectedRecord.excused
                      ? "bg-teal-950/70 border-teal-500 text-teal-300"
                      : "bg-slate-900 border-slate-700 text-slate-300"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                  <span>{selectedRecord.excused ? "Excused" : "Mark Excused"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedDayKey(null)}
                aria-label="Close day editor"
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {onUpdateDayRecord && !selectedRecord.excused && (
            <div className="grid grid-cols-5 gap-1.5">
              {OBLIGATORY_KEYS.map((pid) => {
                const st = selectedRecord[pid] || "unlogged";
                const meta = STATUS_SHORT[st];
                return (
                  <button
                    type="button"
                    key={pid}
                    onClick={() => handleCyclePastPrayer(pid)}
                    className={`p-2 rounded-xl border text-center transition active:scale-95 ${meta.cls}`}
                  >
                    <div className="capitalize font-bold text-[11px]">{pid}</div>
                    <div className="text-[10px] opacity-90 truncate">{meta.text}</div>
                  </button>
                );
              })}
            </div>
          )}

          {onUpdateDayRecord && !selectedRecord.excused && (
            <p className="text-[10px] text-slate-400">
              Tap any prayer above to cycle: Unlogged, On Time, Jama&apos;ah, Late, or Qaza.
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>Past {rangeDays} days (tap any square to inspect or edit)</span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          <span className="w-2.5 h-2.5 rounded-[3px] bg-slate-800/70 inline-block" />
          <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-800/50 inline-block" />
          <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-600/55 inline-block" />
          <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-400 inline-block" />
          <span>Full</span>
        </div>
      </div>
    </div>
  );
};
