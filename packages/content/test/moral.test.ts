/**
 * Moraliska följder från det som hände (M2 efter granskningen, testmatrisen i avsnitt 22). Ett löfte kan brytas utan
 * att Humanity prövas, samvetet prövas bara när handlingens nivå når tröskeln, och ett avbrutet försök är inget brott.
 */
import { describe, expect, it } from "vitest";
import {
  choose,
  isDenied,
  sequenceRng,
  viewNode,
  type Story,
  type StoryContext,
} from "../../rules-engine/src/index.ts";
import { FODELSEDAGEN } from "../src/manniskan.ts";
import { STORIES } from "../src/stories.ts";

const sheet = (humanity: number) => ({
  kind: "vampire" as const,
  attributes: {
    strength: 2,
    dexterity: 2,
    stamina: 2,
    charisma: 2,
    manipulation: 2,
    appearance: 2,
    perception: 2,
    intelligence: 2,
    wits: 2,
  },
  abilities: {},
  disciplines: { presence: 1 },
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 8,
  humanity,
  generation: 13,
});
const ctx = (humanity: number, vows: string[] = ["ljuga"]): StoryContext => ({
  sheet: sheet(humanity),
  clan: "toreador",
  selfControl: 3,
  virtues: { conscience: 3, self_control: 3, courage: 2 },
  flags: {},
  tie: { name: "Elin", relation: "syster", state: "tryggt" },
  vows,
});

describe("Födelsedagen, Humanity 6 och löftet att aldrig ljuga", () => {
  it("lögnen om nattjobbet bryter löftet och oroar bandet, utan att Humanity prövas", () => {
    const r = choose(FODELSEDAGEN, "talk", "job", ctx(6), sequenceRng([]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.conscience).toBeNull();
    expect(r.effects.some((e) => e.type === "humanity")).toBe(false);
    const vow = r.effects.find((e) => e.type === "vow");
    expect(vow && vow.type === "vow" && vow.vow).toBe("ljuga");
    expect(vow && vow.type === "vow" && vow.line).toContain("Elin");
    expect(r.effects.some((e) => e.type === "tie" && e.state === "oroligt")).toBe(true);
  });

  it("spelaren ser löftesbrottet innan hon väljer, men bara om hon har gett löftet", () => {
    const withVow = viewNode(FODELSEDAGEN, "talk", ctx(6))!.choices.find((c) => c.id === "job")!;
    expect(withVow.breaks).toContain("aldrig ljuga för Elin");
    const without = viewNode(FODELSEDAGEN, "talk", ctx(6, []))!.choices.find((c) => c.id === "job")!;
    expect(without.breaks).toBeNull();
  });

  it("en liten lögn om magen är också ett löftesbrott", () => {
    const r = choose(FODELSEDAGEN, "dinner", "water", ctx(6), sequenceRng([]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.effects.some((e) => e.type === "vow" && e.vow === "ljuga")).toBe(true);
  });

  it("sanningen bryter inget löfte", () => {
    const r = choose(FODELSEDAGEN, "talk", "truth", ctx(6), sequenceRng([]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.effects.some((e) => e.type === "vow")).toBe(false);
  });
});

describe("moraltröskeln och samvetet", () => {
  // Presence mot bandet är nivå 7: Humanity 6 prövas inte, Humanity 7 prövas.
  it("nivå 7 ger inget prov vid Humanity 6 men ett prov vid 7", () => {
    const at6 = choose(FODELSEDAGEN, "talk", "presence", ctx(6, ["karlek"]), sequenceRng([]));
    if (isDenied(at6)) throw new Error(at6.reason);
    expect(at6.conscience).toBeNull();
    expect(at6.effects.some((e) => e.type === "vow" && e.vow === "karlek")).toBe(true);
    // Samvete 3 mot 8: tre tärningar som missar, med en etta = botch.
    const at7 = choose(FODELSEDAGEN, "talk", "presence", ctx(7, ["karlek"]), sequenceRng([1, 2, 3]));
    if (isDenied(at7)) throw new Error(at7.reason);
    expect(at7.conscience?.result).toBe("broken");
    expect(at7.effects).toContainEqual(
      expect.objectContaining({ type: "humanity", amount: -1, conscience: -1 }),
    );
  });

  it("ett försök som avbryts är inget brott, ett fullbordat är det", () => {
    const s: Story = {
      id: "forsok",
      version: 1,
      title: "Försöket",
      teaser: "…",
      type: "street",
      area: "kajerna",
      themes: [],
      hours: 0,
      cooldown: "once",
      entry: "start",
      nodes: {
        start: {
          id: "start",
          text: "…",
          choices: [
            {
              id: "ta",
              label: "Ta minnet ur honom.",
              sin: { level: 7, act: "Tog ett minne", breaks: "minne" },
              roll: { pool: ["attributes.manipulation"], difficulty: 6 },
              outcomes: {
                success: { next: "END" },
                failure: {
                  next: "END",
                  sin: null,
                  effects: [{ type: "npc", npc: "viktor", delta: -1, note: "Försökte." }],
                },
              },
            },
          ],
        },
      },
    };
    const fail = choose(s, "start", "ta", ctx(7, ["minne"]), sequenceRng([2, 3]));
    if (isDenied(fail)) throw new Error(fail.reason);
    expect(fail.conscience).toBeNull();
    expect(fail.effects.some((e) => e.type === "vow")).toBe(false);
    expect(fail.effects.some((e) => e.type === "npc")).toBe(true);
    const done = choose(s, "start", "ta", ctx(7, ["minne"]), sequenceRng([9, 9, 9, 9, 9]));
    if (isDenied(done)) throw new Error(done.reason);
    expect(done.effects.filter((e) => e.type === "vow")).toHaveLength(1);
    expect(done.conscience).not.toBeNull();
  });
});

describe("M2: varje utfall av ett slag på en synd säger vad som blev gjort", () => {
  it("ingen synd med slag låter misslyckandet räknas som gärningen utan att säga det", () => {
    const missing: string[] = [];
    for (const s of STORIES)
      for (const n of Object.values(s.nodes))
        for (const c of n.choices) {
          if (!c.sin || !c.roll) continue;
          for (const [k, o] of Object.entries(c.outcomes))
            if (o && o.sin === undefined) missing.push(`${s.id}/${n.id}/${c.id}/${k}`);
        }
    expect(missing).toEqual([]);
  });
});
