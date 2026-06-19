import { NextResponse } from "next/server";
import {
  COINGECKO_XPL_PRICE_API_URL,
  COINGECKO_XPL_URL,
  parseCoinGeckoXplPrice,
} from "@/lib/market";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const headers: HeadersInit = { accept: "application/json" };
    if (process.env.COINGECKO_DEMO_API_KEY) {
      headers["x-cg-demo-api-key"] = process.env.COINGECKO_DEMO_API_KEY;
    }

    const response = await fetch(COINGECKO_XPL_PRICE_API_URL, {
      headers,
      signal: AbortSignal.timeout(8_000),
      next: { revalidate: 60 },
    });
    if (!response.ok) throw new Error(`CoinGecko returned ${response.status}`);

    const price = parseCoinGeckoXplPrice(await response.json());
    return NextResponse.json(
      {
        ...price,
        source: "CoinGecko",
        sourceUrl: COINGECKO_XPL_URL,
        fetchedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to read the current XPL price" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
