"use client";

import { useState } from "react";
import { ScoreGauge } from "@/components/ScoreGauge";
import { ScoreBreakdown } from "@/components/ScoreBreakdown";
import { BorrowingPower } from "@/components/BorrowingPower";
import { NFTCard } from "@/components/NFTCard";
import { MintButton } from "@/components/MintButton";
import { WalletConnect, useWallet } from "@/components/WalletConnect";
import { generateProof, ProofResult } from "@/lib/proof-generator";
import { validateBitcoinAddress } from "@/lib/bitcoin-api";
import { TIER_NAMES } from "@/lib/types";

type Step = "connect" | "input" | "analyzing" | "result";

export default function ScorePage() {
  const wallet = useWallet();
  const [step, setStep] = useState<Step>("connect");
  const [btcAddress, setBtcAddress] = useState(wallet.btcAddress ?? "");
  const [proofResult, setProofResult] = useState<ProofResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [mintSuccess, setMintSuccess] = useState(false);

  const handleAnalyze = async () => {
    setError(null);

    // Validate address
    const validation = await validateBitcoinAddress(btcAddress);
    if (!validation.valid) {
      setError(`Invalid Bitcoin address: ${validation.error}`);
      return;
    }
    if (validation.txCount === 0) {
      setError("This address has no transactions. A credit score requires Bitcoin activity.");
      return;
    }

    setIsAnalyzing(true);
    setStep("analyzing");

    try {
      const result = await generateProof(btcAddress, wallet.stacksAddress ?? undefined);
      setProofResult(result);
      setStep("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Proof generation failed");
      setStep("input");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-orange-400">Bitcoin Credit Report</h1>
          <p className="text-gray-400 text-sm mt-1">
            Your on-chain creditworthiness, verified by Bitcoin
          </p>
        </div>
        <WalletConnect
          onConnect={(w) => {
            if (w.btcAddress) setBtcAddress(w.btcAddress);
            setStep("input");
          }}
        />
      </div>

      {/* Step: Connect */}
      {step === "connect" && !wallet.connected && (
        <div className="bg-gray-900 rounded-2xl p-10 text-center border border-gray-800">
          <p className="text-gray-400 mb-6">
            Connect your Stacks wallet to generate your Bitcoin credit score.
          </p>
          <p className="text-gray-600 text-sm">
            Or enter a Bitcoin address below to check manually:
          </p>
          <button
            className="mt-4 text-orange-400 underline text-sm"
            onClick={() => setStep("input")}
          >
            Enter address manually
          </button>
        </div>
      )}

      {/* Step: Address Input */}
      {(step === "input" || (step === "connect" && wallet.connected)) && (
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 mb-6">
          <label className="text-gray-400 text-sm block mb-2">
            Bitcoin Address to Score
          </label>
          <input
            type="text"
            value={btcAddress}
            onChange={(e) => setBtcAddress(e.target.value)}
            placeholder="bc1q... or 1... or 3..."
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-orange-500/50 mb-4"
          />

          {error && (
            <p className="text-red-400 text-sm mb-4">{error}</p>
          )}

          <button
            onClick={handleAnalyze}
            disabled={!btcAddress.trim() || isAnalyzing}
            className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-gray-700 disabled:text-gray-500 text-black font-black py-3 rounded-xl transition-colors"
          >
            Analyze Bitcoin History
          </button>

          <p className="text-gray-600 text-xs text-center mt-3">
            This reads your public Bitcoin transaction history. No private data required.
          </p>
        </div>
      )}

      {/* Step: Analyzing */}
      {step === "analyzing" && (
        <div className="bg-gray-900 rounded-2xl p-10 text-center border border-gray-800">
          <div className="w-12 h-12 border-4 border-orange-500/30 border-t-orange-500 rounded-full animate-spin mx-auto mb-6" />
          <p className="text-white font-bold mb-2">Analyzing Bitcoin History...</p>
          <p className="text-gray-400 text-sm mb-1">Fetching transaction history from Blockstream</p>
          <p className="text-gray-400 text-sm mb-1">Computing credit score metrics</p>
          <p className="text-gray-400 text-sm">Building wallet age proof</p>
        </div>
      )}

      {/* Step: Result */}
      {step === "result" && proofResult && (
        <>
          <ScoreGauge
            score={proofResult.score.total}
            tier={proofResult.score.tier}
            animated
          />

          <ScoreBreakdown
            breakdown={proofResult.score}
            tier={proofResult.score.tier}
            details={{
              walletAge: `${Math.floor(proofResult.metrics.walletAgeBlocks / 52560)} years old`,
              txVolume: `${proofResult.metrics.transactionCount.toLocaleString()} lifetime txs`,
              holdDuration: `${Math.floor(proofResult.metrics.longestHoldBlocks / 4380)} months`,
              recency: `${Math.round(proofResult.metrics.daysSinceLastTx)} days ago`,
              diversity: `${proofResult.metrics.uniqueCounterparties} counterparties`,
            }}
          />

          <BorrowingPower tier={proofResult.score.tier} />

          <NFTCard
            tier={proofResult.score.tier}
            score={proofResult.score.total}
            mintedAtBlock={proofResult.proofBlock}
          />

          {/* Mint section */}
          {wallet.connected && !mintSuccess && (
            <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
              <h3 className="text-white font-bold mb-2">Mint Your Credit NFT</h3>
              <p className="text-gray-400 text-sm mb-4">
                Submit your score on-chain and mint your soulbound credit NFT.
                Any Stacks DeFi protocol can then read your tier.
              </p>
              <MintButton
                proofResult={proofResult}
                onSuccess={() => setMintSuccess(true)}
              />
            </div>
          )}

          {mintSuccess && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-6 text-center">
              <p className="text-green-400 font-black text-lg mb-1">
                Credit NFT Minted!
              </p>
              <p className="text-gray-400 text-sm">
                Your {proofResult.score.tier} tier credit NFT is now live on Stacks.
                Any DeFi protocol can read your score.
              </p>
              <a href="/borrow" className="mt-4 inline-block text-orange-400 underline text-sm">
                See your borrowing power on Zest →
              </a>
            </div>
          )}

          {/* Re-analyze */}
          <button
            onClick={() => {
              setStep("input");
              setProofResult(null);
              setMintSuccess(false);
            }}
            className="w-full mt-4 border border-gray-700 text-gray-400 hover:text-white py-3 rounded-xl transition-colors text-sm"
          >
            Analyze a different address
          </button>
        </>
      )}
    </div>
  );
}
