// frontend/lib/proof-generator.ts
// Client-side interface to the proof-generator service.
// Calls the backend API route which runs the Node.js proof generator.

import { ScoreBreakdown } from "./types";

export interface ProofResult {
  score: ScoreBreakdown;
  proofBlock: number;
  btcAddressHash: string;
  walletAgeProof: {
    txBlock: number;
    headerHashHex: string;
    btcAddressHash: string;
  };
  metrics: {
    walletAgeBlocks: number;
    transactionCount: number;
    longestHoldBlocks: number;
    daysSinceLastTx: number;
    uniqueCounterparties: number;
    oldestTxBlock: number;
    oldestTxHash: string;
    currentBTCBlock: number;
  };
}

/**
 * Request proof generation for a Bitcoin address.
 * Calls the /api/analyze Next.js API route, which invokes the proof generator.
 */
export async function generateProof(
  btcAddress: string,
  stacksAddress?: string
): Promise<ProofResult> {
  const params = new URLSearchParams({ address: btcAddress });
  if (stacksAddress) params.set("stacksAddress", stacksAddress);

  const res = await fetch(`/api/analyze?${params}`);
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: "Unknown error" }));
    throw new Error(error.message ?? `Proof generation failed: ${res.status}`);
  }

  return res.json();
}

/**
 * Format a score factor label for display.
 */
export function getFactorLabel(factor: keyof ScoreBreakdown): string {
  const labels: Partial<Record<keyof ScoreBreakdown, string>> = {
    walletAgePts:      "Wallet Age",
    txVolumePts:       "Transaction Volume",
    holdDurationPts:   "Longest HODL",
    recencyPts:        "Recent Activity",
    diversityPts:      "Network Diversity",
    stacksActivityPts: "Stacks Activity",
  };
  return labels[factor] ?? factor;
}

export const FACTOR_MAXES: Partial<Record<keyof ScoreBreakdown, number>> = {
  walletAgePts:      200,
  txVolumePts:       150,
  holdDurationPts:   175,
  recencyPts:        125,
  diversityPts:      100,
  stacksActivityPts: 150,
};
