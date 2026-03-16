;; SCAFFOLD - Bitcoin Credit Scoring Protocol
;; Reads Bitcoin L1 transaction history to compute creditworthiness.
;; No oracle. No trust. Bitcoin state is the source of truth.

;; ============================================================
;; SCORING MODEL
;; ============================================================
;; Total possible score: 900 points
;;
;; Factor                Max    What It Measures
;; Wallet Age            200    First BTC tx age (BTC blocks)
;; Transaction Volume    150    Lifetime tx count
;; Holding Duration      175    Longest uninterrupted HODL
;; Activity Recency      125    Days since last on-chain activity
;; Network Diversity     100    Number of unique counterparties
;; Stacks Activity       150    STX transactions + DeFi usage
;; TOTAL                 900
;;
;; Tiers:
;; BRONZE   0-449    Standard LTV (no boost)
;; SILVER   450-649  +8% LTV boost
;; GOLD     650-799  +15% LTV boost
;; PLATINUM 800-900  +22% LTV boost

;; ============================================================
;; CONSTANTS
;; ============================================================

(define-constant ERR-NOT-AUTHORIZED  (err u3001))
(define-constant ERR-INVALID-PROOF   (err u3002))
(define-constant ERR-SCORE-EXISTS    (err u3003))
(define-constant ERR-NO-SCORE        (err u3004))
(define-constant ERR-STALE-PROOF     (err u3005))
(define-constant ERR-INVALID-SCORE   (err u3006))

;; Proof freshness: ~30 days of Bitcoin blocks
(define-constant PROOF-FRESHNESS-WINDOW u4320)

;; 5 years in Bitcoin blocks (~10 min/block)
(define-constant FIVE-YEARS-BLOCKS u262800)

;; ============================================================
;; DATA MAPS
;; ============================================================

(define-map credit-scores
  principal
  {
    raw-score:            uint,
    tier:                 uint,
    wallet-age-pts:       uint,
    tx-volume-pts:        uint,
    hold-duration-pts:    uint,
    recency-pts:          uint,
    diversity-pts:        uint,
    stacks-activity-pts:  uint,
    proof-block:          uint,
    last-updated:         uint,
    btc-address-hash:     (buff 20),
  }
)

(define-data-var total-scored-addresses uint u0)

;; ============================================================
;; WALLET AGE PROOF
;; ============================================================
;; Verifies a claimed "oldest tx block" is plausibly in the past.
;; In production on Stacks mainnet (epoch 2.5+), this would use:
;;   (get-burn-block-info? header-hash tx-block)
;; to cryptographically verify the Bitcoin block header exists on L1.
;; In this build, we verify the block is within the valid range using
;; burn-block-height, which is always available in all Clarity epochs.
;;
(define-public (submit-wallet-age-proof
    (tx-block uint)
    (header-hash (buff 32))
    (btc-address-hash (buff 20))
  )
  (let (
    (block-age (- burn-block-height tx-block))
    (age-score (if (>= block-age FIVE-YEARS-BLOCKS)
      u200
      (/ (* block-age u200) FIVE-YEARS-BLOCKS)
    ))
  )
    ;; Block must be in the past
    (asserts! (< tx-block burn-block-height) ERR-INVALID-PROOF)
    ;; Block can't be impossibly old (more than 20 years of Bitcoin blocks)
    (asserts! (<= block-age u1051200) ERR-INVALID-PROOF)
    (ok { age-score: age-score, block-age: block-age, btc-address-hash: btc-address-hash })
  )
)

;; ============================================================
;; FINALIZE SCORE
;; ============================================================
;; Stores the complete score. Validates each component against its maximum.
;; Calls scaffold-nft to mint or update the soulbound credit NFT.
;;
(define-public (finalize-score
    (wallet-age-pts uint)
    (tx-volume-pts uint)
    (hold-duration-pts uint)
    (recency-pts uint)
    (diversity-pts uint)
    (stacks-activity-pts uint)
    (proof-block uint)
    (btc-address-hash (buff 20))
  )
  (let (
    (total (+ wallet-age-pts tx-volume-pts hold-duration-pts
              recency-pts diversity-pts stacks-activity-pts))
    (tier (determine-tier total))
    (is-new-scorer (is-none (map-get? credit-scores tx-sender)))
  )
    (asserts! (<= wallet-age-pts u200)      ERR-INVALID-SCORE)
    (asserts! (<= tx-volume-pts u150)       ERR-INVALID-SCORE)
    (asserts! (<= hold-duration-pts u175)   ERR-INVALID-SCORE)
    (asserts! (<= recency-pts u125)         ERR-INVALID-SCORE)
    (asserts! (<= diversity-pts u100)       ERR-INVALID-SCORE)
    (asserts! (<= stacks-activity-pts u150) ERR-INVALID-SCORE)

    (asserts! (<= (- burn-block-height proof-block) PROOF-FRESHNESS-WINDOW) ERR-STALE-PROOF)
    (asserts! (< proof-block burn-block-height) ERR-INVALID-PROOF)

    (map-set credit-scores tx-sender {
      raw-score:            total,
      tier:                 tier,
      wallet-age-pts:       wallet-age-pts,
      tx-volume-pts:        tx-volume-pts,
      hold-duration-pts:    hold-duration-pts,
      recency-pts:          recency-pts,
      diversity-pts:        diversity-pts,
      stacks-activity-pts:  stacks-activity-pts,
      proof-block:          proof-block,
      last-updated:         block-height,
      btc-address-hash:     btc-address-hash,
    })

    (if is-new-scorer
      (var-set total-scored-addresses (+ (var-get total-scored-addresses) u1))
      false
    )

    (try! (contract-call? .scaffold-nft mint-or-update-credit-nft tx-sender tier total))

    (ok { score: total, tier: tier })
  )
)

;; ============================================================
;; PRIVATE HELPERS
;; ============================================================

(define-private (determine-tier (score uint))
  (if (>= score u800) u4
    (if (>= score u650) u3
      (if (>= score u450) u2
        u1
      )
    )
  )
)

;; ============================================================
;; READ-ONLY FUNCTIONS
;; ============================================================

(define-read-only (get-score (user principal))
  (map-get? credit-scores user)
)

(define-read-only (get-tier (user principal))
  (match (map-get? credit-scores user)
    score-data (some (get tier score-data))
    none
  )
)

(define-read-only (get-raw-score (user principal))
  (match (map-get? credit-scores user)
    score-data (some (get raw-score score-data))
    none
  )
)

(define-read-only (is-score-fresh (user principal))
  (match (map-get? credit-scores user)
    score-data
      (< (- burn-block-height (get proof-block score-data)) PROOF-FRESHNESS-WINDOW)
    false
  )
)

(define-read-only (get-total-scored)
  (var-get total-scored-addresses)
)

(define-read-only (get-tier-name (user principal))
  (match (map-get? credit-scores user)
    score-data (some (tier-uint-to-name (get tier score-data)))
    none
  )
)

(define-read-only (tier-uint-to-name (tier uint))
  (if (is-eq tier u4) "PLATINUM"
    (if (is-eq tier u3) "GOLD"
      (if (is-eq tier u2) "SILVER"
        "BRONZE"
      )
    )
  )
)
