import { describe, expect, it } from "vitest";
import {
  ageTierAfter,
  ageTierOf,
  arrivalOf,
  applyInterlude,
  checkInterludeAnswers,
  grantPoints,
  type Interlude,
  interludeOptions,
  type SheetPoints,
  wearAfter,
} from "../src/index.ts";

const sheet = (): SheetPoints => ({
  attributes: {
    strength: 2,
    dexterity: 3,
    stamina: 2,
    charisma: 3,
    manipulation: 2,
    appearance: 2,
    perception: 3,
    intelligence: 2,
    wits: 3,
  },
  abilities: { brawl: 3, melee: 2, etiquette: 1 },
  disciplines: { celerity: 1, potence: 2, presence: 1 },
  backgrounds: { resources: 2, contacts: 1 },
  virtues: { conscience: 3, self_control: 3, courage: 4 },
  humanity: 6,
  willpower: 4,
});
const rules = { freebies: 30, moveLimit: 3, era: "1666" as const, clan: "brujah" as const };

describe("mellanspelet (G8)", () => {
  it("köper med fripoäng till bokens pris", () => {
    const r = applyInterlude(
      sheet(),
      [
        { kind: "discipline", key: "potence", dots: 1 },
        { kind: "ability", key: "melee", dots: 2 },
        { kind: "willpower", dots: 3 },
        { kind: "attribute", key: "wits", dots: 1 },
        { kind: "background", key: "resources", dots: 1 },
      ],
      [],
      rules,
    );
    expect(r.issues).toEqual([]);
    expect(r.spent).toBe(7 + 4 + 3 + 5 + 1);
    expect(r.sheet.disciplines.potence).toBe(3);
    expect(r.sheet.willpower).toBe(7);
  });

  it("nekar mer än budgeten och värden över taket", () => {
    const r = applyInterlude(sheet(), [{ kind: "attribute", key: "strength", dots: 4 }], [], rules);
    expect(r.ok).toBe(false);
    expect(r.issues.join(" ")).toMatch(/högre än 5/);
    const r2 = applyInterlude(
      sheet(),
      [
        { kind: "discipline", key: "potence", dots: 3 },
        { kind: "attribute", key: "wits", dots: 2 },
      ],
      [],
      rules,
    );
    expect(r2.issues.join(" ")).toMatch(/Det kostar 31 fripoäng/);
  });

  it("säljer inte discipliner utanför klanen, generation eller förmågor ur fel tid", () => {
    const r = applyInterlude(
      sheet(),
      [
        { kind: "discipline", key: "dominate", dots: 1 },
        { kind: "background", key: "generation", dots: 1 },
        { kind: "ability", key: "computer", dots: 1 },
      ],
      [],
      rules,
    );
    expect(r.issues).toHaveLength(3);
    expect(r.spent).toBe(0);
  });

  it("flyttar punkter inom en grupp, men högst så många som åren tillåter", () => {
    const ok = applyInterlude(
      sheet(),
      [],
      [{ kind: "ability", from: "brawl", to: "etiquette", dots: 2 }],
      rules,
    );
    expect(ok.issues).toEqual([]);
    expect(ok.sheet.abilities).toEqual({ brawl: 1, melee: 2, etiquette: 3 });
    const tooMany = applyInterlude(
      sheet(),
      [],
      [
        { kind: "ability", from: "brawl", to: "etiquette", dots: 2 },
        { kind: "background", from: "resources", to: "allies", dots: 2 },
      ],
      rules,
    );
    expect(tooMany.issues.join(" ")).toMatch(/högst 3/);
    const empty = applyInterlude(
      sheet(),
      [],
      [{ kind: "ability", from: "occult", to: "melee", dots: 1 }],
      rules,
    );
    expect(empty.ok).toBe(false);
  });

  it("ger punkter utan kostnad men inte över taket", () => {
    const s = grantPoints(
      sheet(),
      [
        { kind: "ability", key: "etiquette", dots: 1 },
        { kind: "ability", key: "brawl", dots: 5 },
      ],
      rules,
    );
    expect(s.abilities.etiquette).toBe(2);
    expect(s.abilities.brawl).toBe(5);
  });

  it("vaknar där det sista svaret säger, och åldras med alla sina år (G10)", () => {
    const base = {
      id: "prov",
      from: 2,
      to: 3,
      template: "viktoriansk-1848",
      era: "1848" as const,
      years: 182,
      freebies: 45,
      moveLimit: 4,
      arrival: "elysiet-vid-seine",
      title: "",
      intro: "",
      outro: "",
      questions: [],
    };
    expect(arrivalOf(base, [{ id: "a", label: "", text: "" }])).toBe("elysiet-vid-seine");
    expect(arrivalOf(base, [{ id: "a", label: "", text: "", arrival: "st-katharine" }])).toBe("st-katharine");
    expect(ageTierOf(base)).toBe("ancilla");
    expect(ageTierOf({ ...base, undeadYears: 404 })).toBe("elder");
  });

  it("åldras och slits med åren", () => {
    expect(ageTierAfter(0)).toBe("fledgling");
    expect(ageTierAfter(222)).toBe("ancilla");
    expect(ageTierAfter(438)).toBe("elder");
    expect(wearAfter(0, 222, false)).toBe(2);
    expect(wearAfter(3, 222, true)).toBe(7);
    expect(wearAfter(9, 222, true)).toBe(10);
  });

  it("visar och prövar bara svar som hör till arvet", () => {
    const i: Interlude = {
      id: "prov",
      from: 1,
      to: 2,
      template: "europa-1666",
      era: "1666",
      years: 222,
      freebies: 30,
      moveLimit: 3,
      arrival: "casa-hardestadt",
      title: "",
      intro: "",
      outro: "",
      questions: [
        {
          id: "q",
          text: "Vem?",
          options: [
            { id: "a", label: "A", text: "" },
            { id: "b", label: "B", text: "", requires: "giovanni-1:japheth-lever" },
            { id: "c", label: "C", text: "", unless: "giovanni-1:japheth-lever" },
          ],
        },
      ],
    };
    expect(interludeOptions(i.questions[0]!, []).map((o) => o.id)).toEqual(["a", "c"]);
    expect(checkInterludeAnswers(i, { q: "b" }, []).ok).toBe(false);
    expect(checkInterludeAnswers(i, { q: "b" }, ["giovanni-1:japheth-lever"]).ok).toBe(true);
    expect(checkInterludeAnswers(i, {}, []).error).toMatch(/Svara/);
  });
});
