import { describe, expect, it } from "vitest";
import { ARC_STAGES, PERSON_ARCS, arcStage, relWord, type ArcInput } from "../src/manniskornas-bagar.ts";
import { NPCS } from "../src/npcs.ts";
import { STORIES } from "../src/stories.ts";

const base: ArcInput = {
  attitude: 0,
  trust: 0,
  respect: 0,
  loyalty: 0,
  marks: [],
  beliefs: [],
  facts: [],
  storiesDone: [],
};

describe("människornas egna bågar", () => {
  const slugs = new Set(NPCS.map((n) => n.slug));
  const stories = new Set(STORIES.map((s) => s.id));
  it("varje båge hör till en bifigur som finns, har fem steg och mål, och slutar i en berättelse som finns", () => {
    expect(PERSON_ARCS.length).toBeGreaterThanOrEqual(10);
    for (const a of PERSON_ARCS) {
      expect(slugs.has(a.slug), a.slug).toBe(true);
      expect(a.arc).toHaveLength(ARC_STAGES.length);
      for (const t of [a.official, a.personal, a.worry, ...a.arc])
        expect(t.trim().length).toBeGreaterThan(10);
      if (a.finale) expect(stories.has(a.finale), a.finale).toBe(true);
    }
    expect(new Set(PERSON_ARCS.map((a) => a.slug)).size).toBe(PERSON_ARCS.length);
  });

  it("steget går från introduktion till konsekvens efter vad rollen och bifiguren har gått igenom", () => {
    expect(arcStage(base)).toBe(1);
    expect(arcStage({ ...base, trust: 1 })).toBe(2);
    expect(arcStage({ ...base, facts: [{ field: "secret", used: null }] })).toBe(3);
    expect(arcStage({ ...base, facts: [{ field: "secret", used: "pressed" }] })).toBe(4);
    expect(arcStage({ ...base, respect: -2 })).toBe(4);
    expect(arcStage({ ...base, loyalty: 2 })).toBe(5);
    expect(arcStage({ ...base, storiesDone: ["artikeln"] }, "artikeln")).toBe(5);
    expect(arcStage({ ...base, storiesDone: ["artikeln"] })).toBe(1);
  });

  it("varje sida av relationen har ett ord för varje läge", () => {
    for (const d of ["attitude", "trust", "respect", "loyalty"] as const)
      for (let v = -3; v <= 3; v++) expect(relWord(d, v)).toBeTruthy();
    expect(relWord("respect", 2)).toBe("Frågar efter din bedömning");
  });
});
