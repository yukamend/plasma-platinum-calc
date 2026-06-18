import { describe, expect, it } from "vitest";
import { formatLockIncreaseCountdown } from "./lock-policy";

describe("lock requirement countdown", () => {
  it("counts down to the 150k XPL requirement", () => {
    expect(formatLockIncreaseCountdown(Date.parse("2026-06-18T00:00:00+02:00"))).toBe("30 days remaining");
    expect(formatLockIncreaseCountdown(Date.parse("2026-07-17T12:00:00+02:00"))).toBe("1 day remaining");
    expect(formatLockIncreaseCountdown(Date.parse("2026-07-18T00:00:00+02:00"))).toBe("Now in effect");
  });
});
