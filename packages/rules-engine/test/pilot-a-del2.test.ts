import { describe, expect, it } from "vitest";
import type { Sheet } from "../src/index.ts";
import {
  business,
  crossReference,
  describe as senses,
  discoverTrace,
  HOUND_POOL,
  investigateScene,
  maxHounds,
  sequenceRng,
  traceDifficulty,
  validateStory,
  wantedLevelAllowed,
  type Story,
} from "../src/index.ts";

function sheet(over: Partial<Sheet> = {}): Sheet {
  return {
    kind: "vampire",
    attributes: {
      strength: 2,
      dexterity: 2,
      stamina: 2,
      charisma: 2,
      manipulation: 2,
      appearance: 2,
      perception: 3,
      intelligence: 3,
      wits: 2,
    },
    abilities: { investigation: 2, alertness: 1, finance: 2 },
    disciplines: {},
    willpowerPerm: 5,
    willpowerCur: 5,
    bloodCur: 8,
    humanity: 7,
    generation: 12,
    ...over,
  };
}

describe("spår och sheriffen", () => {
  it("svårigheten är 7 − allvar + bevakning, mellan 3 och 9", () => {
    expect(traceDifficulty(1)).toBe(6);
    expect(traceDifficulty(5)).toBe(3);
    expect(traceDifficulty(0, 4)).toBe(9);
  });

  it("en hund slår med fast pott och två extra tärningar", () => {
    const r = discoverTrace({ pool: HOUND_POOL, hound: true }, 1, sequenceRng([6, 2, 2, 2, 2, 2, 2]));
    expect(r.dice).toHaveLength(7);
    expect(r.result).toBe("success");
  });

  it("brottsplatsen blir svårare för varje natt, högst 9", () => {
    const r = investigateScene(sheet(), 5, sequenceRng([9, 9, 8, 2, 2]));
    expect(r.roll.dice).toHaveLength(5);
    expect(r.found).toBe(2);
    expect(investigateScene(sheet(), 0, sequenceRng([6, 6, 6, 1, 2])).found).toBe(2);
  });

  it("register, hundar och efterlysning", () => {
    expect(crossReference(sheet(), sequenceRng([6, 2, 2, 2, 2])).ok).toBe(true);
    expect(maxHounds(2)).toBe(3);
    expect(wantedLevelAllowed(3)).toBe(true);
    expect(wantedLevelAllowed(4)).toBe(false);
  });
});

describe("sinnesbeskrivningar", () => {
  const target = {
    shortDesc: "en man i rock",
    appearance: "",
    sheet: sheet({ generation: 9, humanity: 4 }),
    blush: false,
    obfuscated: "no" as const,
    presenceActive: false,
  };

  it("en dold persona som inte upptäckts beskrivs inte alls", () => {
    expect(senses(sheet(), { ...target, obfuscated: "unseen" })).toBeNull();
  });

  it("Auspex hör att hjärtat inte slår och känner blodets ålder i tre lägen", () => {
    const d = senses(sheet({ disciplines: { auspex: 1 } }), target)!;
    expect(d.short[1]!.text).toContain("Inga andetag");
    expect(d.more.find((l) => l.sense === "blod")!.text).toContain("äldre");
  });

  it("Blush of Health ser levande ut", () => {
    const d = senses(sheet(), { ...target, blush: true })!;
    expect(d.short[1]!.text).toContain("hjärta som slår");
  });
});

describe("affärer", () => {
  it("framgångar blir kapital, högst Resources + 1", () => {
    expect(business(sheet(), 1, "intelligence", sequenceRng([7, 8, 9, 10, 2])).capital).toBe(2);
    expect(business(sheet(), 3, "intelligence", sequenceRng([2, 2, 2, 2, 2])).capital).toBe(0);
  });
});

describe("fördröjda följder i stories", () => {
  it("en följd kan inte schemaläggas längre än fyra veckor fram", () => {
    const s: Story = {
      id: "x",
      version: 1,
      title: "X",
      teaser: "",
      type: "street",
      area: "kajerna",
      themes: [],
      hours: 1,
      cooldown: "chapter",
      entry: "a",
      nodes: {
        a: {
          id: "a",
          text: "A",
          choices: [
            {
              id: "c",
              label: "C",
              outcomes: {
                auto: { next: "END", effects: [{ type: "later", nights: 40, note: "", effects: [] }] },
              },
            },
          ],
        },
      },
    };
    expect(validateStory(s)).toHaveLength(1);
  });
});
