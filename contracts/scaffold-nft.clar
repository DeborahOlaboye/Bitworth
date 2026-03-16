;; SCAFFOLD CREDIT NFT - Soulbound, non-transferable credit identity token
;; Implements SIP-009 with transfer disabled.
;; Stores tier and score metadata. Queryable by any DeFi protocol.
;;
;; KEY PROPERTY: This NFT cannot be transferred. It is bound to the
;; identity that earned it. A credit score cannot be sold or moved.

(impl-trait .sip009-nft-trait.nft-trait)

(define-non-fungible-token scaffold-credit-nft uint)

;; Only the scorer contract may mint or update NFTs
(define-constant SCORER-CONTRACT .scaffold-scorer)
(define-constant ERR-NOT-AUTHORIZED  (err u4001))
(define-constant ERR-SOULBOUND       (err u4002))
(define-constant ERR-NOT-FOUND       (err u4003))
(define-constant ERR-INVALID-TIER    (err u4004))

(define-data-var last-token-id uint u0)

;; Full metadata per token
(define-map nft-metadata
  uint
  {
    owner:      principal,
    tier:       uint,
    score:      uint,
    minted-at:  uint,
    updated-at: uint,
    tier-name:  (string-ascii 10),
  }
)

;; Map: owner -> their token ID (one NFT per address)
(define-map owner-token principal uint)

;; ============================================================
;; SOULBOUND TRANSFER - PERMANENTLY DISABLED
;; ============================================================
;; Attempting to transfer returns ERR-SOULBOUND.
;; A credit score is an identity attribute, not a financial instrument.
;; It cannot be bought, sold, or moved.
;;
(define-public (transfer (token-id uint) (sender principal) (recipient principal))
  ERR-SOULBOUND
)

;; ============================================================
;; MINT OR UPDATE
;; ============================================================
;; Called exclusively by scaffold-scorer.clar after score finalization.
;; If the owner already has an NFT, updates its metadata (same token ID).
;; If not, mints a new NFT.
;;
(define-public (mint-or-update-credit-nft (owner principal) (tier uint) (score uint))
  (begin
    (asserts! (is-eq contract-caller SCORER-CONTRACT) ERR-NOT-AUTHORIZED)
    (asserts! (and (>= tier u1) (<= tier u4)) ERR-INVALID-TIER)

    (let (
      (existing-token (map-get? owner-token owner))
    )
      (match existing-token
        token-id
          (begin
            (map-set nft-metadata token-id {
              owner:      owner,
              tier:       tier,
              score:      score,
              minted-at:  (get minted-at (unwrap-panic (map-get? nft-metadata token-id))),
              updated-at: block-height,
              tier-name:  (tier-to-name tier),
            })
            (ok token-id)
          )
        (let (
          (new-id (+ (var-get last-token-id) u1))
        )
          (try! (nft-mint? scaffold-credit-nft new-id owner))
          (var-set last-token-id new-id)
          (map-set nft-metadata new-id {
            owner:      owner,
            tier:       tier,
            score:      score,
            minted-at:  block-height,
            updated-at: block-height,
            tier-name:  (tier-to-name tier),
          })
          (map-set owner-token owner new-id)
          (ok new-id)
        )
      )
    )
  )
)

;; ============================================================
;; READ-ONLY FUNCTIONS
;; ============================================================

;; Primary function DeFi protocols call to check credit tier
(define-read-only (get-credit-tier (owner principal))
  (match (map-get? owner-token owner)
    token-id
      (match (map-get? nft-metadata token-id)
        metadata (some (get tier metadata))
        none
      )
    none
  )
)

(define-read-only (get-credit-data (owner principal))
  (match (map-get? owner-token owner)
    token-id (map-get? nft-metadata token-id)
    none
  )
)

(define-read-only (get-token-id-for-owner (owner principal))
  (map-get? owner-token owner)
)

;; ============================================================
;; SIP-009 REQUIRED FUNCTIONS
;; ============================================================

(define-read-only (get-last-token-id)
  (ok (var-get last-token-id))
)

(define-read-only (get-token-uri (id uint))
  (ok none)
)

(define-read-only (get-owner (id uint))
  (ok (nft-get-owner? scaffold-credit-nft id))
)

;; ============================================================
;; PRIVATE HELPERS
;; ============================================================

(define-private (tier-to-name (tier uint))
  (if (is-eq tier u4) "PLATINUM"
    (if (is-eq tier u3) "GOLD"
      (if (is-eq tier u2) "SILVER"
        "BRONZE"
      )
    )
  )
)
