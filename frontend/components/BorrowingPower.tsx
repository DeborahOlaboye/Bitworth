"use client";

import { useState } from "react";
import { Tier, TIER_BOOSTS, BASE_LTV } from "@/lib/types";

interface BorrowingPowerProps {
  tier: Tier;
  collateralUSD?: number;
}

export function BorrowingPower({ tier, collateralUSD = 50000 }: BorrowingPowerProps) {
  const [collateral, setCollateral] = useState(collateralUSD);

  const boost = TIER_BOOSTS[tier];
  const effectiveLTV = BASE_LTV + boost;
  const maxBorrow = Math.floor(collateral * (effectiveLTV / 100));
  const standardBorrow = Math.floor(collateral * (BASE_LTV / 100));
  const extraBorrow = maxBorrow - standardBorrow;

  return (
    <div className="bg-gray-900 border border-orange-500/20 rounded-2xl p-6 mb-6">
      <h3 className="text-orange-400 font-bold mb-1">Borrowing Power on Zest Protocol</h3>
      <p className="text-gray-500 text-xs mb-5">
        sBTC collateral → USDC loan at your BITWORTH-enhanced LTV
      </p>

      {/* Collateral input */}
      <div className="mb-5">
        <label className="text-gray-400 text-xs mb-1.5 block">
          sBTC Collateral Value (USD)
        </label>
        <input
          type="number"
          value={collateral}
          onChange={(e) => setCollateral(Number(e.target.value))}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white font-mono focus:outline-none focus:border-orange-500/50"
          min={0}
          step={1000}
        />
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-4 text-center mb-5">
        <div className="bg-gray-800 rounded-xl p-4">
          <p className="text-gray-500 text-xs mb-1">Collateral</p>
          <p className="text-white font-bold text-lg">
            ${collateral.toLocaleString()}
          </p>
        </div>
        <div className="bg-gray-800 rounded-xl p-4">
          <p className="text-gray-500 text-xs mb-1">Your LTV</p>
          <p className="text-orange-400 font-black text-2xl">{effectiveLTV}%</p>
          {boost > 0 && (
            <p className="text-green-400 text-xs">+{boost}% from BITWORTH</p>
          )}
        </div>
        <div className="bg-gray-800 rounded-xl p-4">
          <p className="text-gray-500 text-xs mb-1">Max Borrow</p>
          <p className="text-white font-bold text-lg">
            ${maxBorrow.toLocaleString()}
          </p>
          <p className="text-gray-500 text-xs">in USDCx</p>
        </div>
      </div>

      {/* Comparison bar */}
      {boost > 0 && (
        <div className="bg-gray-800 rounded-xl p-4">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Standard (60% LTV)</span>
            <span>${standardBorrow.toLocaleString()}</span>
          </div>
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-gray-600 rounded-full"
              style={{ width: `${(standardBorrow / maxBorrow) * 100}%` }}
            />
          </div>

          <div className="flex justify-between text-xs mb-2">
            <span className="text-green-400">With BITWORTH ({effectiveLTV}% LTV)</span>
            <span className="text-green-400 font-bold">
              ${maxBorrow.toLocaleString()}
            </span>
          </div>
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-green-500 rounded-full w-full" />
          </div>

          <div className="mt-3 text-center">
            <span className="text-green-400 font-bold">
              +${extraBorrow.toLocaleString()} extra
            </span>
            <span className="text-gray-500 text-xs ml-2">
              from BITWORTH {tier} tier
            </span>
          </div>
        </div>
      )}

      <a
        href="https://app.zestprotocol.com"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 flex items-center justify-center gap-2 border border-orange-500/40 text-orange-400 hover:bg-orange-500/10 rounded-xl py-3 font-bold text-sm transition-colors"
      >
        Open Zest Protocol
        <span>→</span>
      </a>
    </div>
  );
}
