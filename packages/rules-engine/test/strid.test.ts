import { describe, expect, it } from "vitest";
import {
  fight,
  fightTurn,
  initState,
  SPARRING,
  WEAPONS,
  woundPenalty,
  type Fighter,
  type Rng,
} from "../src/index.ts";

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

  it("Celerity: 1 blod ger alla punkter som extra handlingar, utanför blod per tur", () => {
    // Generation 13 får spendera 1 blod per tur. Celerity 3 och Potence 2 kostar ändå 2 blod på en tur.
    const a = base("Snabb", { weapon: WEAPONS.kniv! }, { celerity: 3, potence: 2 });
    const b = base("Svag");
    const sa = initState(a);
    const sb = initState(b);
    const log = fightTurn(a, b, sa, sb, 1, seeded(5), 7);
    expect(log.some((e) => e.text.includes("(3 extra)"))).toBe(true);
    expect(sa.blood).toBe(a.sheet.bloodCur - 2);
  });

  it("utan blod aktiveras ingenting: Celerity och Potence ger bara tärningar", () => {
    const a = base("Snabb", { weapon: WEAPONS.kniv!, useBlood: false }, { celerity: 3, potence: 2 });
    const sa = initState(a);
    const log = fightTurn(a, base("Svag"), sa, initState(base("Svag")), 1, seeded(5), 7);
    expect(log.some((e) => e.text.includes("extra"))).toBe(false);
    expect(sa.blood).toBe(a.sheet.bloodCur);
  });

  it("Potence med blod ger mer skada än Potence som tärningar", () => {
    const dealt = (useBlood: boolean) => {
      let sum = 0;
      for (let seed = 1; seed <= 400; seed++) {
        const a = base("Stark", { weapon: WEAPONS.kniv!, useBlood }, { potence: 3 });
        const b = base("Svag", { useBlood: false });
        const sb = initState(b);
        fightTurn(a, b, initState(a), sb, 1, seeded(seed), 7);
        sum += sb.lethal + sb.bashing;
      }
      return sum;
    };
    expect(dealt(true)).toBeGreaterThan(dealt(false) * 1.3);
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

describe("klor (Protean 2)", () => {
  it("finns bara för den som har Protean 2, och ger aggraverad skada med Närkamp", async () => {
    const { weaponsFor, WEAPONS } = await import("../src/strid.ts");
    const base = {
      kind: "vampire" as const,
      attributes: {
        strength: 2,
        dexterity: 2,
        stamina: 2,
        charisma: 2,
        manipulation: 2,
        appearance: 2,
        perception: 2,
        intelligence: 2,
        wits: 2,
      },
      abilities: {},
      willpowerPerm: 5,
      willpowerCur: 5,
      bloodCur: 8,
      humanity: 7,
    };
    expect(weaponsFor({ ...base, disciplines: { protean: 1 } })).not.toContain("klor");
    expect(weaponsFor({ ...base, disciplines: { protean: 2 } })).toContain("klor");
    expect(WEAPONS.klor).toMatchObject({ type: "aggravated", brawl: true });
  });
});
