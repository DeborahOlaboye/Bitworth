;; SCAFFOLD -> ZEST PROTOCOL ADAPTER
;; Implements scaffold-credit-trait so any DeFi protocol can integrate SCAFFOLD.
;; Allows Zest Protocol (and others) to query credit tiers and apply LTV boosts.
;;
;; LTV boosts in basis points (out of 10000):
;; BRONZE   = 0 bps      (standard 60% LTV - no boost)
;; SILVER   = 800 bps    (60% + 8%  = 68% LTV)
;; GOLD     = 1500 bps   (60% + 15% = 75% LTV)
;; PLATINUM = 2200 bps   (60% + 22% = 82% LTV)

(impl-trait .scaffold-credit-trait.scaffold-credit-trait)

(define-constant BASE-LTV-BPS u6000)

;; ============================================================
;; CREDIT TRAIT IMPLEMENTATION
;; ============================================================

(define-read-only (get-credit-tier (user principal))
  (ok (contract-call? .scaffold-nft get-credit-tier user))
)

(define-read-only (get-ltv-boost (user principal))
  (let (
    (tier (contract-call? .scaffold-nft get-credit-tier user))
  )
    (match tier
      tier-value
        (ok (if (is-eq tier-value u4) u2200
          (if (is-eq tier-value u3) u1500
            (if (is-eq tier-value u2) u800
              u0
            )
          )
        ))
      (ok u0)
    )
  )
)

;; ============================================================
;; ADDITIONAL HELPERS
;; ============================================================

;; Returns effective LTV in basis points (base + boost)
;; Example: GOLD -> 6000 + 1500 = 7500 bps = 75% LTV
(define-read-only (get-effective-ltv (user principal))
  (let (
    (boost (unwrap-panic (get-ltv-boost user)))
  )
    (ok (+ BASE-LTV-BPS boost))
  )
)

;; Returns { base-ltv, boost, effective-ltv, tier } for frontend display
(define-read-only (get-ltv-summary (user principal))
  (let (
    (boost (unwrap-panic (get-ltv-boost user)))
    (tier  (contract-call? .scaffold-nft get-credit-tier user))
  )
    (ok {
      base-ltv:       BASE-LTV-BPS,
      boost:          boost,
      effective-ltv:  (+ BASE-LTV-BPS boost),
      tier:           tier,
    })
  )
)

;; Returns boost as a plain percentage for UI display (8, 15, or 22)
(define-read-only (get-boost-percent (user principal))
  (let (
    (tier (contract-call? .scaffold-nft get-credit-tier user))
  )
    (match tier
      tier-value
        (ok (if (is-eq tier-value u4) u22
          (if (is-eq tier-value u3) u15
            (if (is-eq tier-value u2) u8
              u0
            )
          )
        ))
      (ok u0)
    )
  )
)
