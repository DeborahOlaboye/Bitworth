import { describe, it, expect } from "vitest";
import { Cl } from "@stacks/transactions";

declare const simnet: any;

const accounts = simnet.getAccounts();
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;
const wallet4 = accounts.get("wallet_4")!;
// wallet_7 and wallet_8 are "never scored" wallets used for zero-boost tests
const unscoredA = accounts.get("wallet_7")!;
const unscoredB = accounts.get("wallet_8")!;

function setScore(
  wallet: string,
  wap: number, tvp: number, hdp: number,
  rp: number,  dp: number,  sap: number
) {
  simnet.mineEmptyBurnBlocks(10);
  const proofBlock = simnet.burnBlockHeight - 1;
  return simnet.callPublicFn(
    "scaffold-scorer", "finalize-score",
    [
      Cl.uint(wap), Cl.uint(tvp), Cl.uint(hdp),
      Cl.uint(rp),  Cl.uint(dp),  Cl.uint(sap),
      Cl.uint(proofBlock), Cl.buffer(new Uint8Array(20)),
    ],
    wallet
  );
}

describe("scaffold-zest-adapter -- LTV boost calculation", () => {
  describe("get-ltv-boost", () => {
    it("returns 0 bps for address with no SCAFFOLD score", () => {
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-ltv-boost",
        [Cl.principal(unscoredA)], wallet1
      );
      expect(result.result).toBeOk(Cl.uint(0));
    });

    it("BRONZE tier (300 pts) -> 0 bps", () => {
      setScore(wallet1, 50, 50, 50, 50, 50, 50); // total = 300
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-ltv-boost",
        [Cl.principal(wallet1)], wallet1
      );
      expect(result.result).toBeOk(Cl.uint(0));
    });

    it("SILVER tier (500 pts) -> 800 bps (+8% LTV)", () => {
      setScore(wallet2, 100, 100, 100, 80, 70, 50); // total = 500
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-ltv-boost",
        [Cl.principal(wallet2)], wallet2
      );
      expect(result.result).toBeOk(Cl.uint(800));
    });

    it("GOLD tier (730 pts) -> 1500 bps (+15% LTV)", () => {
      setScore(wallet3, 200, 150, 150, 100, 80, 50); // total = 730
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-ltv-boost",
        [Cl.principal(wallet3)], wallet3
      );
      expect(result.result).toBeOk(Cl.uint(1500));
    });

    it("PLATINUM tier (900 pts) -> 2200 bps (+22% LTV)", () => {
      setScore(wallet4, 200, 150, 175, 125, 100, 150); // total = 900
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-ltv-boost",
        [Cl.principal(wallet4)], wallet4
      );
      expect(result.result).toBeOk(Cl.uint(2200));
    });
  });

  describe("get-effective-ltv", () => {
    it("returns 6000 bps (60%) for unscored address", () => {
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-effective-ltv",
        [Cl.principal(unscoredB)], wallet1
      );
      expect(result.result).toBeOk(Cl.uint(6000));
    });

    it("BRONZE -> 6000 bps (60%, no boost)", () => {
      setScore(wallet1, 50, 50, 50, 50, 50, 50);
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-effective-ltv",
        [Cl.principal(wallet1)], wallet1
      );
      expect(result.result).toBeOk(Cl.uint(6000));
    });

    it("SILVER -> 6800 bps (68% LTV)", () => {
      setScore(wallet2, 100, 100, 100, 80, 70, 50);
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-effective-ltv",
        [Cl.principal(wallet2)], wallet2
      );
      expect(result.result).toBeOk(Cl.uint(6800));
    });

    it("GOLD -> 7500 bps (75% LTV)", () => {
      setScore(wallet3, 200, 150, 150, 100, 80, 50);
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-effective-ltv",
        [Cl.principal(wallet3)], wallet3
      );
      expect(result.result).toBeOk(Cl.uint(7500));
    });

    it("PLATINUM -> 8200 bps (82% LTV)", () => {
      setScore(wallet4, 200, 150, 175, 125, 100, 150);
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-effective-ltv",
        [Cl.principal(wallet4)], wallet4
      );
      expect(result.result).toBeOk(Cl.uint(8200));
    });
  });

  describe("get-boost-percent", () => {
    it("returns 0 for unscored address", () => {
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-boost-percent",
        [Cl.principal(unscoredA)], wallet1
      );
      expect(result.result).toBeOk(Cl.uint(0));
    });

    it("SILVER -> 8", () => {
      setScore(wallet2, 100, 100, 100, 80, 70, 50);
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-boost-percent",
        [Cl.principal(wallet2)], wallet2
      );
      expect(result.result).toBeOk(Cl.uint(8));
    });

    it("GOLD -> 15", () => {
      setScore(wallet3, 200, 150, 150, 100, 80, 50);
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-boost-percent",
        [Cl.principal(wallet3)], wallet3
      );
      expect(result.result).toBeOk(Cl.uint(15));
    });

    it("PLATINUM -> 22", () => {
      setScore(wallet4, 200, 150, 175, 125, 100, 150);
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-boost-percent",
        [Cl.principal(wallet4)], wallet4
      );
      expect(result.result).toBeOk(Cl.uint(22));
    });
  });

  describe("get-ltv-summary", () => {
    it("returns full summary for a SILVER address", () => {
      setScore(wallet2, 100, 100, 100, 80, 70, 50); // 500 -> SILVER

      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-ltv-summary",
        [Cl.principal(wallet2)], wallet2
      );

      expect(result.result).toBeOk(
        Cl.tuple({
          "base-ltv":      Cl.uint(6000),
          boost:           Cl.uint(800),
          "effective-ltv": Cl.uint(6800),
          tier:            Cl.some(Cl.uint(2)),
        })
      );
    });

    it("returns 0 boost summary for unscored address", () => {
      const result = simnet.callReadOnlyFn(
        "scaffold-zest-adapter", "get-ltv-summary",
        [Cl.principal(unscoredB)], wallet1
      );

      expect(result.result).toBeOk(
        Cl.tuple({
          "base-ltv":      Cl.uint(6000),
          boost:           Cl.uint(0),
          "effective-ltv": Cl.uint(6000),
          tier:            Cl.none(),
        })
      );
    });
  });
});
