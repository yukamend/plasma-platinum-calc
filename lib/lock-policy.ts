export const FUTURE_LOCK_AMOUNT_XPL = 150_000;
export const LOCK_REQUIREMENT_INCREASE_AT = Date.parse("2026-07-18T00:00:00+02:00");

const DAY_MS = 24 * 60 * 60 * 1_000;

export function formatLockIncreaseCountdown(now: number) {
  const remainingMs = LOCK_REQUIREMENT_INCREASE_AT - now;
  if (remainingMs <= 0) return "Now in effect";

  const days = Math.ceil(remainingMs / DAY_MS);
  return `${days} day${days === 1 ? "" : "s"} remaining`;
}
