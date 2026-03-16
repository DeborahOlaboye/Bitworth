"use client";

import { ScoreBreakdown as ScoreBreakdownType, Tier, TIER_COLORS } from "@/lib/types";

interface FactorRow {
  label: string;
  detail: string;
  pts: number;
  max: number;
}

interface ScoreBreakdownProps {
  breakdown: ScoreBreakdownType;
  details?: {
    walletAge?: string;
    txVolume?: string;
    holdDuration?: string;
    recency?: string;
    diversity?: string;
    stacks?: string;
  };
  tier: Tier;
}

export function ScoreBreakdown({ breakdown, details = {}, tier }: ScoreBreakdownProps) {
  const factors: FactorRow[] = [
    {
      label: "Wallet Age",
      detail: details.walletAge ?? "Bitcoin L1 age",
      pts: breakdown.walletAgePts,
      max: 200,
    },
    {
      label: "Transaction Volume",
      detail: details.txVolume ?? "Lifetime transactions",
      pts: breakdown.txVolumePts,
      max: 150,
    },
    {
      label: "Longest HODL",
      detail: details.holdDuration ?? "Uninterrupted hold",
      pts: breakdown.holdDurationPts,
      max: 175,
    },
    {
      label: "Recent Activity",
      detail: details.recency ?? "Days since last tx",
      pts: breakdown.recencyPts,
      max: 125,
    },
    {
      label: "Network Diversity",
      detail: details.diversity ?? "Unique counterparties",
      pts: breakdown.diversityPts,
      max: 100,
    },
    {
      label: "Stacks Activity",
      detail: details.stacks ?? "On-chain Stacks txs",
      pts: breakdown.stacksActivityPts,
      max: 150,
    },
  ];

  return (
    <div className="bg-gray-900 rounded-2xl p-6 mb-6">
      <h3 className="text-white font-bold mb-5 text-sm uppercase tracking-widest">
        Score Breakdown
      </h3>

      <div className="space-y-4">
        {factors.map((f) => {
          const pct = Math.min((f.pts / f.max) * 100, 100);
          return (
            <div key={f.label}>
              <div className="flex justify-between items-baseline mb-1.5">
                <div>
                  <span className="text-white text-sm font-medium">{f.label}</span>
                  <span className="text-gray-500 text-xs ml-2">{f.detail}</span>
                </div>
                <span className="text-orange-400 text-sm font-bold tabular-nums">
                  {f.pts}
                  <span className="text-gray-600 font-normal">/{f.max}</span>
                </span>
              </div>
              <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${TIER_COLORS[tier]} rounded-full`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 pt-5 border-t border-gray-800 flex justify-between items-center">
        <span className="text-gray-400 text-sm">Total Score</span>
        <span className="text-white font-black text-xl">
          {breakdown.total}
          <span className="text-gray-600 font-normal text-sm"> / 900</span>
        </span>
      </div>
    </div>
  );
}
