"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  findNextIslamicEventDate,
  generateIslamicEventsIcs,
  getHijriDateDetails,
  HIJRI_MONTHS,
  hijriToGregorian,
  ISLAMIC_EVENTS,
} from "@/utils/hijri";
import {
  FAST_TAG_META,
  FASTING_UPDATED_EVENT,
  FastTagType,
  loadUnifiedFastingStore,
  MAX_FASTING_NOTE_LENGTH,
  saveUnifiedFastingStore,
  setFastingDayNote,
  summarizeFastingStore,
  toLocalDateKey,
  UnifiedFastingStore,
} from "@/utils/fastingLogs";
import { showToast } from "@/components/ToastHost";
import {
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Moon,
  Sliders,
  Sparkles,
  Star,
} from "lucide-react";

interface HijriCalendarProps {
  hijriOffset?: number;
  onChangeHijriOffset?: (offset: number) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const HijriCalendar: React.FC<HijriCalendarProps> = ({
  hijriOffset = 0,
  onChangeHijriOffset,
}) => {
  const today = useMemo(() => new Date(), []);
  const [viewDate, setViewDate] = useState<Date>(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<Date>(() => today);

  // Unified Fasting & Qaza Fast store shared with FastingTracker
  const [fastingStore, setFastingStore] = useState<UnifiedFastingStore>(() =>
    loadUnifiedFastingStore()
  );

  useEffect(() => {
    const syncStore = () => setFastingStore(loadUnifiedFastingStore());
    window.addEventListener(FASTING_UPDATED_EVENT, syncStore);
    return () => window.removeEventListener(FASTING_UPDATED_EVENT, syncStore);
  }, []);

  const hijriToday = useMemo(
    () => getHijriDateDetails(today, hijriOffset),
    [today, hijriOffset]
  );

  // Two-Way Gregorian <-> Hijri Converter state
  const [converterMode, setConverterMode] = useState<"g2h" | "h2g">("g2h");
  const [gregInput, setGregInput] = useState<string>(() => toLocalDateKey(today));
  const [hijriYearInput, setHijriYearInput] = useState<number>(() => hijriToday.year);
  const [hijriMonthInput, setHijriMonthInput] = useState<number>(() => hijriToday.month);
  const [hijriDayInput, setHijriDayInput] = useState<number>(() => hijriToday.day);

  const selectedHijri = useMemo(
    () => getHijriDateDetails(selectedDate, hijriOffset),
    [selectedDate, hijriOffset]
  );

  const selectedDateKey = useMemo(() => toLocalDateKey(selectedDate), [selectedDate]);
  const selectedFastTag: FastTagType | null = fastingStore.logs[selectedDateKey] || null;
  const savedSelectedNote = fastingStore.notes?.[selectedDateKey] || "";
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const noteDraft = noteDrafts[selectedDateKey] ?? savedSelectedNote;
  const fastingSummary = useMemo(() => summarizeFastingStore(fastingStore), [fastingStore]);

  const handleSaveSelectedNote = (e: React.FormEvent) => {
    e.preventDefault();
    const nextStore = setFastingDayNote(fastingStore, selectedDateKey, noteDraft);
    setFastingStore(nextStore);
    saveUnifiedFastingStore(nextStore);
    setNoteDrafts((prev) => {
      const next = { ...prev };
      delete next[selectedDateKey];
      return next;
    });
    showToast(noteDraft.trim() ? "Fasting day note saved." : "Fasting day note cleared.", "success");
  };

  const handleTagSelectedDay = (tag: FastTagType | null) => {
    const nextLogs = { ...fastingStore.logs };
    if (tag === null || nextLogs[selectedDateKey] === tag) {
      delete nextLogs[selectedDateKey];
    } else {
      nextLogs[selectedDateKey] = tag;
    }
    const nextStore: UnifiedFastingStore = { ...fastingStore, logs: nextLogs };
    setFastingStore(nextStore);
    saveUnifiedFastingStore(nextStore);
  };

  const handleUpdateQazaOwed = (target: number) => {
    const clamped = Math.max(0, Math.min(365, Math.round(target) || 0));
    const nextStore: UnifiedFastingStore = { ...fastingStore, qazaOwedTarget: clamped };
    setFastingStore(nextStore);
    saveUnifiedFastingStore(nextStore);
  };

  const convertedG2H = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(gregInput)) return null;
    const [y, m, d] = gregInput.split("-").map((v) => parseInt(v, 10));
    const dt = new Date(y, m - 1, d);
    if (Number.isNaN(dt.getTime())) return null;
    return { date: dt, hijri: getHijriDateDetails(dt, hijriOffset) };
  }, [gregInput, hijriOffset]);

  const convertedH2G = useMemo(
    () => hijriToGregorian(hijriYearInput, hijriMonthInput, hijriDayInput, hijriOffset),
    [hijriYearInput, hijriMonthInput, hijriDayInput, hijriOffset]
  );

  const upcomingEvents = useMemo(
    () =>
      ISLAMIC_EVENTS.map((ev) => ({
        event: ev,
        next: findNextIslamicEventDate(ev.hijriMonth, ev.hijriDay, today, hijriOffset),
      })),
    [today, hijriOffset]
  );

  const triggerIcsDownload = (eventsToExport: typeof ISLAMIC_EVENTS, filename: string) => {
    if (typeof window === "undefined") return;
    const content = generateIslamicEventsIcs(eventsToExport, today, hijriOffset);
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${filename} for Apple & Google Calendar.`, "success");
  };

  // Build 7-column monthly grid cells for the currently viewed Gregorian month
  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: {
      date: Date | null;
      gregorianDay: number;
      hijri: ReturnType<typeof getHijriDateDetails> | null;
      isToday: boolean;
      isSelected: boolean;
      isWhiteDay: boolean;
      isSunnahMondayThursday: boolean;
      holidayName: string | null;
      fastTag: FastTagType | null;
    }[] = [];

    // Leading empty cells
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({
        date: null,
        gregorianDay: 0,
        hijri: null,
        isToday: false,
        isSelected: false,
        isWhiteDay: false,
        isSunnahMondayThursday: false,
        holidayName: null,
        fastTag: null,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(year, month, d);
      const cellKey = toLocalDateKey(cellDate);
      const hInfo = getHijriDateDetails(cellDate, hijriOffset);
      const isToday =
        cellDate.getDate() === today.getDate() &&
        cellDate.getMonth() === today.getMonth() &&
        cellDate.getFullYear() === today.getFullYear();
      const isSelected =
        cellDate.getDate() === selectedDate.getDate() &&
        cellDate.getMonth() === selectedDate.getMonth() &&
        cellDate.getFullYear() === selectedDate.getFullYear();
      const isWhiteDay = hInfo.day >= 13 && hInfo.day <= 15;
      const dow = cellDate.getDay();
      const isSunnahMondayThursday = dow === 1 || dow === 4;
      const matchedEvent = ISLAMIC_EVENTS.find(
        (ev) => ev.hijriMonth === hInfo.month && ev.hijriDay === hInfo.day
      );

      cells.push({
        date: cellDate,
        gregorianDay: d,
        hijri: hInfo,
        isToday,
        isSelected,
        isWhiteDay,
        isSunnahMondayThursday,
        holidayName: matchedEvent ? matchedEvent.title : null,
        fastTag: fastingStore.logs[cellKey] || null,
      });
    }

    return cells;
  }, [viewDate, today, selectedDate, hijriOffset, fastingStore.logs]);

  // Check if selected date is a Sunnah fasting day
  const selectedDayOfWeek = selectedDate.getDay();
  const isMondayOrThursday = selectedDayOfWeek === 1 || selectedDayOfWeek === 4;
  const isWhiteDay = selectedHijri.day >= 13 && selectedHijri.day <= 15;

  const navigateMonth = (delta: number) => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const jumpToToday = () => {
    const now = new Date();
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(now);
  };

  // Locate the nearest upcoming Gregorian occurrence of a Hijri holiday and jump the grid to it
  const jumpToIslamicEvent = (hijriMonth: number, hijriDay: number) => {
    const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    for (let i = 0; i < 366; i++) {
      const h = getHijriDateDetails(cursor, hijriOffset);
      if (h.month === hijriMonth && h.day === hijriDay) {
        const matchDate = new Date(cursor);
        setViewDate(new Date(matchDate.getFullYear(), matchDate.getMonth(), 1));
        setSelectedDate(matchDate);
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Current Hijri Date Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border border-emerald-800/40 p-6 md:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <Moon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Umm al-Qura Hijri Calendar</span>
            </div>

            <h2 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
              {selectedHijri.day} {selectedHijri.monthName} {selectedHijri.year} AH
            </h2>

            <p className="font-arabic text-2xl text-emerald-300 font-bold">
              {selectedHijri.day} {selectedHijri.monthArabic} {selectedHijri.year} هـ
            </p>

            <p className="text-xs text-slate-400">
              Selected Gregorian Date:{" "}
              <strong className="text-slate-200" suppressHydrationWarning>
                {selectedDate.toLocaleDateString(undefined, {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </strong>
            </p>
          </div>

          {/* Right Column: Moon-Sighting Offset & Fasting Badges */}
          <div className="flex flex-col gap-2.5">
            {onChangeHijriOffset && (
              <div className="bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 text-xs">
                <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                  <Sliders className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Moon-Sighting Offset:</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[-2, -1, 0, 1, 2].map((off) => (
                    <button
                      key={off}
                      onClick={() => onChangeHijriOffset(off)}
                      className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold transition ${
                        hijriOffset === off
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {off > 0 ? `+${off}d` : `${off}d`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isMondayOrThursday && (
              <div className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 px-4 py-2 rounded-2xl flex items-center gap-2.5 text-xs font-semibold">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Sunnah Fasting Day (Monday / Thursday)</span>
              </div>
            )}

            {isWhiteDay && (
              <div className="bg-teal-500/20 border border-teal-500/40 text-teal-200 px-4 py-2 rounded-2xl flex items-center gap-2.5 text-xs font-semibold">
                <Star className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Ayyam al-Beed (White Days Fasting: {selectedHijri.day}th)</span>
              </div>
            )}

            <div className="bg-slate-900/80 border border-slate-800 px-4 py-2.5 rounded-2xl text-xs space-y-0.5">
              <span className="text-slate-400 block font-medium">Sacred Months (الأشهر الحرم):</span>
              <span className="text-emerald-400 font-medium">
                Dhul-Qi&apos;dah, Dhul-Hijjah, Muharram, and Rajab
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 7-Column Monthly Hijri + Gregorian Calendar Grid */}
      <div className="rounded-3xl bg-slate-900/75 border border-slate-800 p-5 shadow-xl space-y-4">
        {/* Month Navigation Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white">
              {viewDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </h3>
            <p className="text-xs text-emerald-400 font-medium">
              Tap any day to inspect Hijri date & Sunnah fasts
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Legend Pills */}
            <div className="hidden md:flex items-center gap-3 mr-2 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-teal-400" />
                White Days (13–15)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Mon/Thu Sunnah
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Islamic Event
              </span>
            </div>

            <button
              onClick={() => navigateMonth(-1)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={jumpToToday}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 border border-slate-700 transition"
            >
              Today
            </button>
            <button
              onClick={() => navigateMonth(1)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 7 Weekday Column Headers */}
        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {WEEKDAYS.map((day) => (
            <div key={day} className={day === "Fri" ? "text-emerald-400" : ""}>
              {day}
            </div>
          ))}
        </div>

        {/* Day Cells Grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {calendarDays.map((cell, idx) => {
            if (!cell.date || !cell.hijri) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="h-16 sm:h-20 rounded-2xl bg-slate-950/20 border border-transparent"
                />
              );
            }

            return (
              <button
                key={cell.date.toISOString()}
                onClick={() => cell.date && setSelectedDate(cell.date)}
                className={`h-16 sm:h-20 rounded-2xl p-2 border text-left flex flex-col justify-between transition relative overflow-hidden ${
                  cell.isSelected
                    ? "bg-emerald-950/80 border-emerald-400 ring-2 ring-emerald-500/40"
                    : cell.isToday
                    ? "bg-slate-800/90 border-emerald-500/60"
                    : cell.holidayName
                    ? "bg-amber-950/30 border-amber-500/40 hover:border-amber-400"
                    : cell.isWhiteDay
                    ? "bg-teal-950/30 border-teal-500/30 hover:border-teal-400/60"
                    : "bg-slate-950/50 border-white/[0.05] hover:border-white/[0.15] hover:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs sm:text-sm font-bold font-mono ${
                      cell.isToday || cell.isSelected ? "text-white" : "text-slate-300"
                    }`}
                  >
                    {cell.gregorianDay}
                  </span>

                  {/* Status Dots */}
                  <div className="flex items-center gap-0.5">
                    {cell.holidayName && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                    {cell.isWhiteDay && <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />}
                    {cell.isSunnahMondayThursday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    )}
                  </div>
                </div>

                <div className="mt-auto">
                  <div className="text-[10px] sm:text-xs font-mono font-bold text-emerald-400 truncate">
                    {cell.hijri.day}{" "}
                    <span className="hidden sm:inline font-sans font-normal text-[10px] text-slate-400">
                      {cell.hijri.monthName.slice(0, 6)}
                    </span>
                  </div>
                  {cell.fastTag ? (
                    <div className="text-[10px] font-bold text-emerald-300 truncate">
                      {FAST_TAG_META[cell.fastTag].shortLabel}
                    </div>
                  ) : cell.holidayName ? (
                    <div className="text-[11px] text-amber-300 font-semibold truncate">
                      {cell.holidayName}
                    </div>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>

        {/* Unified Fasting & Qaza Fast Tagging Bar for Selected Day */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>
                Tag Fast for {selectedHijri.day} {selectedHijri.monthName} ({selectedDateKey})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/35 text-sky-300 font-semibold">
                Shawwal: {Math.min(6, fastingSummary.shawwalCount)}/6
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 font-semibold">
                Qaza Left: {fastingSummary.qazaRemaining}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["ramadan", "sunnah", "shawwal", "qaza"] as FastTagType[]).map((tag) => {
              const active = selectedFastTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleTagSelectedDay(tag)}
                  className={`min-h-10 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    active
                      ? FAST_TAG_META[tag].badgeClass
                      : "bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white"
                  }`}
                >
                  {FAST_TAG_META[tag].label}
                </button>
              );
            })}
            {selectedFastTag && (
              <button
                type="button"
                onClick={() => handleTagSelectedDay(null)}
                className="min-h-10 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-rose-500/20 text-rose-300 border border-slate-700 transition"
              >
                Clear Day
              </button>
            )}
          </div>

          <form
            onSubmit={handleSaveSelectedNote}
            className="flex flex-col sm:flex-row gap-2 bg-slate-950/60 border border-slate-800 rounded-2xl p-2.5"
          >
            <input
              type="text"
              value={noteDraft}
              onChange={(e) =>
                setNoteDrafts((prev) => ({ ...prev, [selectedDateKey]: e.target.value }))
              }
              maxLength={MAX_FASTING_NOTE_LENGTH}
              placeholder={`Note for ${selectedHijri.day} ${selectedHijri.monthName} (reflection or Qaza reason)...`}
              aria-label="Selected day fasting note"
              className="flex-1 min-h-9 rounded-xl bg-slate-900 border border-slate-700 px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="min-h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold shrink-0 transition"
            >
              Save Note
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-2xl px-3.5 py-2.5 text-xs">
            <div className="text-slate-300">
              <strong className="text-white">Missed Ramadan Fasts Owed (Qaza):</strong>{" "}
              {fastingSummary.qazaCompletedCount} made up of {fastingStore.qazaOwedTarget}
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="qaza-owed-input" className="text-[11px] text-slate-400">
                Owed:
              </label>
              <input
                id="qaza-owed-input"
                type="number"
                inputMode="numeric"
                min={0}
                max={365}
                value={fastingStore.qazaOwedTarget}
                onChange={(e) => handleUpdateQazaOwed(parseInt(e.target.value, 10))}
                className="w-20 min-h-9 rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-1 text-xs text-white font-mono text-center focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Two-Way Offline Gregorian <-> Hijri Date Converter */}
      <div className="rounded-3xl bg-slate-900/75 border border-slate-800 p-5 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
            <h3 className="text-base font-bold text-white">Two-Way Hijri &amp; Gregorian Converter</h3>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setConverterMode("g2h")}
              className={`min-h-9 px-3 py-1 rounded-lg font-semibold transition ${
                converterMode === "g2h"
                  ? "bg-emerald-700 text-white"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Gregorian → Hijri
            </button>
            <button
              type="button"
              onClick={() => setConverterMode("h2g")}
              className={`min-h-9 px-3 py-1 rounded-lg font-semibold transition ${
                converterMode === "h2g"
                  ? "bg-emerald-700 text-white"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Hijri → Gregorian
            </button>
          </div>
        </div>

        {converterMode === "g2h" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
            <div>
              <label htmlFor="greg-to-hijri-input" className="text-xs text-slate-400 block mb-1">
                Choose Gregorian Date
              </label>
              <input
                id="greg-to-hijri-input"
                type="date"
                value={gregInput}
                onChange={(e) => setGregInput(e.target.value)}
                className="w-full min-h-11 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/30 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-400">Equivalent Hijri Date</div>
                <div className="text-sm font-bold text-white">
                  {convertedG2H ? convertedG2H.hijri.formattedEn : "Enter a valid date"}
                </div>
                {convertedG2H && (
                  <div className="font-arabic text-base text-emerald-300">
                    {convertedG2H.hijri.formattedAr}
                  </div>
                )}
              </div>
              {convertedG2H && (
                <button
                  type="button"
                  onClick={() => {
                    setViewDate(
                      new Date(convertedG2H.date.getFullYear(), convertedG2H.date.getMonth(), 1)
                    );
                    setSelectedDate(convertedG2H.date);
                  }}
                  className="min-h-10 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold shrink-0 transition"
                >
                  Jump
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="hijri-day-in" className="text-[11px] text-slate-400 block mb-1">
                  Day
                </label>
                <input
                  id="hijri-day-in"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={30}
                  value={hijriDayInput}
                  onChange={(e) =>
                    setHijriDayInput(Math.max(1, Math.min(30, parseInt(e.target.value, 10) || 1)))
                  }
                  className="w-full min-h-11 rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-sm text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label htmlFor="hijri-month-in" className="text-[11px] text-slate-400 block mb-1">
                  Month
                </label>
                <select
                  id="hijri-month-in"
                  value={hijriMonthInput}
                  onChange={(e) => setHijriMonthInput(parseInt(e.target.value, 10))}
                  className="w-full min-h-11 rounded-xl bg-slate-950 border border-slate-700 px-2 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {HIJRI_MONTHS.map((m) => (
                    <option key={m.index} value={m.index}>
                      {m.index}. {m.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hijri-year-in" className="text-[11px] text-slate-400 block mb-1">
                  Hijri Year
                </label>
                <input
                  id="hijri-year-in"
                  type="number"
                  inputMode="numeric"
                  min={1300}
                  max={1600}
                  value={hijriYearInput}
                  onChange={(e) =>
                    setHijriYearInput(
                      Math.max(1300, Math.min(1600, parseInt(e.target.value, 10) || 1448))
                    )
                  }
                  className="w-full min-h-11 rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-sm text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/30 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-400">Equivalent Gregorian Date</div>
                <div className="text-sm font-bold text-white">
                  {convertedH2G
                    ? convertedH2G.toLocaleDateString(undefined, {
                        weekday: "short",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "Out of supported range (1300–1600 AH)"}
                </div>
              </div>
              {convertedH2G && (
                <button
                  type="button"
                  onClick={() => {
                    setViewDate(new Date(convertedH2G.getFullYear(), convertedH2G.getMonth(), 1));
                    setSelectedDate(convertedH2G);
                  }}
                  className="min-h-10 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold shrink-0 transition"
                >
                  Jump
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Islamic Holidays & Sacred Occasions List with Countdowns & .ics Export */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-base text-white">
              Islamic Holidays &amp; Sacred Milestones
            </h3>
          </div>
          <button
            type="button"
            onClick={() => triggerIcsDownload(ISLAMIC_EVENTS, "noor-islamic-holidays.ics")}
            className="min-h-10 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Full Year (.ics)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {upcomingEvents.map(({ event, next }, index) => {
            const isCurrentMonth = event.hijriMonth === hijriToday.month;
            const isApproaching = next !== null && next.daysRemaining <= 30;
            const countdownLabel =
              next === null
                ? ""
                : next.daysRemaining === 0
                ? "Today"
                : next.daysRemaining === 1
                ? "Tomorrow"
                : `In ${next.daysRemaining} days`;

            return (
              <div
                key={index}
                className={`rounded-2xl p-4 border transition-all space-y-2 ${
                  isApproaching
                    ? "bg-emerald-950/30 border-emerald-500/50 ring-1 ring-emerald-500/30"
                    : isCurrentMonth
                    ? "bg-slate-900/90 border-slate-700"
                    : "bg-slate-900/60 border-slate-800"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => jumpToIslamicEvent(event.hijriMonth, event.hijriDay)}
                    className="text-left flex-1 min-w-0"
                  >
                    <h4 className="font-bold text-white text-sm flex flex-wrap items-center gap-2">
                      <span>{event.title}</span>
                      {countdownLabel && (
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                          {countdownLabel}
                        </span>
                      )}
                    </h4>
                    <span className="font-arabic text-emerald-400 text-sm font-semibold block mt-0.5">
                      {event.arabicTitle}
                    </span>
                  </button>

                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <button
                      type="button"
                      onClick={() => jumpToIslamicEvent(event.hijriMonth, event.hijriDay)}
                      className="bg-slate-800/80 hover:bg-slate-700 px-2.5 py-1 rounded-xl border border-slate-700/60 text-right transition"
                    >
                      <span className="text-xs font-mono font-bold text-white block">
                        {event.hijriDay} {event.hijriMonthName}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {next
                          ? next.date.toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "Jump to date"}
                      </span>
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{event.description}</p>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => jumpToIslamicEvent(event.hijriMonth, event.hijriDay)}
                    className="text-[11px] font-semibold text-emerald-300 hover:text-emerald-200"
                  >
                    View on Calendar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerIcsDownload(
                        [event],
                        `noor-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`
                      )
                    }
                    className="text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1"
                  >
                    <Download className="w-3 h-3 text-emerald-400" />
                    <span>Add (.ics)</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
