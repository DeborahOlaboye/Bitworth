import { describe, it, expect } from "vitest";
import { Cl } from "@stacks/transactions";

declare const simnet: any;

const accounts = simnet.getAccounts();
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;
// wallet_8 is used as the "never scored" wallet
const unscored = accounts.get("wallet_8")!;

// Helper: set a specific total score for a wallet via finalize-score
// (mints NFT as side effect via scaffold-scorer -> scaffold-nft)
function mintViaScorer(wallet: string, walletAge: number, txVol: number, holdDur: number, recency: number, diversity: number, stacks: number) {
  simnet.mineEmptyBurnBlocks(10);
  const proofBlock = simnet.burnBlockHeight - 1;
  return simnet.callPublicFn(
    "scaffold-scorer", "finalize-score",
    [
      Cl.uint(walletAge), Cl.uint(txVol), Cl.uint(holdDur),
      Cl.uint(recency),   Cl.uint(diversity), Cl.uint(stacks),
      Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
    ],
    wallet
  );
}

// SILVER: 100+100+100+80+70+50 = 500
const SILVER_ARGS = [100, 100, 100, 80, 70, 50] as const;
// GOLD: 200+150+150+100+80+50 = 730
const GOLD_ARGS = [200, 150, 150, 100, 80, 50] as const;

describe("scaffold-nft -- soulbound credit NFT", () => {
  describe("transfer -- SOULBOUND ENFORCEMENT (most critical)", () => {
    it("transfer always returns ERR-SOULBOUND (4002) regardless of caller", () => {
      const result = simnet.callPublicFn(
        "scaffold-nft", "transfer",
        [Cl.uint(1), Cl.principal(wallet1), Cl.principal(wallet2)],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(4002));
    });

    it("transfer fails when called by the recipient", () => {
      const result = simnet.callPublicFn(
        "scaffold-nft", "transfer",
        [Cl.uint(1), Cl.principal(wallet1), Cl.principal(wallet2)],
        wallet2
      );
      expect(result.result).toBeErr(Cl.uint(4002));
    });

    it("transfer fails for token that was never minted", () => {
      const result = simnet.callPublicFn(
        "scaffold-nft", "transfer",
        [Cl.uint(9999), Cl.principal(wallet1), Cl.principal(wallet2)],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(4002));
    });
  });

  describe("mint-or-update-credit-nft -- authorization", () => {
    it("rejects direct call from non-scorer address with ERR-NOT-AUTHORIZED (4001)", () => {
      const result = simnet.callPublicFn(
        "scaffold-nft", "mint-or-update-credit-nft",
        [Cl.principal(wallet1), Cl.uint(2), Cl.uint(620)],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(4001));
    });

    it("rejects call from wallet_2 directly", () => {
      const result = simnet.callPublicFn(
        "scaffold-nft", "mint-or-update-credit-nft",
        [Cl.principal(wallet2), Cl.uint(3), Cl.uint(700)],
        wallet2
      );
      expect(result.result).toBeErr(Cl.uint(4001));
    });
  });

  describe("mint via scorer (authorized path)", () => {
    it("mints NFT with SILVER tier when finalize-score called for 500-pt score", () => {
      const scoreResult = mintViaScorer(wallet1, ...SILVER_ARGS);
      // Scorer returns ok with tier
      expect(scoreResult.result).toBeOk(
        Cl.tuple({ score: Cl.uint(500), tier: Cl.uint(2) })
      );

      // NFT was minted with SILVER tier
      const tierResult = simnet.callReadOnlyFn(
        "scaffold-nft", "get-credit-tier",
        [Cl.principal(wallet1)], wallet1
      );
      expect(tierResult.result).toBeSome(Cl.uint(2)); // SILVER
    });

    it("updates same token ID when score is refreshed (no re-mint)", () => {
      // First mint -- SILVER
      mintViaScorer(wallet2, ...SILVER_ARGS);

      const firstTokenId = simnet.callReadOnlyFn(
        "scaffold-nft", "get-token-id-for-owner",
        [Cl.principal(wallet2)], wallet2
      ).result;

      // Update to GOLD
      mintViaScorer(wallet2, ...GOLD_ARGS);

      const secondTokenId = simnet.callReadOnlyFn(
        "scaffold-nft", "get-token-id-for-owner",
        [Cl.principal(wallet2)], wallet2
      ).result;

      // Same token ID -- metadata updated, NFT not re-minted
      expect(firstTokenId).toEqual(secondTokenId);

      // Tier is now GOLD
      const tierResult = simnet.callReadOnlyFn(
        "scaffold-nft", "get-credit-tier",
        [Cl.principal(wallet2)], wallet2
      );
      expect(tierResult.result).toBeSome(Cl.uint(3)); // GOLD
    });

    it("can mint NFTs for multiple different wallets independently", () => {
      mintViaScorer(wallet1, ...SILVER_ARGS); // 500 -> SILVER
      mintViaScorer(wallet2, ...GOLD_ARGS);   // 730 -> GOLD
      mintViaScorer(wallet3, 50, 50, 50, 50, 50, 50); // 300 -> BRONZE

      const t1 = simnet.callReadOnlyFn("scaffold-nft", "get-credit-tier", [Cl.principal(wallet1)], wallet1).result;
      const t2 = simnet.callReadOnlyFn("scaffold-nft", "get-credit-tier", [Cl.principal(wallet2)], wallet2).result;
      const t3 = simnet.callReadOnlyFn("scaffold-nft", "get-credit-tier", [Cl.principal(wallet3)], wallet3).result;

      expect(t1).toBeSome(Cl.uint(2)); // SILVER
      expect(t2).toBeSome(Cl.uint(3)); // GOLD
      expect(t3).toBeSome(Cl.uint(1)); // BRONZE
    });
  });

  describe("SIP-009 compliance", () => {
    it("get-last-token-id returns ok with a uint", () => {
      const result = simnet.callReadOnlyFn(
        "scaffold-nft", "get-last-token-id", [], wallet1
      );
      // Just verify it is an ok response containing a uint
      expect(result.result.type).toBe(8); // ClarityType.ResponseOk = 8 in @stacks/transactions
    });

    it("get-token-uri returns ok none (soulbound NFTs have no external URI)", () => {
      const result = simnet.callReadOnlyFn(
        "scaffold-nft", "get-token-uri", [Cl.uint(1)], wallet1
      );
      expect(result.result).toBeOk(Cl.none());
    });

    it("get-owner returns ok after a token is minted", () => {
      mintViaScorer(wallet1, ...SILVER_ARGS);

      const tokenIdResult = simnet.callReadOnlyFn(
        "scaffold-nft", "get-token-id-for-owner",
        [Cl.principal(wallet1)], wallet1
      ).result;

      // tokenIdResult is (some uint) — extract the token id
      if (tokenIdResult.type !== 9 /* OptionalNone */) {
        const ownerResult = simnet.callReadOnlyFn(
          "scaffold-nft", "get-owner",
          [Cl.uint(Number(tokenIdResult.value?.value ?? 1))], wallet1
        );
        expect(ownerResult.result.type).toBe(8); // ResponseOk
      }
    });
  });

  describe("get-credit-tier", () => {
    it("returns none for address that has never scored", () => {
      const result = simnet.callReadOnlyFn(
        "scaffold-nft", "get-credit-tier",
        [Cl.principal(unscored)], wallet1
      );
      expect(result.result).toBeNone();
    });
  });
});
