export const LOCK_ADDRESS = "0xe035a6a5aba726bd162e273a22ff85ae5f6e04c3";
export const WXPL_ADDRESS = "0x6100e367285b01f48d07953803a2d8dca5d19873";
export const LOCK_ADDRESS_URL = `https://plasmascan.to/address/${LOCK_ADDRESS}#tokentxns`;
export const DEFAULT_PLASMA_RPC_URL = "https://rpc.plasma.to";

export function encodeBalanceOf(address: string) {
  const normalized = address.toLowerCase().replace(/^0x/, "");
  if (!/^[0-9a-f]{40}$/.test(normalized)) throw new Error("Invalid EVM address");
  return `0x70a08231${normalized.padStart(64, "0")}`;
}

export function hexWeiToNumber(value: string) {
  if (!/^0x[0-9a-f]+$/i.test(value)) throw new Error("Invalid hexadecimal balance");
  const raw = BigInt(value);
  const scale = 10n ** 18n;
  return Number(raw / scale) + Number(raw % scale) / 1e18;
}
