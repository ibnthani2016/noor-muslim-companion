"use client";

import React, { useEffect, useMemo, useState } from "react";
import { DailySalahRecord } from "@/types";

interface WorshipHeatmapProps {
  salahHistory: Record<string, DailySalahRecord>;
}

const OBLIGATORY_KEYS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

export const WorshipHeatmap: React.FC<WorshipHeatmapProps> = ({ salahHistory }) => {
  const [rangeDays, setRangeDays] = useState<28 | 84>(28);
  const [mountedRevision, setMountedRevision] = useState(0);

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
        label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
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

      {/* Responsive Heatmap Grid */}
      <div
        className={`grid gap-1.5 ${
          rangeDays === 28 ? "grid-cols-7 sm:grid-cols-14" : "grid-cols-14 sm:grid-cols-21"
        }`}
      >
        {cells.map((c) => (
          <div
            key={c.dateKey}
            title={`${c.label}: ${
              c.excused ? "Excused (Streak Protected)" : `${c.salahCount}/5 Salah`
            }, ${c.quranAyahs} Ayahs, ${c.adhkarCount} Adhkar`}
            className={`h-4 sm:h-4.5 rounded-[5px] border transition ${getCellClass(
              c.level,
              c.excused
            )}`}
          />
        ))}
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>Past {rangeDays} days (Salah + Quran + Adhkar)</span>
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
