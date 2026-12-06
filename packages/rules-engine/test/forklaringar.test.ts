import { describe, expect, it } from "vitest";
import {
  ABILITIES,
  ATTRIBUTE_GROUPS,
  BACKGROUNDS,
  DISCIPLINE_HELP,
  DISCIPLINES,
  disciplineLevelText,
  humanityWord,
  TRAIT_HELP,
  TRAIT_LABEL,
  TRAIT_V20,
  VIRTUES,
  willpowerWord,
} from "../src/index.ts";
import { powerDefinition, type PowerId } from "../src/disciplines.ts";

describe("förklaringar", () => {
  const keys = [...Object.values(ATTRIBUTE_GROUPS).flat(), ...ABILITIES, ...BACKGROUNDS, ...VIRTUES];

  it("varje egenskap har ett svenskt namn, V20-namnet och en förklaring", () => {
    for (const k of keys) {
      expect(TRAIT_LABEL[k], k).toBeTruthy();
      expect(TRAIT_V20[k], k).toBeTruthy();
      expect(TRAIT_HELP[k]?.text, k).toBeTruthy();
    }
  });

  it("varje disciplin förklarar alla fem nivåerna", () => {
    for (const d of DISCIPLINES) {
      expect(DISCIPLINE_HELP[d].levels).toHaveLength(5);
      expect(disciplineLevelText(d, 2).split("\n")).toHaveLength(2);
    }
  });

  it("de krafter som går att använda i en scen står som levande i förklaringen", () => {
    const ids: PowerId[] = [
      "dominate.command",
      "dominate.mesmerize",
      "presence.awe",
      "presence.dread_gaze",
      "auspex.aura_perception",
    ];
    for (const p of ids.map(powerDefinition)) {
      const level = DISCIPLINE_HELP[p.discipline].levels[p.level - 1];
      expect(level?.live, p.id).toBe(true);
    }
  });

  it("Vilja och Mänsklighet säger något om varje värde", () => {
    for (let v = 1; v <= 10; v++) {
      expect(willpowerWord(v)).toBeTruthy();
      expect(humanityWord(v).word).toBeTruthy();
      expect(humanityWord(v).sin).toBeTruthy();
    }
  });
});
