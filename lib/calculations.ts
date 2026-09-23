import type { Assumptions, Results, Verdict } from "@/types";
import {
  AI_CASHBACK_TIERS,
  AI_SUBSCRIPTION_MONTHLY_REBATE_CAP,
  AIRLINE_SEMIANNUAL_SPEND_CAP,
  AIRLINE_PREMIUM_RATE,
  BASE_CASHBACK_TIERS,
  PLATINUM_REFERRAL_BOOST_RATE,
  PLATINUM_REFERRAL_BOOST_REWARD_CAP,
  PLATINUM_REFERRAL_RATE,
  calculateTieredCashback,
} from "./cashback";

const verdictCopy: Record<Verdict, string> = {
  "Likely not worth it": "This 12-month scenario produces too little value relative to the selected XPL lock and its risks.",
  Borderline: "This scenario leaves a limited edge that funding, token, or liquidity risk can erase.",
  Interesting: "This scenario looks compelling if the lock and remaining XPL exposure fit your portfolio.",
  "Strong setup": "This scenario leaves substantial room for carry, execution, and token risk.",
};

export function calculateVerdict(value: number): Verdict {
  if (value < 1_500) return "Likely not worth it";
  if (value < 3_500) return "Borderline";
  if (value < 7_000) return "Interesting";
  return "Strong setup";
}

export function calculateHedgedVerdict(value: number): Verdict {
  if (value < 0) return "Likely not worth it";
  if (value < 2_000) return "Borderline";
  if (value <= 5_000) return "Interesting";
  return "Strong setup";
}

export function calculateResults(a: Assumptions): Results {
  const lockNotionalUsd = a.lockAmountXpl * a.currentXplPrice;
  const annualBaseSpend = a.monthlyEligibleSpend * 12;
  const baseCashbackAnnual = calculateTieredCashback(
    a.monthlyEligibleSpend,
    BASE_CASHBACK_TIERS,
  ) * 12;
  const aiCashbackAnnual = calculateTieredCashback(
    a.monthlyAiSpend,
    AI_CASHBACK_TIERS,
  ) * 12;
  const airlineCashbackAnnual = (
    Math.min(Math.max(0, a.airlineSpendFirstHalf), AIRLINE_SEMIANNUAL_SPEND_CAP) +
    Math.min(Math.max(0, a.airlineSpendSecondHalf), AIRLINE_SEMIANNUAL_SPEND_CAP)
  ) * AIRLINE_PREMIUM_RATE;
  const subscriptionMonthlyBenefit = (monthlyCost: number) => Math.max(
    Math.min(Math.max(0, monthlyCost), AI_SUBSCRIPTION_MONTHLY_REBATE_CAP),
    Math.max(0, monthlyCost) * AI_CASHBACK_TIERS[0].rate,
  );
  const subscriptionAnnual =
    ((a.userUsesChatGPT ? subscriptionMonthlyBenefit(a.chatgptMonthlyCost) : 0) +
    (a.userUsesClaude ? subscriptionMonthlyBenefit(a.claudeMonthlyCost) : 0)) * 12;
  const referralAnnualValue =
    Math.max(0, a.standardReferralSpend) * PLATINUM_REFERRAL_RATE +
    Math.min(
      Math.max(0, a.boostedReferralSpend) * PLATINUM_REFERRAL_BOOST_RATE,
      PLATINUM_REFERRAL_BOOST_REWARD_CAP,
    );
  const grossAnnualValue =
    baseCashbackAnnual +
    aiCashbackAnnual +
    airlineCashbackAnnual +
    subscriptionAnnual +
    referralAnnualValue +
    a.perksAnnualValue +
    a.otherAnnualValue;
  const benefitYield = lockNotionalUsd ? grossAnnualValue / lockNotionalUsd : 0;

  const hedgedNotionalUsd = a.hedgeEnabled ? lockNotionalUsd * (a.hedgePercent / 100) : 0;
  const annualFundingCost = hedgedNotionalUsd * a.fundingAprPaidByShort;
  const tradingFeesAnnual = hedgedNotionalUsd * a.tradingFeeRateRoundTrip;
  const marginCostAnnual = a.hedgeLeverage
    ? (hedgedNotionalUsd / a.hedgeLeverage) * a.marginAprCost
    : 0;
  const totalHedgeCost = a.hedgeEnabled
    ? annualFundingCost + tradingFeesAnnual + marginCostAnnual + a.extraRiskBuffer
    : 0;
  const netAnnualValueHedged = grossAnnualValue - totalHedgeCost;
  const netYieldOnLockHedged = lockNotionalUsd ? netAnnualValueHedged / lockNotionalUsd : 0;
  const xplPriceChangePct = a.currentXplPrice
    ? a.futureXplPrice / a.currentXplPrice - 1
    : 0;
  const priceChangeUsd = a.futureXplPrice - a.currentXplPrice;
  const spotTokenPnl = a.lockAmountXpl * priceChangeUsd;
  const shortHedgePnl = a.hedgeEnabled && priceChangeUsd !== 0
    ? -(a.lockAmountXpl * (a.hedgePercent / 100) * priceChangeUsd)
    : 0;
  const netTokenPnl = spotTokenPnl + shortHedgePnl;
  const totalScenarioOutcome =
    (a.hedgeEnabled ? netAnnualValueHedged : grossAnnualValue) + netTokenPnl;

  const verdict = a.hedgeEnabled
    ? calculateHedgedVerdict(totalScenarioOutcome)
    : calculateVerdict(totalScenarioOutcome);

  return {
    lockNotionalUsd,
    annualBaseSpend,
    baseCashbackAnnual,
    aiCashbackAnnual,
    airlineCashbackAnnual,
    subscriptionAnnual,
    referralAnnualValue,
    grossAnnualValue,
    benefitYield,
    hedgedNotionalUsd,
    annualFundingCost,
    tradingFeesAnnual,
    marginCostAnnual,
    totalHedgeCost,
    netAnnualValueHedged,
    netYieldOnLockHedged,
    platinumEquivalentLocks: a.lockAmountXpl ? a.currentLockedXpl / a.lockAmountXpl : 0,
    percentOfMonthlyUnlockAbsorbed: a.monthlyEcosystemUnlockXpl
      ? a.currentLockedXpl / a.monthlyEcosystemUnlockXpl
      : 0,
    percentOfSeptemberCliffAbsorbed: a.septemberCliffXpl
      ? a.currentLockedXpl / a.septemberCliffXpl
      : 0,
    verdict,
    verdictCopy: verdictCopy[verdict],
    liquidationSensitivity:
      a.hedgeLeverage >= 3
        ? "High liquidation sensitivity"
        : a.hedgeLeverage > 1.5
          ? "Moderate liquidation sensitivity"
          : "Lower liquidation sensitivity",
    xplPriceChangePct,
    spotTokenPnl,
    shortHedgePnl,
    netTokenPnl,
    totalScenarioOutcome,
  };
}

export function getUserScenarios(a: Assumptions, users: number[]) {
  return users.map((userCount) => {
    const lockedXpl = userCount * a.lockAmountXpl;
    return {
      users: userCount,
      lockedXpl,
      lockedUsd: lockedXpl * a.currentXplPrice,
      monthlyUnlockCoverage: lockedXpl / a.monthlyEcosystemUnlockXpl,
      septemberCliffCoverage: lockedXpl / a.septemberCliffXpl,
      percentOfTotalSupply: lockedXpl / a.totalSupplyXpl,
    };
  });
}

export function getAdoptionScenarioUserCounts(currentEquivalentUsers: number, presetCounts: number[]) {
  const currentUserCount = Math.max(0, Math.round(currentEquivalentUsers));
  return [currentUserCount, ...presetCounts.filter((userCount) => userCount > currentUserCount)];
}

export function getAdoptionScenarios(a: Assumptions, presetCounts: number[]) {
  const currentEquivalentUsers = a.lockAmountXpl ? a.currentLockedXpl / a.lockAmountXpl : 0;
  const [currentUserCount, ...higherPresetCounts] = getAdoptionScenarioUserCounts(
    currentEquivalentUsers,
    presetCounts,
  );

  return [
    {
      users: currentUserCount,
      lockedXpl: a.currentLockedXpl,
      lockedUsd: a.currentLockedXpl * a.currentXplPrice,
      monthlyUnlockCoverage: a.currentLockedXpl / a.monthlyEcosystemUnlockXpl,
      septemberCliffCoverage: a.currentLockedXpl / a.septemberCliffXpl,
      percentOfTotalSupply: a.currentLockedXpl / a.totalSupplyXpl,
    },
    ...getUserScenarios(a, higherPresetCounts),
  ];
}

export function getSensitivityScenarios(a: Assumptions, grossAnnualValue: number, prices: number[]) {
  return prices.map((price) => {
    const lockNotional = a.lockAmountXpl * price;
    return {
      price,
      lockNotional,
      benefitYield: lockNotional ? grossAnnualValue / lockNotional : 0,
      hedgeFundingCost: lockNotional * a.fundingAprPaidByShort,
    };
  });
}
