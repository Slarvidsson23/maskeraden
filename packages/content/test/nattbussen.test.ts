import { describe, expect, it } from "vitest";
import { innerVoices, validateStory, viewNode, type StoryContext } from "../../rules-engine/src/index.ts";
import { HUNGERN_PA_NATTBUSSEN } from "../src/manniskan.ts";
import { OPERAN_PA_LINJE_9 } from "../src/aterbesok.ts";

/** Isak Saar som i underlaget om det inre livet: Nosferatu, läkarstudent, Vårdaren, Mänsklighet 6. */
const isak = (blood: number, over: Partial<StoryContext> = {}): StoryContext => ({
  sheet: {
    kind: "vampire",
    attributes: {
      strength: 2,
      dexterity: 3,
      stamina: 2,
      charisma: 2,
      manipulation: 2,
      appearance: 0,
      perception: 3,
      intelligence: 3,
      wits: 2,
    },
    abilities: { medicine: 3, empathy: 2, alertness: 2 },
    disciplines: {},
    willpowerPerm: 4,
    willpowerCur: 4,
    bloodCur: blood,
    humanity: 6,
    generation: 13,
  },
  clan: "nosferatu",
  selfControl: 3,
  virtues: { conscience: 3, self_control: 3, courage: 2 },
  flags: {},
  tie: { name: "Liv", relation: "syster", state: "tryggt" },
  ambition: null,
  nature: "Caregiver",
  concept: "lakarstudenten",
  ...over,
});

describe("nattbussen som pilot", () => {
  it("scenerna håller", () => {
    expect(validateStory(HUNGERN_PA_NATTBUSSEN)).toEqual([]);
    expect(validateStory(OPERAN_PA_LINJE_9)).toEqual([]);
  });

  it("efter misslyckandet finns fler vägar än att ljuga eller tvinga", () => {
    const v = viewNode(HUNGERN_PA_NATTBUSSEN, "woke", isak(3))!;
    const ids = v.choices.filter((c) => c.available).map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(["stay", "truth", "calm", "go", "silence"]));
  });

  it("läkarstudenten känner igen ljudet från akuten", () => {
    expect(viewNode(HUNGERN_PA_NATTBUSSEN, "woke", isak(3))!.text).toContain("akutrummet");
    expect(viewNode(HUNGERN_PA_NATTBUSSEN, "woke", isak(3, { concept: "polisen" }))!.text).not.toContain(
      "akutrummet",
    );
  });

  it("på bussen står Hungern och Minnet mot varandra", () => {
    const v = innerVoices(isak(2), { node: HUNGERN_PA_NATTBUSSEN.nodes.start, seed: "buss" });
    expect(v.map((x) => x.name)).toEqual(["Hungern", "Minnet"]);
  });
});
