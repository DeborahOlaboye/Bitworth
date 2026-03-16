#!/usr/bin/env ts-node
// proof-generator/src/index.ts
// CLI entry point for the SCAFFOLD proof generator.
//
// Usage:
//   ts-node src/index.ts analyze --address bc1q...
//   ts-node src/index.ts analyze --address bc1q... --stacks-address SP...
//
// Fetches Bitcoin transaction history, computes the SCAFFOLD credit score,
// and prints the breakdown + Clarity call arguments.

import { Command } from "commander";
import { analyzeBitcoinWallet } from "./bitcoin-analyzer";
import { calculateScore, validateBreakdown } from "./score-calculator";
import { buildWalletAgeProof, computeAddressHash160 } from "./proof-builder";
import { formatFinalizeScoreArgs, printScoreSummary } from "./clarity-formatter";
import axios from "axios";

const HIRO_API = "https://api.hiro.so";

const program = new Command();

program
  .name("scaffold-proof-generator")
  .description("Generate Bitcoin credit score proofs for SCAFFOLD")
  .version("1.0.0");

program
  .command("analyze")
  .description("Analyze a Bitcoin address and compute its SCAFFOLD credit score")
  .requiredOption("--address <btcAddress>", "Bitcoin address to analyze")
  .option("--stacks-address <stacksAddress>", "Linked Stacks address (for Stacks activity score)")
  .option("--network <network>", "testnet or mainnet", "mainnet")
  .action(async (options) => {
    const { address, stacksAddress, network } = options;

    try {
      console.log("═══════════════════════════════════════");
      console.log("  SCAFFOLD Proof Generator");
      console.log("═══════════════════════════════════════\n");

      // Step 1: Fetch Bitcoin metrics
      console.log("Step 1: Fetching Bitcoin transaction history...");
      const metrics = await analyzeBitcoinWallet(address);

      if (metrics.transactionCount === 0) {
        console.error("No transactions found for this Bitcoin address.");
        process.exit(1);
      }

      // Step 2: Fetch Stacks activity (if address provided)
      let stacksTxCount = 0;
      if (stacksAddress) {
        console.log("\nStep 2: Fetching Stacks transaction count...");
        stacksTxCount = await getStacksTxCount(stacksAddress);
        console.log(`  Found ${stacksTxCount} Stacks transactions`);
      } else {
        console.log("\nStep 2: No Stacks address provided — Stacks activity score = 0");
      }

      // Step 3: Compute score
      console.log("\nStep 3: Computing credit score...");
      const breakdown = calculateScore(metrics, stacksTxCount);
      validateBreakdown(breakdown);

      // Step 4: Build wallet age proof
      console.log("\nStep 4: Building wallet age proof...");
      const btcAddressHash = computeAddressHash160(address);
      const walletAgeProof = await buildWalletAgeProof(metrics.oldestTxBlock, btcAddressHash);

      // Step 5: Format Clarity args
      const proofBlock = metrics.currentBTCBlock - 1;
      const clarityArgs = formatFinalizeScoreArgs(breakdown, proofBlock, btcAddressHash);

      // Print results
      printScoreSummary(breakdown, address);

      console.log("CLARITY CALL ARGUMENTS:");
      console.log("  wallet-age-pts:       ", breakdown.walletAgePts);
      console.log("  tx-volume-pts:        ", breakdown.txVolumePts);
      console.log("  hold-duration-pts:    ", breakdown.holdDurationPts);
      console.log("  recency-pts:          ", breakdown.recencyPts);
      console.log("  diversity-pts:        ", breakdown.diversityPts);
      console.log("  stacks-activity-pts:  ", breakdown.stacksActivityPts);
      console.log("  proof-block:          ", proofBlock);
      console.log("  btc-address-hash:     ", `0x${btcAddressHash}`);

      console.log("\nWALLET AGE PROOF:");
      console.log("  tx-block:             ", walletAgeProof.txBlock);
      console.log("  header-hash:          ", `0x${walletAgeProof.headerHashHex}`);
      console.log("  btc-address-hash:     ", `0x${walletAgeProof.btcAddressHash}`);

      // Output JSON for programmatic use
      const output = {
        score: breakdown,
        metrics,
        walletAgeProof,
        proofBlock,
        btcAddressHash,
      };

      console.log("\nJSON Output:");
      console.log(JSON.stringify(output, null, 2));
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
      process.exit(1);
    }
  });

program.parse(process.argv);

// ============================================================
// HELPERS
// ============================================================

async function getStacksTxCount(stacksAddress: string): Promise<number> {
  try {
    const { data } = await axios.get(
      `${HIRO_API}/extended/v1/address/${stacksAddress}/transactions?limit=1`
    );
    return data.total ?? 0;
  } catch {
    console.warn("  Could not fetch Stacks tx count — defaulting to 0");
    return 0;
  }
}
