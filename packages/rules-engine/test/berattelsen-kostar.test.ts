import { describe, expect, it } from "vitest";
import { effectNotes, effectProblem, kronor, resultNotes } from "../src/index.ts";

describe("prosans köp kostar pengar (Kaj 4-kedjan, 12 dec)", () => {
  it("en kostnad visas med belopp i K", () => {
    expect(effectNotes([{ type: "capital", amount: -200, note: "Du köpte kopian" }])).toEqual([
      "Du köpte kopian (2 K)",
    ]);
  });

  it("det som faktiskt betalades är det som visas, och tom börs sägs rakt ut", () => {
    expect(resultNotes([{ type: "capital", amount: -200, note: "Du köpte kopian", paid: 100 }])).toEqual([
      "Du köpte kopian (1 K)",
    ]);
    expect(resultNotes([{ type: "capital", amount: -200, note: "Du köpte kopian", paid: 0 }])).toEqual([
      "Du hade inga pengar att betala med.",
    ]);
  });

  it("en berättelse kan bara ta pengar, aldrig ge, och aldrig mer än 20 K", () => {
    expect(effectProblem({ type: "capital", amount: 100, note: "x" })).not.toBeNull();
    expect(effectProblem({ type: "capital", amount: -2500, note: "x" })).not.toBeNull();
    expect(effectProblem({ type: "capital", amount: -200, note: "" })).not.toBeNull();
    expect(effectProblem({ type: "capital", amount: -200, note: "Du köpte kopian" })).toBeNull();
  });
});

describe("små belopp syns som de är (korrigeringsplanen 12 dec)", () => {
  it("fyrahundra kronor är 0,4 K, inte 0 K", () => {
    expect(kronor(40)).toBe("0,4 K");
    expect(kronor(200)).toBe("2 K");
    expect(effectNotes([{ type: "capital", amount: -40, note: "Fyrahundra kronor till Tomas" }])).toEqual([
      "Fyrahundra kronor till Tomas (0,4 K)",
    ]);
  });
});
