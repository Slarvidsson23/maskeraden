import { describe, expect, it } from "vitest";
import {
  canFire,
  canPerceive,
  clash,
  ERA_WEAPONS,
  firearmsInEra,
  FOES,
  meets,
  type Sheet,
  sequenceRng,
  shotPool,
  type StoryContext,
  weaponDamagePool,
} from "../src/index.ts";

const sheet = (over: Partial<Sheet> = {}): Sheet =>
  ({
    kind: "vampire",
    attributes: {
      strength: 3,
      dexterity: 3,
      stamina: 2,
      charisma: 2,
      manipulation: 2,
      appearance: 2,
      perception: 2,
      intelligence: 2,
      wits: 2,
    },
    abilities: { firearms: 2 },
    disciplines: {},
    willpowerPerm: 5,
    willpowerCur: 5,
    bloodCur: 8,
    humanity: 6,
    ...over,
  }) as Sheet;

describe("vapen per epok (G9)", () => {
  it("1444 har inga krutvapen, 1666 har pistol och musköt", () => {
    expect(firearmsInEra("1444")).toEqual([]);
    expect(firearmsInEra("1666").sort()).toEqual(["flintlaspistol", "muskot"]);
    expect(firearmsInEra("nutid")).toEqual([]);
  });

  it("flintlåspistolen: varje tur med träning, varannan utan", () => {
    const p = ERA_WEAPONS["1666"].flintlaspistol!;
    expect(canFire(p, 2, 1).ok).toBe(true);
    expect(canFire(p, 0, 1).ok).toBe(false);
    expect(canFire(p, 0, 2).ok).toBe(true);
  });

  it("musköten: var tredje tur, och inte alls utan träning", () => {
    const m = ERA_WEAPONS["1666"].muskot!;
    expect(canFire(m, 1, 2).ok).toBe(false);
    expect(canFire(m, 1, 3).ok).toBe(true);
    expect(canFire(m, 0, 9).reason).toMatch(/utan att ha lärt dig/);
  });

  it("skottet slås med Smidighet + Skjutvapen, skadan är fast; värjan tar Styrka", () => {
    const s = sheet();
    expect(shotPool(s)).toBe(5);
    expect(weaponDamagePool(ERA_WEAPONS["1666"].flintlaspistol!, s, 2)).toBe(8);
    expect(weaponDamagePool(ERA_WEAPONS["1666"].muskot!, s)).toBe(8);
    expect(weaponDamagePool(ERA_WEAPONS["1666"].varja!, s)).toBe(5);
    expect(canFire(ERA_WEAPONS["1666"].varja!, 3, 9).ok).toBe(false);
  });
});

describe("Lupiner och andar (G9)", () => {
  it("en ande syns bara med Auspex 2, och den som inte ser den kan inte träffa den", () => {
    expect(canPerceive(FOES.ande, sheet())).toBe(false);
    expect(canPerceive(FOES.ande, sheet({ disciplines: { auspex: 2 } }))).toBe(true);
    const blind = clash(FOES.ande, sheet(), 6, sequenceRng([10, 10, 10, 10]));
    expect(blind.won).toBe(false);
    expect(blind.successes).toBe(0);
  });

  it("ett enda slag som träffar driver bort en ande", () => {
    const r = clash(FOES.ande, sheet({ disciplines: { auspex: 2 } }), 2, sequenceRng([8, 2, 3, 3, 3, 3]));
    expect(r.won).toBe(true);
  });

  it("en Lupin river aggraverat, och silver räknar varje framgång dubbelt", () => {
    const dice = [8, 8, 3, 3, 3, 3, 9, 9, 9, 2, 2, 2, 2, 2, 2];
    const plain = clash(FOES.lupin, sheet(), 6, sequenceRng(dice));
    expect(plain.won).toBe(false);
    expect(plain.harmType).toBe("aggravated");
    expect(plain.harm).toBe(3);
    const silver = clash(FOES.lupin, sheet(), 6, sequenceRng(dice), { silver: true });
    expect(silver.successes).toBe(4);
    expect(silver.won).toBe(true);
    expect(silver.harm).toBe(0);
  });
});

describe("rivalens klocka (G9)", () => {
  const ctx = (flags: Record<string, boolean>): StoryContext =>
    ({ sheet: sheet(), clan: "brujah", selfControl: 3, flags }) as StoryContext;
  it("räknar satta flaggor med prefixet", () => {
    const c = { type: "count" as const, prefix: "europa.r-", min: 2 };
    expect(meets(ctx({ "europa.r-bok": true }), c)).toBe(false);
    expect(meets(ctx({ "europa.r-bok": true, "europa.r-lejonen": true, "annat.r-x": true }), c)).toBe(true);
    expect(meets(ctx({ "europa.r-bok": true, "europa.r-lejonen": false }), c)).toBe(false);
    expect(meets(ctx({ "europa.r-a": true, "europa.r-b": true, "europa.r-c": true }), { ...c, max: 2 })).toBe(
      false,
    );
  });
});
