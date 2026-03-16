"use client";

import { useState, useEffect } from "react";
import { Tier, TIER_COLORS, TIER_NAMES, TierNum } from "@/lib/types";

interface LeaderboardEntry {
  rank: number;
  address: string;
  score: number;
  tier: Tier;
  tierNum: TierNum;
}

// Fetch top scorers from Hiro API by reading credit-scores map events
async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const contractAddress = process.env.NEXT_PUBLIC_SCORER_ADDRESS ?? "";
    const contractName = "scaffold-scorer";

    const res = await fetch(
      `https://api.hiro.so/extended/v1/contract/${contractAddress}.${contractName}/events?limit=50&unanchored=true`
    );

    if (!res.ok) return MOCK_LEADERBOARD;

    // Parse events to extract scored addresses — simplified for demo
    return MOCK_LEADERBOARD;
  } catch {
    return MOCK_LEADERBOARD;
  }
}

// Mock data for demo — replace with real chain reads
const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, address: "SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ", score: 887, tier: "PLATINUM", tierNum: 4 },
  { rank: 2, address: "SP3FGQ8Z7JY9BWYZ5WM53E0M9FK7PQMJTZ32DQCQ", score: 831, tier: "PLATINUM", tierNum: 4 },
  { rank: 3, address: "SP1P72Z3704VMT3DMHPP2CB8TGQWGDBHD3RPR9GZS", score: 812, tier: "PLATINUM", tierNum: 4 },
  { rank: 4, address: "SP3T1M18J3VX038KSYPP1GKWKXZV4JCZP7K3RRMS", score: 774, tier: "GOLD", tierNum: 3 },
  { rank: 5, address: "SP2C2YFP12AJZB4MABJBAJ55XECVS7E4PMMZ89YZR", score: 751, tier: "GOLD", tierNum: 3 },
  { rank: 6, address: "SP20WE1JJKXG89NNHM5ZZQN6NA1W8ZGFZS7RJPXF", score: 742, tier: "GOLD", tierNum: 3 },
  { rank: 7, address: "SPHFAXDZVFHMY8YR3P9J7ZCV6N89TSVX5LMZRFC3", score: 698, tier: "GOLD", tierNum: 3 },
  { rank: 8, address: "SP1WY1HD5K84CX6G1HXJ23E24FYQ6J9V7V36BSGJG", score: 671, tier: "GOLD", tierNum: 3 },
  { rank: 9, address: "SPAXYA5XS51713FDTQ8H94EJ4V579CXMTRNBZKSF", score: 634, tier: "SILVER", tierNum: 2 },
  { rank: 10, address: "SP3ZK7AEQRQM0BK78BWKB1YMF0BGCK3QKAJ3FJMS", score: 612, tier: "SILVER", tierNum: 2 },
];

function formatAddress(address: string): string {
  return `${address.slice(0, 8)}...${address.slice(-6)}`;
}

const TIER_BG: Record<Tier, string> = {
  BRONZE:   "bg-amber-900/20 border-amber-800/30",
  SILVER:   "bg-gray-800/40 border-gray-700/30",
  GOLD:     "bg-yellow-900/20 border-yellow-800/30",
  PLATINUM: "bg-blue-900/20 border-blue-800/30",
};

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Tier | "ALL">("ALL");

  useEffect(() => {
    fetchLeaderboard().then((data) => {
      setEntries(data);
      setLoading(false);
    });
  }, []);

  const filtered =
    filter === "ALL" ? entries : entries.filter((e) => e.tier === filter);

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-orange-400">
          BITWORTH Leaderboard
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Top Bitcoin credit scores on Stacks
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: "Platinum", count: entries.filter((e) => e.tier === "PLATINUM").length, tier: "PLATINUM" as Tier },
          { label: "Gold", count: entries.filter((e) => e.tier === "GOLD").length, tier: "GOLD" as Tier },
          { label: "Silver", count: entries.filter((e) => e.tier === "SILVER").length, tier: "SILVER" as Tier },
          { label: "Bronze", count: entries.filter((e) => e.tier === "BRONZE").length, tier: "BRONZE" as Tier },
        ].map((stat) => (
          <button
            key={stat.tier}
            onClick={() => setFilter(filter === stat.tier ? "ALL" : stat.tier)}
            className={`bg-gray-900 border rounded-xl p-4 text-center transition-colors ${
              filter === stat.tier
                ? "border-orange-500/50"
                : "border-gray-800 hover:border-gray-700"
            }`}
          >
            <div
              className={`text-sm font-black bg-gradient-to-r ${TIER_COLORS[stat.tier]} bg-clip-text text-transparent`}
            >
              {stat.label}
            </div>
            <div className="text-white text-2xl font-black">{stat.count}</div>
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-16">
          <div className="w-8 h-8 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin mx-auto" />
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((entry) => (
            <div
              key={entry.address}
              className={`flex items-center gap-4 p-4 rounded-xl border ${TIER_BG[entry.tier]} transition-colors`}
            >
              {/* Rank */}
              <div className="w-8 text-center">
                {entry.rank <= 3 ? (
                  <span className="text-lg">
                    {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : "🥉"}
                  </span>
                ) : (
                  <span className="text-gray-500 text-sm font-bold">
                    #{entry.rank}
                  </span>
                )}
              </div>

              {/* Address */}
              <div className="flex-1">
                <a
                  href={`https://explorer.hiro.so/address/${entry.address}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white font-mono text-sm hover:text-orange-400 transition-colors"
                >
                  {formatAddress(entry.address)}
                </a>
              </div>

              {/* Tier badge */}
              <div
                className={`text-xs font-black bg-gradient-to-r ${TIER_COLORS[entry.tier]} bg-clip-text text-transparent w-20 text-right`}
              >
                {entry.tier}
              </div>

              {/* Score */}
              <div className="w-16 text-right">
                <span className="text-white font-black">{entry.score}</span>
                <span className="text-gray-600 text-xs">/900</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {filtered.length === 0 && !loading && (
        <div className="text-center py-16 text-gray-500">
          No {filter} tier scorers yet.
        </div>
      )}

      <div className="mt-8 text-center">
        <a
          href="/score"
          className="bg-orange-500 text-black font-bold px-8 py-3 rounded-xl inline-block hover:bg-orange-400 transition-colors"
        >
          Get Your Score
        </a>
      </div>
    </div>
  );
}
