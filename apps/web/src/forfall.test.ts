import { describe, expect, it } from "vitest";
import { decayOf, decayVoice } from "./lib/forfall.ts";

describe("långt förfall (korrigeringsplanen 12 dec, P2)", () => {
  const harm = { kind: "skada" as const };
  it("språket ändras efter tre och sex skador, inte av hjälp", () => {
    expect(decayOf([harm, harm, { kind: "hjalp" }])).toBe("nara");
    expect(decayOf([harm, harm, harm])).toBe("glider");
    expect(decayOf(Array(6).fill(harm))).toBe("kall");
  });
  it("nära: människorna har namn; kall: de saknas inte", () => {
    expect(decayVoice("nara", ["Hassan", "Jonas"])).toContain("Hassan");
    expect(decayVoice("kall", ["Hassan"])).not.toContain("Hassan");
  });
});
