// frontend/lib/stacks.ts
// Stacks wallet connection + contract interaction helpers

import {
  callReadOnlyFunction,
  cvToJSON,
  standardPrincipalCV,
  uintCV,
  bufferCV,
  makeContractCall,
  broadcastTransaction,
  PostConditionMode,
  AnchorMode,
  cvToValue,
} from "@stacks/transactions";
import { StacksMainnet, StacksTestnet } from "@stacks/network";
import { ScoreData, NFTData, LeaderboardEntry, TIER_NAMES } from "./types";

// Contract addresses — update after deployment
const CONTRACTS = {
  scorer: {
    address: process.env.NEXT_PUBLIC_SCORER_ADDRESS ?? "SP_PLACEHOLDER",
    name: "scaffold-scorer",
  },
  nft: {
    address: process.env.NEXT_PUBLIC_NFT_ADDRESS ?? "SP_PLACEHOLDER",
    name: "scaffold-nft",
  },
  adapter: {
    address: process.env.NEXT_PUBLIC_ADAPTER_ADDRESS ?? "SP_PLACEHOLDER",
    name: "scaffold-zest-adapter",
  },
};

const NETWORK_NAME = (process.env.NEXT_PUBLIC_NETWORK ?? "testnet") as
  | "testnet"
  | "mainnet";

export function getNetwork() {
  return NETWORK_NAME === "mainnet" ? new StacksMainnet() : new StacksTestnet();
}

// ============================================================
// READ-ONLY CALLS
// ============================================================

/**
 * Fetch a user's complete credit score from the scorer contract.
 */
export async function fetchScore(userAddress: string): Promise<ScoreData | null> {
  try {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACTS.scorer.address,
      contractName: CONTRACTS.scorer.name,
      functionName: "get-score",
      functionArgs: [standardPrincipalCV(userAddress)],
      network: getNetwork(),
      senderAddress: userAddress,
    });

    const json = cvToJSON(result);
    if (!json.value) return null;

    const v = json.value;
    const tierNum = Number(v["tier"].value) as 1 | 2 | 3 | 4;
    return {
      rawScore: Number(v["raw-score"].value),
      tier: tierNum,
      tierName: TIER_NAMES[tierNum],
      walletAgePts: Number(v["wallet-age-pts"].value),
      txVolumePts: Number(v["tx-volume-pts"].value),
      holdDurationPts: Number(v["hold-duration-pts"].value),
      recencyPts: Number(v["recency-pts"].value),
      diversityPts: Number(v["diversity-pts"].value),
      stacksActivityPts: Number(v["stacks-activity-pts"].value),
      proofBlock: Number(v["proof-block"].value),
      lastUpdated: Number(v["last-updated"].value),
      btcAddressHash: v["btc-address-hash"].value,
    };
  } catch {
    return null;
  }
}

/**
 * Fetch a user's credit NFT data.
 */
export async function fetchNFT(userAddress: string): Promise<NFTData | null> {
  try {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACTS.nft.address,
      contractName: CONTRACTS.nft.name,
      functionName: "get-credit-data",
      functionArgs: [standardPrincipalCV(userAddress)],
      network: getNetwork(),
      senderAddress: userAddress,
    });

    const json = cvToJSON(result);
    if (!json.value) return null;

    const v = json.value;
    const tierNum = Number(v["tier"].value) as 1 | 2 | 3 | 4;
    return {
      tokenId: Number(v["owner"].value), // Approximate — use get-token-id-for-owner for exact
      tier: tierNum,
      tierName: TIER_NAMES[tierNum],
      score: Number(v["score"].value),
      mintedAt: Number(v["minted-at"].value),
      updatedAt: Number(v["updated-at"].value),
    };
  } catch {
    return null;
  }
}

/**
 * Fetch the effective LTV for a user from the Zest adapter.
 */
export async function fetchEffectiveLTV(userAddress: string): Promise<number> {
  try {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACTS.adapter.address,
      contractName: CONTRACTS.adapter.name,
      functionName: "get-effective-ltv",
      functionArgs: [standardPrincipalCV(userAddress)],
      network: getNetwork(),
      senderAddress: userAddress,
    });

    const json = cvToJSON(result);
    return Number(json.value ?? 6000);
  } catch {
    return 6000; // Default 60% LTV
  }
}

/**
 * Fetch LTV summary (base + boost + tier).
 */
export async function fetchLTVSummary(userAddress: string) {
  try {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACTS.adapter.address,
      contractName: CONTRACTS.adapter.name,
      functionName: "get-ltv-summary",
      functionArgs: [standardPrincipalCV(userAddress)],
      network: getNetwork(),
      senderAddress: userAddress,
    });

    const json = cvToJSON(result);
    const v = json.value;
    return {
      baseLTV: Number(v?.["base-ltv"]?.value ?? 6000),
      boost: Number(v?.["boost"]?.value ?? 0),
      effectiveLTV: Number(v?.["effective-ltv"]?.value ?? 6000),
      tier: v?.["tier"]?.value ? Number(v["tier"].value) : null,
    };
  } catch {
    return { baseLTV: 6000, boost: 0, effectiveLTV: 6000, tier: null };
  }
}

/**
 * Check if an address's score is still fresh (< 30 days old in BTC blocks).
 */
export async function isScoreFresh(userAddress: string): Promise<boolean> {
  try {
    const result = await callReadOnlyFunction({
      contractAddress: CONTRACTS.scorer.address,
      contractName: CONTRACTS.scorer.name,
      functionName: "is-score-fresh",
      functionArgs: [standardPrincipalCV(userAddress)],
      network: getNetwork(),
      senderAddress: userAddress,
    });

    return cvToValue(result) as boolean;
  } catch {
    return false;
  }
}

// ============================================================
// WRITE CALLS (require wallet signing)
// ============================================================

/**
 * Submit finalize-score to scaffold-scorer.
 * Called after the proof generator computes the score off-chain.
 * The user signs this transaction with their Stacks wallet.
 *
 * @param openContractCall — from @stacks/connect (handles wallet popup)
 */
export function buildFinalizeScoreOptions(params: {
  walletAgePts: number;
  txVolumePts: number;
  holdDurationPts: number;
  recencyPts: number;
  diversityPts: number;
  stacksActivityPts: number;
  proofBlock: number;
  btcAddressHash: string; // 20-byte hex
}) {
  const { btcAddressHash, proofBlock, ...pts } = params;
  const hashBytes = Buffer.from(btcAddressHash.replace("0x", ""), "hex");

  return {
    contractAddress: CONTRACTS.scorer.address,
    contractName: CONTRACTS.scorer.name,
    functionName: "finalize-score",
    functionArgs: [
      uintCV(pts.walletAgePts),
      uintCV(pts.txVolumePts),
      uintCV(pts.holdDurationPts),
      uintCV(pts.recencyPts),
      uintCV(pts.diversityPts),
      uintCV(pts.stacksActivityPts),
      uintCV(proofBlock),
      bufferCV(hashBytes),
    ],
    postConditionMode: PostConditionMode.Allow,
    network: getNetwork(),
  };
}
