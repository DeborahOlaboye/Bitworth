// proof-generator/src/clarity-formatter.ts
// Formats score data and proofs as Clarity-compatible call arguments.
// These are used to construct the transaction that calls finalize-score
// on the scaffold-scorer contract.

import {
  bufferCV,
  uintCV,
  tupleCV,
  listCV,
  PostConditionMode,
  makeContractCall,
  broadcastTransaction,
  AnchorMode,
} from "@stacks/transactions";
import { StacksTestnet, StacksMainnet } from "@stacks/network";
import { ScoreBreakdown } from "./score-calculator";
import { MerkleProofData, WalletAgeProofParams } from "./proof-builder";

export interface FinalizeScoreArgs {
  walletAgePts: number;
  txVolumePts: number;
  holdDurationPts: number;
  recencyPts: number;
  diversityPts: number;
  stacksActivityPts: number;
  proofBlock: number;
  btcAddressHash: string; // 20-byte hex
}

/**
 * Format a score breakdown as Clarity call arguments for finalize-score.
 * Returns the array of ClarityValue objects to pass to makeContractCall.
 */
export function formatFinalizeScoreArgs(
  breakdown: ScoreBreakdown,
  proofBlock: number,
  btcAddressHash: string
) {
  const addressHashBytes = hexToBuffer(btcAddressHash, 20);

  return [
    uintCV(breakdown.walletAgePts),
    uintCV(breakdown.txVolumePts),
    uintCV(breakdown.holdDurationPts),
    uintCV(breakdown.recencyPts),
    uintCV(breakdown.diversityPts),
    uintCV(breakdown.stacksActivityPts),
    uintCV(proofBlock),
    bufferCV(addressHashBytes),
  ];
}

/**
 * Format wallet age proof parameters for submit-wallet-age-proof.
 */
export function formatWalletAgeProofArgs(params: WalletAgeProofParams) {
  const headerHashBytes = hexToBuffer(params.headerHashHex, 32);
  const btcAddressBytes = hexToBuffer(params.btcAddressHash, 20);

  return [
    uintCV(params.txBlock),
    bufferCV(headerHashBytes),
    bufferCV(btcAddressBytes),
  ];
}

/**
 * Format Merkle proof for clarity-bitcoin-lib-v7's was-tx-mined-compact.
 *
 * Expected format:
 * {
 *   block: { header: (buff 80), height: uint },
 *   tx: (buff 1024),
 *   proof: { tx-index: uint, hashes: (list 12 (buff 32)), tree-depth: uint }
 * }
 */
export function formatMerkleProofCV(proof: MerkleProofData) {
  const headerBytes = hexToBuffer(proof.blockHeaderHex, 80);
  const txBytes = Buffer.from(proof.rawTxHex, "hex");

  // Merkle path hashes as Clarity buffers (each 32 bytes)
  const hashCVs = proof.merklePath.map((hash) => bufferCV(hexToBuffer(hash, 32)));

  // Pad to 12 hashes (clarity-bitcoin-lib expects list of 12)
  while (hashCVs.length < 12) {
    hashCVs.push(bufferCV(Buffer.alloc(32)));
  }

  return tupleCV({
    block: tupleCV({
      header: bufferCV(headerBytes),
      height: uintCV(proof.blockHeight),
    }),
    tx: bufferCV(txBytes),
    proof: tupleCV({
      "tx-index": uintCV(proof.txIndex),
      hashes: listCV(hashCVs),
      "tree-depth": uintCV(proof.treeDepth),
    }),
  });
}

/**
 * Build and broadcast the finalize-score transaction to the Stacks network.
 *
 * @param senderKey — Private key of the user's Stacks wallet (hex)
 * @param contractAddress — Deployed scaffold-scorer contract address
 * @param args — Formatted Clarity arguments from formatFinalizeScoreArgs
 * @param network — "testnet" or "mainnet"
 */
export async function broadcastFinalizeScore(
  senderKey: string,
  contractAddress: string,
  contractName: string,
  args: ReturnType<typeof formatFinalizeScoreArgs>,
  network: "testnet" | "mainnet" = "testnet"
): Promise<string> {
  const stacksNetwork =
    network === "mainnet" ? new StacksMainnet() : new StacksTestnet();

  const tx = await makeContractCall({
    contractAddress,
    contractName,
    functionName: "finalize-score",
    functionArgs: args,
    senderKey,
    network: stacksNetwork,
    postConditionMode: PostConditionMode.Allow,
    anchorMode: AnchorMode.Any,
  });

  const result = await broadcastTransaction({ transaction: tx, network: stacksNetwork });

  if ("error" in result) {
    throw new Error(`Transaction broadcast failed: ${result.error} — ${result.reason}`);
  }

  console.log(`finalize-score broadcast! txid: ${result.txid}`);
  return result.txid;
}

/**
 * Print a human-readable summary of the score breakdown.
 */
export function printScoreSummary(breakdown: ScoreBreakdown, btcAddress: string): void {
  const MAX_BAR = 20;
  const bar = (pts: number, max: number) =>
    "█".repeat(Math.round((pts / max) * MAX_BAR)) +
    "░".repeat(MAX_BAR - Math.round((pts / max) * MAX_BAR));

  console.log("\n╔══════════════════════════════════════════════╗");
  console.log("║          SCAFFOLD CREDIT REPORT              ║");
  console.log("╚══════════════════════════════════════════════╝");
  console.log(`  Bitcoin Address: ${btcAddress}`);
  console.log(`  Score: ${breakdown.total} / 900`);
  console.log(`  Tier:  ${breakdown.tier}`);
  console.log("");
  console.log("  BREAKDOWN:");
  console.log(`  Wallet Age         ${bar(breakdown.walletAgePts, 200)} ${breakdown.walletAgePts}/200`);
  console.log(`  Tx Volume          ${bar(breakdown.txVolumePts, 150)} ${breakdown.txVolumePts}/150`);
  console.log(`  Hold Duration      ${bar(breakdown.holdDurationPts, 175)} ${breakdown.holdDurationPts}/175`);
  console.log(`  Recency            ${bar(breakdown.recencyPts, 125)} ${breakdown.recencyPts}/125`);
  console.log(`  Diversity          ${bar(breakdown.diversityPts, 100)} ${breakdown.diversityPts}/100`);
  console.log(`  Stacks Activity    ${bar(breakdown.stacksActivityPts, 150)} ${breakdown.stacksActivityPts}/150`);
  console.log("");
  console.log(`  LTV Boost: +${getLTVBoostFromTier(breakdown.tier)}%`);
  console.log("══════════════════════════════════════════════\n");
}

function getLTVBoostFromTier(tier: string): number {
  switch (tier) {
    case "PLATINUM": return 22;
    case "GOLD":     return 15;
    case "SILVER":   return 8;
    default:         return 0;
  }
}

// ============================================================
// HELPERS
// ============================================================

function hexToBuffer(hex: string, expectedLength?: number): Buffer {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  const buf = Buffer.from(clean, "hex");

  if (expectedLength && buf.length !== expectedLength) {
    // Pad or trim to expected length
    const padded = Buffer.alloc(expectedLength);
    buf.copy(padded, Math.max(0, expectedLength - buf.length));
    return padded;
  }

  return buf;
}
