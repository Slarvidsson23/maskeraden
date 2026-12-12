import { describe, expect, it } from "vitest";
import {
  aftermathKind,
  aftermathLine,
  HUNGER_STAGES,
  hungerLevel,
  hungerStage,
  innerCandidates,
  backgroundSpeaks,
  innerVoices,
  learnedBeast,
  meets,
  type InnerLine,
  type StoryContext,
} from "../src/index.ts";

/** Isak Saar som i underlaget: Nosferatu, läkarstudent, Vårdaren, Mänsklighet 6. */
const isak = (blood: number, over: Partial<StoryContext> = {}): StoryContext => ({
  sheet: {
    kind: "vampire",
    attributes: {
      strength: 2,
      dexterity: 3,
      stamina: 2,
      charisma: 2,
      manipulation: 2,
      appearance: 0,
      perception: 3,
      intelligence: 3,
      wits: 2,
    },
    abilities: { medicine: 3, empathy: 2, alertness: 2 },
    disciplines: {},
    willpowerPerm: 4,
    willpowerCur: 4,
    bloodCur: blood,
    humanity: 6,
    generation: 13,
  },
  clan: "nosferatu",
  selfControl: 3,
  virtues: { conscience: 3, self_control: 3, courage: 2 },
  flags: {},
  tie: { name: "Liv", relation: "syster", state: "tryggt" },
  ambition: null,
  nature: "Caregiver",
  concept: "lakarstudenten",
  ...over,
});

describe("hungern som skala (det inre livet)", () => {
  it("elva steg, från kris till mättnad, med namn och röst", () => {
    expect(HUNGER_STAGES).toHaveLength(11);
    for (const s of HUNGER_STAGES) {
      expect(s.name.length).toBeGreaterThan(2);
      expect(s.lines.length).toBeGreaterThan(0);
    }
  });

  it("nivån är en andel av blodpoolen, så den gäller alla generationer", () => {
    expect(hungerLevel(10, 10)).toBe(10);
    expect(hungerLevel(2, 10)).toBe(2);
    expect(hungerLevel(6, 12)).toBe(5);
    expect(hungerLevel(0, 10)).toBe(0);
    expect(hungerStage(3, 10).name).toBe("stark hunger");
  });

  it("villkoret hunger läser nivån", () => {
    expect(meets(isak(2), { type: "hunger", max: 3 })).toBe(true);
    expect(meets(isak(9), { type: "hunger", max: 3 })).toBe(false);
  });
});

describe("rösterna i underlagets ordning", () => {
  it("vid desperation talar hungern först, och minnet svarar", () => {
    const v = innerVoices(isak(2), { seed: "a" });
    expect(v[0]!.tier).toBe("kontroll");
    expect(v[0]!.name).toBe("Hungern");
    expect(v[1]?.name).not.toBe("Hungern");
  });

  it("Isaks vård går före klanens maxim: naturen och bakgrunden talar innan Nosferatu gör det", () => {
    const seeds = Array.from({ length: 40 }, (_, i) => `s${i}`).filter(backgroundSpeaks);
    expect(seeds.length).toBeGreaterThan(5);
    for (const seed of seeds) {
      const v = innerVoices(isak(5), { seed })[0]!;
      expect(["Odjuret", "Du", "Minnet", "Oron"]).toContain(v.name);
      expect(v.name).not.toBe("Klanen");
    }
  });

  it("bakgrunden upprepar sig inte i varje scen (Björns speltest 12 december)", () => {
    const seeds = Array.from({ length: 30 }, (_, i) => `scen${i}`);
    const nature = seeds.filter((seed) => innerVoices(isak(8), { seed }).some((v) => v.name === "Du")).length;
    expect(nature).toBeLessThan(seeds.length * 0.6);
  });

  it("hungrig läkarstudent: Minnet vet hur mycket blod en människa kan förlora", () => {
    const lines = innerCandidates(isak(3)).map((c) => c.line);
    expect(lines.some((l) => l.includes("hur mycket blod en människa kan förlora"))).toBe(true);
  });

  it("empati utan mänsklighet: förståelsen finns kvar, betänkligheterna inte", () => {
    const lines = innerCandidates(isak(10, { sheet: { ...isak(10).sheet, humanity: 3 } })).map((c) => c.line);
    expect(lines.some((l) => l.includes("Det förenklar saken"))).toBe(true);
  });

  it("scenens egna rader går före spelets egna i samma lager", () => {
    const node: { inner: InnerLine[] } = {
      inner: [{ voice: "Medicin", tier: "person", text: "Han andas regelbundet." }],
    };
    expect(innerVoices(isak(9), { node, seed: "x" })[0]!.line).toBe("Han andas regelbundet.");
  });

  it("samma frö ger samma röster, och en nyss läst rad tas inte igen när något annat finns", () => {
    const a = innerVoices(isak(5), { seed: "s" });
    expect(innerVoices(isak(5), { seed: "s" })).toEqual(a);
    const b = innerVoices(isak(5), { seed: "s", recent: [a[0]!.line] });
    expect(b[0]!.line).not.toBe(a[0]!.line);
  });

  it("en roll utan natur och koncept får ändå en röst", () => {
    const v = innerVoices(
      isak(9, { nature: null, concept: null, sheet: { ...isak(9).sheet, abilities: {} } }),
      {
        seed: "z",
      },
    );
    expect(v.length).toBeGreaterThan(0);
  });
});

describe("efteråt, också när samvetet inte prövas", () => {
  it("fyra sorter efter samvete och mänsklighet", () => {
    expect(aftermathKind(isak(5))).toBe("starkt");
    expect(
      aftermathKind(isak(5, { virtues: { conscience: 2 }, sheet: { ...isak(5).sheet, humanity: 5 } })),
    ).toBe("forsvagat");
    expect(
      aftermathKind(isak(5, { virtues: { conscience: 1 }, sheet: { ...isak(5).sheet, humanity: 5 } })),
    ).toBe("nastan-borta");
    expect(aftermathKind(isak(5, { sheet: { ...isak(5).sheet, humanity: 3 } }))).toBe("doende");
  });

  it("vårdaren försöker minnas den hen skadade; den döende väntar på något som inte kommer", () => {
    expect(aftermathLine(isak(5), "Janne Lund").line).toContain("Janne Lund");
    expect(aftermathLine(isak(5, { sheet: { ...isak(5).sheet, humanity: 2 } }), "x").line).toContain(
      "Det brukar komma nu",
    );
  });
});

describe("det inre livet P1: det som kommer tillbaka", () => {
  const trace = {
    person: "Marta Ek",
    kind: "skada",
    place: "soderport",
    note: "Hon svimmade.",
    nightsAgo: 1,
  };
  it("en människa rollen skadade nyligen kommer tillbaka som minne", () => {
    const c = innerCandidates(isak(8, { traces: [trace] }));
    expect(c.some((x) => x.line.includes("Marta Ek"))).toBe(true);
  });
  it("på samma plats blir minnet en relation och går före", () => {
    const c = innerCandidates(isak(8, { traces: [trace] }), null, { place: "soderport" });
    const hit = c.find((x) => x.line.includes("Marta Ek"));
    expect(hit?.tier).toBe("relation");
  });
  it("gamla skador kommer inte tillbaka", () => {
    const c = innerCandidates(isak(8, { traces: [{ ...trace, nightsAgo: 9 }] }));
    expect(c.some((x) => x.line.includes("Marta Ek"))).toBe(false);
  });
  it("svaret på vad som dröjer sig kvar ekar i självbilden", () => {
    const c = innerCandidates(isak(8, { insights: ["reflektion.kanslan"] }));
    expect(c.some((x) => x.tier === "minne" || x.tier === "person")).toBe(true);
  });
});

describe("det inre livet P2: Odjuret lär sig", () => {
  it("ingen vana, ingen inlärd frestelse", () => {
    expect(learnedBeast({ deedCounts: {} })).toBeNull();
  });
  it("frestelsen följer det rollen har gjort och blir mer förnuftig ju oftare", () => {
    const a = learnedBeast({ deedCounts: { "skadade-manniska": 2 } });
    const b = learnedBeast({ deedCounts: { "skadade-manniska": 5 } });
    const c = learnedBeast({ deedCounts: { "skadade-manniska": 4, "sog-ut": 4 } });
    expect(a).toContain("Något inom dig vill");
    expect(b).toContain("förra gången");
    expect(c).toContain("oansvarigt");
  });
});
