<div align="center">
  <img src="./frontend/public/logo.svg" width="180" alt="BITWORTH Logo" />

  # BITWORTH

  **Bitcoin-Native Credit Scoring Protocol on Stacks**

  *Your Bitcoin history is your credit score.*

  [![Built on Stacks](https://img.shields.io/badge/Built%20on-Stacks-5546ff?style=flat-square)](https://stacks.co)
  [![Bitcoin L1](https://img.shields.io/badge/Reads-Bitcoin%20L1-f7931a?style=flat-square)](https://bitcoin.org)
  [![Clarity](https://img.shields.io/badge/Contracts-Clarity-orange?style=flat-square)](https://clarity-lang.org)
  [![Next.js](https://img.shields.io/badge/Frontend-Next.js%2014-black?style=flat-square)](https://nextjs.org)

</div>

---

## Overview

BITWORTH is the first Bitcoin-native credit scoring system. It reads your on-chain Bitcoin transaction history directly from the Bitcoin L1, computes a deterministic credit score (0–900), permanently records it as a soulbound NFT on your `.btc` identity on Stacks, and unlocks enhanced loan-to-value (LTV) ratios on sBTC borrowing protocols like Zest.

No banks. No KYC. No off-chain data. Your Bitcoin history — your credit.

### What makes BITWORTH unique

- **Bitcoin-native**: Score is derived exclusively from verifiable Bitcoin L1 transaction history.
- **Soulbound identity**: Credit NFT is non-transferable. It follows the wallet, not the market.
- **DeFi-composable**: Any protocol can read your tier via a standard Clarity trait and apply LTV boosts automatically.
- **On-chain proof**: Score data and the block proof are stored on-chain, verifiable by anyone.
- **No oracle dependency**: Bitcoin state is read natively through Stacks' unique Bitcoin awareness — no third-party oracle required.

---

## How It Works

```
Bitcoin L1                Stacks L2                    DeFi Protocols
──────────                ─────────                    ──────────────
BTC address      →    scaffold-scorer.clar     →    scaffold-zest-adapter.clar
  tx history          (computes score,                (reads tier, applies
  UTXO age             stores on-chain,                LTV boost to sBTC
  counterparties        mints soulbound NFT)            loans via Zest)
```

1. **Analyze** — User connects wallet and provides their Bitcoin address. BITWORTH fetches their complete transaction history from Bitcoin L1 via the Blockstream API.
2. **Score** — Six on-chain metrics are computed and weighted into a 0–900 score.
3. **Prove** — The current Bitcoin block height is recorded as the proof anchor.
4. **Mint** — The score, tier, and proof are submitted to `scaffold-scorer.clar` on Stacks, which stores the data and triggers minting a soulbound credit NFT.
5. **Borrow** — DeFi protocols query `scaffold-zest-adapter.clar` for the user's credit tier and apply an automatic LTV boost to their sBTC loan.

---

## Credit Scoring Algorithm

BITWORTH scores Bitcoin wallets across **six independent metrics** for a maximum of **900 points**.

| # | Metric | Max Points | What it measures |
|---|--------|-----------|-----------------|
| 1 | **Wallet Age** | 200 | Bitcoin block height at first ever transaction |
| 2 | **Transaction Volume** | 150 | Lifetime number of transactions (activity signal) |
| 3 | **Holding Duration** | 175 | Longest continuous HODL period in blocks |
| 4 | **Activity Recency** | 125 | Days since the last on-chain transaction |
| 5 | **Network Diversity** | 100 | Number of unique counterparty addresses interacted with |
| 6 | **Stacks Activity** | 150 | Number of STX transactions (ecosystem commitment) |

### Scoring Logic (implemented in `scaffold-scorer.clar`)

```
score = walletAgePts + txVolumePts + holdDurationPts
      + recencyPts + diversityPts + stacksActivityPts

MAX SCORE = 900
```

Scores are **refreshable every 30 days** as on-chain activity accumulates. The `is-score-fresh` function in the contract enforces this cooldown.

---

## Tier System

BITWORTH assigns one of four credit tiers based on total score:

| Tier | Score Range | LTV Boost | Effective LTV | Description |
|------|-------------|-----------|---------------|-------------|
| **BRONZE** | 0 – 449 | +0% | 60% | Base tier. Just getting started. |
| **SILVER** | 450 – 649 | +8% | 68% | Consistent on-chain participant. |
| **GOLD** | 650 – 799 | +15% | 75% | Seasoned Bitcoin holder. |
| **PLATINUM** | 800 – 900 | +22% | 82% | Bitcoin OG. Maximum credit. |

> Base LTV on Zest Protocol sBTC loans without BITWORTH = **60%**.
> With a PLATINUM score, borrowers unlock up to **82% LTV** — 22 percentage points more collateral efficiency.

---

## Architecture

```
scaffold/
├── contracts/                     # Clarity smart contracts (Stacks L2)
│   ├── scaffold-scorer.clar       # Core scoring engine & proof storage
│   ├── scaffold-nft.clar          # Soulbound SIP-009 credit NFT
│   ├── scaffold-zest-adapter.clar # Zest Protocol DeFi integration
│   └── traits/
│       ├── scaffold-credit-trait.clar  # Standard DeFi composability trait
│       └── sip009-nft-trait.clar       # Standard NFT interface
│
├── frontend/                      # Next.js 14 web application
│   ├── app/
│   │   ├── page.tsx               # Landing page
│   │   ├── score/                 # Score analysis & display
│   │   ├── borrow/                # Borrowing power calculator
│   │   ├── mint/                  # NFT minting interface
│   │   ├── leaderboard/           # Top scorers leaderboard
│   │   └── api/analyze/           # Server-side Bitcoin analysis route
│   ├── components/
│   │   ├── ScoreGauge.tsx         # Animated score arc visualizer
│   │   ├── ScoreBreakdown.tsx     # Per-metric breakdown table
│   │   ├── BorrowingPower.tsx     # LTV calculator component
│   │   ├── NFTCard.tsx            # Credit NFT display card
│   │   ├── MintButton.tsx         # Stacks wallet interaction
│   │   └── WalletConnect.tsx      # Wallet connection handler
│   └── lib/
│       ├── types.ts               # Shared TypeScript types
│       ├── stacks.ts              # Stacks contract read/write helpers
│       ├── bitcoin-api.ts         # Blockstream & Mempool API wrappers
│       └── proof-generator.ts     # Client-side proof generation
│
├── proof-generator/               # Node.js proof generation service
│   └── src/
│       ├── bitcoin-analyzer.ts    # Fetches & parses BTC transaction history
│       ├── score-calculator.ts    # Computes 6-metric score
│       ├── proof-builder.ts       # Assembles on-chain proof structure
│       └── clarity-formatter.ts  # Formats proof data for Clarity calls
│
└── tests/                         # Vitest contract test suites
    ├── scaffold-scorer.test.ts
    ├── scaffold-nft.test.ts
    └── scaffold-zest-adapter.test.ts
```

---

## Smart Contracts

### `scaffold-scorer.clar`

The core contract. Receives a Bitcoin transaction proof from the frontend, scores it across six metrics, stores the result on-chain, and triggers NFT minting.

**Key public functions:**

| Function | Description |
|----------|-------------|
| `submit-wallet-age-proof` | Validates and stores the Bitcoin wallet age proof |
| `finalize-score` | Computes final score, stores all data, calls NFT mint |
| `get-score` | Read-only: returns full score data for a principal |
| `get-tier` | Read-only: returns tier number (1–4) for a principal |
| `is-score-fresh` | Read-only: returns true if score is < 30 days old |
| `get-total-scored` | Read-only: returns count of all scored addresses |

**Data stored per address:**
```clarity
{
  raw-score: uint,           ;; 0-900
  tier: uint,                ;; 1-4
  tier-name: (string-ascii 8),
  wallet-age-pts: uint,
  tx-volume-pts: uint,
  hold-duration-pts: uint,
  recency-pts: uint,
  diversity-pts: uint,
  stacks-activity-pts: uint,
  proof-block: uint,         ;; Bitcoin block height at time of scoring
  last-updated: uint         ;; Stacks block height
}
```

---

### `scaffold-nft.clar`

A **soulbound** SIP-009 NFT contract. Implements the full NFT interface but permanently disables transfers — your credit identity cannot be sold or moved.

**Key behaviors:**

- `transfer()` always returns `ERR-SOULBOUND` — tokens cannot move between wallets.
- One token per address. Re-scoring updates the existing token's metadata in-place.
- Only callable by `scaffold-scorer.clar` (principal-gated mint).
- `get-credit-tier()` is the primary function DeFi protocols call for integration.

**Metadata per token:**

| Field | Type | Description |
|-------|------|-------------|
| `owner` | principal | Wallet that owns this NFT |
| `tier` | uint | Credit tier 1–4 |
| `tier-name` | string-ascii | "BRONZE" / "SILVER" / "GOLD" / "PLATINUM" |
| `score` | uint | Raw score 0–900 |
| `minted-at` | uint | Stacks block when first minted |
| `updated-at` | uint | Stacks block of most recent update |

---

### `scaffold-zest-adapter.clar`

Implements `scaffold-credit-trait` for Zest Protocol integration. This is the contract Zest (and any other DeFi protocol) calls to look up a borrower's LTV boost.

**LTV boost values (in basis points, out of 10,000):**

| Tier | Boost (bps) | Effective LTV |
|------|-------------|---------------|
| BRONZE (1) | 0 | 60% |
| SILVER (2) | 800 | 68% |
| GOLD (3) | 1,500 | 75% |
| PLATINUM (4) | 2,200 | 82% |

**Key functions:**

| Function | Returns | Description |
|----------|---------|-------------|
| `get-credit-tier` | `(optional uint)` | Tier 1–4 or none if unscored |
| `get-ltv-boost` | `uint` | Boost in basis points |
| `get-effective-ltv` | `uint` | Base (6000 bps) + boost |
| `get-ltv-summary` | `{base, boost, effective, tier}` | Full breakdown for UI |
| `get-boost-percent` | `uint` | Boost as a whole percentage (0, 8, 15, 22) |

---

### `scaffold-credit-trait.clar`

Standard composability interface any DeFi protocol can implement to read BITWORTH credit data:

```clarity
(define-trait scaffold-credit-trait
  (
    (get-credit-tier (principal) (response (optional uint) uint))
    (get-ltv-boost   (principal) (response uint uint))
  )
)
```

Any protocol that adopts this trait can give preferential terms to BITWORTH-scored wallets without custom integration work.

---

## Frontend Application

Built with **Next.js 14** (App Router), **TypeScript**, and **Tailwind CSS**.

### Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with tier overview, example score, and CTA |
| `/score` | Connect wallet → input BTC address → view computed score |
| `/mint` | View current credit NFT or mint/update it on Stacks |
| `/borrow` | Calculate borrowing power with LTV boost applied |
| `/leaderboard` | Top-scored addresses with tier filter |

### Components

**`ScoreGauge`** — Animated arc gauge that sweeps from 0 to the final score over 1.5 seconds. Displays tier name and color.

**`ScoreBreakdown`** — Table of all six score factors with individual progress bars showing points earned vs. maximum.

**`BorrowingPower`** — Interactive calculator. Input collateral value → see standard LTV vs. BITWORTH-enhanced LTV side by side, with exact extra borrowing power highlighted.

**`NFTCard`** — Visual representation of the soulbound credit NFT. Tier-specific styling with score display and minted block height.

**`MintButton`** — Handles the full Stacks wallet signing flow. Calls `finalize-score` on `scaffold-scorer.clar`. Shows transaction ID with Hiro Explorer link on success.

**`WalletConnect`** — Stacks Connect integration. Retrieves both STX and Bitcoin addresses from the connected wallet. Persists state in localStorage.

### Server API

**`POST /api/analyze`** — The Next.js server-side route that performs Bitcoin address analysis:

1. Fetches complete transaction history from Blockstream API
2. Computes all six score metrics from raw transaction data
3. Records current Bitcoin block height as proof anchor
4. Returns `{ score, proofBlock, btcAddressHash, walletAgeProof, metrics }`

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contracts | [Clarity](https://clarity-lang.org) on [Stacks](https://stacks.co) |
| Contract Testing | [Clarinet](https://github.com/hirosystems/clarinet) + [Vitest](https://vitest.dev) |
| Frontend Framework | [Next.js 14](https://nextjs.org) (App Router) |
| Styling | [Tailwind CSS](https://tailwindcss.com) |
| Wallet Integration | [@stacks/connect](https://www.npmjs.com/package/@stacks/connect) |
| Contract Calls | [@stacks/transactions](https://www.npmjs.com/package/@stacks/transactions) |
| Bitcoin Data | [Blockstream API](https://blockstream.info/api/) |
| Charts / Visualizations | [Recharts](https://recharts.org) |
| Language | TypeScript (frontend + proof-generator) |
| Node Version | 22+ |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) v22+
- [Clarinet](https://docs.hiro.so/clarinet/getting-started) (for contract dev)
- A [Leather](https://leather.io) or [Xverse](https://www.xverse.app) wallet (for testing mint flow)

### Installation

```bash
# Clone the repository
git clone <repo-url> bitworth
cd bitworth

# Install contract dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### Local Development

**Start the frontend:**

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Start Clarinet devnet (for contract development):**

```bash
clarinet devnet start
```

**Run contract tests:**

```bash
npm test
# or
npx vitest run
```

### Environment

No environment variables are required for development. The frontend calls the public Blockstream API for Bitcoin data and uses Stacks mainnet/testnet depending on the connected wallet's network.

---

## Running Tests

Tests are written with Vitest and run against a Clarinet simnet (local Stacks simulation environment).

```bash
# Run all tests
npm test

# Run a specific test file
npx vitest run tests/scaffold-scorer.test.ts

# Run in watch mode
npx vitest
```

### Test coverage

| Contract | Test File | Coverage |
|----------|-----------|---------|
| scaffold-scorer | `tests/scaffold-scorer.test.ts` | Proof submission, scoring, tier assignment, freshness |
| scaffold-nft | `tests/scaffold-nft.test.ts` | Mint, update, soulbound enforcement, metadata |
| scaffold-zest-adapter | `tests/scaffold-zest-adapter.test.ts` | LTV calculations, tier reads, edge cases |

---

## Deployment

### Testnet

1. Update `settings/Testnet.toml` with your deployer address.
2. Deploy contracts via Clarinet:
   ```bash
   clarinet deployments apply --testnet
   ```
3. Update contract addresses in `frontend/lib/stacks.ts`.

### Mainnet

1. Update `settings/Mainnet.toml` with your mainnet deployer key.
2. Deploy in order (trait dependencies first):
   ```bash
   # Deploy in this order:
   # 1. sip009-nft-trait.clar
   # 2. scaffold-credit-trait.clar
   # 3. scaffold-nft.clar
   # 4. scaffold-scorer.clar
   # 5. scaffold-zest-adapter.clar
   clarinet deployments apply --mainnet
   ```
3. Build and deploy the frontend:
   ```bash
   cd frontend
   npm run build
   npm run start
   ```

---

## API Reference

### `GET /api/analyze?address=<btcAddress>`

Analyzes a Bitcoin address and returns a computed score.

**Request:**
```
GET /api/analyze?address=bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
```

**Response:**
```json
{
  "score": {
    "walletAgePts": 180,
    "txVolumePts": 120,
    "holdDurationPts": 140,
    "recencyPts": 90,
    "diversityPts": 75,
    "stacksActivityPts": 137,
    "total": 742,
    "tier": "SILVER",
    "tierNum": 2
  },
  "proofBlock": 840021,
  "btcAddressHash": "0xabc123...",
  "walletAgeProof": {
    "txBlock": 620000,
    "headerHashHex": "0x...",
    "btcAddressHash": "0x..."
  },
  "metrics": {
    "walletAgeBlocks": 220021,
    "transactionCount": 47,
    "longestHoldBlocks": 52000,
    "daysSinceLastTx": 12,
    "uniqueCounterparties": 31,
    "oldestTxBlock": 620000,
    "currentBTCBlock": 840021
  }
}
```

---

## DeFi Integration

Any Stacks protocol can integrate BITWORTH credit tiers using the `scaffold-credit-trait`:

```clarity
;; In your lending contract:
(use-trait credit-trait .scaffold-credit-trait.scaffold-credit-trait)

(define-public (get-user-ltv (user principal) (credit-contract <credit-trait>))
  (let ((boost (unwrap-panic (contract-call? credit-contract get-ltv-boost user))))
    (ok (+ BASE-LTV boost))  ;; e.g., 6000 + 2200 = 8200 bps = 82%
  )
)
```

This keeps the integration permissionless and future-proof. If BITWORTH updates its scoring model, DeFi protocols don't need to change their contracts.

---

**Why only Stacks can do this:**

Stacks is the only Layer 2 with native Bitcoin state awareness. Its Clarity smart contracts can reference Bitcoin block headers, transaction hashes, and UTXO data directly — without any oracle. This is what makes a truly Bitcoin-native credit system possible. On any other chain, this would require a trusted data bridge, defeating the trustlessness of the design.

---

## License

MIT — see [LICENSE](./LICENSE)

---

<div align="center">
  <sub>Built on Bitcoin. Powered by Stacks. Scored on-chain.</sub>
</div>
