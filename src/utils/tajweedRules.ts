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
    name: "Qalqalah",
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
    colorClass: "text-violet-300",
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
  a: {
    code: "a",
    name: "Idgham (With Ghunnah)",
    arabicName: "إدغام بغنة",
    shortDesc: "Merging Noon/Tanween into ينمو with 2-count nasalization",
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
    colorClass: "text-slate-500",
    dotClass: "bg-slate-400",
  },
  s: {
    code: "s",
    name: "Silent",
    arabicName: "حرف صامت",
    shortDesc: "Written letter not pronounced",
    colorClass: "text-slate-500",
    dotClass: "bg-slate-400",
  },
  l: {
    code: "l",
    name: "Laam Shamsiyah",
    arabicName: "لام شمسية",
    shortDesc: "Assimilated solar Laam",
    colorClass: "text-slate-500",
    dotClass: "bg-slate-400",
  },
};

export const PRIMARY_LEGEND_CODES = ["q", "g", "f", "i", "n", "m", "h"];

/**
 * Strip Tajweed bracket markup to plain Uthmani Arabic (useful for Copy/Card Studio export)
 */
export function stripTajweedTags(raw: string): string {
  if (!raw || !raw.includes("[")) return raw;
  let out = raw;
  let guard = 0;
  const pattern = /\[[a-zA-Z](?::\d+)?\[([^\[\]]*)\]\]?/g;
  while (pattern.test(out) && guard < 8) {
    out = out.replace(pattern, "$1");
    guard++;
  }
  return out.replace(/\[[a-zA-Z](?::\d+)?\[|\]/g, "");
}
