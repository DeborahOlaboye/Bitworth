// frontend/lib/types.ts
// Shared types across the BITWORTH frontend

export type Tier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";
export type TierNum = 1 | 2 | 3 | 4;

export interface ScoreBreakdown {
  walletAgePts: number;
  txVolumePts: number;
  holdDurationPts: number;
  recencyPts: number;
  diversityPts: number;
  stacksActivityPts: number;
  total: number;
  tier: Tier;
  tierNum: TierNum;
}

export interface ScoreData {
  rawScore: number;
  tier: TierNum;
  tierName: Tier;
  walletAgePts: number;
  txVolumePts: number;
  holdDurationPts: number;
  recencyPts: number;
  diversityPts: number;
  stacksActivityPts: number;
  proofBlock: number;
  lastUpdated: number;
  btcAddressHash: string;
}

export interface NFTData {
  tokenId: number;
  tier: TierNum;
  tierName: Tier;
  score: number;
  mintedAt: number;
  updatedAt: number;
}

export interface LeaderboardEntry {
  rank: number;
  address: string;
  score: number;
  tier: Tier;
  tierNum: TierNum;
}

export const TIER_COLORS: Record<Tier, string> = {
  BRONZE:   "from-amber-800 to-amber-600",
  SILVER:   "from-gray-500 to-gray-300",
  GOLD:     "from-yellow-600 to-yellow-300",
  PLATINUM: "from-blue-500 to-purple-300",
};

export const TIER_BOOSTS: Record<Tier, number> = {
  BRONZE:   0,
  SILVER:   8,
  GOLD:     15,
  PLATINUM: 22,
};

export const TIER_BOOST_BPS: Record<TierNum, number> = {
  1: 0,
  2: 800,
  3: 1500,
  4: 2200,
};

export const TIER_NAMES: Record<TierNum, Tier> = {
  1: "BRONZE",
  2: "SILVER",
  3: "GOLD",
  4: "PLATINUM",
};

export const BASE_LTV = 60; // 60% base LTV on Zest Protocol
