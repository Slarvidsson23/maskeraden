import { describe, expect, it } from "vitest";
import { fight, SPARRING, WEAPONS, woundPenalty, type Fighter, type Rng } from "../src/index.ts";

/** En liten, stabil slumpkälla för testerna: samma frö ger samma strid. */
function seeded(seed: number): Rng {
  let s = seed >>> 0;
  return {
    d10() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (((t ^ (t >>> 14)) >>> 0) % 10) + 1;
    },
  };
}

const base = (name: string, over: Partial<Fighter> = {}, disc: Record<string, number> = {}): Fighter => {
  const f = SPARRING[0]!.fighter(name);
  return { ...f, ...over, sheet: { ...f.sheet, disciplines: disc } };
};

function winRate(a: () => Fighter, b: () => Fighter, n = 300): number {
  let w = 0;
  for (let i = 0; i < n; i++) if (fight(a(), b(), seeded(i + 1)).winner === a().name) w += 1;
  return w / n;
}

describe("strid", () => {
  it("sårstraffen följer hälsonivåerna", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(woundPenalty)).toEqual([0, 0, 1, 1, 2, 2, 5]);
  });

  it("en strid tar slut, med en vinnare eller oavgjort, och loggen säger vad som hände", () => {
    const r = fight(base("Ada"), base("Bo"), seeded(7));
    expect(r.turns).toBeGreaterThan(0);
    expect(r.log.length).toBeGreaterThan(r.turns);
    expect(["Ada", "Bo", null]).toContain(r.winner);
  });

  it("samma frö ger samma strid", () => {
    expect(fight(base("Ada"), base("Bo"), seeded(3))).toEqual(fight(base("Ada"), base("Bo"), seeded(3)));
  });

  it("en provstrid slutar vid första blodet, långt före utslagen", () => {
    const r = fight(base("Ada"), base("Bo", { weapon: WEAPONS.kniv! }), seeded(11), {
      stopAt: "forsta-blodet",
    });
    const worst = Math.max(...Object.values(r.after).map((x) => x.damage));
    expect(worst).toBeLessThan(7);
  });

  it("Potence gör skillnad: den med Potence vinner oftare", () => {
    expect(
      winRate(
        () => base("Stark", {}, { potence: 3 }),
        () => base("Svag"),
      ),
    ).toBeGreaterThan(0.6);
  });

  it("Celerity ger extra handlingar mot blod", () => {
    const r = fight(base("Snabb", { weapon: WEAPONS.kniv! }, { celerity: 2 }), base("Svag"), seeded(5));
    expect(r.log.some((e) => e.text.includes("rör sig snabbare än ögat"))).toBe(true);
    expect(r.after.Snabb!.blood).toBeLessThan(8);
  });

  it("Fortitude skyddar mot kniven", () => {
    const tough = winRate(
      () => base("Seg", {}, { fortitude: 3 }),
      () => base("Knivman", { weapon: WEAPONS.kniv! }),
    );
    const soft = winRate(
      () => base("Mjuk"),
      () => base("Knivman", { weapon: WEAPONS.kniv! }),
    );
    expect(tough).toBeGreaterThan(soft);
  });
});
