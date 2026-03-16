"use client";

import { useState } from "react";
import { openContractCall } from "@stacks/connect";
import { buildFinalizeScoreOptions } from "@/lib/stacks";
import { ProofResult } from "@/lib/proof-generator";

interface MintButtonProps {
  proofResult: ProofResult;
  onSuccess?: (txid: string) => void;
  onError?: (error: Error) => void;
  isUpdate?: boolean;
}

export function MintButton({
  proofResult,
  onSuccess,
  onError,
  isUpdate = false,
}: MintButtonProps) {
  const [status, setStatus] = useState<
    "idle" | "signing" | "pending" | "success" | "error"
  >("idle");
  const [txid, setTxid] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleMint = async () => {
    setStatus("signing");
    setErrorMsg(null);

    try {
      const contractOptions = buildFinalizeScoreOptions({
        walletAgePts: proofResult.score.walletAgePts,
        txVolumePts: proofResult.score.txVolumePts,
        holdDurationPts: proofResult.score.holdDurationPts,
        recencyPts: proofResult.score.recencyPts,
        diversityPts: proofResult.score.diversityPts,
        stacksActivityPts: proofResult.score.stacksActivityPts,
        proofBlock: proofResult.proofBlock,
        btcAddressHash: proofResult.btcAddressHash,
      });

      await openContractCall({
        ...contractOptions,
        onFinish: (data) => {
          setTxid(data.txId);
          setStatus("success");
          onSuccess?.(data.txId);
        },
        onCancel: () => {
          setStatus("idle");
        },
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error("Transaction failed");
      setErrorMsg(error.message);
      setStatus("error");
      onError?.(error);
    }
  };

  if (status === "success" && txid) {
    return (
      <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
        <p className="text-green-400 font-bold mb-1">
          {isUpdate ? "Score Updated!" : "Credit NFT Minted!"}
        </p>
        <p className="text-gray-400 text-xs mb-2">Transaction confirmed</p>
        <a
          href={`https://explorer.hiro.so/txid/${txid}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-orange-400 text-xs underline"
        >
          View on Explorer
        </a>
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={handleMint}
        disabled={status === "signing" || status === "pending"}
        className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-gray-700 disabled:text-gray-500 text-black font-black text-lg py-4 rounded-xl transition-colors"
      >
        {status === "signing" ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
            Waiting for signature...
          </span>
        ) : status === "pending" ? (
          "Broadcasting..."
        ) : isUpdate ? (
          "Update Credit Score"
        ) : (
          "Mint Credit NFT"
        )}
      </button>

      {status === "error" && errorMsg && (
        <p className="text-red-400 text-xs mt-2 text-center">{errorMsg}</p>
      )}

      <p className="text-gray-600 text-xs text-center mt-2">
        This will call <code className="font-mono">finalize-score</code> on
        scaffold-scorer and mint your soulbound NFT
      </p>
    </div>
  );
}
