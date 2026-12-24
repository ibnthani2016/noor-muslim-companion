"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Coins,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Users,
  HeartHandshake,
  Globe,
  Loader2,
  Plus,
  Trash2,
  Printer,
  Calendar,
  Sparkles,
  BookmarkCheck,
} from "lucide-react";
import {
  calculatePureGoldGrams,
  calculateZakatSummary,
  fetchLiveMetalSpotPrices,
  GoldKaratWeights,
  summarizeZakatPayouts,
  ZAKAT_HISTORY_STORAGE_KEY,
  ZakatAssetInputs as AssetInputs,
  ZakatHistoryStore,
} from "@/utils/zakat";
import { getHijriDateDetails } from "@/utils/hijri";
import { showToast } from "@/components/ToastHost";

const CURRENCY_PRESETS: Record<
  string,
  { iso: string; label: string; goldPerGram: number; silverPerGram: number; fitranaDefault: number }
> = {
  $: { iso: "usd", label: "USD ($)", goldPerGram: 88.0, silverPerGram: 1.05, fitranaDefault: 12 },
  "€": { iso: "eur", label: "EUR (€)", goldPerGram: 81.0, silverPerGram: 0.97, fitranaDefault: 10 },
  "£": { iso: "gbp", label: "GBP (£)", goldPerGram: 69.0, silverPerGram: 0.82, fitranaDefault: 7 },
  "SAR ": { iso: "sar", label: "SAR (ر.س)", goldPerGram: 330.0, silverPerGram: 3.95, fitranaDefault: 25 },
  "AED ": { iso: "aed", label: "AED (د.إ)", goldPerGram: 323.0, silverPerGram: 3.85, fitranaDefault: 25 },
  "CAD ": { iso: "cad", label: "CAD ($)", goldPerGram: 122.0, silverPerGram: 1.45, fitranaDefault: 15 },
  "₨ ": { iso: "pkr", label: "PKR (₨)", goldPerGram: 24500.0, silverPerGram: 295.0, fitranaDefault: 500 },
  "₹ ": { iso: "inr", label: "INR (₹)", goldPerGram: 7400.0, silverPerGram: 90.0, fitranaDefault: 150 },
  "₦": { iso: "ngn", label: "NGN (₦)", goldPerGram: 142000.0, silverPerGram: 1700.0, fitranaDefault: 4500 },
};

export const ZakatCalculator: React.FC = () => {
  const [activeMode, setActiveMode] = useState<"mal" | "fitr">("mal");
  const [currencySymbol, setCurrencySymbol] = useState<string>("$");
  const [goldPricePerGram, setGoldPricePerGram] = useState<number>(88.0);
  const [silverPricePerGram, setSilverPricePerGram] = useState<number>(1.05);
  const [nisabStandard, setNisabStandard] = useState<"gold" | "silver">("gold");

  // User financial assets
  const [assets, setAssets] = useState<AssetInputs>({
    cash: 0,
    goldGrams: 0,
    silverGrams: 0,
    investments: 0,
    businessGoods: 0,
    moneyOwedToYou: 0,
    shortTermDebts: 0,
  });

  // Zakat al-Fitr (Fitrana) & Fidyah state
  const [householdMembers, setHouseholdMembers] = useState<number>(4);
  const [fitranaPerPerson, setFitranaPerPerson] = useState<number>(12);
  const [missedFastDays, setMissedFastDays] = useState<number>(0);
  const hasHydratedRef = useRef<boolean>(false);

  // Phase 9: Live Metal Spot Rates, Multi-Karat Gold Calculator, Hawl Date & Payout History
  const [isRefreshingSpot, setIsRefreshingSpot] = useState<boolean>(false);
  const [lastSpotDate, setLastSpotDate] = useState<string>("");
  const [showKaratCalc, setShowKaratCalc] = useState<boolean>(false);
  const [karatWeights, setKaratWeights] = useState<GoldKaratWeights>({
    k24: 0,
    k22: 0,
    k21: 0,
    k18: 0,
  });

  const [historyStore, setHistoryStore] = useState<ZakatHistoryStore>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(ZAKAT_HISTORY_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ZakatHistoryStore>;
          return {
            hawlDate: parsed.hawlDate || "",
            payouts: Array.isArray(parsed.payouts) ? parsed.payouts : [],
            snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
          };
        }
      } catch {
        // Ignore parse error
      }
    }
    return { hawlDate: "", payouts: [], snapshots: [] };
  });
  const [payoutAmount, setPayoutAmount] = useState<string>("");
  const [payoutRecipient, setPayoutRecipient] = useState<string>("");
  const [payoutNote, setPayoutNote] = useState<string>("");

  const persistHistory = (next: ZakatHistoryStore) => {
    setHistoryStore(next);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(ZAKAT_HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
    }
  };

  // Load saved Zakat state from localStorage on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const timerId = setTimeout(() => {
      try {
        const saved = localStorage.getItem("noor_zakat_state");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.currencySymbol) setCurrencySymbol(parsed.currencySymbol);
          if (typeof parsed.goldPricePerGram === "number") setGoldPricePerGram(parsed.goldPricePerGram);
          if (typeof parsed.silverPricePerGram === "number") setSilverPricePerGram(parsed.silverPricePerGram);
          if (parsed.nisabStandard === "gold" || parsed.nisabStandard === "silver") {
            setNisabStandard(parsed.nisabStandard);
          }
          if (parsed.assets) setAssets(parsed.assets);
          if (typeof parsed.householdMembers === "number") setHouseholdMembers(parsed.householdMembers);
          if (typeof parsed.fitranaPerPerson === "number") setFitranaPerPerson(parsed.fitranaPerPerson);
          if (typeof parsed.missedFastDays === "number") setMissedFastDays(parsed.missedFastDays);
        }
      } catch {
        // Ignore parse error
      } finally {
        hasHydratedRef.current = true;
      }
    }, 0);
    return () => clearTimeout(timerId);
  }, []);

  // Persist Zakat state to localStorage (only after initial load completes)
  useEffect(() => {
    if (!hasHydratedRef.current || typeof window === "undefined") return;
    localStorage.setItem(
      "noor_zakat_state",
      JSON.stringify({
        currencySymbol,
        goldPricePerGram,
        silverPricePerGram,
        nisabStandard,
        assets,
        householdMembers,
        fitranaPerPerson,
        missedFastDays,
      })
    );
  }, [
    currencySymbol,
    goldPricePerGram,
    silverPricePerGram,
    nisabStandard,
    assets,
    householdMembers,
    fitranaPerPerson,
    missedFastDays,
  ]);

  const handleCurrencyChange = (nextCurrency: string) => {
    setCurrencySymbol(nextCurrency);
    const preset = CURRENCY_PRESETS[nextCurrency];
    if (preset) {
      setGoldPricePerGram(preset.goldPerGram);
      setSilverPricePerGram(preset.silverPerGram);
      setFitranaPerPerson(preset.fitranaDefault);
    }
  };

  const {
    currentNisabValue,
    netZakatableWealth,
    isEligible,
    zakatDue,
    totalFitrana,
    totalFidyah,
  } = calculateZakatSummary({
    assets,
    goldPricePerGram,
    silverPricePerGram,
    nisabStandard,
    householdMembers,
    fitranaPerPerson,
    missedFastDays,
  });

  const handleInputChange = (field: keyof AssetInputs, value: string) => {
    const num = Math.max(0, parseFloat(value) || 0);
    setAssets((prev) => ({ ...prev, [field]: num }));
  };

  const handleKaratChange = (karat: keyof GoldKaratWeights, value: string) => {
    const num = Math.max(0, parseFloat(value) || 0);
    const nextWeights = { ...karatWeights, [karat]: num };
    setKaratWeights(nextWeights);
    const pureGrams = calculatePureGoldGrams(nextWeights);
    setAssets((prev) => ({ ...prev, goldGrams: pureGrams }));
  };

  const handleRefreshSpotPrices = async () => {
    if (isRefreshingSpot) return;
    const preset = CURRENCY_PRESETS[currencySymbol];
    if (!preset) return;
    setIsRefreshingSpot(true);
    const live = await fetchLiveMetalSpotPrices(preset.iso);
    setIsRefreshingSpot(false);
    if (live) {
      setGoldPricePerGram(live.goldPerGram);
      setSilverPricePerGram(live.silverPerGram);
      setLastSpotDate(live.rateDate);
      showToast(
        `Updated live spot rates (${live.rateDate}): Gold ${currencySymbol}${live.goldPerGram}/g`,
        "success"
      );
    } else {
      showToast("Live spot rate refresh unavailable offline. You can enter rates manually.", "info");
    }
  };

  const payoutSummary = summarizeZakatPayouts(zakatDue, historyStore.payouts);

  const handleAddPayout = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, parseFloat(payoutAmount) || 0);
    if (amt <= 0) {
      showToast("Enter a payout amount greater than 0.", "info");
      return;
    }
    const entry = {
      id: `zp-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      amount: Math.round(amt * 100) / 100,
      recipient: payoutRecipient.trim() || "Local Charity / Eligible Recipient",
      note: payoutNote.trim() || undefined,
    };
    persistHistory({
      ...historyStore,
      payouts: [entry, ...historyStore.payouts],
    });
    setPayoutAmount("");
    setPayoutRecipient("");
    setPayoutNote("");
    showToast(`Logged Zakat payout of ${currencySymbol}${entry.amount.toLocaleString()}.`, "success");
  };

  const handleDeletePayout = (id: string) => {
    persistHistory({
      ...historyStore,
      payouts: historyStore.payouts.filter((p) => p.id !== id),
    });
  };

  const handleSaveSnapshot = () => {
    const now = new Date();
    const hijriNow = getHijriDateDetails(now);
    const snap = {
      id: `zs-${Date.now()}`,
      date: now.toISOString().slice(0, 10),
      hijriLabel: hijriNow.formattedEn,
      currencySymbol,
      netWealth: Math.round(netZakatableWealth * 100) / 100,
      zakatDue: Math.round(zakatDue * 100) / 100,
      totalPaid: payoutSummary.totalPaid,
    };
    persistHistory({
      ...historyStore,
      snapshots: [snap, ...historyStore.snapshots.slice(0, 14)],
    });
    showToast(`Saved Zakat snapshot for ${hijriNow.formattedEn}.`, "success");
  };

  const handlePrintSummary = () => {
    if (typeof window === "undefined") return;
    window.print();
  };

  const hawlHijriLabel = (() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(historyStore.hawlDate)) return "";
    const [y, m, d] = historyStore.hawlDate.split("-").map((v) => parseInt(v, 10));
    const dt = new Date(y, m - 1, d);
    return Number.isNaN(dt.getTime()) ? "" : getHijriDateDetails(dt).formattedEn;
  })();

  const resetAll = () => {
    setAssets({
      cash: 0,
      goldGrams: 0,
      silverGrams: 0,
      investments: 0,
      businessGoods: 0,
      moneyOwedToYou: 0,
      shortTermDebts: 0,
    });
    setKaratWeights({ k24: 0, k22: 0, k21: 0, k18: 0 });
    showToast("Cleared Zakat asset inputs.", "info");
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Mode Switcher: Zakat al-Mal vs Zakat al-Fitr & Fidyah */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-2xl border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveMode("mal")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition ${
              activeMode === "mal"
                ? "bg-emerald-700 text-white shadow-md shadow-emerald-700/20"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Zakat al-Mal (2.5% Wealth)</span>
          </button>
          <button
            onClick={() => setActiveMode("fitr")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition ${
              activeMode === "fitr"
                ? "bg-emerald-700 text-white shadow-md shadow-emerald-700/20"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" />
            <span>Zakat al-Fitr (Fitrana) & Fidyah</span>
          </button>
        </div>

        <select
          value={currencySymbol}
          onChange={(e) => handleCurrencyChange(e.target.value)}
          className="bg-slate-900 border border-slate-700 text-xs font-semibold text-white rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
          aria-label="Select Currency"
        >
          {Object.entries(CURRENCY_PRESETS).map(([sym, meta]) => (
            <option key={sym} value={sym}>
              {meta.label}
            </option>
          ))}
        </select>
      </div>

      {activeMode === "fitr" ? (
        /* Zakat al-Fitr & Fidyah Calculator */
        <div className="space-y-6">
          <div className="rounded-3xl p-6 md:p-8 border border-emerald-500/40 bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                  <Users className="w-3.5 h-3.5" />
                  <span>Zakat al-Fitr & Fidyah Summary</span>
                </div>
                <h2 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
                  {currencySymbol}
                  {(totalFitrana + totalFidyah).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </h2>
                <p className="text-xs text-slate-300">
                  Includes{" "}
                  <strong className="text-emerald-300">
                    {currencySymbol}
                    {totalFitrana.toLocaleString()}
                  </strong>{" "}
                  Fitrana ({householdMembers} members) +{" "}
                  <strong className="text-amber-300">
                    {currencySymbol}
                    {totalFidyah.toLocaleString()}
                  </strong>{" "}
                  Fidyah ({missedFastDays} days).
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 space-y-4 text-xs">
              <h3 className="font-bold text-sm text-white">
                Zakat al-Fitr (Fitrana before Eid Prayer)
              </h3>
              <p className="text-slate-400">
                Obligatory upon every Muslim (adult or child) before the Eid al-Fitr prayer to purify the fast and feed the poor (~1 Sa&apos; or 2.5–3 kg of staple food per person).
              </p>

              <div>
                <label className="text-slate-300 font-medium block mb-1">
                  Number of Household Members
                </label>
                <input
                  type="number" inputMode="decimal"
                  min={1}
                  placeholder="1"
                  value={householdMembers || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setHouseholdMembers(v === "" ? 0 : Math.max(0, parseInt(v, 10) || 0));
                  }}
                  onBlur={() => {
                    if (householdMembers < 1) setHouseholdMembers(1);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-medium block mb-1">
                  Local Meal / Staple Cost per Person ({currencySymbol.trim()})
                </label>
                <input
                  type="number" inputMode="decimal"
                  min={0}
                  placeholder="0"
                  value={fitranaPerPerson || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFitranaPerPerson(v === "" ? 0 : Math.max(0, parseFloat(v) || 0));
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 space-y-4 text-xs">
              <h3 className="font-bold text-sm text-white">
                Fidyah (Missed Fasts Due to Permanent Illness / Old Age)
              </h3>
              <p className="text-slate-400">
                When someone cannot fast in Ramadan and cannot make up the fasts later due to chronic illness or advanced age, they feed one poor person per missed day.
              </p>

              <div>
                <label className="text-slate-300 font-medium block mb-1">
                  Number of Missed Fast Days
                </label>
                <input
                  type="number" inputMode="decimal"
                  min={0}
                  max={30}
                  placeholder="0"
                  value={missedFastDays || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setMissedFastDays(v === "" ? 0 : Math.min(30, Math.max(0, parseInt(v, 10) || 0)));
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">Total Fidyah Due:</span>
                <span className="font-mono font-bold text-sm text-amber-300">
                  {currencySymbol}
                  {totalFidyah.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Zakat al-Mal Calculator */
        <>
          {/* Result Hero Card */}
          <div
            className={`rounded-3xl p-6 md:p-8 border shadow-xl transition-all ${
              isEligible
                ? "bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border-emerald-500/50 ring-1 ring-emerald-500/30"
                : "bg-slate-900/80 border-slate-800"
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                  <Coins className="w-3.5 h-3.5" />
                  <span>Zakat al-Mal (2.5%)</span>
                </div>

                <h2 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">
                  {currencySymbol}
                  {zakatDue.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </h2>

                <p className="text-xs text-slate-400">
                  {isEligible ? (
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Zakat is required on your wealth.
                    </span>
                  ) : (
                    <span className="text-slate-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                      Your net wealth is below the Nisab threshold ({currencySymbol}
                      {currentNisabValue.toLocaleString()}). Zakat is not obligatory.
                    </span>
                  )}
                </p>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">Net Zakatable Wealth:</span>
                  <span className="font-mono font-bold text-white">
                    {currencySymbol}
                    {netZakatableWealth.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">Selected Nisab ({nisabStandard}):</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {currencySymbol}
                    {currentNisabValue.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">Total Deductions:</span>
                  <span className="font-mono text-rose-400">
                    -{currencySymbol}
                    {assets.shortTermDebts.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Nisab & Currency Settings */}
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Nisab Benchmark &amp; Metal Spot Rates ({currencySymbol.trim()})
                </h3>
                {lastSpotDate && (
                  <p className="text-[11px] text-emerald-400">Live XAU/XAG rates synced ({lastSpotDate})</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRefreshSpotPrices}
                  disabled={isRefreshingSpot}
                  className={`flex items-center gap-1.5 min-h-9 px-3 py-1 rounded-xl text-xs font-semibold border transition ${
                    isRefreshingSpot
                      ? "bg-slate-800 border-slate-700 text-slate-400 cursor-wait"
                      : "bg-emerald-950/70 hover:bg-emerald-900/70 border-emerald-500/40 text-emerald-300"
                  }`}
                >
                  {isRefreshingSpot ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  <span>Refresh Live Spot</span>
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  className="flex items-center gap-1 min-h-9 px-2.5 py-1 rounded-xl text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Clear Inputs</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {/* Nisab Selector */}
              <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800">
                <label className="text-slate-400 block mb-1 font-medium">Nisab Standard</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => setNisabStandard("gold")}
                    className={`py-1.5 px-2 rounded-lg font-semibold transition ${
                      nisabStandard === "gold"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    Gold (85g)
                  </button>
                  <button
                    onClick={() => setNisabStandard("silver")}
                    className={`py-1.5 px-2 rounded-lg font-semibold transition ${
                      nisabStandard === "silver"
                        ? "bg-slate-300/20 text-slate-200 border border-slate-400/40"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    Silver (595g)
                  </button>
                </div>
              </div>

              {/* Gold Price per gram */}
              <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800">
                <label className="text-slate-400 block mb-1 font-medium">
                  Gold Price / gram ({currencySymbol.trim()})
                </label>
                <input
                  type="number" inputMode="decimal"
                  value={goldPricePerGram || ""}
                  onChange={(e) => setGoldPricePerGram(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Silver Price per gram */}
              <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800">
                <label className="text-slate-400 block mb-1 font-medium">
                  Silver Price / gram ({currencySymbol.trim()})
                </label>
                <input
                  type="number" inputMode="decimal"
                  value={silverPricePerGram || ""}
                  onChange={(e) =>
                    setSilverPricePerGram(Math.max(0, parseFloat(e.target.value) || 0))
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Asset Input Fields Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Assets Section */}
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 space-y-4">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Zakatable Assets (held for 1 Lunar Year)</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-slate-300 font-medium block mb-1">
                    Cash in Hand & Bank Accounts
                  </label>
                  <input
                    type="number" inputMode="decimal"
                    placeholder="0.00"
                    value={assets.cash || ""}
                    onChange={(e) => handleInputChange("cash", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-medium block mb-1">
                      Pure Gold Owned (24K grams)
                    </label>
                    <input
                      type="number" inputMode="decimal"
                      placeholder="e.g. 50"
                      value={assets.goldGrams || ""}
                      onChange={(e) => handleInputChange("goldGrams", e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 font-medium block mb-1">
                      Silver Owned (grams)
                    </label>
                    <input
                      type="number" inputMode="decimal"
                      placeholder="e.g. 200"
                      value={assets.silverGrams || ""}
                      onChange={(e) => handleInputChange("silverGrams", e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Multi-Karat Gold Purity Converter */}
                <div className="rounded-xl bg-slate-950/70 border border-amber-500/25 p-3 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setShowKaratCalc((prev) => !prev)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-amber-300"
                  >
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Multi-Karat Gold Calculator (24K / 22K / 21K / 18K)</span>
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {showKaratCalc ? "Hide" : "Expand"}
                    </span>
                  </button>
                  {showKaratCalc && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(
                          [
                            { key: "k24", label: "24K (g)" },
                            { key: "k22", label: "22K (g)" },
                            { key: "k21", label: "21K (g)" },
                            { key: "k18", label: "18K (g)" },
                          ] as const
                        ).map((item) => (
                          <div key={item.key}>
                            <label
                              htmlFor={`gold-${item.key}`}
                              className="text-[11px] text-slate-400 block mb-0.5"
                            >
                              {item.label}
                            </label>
                            <input
                              id={`gold-${item.key}`}
                              type="number"
                              inputMode="decimal"
                              min={0}
                              placeholder="0"
                              value={karatWeights[item.key] || ""}
                              onChange={(e) => handleKaratChange(item.key, e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
                            />
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-emerald-300">
                        Pure 24K equivalent auto-applied:{" "}
                        <strong className="font-mono">{assets.goldGrams} g</strong>
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">
                    Stocks, Mutual Funds & Crypto
                  </label>
                  <input
                    type="number" inputMode="decimal"
                    placeholder="0.00"
                    value={assets.investments || ""}
                    onChange={(e) => handleInputChange("investments", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">
                    Trade Merchandise & Business Inventory
                  </label>
                  <input
                    type="number" inputMode="decimal"
                    placeholder="0.00"
                    value={assets.businessGoods || ""}
                    onChange={(e) => handleInputChange("businessGoods", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">
                    Loans Given Out (expected to be repaid)
                  </label>
                  <input
                    type="number" inputMode="decimal"
                    placeholder="0.00"
                    value={assets.moneyOwedToYou || ""}
                    onChange={(e) => handleInputChange("moneyOwedToYou", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* Liabilities & Guidance */}
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 space-y-4">
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  <span>Deductible Liabilities</span>
                </h3>

                <div>
                  <label className="text-slate-300 font-medium block mb-1 text-xs">
                    Debts & Immediate Bills Due this Month
                  </label>
                  <input
                    type="number" inputMode="decimal"
                    placeholder="0.00"
                    value={assets.shortTermDebts || ""}
                    onChange={(e) => handleInputChange("shortTermDebts", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    *Only deduct immediate due debts and bills, not future long-term mortgage principal.
                  </p>
                </div>
              </div>

              {/* Quranic Guidance */}
              <div className="rounded-2xl bg-slate-900/40 border border-slate-800/80 p-5 space-y-3">
                <h4 className="font-semibold text-xs text-emerald-400 uppercase tracking-wider">
                  Who Receives Zakat? (Quran 9:60)
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Zakat is distributed to the 8 categories specified by Allah: the poor (Al-Fuqara), the needy (Al-Masakin), those who work to collect it, those whose hearts are reconciled, freeing captives/slaves, those in heavy debt (Al-Gharimin), in the cause of Allah (Fi Sabilillah), and the stranded traveler (Ibn al-Sabil).
                </p>
              </div>
            </div>
          </div>

          {/* Annual Hawl Anniversary, Partial Payout Tracker & Printable Summary */}
          <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-400" />
                  <span>Hawl Anniversary &amp; Zakat Payout Log</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Track partial disbursements and keep dated annual snapshots locally on this device.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="min-h-10 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>Save Yearly Snapshot</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintSummary}
                  className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Print Summary</span>
                </button>
              </div>
            </div>

            {/* Hawl Date & Progress Bar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <label htmlFor="hawl-anniversary-date" className="text-xs font-semibold text-slate-300 block">
                  Annual Hawl Anniversary Date
                </label>
                <input
                  id="hawl-anniversary-date"
                  type="date"
                  value={historyStore.hawlDate}
                  onChange={(e) =>
                    persistHistory({ ...historyStore, hawlDate: e.target.value })
                  }
                  className="w-full min-h-10 rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                {hawlHijriLabel && (
                  <p className="text-[11px] text-emerald-300">
                    Lunar Hawl Marker: <strong>{hawlHijriLabel}</strong>
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold">
                    Paid{" "}
                    <strong className="text-emerald-300 font-mono">
                      {currencySymbol}
                      {payoutSummary.totalPaid.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </strong>{" "}
                    of{" "}
                    <strong className="text-white font-mono">
                      {currencySymbol}
                      {zakatDue.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </strong>{" "}
                    due
                  </span>
                  <span className="font-mono text-xs font-bold text-emerald-400">
                    {payoutSummary.percentPaid}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${payoutSummary.percentPaid}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Remaining balance:{" "}
                  <strong className="text-amber-300 font-mono">
                    {currencySymbol}
                    {payoutSummary.remainingDue.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </strong>
                </p>
              </div>
            </div>

            {/* Log a Partial Zakat Payout */}
            <form
              onSubmit={handleAddPayout}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-slate-950/60 border border-slate-800 rounded-2xl p-3"
            >
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                placeholder={`Amount (${currencySymbol.trim()})`}
                aria-label="Zakat payout amount"
                className="min-h-10 rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={payoutRecipient}
                onChange={(e) => setPayoutRecipient(e.target.value)}
                placeholder="Recipient / Charity"
                aria-label="Zakat payout recipient"
                className="min-h-10 rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={payoutNote}
                onChange={(e) => setPayoutNote(e.target.value)}
                placeholder="Optional note..."
                aria-label="Zakat payout note"
                className="min-h-10 rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="min-h-10 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Payout</span>
              </button>
            </form>

            {/* Payout History List */}
            {historyStore.payouts.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300">
                  Disbursement Log ({historyStore.payouts.length})
                </h4>
                <div className="space-y-1.5">
                  {historyStore.payouts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">
                          {p.recipient}{" "}
                          <span className="text-emerald-300 font-mono">
                            ({currencySymbol}
                            {p.amount.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                            )
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {p.date}
                          {p.note ? ` • ${p.note}` : ""}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePayout(p.id)}
                        aria-label={`Delete payout to ${p.recipient}`}
                        className="min-h-9 min-w-9 p-2 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Yearly Snapshots */}
            {historyStore.snapshots.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <h4 className="text-xs font-bold text-slate-300">
                  Saved Annual Snapshots ({historyStore.snapshots.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {historyStore.snapshots.map((snap) => (
                    <div
                      key={snap.id}
                      className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-300">{snap.hijriLabel}</span>
                        <span className="text-[11px] font-mono text-slate-400">{snap.date}</span>
                      </div>
                      <div className="text-slate-300">
                        Due:{" "}
                        <strong className="text-white font-mono">
                          {snap.currencySymbol}
                          {snap.zakatDue.toLocaleString()}
                        </strong>{" "}
                        • Paid:{" "}
                        <strong className="text-emerald-300 font-mono">
                          {snap.currencySymbol}
                          {snap.totalPaid.toLocaleString()}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
