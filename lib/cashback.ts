export type CashbackTier = {
  upTo: number | null;
  rate: number;
};

export const BASE_CASHBACK_TIERS: CashbackTier[] = [
  { upTo: 3_000, rate: 0.04 },
  { upTo: 10_000, rate: 0.03 },
  { upTo: 15_000, rate: 0.02 },
  { upTo: null, rate: 0.01 },
];

export const AI_CASHBACK_TIERS: CashbackTier[] = [
  { upTo: 500, rate: 0.1 },
  { upTo: 1_000, rate: 0.05 },
  { upTo: null, rate: 0.01 },
];

export const AIRLINE_SEMIANNUAL_SPEND_CAP = 3_000;
export const AIRLINE_PREMIUM_RATE = 0.1;
export const AI_SUBSCRIPTION_MONTHLY_REBATE_CAP = 20;
export const PLATINUM_REFERRAL_RATE = 0.01;
export const PLATINUM_REFERRAL_BOOST_RATE = 0.03;
export const PLATINUM_REFERRAL_BOOST_REWARD_CAP = 300;

export function calculateTieredCashback(monthlySpend: number, tiers: CashbackTier[]) {
  let remainingSpend = Math.max(0, monthlySpend);
  let previousCap = 0;
  let cashback = 0;

  for (const tier of tiers) {
    if (remainingSpend <= 0) break;
    const bandWidth = tier.upTo === null ? remainingSpend : Math.max(0, tier.upTo - previousCap);
    const spendInBand = Math.min(remainingSpend, bandWidth);
    cashback += spendInBand * tier.rate;
    remainingSpend -= spendInBand;
    if (tier.upTo !== null) previousCap = tier.upTo;
  }

  return cashback;
}
