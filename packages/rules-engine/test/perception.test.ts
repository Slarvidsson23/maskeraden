import { describe, expect, it } from "vitest";
import type { Sheet } from "../src/index.ts";
import { detect, sequenceRng } from "../src/index.ts";

const sheet = (disciplines: Sheet["disciplines"], abilities: Sheet["abilities"] = {}): Sheet => ({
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
  abilities,
  disciplines,
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 5,
  humanity: 7,
});

describe("Auspex mot Obfuscate", () => {
  it("lägre Auspex: målet förblir dolt, inget prov", () => {
    expect(detect(sheet({ auspex: 1 }), sheet({ obfuscate: 2 }), sequenceRng([]))).toEqual({
      tested: false,
      success: false,
    });
  });

  it("samma nivå: motsatt slag, observatören vinner med fler framgångar", () => {
    const d = detect(
      sheet({ auspex: 2 }, { awareness: 1 }),
      sheet({ obfuscate: 2 }),
      sequenceRng([8, 9, 2, 2, /* dold: */ 8, 2]),
    );
    expect(d.tested).toBe(true);
    expect(d.success).toBe(true);
  });

  it("samma nivå och lika: målet förblir dolt", () => {
    const d = detect(
      sheet({ auspex: 2 }, { awareness: 1 }),
      sheet({ obfuscate: 2 }),
      sequenceRng([8, 2, 2, 2, 8, 2]),
    );
    expect(d.success).toBe(false);
  });

  it("högre Auspex: svårigheten sjunker med skillnaden", () => {
    const d = detect(sheet({ auspex: 3 }), sheet({ obfuscate: 1 }), sequenceRng([5, 2, 2]));
    expect(d.observerRoll?.difficulty).toBe(5);
    expect(d.success).toBe(true);
  });

  it("utan Obfuscate finns inget att se igenom", () => {
    expect(detect(sheet({}), sheet({}), sequenceRng([]))).toEqual({ tested: false, success: true });
  });
});
