// frontend/lib/bitcoin-api.ts
// Client-side wrapper for Bitcoin API calls.
// Fetches transaction counts and basic metrics for display.
// Heavy proof generation is delegated to the proof-generator service.

const BLOCKSTREAM = "https://blockstream.info/api";
const MEMPOOL = "https://mempool.space/api";

export interface AddressStats {
  txCount: number;
  funded_txo_sum: number;
  spent_txo_sum: number;
  balance: number;
}

/**
 * Fetch basic stats for a Bitcoin address.
 */
export async function getBitcoinAddressStats(
  btcAddress: string
): Promise<AddressStats> {
  const res = await fetch(`${BLOCKSTREAM}/address/${btcAddress}`);
  if (!res.ok) throw new Error(`Failed to fetch address stats: ${res.status}`);
  const data = await res.json();

  const chain = data.chain_stats ?? {};
  const mempool = data.mempool_stats ?? {};

  return {
    txCount: (chain.tx_count ?? 0) + (mempool.tx_count ?? 0),
    funded_txo_sum: chain.funded_txo_sum ?? 0,
    spent_txo_sum: chain.spent_txo_sum ?? 0,
    balance: (chain.funded_txo_sum ?? 0) - (chain.spent_txo_sum ?? 0),
  };
}

/**
 * Get the current Bitcoin block height.
 */
export async function getCurrentBitcoinBlockHeight(): Promise<number> {
  const res = await fetch(`${BLOCKSTREAM}/blocks/tip/height`);
  if (!res.ok) throw new Error("Failed to fetch block height");
  return res.json();
}

/**
 * Validate that a Bitcoin address is valid and has transactions.
 */
export async function validateBitcoinAddress(
  btcAddress: string
): Promise<{ valid: boolean; txCount: number; error?: string }> {
  try {
    const stats = await getBitcoinAddressStats(btcAddress);
    return { valid: true, txCount: stats.txCount };
  } catch (err) {
    return {
      valid: false,
      txCount: 0,
      error: err instanceof Error ? err.message : "Invalid address",
    };
  }
}

/**
 * Format satoshis as BTC string.
 */
export function satsToBTC(sats: number): string {
  return (sats / 1e8).toFixed(8);
}

/**
 * Format a Bitcoin address for display (show first 8 and last 6 chars).
 */
export function formatBTCAddress(address: string): string {
  if (address.length <= 20) return address;
  return `${address.slice(0, 8)}...${address.slice(-6)}`;
}
