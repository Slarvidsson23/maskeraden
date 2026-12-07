import { describe, expect, it } from "vitest";
import type { HuntInput, Sheet } from "../src/index.ts";
import { hunt, huntDifficulty, isDenied, sequenceRng } from "../src/index.ts";

const sheet = (over: Partial<Sheet> = {}): Sheet => ({
  kind: "vampire",
  attributes: {
    strength: 2,
    dexterity: 2,
    stamina: 2,
    charisma: 2,
    manipulation: 2,
    appearance: 2,
    perception: 3,
    intelligence: 2,
    wits: 2,
  },
  abilities: { streetwise: 2 },
  disciplines: {},
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 5,
  humanity: 7,
  generation: 13,
  ...over,
});

const input = (over: Partial<HuntInput> = {}): HuntInput => ({
  sheet: sheet(),
  clan: "toreador",
  bloodMax: 10,
  selfControl: 3,
  area: { huntDifficulty: 6, capacityLeft: 20, exposure: 0 },
  rights: "commons",
  method: "streetwise",
  desired: 2,
  failuresTonight: 0,
  ...over,
});

const ok = (x: ReturnType<typeof hunt>) => {
  if (isDenied(x)) throw new Error(x.reason);
  return x;
};

describe("jakt", () => {
  it("lyckad jakt på en allmänning ger det man ber om, inom säkert uttag", () => {
    const o = ok(hunt(input(), sequenceRng([7, 8, 2, 2, 2])));
    expect(o.blood).toBe(2);
    expect(o.vessel).toBe("fine");
    expect(o.traces).toEqual([]);
  });

  it("T11: generation 12, Self-Control 3, blod 3 kräver hungerprov (3 < 4)", () => {
    const o = ok(
      hunt(
        input({ sheet: sheet({ bloodCur: 3, generation: 12 }), bloodMax: 11 }),
        sequenceRng([7, 8, 2, 2, 2, /* hungerprov 3 tärningar mot 4: */ 5, 2, 2]),
      ),
    );
    expect(o.hunger.required).toBe(true);
    expect(o.hunger.lostControl).toBe(false);
    expect(o.blood).toBe(2);
  });

  it("misslyckat hungerprov: hon dricker tills poolen är full och bytet hamnar på sjukhus", () => {
    const o = ok(hunt(input({ sheet: sheet({ bloodCur: 3 }) }), sequenceRng([7, 8, 2, 2, 2, 2, 3, 1])));
    expect(o.hunger.lostControl).toBe(true);
    expect(o.blood).toBe(7);
    expect(o.vessel).toBe("hospital");
    expect(o.exposureDelta).toBe(1);
  });

  it("ett dött byte höjer Exponeringen med 2 och kräver ett samvetsprov", () => {
    const o = ok(
      hunt(input({ sheet: sheet({ bloodCur: 0 }), selfControl: 1 }), sequenceRng([7, 8, 2, 2, 2])),
    );
    expect(o.blood).toBe(10);
    expect(o.vessel).toBe("dead");
    expect(o.exposureDelta).toBe(2);
    expect(o.humanityCheck).toBe(true);
  });

  it("T12: jakt utan jakträtt ger blod och en spårpost för tjuvjakt", () => {
    const o = ok(hunt(input({ rights: "none" }), sequenceRng([7, 8, 2, 2, 2])));
    expect(o.blood).toBe(2);
    expect(o.traces).toContainEqual({ kind: "poaching", severity: 1 });
  });

  it("en botch ger en komplikation och Exponering", () => {
    const o = ok(hunt(input(), sequenceRng([1, 2, 3, 4, 5, /* komplikation: */ 2])));
    expect(o.roll.result).toBe("botch");
    expect(o.complication).toBe("camera");
    expect(o.exposureDelta).toBe(1);
    expect(o.blood).toBe(0);
  });

  it("våldsam jakt som botchar höjer Exponeringen mer", () => {
    const s = sheet({ abilities: { brawl: 2 } });
    const o = ok(hunt(input({ sheet: s, method: "alleycat" }), sequenceRng([1, 2, 3, 4, 1])));
    expect(o.exposureDelta).toBe(2);
  });

  it("jakt är förbjuden i Elysium", () => {
    const r = hunt(input({ rights: "forbidden" }), sequenceRng([]));
    expect(isDenied(r) && r.reason).toBe("Jakt är förbjuden här.");
  });

  it("den som är mätt kan inte jaga", () => {
    expect(isDenied(hunt(input({ sheet: sheet({ bloodCur: 10 }) }), sequenceRng([])))).toBe(true);
  });

  it("svårigheten: Exponering, uttömt område, misslyckanden, Nosferatu utan Obfuscate och Humanity", () => {
    const base = input();
    expect(huntDifficulty(base)).toBe(6);
    expect(huntDifficulty({ ...base, area: { ...base.area, exposure: 3 } })).toBe(7);
    expect(huntDifficulty({ ...base, area: { ...base.area, exposure: 5 } })).toBe(8);
    expect(huntDifficulty({ ...base, area: { huntDifficulty: 4, capacityLeft: 5, exposure: 7 } })).toBe(8);
    expect(huntDifficulty({ ...base, area: { ...base.area, capacityLeft: 0 } })).toBe(8);
    expect(huntDifficulty({ ...base, failuresTonight: 2 })).toBe(8);
    expect(huntDifficulty({ ...base, clan: "nosferatu" })).toBe(8);
    expect(huntDifficulty({ ...base, sheet: sheet({ humanity: 4 }) })).toBe(7);
  });

  it("Fame och Domain sänker svårigheten men aldrig under 3", () => {
    const base = input({ rights: "domain", backgrounds: { fame: 2, domain: 3 } });
    expect(huntDifficulty(base)).toBe(3);
  });

  it("Herd ger fler tärningar", () => {
    const o = ok(hunt(input({ backgrounds: { herd: 2 } }), sequenceRng([7, 8, 2, 2, 2, 2, 2])));
    expect(o.roll.dice).toHaveLength(7);
  });

  it("bytet ger aldrig mer än områdets återstående kapacitet", () => {
    const o = ok(
      hunt(
        input({ desired: 5, area: { huntDifficulty: 6, capacityLeft: 1, exposure: 0 } }),
        sequenceRng([7, 8, 9, 2, 2]),
      ),
    );
    expect(o.blood).toBe(1);
  });
});

describe("förutsättningarna före en jakt (M4)", () => {
  it("visar pott, svårighet och varför", async () => {
    const { huntPreview, isDenied } = await import("../src/index.ts");
    const p = huntPreview({
      sheet: {
        kind: "vampire",
        attributes: {
          strength: 2,
          dexterity: 2,
          stamina: 2,
          charisma: 3,
          manipulation: 2,
          appearance: 2,
          perception: 2,
          intelligence: 2,
          wits: 2,
        },
        abilities: { streetwise: 2 },
        disciplines: {},
        willpowerPerm: 4,
        willpowerCur: 4,
        bloodCur: 3,
        humanity: 7,
        generation: 13,
      },
      clan: "brujah",
      bloodMax: 10,
      selfControl: 3,
      area: { huntDifficulty: 6, capacityLeft: 0, exposure: 3 },
      rights: "commons",
      method: "streetwise",
      failuresTonight: 1,
    });
    if (isDenied(p)) throw new Error(p.reason);
    expect(p.difficulty).toBe(10);
    expect(p.reasons).toEqual([
      "Området är oroligt (+1)",
      "Bytet är slut här i natt (+2)",
      "Ett misslyckat försök här i natt (+1)",
    ]);
  });
});
