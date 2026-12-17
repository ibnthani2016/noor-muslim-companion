"use client";

import React from "react";
import {
  TAJWEED_RULES,
  PRIMARY_LEGEND_CODES,
  stripTajweedTags,
  type TajweedRuleMeta,
} from "@/utils/tajweedRules";

export { TAJWEED_RULES, PRIMARY_LEGEND_CODES, stripTajweedTags };
export type { TajweedRuleMeta };

/**
 * Stack-based state machine parser converting AlQuran.cloud `quran-tajweed` strings
 * e.g. `بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ` -> accessible color-coded React nodes
 */
const MAX_TAJWEED_DEPTH = 8;

export function renderTajweedText(raw: string, recursionDepth = 0): React.ReactNode {
  if (!raw || !raw.includes("[") || recursionDepth >= MAX_TAJWEED_DEPTH) return raw;

  const nodes: React.ReactNode[] = [];
  let i = 0;
  let keyCounter = 0;
  let plainBuf = "";

  const flushPlain = () => {
    if (plainBuf) {
      nodes.push(plainBuf);
      plainBuf = "";
    }
  };

  while (i < raw.length) {
    if (raw[i] === "[") {
      const slice = raw.slice(i, i + 14);
      const match = slice.match(/^\[([a-zA-Z])(?::\d+)?\[/);
      if (match) {
        flushPlain();
        const ruleCode = match[1].toLowerCase();
        const contentStart = i + match[0].length;
        let depth = 1;
        let cursor = contentStart;
        while (cursor < raw.length && depth > 0) {
          if (raw[cursor] === "[") depth++;
          else if (raw[cursor] === "]") depth--;
          cursor++;
        }
        const innerText = raw.slice(contentStart, Math.max(contentStart, cursor - 1));
        let nextIdx = cursor;
        if (raw[nextIdx] === "]" && slice.endsWith("[[")) {
          nextIdx++;
        }

        const rule = TAJWEED_RULES[ruleCode];
        const innerRendered =
          innerText.includes("[") && recursionDepth < MAX_TAJWEED_DEPTH
            ? renderTajweedText(innerText, recursionDepth + 1)
            : innerText;
        nodes.push(
          <span
            key={`tj-${keyCounter++}`}
            className={rule ? rule.colorClass : undefined}
            title={rule ? `${rule.name} (${rule.arabicName}): ${rule.shortDesc}` : undefined}
          >
            {innerRendered}
          </span>
        );
        i = nextIdx;
        continue;
      }
    }

    if (raw[i] === "]") {
      i++;
      continue;
    }

    plainBuf += raw[i];
    i++;
  }

  flushPlain();
  return nodes;
}

export const TajweedLegendBar: React.FC = () => {
  const [selectedRule, setSelectedRule] = React.useState<string | null>(null);
  const activeMeta = selectedRule ? TAJWEED_RULES[selectedRule] : null;

  return (
    <div className="rounded-2xl bg-slate-900/75 border border-slate-800 px-3.5 py-2.5 space-y-2 min-w-0 max-w-full overflow-hidden">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 min-w-0">
        <span className="text-xs font-bold text-slate-300 shrink-0 mr-1">
          Tajweed Key (tap rule):
        </span>
        {PRIMARY_LEGEND_CODES.map((code) => {
          const rule = TAJWEED_RULES[code];
          const isSelected = selectedRule === code;
          return (
            <button
              key={code}
              onClick={() => setSelectedRule(isSelected ? null : code)}
              className={`flex items-center gap-1.5 px-3 min-h-9 py-1.5 rounded-full text-xs font-medium border shrink-0 active:scale-95 transition ${
                isSelected
                  ? "bg-slate-800 border-emerald-500/50 text-white"
                  : "bg-slate-950/70 border-slate-800 text-slate-300"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${rule.dotClass}`} />
              <span>{rule.name}</span>
            </button>
          );
        })}
      </div>

      {activeMeta && (
        <div className="flex items-center justify-between gap-2 text-xs bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5">
          <div>
            <span className={`font-bold ${activeMeta.colorClass}`}>{activeMeta.name}</span>{" "}
            <span className="font-arabic text-slate-300 mx-1">({activeMeta.arabicName})</span>
            <span className="text-slate-400">• {activeMeta.shortDesc}</span>
          </div>
          <button
            onClick={() => setSelectedRule(null)}
            className="text-xs text-slate-300 hover:text-white shrink-0"
          >
            Hide
          </button>
        </div>
      )}
    </div>
  );
};
