import { describe, expect, it } from "vitest";
import {
  choose,
  isDenied,
  nodeText,
  sequenceRng,
  storyAvailable,
  type StoryContext,
} from "../../rules-engine/src/index.ts";
import { AVSKEDET, BAND_MOVES, SVARA_INNAN, SVARET, VEM_VET } from "../src/bandet.ts";
import { FORSTA_NATTEN } from "../src/index.ts";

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

// Omtestet 7 december: bandet tar nästa steg efter Brevet, och svaret beror på det som har hänt mellan er.
describe("Svaret efter Brevet", () => {
  const text = (flags: Record<string, boolean>, threat = false) =>
    nodeText(
      SVARET.nodes.start!,
      ctx(elin("oroligt", threat), { "fn.6": true, "brevet.skrivet": true, ...flags }),
    );
  it("kommer bara efter ett skrivet brev", () => {
    expect(storyAvailable(SVARET, ctx(elin("tryggt")))).toBe(false);
    expect(storyAvailable(SVARET, ctx(elin("tryggt"), { "brevet.skrivet": true }))).toBe(true);
    expect(storyAvailable(SVARET, ctx(elin("forlorat"), { "brevet.skrivet": true }))).toBe(false);
  });
  it("en tidigare lögn, ett ärligt brev, ett påhittat liv och ett hot ger olika början", () => {
    const sant = text({ "brevet.sant": true });
    const efterLogn = text({ "brevet.sant": true, "band.tvivlar": true });
    const pahittat = text({ "brevet.logn": true });
    const hot = text({ "brevet.sant": true }, true);
    expect(new Set([sant, efterLogn, pahittat, hot]).size).toBe(4);
    expect(efterLogn).toContain("stod utomhus");
    expect(pahittat).toContain("resan");
    expect(hot).toContain("frågat efter dig");
    expect(sant).toContain("Elin");
  });
  it("att hitta på mer är en lögn till bandet", () => {
    const step = choose(
      SVARET,
      "start",
      "mer",
      ctx(elin("tryggt"), { "brevet.skrivet": true }),
      sequenceRng([5]),
    );
    expect(isDenied(step)).toBe(false);
    if (isDenied(step)) return;
    expect(step.effects.some((e) => e.type === "vow" && e.vow === "ljuga")).toBe(true);
    expect(step.moral?.tested).toBe(false);
  });
});

// Omtestet 7 december: Inez känner igen den som kommer utan Nadjas väska.
describe("Nattkliniken utan väska", () => {
  const kliniken = FORSTA_NATTEN.find((s) => s.id === "fn-nattkliniken")!;
  it("Inez ser de tomma händerna, och kylrummet är förberett", () => {
    const utan = ctx(null, { "fn.1": true, "fn.utan-vaska": true });
    const med = ctx(null, { "fn.1": true, "fn.uppdraget": true });
    expect(nodeText(kliniken.nodes.start!, utan)).toContain("tomma händer");
    expect(nodeText(kliniken.nodes.start!, med)).toContain("väskan i din hand");
    expect(nodeText(kliniken.nodes.cold!, utan)).toContain("komma utan");
  });
});
