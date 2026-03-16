"use client";

import { useState, useEffect } from "react";
import { useWallet, WalletConnect } from "@/components/WalletConnect";
import { BorrowingPower } from "@/components/BorrowingPower";
import { fetchScore, fetchLTVSummary } from "@/lib/stacks";
import { ScoreData, TIER_NAMES, TIER_COLORS } from "@/lib/types";

export default function BorrowPage() {
  const wallet = useWallet();
  const [score, setScore] = useState<ScoreData | null>(null);
  const [ltvSummary, setLtvSummary] = useState<{
    baseLTV: number;
    boost: number;
    effectiveLTV: number;
    tier: number | null;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!wallet.stacksAddress) return;

    const load = async () => {
      setLoading(true);
      const [scoreData, ltv] = await Promise.all([
        fetchScore(wallet.stacksAddress!),
        fetchLTVSummary(wallet.stacksAddress!),
      ]);
      setScore(scoreData);
      setLtvSummary(ltv);
      setLoading(false);
    };

    load();
  }, [wallet.stacksAddress]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-orange-400">Borrowing Power</h1>
          <p className="text-gray-400 text-sm mt-1">
            Your BITWORTH credit tier unlocks enhanced LTV on Zest Protocol sBTC loans
          </p>
        </div>
        <WalletConnect />
      </div>

      {/* How it works */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6">
        <h3 className="text-white font-bold mb-4">How BITWORTH Enhances Your Loans</h3>
        <div className="space-y-3">
          {[
            {
              step: "1",
              title: "Earn your credit tier",
              desc: "BITWORTH reads your Bitcoin L1 history and scores you 0–900",
            },
            {
              step: "2",
              title: "Mint your soulbound NFT",
              desc: "Your tier is stored as a non-transferable NFT on Stacks",
            },
            {
              step: "3",
              title: "Zest reads your tier",
              desc: "Zest Protocol calls get-ltv-boost() to apply your LTV boost",
            },
          ].map((item) => (
            <div key={item.step} className="flex gap-3">
              <div className="w-7 h-7 bg-orange-500/20 text-orange-400 rounded-full flex items-center justify-center text-xs font-bold shrink-0">
                {item.step}
              </div>
              <div>
                <p className="text-white text-sm font-medium">{item.title}</p>
                <p className="text-gray-500 text-xs">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tier comparison table */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6">
        <h3 className="text-white font-bold mb-4">LTV Boost by Tier</h3>
        <div className="space-y-3">
          {[
            { tier: "BRONZE" as const, range: "0–449 pts", boost: 0, ltv: 60, color: "from-amber-800 to-amber-600" },
            { tier: "SILVER" as const, range: "450–649 pts", boost: 8, ltv: 68, color: "from-gray-500 to-gray-300" },
            { tier: "GOLD" as const, range: "650–799 pts", boost: 15, ltv: 75, color: "from-yellow-600 to-yellow-300" },
            { tier: "PLATINUM" as const, range: "800–900 pts", boost: 22, ltv: 82, color: "from-blue-500 to-purple-300" },
          ].map((row) => {
            const isActive = score?.tierName === row.tier;
            return (
              <div
                key={row.tier}
                className={`flex items-center gap-4 p-3 rounded-xl ${
                  isActive ? "bg-orange-500/10 border border-orange-500/30" : "bg-gray-800"
                }`}
              >
                <div
                  className={`text-xs font-black bg-gradient-to-r ${row.color} bg-clip-text text-transparent w-20`}
                >
                  {row.tier}
                </div>
                <div className="text-gray-500 text-xs w-24">{row.range}</div>
                <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r ${row.color}`}
                    style={{ width: `${(row.ltv / 82) * 100}%` }}
                  />
                </div>
                <div className="text-right w-20">
                  <span className="text-white font-bold text-sm">{row.ltv}%</span>
                  {row.boost > 0 && (
                    <span className="text-green-400 text-xs ml-1">+{row.boost}%</span>
                  )}
                </div>
                {isActive && (
                  <span className="text-orange-400 text-xs font-bold">YOU</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Personal borrowing power */}
      {loading && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 text-center">
          <div className="w-8 h-8 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin mx-auto" />
        </div>
      )}

      {!loading && score && (
        <BorrowingPower tier={score.tierName} />
      )}

      {!loading && !score && wallet.connected && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 text-center">
          <p className="text-gray-400 mb-4">
            You don't have a BITWORTH credit score yet.
          </p>
          <a
            href="/score"
            className="bg-orange-500 text-black font-bold px-6 py-3 rounded-xl inline-block"
          >
            Get Your Score
          </a>
        </div>
      )}

      {!wallet.connected && (
        <BorrowingPower tier="SILVER" />
      )}
    </div>
  );
}
