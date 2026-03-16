"use client";

import { useEffect, useState } from "react";
import { Tier, TIER_COLORS } from "@/lib/types";

interface ScoreGaugeProps {
  score: number;
  maxScore?: number;
  tier: Tier;
  animated?: boolean;
}

export function ScoreGauge({
  score,
  maxScore = 900,
  tier,
  animated = true,
}: ScoreGaugeProps) {
  const [displayScore, setDisplayScore] = useState(animated ? 0 : score);
  const [barWidth, setBarWidth] = useState(animated ? 0 : (score / maxScore) * 100);

  useEffect(() => {
    if (!animated) return;

    // Animate score count-up
    const duration = 1500;
    const steps = 60;
    const increment = score / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current += increment;
      setDisplayScore(Math.min(Math.round(current), score));
      setBarWidth((Math.min(current, score) / maxScore) * 100);

      if (step >= steps) clearInterval(timer);
    }, duration / steps);

    return () => clearInterval(timer);
  }, [score, maxScore, animated]);

  const tierBoundaries = [
    { pct: 0, label: "0" },
    { pct: (450 / 900) * 100, label: "SILVER" },
    { pct: (650 / 900) * 100, label: "GOLD" },
    { pct: (800 / 900) * 100, label: "PLAT" },
    { pct: 100, label: "900" },
  ];

  return (
    <div className="bg-gray-900 rounded-2xl p-6 mb-6">
      {/* Score number */}
      <div className="text-center mb-6">
        <div
          className={`text-8xl font-black bg-gradient-to-r ${TIER_COLORS[tier]} bg-clip-text text-transparent tabular-nums`}
        >
          {displayScore.toLocaleString()}
        </div>
        <div className="text-gray-500 text-sm mt-1">out of {maxScore}</div>

        {/* Tier badge */}
        <div
          className={`mt-3 inline-block px-5 py-1.5 rounded-full bg-gradient-to-r ${TIER_COLORS[tier]} text-black font-black text-sm tracking-wide`}
        >
          {tier}
        </div>
      </div>

      {/* Progress bar */}
      <div className="relative">
        <div className="h-5 bg-gray-800 rounded-full overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${TIER_COLORS[tier]} rounded-full transition-all duration-1000 ease-out`}
            style={{ width: `${barWidth}%` }}
          />
        </div>

        {/* Tier boundary markers */}
        <div className="relative h-4 mt-1">
          {tierBoundaries.map((b) => (
            <div
              key={b.label}
              className="absolute transform -translate-x-1/2"
              style={{ left: `${b.pct}%` }}
            >
              <div className="w-px h-2 bg-gray-700 mx-auto" />
              <span className="text-gray-600 text-xs">{b.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
