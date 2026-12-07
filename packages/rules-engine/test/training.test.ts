import { describe, expect, it } from "vitest";
import type { Sheet } from "../src/index.ts";
import { isKnowledge, sequenceRng, train, trainingPartner, trainingThreshold } from "../src/index.ts";

const sheet: Sheet = {
  kind: "vampire",
  attributes: {
    strength: 3,
    dexterity: 2,
    stamina: 2,
    charisma: 2,
    manipulation: 2,
    appearance: 2,
    perception: 2,
    intelligence: 3,
    wits: 2,
  },
  abilities: { brawl: 1 },
  disciplines: {},
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 5,
  humanity: 7,
};

describe("träning", () => {
  it("tröskeln är (nuvarande + 1) × 3", () => {
    expect(trainingThreshold(0)).toBe(3);
    expect(trainingThreshold(2)).toBe(9);
  });

  it("Brawl tränas med Strength, Knowledges med Intelligence", () => {
    expect(trainingPartner("brawl")).toBe("strength");
    expect(trainingPartner("occult")).toBe("intelligence");
    expect(isKnowledge("occult")).toBe(true);
  });

  it("nettoframgångar blir framsteg, med bonus för rum och lärare", () => {
    const r = train(sheet, "brawl", { room: true }, sequenceRng([7, 8, 2, 2, 1]));
    expect(r.roll.dice).toHaveLength(5);
    expect(r.gained).toBe(1);
    const t = train(sheet, "brawl", { teacher: true }, sequenceRng([7, 8, 9, 2, 2, 2]));
    expect(t.gained).toBe(3);
  });

  it("ett genomfört pass ger alltid ett steg; bara en botch ger inget (M4)", () => {
    expect(train(sheet, "brawl", {}, sequenceRng([2, 3, 4, 5])).gained).toBe(1);
    expect(train(sheet, "brawl", {}, sequenceRng([1, 3, 4, 5])).gained).toBe(0);
  });
});
