import type { Assumptions } from "@/types";

export const DEFAULTS: Assumptions = {
  currentXplPrice: 0.1,
  futureXplPrice: 0.1,
  lockAmountXpl: 100_000,
  lockMonths: 12,
  currentLockedXpl: 27_900_125,
  monthlyEcosystemUnlockXpl: 88_900_000,
  septemberCliffXpl: 1_667_000_000,
  publicSaleUnlockXpl: null,
  totalSupplyXpl: 10_000_000_000,
  baseCashbackRate: 0.04,
  baseCashbackAnnualCap: 7_500,
  aiCreditAnnualCap: 1_400,
  airlineCreditAnnualCap: 600,
  chatgptAnnualValue: 250,
  claudeAnnualValue: 250,
  referralAnnualValue: 0,
  otherAnnualValue: 0,
  cardFeesAnnual: 0,
  monthlyEligibleSpend: 6_000,
  monthlyAiSpend: 0,
  monthlyAirlineSpend: 0,
  userUsesChatGPT: true,
  userUsesClaude: true,
  hedgeEnabled: false,
  hedgePercent: 100,
  fundingAprPaidByShort: 0.1,
  tradingFeeRateRoundTrip: 0.001,
  marginAprCost: 0,
  hedgeLeverage: 2,
  extraRiskBuffer: 0,
  targetAnnualValue: 3_000,
};

export const USER_SCENARIOS = [260, 500, 1_000, 2_500, 5_000, 10_000];
export const PRICE_SCENARIOS = [0.05, 0.1, 0.2, 0.5, 1];
export const PRICE_CHANGE_SCENARIOS = [-0.8, -0.5, -0.3, -0.1, 0, 0.25, 0.5, 1];
export const RALLY_SCENARIOS = [0.25, 0.5, 1, 2];
