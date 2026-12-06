import { describe, expect, it } from "vitest";
import {
  conflictLimit,
  DEFAULT_DECLARATION,
  initState,
  isDeclaration,
  resolveConflictTurn,
  SPARRING,
  WEAPONS,
  type ConflictSide,
  type Rng,
} from "../src/index.ts";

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

const side = (id: string, weapon = WEAPONS.hand!, carried = {}): ConflictSide => {
  const f = SPARRING.find((x) => x.id === id)!.fighter("x");
  return { sheet: f.sheet, weapon, state: initState(f, carried) };
};

/** Kör en konflikt tills den tar slut, med samma val varje tur. */
function run(a: ConflictSide, b: ConflictSide, limit: number, seed: number) {
  const rng = seeded(seed);
  for (let turn = 1; turn <= 20; turn++) {
    const r = resolveConflictTurn(
      a,
      b,
      DEFAULT_DECLARATION,
      { tactic: "anfall", useBlood: true },
      turn,
      limit,
      rng,
    );
    if (r.end) return { ...r.end, turn };
  }
  throw new Error("tog aldrig slut");
}

describe("konflikt mellan spelare", () => {
  it("en skyddad rollperson kan bara drivas bort, aldrig slås ut", () => {
    expect(conflictLimit("sla-ut", 1)).toBe(3);
    expect(conflictLimit("sla-ut", 2)).toBe(7);
    expect(conflictLimit("retirera", 3)).toBe(3);
  });

  it("den som ger upp förlorar direkt, utan slag", () => {
    const a = side("nybliven");
    const b = side("nybliven");
    const r = resolveConflictTurn(
      a,
      b,
      { tactic: "anfall", useBlood: true, yield: true },
      DEFAULT_DECLARATION,
      1,
      3,
      {
        d10: () => {
          throw new Error("inga tärningar");
        },
      },
    );
    expect(r.end).toEqual({ winner: "b", reason: "gav-upp" });
    expect(r.log[0]!.text).toBe("⟨a⟩ ger upp.");
  });

  it("båda ger upp: oavgjort", () => {
    const y = { tactic: "forsvar" as const, useBlood: false, yield: true };
    expect(resolveConflictTurn(side("nybliven"), side("nybliven"), y, y, 1, 3, seeded(1)).end).toEqual({
      winner: null,
      reason: "oavgjort",
    });
  });

  it("striden tar slut inom tio turer, och loggen använder platshållare i stället för namn", () => {
    for (let seed = 1; seed < 40; seed++) {
      const a = side("nybliven", WEAPONS.kniv!);
      const b = side("slagskampe");
      const rng = seeded(seed);
      let ended = false;
      for (let turn = 1; turn <= 10 && !ended; turn++) {
        const r = resolveConflictTurn(a, b, DEFAULT_DECLARATION, DEFAULT_DECLARATION, turn, 7, rng);
        for (const e of r.log) expect(e.text).toMatch(/⟨[ab]⟩|Ingen av er/);
        ended = r.end !== null;
      }
      expect(ended).toBe(true);
    }
  });

  it("drivs bort vid tre nya nivåer, räknat från skadan man bar in i striden", () => {
    const r = run(side("nybliven", WEAPONS.hand!, { lethal: 2 }), side("slagskampe", WEAPONS.yxa!), 3, 5);
    expect(r.winner).toBe("b");
    expect(["drevs-bort", "utslagen"]).toContain(r.reason);
  });

  it("läget går att spara som JSON mellan turerna", () => {
    const a = side("nybliven");
    const b = side("nybliven");
    resolveConflictTurn(a, b, DEFAULT_DECLARATION, DEFAULT_DECLARATION, 1, 7, seeded(2));
    expect(Object.keys(a.state).sort()).toEqual(
      ["agg", "blood", "bashing", "hurtOther", "lethal", "startBlood", "startDamage"].sort(),
    );
    expect(JSON.parse(JSON.stringify(a.state))).toEqual(a.state);
  });

  it("validerar deklarationer som kommer utifrån", () => {
    expect(isDeclaration({ tactic: "anfall", useBlood: true })).toBe(true);
    expect(isDeclaration({ tactic: "flyg", useBlood: true })).toBe(false);
    expect(isDeclaration({ tactic: "anfall" })).toBe(false);
    expect(isDeclaration(null)).toBe(false);
  });
});
