"use client";

import React from "react";

export interface TajweedRuleMeta {
  code: string;
  name: string;
  arabicName: string;
  shortDesc: string;
  colorClass: string;
  dotClass: string;
}

export const TAJWEED_RULES: Record<string, TajweedRuleMeta> = {
  q: {
    code: "q",
    name: "Qalaqah",
    arabicName: "قلقلة",
    shortDesc: "Crisp echoing bounce on قطب جد",
    colorClass: "text-rose-400",
    dotClass: "bg-rose-400",
  },
  n: {
    code: "n",
    name: "Madd (2)",
    arabicName: "مد طبيعي",
    shortDesc: "Natural 2-count vowel elongation",
    colorClass: "text-sky-400",
    dotClass: "bg-sky-400",
  },
  p: {
    code: "p",
    name: "Madd (2/4/6)",
    arabicName: "مد عارض",
    shortDesc: "Permissible 2, 4, or 6-count stop elongation",
    colorClass: "text-blue-400",
    dotClass: "bg-blue-400",
  },
  o: {
    code: "o",
    name: "Madd (4-5)",
    arabicName: "مد واجب",
    shortDesc: "Obligatory 4 to 5-count elongation",
    colorClass: "text-indigo-300",
    dotClass: "bg-indigo-400",
  },
  m: {
    code: "m",
    name: "Madd (6)",
    arabicName: "مد لازم",
    shortDesc: "Necessary 6-count elongation",
    colorClass: "text-violet-300 font-semibold",
    dotClass: "bg-violet-400",
  },
  f: {
    code: "f",
    name: "Ikhfa",
    arabicName: "إخفاء",
    shortDesc: "Light nasal hiding of Noon/Tanween (2 counts)",
    colorClass: "text-fuchsia-400",
    dotClass: "bg-fuchsia-400",
  },
  c: {
    code: "c",
    name: "Ikhfa Shafawi",
    arabicName: "إخفاء شفوي",
    shortDesc: "Lip hiding of Meem before Ba",
    colorClass: "text-pink-400",
    dotClass: "bg-pink-400",
  },
  g: {
    code: "g",
    name: "Ghunnah / Idgham",
    arabicName: "غنة / إدغام",
    shortDesc: "Nasal merging held for 2 counts",
    colorClass: "text-emerald-400",
    dotClass: "bg-emerald-400",
  },
  w: {
    code: "w",
    name: "Idgham Shafawi",
    arabicName: "إدغام شفوي",
    shortDesc: "Merging Meem into Meem with Ghunnah",
    colorClass: "text-teal-300",
    dotClass: "bg-teal-400",
  },
  u: {
    code: "u",
    name: "Idgham (No Ghunnah)",
    arabicName: "إدغام بلا غنة",
    shortDesc: "Clean merging into Laam or Ra",
    colorClass: "text-teal-400",
    dotClass: "bg-teal-500",
  },
  i: {
    code: "i",
    name: "Iqlab",
    arabicName: "إقلاب",
    shortDesc: "Turning Noon/Tanween into Meem before Ba",
    colorClass: "text-amber-400",
    dotClass: "bg-amber-400",
  },
  h: {
    code: "h",
    name: "Silent / Wasl",
    arabicName: "همزة وصل",
    shortDesc: "Unpronounced connecting letter",
    colorClass: "opacity-55",
    dotClass: "bg-slate-400",
  },
  s: {
    code: "s",
    name: "Silent",
    arabicName: "حرف صامت",
    shortDesc: "Written letter not pronounced",
    colorClass: "opacity-55",
    dotClass: "bg-slate-400",
  },
  l: {
    code: "l",
    name: "Laam Shamsiyah",
    arabicName: "لام شمسية",
    shortDesc: "Assimilated solar Laam",
    colorClass: "opacity-55",
    dotClass: "bg-slate-400",
  },
};

export const PRIMARY_LEGEND_CODES = ["q", "g", "f", "i", "n", "m", "h"];

/**
 * Strip Tajweed bracket markup to plain Uthmani Arabic (useful for Copy/Card Studio export)
 */
export function stripTajweedTags(raw: string): string {
  if (!raw || !raw.includes("[")) return raw;
  // Iteratively unwrap [rule(:id)?[content]] until no tags remain
  let out = raw;
  let guard = 0;
  const pattern = /\[[a-zA-Z](?::\d+)?\[([^\[\]]*)\]\]/g;
  while (pattern.test(out) && guard < 8) {
    out = out.replace(pattern, "$1");
    guard++;
  }
  return out.replace(/\[[a-zA-Z](?::\d+)?\[|\]\]/g, "");
}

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
      // Match opening tag header: `[code` or `[code:digits` followed by `[`
      const slice = raw.slice(i, i + 14);
      const match = slice.match(/^\[([a-zA-Z])(?::\d+)?\[/);
      if (match) {
        flushPlain();
        const ruleCode = match[1].toLowerCase();
        const contentStart = i + match[0].length;
        // Find matching closing `]` for the inner bracket
        let depth = 1;
        let cursor = contentStart;
        while (cursor < raw.length && depth > 0) {
          if (raw[cursor] === "[") depth++;
          else if (raw[cursor] === "]") depth--;
          cursor++;
        }
        const innerText = raw.slice(contentStart, Math.max(contentStart, cursor - 1));
        // Advance past optional outer `]` if AlQuran.cloud emitted single or double closing bracket
        // Note: AlQuran.cloud format is `[h:1[ٱ]` (one closing `]`!) or occasionally `]]`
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

    // Skip stray unmatched closing brackets from malformed tags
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
    <div className="rounded-2xl bg-slate-900/75 border border-slate-800 px-3.5 py-2.5 space-y-2">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <span className="text-[11px] font-bold text-slate-300 shrink-0 mr-1">
          Tajweed Key (tap rule):
        </span>
        {PRIMARY_LEGEND_CODES.map((code) => {
          const rule = TAJWEED_RULES[code];
          const isSelected = selectedRule === code;
          return (
            <button
              key={code}
              onClick={() => setSelectedRule(isSelected ? null : code)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border shrink-0 active:scale-95 transition ${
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
            className="text-[11px] text-slate-400 hover:text-white shrink-0"
          >
            Hide
          </button>
        </div>
      )}
    </div>
  );
};
