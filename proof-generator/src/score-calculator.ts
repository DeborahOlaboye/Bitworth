// proof-generator/src/score-calculator.ts
// Computes a SCAFFOLD credit score from raw Bitcoin metrics.
// This mirrors the scoring logic enforced by scaffold-scorer.clar on-chain.

import { BitcoinMetrics } from "./bitcoin-analyzer";

export type Tier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";

export interface ScoreBreakdown {
  walletAgePts: number;       // max 200 — how old the first BTC tx is
  txVolumePts: number;        // max 150 — lifetime tx count
  holdDurationPts: number;    // max 175 — longest HODL gap
  recencyPts: number;         // max 125 — active in last year?
  diversityPts: number;       // max 100 — unique counterparties
  stacksActivityPts: number;  // max 150 — Stacks on-chain activity
  total: number;              // max 900
  tier: Tier;
  tierNum: 1 | 2 | 3 | 4;    // 1=BRONZE 2=SILVER 3=GOLD 4=PLATINUM
}

// ============================================================
// SCORING CONSTANTS (must match scaffold-scorer.clar exactly)
// ============================================================

const MAX_WALLET_AGE_PTS = 200;
const MAX_TX_VOLUME_PTS = 150;
const MAX_HOLD_DURATION_PTS = 175;
const MAX_RECENCY_PTS = 125;
const MAX_DIVERSITY_PTS = 100;
const MAX_STACKS_ACTIVITY_PTS = 150;

// 5 years of Bitcoin blocks (~10 min/block × 6/hour × 24 hours × 365 days × 5)
const FIVE_YEARS_BLOCKS = 262800;

// 2 years of Bitcoin blocks (for max HODL score)
const TWO_YEARS_BLOCKS = 105120;

// Max tx count for full volume score
const MAX_TX_COUNT = 500;

// Max counterparties for full diversity score
const MAX_COUNTERPARTIES = 100;

// Max Stacks txs for full activity score
const MAX_STACKS_TX = 200;

/**
 * Compute the SCAFFOLD credit score from Bitcoin metrics + Stacks activity.
 *
 * @param metrics — Raw Bitcoin metrics from bitcoin-analyzer.ts
 * @param stacksTxCount — Number of Stacks transactions (from Hiro API)
 * @returns Full score breakdown matching on-chain Clarity contract logic
 */
export function calculateScore(
  metrics: BitcoinMetrics,
  stacksTxCount: number
): ScoreBreakdown {
  // Factor 1 — Wallet Age (max 200 pts)
  // Full score for 5+ year old wallet; scales linearly below.
  const walletAgePts = Math.min(
    MAX_WALLET_AGE_PTS,
    Math.floor((metrics.walletAgeBlocks * MAX_WALLET_AGE_PTS) / FIVE_YEARS_BLOCKS)
  );

  // Factor 2 — Transaction Volume (max 150 pts)
  // Full score for 500+ lifetime transactions.
  const txVolumePts = Math.min(
    MAX_TX_VOLUME_PTS,
    Math.floor((metrics.transactionCount * MAX_TX_VOLUME_PTS) / MAX_TX_COUNT)
  );

  // Factor 3 — Hold Duration (max 175 pts)
  // Full score for 2+ year uninterrupted HODL. Capped at 2 years.
  const holdDurationPts = Math.min(
    MAX_HOLD_DURATION_PTS,
    Math.floor(
      (Math.min(metrics.longestHoldBlocks, TWO_YEARS_BLOCKS) * MAX_HOLD_DURATION_PTS) /
        TWO_YEARS_BLOCKS
    )
  );

  // Factor 4 — Activity Recency (max 125 pts)
  // Inversely proportional to days since last tx.
  // Active today = 125 pts. Inactive for 1+ year = 0 pts.
  const recencyPts = Math.max(
    0,
    Math.min(
      MAX_RECENCY_PTS,
      Math.floor(
        ((365 - Math.min(365, metrics.daysSinceLastTx)) * MAX_RECENCY_PTS) / 365
      )
    )
  );

  // Factor 5 — Network Diversity (max 100 pts)
  // Full score for 100+ unique counterparties.
  const diversityPts = Math.min(
    MAX_DIVERSITY_PTS,
    Math.floor((metrics.uniqueCounterparties * MAX_DIVERSITY_PTS) / MAX_COUNTERPARTIES)
  );

  // Factor 6 — Stacks Activity (max 150 pts)
  // Full score for 200+ Stacks transactions. Rewards DeFi engagement.
  const stacksActivityPts = Math.min(
    MAX_STACKS_ACTIVITY_PTS,
    Math.floor((stacksTxCount * MAX_STACKS_ACTIVITY_PTS) / MAX_STACKS_TX)
  );

  const total =
    walletAgePts + txVolumePts + holdDurationPts + recencyPts + diversityPts + stacksActivityPts;

  const tier = determineTier(total);
  const tierNum = tierToNum(tier);

  return {
    walletAgePts,
    txVolumePts,
    holdDurationPts,
    recencyPts,
    diversityPts,
    stacksActivityPts,
    total,
    tier,
    tierNum,
  };
}

/**
 * Determine credit tier from total score.
 * Must match the on-chain determine-tier function in scaffold-scorer.clar.
 */
function determineTier(score: number): Tier {
  if (score >= 800) return "PLATINUM";
  if (score >= 650) return "GOLD";
  if (score >= 450) return "SILVER";
  return "BRONZE";
}

function tierToNum(tier: Tier): 1 | 2 | 3 | 4 {
  switch (tier) {
    case "BRONZE":   return 1;
    case "SILVER":   return 2;
    case "GOLD":     return 3;
    case "PLATINUM": return 4;
  }
}

/**
 * Compute the LTV boost percentage for a given tier.
 * Mirrors scaffold-zest-adapter.clar logic.
 */
export function getLTVBoost(tier: Tier): number {
  switch (tier) {
    case "PLATINUM": return 22;
    case "GOLD":     return 15;
    case "SILVER":   return 8;
    case "BRONZE":   return 0;
  }
}

/**
 * Validate that a score breakdown doesn't exceed any on-chain maximums.
 * Throws if invalid — prevents submitting values the contract will reject.
 */
export function validateBreakdown(breakdown: ScoreBreakdown): void {
  if (breakdown.walletAgePts > MAX_WALLET_AGE_PTS)
    throw new Error(`walletAgePts ${breakdown.walletAgePts} exceeds max ${MAX_WALLET_AGE_PTS}`);
  if (breakdown.txVolumePts > MAX_TX_VOLUME_PTS)
    throw new Error(`txVolumePts ${breakdown.txVolumePts} exceeds max ${MAX_TX_VOLUME_PTS}`);
  if (breakdown.holdDurationPts > MAX_HOLD_DURATION_PTS)
    throw new Error(`holdDurationPts ${breakdown.holdDurationPts} exceeds max ${MAX_HOLD_DURATION_PTS}`);
  if (breakdown.recencyPts > MAX_RECENCY_PTS)
    throw new Error(`recencyPts ${breakdown.recencyPts} exceeds max ${MAX_RECENCY_PTS}`);
  if (breakdown.diversityPts > MAX_DIVERSITY_PTS)
    throw new Error(`diversityPts ${breakdown.diversityPts} exceeds max ${MAX_DIVERSITY_PTS}`);
  if (breakdown.stacksActivityPts > MAX_STACKS_ACTIVITY_PTS)
    throw new Error(`stacksActivityPts ${breakdown.stacksActivityPts} exceeds max ${MAX_STACKS_ACTIVITY_PTS}`);
}
