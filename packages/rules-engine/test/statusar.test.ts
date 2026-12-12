import { describe, expect, it } from "vitest";
import { meets, traitDice, viewNode, type Story, type StoryContext } from "../src/index.ts";

const ctx = (statuses: string[]): StoryContext => ({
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
    abilities: { etiquette: 2 },
    disciplines: {},
    willpowerPerm: 4,
    willpowerCur: 4,
    bloodCur: 10,
    humanity: 7,
    generation: 13,
  },
  clan: "ventrue",
  selfControl: 3,
  flags: {},
  statuses,
});

const COURT: Story = {
  id: "hovprov",
  version: 1,
  title: "Hovprov",
  teaser: "",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "a",
  nodes: {
    a: { id: "a", text: "Hovet.", choices: [{ id: "x", label: "Gå", outcomes: { auto: { next: "END" } } }] },
  },
};

describe("statusarna ändrar beteenden (12 december)", () => {
  it("villkoret status", () => {
    expect(meets(ctx(["i-onad"]), { type: "status", statuses: ["i-onad", "utfryst:hovet"] })).toBe(true);
    expect(meets(ctx([]), { type: "status", statuses: ["i-onad"], value: false })).toBe(true);
  });

  it("vid hovet: i onåd blir det svårare att bli hörd, favoriten får en tärning till", () => {
    const pool = ["attributes.charisma", "abilities.etiquette"] as const;
    expect(traitDice(ctx(["i-onad"]), pool, "court")).toEqual({ dice: 0, difficulty: 1 });
    expect(traitDice(ctx(["favorit:Henrietta Löwe"]), pool, "court")).toEqual({ dice: 1, difficulty: 0 });
    expect(traitDice(ctx(["i-onad"]), pool, "street")).toEqual({ dice: 0, difficulty: 0 });
  });

  it("den som är i ropet eller misstänkt har svårare att smyga och ljuga", () => {
    expect(traitDice(ctx(["i-ropet"]), ["abilities.stealth"], "street").difficulty).toBe(1);
  });

  it("rummet tar emot rollen efter hennes statusar", () => {
    expect(viewNode(COURT, "a", ctx(["misstankt"]))!.notices.join(" ")).toContain("Ruth");
    expect(viewNode(COURT, "a", ctx([]))!.notices).toEqual([]);
  });
});
