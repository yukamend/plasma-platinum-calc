import { NextResponse } from "next/server";
import {
  DEFAULT_PLASMA_RPC_URL,
  encodeBalanceOf,
  hexWeiToNumber,
  LOCK_ADDRESS,
  LOCK_ADDRESS_URL,
  WXPL_ADDRESS,
} from "@/lib/onchain";

export const dynamic = "force-dynamic";

type RpcResult = {
  id: number;
  result?: string;
  error?: { message?: string };
};

function getRpcUrl() {
  const configuredUrl = process.env.PLASMA_RPC_URL || DEFAULT_PLASMA_RPC_URL;
  const rpcUrl = new URL(configuredUrl);
  if (process.env.NODE_ENV === "production" && rpcUrl.protocol !== "https:") {
    throw new Error("The production RPC endpoint must use HTTPS");
  }
  if (rpcUrl.protocol !== "https:" && rpcUrl.protocol !== "http:") {
    throw new Error("The RPC endpoint must use HTTP or HTTPS");
  }
  return rpcUrl.toString();
}

function isRpcResult(value: unknown): value is RpcResult {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "number" &&
    (item.result === undefined || typeof item.result === "string") &&
    (item.error === undefined || (typeof item.error === "object" && item.error !== null))
  );
}

export async function GET() {
  try {
    const response = await fetch(getRpcUrl(), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([
        { jsonrpc: "2.0", id: 1, method: "eth_getBalance", params: [LOCK_ADDRESS, "latest"] },
        {
          jsonrpc: "2.0",
          id: 2,
          method: "eth_call",
          params: [{ to: WXPL_ADDRESS, data: encodeBalanceOf(LOCK_ADDRESS) }, "latest"],
        },
        { jsonrpc: "2.0", id: 3, method: "eth_blockNumber", params: [] },
      ]),
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });

    if (!response.ok) throw new Error(`Plasma RPC returned ${response.status}`);
    const rawPayload: unknown = await response.json();
    if (!Array.isArray(rawPayload) || rawPayload.length !== 3 || !rawPayload.every(isRpcResult)) {
      throw new Error("Plasma RPC returned an invalid response");
    }
    const payload = rawPayload;
    const byId = new Map(payload.map((item) => [item.id, item]));
    const nativeHex = byId.get(1)?.result;
    const wrappedHex = byId.get(2)?.result;
    const blockHex = byId.get(3)?.result;
    if (
      !nativeHex ||
      !wrappedHex ||
      !blockHex ||
      !/^0x[0-9a-f]+$/i.test(blockHex) ||
      payload.some((item) => item.error)
    ) {
      throw new Error("Plasma RPC returned an incomplete response");
    }

    const nativeXpl = hexWeiToNumber(nativeHex);
    const wrappedXpl = hexWeiToNumber(wrappedHex);
    return NextResponse.json(
      {
        address: LOCK_ADDRESS,
        nativeXpl,
        wrappedXpl,
        totalXpl: nativeXpl + wrappedXpl,
        blockNumber: Number.parseInt(blockHex, 16),
        sourceUrl: LOCK_ADDRESS_URL,
        fetchedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to read locked XPL" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
