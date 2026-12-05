import { describe, expect, it } from "vitest";
import { chance, cryptoRng, evaluate, roll, sequenceRng } from "../src/index.ts";

describe("tärningsmotorn (regelmotorspecifikationen, testfall)", () => {
  it("T1: [6, 1, 1] mot 6 är ett misslyckande, inte en botch", () => {
    const r = evaluate([6, 1, 1], { pool: 3, difficulty: 6 });
    expect(r.result).toBe("failure");
    expect(r.total).toBe(0);
  });

  it("T2: [5, 1, 1] mot 6 är en botch", () => {
    expect(evaluate([5, 1, 1], { pool: 3, difficulty: 6 }).result).toBe("botch");
  });

  it("T3: [10, 8, 1] mot 6 med specialitet ger 2 nettoframgångar", () => {
    const r = evaluate([10, 8, 1], { pool: 3, difficulty: 6, specialty: true });
    expect(r.total).toBe(2);
    expect(r.result).toBe("success");
  });

  it("T4: [5, 1, 1] mot 6 med Vilja ger 1 framgång och ingen botch", () => {
    const r = evaluate([5, 1, 1], { pool: 3, difficulty: 6, willpower: true });
    expect(r.result).toBe("success");
    expect(r.total).toBe(1);
  });

  it("utan träffar och utan ettor är det ett misslyckande", () => {
    expect(evaluate([2, 3, 5], { pool: 3, difficulty: 6 }).result).toBe("failure");
  });

  it("svårighet över 10 blir 10 och kräver fler framgångar", () => {
    const r = evaluate([10, 10], { pool: 2, difficulty: 12 });
    expect(r.difficulty).toBe(10);
    expect(r.extraRequired).toBe(2);
    expect(r.result).toBe("failure");
    expect(evaluate([10, 10, 10], { pool: 3, difficulty: 12 }).total).toBe(1);
  });

  it("svårigheten klampas till minst 2", () => {
    expect(evaluate([2], { pool: 1, difficulty: 6, difficultyModifiers: [-9] }).difficulty).toBe(2);
  });

  it("sårstraff och modifierare ändrar potten", () => {
    const rng = sequenceRng([7, 7, 7]);
    const r = roll({ pool: 5, difficulty: 6, woundPenalty: 2 }, rng);
    expect(r.dice).toHaveLength(3);
    expect(rng.remaining()).toBe(0);
  });

  it("framgångsgrad", () => {
    expect(evaluate([6, 6, 6], { pool: 3, difficulty: 6 }).degree).toBe("complete");
    expect(evaluate([2], { pool: 1, difficulty: 6 }).degree).toBe("none");
  });

  it("tom pott ger misslyckande", () => {
    expect(roll({ pool: 0, difficulty: 6 }, sequenceRng([])).result).toBe("failure");
  });
});

describe("chans", () => {
  /** Räknar ut sannolikheterna genom att gå igenom alla 10^n utfall. */
  function enumerate(n: number, input: Parameters<typeof chance>[0]) {
    const counts = { success: 0, failure: 0, botch: 0 };
    const total = 10 ** n;
    for (let i = 0; i < total; i++) {
      const dice: number[] = [];
      let x = i;
      for (let j = 0; j < n; j++) {
        dice.push((x % 10) + 1);
        x = Math.floor(x / 10);
      }
      counts[evaluate(dice, input).result] += 1;
    }
    return { success: counts.success / total, failure: counts.failure / total, botch: counts.botch / total };
  }

  const cases = [
    { pool: 3, difficulty: 6 },
    { pool: 4, difficulty: 8 },
    { pool: 3, difficulty: 10, specialty: true },
    { pool: 2, difficulty: 6, willpower: true },
    { pool: 3, difficulty: 12 },
    { pool: 4, difficulty: 7, specialty: true },
  ];

  it.each(cases)("stämmer med fullständig uppräkning: %o", (input) => {
    const exact = enumerate(input.pool, input);
    const c = chance(input);
    expect(c.success).toBeCloseTo(exact.success, 10);
    expect(c.botch).toBeCloseTo(exact.botch, 10);
    expect(c.failure).toBeCloseTo(exact.failure, 10);
  });
});

describe("slumpkällor", () => {
  it("sequenceRng kastar när sekvensen tar slut", () => {
    const rng = sequenceRng([3]);
    rng.d10();
    expect(() => rng.d10()).toThrow();
  });

  it("sequenceRng avvisar ogiltiga tärningar", () => {
    expect(() => sequenceRng([0])).toThrow();
    expect(() => sequenceRng([11])).toThrow();
  });

  it("cryptoRng kastar bytes ≥ 250 och ger 1–10", () => {
    const bytes = [255, 250, 0, 9, 249, 120];
    let k = 0;
    const rng = cryptoRng((buf) => {
      for (let i = 0; i < buf.length; i++) buf[i] = bytes[k++ % bytes.length] as number;
      return buf;
    });
    expect([rng.d10(), rng.d10(), rng.d10(), rng.d10()]).toEqual([1, 10, 10, 1]);
  });

  it("cryptoRng med Web Crypto ger jämnt fördelade värden", () => {
    const rng = cryptoRng();
    const counts = new Array(11).fill(0);
    for (let i = 0; i < 20000; i++) counts[rng.d10()] += 1;
    for (let v = 1; v <= 10; v++) expect(counts[v]).toBeGreaterThan(1700);
    expect(counts[0]).toBe(0);
  });
});
