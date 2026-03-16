;; SCAFFOLD Credit Trait
;; Any DeFi protocol can implement this to read SCAFFOLD credit tiers.
;; Allows composability across the Stacks DeFi ecosystem.
(define-trait scaffold-credit-trait
  (
    ;; Returns the credit tier (1=BRONZE, 2=SILVER, 3=GOLD, 4=PLATINUM) or none
    (get-credit-tier (principal) (response (optional uint) uint))

    ;; Returns the LTV boost in basis points (out of 10000)
    ;; e.g. 800 = 8% additional LTV
    (get-ltv-boost (principal) (response uint uint))
  )
)
