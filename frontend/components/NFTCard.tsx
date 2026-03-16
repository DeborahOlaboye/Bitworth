"use client";

import { Tier, TIER_COLORS } from "@/lib/types";

interface NFTCardProps {
  tier: Tier;
  score: number;
  tokenId?: number;
  mintedAtBlock?: number;
}

const TIER_DESCRIPTIONS: Record<Tier, string> = {
  BRONZE:   "New to on-chain credit. Keep building your Bitcoin history.",
  SILVER:   "Established Bitcoin holder with a solid on-chain track record.",
  GOLD:     "Proven long-term HODLer with significant Bitcoin activity.",
  PLATINUM: "Elite Bitcoin history. Maximum LTV boost unlocked.",
};

const TIER_ICONS: Record<Tier, string> = {
  BRONZE:   "🥉",
  SILVER:   "🥈",
  GOLD:     "🥇",
  PLATINUM: "💎",
};

export function NFTCard({ tier, score, tokenId, mintedAtBlock }: NFTCardProps) {
  return (
    <div className="bg-gray-900 rounded-2xl p-6 mb-6">
      <h3 className="text-white font-bold mb-4 text-sm uppercase tracking-widest">
        Soulbound Credit NFT
      </h3>

      <div
        className={`relative bg-gray-950 rounded-xl p-6 border border-gray-800 overflow-hidden`}
      >
        {/* Gradient background */}
        <div
          className={`absolute inset-0 bg-gradient-to-br ${TIER_COLORS[tier]} opacity-5`}
        />

        <div className="relative">
          {/* NFT header */}
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-gray-500 text-xs font-mono">BITWORTH CREDIT NFT</p>
              {tokenId && (
                <p className="text-gray-600 text-xs font-mono">#{tokenId}</p>
              )}
            </div>
            <div className="text-3xl">{TIER_ICONS[tier]}</div>
          </div>

          {/* Tier */}
          <div
            className={`inline-block text-2xl font-black bg-gradient-to-r ${TIER_COLORS[tier]} bg-clip-text text-transparent mb-2`}
          >
            {tier}
          </div>

          {/* Score */}
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-white text-4xl font-black">{score}</span>
            <span className="text-gray-600 text-sm">/ 900</span>
          </div>

          {/* Description */}
          <p className="text-gray-500 text-xs">{TIER_DESCRIPTIONS[tier]}</p>

          {/* Soulbound badge */}
          <div className="mt-4 pt-4 border-t border-gray-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-orange-500 rounded-full" />
              <span className="text-gray-500 text-xs">SOULBOUND — Non-transferable</span>
            </div>
            {mintedAtBlock && (
              <span className="text-gray-600 text-xs font-mono">
                Block #{mintedAtBlock.toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="text-gray-600 text-xs mt-3 text-center">
        This NFT cannot be transferred. It is permanently bound to your identity.
      </p>
    </div>
  );
}
