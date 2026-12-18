"use client";

import React, { useState } from "react";
import { EnglishTafsirEditionId, TafsirEntryData } from "@/types";
import { ENGLISH_TAFSIR_EDITIONS } from "@/data/quranData";
import { showToast } from "@/components/ToastHost";
import { BookOpen, Check, Copy, Loader2 } from "lucide-react";

interface QuranTafsirPanelProps {
  surahNumber: number;
  ayahNumber: number;
  selectedEditionId: EnglishTafsirEditionId;
  tafsirEntry?: TafsirEntryData;
  onChangeEdition: (editionId: EnglishTafsirEditionId) => void;
  onClose?: () => void;
}

export const QuranTafsirPanel: React.FC<QuranTafsirPanelProps> = ({
  surahNumber,
  ayahNumber,
  selectedEditionId,
  tafsirEntry,
  onChangeEdition,
  onClose,
}) => {
  const [displayMode, setDisplayMode] = useState<"both" | "english" | "arabic">("both");
  const [copied, setCopied] = useState(false);

  const activeMeta =
    ENGLISH_TAFSIR_EDITIONS.find((e) => e.id === selectedEditionId) ||
    ENGLISH_TAFSIR_EDITIONS[0];

  const handleCopyTafsir = () => {
    if (!tafsirEntry || typeof navigator === "undefined") return;
    const parts: string[] = [`Tafsir (${surahNumber}:${ayahNumber})`];
    if (displayMode !== "arabic" && tafsirEntry.englishTafsir) {
      parts.push(`${tafsirEntry.editionName} (${tafsirEntry.author}):\n${tafsirEntry.englishTafsir}`);
    }
    if (displayMode !== "english" && tafsirEntry.arabicTafsir) {
      parts.push(`التفسير الميسر:\n${tafsirEntry.arabicTafsir}`);
    }
    navigator.clipboard
      ?.writeText(parts.join("\n\n"))
      .then(() => {
        setCopied(true);
        showToast(`Copied Tafsir for ${surahNumber}:${ayahNumber}.`, "success");
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {
        showToast("Clipboard copy unavailable in this browser.", "error");
      });
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mt-4 pt-3.5 border-t border-slate-800/80 bg-slate-950/70 rounded-2xl p-4 space-y-3 text-xs"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BookOpen className="w-4 h-4 text-teal-400 shrink-0" />
          <span className="font-bold text-teal-300 uppercase tracking-wider text-xs truncate">
            Scholarly Tafsir ({surahNumber}:{ayahNumber})
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyTafsir}
            disabled={!tafsirEntry || tafsirEntry.loading}
            className={`min-h-9 px-2.5 py-1 rounded-xl border text-[11px] font-semibold flex items-center gap-1 transition ${
              !tafsirEntry || tafsirEntry.loading
                ? "bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed"
                : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
            }`}
            aria-label={`Copy Tafsir for Verse ${ayahNumber}`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-9 px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-semibold transition"
            >
              Hide
            </button>
          )}
        </div>
      </div>

      {/* Scholarly English Tafsir Edition Switcher */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Choose English Tafsir Edition">
          {ENGLISH_TAFSIR_EDITIONS.map((ed) => {
            const isSelected = selectedEditionId === ed.id;
            return (
              <button
                key={ed.id}
                type="button"
                onClick={() => onChangeEdition(ed.id)}
                className={`min-h-9 px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition ${
                  isSelected
                    ? "bg-emerald-700 border-emerald-500 text-white"
                    : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
                }`}
              >
                {ed.shortName}
              </button>
            );
          })}
        </div>

        {/* Display Mode: Both / English Only / Arabic Only */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">
            <strong className="text-slate-200">{activeMeta.name}</strong> • {activeMeta.author}
          </span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-900 border border-slate-800 rounded-xl text-[11px]">
            {(
              [
                { id: "both", label: "Both" },
                { id: "english", label: "English" },
                { id: "arabic", label: "Arabic" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDisplayMode(opt.id)}
                className={`min-h-8 px-2.5 py-0.5 rounded-lg font-semibold transition ${
                  displayMode === opt.id
                    ? "bg-teal-700 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scrollable Tafsir Reading Body */}
      {tafsirEntry?.loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-teal-300">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading {activeMeta.shortName} &amp; Al-Muyassar...</span>
        </div>
      ) : (
        <div className="max-h-[380px] sm:max-h-[440px] overflow-y-auto pr-1 space-y-4">
          {displayMode !== "arabic" && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                English Exegesis — {tafsirEntry?.editionName || activeMeta.name}
              </div>
              <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                {tafsirEntry?.englishTafsir}
              </p>
            </div>
          )}

          {displayMode === "both" && <div className="h-px bg-slate-800/80" />}

          {displayMode !== "english" && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-teal-300 text-right font-arabic">
                التفسير الميسر (العربية)
              </div>
              <p
                dir="rtl"
                className="font-arabic text-base sm:text-lg text-emerald-200 leading-loose text-right whitespace-pre-line"
              >
                {tafsirEntry?.arabicTafsir}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
