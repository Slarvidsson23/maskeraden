import { describe, expect, it } from "vitest";
import type { TurnBudget } from "../src/index.ts";
import {
  generationLimits,
  isDenied,
  isPlayableGeneration,
  purchase,
  spendBlood,
  useWillpowerForSuccess,
  xpCost,
} from "../src/index.ts";

const budget = (over: Partial<TurnBudget> = {}): TurnBudget => ({
  bloodPerTurn: 1,
  bloodSpent: 0,
  bloodAvailable: 5,
  willpowerAutoSuccessUsed: false,
  willpowerAvailable: 3,
  ...over,
});

describe("Vilja", () => {
  it("T5: en andra Viljepoäng för automatisk framgång samma tur nekas", () => {
    const first = useWillpowerForSuccess(budget());
    expect(isDenied(first)).toBe(false);
    const second = useWillpowerForSuccess(first as TurnBudget);
    expect(isDenied(second) && second.code).toBe("TURN_LIMIT");
  });
});

describe("blod", () => {
  it("T7: generation 13 kan inte spendera 2 vanliga blod samma tur", () => {
    const b = budget({ bloodPerTurn: generationLimits(13).bloodPerTurn });
    const first = spendBlood(b, { amount: 1 });
    expect(isDenied(first)).toBe(false);
    const second = spendBlood(first as TurnBudget, { amount: 1 });
    expect(isDenied(second) && second.code).toBe("TURN_LIMIT");
  });

  it("T8: Celeritys aktivering är tillåten efter 1 blod på läkning", () => {
    const healed = spendBlood(budget(), { amount: 1 }) as TurnBudget;
    const celerity = spendBlood(healed, { amount: 1, exemptFromTurnLimit: true });
    expect(isDenied(celerity)).toBe(false);
  });

  it("T9: två handlingar kan inte reservera samma sista blodpoäng", () => {
    const b = budget({ bloodAvailable: 1, bloodPerTurn: 3 });
    const first = spendBlood(b, { amount: 1 }) as TurnBudget;
    const second = spendBlood(first, { amount: 1 });
    expect(isDenied(second) && second.code).toBe("INSUFFICIENT_BLOOD");
    expect(isDenied(second) && second.reason.length).toBeGreaterThan(0);
  });
});

describe("generation", () => {
  it("tabellen", () => {
    expect(generationLimits(13)).toEqual({ generation: 13, maxTrait: 5, maxBlood: 10, bloodPerTurn: 1 });
    expect(generationLimits(8).maxTrait).toBe(6);
    expect(generationLimits(4).bloodPerTurn).toBe(8);
  });

  it("generation 14 och 15 är inte spelbara", () => {
    expect(isPlayableGeneration(14)).toBe(false);
    expect(() => generationLimits(15)).toThrow();
  });
});

describe("XP", () => {
  it("kostnader", () => {
    expect(xpCost("attribute", 2)).toBe(8);
    expect(xpCost("ability", 0)).toBe(3);
    expect(xpCost("ability", 3)).toBe(6);
    expect(xpCost("clanDiscipline", 0)).toBe(10);
    expect(xpCost("clanDiscipline", 2)).toBe(10);
    expect(xpCost("otherDiscipline", 2)).toBe(14);
    expect(xpCost("caitiffDiscipline", 2)).toBe(12);
    expect(xpCost("secondaryPath", 0)).toBe(7);
    expect(xpCost("willpower", 5)).toBe(5);
  });

  it("köp stoppas av generationens tak", () => {
    const p = purchase({ kind: "attribute", current: 5, xpUnspent: 99, maxTrait: 5 });
    expect(isDenied(p) && p.code).toBe("TRAIT_CAP");
  });

  it("en ny Discipline kräver ett lärandetillfälle", () => {
    const p = purchase({ kind: "clanDiscipline", current: 0, xpUnspent: 20, maxTrait: 5 });
    expect(isDenied(p) && p.code).toBe("REQUIREMENT");
  });

  it("ett godkänt köp", () => {
    expect(purchase({ kind: "ability", current: 2, xpUnspent: 10, maxTrait: 5 })).toEqual({
      cost: 4,
      from: 2,
      to: 3,
      xpAfter: 6,
    });
  });
});
