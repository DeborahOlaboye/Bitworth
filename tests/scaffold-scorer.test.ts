import { describe, it, expect } from "vitest";
import { Cl } from "@stacks/transactions";

declare const simnet: any;

const accounts = simnet.getAccounts();
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
// wallet_8 is used as a "never scored" wallet throughout
const unscored = accounts.get("wallet_8")!;

function freshProofBlock() {
  simnet.mineEmptyBurnBlocks(10);
  return simnet.burnBlockHeight - 1;
}

describe("scaffold-scorer", () => {
  describe("finalize-score — scoring + tier assignment", () => {
    it("stores score correctly and assigns GOLD tier for 742 pts", () => {
      // 180+135+165+120+100+42 = 742 => GOLD (>= 650)
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(180), Cl.uint(135), Cl.uint(165),
          Cl.uint(120), Cl.uint(100), Cl.uint(42),
          Cl.uint(proofBlock),
          Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeOk(
        Cl.tuple({ score: Cl.uint(742), tier: Cl.uint(3) }) // GOLD
      );
    });

    it("assigns SILVER tier for score in range 450-649", () => {
      const proofBlock = freshProofBlock();
      // 100+100+100+80+70+50 = 500 => SILVER
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(100), Cl.uint(100), Cl.uint(100),
          Cl.uint(80),  Cl.uint(70),  Cl.uint(50),
          Cl.uint(proofBlock),
          Cl.buffer(new Uint8Array(20)),
        ],
        wallet2
      );
      expect(result.result).toBeOk(
        Cl.tuple({ score: Cl.uint(500), tier: Cl.uint(2) }) // SILVER
      );
    });

    it("assigns BRONZE tier for score < 450", () => {
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(50), Cl.uint(50), Cl.uint(50),
          Cl.uint(50), Cl.uint(50), Cl.uint(50), // total = 300
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeOk(
        Cl.tuple({ score: Cl.uint(300), tier: Cl.uint(1) }) // BRONZE
      );
    });

    it("assigns GOLD tier for score 650-799", () => {
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(200), Cl.uint(150), Cl.uint(150),
          Cl.uint(100), Cl.uint(60),  Cl.uint(40), // total = 700
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeOk(
        Cl.tuple({ score: Cl.uint(700), tier: Cl.uint(3) }) // GOLD
      );
    });

    it("assigns PLATINUM tier for score >= 800", () => {
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(200), Cl.uint(150), Cl.uint(175),
          Cl.uint(125), Cl.uint(100), Cl.uint(100), // total = 850
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeOk(
        Cl.tuple({ score: Cl.uint(850), tier: Cl.uint(4) }) // PLATINUM
      );
    });
  });

  describe("finalize-score — validation / error cases", () => {
    it("rejects wallet-age-pts > 200 with ERR-INVALID-SCORE (3006)", () => {
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(201), // EXCEEDS max
          Cl.uint(0), Cl.uint(0), Cl.uint(0), Cl.uint(0), Cl.uint(0),
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(3006));
    });

    it("rejects tx-volume-pts > 150", () => {
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(0), Cl.uint(151), // EXCEEDS max
          Cl.uint(0), Cl.uint(0), Cl.uint(0), Cl.uint(0),
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(3006));
    });

    it("rejects hold-duration-pts > 175", () => {
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(0), Cl.uint(0), Cl.uint(176), // EXCEEDS max
          Cl.uint(0), Cl.uint(0), Cl.uint(0),
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(3006));
    });

    it("rejects recency-pts > 125", () => {
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(0), Cl.uint(0), Cl.uint(0),
          Cl.uint(126), // EXCEEDS max
          Cl.uint(0), Cl.uint(0),
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(3006));
    });

    it("rejects diversity-pts > 100", () => {
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(0), Cl.uint(0), Cl.uint(0), Cl.uint(0),
          Cl.uint(101), // EXCEEDS max
          Cl.uint(0),
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(3006));
    });

    it("rejects stacks-activity-pts > 150", () => {
      const proofBlock = freshProofBlock();
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(0), Cl.uint(0), Cl.uint(0),
          Cl.uint(0), Cl.uint(0), Cl.uint(151), // EXCEEDS max
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(3006));
    });

    it("rejects stale proof with ERR-STALE-PROOF (3005)", () => {
      simnet.mineEmptyBurnBlocks(4400);
      const result = simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(100), Cl.uint(50), Cl.uint(50),
          Cl.uint(50),  Cl.uint(50), Cl.uint(50),
          Cl.uint(1), // Way too old
          Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      expect(result.result).toBeErr(Cl.uint(3005));
    });
  });

  describe("get-score", () => {
    it("returns none for address with no score", () => {
      const result = simnet.callReadOnlyFn(
        "scaffold-scorer", "get-score",
        [Cl.principal(unscored)], unscored
      );
      expect(result.result).toBeNone();
    });

    it("returns some after finalize-score", () => {
      const proofBlock = freshProofBlock();
      simnet.callPublicFn(
        "scaffold-scorer", "finalize-score",
        [
          Cl.uint(100), Cl.uint(100), Cl.uint(100),
          Cl.uint(80),  Cl.uint(70),  Cl.uint(50),
          Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
        ],
        wallet1
      );
      const result = simnet.callReadOnlyFn(
        "scaffold-scorer", "get-score",
        [Cl.principal(wallet1)], wallet1
      );
      // Just check it is some (has a value) — full tuple contents vary by burn block height
      expect(result.result).not.toBeNone();
    });
  });

  describe("get-tier", () => {
    it("returns none for unscored address", () => {
      const result = simnet.callReadOnlyFn(
        "scaffold-scorer", "get-tier",
        [Cl.principal(unscored)], wallet1
      );
      expect(result.result).toBeNone();
    });
  });

  describe("tier-uint-to-name", () => {
    it.each([
      [1, "BRONZE"],
      [2, "SILVER"],
      [3, "GOLD"],
      [4, "PLATINUM"],
    ])("tier %i -> %s", (tier, name) => {
      const result = simnet.callReadOnlyFn(
        "scaffold-scorer", "tier-uint-to-name",
        [Cl.uint(tier)], wallet1
      );
      expect(result.result).toStrictEqual(Cl.stringAscii(name));
    });
  });
});
