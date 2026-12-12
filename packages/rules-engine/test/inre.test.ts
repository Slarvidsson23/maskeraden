import { describe, expect, it } from "vitest";
import {
  aftermathKind,
  aftermathLine,
  HUNGER_STAGES,
  hungerLevel,
  hungerStage,
  innerCandidates,
  innerVoices,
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
    for (const seed of ["a", "b", "c", "d", "e", "f"]) {
      const v = innerVoices(isak(5), { seed })[0]!;
      expect(["Odjuret", "Du", "Minnet", "Oron"]).toContain(v.name);
      expect(v.name).not.toBe("Klanen");
    }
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
    expect(aftermathLine(isak(5), "Mannen på nattbussen").line).toContain("mannen på nattbussen");
    expect(aftermathLine(isak(5, { sheet: { ...isak(5).sheet, humanity: 2 } }), "x").line).toContain(
      "Det brukar komma nu",
    );
  });
});
