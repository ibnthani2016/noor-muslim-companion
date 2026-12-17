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
