import { describe, expect, it } from "vitest";
import type { Sheet } from "../src/index.ts";
import {
  areaUpkeep,
  assetYield,
  boonTransition,
  capitalCap,
  chapterTick,
  DEFAULT_PROFILE,
  detect,
  disciplines,
  disguise,
  isDenied,
  markerEffect,
  mask,
  maxDomains,
  payout,
  physicalBonus,
  recognize,
  seekClue,
  sequenceRng,
  soakPool,
  spoil,
  tithe,
  traitPool,
} from "../src/index.ts";

function sheet(over: Partial<Sheet> = {}): Sheet {
  return {
    kind: "vampire",
    attributes: {
      strength: 2,
      dexterity: 2,
      stamina: 2,
      charisma: 3,
      manipulation: 3,
      appearance: 2,
      perception: 3,
      intelligence: 2,
      wits: 2,
    },
    abilities: { intimidation: 2, leadership: 2, performance: 2, awareness: 2, alertness: 1 },
    disciplines: {},
    willpowerPerm: 5,
    willpowerCur: 5,
    bloodCur: 8,
    humanity: 7,
    generation: 12,
    ...over,
  };
}

const use = (over: Partial<disciplines.UseState> = {}): disciplines.UseState => ({
  actor: {
    characterId: "a",
    personaId: "pa",
    sheet: sheet({ disciplines: { dominate: 2, presence: 2 }, generation: 11 }),
  },
  target: { characterId: "t", personaId: "pt", sheet: sheet({ willpowerCur: 4 }), virtues: { courage: 3 } },
  actorPerceivesTarget: true,
  eyeContact: true,
  observers: [],
  scene: { sceneId: "s", pace: "live", isElysium: false },
  profile: DEFAULT_PROFILE,
  ...over,
});

describe("fysiska Disciplines", () => {
  it("Celerity ger tärningar på Dexterity, Potence på Strength", () => {
    const s = sheet({ disciplines: { celerity: 2, potence: 3 } });
    expect(physicalBonus(s, "dexterity")).toBe(2);
    expect(physicalBonus(s, "strength")).toBe(3);
    expect(physicalBonus(s, "wits")).toBe(0);
    expect(traitPool(s, "strength", "intimidation")).toBe(2 + 2 + 3);
  });

  it("Fortitude ger absorption även mot Aggravated", () => {
    const s = sheet({ disciplines: { fortitude: 2 } });
    expect(soakPool(s, "lethal")).toBe(4);
    expect(soakPool(s, "aggravated")).toBe(2);
  });
});

describe("Auspex mot Obfuscate", () => {
  it("T22: Auspex 3 mot Obfuscate 2 slår Perception + Awareness mot svårighet 6", () => {
    const d = detect(
      sheet({ disciplines: { auspex: 3 } }),
      sheet({ disciplines: { obfuscate: 2 } }),
      sequenceRng([6, 2, 2, 2, 2]),
    );
    expect(d.tested).toBe(true);
    expect(d.observerRoll?.dice).toHaveLength(5);
    expect(d.success).toBe(true);
  });
});

describe("Dominate ●● Hypnos och Presence ●● Skräckblick", () => {
  it("Hypnos tar ett längre kommando med utlösare", () => {
    const text = "När klockan slår tolv går du till kaj fyra och väntar på mig vid pollaren";
    const out = disciplines.resolve(
      use(),
      { powerId: "dominate.mesmerize", text },
      sequenceRng([8, 9, 2, 2, 2]),
    );
    if (isDenied(out)) throw new Error(out.reason);
    expect(out.took).toBe(true);
    expect(out.responseWindows[0]!.pendingEffect.kind).toBe("mesmerized");
    expect(out.responseWindows[0]!.pendingEffect.duration).toBe("scene");
  });

  it("T24: Dominate från generation 11 mot generation 9 misslyckas utan att avslöja generationen", () => {
    const s = use({ target: { characterId: "t", personaId: "pt", sheet: sheet({ generation: 9 }) } });
    const out = disciplines.resolve(
      s,
      { powerId: "dominate.mesmerize", text: "Gå hem" },
      sequenceRng([10, 10, 10, 10, 10]),
    );
    if (isDenied(out)) throw new Error(out.reason);
    expect(out.took).toBe(false);
    expect(out.internalReason).toBe("generation_shield");
    expect(out.observations.find((o) => o.recipientCharacterId === "a")!.template).toBe(
      "discipline.dominate.slides_off",
    );
  });

  it("Skräckblickens svårighet är målets Wits + Courage och visas inte", () => {
    const p = disciplines.preview(use(), { powerId: "presence.dread_gaze" });
    if (isDenied(p)) throw new Error(p.reason);
    expect(p.difficulty).toBeNull();
    // Wits 2 + Courage 3 = 5. Charisma 3 + Intimidation 2 = 5 tärningar.
    const out = disciplines.resolve(use(), { powerId: "presence.dread_gaze" }, sequenceRng([5, 6, 1, 2, 3]));
    if (isDenied(out)) throw new Error(out.reason);
    expect(out.roll.total).toBe(1);
    expect(out.responseWindows[0]!.choices).toEqual(["play", "content_limit"]);
  });

  it("nivå 2 kräver två punkter", () => {
    const s = use({
      actor: { characterId: "a", personaId: "pa", sheet: sheet({ disciplines: { presence: 1 } }) },
    });
    expect(isDenied(disciplines.resolve(s, { powerId: "presence.dread_gaze" }, sequenceRng([])))).toBe(true);
  });
});

describe("igenkänning och masker", () => {
  it("T31: nytt namn med samma utseende känns igen direkt av den som har nivå 1", () => {
    const r = recognize(sheet(), 1, { sameAppearance: true, cover: "none", strength: 0 }, sequenceRng([]));
    expect(r.recognized).toBe(true);
  });

  it("T32: en Obfuscate 3-mask känns inte igen av nivå 5 utan Auspex", () => {
    const bearer = sheet({ disciplines: { obfuscate: 3 } });
    const r = recognize(
      sheet(),
      5,
      { sameAppearance: true, cover: "mask", strength: 3 },
      sequenceRng([10, 10, 10]),
      bearer,
    );
    expect(r.recognized).toBe(false);
  });

  it("Auspex 4 kan se igenom en mask", () => {
    const bearer = sheet({ disciplines: { obfuscate: 3 } });
    const r = recognize(
      sheet({ disciplines: { auspex: 4 } }),
      2,
      { sameAppearance: true, cover: "mask", strength: 3 },
      sequenceRng([7, 2, 2, 2, 2]),
      bearer,
    );
    expect(r.sawThroughMask).toBe(true);
  });

  it("förklädnad: svårighet 6 + styrkan, med bonus för hög nivå", () => {
    const r = recognize(
      sheet(),
      4,
      { sameAppearance: true, cover: "disguise", strength: 2 },
      sequenceRng([8, 8, 2, 2, 2, 2]),
    );
    expect(r.roll?.dice).toHaveLength(3 + 1 + 2);
    expect(r.recognized).toBe(true);
  });

  it("Nosferatu utan Obfuscate kan inte förkläda sig", () => {
    expect(disguise(sheet(), "nosferatu", sequenceRng([]))).toBeNull();
    expect(mask(sheet({ disciplines: { obfuscate: 2 } }), sequenceRng([]))).toBeNull();
  });
});

describe("ekonomi", () => {
  it("T38: Industri nivå 3 med furstens tionde 10 % ger 6 K och 3 I, 0,6 K till fursten", () => {
    const y = assetYield("industry", 3, 0);
    expect(y.capital).toBe(600);
    expect(y.influence).toBe(300);
    expect(y.sphere).toBe("industri");
    const t = tithe(y.capital);
    expect(t).toBe(60);
    expect(payout(y.capital - t)).toEqual({ whole: 5, rest: 40 });
    expect(payout(t)).toEqual({ whole: 0, rest: 60 });
  });

  it("avkastningen halveras vid Exponering 7", () => {
    expect(assetYield("bank", 2, 7).capital).toBe(300);
  });

  it("underhåll, tak och gränser", () => {
    expect(areaUpkeep(1)).toBe(2);
    expect(areaUpkeep(3)).toBe(2 + 3 + 4);
    expect(capitalCap(2)).toBe(60);
    expect(maxDomains(4, 3)).toBe(5);
    expect(spoil(5)).toBe(3);
  });
});

describe("tjänsteskulder och status", () => {
  const b = {
    status: "proposed" as const,
    proposedBy: "debtor" as const,
    transferable: false,
    witnessed: true,
  };

  it("den andra parten bekräftar", () => {
    expect(boonTransition(b, "accept", "debtor")).toHaveProperty("denied");
    expect(boonTransition(b, "accept", "creditor")).toEqual({ status: "active", negativeMarker: false });
  });

  it("en vägran av en bevittnad skuld ger en negativ markör", () => {
    expect(boonTransition({ ...b, status: "invoked" }, "refuse", "debtor")).toEqual({
      status: "broken",
      negativeMarker: true,
    });
  });

  it("en skuld som inte får överlåtas kan inte överlåtas", () => {
    expect(boonTransition({ ...b, status: "active" }, "transfer", "creditor")).toHaveProperty("denied");
  });

  it("tre markörer av samma slag ändrar Status med 1", () => {
    expect(markerEffect({ positive: 4, negative: 2 })).toEqual({
      change: 1,
      consumePositive: 3,
      consumeNegative: 0,
    });
    expect(markerEffect({ positive: 0, negative: 3 }).change).toBe(-1);
  });
});

describe("scenarier", () => {
  it("klockor flyttas vid kapitelskiftet och ett fullt ur föreslår avslut", () => {
    const t = chapterTick(
      [
        { key: "kris", steps: 6, value: 5, perChapter: 1 },
        { key: "sheriff", steps: 6, value: 3, perChapter: 0 },
      ],
      1,
      4,
    );
    expect(t.clocks[0]!.value).toBe(6);
    expect(t.proposeEnd).toBe("clock:kris");
  });

  it("efter maxlängden föreslås upplösning", () => {
    expect(chapterTick([], 4, 4).proposeEnd).toBe("max_chapters");
  });

  it("en ledtråd som kräver Auspex 3 går inte att söka utan den", () => {
    const req = {
      pool: ["perception", "empathy"] as const,
      difficulty: 7,
      discipline: { name: "auspex" as const, min: 3 },
    };
    expect(seekClue(sheet(), req, sequenceRng([])).roll).toBeNull();
    expect(seekClue(sheet({ disciplines: { auspex: 3 } }), req, sequenceRng([9, 2, 2])).found).toBe(true);
  });
});
