import { describe, expect, it } from "vitest";
import {
  choose,
  isDenied,
  sequenceRng,
  validateStory,
  viewNode,
  type Sheet,
  type StoryContext,
} from "../../rules-engine/src/index.ts";
import { MANNEN_PA_POLLAREN, STORIES } from "../src/index.ts";

const sheet = (over: Partial<Sheet> = {}): Sheet => ({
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
  abilities: { intimidation: 2 },
  disciplines: {},
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 8,
  humanity: 7,
  ...over,
});
const ctx = (over: Partial<StoryContext> = {}): StoryContext => ({
  sheet: sheet(),
  clan: "brujah",
  selfControl: 3,
  flags: {},
  ...over,
});

describe("stories", () => {
  it.each(STORIES.map((s) => [s.id, s] as const))("%s hänger ihop", (_id, s) => {
    expect(validateStory(s)).toEqual([]);
  });

  it("val utan krav visas, val med krav döljs eller tonas ned", () => {
    const v = viewNode(MANNEN_PA_POLLAREN, "start", ctx())!;
    expect(v.choices.map((c) => [c.id, c.available])).toEqual([
      ["step-in", true],
      ["watch", false],
      ["leave", true],
    ]);
    expect(v.choices[0]!.chance).not.toBeNull();
  });

  it("hungerns val syns bara för den som är hungrig", () => {
    const v = viewNode(MANNEN_PA_POLLAREN, "start", ctx({ sheet: sheet({ bloodCur: 2 }) }))!;
    expect(v.choices.some((c) => c.id === "hunger")).toBe(true);
  });

  it("ett slag avgör vart storyn går", () => {
    const ok = choose(MANNEN_PA_POLLAREN, "start", "step-in", ctx(), sequenceRng([8, 9, 2, 2, 2]));
    if (isDenied(ok)) throw new Error(ok.reason);
    expect(ok.next).toBe("thanks");
    const fail = choose(MANNEN_PA_POLLAREN, "start", "step-in", ctx(), sequenceRng([2, 3, 4, 5, 5]));
    if (isDenied(fail)) throw new Error(fail.reason);
    expect(fail.next).toBe("brawl");
  });

  it("ett val man inte uppfyller nekas", () => {
    expect(isDenied(choose(MANNEN_PA_POLLAREN, "start", "watch", ctx(), sequenceRng([])))).toBe(true);
  });

  it("förlorad kontroll i hunger ger blod, spår och ett samvetsprov", () => {
    const r = choose(MANNEN_PA_POLLAREN, "frenzy", "after", ctx(), sequenceRng([]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.effects.map((e) => e.type)).toEqual(["blood", "exposure", "trace", "humanity_check"]);
  });
});
