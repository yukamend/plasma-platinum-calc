export const COINGECKO_XPL_PRICE_API_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=plasma&vs_currencies=usd&include_last_updated_at=true&precision=full";
export const COINGECKO_XPL_URL = "https://www.coingecko.com/en/coins/plasma";

export type ParsedXplPrice = {
  usdPrice: number;
  lastUpdatedAt: string;
};

export function parseCoinGeckoXplPrice(payload: unknown, now = Date.now()): ParsedXplPrice {
  if (!payload || typeof payload !== "object") throw new Error("Invalid price response");
  const plasma = (payload as Record<string, unknown>).plasma;
  if (!plasma || typeof plasma !== "object") throw new Error("Missing Plasma price");

  const record = plasma as Record<string, unknown>;
  const usdPrice = record.usd;
  const lastUpdatedAt = record.last_updated_at;
  if (
    typeof usdPrice !== "number" ||
    !Number.isFinite(usdPrice) ||
    usdPrice <= 0 ||
    usdPrice > 100 ||
    typeof lastUpdatedAt !== "number" ||
    !Number.isInteger(lastUpdatedAt) ||
    lastUpdatedAt <= 0
  ) {
    throw new Error("Invalid Plasma price data");
  }

  const updatedAtMs = lastUpdatedAt * 1_000;
  if (updatedAtMs < now - 15 * 60 * 1_000 || updatedAtMs > now + 5 * 60 * 1_000) {
    throw new Error("Stale Plasma price data");
  }

  return {
    usdPrice,
    lastUpdatedAt: new Date(updatedAtMs).toISOString(),
  };
}
