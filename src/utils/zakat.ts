export interface ZakatAssetInputs {
  cash: number;
  goldGrams: number;
  silverGrams: number;
  investments: number;
  businessGoods: number;
  moneyOwedToYou: number;
  shortTermDebts: number;
}

export interface ZakatCalculationInput {
  assets: ZakatAssetInputs;
  goldPricePerGram: number;
  silverPricePerGram: number;
  nisabStandard: "gold" | "silver";
  householdMembers?: number;
  fitranaPerPerson?: number;
  missedFastDays?: number;
}

export interface ZakatCalculationSummary {
  goldNisabValue: number;
  silverNisabValue: number;
  currentNisabValue: number;
  goldValue: number;
  silverValue: number;
  totalGrossAssets: number;
  netZakatableWealth: number;
  isEligible: boolean;
  zakatDue: number;
  totalFitrana: number;
  totalFidyah: number;
}

export const GOLD_NISAB_GRAMS = 85;
export const SILVER_NISAB_GRAMS = 595;
export const ZAKAT_RATE = 0.025;
export const TROY_OUNCE_GRAMS = 31.1034768;

export interface GoldKaratWeights {
  k24: number;
  k22: number;
  k21: number;
  k18: number;
}

/**
 * Convert mixed 24K, 22K, 21K, and 18K gold jewelry weights into pure 24K equivalent grams.
 */
export function calculatePureGoldGrams(weights: GoldKaratWeights): number {
  const k24 = Math.max(0, weights.k24 || 0);
  const k22 = Math.max(0, weights.k22 || 0) * (22 / 24);
  const k21 = Math.max(0, weights.k21 || 0) * (21 / 24);
  const k18 = Math.max(0, weights.k18 || 0) * (18 / 24);
  return Math.round((k24 + k22 + k21 + k18) * 100) / 100;
}

export interface ZakatPayoutEntry {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  recipient: string;
  note?: string;
}

export interface ZakatYearSnapshot {
  id: string;
  date: string; // YYYY-MM-DD
  hijriLabel: string;
  currencySymbol: string;
  netWealth: number;
  zakatDue: number;
  totalPaid: number;
}

export interface ZakatHistoryStore {
  hawlDate: string; // YYYY-MM-DD
  payouts: ZakatPayoutEntry[];
  snapshots: ZakatYearSnapshot[];
}

export const ZAKAT_HISTORY_STORAGE_KEY = "noor_zakat_history_v1";

export function summarizeZakatPayouts(
  zakatDue: number,
  payouts: ZakatPayoutEntry[]
): { totalPaid: number; remainingDue: number; percentPaid: number } {
  const safeDue = Math.max(0, zakatDue || 0);
  const totalPaid =
    Math.round(
      payouts.reduce((sum, p) => sum + Math.max(0, Number(p.amount) || 0), 0) * 100
    ) / 100;
  const remainingDue = Math.max(0, Math.round((safeDue - totalPaid) * 100) / 100);
  const percentPaid = safeDue > 0 ? Math.min(100, Math.round((totalPaid / safeDue) * 100)) : 0;
  return { totalPaid, remainingDue, percentPaid };
}

/**
 * Fetch zero-key daily Gold (XAU) & Silver (XAG) spot rates per gram in the requested ISO currency.
 */
export async function fetchLiveMetalSpotPrices(
  isoCurrency: string
): Promise<{ goldPerGram: number; silverPerGram: number; rateDate: string } | null> {
  const code = isoCurrency.trim().toLowerCase();
  if (!/^[a-z]{3}$/.test(code)) return null;

  const fetchMetal = async (metal: "xau" | "xag") => {
    const urls = [
      `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${metal}.json`,
      `https://latest.currency-api.pages.dev/v1/currencies/${metal}.json`,
    ];
    for (const url of urls) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5500);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) continue;
        const json = await res.json();
        const perOunce = json?.[metal]?.[code];
        if (typeof perOunce === "number" && perOunce > 0) {
          return {
            perGram: Math.round((perOunce / TROY_OUNCE_GRAMS) * 100) / 100,
            date: typeof json.date === "string" ? json.date : "",
          };
        }
      } catch {
        // Try fallback mirror
      } finally {
        clearTimeout(timeout);
      }
    }
    return null;
  };

  const [gold, silver] = await Promise.all([fetchMetal("xau"), fetchMetal("xag")]);
  if (!gold || !silver) return null;
  return {
    goldPerGram: gold.perGram,
    silverPerGram: silver.perGram,
    rateDate: gold.date || silver.date || new Date().toISOString().slice(0, 10),
  };
}

export function calculateZakatSummary(input: ZakatCalculationInput): ZakatCalculationSummary {
  const goldPrice = Math.max(0, input.goldPricePerGram || 0);
  const silverPrice = Math.max(0, input.silverPricePerGram || 0);

  const goldNisabValue = GOLD_NISAB_GRAMS * goldPrice;
  const silverNisabValue = SILVER_NISAB_GRAMS * silverPrice;
  const currentNisabValue =
    input.nisabStandard === "gold" ? goldNisabValue : silverNisabValue;

  const goldValue = Math.max(0, input.assets.goldGrams || 0) * goldPrice;
  const silverValue = Math.max(0, input.assets.silverGrams || 0) * silverPrice;

  const totalGrossAssets =
    Math.max(0, input.assets.cash || 0) +
    goldValue +
    silverValue +
    Math.max(0, input.assets.investments || 0) +
    Math.max(0, input.assets.businessGoods || 0) +
    Math.max(0, input.assets.moneyOwedToYou || 0);

  const netZakatableWealth = Math.max(
    0,
    totalGrossAssets - Math.max(0, input.assets.shortTermDebts || 0)
  );

  const isEligible = netZakatableWealth >= currentNisabValue && currentNisabValue > 0;
  const zakatDue = isEligible ? netZakatableWealth * ZAKAT_RATE : 0;

  const members = Math.max(1, Math.floor(input.householdMembers ?? 1));
  const fitranaRate = Math.max(0, input.fitranaPerPerson ?? 0);
  const missedDays = Math.max(0, Math.floor(input.missedFastDays ?? 0));

  return {
    goldNisabValue,
    silverNisabValue,
    currentNisabValue,
    goldValue,
    silverValue,
    totalGrossAssets,
    netZakatableWealth,
    isEligible,
    zakatDue,
    totalFitrana: members * fitranaRate,
    totalFidyah: missedDays * fitranaRate,
  };
}
