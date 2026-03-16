// proof-generator/src/proof-builder.ts
// Generates cryptographic Merkle inclusion proofs for Bitcoin transactions.
// These proofs are submitted to clarity-bitcoin-lib-v7 on Stacks to verify
// that a transaction was actually included in a specific Bitcoin block.
//
// Format matches clarity-bitcoin-lib-v7's was-tx-mined-compact function:
// { block: { header: (buff 80), height: uint }, tx: (buff 1024), proof: { tx-index: uint, hashes: (list 12 (buff 32)), tree-depth: uint } }

import { getMerkleProof, getRawTransaction, getBlockHeaderHash } from "./bitcoin-analyzer";

export interface MerkleProofData {
  blockHeight: number;
  blockHeaderHex: string;   // 80-byte block header in hex
  rawTxHex: string;         // Raw serialized transaction in hex
  txIndex: number;          // Position of tx in block
  merklePath: string[];     // Array of 32-byte hashes (hex) forming the path
  treeDepth: number;        // Depth of the Merkle tree
}

export interface WalletAgeProofParams {
  txBlock: number;          // Bitcoin block height of oldest tx
  headerHashHex: string;    // 32-byte header hash (double SHA256 of block header)
  btcAddressHash: string;   // Hash160 (20 bytes) of Bitcoin address
}

/**
 * Build a complete Merkle inclusion proof for a transaction.
 * This is the core cryptographic proof that a specific tx was mined in a specific block.
 *
 * @param txid — Bitcoin transaction ID to prove
 * @returns MerkleProofData ready to be formatted as Clarity arguments
 */
export async function buildMerkleProof(txid: string): Promise<MerkleProofData> {
  console.log(`Building Merkle proof for tx: ${txid}`);

  // Fetch in parallel
  const [merkleProof, rawTx] = await Promise.all([
    getMerkleProof(txid),
    getRawTransaction(txid),
  ]);

  const blockHeight = merkleProof.block_height;
  const blockHeaderHex = await getBlockHeaderHash(blockHeight);

  // Extract the 32-byte block hash from the 80-byte header
  // Block hash = double SHA256 of the 80-byte header, reversed (little-endian)
  const headerBytes = Buffer.from(blockHeaderHex, "hex");
  if (headerBytes.length !== 80) {
    throw new Error(`Expected 80-byte block header, got ${headerBytes.length} bytes`);
  }

  // Compute block header hash (the 32-byte hash used in get-burn-block-info?)
  const crypto = await import("crypto");
  const hash1 = crypto.createHash("sha256").update(headerBytes).digest();
  const blockHashBytes = crypto.createHash("sha256").update(hash1).digest();
  // Bitcoin uses little-endian byte order for display, but Clarity uses big-endian
  const blockHashHex = blockHashBytes.reverse().toString("hex");

  // Compute tree depth from merkle path length
  const treeDepth = merkleProof.merkle.length;

  const proof: MerkleProofData = {
    blockHeight,
    blockHeaderHex,
    rawTxHex: rawTx,
    txIndex: merkleProof.pos,
    merklePath: merkleProof.merkle,
    treeDepth,
  };

  console.log(`Merkle proof built:`, {
    blockHeight,
    txIndex: merkleProof.pos,
    treeDepth,
    pathLength: merkleProof.merkle.length,
  });

  return proof;
}

/**
 * Build the wallet age proof parameters for submit-wallet-age-proof.
 * Returns the block height, header hash, and BTC address hash for on-chain verification.
 *
 * @param oldestTxBlock — Bitcoin block height of the oldest known tx
 * @param btcAddress — Bitcoin address in any format (P2PKH, P2SH, Bech32)
 */
export async function buildWalletAgeProof(
  oldestTxBlock: number,
  btcAddressHash160: string  // Pre-computed Hash160 (20 bytes hex) of the Bitcoin address
): Promise<WalletAgeProofParams> {
  console.log(`Building wallet age proof for block ${oldestTxBlock}`);

  const blockHeaderHex = await getBlockHeaderHash(oldestTxBlock);
  const headerBytes = Buffer.from(blockHeaderHex, "hex");

  // Compute the 32-byte block header hash (what get-burn-block-info? returns for header-hash)
  const crypto = await import("crypto");
  const hash1 = crypto.createHash("sha256").update(headerBytes).digest();
  const blockHashBytes = crypto.createHash("sha256").update(hash1).digest();

  // Note: Clarity's get-burn-block-info? returns the hash in big-endian (not reversed)
  // but the Bitcoin block header hash is little-endian when displayed
  // We return the raw bytes without reversal for Clarity compatibility
  const headerHashHex = blockHashBytes.toString("hex");

  return {
    txBlock: oldestTxBlock,
    headerHashHex,
    btcAddressHash: btcAddressHash160,
  };
}

/**
 * Compute Hash160 (RIPEMD160(SHA256(pubkey))) of a Bitcoin address's public key.
 * This is the 20-byte identifier stored in the SCAFFOLD credit score.
 *
 * For bech32 addresses, parses the witness program (which IS the Hash160 for P2WPKH).
 * For legacy/P2SH addresses, decodes the base58check and extracts the hash.
 */
export function computeAddressHash160(btcAddress: string): string {
  // For P2WPKH (bc1q...) native segwit: witness program = Hash160 directly
  if (btcAddress.startsWith("bc1q") || btcAddress.startsWith("tb1q")) {
    // Bech32: decode and extract 20-byte witness program
    const decoded = decodeBech32(btcAddress);
    return decoded;
  }

  // For legacy P2PKH (1...) or P2SH (3...): base58check decode, skip 1-byte version
  const decoded = decodeBase58Check(btcAddress);
  return decoded.slice(2, 42); // Skip 1-byte version prefix (2 hex chars)
}

// ============================================================
// ENCODING HELPERS
// ============================================================

/**
 * Minimal bech32 decoder to extract the witness program.
 * For P2WPKH, the witness program is the 20-byte Hash160 directly.
 */
function decodeBech32(address: string): string {
  const CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
  const lowerAddr = address.toLowerCase();

  const separatorPos = lowerAddr.lastIndexOf("1");
  const data = lowerAddr
    .slice(separatorPos + 1, -6) // Remove HRP, separator, 6-char checksum
    .split("")
    .map((c) => CHARSET.indexOf(c));

  // Convert from 5-bit groups to 8-bit bytes, skip witness version byte
  const bytes: number[] = [];
  let acc = 0;
  let bits = 0;

  for (const value of data.slice(1)) {
    acc = (acc << 5) | value;
    bits += 5;
    if (bits >= 8) {
      bytes.push((acc >> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes).toString("hex");
}

/**
 * Minimal base58check decoder.
 */
function decodeBase58Check(address: string): string {
  const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let num = BigInt(0);

  for (const char of address) {
    const index = ALPHABET.indexOf(char);
    if (index === -1) throw new Error(`Invalid base58 character: ${char}`);
    num = num * BigInt(58) + BigInt(index);
  }

  const hex = num.toString(16).padStart(50, "0");
  return hex.slice(0, 42); // 21 bytes = version (1) + hash160 (20)
}
