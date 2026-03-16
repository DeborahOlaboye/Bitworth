"use client";

export default function HomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-20">
      {/* Hero */}
      <div className="text-center mb-20">
        <div className="inline-block bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-mono px-3 py-1 rounded-full mb-6">
          Built on Stacks · Reads Bitcoin L1 Natively · No Oracle
        </div>

        <h1 className="text-5xl sm:text-7xl font-black tracking-tight mb-6">
          Your Bitcoin History
          <br />
          <span className="text-orange-400">Is Your Credit Score</span>
        </h1>

        <p className="text-gray-400 text-lg max-w-2xl mx-auto mb-10">
          BITWORTH reads your Bitcoin transaction history directly from the L1,
          computes your creditworthiness on-chain, mints a soulbound credit NFT
          to your{" "}
          <span className="text-orange-300 font-mono">.btc</span> identity, and
          unlocks better LTV ratios on sBTC loans.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href="/score"
            className="bg-orange-500 hover:bg-orange-400 text-black font-bold text-lg px-8 py-4 rounded-xl transition-colors"
          >
            Get Your Credit Score
          </a>
          <a
            href="/borrow"
            className="border border-orange-500/50 text-orange-400 hover:border-orange-400 font-bold text-lg px-8 py-4 rounded-xl transition-colors"
          >
            See Borrowing Power
          </a>
        </div>
      </div>

      {/* Score preview */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 mb-16 max-w-lg mx-auto">
        <div className="text-center mb-6">
          <p className="text-gray-500 text-sm mb-1">Example Score</p>
          <div className="text-7xl font-black text-transparent bg-gradient-to-r from-gray-300 to-gray-100 bg-clip-text">
            742
          </div>
          <p className="text-gray-400 text-sm mt-1">out of 900</p>
          <div className="mt-3 inline-block px-4 py-1 rounded-full bg-gradient-to-r from-gray-400 to-gray-200 text-black font-bold text-sm">
            SILVER
          </div>
        </div>

        <div className="h-3 bg-gray-800 rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-gradient-to-r from-gray-400 to-gray-200 rounded-full"
            style={{ width: "82%" }}
          />
        </div>

        <div className="space-y-2 text-sm">
          {[
            { label: "Wallet Age (~6 years)", pts: 180, max: 200 },
            { label: "Transaction Volume", pts: 135, max: 150 },
            { label: "Longest HODL", pts: 165, max: 175 },
            { label: "Recent Activity", pts: 120, max: 125 },
            { label: "Network Diversity", pts: 112, max: 100 },
            { label: "Stacks Activity", pts: 30, max: 150 },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-3">
              <span className="text-gray-500 w-40 shrink-0">{item.label}</span>
              <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange-500/70 rounded-full"
                  style={{ width: `${(item.pts / item.max) * 100}%` }}
                />
              </div>
              <span className="text-gray-400 text-xs w-16 text-right">
                {item.pts}/{item.max}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Why BITWORTH */}
      <div className="grid sm:grid-cols-3 gap-6 mb-16">
        {[
          {
            icon: "₿",
            title: "Bitcoin-Native",
            desc: "Reads Bitcoin L1 state directly in Clarity. No oracle. No trust. Bitcoin finality.",
          },
          {
            icon: "🔒",
            title: "Soulbound NFT",
            desc: "Your credit score minted as a non-transferable SIP-009 NFT bound to your .btc identity.",
          },
          {
            icon: "📈",
            title: "Better Loans",
            desc: "SILVER: +8% LTV. GOLD: +15%. PLATINUM: +22%. More capital from the same collateral.",
          },
        ].map((card) => (
          <div
            key={card.title}
            className="bg-gray-900 border border-gray-800 rounded-xl p-6"
          >
            <div className="text-3xl mb-3">{card.icon}</div>
            <h3 className="font-bold text-white mb-2">{card.title}</h3>
            <p className="text-gray-400 text-sm">{card.desc}</p>
          </div>
        ))}
      </div>

      {/* Tiers */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-2">Credit Tiers</h2>
        <p className="text-gray-400 text-sm">
          Your tier determines your LTV boost on Zest Protocol sBTC loans
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { name: "BRONZE", range: "0–449", boost: "+0%", color: "from-amber-800 to-amber-600", glow: "tier-bronze" },
          { name: "SILVER", range: "450–649", boost: "+8%", color: "from-gray-500 to-gray-300", glow: "tier-silver" },
          { name: "GOLD", range: "650–799", boost: "+15%", color: "from-yellow-600 to-yellow-300", glow: "tier-gold" },
          { name: "PLATINUM", range: "800–900", boost: "+22%", color: "from-blue-500 to-purple-300", glow: "tier-platinum" },
        ].map((tier) => (
          <div
            key={tier.name}
            className={`bg-gray-900 border border-gray-800 rounded-xl p-5 text-center ${tier.glow}`}
          >
            <div
              className={`text-sm font-black bg-gradient-to-r ${tier.color} bg-clip-text text-transparent mb-1`}
            >
              {tier.name}
            </div>
            <div className="text-gray-400 text-xs mb-2">{tier.range} pts</div>
            <div className="text-green-400 font-bold text-lg">{tier.boost}</div>
            <div className="text-gray-500 text-xs">LTV boost</div>
          </div>
        ))}
      </div>
    </div>
  );
}
