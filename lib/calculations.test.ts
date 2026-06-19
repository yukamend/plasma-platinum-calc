import { describe, expect, it } from "vitest";
import {
  calculateHedgedVerdict,
  calculateResults,
  getAdoptionScenarios,
  getAdoptionScenarioUserCounts,
  getSensitivityScenarios,
  getUserScenarios,
} from "./calculations";
import { DEFAULTS } from "./defaults";
import {
  AI_CASHBACK_TIERS,
  BASE_CASHBACK_TIERS,
  calculateTieredCashback,
  getMonthlySpendForAnnualCashback,
} from "./cashback";
import { parseCoinGeckoXplPrice } from "./market";
import { encodeBalanceOf, hexWeiToNumber } from "./onchain";

const HEDGED_DEFAULTS = { ...DEFAULTS, hedgeEnabled: true };

describe("Platinum calculations", () => {
  it("defaults to an unhedged card setup", () => {
    const result = calculateResults(DEFAULTS);
    expect(result.lockNotionalUsd).toBe(10_000);
    expect(result.baseCashbackAnnual).toBe(2_520);
    expect(result.annualForeignExchangeFees).toBe(0);
    expect(result.grossAnnualValue).toBe(3_020);
    expect(result.totalHedgeCost).toBe(0);
    expect(result.netAnnualValueHedged).toBe(3_020);
    expect(result.spotTokenPnl).toBe(0);
    expect(result.shortHedgePnl).toBe(0);
    expect(result.totalScenarioOutcome).toBe(3_020);
    expect(result.verdict).toBe("Borderline");
  });

  it("subtracts a 1% fee from all non-USD card spending", () => {
    const result = calculateResults({
      ...DEFAULTS,
      cardSpendInUsd: false,
      monthlyEligibleSpend: 6_000,
      monthlyAiSpend: 500,
      monthlyAirlineSpend: 500,
    });

    expect(result.annualForeignExchangeFees).toBe(840);
    expect(result.grossAnnualValue).toBe(3_380);
  });

  it("treats negative funding as a benefit", () => {
    const result = calculateResults({ ...HEDGED_DEFAULTS, fundingAprPaidByShort: -0.05 });
    expect(result.annualFundingCost).toBe(-500);
    expect(result.totalHedgeCost).toBe(-490);
  });

  it("uses the specified hedged verdict bands", () => {
    expect(calculateHedgedVerdict(-1)).toBe("Likely not worth it");
    expect(calculateHedgedVerdict(0)).toBe("Borderline");
    expect(calculateHedgedVerdict(2_000)).toBe("Interesting");
    expect(calculateHedgedVerdict(5_001)).toBe("Strong setup");
  });

  it("uses the 12-month XPL price outcome in the verdict", () => {
    const downside = calculateResults({
      ...DEFAULTS,
      hedgeEnabled: false,
      futureXplPrice: 0.05,
    });
    expect(downside.totalScenarioOutcome).toBe(-1_980);
    expect(downside.verdict).toBe("Likely not worth it");

    const flat = calculateResults({
      ...DEFAULTS,
      hedgeEnabled: false,
    });
    expect(flat.totalScenarioOutcome).toBe(3_020);
    expect(flat.verdict).toBe("Borderline");

    const upside = calculateResults({
      ...DEFAULTS,
      hedgeEnabled: false,
      futureXplPrice: 0.2,
    });
    expect(upside.totalScenarioOutcome).toBe(13_020);
    expect(upside.verdict).toBe("Strong setup");

    const partiallyHedgedUpside = calculateResults({
      ...HEDGED_DEFAULTS,
      hedgePercent: 50,
      futureXplPrice: 0.2,
    });
    expect(partiallyHedgedUpside.totalScenarioOutcome).toBe(7_515);
    expect(partiallyHedgedUpside.verdict).toBe("Strong setup");
  });

  it("offsets spot appreciation with the selected short hedge", () => {
    const fullyHedged = calculateResults({ ...HEDGED_DEFAULTS, futureXplPrice: 0.2 });
    expect(fullyHedged.spotTokenPnl).toBe(10_000);
    expect(fullyHedged.shortHedgePnl).toBe(-10_000);
    expect(fullyHedged.netTokenPnl).toBe(0);
    expect(fullyHedged.totalScenarioOutcome).toBe(2_010);

    const halfHedged = calculateResults({
      ...HEDGED_DEFAULTS,
      futureXplPrice: 0.2,
      hedgePercent: 50,
    });
    expect(halfHedged.spotTokenPnl).toBe(10_000);
    expect(halfHedged.shortHedgePnl).toBe(-5_000);
    expect(halfHedged.netTokenPnl).toBe(5_000);
    expect(halfHedged.totalScenarioOutcome).toBe(7_515);
  });

  it("shows spot losses offset by the short when XPL falls", () => {
    const fullyHedged = calculateResults({ ...HEDGED_DEFAULTS, futureXplPrice: 0.05 });
    expect(fullyHedged.spotTokenPnl).toBe(-5_000);
    expect(fullyHedged.shortHedgePnl).toBe(5_000);
    expect(fullyHedged.totalScenarioOutcome).toBe(2_010);

    const unhedged = calculateResults({
      ...DEFAULTS,
      futureXplPrice: 0.05,
      hedgeEnabled: false,
    });
    expect(unhedged.shortHedgePnl).toBe(0);
    expect(unhedged.totalScenarioOutcome).toBe(-1_980);
  });

  it("calculates marginal base, AI, and airline cashback tiers without stacking", () => {
    expect(calculateTieredCashback(3_000, BASE_CASHBACK_TIERS)).toBe(120);
    expect(calculateTieredCashback(10_000, BASE_CASHBACK_TIERS)).toBe(330);
    expect(calculateTieredCashback(15_000, BASE_CASHBACK_TIERS)).toBe(430);
    expect(calculateTieredCashback(20_000, BASE_CASHBACK_TIERS)).toBe(480);
    expect(calculateTieredCashback(500, AI_CASHBACK_TIERS)).toBe(50);
    expect(calculateTieredCashback(1_000, AI_CASHBACK_TIERS)).toBe(75);
    expect(calculateTieredCashback(1_500, AI_CASHBACK_TIERS)).toBe(80);

    const result = calculateResults({
      ...DEFAULTS,
      monthlyEligibleSpend: 0,
      monthlyAiSpend: 1_500,
      monthlyAirlineSpend: 1_000,
    });
    expect(result.baseCashbackAnnual).toBe(0);
    expect(result.aiCashbackAnnual).toBe(960);
    expect(result.airlineCashbackAnnual).toBe(840);
    expect(getMonthlySpendForAnnualCashback(3_000, BASE_CASHBACK_TIERS)).toBeCloseTo(7_333.33, 2);
  });

  it("builds tokenomics and sensitivity scenarios", () => {
    expect(getUserScenarios(DEFAULTS, [1_000])[0].lockedXpl).toBe(100_000_000);
    expect(getSensitivityScenarios(DEFAULTS, 3_380, [0.2])[0]).toEqual({
      price: 0.2,
      lockNotional: 20_000,
      benefitYield: 0.169,
      hedgeFundingCost: 2_000,
    });
  });

  it("keeps the current equivalent-user count first and removes passed presets", () => {
    const presets = [260, 500, 1_000, 2_500];

    expect(getAdoptionScenarioUserCounts(330.9, presets)).toEqual([331, 500, 1_000, 2_500]);
    expect(getAdoptionScenarioUserCounts(600, presets)).toEqual([600, 1_000, 2_500]);
    expect(getAdoptionScenarioUserCounts(500, presets)).toEqual([500, 1_000, 2_500]);

    const scenarios = getAdoptionScenarios(
      { ...DEFAULTS, currentLockedXpl: 33_092_000, lockAmountXpl: 150_000 },
      presets,
    );
    expect(scenarios.map((scenario) => scenario.users)).toEqual([221, 260, 500, 1_000, 2_500]);
    expect(scenarios[0].lockedXpl).toBe(33_092_000);
  });

  it("decodes the sourced WXPL balance as XPL-equivalent", () => {
    expect(
      encodeBalanceOf("0xe035a6a5aba726bd162e273a22ff85ae5f6e04c3"),
    ).toBe("0x70a08231000000000000000000000000e035a6a5aba726bd162e273a22ff85ae5f6e04c3");
    expect(hexWeiToNumber("0x171414ce8fbe6b61540000")).toBe(27_900_125);
  });

  it("validates the sourced XPL market price", () => {
    const now = 1_750_000_100_000;
    expect(parseCoinGeckoXplPrice(
      { plasma: { usd: 0.08483, last_updated_at: 1_750_000_000 } },
      now,
    )).toEqual({
      usdPrice: 0.08483,
      lastUpdatedAt: "2025-06-15T15:06:40.000Z",
    });
    expect(() => parseCoinGeckoXplPrice(
      { plasma: { usd: -1, last_updated_at: 1_750_000_000 } },
      now,
    )).toThrow();
    expect(() => parseCoinGeckoXplPrice(
      { plasma: { usd: 0.08483, last_updated_at: 1_749_999_000 } },
      now,
    )).toThrow("Stale Plasma price data");
    expect(() => parseCoinGeckoXplPrice({ bitcoin: { usd: 100_000 } }, now)).toThrow();
  });
});
