import { describe, expect, it } from "vitest";
import { calculateHedgedVerdict, calculateResults, getSensitivityScenarios, getUserScenarios } from "./calculations";
import { DEFAULTS } from "./defaults";
import { encodeBalanceOf, hexWeiToNumber } from "./onchain";

const HEDGED_DEFAULTS = { ...DEFAULTS, hedgeEnabled: true };

describe("Platinum calculations", () => {
  it("defaults to an unhedged card setup", () => {
    const result = calculateResults(DEFAULTS);
    expect(result.lockNotionalUsd).toBe(10_000);
    expect(result.baseCashbackAnnual).toBe(2_880);
    expect(result.grossAnnualValue).toBe(3_380);
    expect(result.totalHedgeCost).toBe(0);
    expect(result.netAnnualValueHedged).toBe(3_380);
    expect(result.spotTokenPnl).toBe(0);
    expect(result.shortHedgePnl).toBe(0);
    expect(result.totalScenarioOutcome).toBe(3_380);
    expect(result.verdict).toBe("Borderline");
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
    expect(downside.totalScenarioOutcome).toBe(-1_620);
    expect(downside.verdict).toBe("Likely not worth it");

    const flat = calculateResults({
      ...DEFAULTS,
      hedgeEnabled: false,
    });
    expect(flat.totalScenarioOutcome).toBe(3_380);
    expect(flat.verdict).toBe("Borderline");

    const upside = calculateResults({
      ...DEFAULTS,
      hedgeEnabled: false,
      futureXplPrice: 0.2,
    });
    expect(upside.totalScenarioOutcome).toBe(13_380);
    expect(upside.verdict).toBe("Strong setup");

    const partiallyHedgedUpside = calculateResults({
      ...HEDGED_DEFAULTS,
      hedgePercent: 50,
      futureXplPrice: 0.2,
    });
    expect(partiallyHedgedUpside.totalScenarioOutcome).toBe(7_875);
    expect(partiallyHedgedUpside.verdict).toBe("Strong setup");
  });

  it("offsets spot appreciation with the selected short hedge", () => {
    const fullyHedged = calculateResults({ ...HEDGED_DEFAULTS, futureXplPrice: 0.2 });
    expect(fullyHedged.spotTokenPnl).toBe(10_000);
    expect(fullyHedged.shortHedgePnl).toBe(-10_000);
    expect(fullyHedged.netTokenPnl).toBe(0);
    expect(fullyHedged.totalScenarioOutcome).toBe(2_370);

    const halfHedged = calculateResults({
      ...HEDGED_DEFAULTS,
      futureXplPrice: 0.2,
      hedgePercent: 50,
    });
    expect(halfHedged.spotTokenPnl).toBe(10_000);
    expect(halfHedged.shortHedgePnl).toBe(-5_000);
    expect(halfHedged.netTokenPnl).toBe(5_000);
    expect(halfHedged.totalScenarioOutcome).toBe(7_875);
  });

  it("shows spot losses offset by the short when XPL falls", () => {
    const fullyHedged = calculateResults({ ...HEDGED_DEFAULTS, futureXplPrice: 0.05 });
    expect(fullyHedged.spotTokenPnl).toBe(-5_000);
    expect(fullyHedged.shortHedgePnl).toBe(5_000);
    expect(fullyHedged.totalScenarioOutcome).toBe(2_370);

    const unhedged = calculateResults({
      ...DEFAULTS,
      futureXplPrice: 0.05,
      hedgeEnabled: false,
    });
    expect(unhedged.shortHedgePnl).toBe(0);
    expect(unhedged.totalScenarioOutcome).toBe(-1_620);
  });

  it("caps cashback and benefit credits", () => {
    const result = calculateResults({
      ...DEFAULTS,
      monthlyEligibleSpend: 100_000,
      monthlyAiSpend: 1_000,
      monthlyAirlineSpend: 10_000,
    });
    expect(result.baseCashbackAnnual).toBe(7_500);
    expect(result.aiCreditAnnual).toBe(1_400);
    expect(result.airlineCreditAnnual).toBe(600);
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

  it("decodes the sourced WXPL balance as XPL-equivalent", () => {
    expect(
      encodeBalanceOf("0xe035a6a5aba726bd162e273a22ff85ae5f6e04c3"),
    ).toBe("0x70a08231000000000000000000000000e035a6a5aba726bd162e273a22ff85ae5f6e04c3");
    expect(hexWeiToNumber("0x171414ce8fbe6b61540000")).toBe(27_900_125);
  });
});
