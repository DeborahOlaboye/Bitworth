"use client";

import { useState, useEffect } from "react";
import { useWallet, WalletConnect } from "@/components/WalletConnect";
import { MintButton } from "@/components/MintButton";
import { NFTCard } from "@/components/NFTCard";
import { fetchScore, fetchNFT } from "@/lib/stacks";
import { generateProof, ProofResult } from "@/lib/proof-generator";
import { ScoreData, NFTData, TIER_NAMES } from "@/lib/types";

export default function MintPage() {
  const wallet = useWallet();
  const [existingScore, setExistingScore] = useState<ScoreData | null>(null);
  const [existingNFT, setExistingNFT] = useState<NFTData | null>(null);
  const [proofResult, setProofResult] = useState<ProofResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [mintSuccess, setMintSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!wallet.stacksAddress) return;

    const loadExisting = async () => {
      setLoading(true);
      const [score, nft] = await Promise.all([
        fetchScore(wallet.stacksAddress!),
        fetchNFT(wallet.stacksAddress!),
      ]);
      setExistingScore(score);
      setExistingNFT(nft);
      setLoading(false);
    };

    loadExisting();
  }, [wallet.stacksAddress]);

  const handleGenerateProof = async () => {
    if (!wallet.btcAddress) {
      setError("No Bitcoin address linked. Please connect a wallet with a Bitcoin address.");
      return;
    }

    setGenerating(true);
    setError(null);

    try {
      const result = await generateProof(
        wallet.btcAddress,
        wallet.stacksAddress ?? undefined
      );
      setProofResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate proof");
    } finally {
      setGenerating(false);
    }
  };

  if (!wallet.connected) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-black text-orange-400 mb-4">
          Mint Credit NFT
        </h1>
        <p className="text-gray-400 mb-8">
          Connect your wallet to mint or update your soulbound BITWORTH credit NFT.
        </p>
        <WalletConnect />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-black text-orange-400 mb-2">Mint Credit NFT</h1>
      <p className="text-gray-400 text-sm mb-8">
        Mint or update your soulbound BITWORTH credit NFT on Stacks.
      </p>

      {/* Existing NFT */}
      {loading && (
        <div className="bg-gray-900 rounded-2xl p-8 text-center border border-gray-800 mb-6">
          <div className="w-8 h-8 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin mx-auto" />
        </div>
      )}

      {!loading && existingNFT && (
        <div className="mb-6">
          <p className="text-gray-400 text-sm mb-3">Your current credit NFT:</p>
          <NFTCard
            tier={existingNFT.tierName}
            score={existingNFT.score}
            tokenId={existingNFT.tokenId}
            mintedAtBlock={existingNFT.mintedAt}
          />
        </div>
      )}

      {!loading && !existingNFT && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6 text-center">
          <p className="text-gray-400">You don't have a BITWORTH credit NFT yet.</p>
          <p className="text-gray-500 text-sm mt-1">
            Generate your score to mint one.
          </p>
        </div>
      )}

      {/* Generate proof */}
      {!proofResult && !mintSuccess && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6">
          <h3 className="text-white font-bold mb-2">
            {existingNFT ? "Refresh Score" : "Generate Score"}
          </h3>
          <p className="text-gray-400 text-sm mb-4">
            {wallet.btcAddress
              ? `Linked Bitcoin address: ${wallet.btcAddress.slice(0, 10)}...`
              : "No Bitcoin address detected from your wallet."}
          </p>

          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

          <button
            onClick={handleGenerateProof}
            disabled={generating || !wallet.btcAddress}
            className="w-full bg-gray-800 hover:bg-gray-700 disabled:bg-gray-800 disabled:text-gray-600 text-white font-bold py-3 rounded-xl transition-colors mb-3"
          >
            {generating ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                Generating proof...
              </span>
            ) : (
              "Generate Score Proof"
            )}
          </button>
        </div>
      )}

      {/* Mint button */}
      {proofResult && !mintSuccess && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-bold">
              {existingNFT ? "Update Credit NFT" : "Mint Credit NFT"}
            </h3>
            <div className="text-right">
              <span className="text-orange-400 font-black text-xl">
                {proofResult.score.total}
              </span>
              <span className="text-gray-500 text-sm"> / 900</span>
              <p className="text-gray-400 text-xs">{proofResult.score.tier} tier</p>
            </div>
          </div>

          <MintButton
            proofResult={proofResult}
            isUpdate={!!existingNFT}
            onSuccess={() => setMintSuccess(true)}
          />
        </div>
      )}

      {mintSuccess && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-8 text-center">
          <p className="text-green-400 font-black text-xl mb-2">
            {existingNFT ? "Score Updated!" : "NFT Minted!"}
          </p>
          <p className="text-gray-400 text-sm mb-4">
            Your BITWORTH credit NFT is live on Stacks.
          </p>
          <a href="/borrow" className="text-orange-400 underline text-sm">
            See your borrowing power on Zest →
          </a>
        </div>
      )}
    </div>
  );
}
