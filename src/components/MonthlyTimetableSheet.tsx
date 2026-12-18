"use client";

import React, { useEffect, useMemo, useState } from "react";
import type {
  CalculationMethodKey,
  HighLatitudeRuleKey,
  LocationCoords,
  MadhabKey,
  PrayerOffsets,
} from "@/types";
import { generateMonthlyPrayerSchedule, scheduleToCsv } from "@/utils/prayerSchedule";
import { showToast } from "@/components/ToastHost";
import { Calendar, ChevronLeft, ChevronRight, Download, Printer, X } from "lucide-react";

interface MonthlyTimetableSheetProps {
  isOpen: boolean;
  onClose: () => void;
  location: LocationCoords;
  method: CalculationMethodKey;
  madhab: MadhabKey;
  highLatRule: HighLatitudeRuleKey;
  prayerOffsets: PrayerOffsets;
  hijriOffset: number;
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export const MonthlyTimetableSheet: React.FC<MonthlyTimetableSheetProps> = ({
  isOpen,
  onClose,
  location,
  method,
  madhab,
  highLatRule,
  prayerOffsets,
  hijriOffset,
}) => {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const todayKey = useMemo(() => getTodayKey(), []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const monthDate = useMemo(() => new Date(viewYear, viewMonth, 1), [viewYear, viewMonth]);
  const monthLabel = useMemo(
    () => monthDate.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
    [monthDate]
  );

  const rows = useMemo(
    () =>
      generateMonthlyPrayerSchedule(
        location,
        viewYear,
        viewMonth,
        method,
        madhab,
        highLatRule,
        prayerOffsets,
        hijriOffset
      ),
    [location, viewYear, viewMonth, method, madhab, highLatRule, prayerOffsets, hijriOffset]
  );

  if (!isOpen) return null;

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleDownloadCsv = () => {
    try {
      const csv = scheduleToCsv(rows, location, monthLabel);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `noor-timetable-${location.city.toLowerCase().replace(/\s+/g, "-")}-${viewYear}-${String(
        viewMonth + 1
      ).padStart(2, "0")}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exported ${monthLabel} prayer timetable (CSV).`, "success");
    } catch {
      showToast("Could not export timetable CSV.", "error");
    }
  };

  const handlePrint = () => {
    const printWin = window.open("", "_blank", "width=960,height=720");
    if (!printWin) {
      window.print();
      return;
    }
    const tableRows = rows
      .map(
        (r) =>
          `<tr class="${r.isFriday ? "fri" : ""}"><td>${r.dayNumber} ${r.weekdayShort}</td><td>${r.hijriShort}</td><td>${r.imsak}</td><td>${r.fajr}</td><td>${r.sunrise}</td><td>${r.dhuhr}</td><td>${r.asr}</td><td>${r.maghrib}</td><td>${r.isha}</td></tr>`
      )
      .join("");
    printWin.document.write(`<!doctype html><html><head><title>Noor Prayer Timetable - ${location.city} (${monthLabel})</title><style>
      body{font-family:system-ui,sans-serif;padding:24px;color:#0f172a}
      h1{font-size:18px;margin:0 0 4px}p{font-size:12px;color:#475569;margin:0 0 14px}
      table{width:100%;border-collapse:collapse;font-size:11px}
      th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:center}
      th{background:#065f46;color:#fff}
      tr.fri{background:#ecfdf5;font-weight:600}
    </style></head><body>
      <h1>Noor Companion Prayer Timetable: ${location.city}, ${location.country}</h1>
      <p>${monthLabel} • Authority: ${method} • Madhab: ${madhab}</p>
      <table><thead><tr><th>Day</th><th>Hijri</th><th>Imsak</th><th>Fajr</th><th>Sunrise</th><th>Dhuhr</th><th>Asr</th><th>Maghrib</th><th>Isha</th></tr></thead><tbody>${tableRows}</tbody></table>
    </body></html>`);
    printWin.document.close();
    printWin.focus();
    printWin.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="30-Day Offline Prayer Timetable"
      onClick={onClose}
      className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-4xl bg-slate-900 border-t sm:border border-white/[0.1] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[88dvh] safe-area-pb overflow-hidden"
      >
        <div className="px-5 pt-3 pb-3 border-b border-slate-800 space-y-2.5 shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-700/80 mx-auto sm:hidden" />

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white flex items-center gap-2 truncate">
                <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">Monthly Prayer Timetable ({location.city})</span>
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Calculated 100% offline • Includes Imsak (-10m) & Hijri dates
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close Monthly Timetable"
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white active:scale-95 transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => shiftMonth(-1)}
                aria-label="Previous Month Timetable"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 active:scale-95 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs sm:text-sm font-bold text-white px-2 min-w-[130px] text-center">
                {monthLabel}
              </span>
              <button
                onClick={() => shiftMonth(1)}
                aria-label="Next Month Timetable"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 active:scale-95 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleDownloadCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold border border-slate-700 active:scale-95 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold active:scale-95 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Timetable */}
        <div className="flex-1 sheet-scroll p-3 sm:p-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950 text-slate-300 border-b border-slate-800">
                  <th className="py-2.5 px-2.5 font-bold whitespace-nowrap">Day</th>
                  <th className="py-2.5 px-2 font-bold whitespace-nowrap">Hijri</th>
                  <th className="py-2.5 px-2 font-bold whitespace-nowrap text-teal-300">Imsak</th>
                  <th className="py-2.5 px-2 font-bold whitespace-nowrap">Fajr</th>
                  <th className="py-2.5 px-2 font-bold whitespace-nowrap">Sunrise</th>
                  <th className="py-2.5 px-2 font-bold whitespace-nowrap">Dhuhr</th>
                  <th className="py-2.5 px-2 font-bold whitespace-nowrap">Asr</th>
                  <th className="py-2.5 px-2 font-bold whitespace-nowrap text-amber-300">Maghrib</th>
                  <th className="py-2.5 px-2 font-bold whitespace-nowrap">Isha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono">
                {rows.map((r) => {
                  const isToday = r.dateKey === todayKey;
                  return (
                    <tr
                      key={r.dateKey}
                      className={
                        isToday
                          ? "bg-emerald-950/60 text-white font-bold"
                          : r.isFriday
                          ? "bg-emerald-950/25 text-emerald-200"
                          : "bg-slate-900/40 text-slate-300"
                      }
                    >
                      <td className="py-2 px-2.5 whitespace-nowrap font-sans font-semibold">
                        {r.dayNumber} {r.weekdayShort}
                        {isToday && (
                          <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-bold">
                            Today
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap font-sans text-slate-400">
                        {r.hijriShort}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-teal-300">{r.imsak}</td>
                      <td className="py-2 px-2 whitespace-nowrap">{r.fajr}</td>
                      <td className="py-2 px-2 whitespace-nowrap text-slate-400">{r.sunrise}</td>
                      <td className="py-2 px-2 whitespace-nowrap">{r.dhuhr}</td>
                      <td className="py-2 px-2 whitespace-nowrap">{r.asr}</td>
                      <td className="py-2 px-2 whitespace-nowrap text-amber-300">{r.maghrib}</td>
                      <td className="py-2 px-2 whitespace-nowrap">{r.isha}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
