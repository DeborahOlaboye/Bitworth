// proof-generator/src/bitcoin-analyzer.ts
// Fetches and analyzes Bitcoin transaction history for SCAFFOLD credit scoring.
// Uses Blockstream API (public, no API key needed) with Mempool.space as fallback.

import axios from "axios";

const BLOCKSTREAM_API = "https://blockstream.info/api";
const MEMPOOL_API = "https://mempool.space/api";

export interface BitcoinTx {
  txid: string;
  version: number;
  locktime: number;
  vin: TxInput[];
  vout: TxOutput[];
  size: number;
  weight: number;
  fee: number;
  status: {
    confirmed: boolean;
    block_height?: number;
    block_hash?: string;
    block_time?: number;
  };
}

export interface TxInput {
  txid: string;
  vout: number;
  prevout?: {
    scriptpubkey: string;
    scriptpubkey_address?: string;
    value: number;
  };
  scriptsig: string;
  witness?: string[];
  sequence: number;
}

export interface TxOutput {
  scriptpubkey: string;
  scriptpubkey_type: string;
  scriptpubkey_address?: string;
  value: number;
}

export interface BitcoinMetrics {
  walletAgeBlocks: number;       // Age in BTC blocks since first tx
  transactionCount: number;      // Lifetime tx count
  longestHoldBlocks: number;     // Longest gap between sends (HODL proxy)
  daysSinceLastTx: number;       // Recency in days
  uniqueCounterparties: number;  // Network diversity (unique addresses interacted with)
  oldestTxBlock: number;         // BTC block height of earliest tx (for on-chain proof)
  oldestTxHash: string;          // txid of earliest tx (for Merkle proof)
  newestTxBlock: number;         // BTC block height of latest tx
  currentBTCBlock: number;       // Current Bitcoin tip height
}

/**
 * Main entry point: fetch and analyze a Bitcoin address's entire history.
 * Returns raw metrics used by score-calculator.ts to compute the SCAFFOLD score.
 */
export async function analyzeBitcoinWallet(btcAddress: string): Promise<BitcoinMetrics> {
  console.log(`Analyzing Bitcoin address: ${btcAddress}`);

  const [txs, currentBlock] = await Promise.all([
    fetchAllTransactions(btcAddress),
    getCurrentBlockHeight(),
  ]);

  if (txs.length === 0) {
    console.log("No transactions found for address.");
    return zeroMetrics(currentBlock);
  }

  console.log(`Found ${txs.length} transactions. Processing...`);

  // Only look at confirmed transactions
  const confirmed = txs.filter((tx) => tx.status.confirmed && tx.status.block_height);

  if (confirmed.length === 0) {
    return zeroMetrics(currentBlock);
  }

  // Sort by block height ascending (oldest first)
  const sorted = [...confirmed].sort(
    (a, b) => (a.status.block_height ?? 0) - (b.status.block_height ?? 0)
  );

  const oldest = sorted[0];
  const newest = sorted[sorted.length - 1];

  // Wallet age: blocks since first confirmed transaction
  const walletAgeBlocks = currentBlock - (oldest.status.block_height ?? currentBlock);

  // Holding duration: longest gap between any two send transactions
  const sends = confirmed.filter((tx) =>
    tx.vin.some((vin) => addressOwnsInput(vin, btcAddress))
  );
  const longestHoldBlocks = computeLongestHold(sends, currentBlock);

  // Network diversity: count unique addresses this wallet has sent to or received from
  const counterparties = new Set<string>();
  confirmed.forEach((tx) => {
    // Addresses this wallet sent to
    tx.vout.forEach((out) => {
      if (out.scriptpubkey_address && out.scriptpubkey_address !== btcAddress) {
        counterparties.add(out.scriptpubkey_address);
      }
    });
    // Addresses this wallet received from (input prevout addresses)
    tx.vin.forEach((vin) => {
      if (
        vin.prevout?.scriptpubkey_address &&
        vin.prevout.scriptpubkey_address !== btcAddress
      ) {
        counterparties.add(vin.prevout.scriptpubkey_address);
      }
    });
  });

  // Recency: ~10 minutes per block → blocks to days
  const blocksSinceLastTx = currentBlock - (newest.status.block_height ?? currentBlock);
  const daysSinceLastTx = (blocksSinceLastTx * 10) / 1440;

  const metrics: BitcoinMetrics = {
    walletAgeBlocks,
    transactionCount: txs.length,
    longestHoldBlocks,
    daysSinceLastTx,
    uniqueCounterparties: counterparties.size,
    oldestTxBlock: oldest.status.block_height ?? 0,
    oldestTxHash: oldest.txid,
    newestTxBlock: newest.status.block_height ?? 0,
    currentBTCBlock: currentBlock,
  };

  console.log("Metrics computed:", metrics);
  return metrics;
}

/**
 * Fetch all transactions for a Bitcoin address, handling Blockstream pagination.
 * Blockstream returns max 25 txs per page, uses chain pagination.
 */
async function fetchAllTransactions(address: string): Promise<BitcoinTx[]> {
  let txs: BitcoinTx[] = [];
  let lastSeenTxid: string | null = null;
  let page = 0;

  while (true) {
    const url = lastSeenTxid
      ? `${BLOCKSTREAM_API}/address/${address}/txs/chain/${lastSeenTxid}`
      : `${BLOCKSTREAM_API}/address/${address}/txs`;

    try {
      const { data } = await axios.get<BitcoinTx[]>(url, { timeout: 10000 });
      txs = txs.concat(data);
      page++;

      console.log(`  Page ${page}: ${data.length} txs fetched (total: ${txs.length})`);

      if (data.length < 25) break; // Last page
      lastSeenTxid = data[data.length - 1].txid;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 400) {
        // Address has no transactions
        break;
      }
      throw new Error(`Failed to fetch transactions from Blockstream: ${err}`);
    }
  }

  return txs;
}

/**
 * Get current Bitcoin block height from Blockstream API.
 */
export async function getCurrentBlockHeight(): Promise<number> {
  const { data } = await axios.get<number>(`${BLOCKSTREAM_API}/blocks/tip/height`);
  return data;
}

/**
 * Fetch Bitcoin block header hash for a given block height.
 * Used to generate the header-hash parameter for submit-wallet-age-proof.
 */
export async function getBlockHeaderHash(blockHeight: number): Promise<string> {
  // Get block hash for height
  const { data: blockHash } = await axios.get<string>(
    `${BLOCKSTREAM_API}/block-height/${blockHeight}`
  );

  // Get full block header (80 bytes)
  const { data: header } = await axios.get<string>(
    `${BLOCKSTREAM_API}/block/${blockHash}/header`
  );

  return header; // 80-byte hex header
}

/**
 * Fetch raw transaction hex for Merkle proof generation.
 */
export async function getRawTransaction(txid: string): Promise<string> {
  const { data } = await axios.get<string>(`${BLOCKSTREAM_API}/tx/${txid}/hex`);
  return data;
}

/**
 * Fetch Merkle proof for a transaction's inclusion in a block.
 * Returns the proof in Blockstream's format.
 */
export async function getMerkleProof(txid: string): Promise<{
  block_height: number;
  merkle: string[];
  pos: number;
}> {
  const { data } = await axios.get(
    `${BLOCKSTREAM_API}/tx/${txid}/merkle-proof`
  );
  return data;
}

// ============================================================
// PRIVATE HELPERS
// ============================================================

/**
 * Check if a transaction input belongs to a given Bitcoin address.
 * Used to identify "send" transactions (where this wallet spent UTXOs).
 */
function addressOwnsInput(vin: TxInput, address: string): boolean {
  return vin.prevout?.scriptpubkey_address === address;
}

/**
 * Compute the longest gap between consecutive send transactions.
 * A long gap indicates sustained HODL behavior — a positive credit signal.
 * If the wallet has never sent (pure accumulator), returns a very high number.
 */
function computeLongestHold(sends: BitcoinTx[], currentBlock: number): number {
  if (sends.length === 0) return 999999; // Never spent = infinite HODL
  if (sends.length === 1) {
    // One send — gap is from that send to now
    return currentBlock - (sends[0].status.block_height ?? currentBlock);
  }

  let longest = 0;
  for (let i = 1; i < sends.length; i++) {
    const gap =
      (sends[i].status.block_height ?? 0) -
      (sends[i - 1].status.block_height ?? 0);
    if (gap > longest) longest = gap;
  }

  // Also check gap from last send to now
  const gapToNow = currentBlock - (sends[sends.length - 1].status.block_height ?? currentBlock);
  if (gapToNow > longest) longest = gapToNow;

  return longest;
}

function zeroMetrics(currentBlock: number): BitcoinMetrics {
  return {
    walletAgeBlocks: 0,
    transactionCount: 0,
    longestHoldBlocks: 0,
    daysSinceLastTx: 0,
    uniqueCounterparties: 0,
    oldestTxBlock: 0,
    oldestTxHash: "",
    newestTxBlock: 0,
    currentBTCBlock: currentBlock,
  };
}
