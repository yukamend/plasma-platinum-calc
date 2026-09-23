import { describe, expect, it } from "vitest";
import {
  PROMOTIONAL_LOCK_AMOUNT_XPL,
  STANDARD_LOCK_AMOUNT_XPL,
  TERMS_VERIFIED_DATE,
} from "./lock-policy";

describe("lock requirement policy", () => {
  it("keeps the current promotional and standard renewal scenarios explicit", () => {
    expect(PROMOTIONAL_LOCK_AMOUNT_XPL).toBe(100_000);
    expect(STANDARD_LOCK_AMOUNT_XPL).toBe(150_000);
    expect(TERMS_VERIFIED_DATE).toBe("September 24, 2026");
  });
});
