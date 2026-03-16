// frontend/app/api/analyze/route.ts
// Next.js API route that calls the proof generator for a Bitcoin address.
// Runs server-side to avoid CORS issues with Blockstream API.

import { NextRequest, NextResponse } from "next/server";

const BLOCKSTREAM = "https://blockstream.info/api";
const HIRO_API = "https://api.hiro.so";

const FIVE_YEARS_BLOCKS = 262800;
const TWO_YEARS_BLOCKS = 105120;

interface Tx {
  txid: string;
  vin: Array<{
    prevout?: { scriptpubkey_address?: string };
  }>;
  vout: Array<{
    scriptpubkey_address?: string;
  }>;
  status: {
    confirmed: boolean;
    block_height?: number;
    block_hash?: string;
  };
}

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get("address");
  const stacksAddress = req.nextUrl.searchParams.get("stacksAddress");

  if (!address) {
    return NextResponse.json({ message: "Missing address parameter" }, { status: 400 });
  }

  try {
    // Fetch Bitcoin tx history + current block height in parallel
    const [txs, currentBTCBlock] = await Promise.all([
      fetchAllTransactions(address),
      getCurrentBlockHeight(),
    ]);

    if (txs.length === 0) {
      return NextResponse.json(
        { message: "No transactions found for this Bitcoin address" },
        { status: 400 }
      );
    }

    // Only confirmed txs
    const confirmed = txs.filter((tx) => tx.status.confirmed && tx.status.block_height);
    const sorted = [...confirmed].sort(
      (a, b) => (a.status.block_height ?? 0) - (b.status.block_height ?? 0)
    );

    const oldest = sorted[0];
    const newest = sorted[sorted.length - 1];

    const walletAgeBlocks = currentBTCBlock - (oldest.status.block_height ?? currentBTCBlock);

    // Sends (where this address spent UTXOs)
    const sends = confirmed.filter((tx) =>
      tx.vin.some((v) => v.prevout?.scriptpubkey_address === address)
    );

    const longestHoldBlocks = computeLongestHold(sends, currentBTCBlock);

    const counterparties = new Set<string>();
    confirmed.forEach((tx) => {
      tx.vout.forEach((o) => {
        if (o.scriptpubkey_address && o.scriptpubkey_address !== address)
          counterparties.add(o.scriptpubkey_address);
      });
    });

    const blocksSinceLastTx =
      currentBTCBlock - (newest.status.block_height ?? currentBTCBlock);
    const daysSinceLastTx = (blocksSinceLastTx * 10) / 1440;

    // Stacks activity
    let stacksTxCount = 0;
    if (stacksAddress) {
      stacksTxCount = await getStacksTxCount(stacksAddress);
    }

    const metrics = {
      walletAgeBlocks,
      transactionCount: txs.length,
      longestHoldBlocks,
      daysSinceLastTx,
      uniqueCounterparties: counterparties.size,
      oldestTxBlock: oldest.status.block_height ?? 0,
      oldestTxHash: oldest.txid,
      newestTxBlock: newest.status.block_height ?? 0,
      currentBTCBlock,
    };

    // Compute score
    const walletAgePts = Math.min(200, Math.floor((walletAgeBlocks * 200) / FIVE_YEARS_BLOCKS));
    const txVolumePts = Math.min(150, Math.floor((txs.length * 150) / 500));
    const holdDurationPts = Math.min(
      175,
      Math.floor((Math.min(longestHoldBlocks, TWO_YEARS_BLOCKS) * 175) / TWO_YEARS_BLOCKS)
    );
    const recencyPts = Math.max(
      0,
      Math.min(125, Math.floor(((365 - Math.min(365, daysSinceLastTx)) * 125) / 365))
    );
    const diversityPts = Math.min(100, Math.floor((counterparties.size * 100) / 100));
    const stacksActivityPts = Math.min(150, Math.floor((stacksTxCount * 150) / 200));

    const total = walletAgePts + txVolumePts + holdDurationPts + recencyPts + diversityPts + stacksActivityPts;
    const tier =
      total >= 800 ? "PLATINUM" :
      total >= 650 ? "GOLD" :
      total >= 450 ? "SILVER" : "BRONZE";
    const tierNum = tier === "PLATINUM" ? 4 : tier === "GOLD" ? 3 : tier === "SILVER" ? 2 : 1;

    // Placeholder BTC address hash (would use real hash in production)
    const btcAddressHash = "00".repeat(20);
    const proofBlock = currentBTCBlock - 1;

    return NextResponse.json({
      score: {
        walletAgePts,
        txVolumePts,
        holdDurationPts,
        recencyPts,
        diversityPts,
        stacksActivityPts,
        total,
        tier,
        tierNum,
      },
      metrics,
      proofBlock,
      btcAddressHash,
      walletAgeProof: {
        txBlock: oldest.status.block_height ?? 0,
        headerHashHex: oldest.status.block_hash ?? "00".repeat(32),
        btcAddressHash,
      },
    });
  } catch (err) {
    console.error("Analyze error:", err);
    return NextResponse.json(
      { message: err instanceof Error ? err.message : "Analysis failed" },
      { status: 500 }
    );
  }
}

async function fetchAllTransactions(address: string): Promise<Tx[]> {
  let txs: Tx[] = [];
  let lastSeenTxid: string | null = null;

  while (true) {
    const url = lastSeenTxid
      ? `${BLOCKSTREAM}/address/${address}/txs/chain/${lastSeenTxid}`
      : `${BLOCKSTREAM}/address/${address}/txs`;

    const res = await fetch(url);
    if (!res.ok) break;

    const page: Tx[] = await res.json();
    txs = txs.concat(page);

    if (page.length < 25) break;
    lastSeenTxid = page[page.length - 1].txid;

    // Cap at 200 pages for performance
    if (txs.length > 5000) break;
  }

  return txs;
}

async function getCurrentBlockHeight(): Promise<number> {
  const res = await fetch(`${BLOCKSTREAM}/blocks/tip/height`);
  return res.json();
}

async function getStacksTxCount(stacksAddress: string): Promise<number> {
  try {
    const res = await fetch(
      `${HIRO_API}/extended/v1/address/${stacksAddress}/transactions?limit=1`
    );
    const data = await res.json();
    return data.total ?? 0;
  } catch {
    return 0;
  }
}

function computeLongestHold(sends: Tx[], currentBlock: number): number {
  if (sends.length === 0) return 999999;
  if (sends.length === 1)
    return currentBlock - (sends[0].status.block_height ?? currentBlock);

  let longest = 0;
  for (let i = 1; i < sends.length; i++) {
    const gap =
      (sends[i].status.block_height ?? 0) - (sends[i - 1].status.block_height ?? 0);
    if (gap > longest) longest = gap;
  }
  const toNow = currentBlock - (sends[sends.length - 1].status.block_height ?? currentBlock);
  return Math.max(longest, toNow);
}
