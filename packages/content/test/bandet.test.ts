import { describe, expect, it } from "vitest";
import {
  choose,
  isDenied,
  sequenceRng,
  storyAvailable,
  type StoryContext,
} from "../../rules-engine/src/index.ts";
import { AVSKEDET, BAND_MOVES, SVARA_INNAN, VEM_VET } from "../src/bandet.ts";

const sheet = {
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
  disciplines: {},
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 8,
  humanity: 7,
  generation: 13,
};
const ctx = (tie: StoryContext["tie"], flags: Record<string, boolean> = { "fn.6": true }): StoryContext => ({
  sheet,
  clan: "toreador",
  selfControl: 3,
  flags,
  tie,
  vows: ["ljuga"],
});
const elin = (state: "tryggt" | "oroligt" | "hotat" | "forlorat", threat = false) => ({
  name: "Elin",
  relation: "syster",
  state,
  threat,
});

describe("bandet är spelbart (M3)", () => {
  it("mötena kräver ett namngivet band; utan band finns inget avsked", () => {
    expect(storyAvailable(SVARA_INNAN, ctx(elin("tryggt")))).toBe(true);
    expect(storyAvailable(SVARA_INNAN, ctx(null))).toBe(false);
    expect(storyAvailable(AVSKEDET, ctx(null))).toBe(false);
    expect(storyAvailable(AVSKEDET, ctx(elin("forlorat")))).toBe(true);
  });

  it("Vem vet öppnas bara av ett hot, och varje väg hanterar hotet", () => {
    expect(storyAvailable(VEM_VET, ctx(elin("tryggt")))).toBe(false);
    expect(storyAvailable(VEM_VET, ctx(elin("tryggt", true)))).toBe(true);
    for (const id of ["nadja", "sjalv", "genvag"]) {
      const r = choose(VEM_VET, "start", id, ctx(elin("tryggt", true)), sequenceRng([]));
      if (isDenied(r)) throw new Error(r.reason);
      expect(r.effects).toContainEqual(expect.objectContaining({ type: "tie_threat", active: false }));
    }
  });

  it("sanningen ger tillit, lögnen bryter löftet", () => {
    const sant = choose(SVARA_INNAN, "samtalet", "sant", ctx(elin("oroligt")), sequenceRng([]));
    const ljug = choose(SVARA_INNAN, "samtalet", "ljug", ctx(elin("oroligt")), sequenceRng([]));
    if (isDenied(sant) || isDenied(ljug)) throw new Error("nekad");
    expect(sant.effects).toContainEqual(expect.objectContaining({ type: "tie", state: "tryggt" }));
    expect(ljug.effects).toContainEqual(expect.objectContaining({ type: "vow", vow: "ljuga" }));
  });

  it("hotet kommer genom ett drag när rollen har ljugit", () => {
    expect(BAND_MOVES[0]!.requires).toContainEqual({ type: "flag", key: "band.tvivlar" });
  });
});
