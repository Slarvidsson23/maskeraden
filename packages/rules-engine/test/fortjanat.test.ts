import { describe, expect, it } from "vitest";
import type { Story, StoryContext } from "../src/index.ts";
import {
  choose,
  dossierTraitBonus,
  EARNED_TRAITS,
  earnedTraits,
  isDenied,
  isHungry,
  sequenceRng,
  traitDice,
  traitInsight,
  traitInsightKey,
  viewNode,
} from "../src/index.ts";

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
  abilities: { intimidation: 1 },
  disciplines: {},
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 4,
  humanity: 7,
  generation: 13,
};
const ctx = (traits: string[] = [], blood = 4): StoryContext => ({
  sheet: { ...sheet, bloodCur: blood },
  clan: "brujah",
  selfControl: 3,
  flags: {},
  insights: traits.map((t) => traitInsightKey(t as never)),
});

const base = { courtDone: 0, beastTook: 0, beastHeld: 0, dossierFacts: 0, humanity: 7 };

describe("egenskaper som man förtjänar", () => {
  it("varje egenskap har en fördel och en baksida", () => {
    for (const t of Object.values(EARNED_TRAITS)) {
      expect(t.advantage.length).toBeGreaterThan(10);
      expect(t.drawback.length).toBeGreaterThan(10);
      expect(traitInsight(t.key).text).toContain("Baksida:");
    }
  });

  it("rollen får dem av det hon gör", () => {
    expect(earnedTraits(base)).toEqual([]);
    expect(earnedTraits({ ...base, courtDone: 2 })).toEqual(["kand-i-elysium"]);
    expect(earnedTraits({ ...base, beastTook: 1, beastHeld: 1 })).toEqual(["hungrig-blick"]);
    expect(earnedTraits({ ...base, dossierFacts: 4 })).toEqual(["fragar-runt"]);
    expect(earnedTraits({ ...base, humanity: 5 })).toEqual(["odjurets-rost"]);
  });

  it("Känd i Elysium: en tärning extra vid hovet, men det enskilda blir svårare", () => {
    const c = ctx(["kand-i-elysium"]);
    expect(traitDice(c, ["attributes.charisma"], "court", "public")).toEqual({ dice: 1, difficulty: 0 });
    expect(traitDice(c, ["attributes.charisma"], "court", "private")).toEqual({ dice: 1, difficulty: 1 });
    expect(traitDice(c, ["attributes.charisma"], "street", "private")).toEqual({ dice: 0, difficulty: 0 });
  });

  it("Hungrig blick: skrämmer bättre, men hungern kommer tidigare", () => {
    // Självbehärskning 3: hungrig under 4 blod, med hungrig blick under 5.
    expect(isHungry(ctx([], 4))).toBe(false);
    expect(isHungry(ctx(["hungrig-blick"], 4))).toBe(true);
    expect(traitDice(ctx(["hungrig-blick"]), ["abilities.intimidation"]).dice).toBe(1);
  });

  it("Den som frågar runt och Odjurets röst ändrar slagen mot bifigurerna", () => {
    expect(dossierTraitBonus(ctx(["fragar-runt"]), "investigate")).toBe(1);
    expect(dossierTraitBonus(ctx(["fragar-runt"]), "press")).toBe(-1);
    expect(dossierTraitBonus(ctx(["odjurets-rost"]), "press")).toBe(1);
  });

  it("slaget i berättelsen räknar med egenskaperna", () => {
    const story: Story = {
      id: "prov",
      version: 1,
      title: "Prov",
      teaser: "…",
      type: "lore",
      register: "court",
      area: "gamla-stan",
      themes: [],
      hours: 0,
      cooldown: "once",
      entry: "start",
      nodes: {
        start: {
          id: "start",
          text: "…",
          choices: [
            {
              id: "tala",
              label: "Tala.",
              audience: "public",
              roll: { pool: ["attributes.charisma"], difficulty: 6 },
              outcomes: { success: { next: "END" }, failure: { next: "END" } },
            },
          ],
        },
      },
    };
    expect(viewNode(story, "start", ctx(["kand-i-elysium"]))!.choices[0]!.helps).toContain(
      "Du slår 3 tärningar.",
    );
    // Tre tärningar slås med egenskapen; två utan.
    const r = choose(story, "start", "tala", ctx(["kand-i-elysium"]), sequenceRng([1, 1, 7]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.roll?.dice).toHaveLength(3);
  });
});
