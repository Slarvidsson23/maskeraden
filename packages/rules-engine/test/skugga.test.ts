import { describe, expect, it } from "vitest";
import {
  demandProblem,
  sequenceRng,
  shadow,
  shadowDifficulty,
  type Sheet,
  type ShadowTarget,
} from "../src/index.ts";

function sheet(dex: number, stealth: number): Sheet {
  return {
    kind: "vampire",
    attributes: {
      strength: 2,
      dexterity: dex,
      stamina: 2,
      charisma: 2,
      manipulation: 2,
      appearance: 2,
      perception: 2,
      intelligence: 2,
      wits: 2,
    },
    abilities: { stealth },
    disciplines: {},
    willpowerPerm: 5,
    willpowerCur: 5,
    bloodCur: 8,
    humanity: 7,
    generation: 12,
  };
}

const target: ShadowTarget = {
  perception: 3,
  alertness: 2,
  facts: [
    { field: "klan", value: "Ventrue" },
    { field: "tillhåll", value: "Har sitt tillhåll någonstans i Majorna" },
    { field: "jaktmark", value: "Jagar oftast i Söderport" },
    { field: "människa", value: "Besöker Karin (syster)" },
  ],
};

describe("att skugga någon", () => {
  it("svårigheten följer målets vaksamhet, mellan 5 och 9", () => {
    expect(shadowDifficulty({ perception: 3, alertness: 2 })).toBe(7);
    expect(shadowDifficulty({ perception: 1, alertness: 0 })).toBe(5);
    expect(shadowDifficulty({ perception: 5, alertness: 5 })).toBe(9);
  });

  it("ett lyckat slag ger en sak i fast ordning: först var hen jagar", () => {
    const out = shadow(sheet(3, 2), target, [], sequenceRng([8, 2, 3, 4, 5]));
    expect(out.roll.result).toBe("success");
    expect(out.learned.map((f) => f.field)).toEqual(["jaktmark"]);
    expect(out.noticed).toBe("no");
  });

  it("det rollen redan vet hoppas över, och tre framgångar ger två saker men klanen bara som sista", () => {
    const out = shadow(sheet(3, 2), target, ["jaktmark"], sequenceRng([8, 9, 10, 4, 5]));
    expect(out.roll.total).toBeGreaterThanOrEqual(3);
    expect(out.learned.map((f) => f.field)).toEqual(["tillhåll", "människa"]);
  });

  it("den som misslyckas mot en vaksam lär sig inget och kan bli märkt, och en etta ensam avslöjar vem", () => {
    const fail = shadow(sheet(2, 1), target, [], sequenceRng([2, 3, 4]));
    expect(fail.learned).toEqual([]);
    expect(fail.noticed).toBe("felt");
    const botch = shadow(sheet(2, 1), target, [], sequenceRng([1, 3, 4]));
    expect(botch.noticed).toBe("seen");
  });
});

describe("att pressa någon", () => {
  it("kravet är mellan 1 och 20 K", () => {
    expect(demandProblem(0)).not.toBeNull();
    expect(demandProblem(3)).toBeNull();
    expect(demandProblem(21)).not.toBeNull();
    expect(demandProblem(2.5)).not.toBeNull();
  });
});
