import { describe, expect, it } from "vitest";
import type { Story, StoryContext, StoryWorld, Turn } from "../src/index.ts";
import {
  EFFECTS,
  effectAllowed,
  effectProblem,
  meets,
  nodeText,
  rippleDue,
  turnProblem,
  turnsCrossed,
  validateStory,
} from "../src/index.ts";

const sheet = {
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
  disciplines: {},
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 7,
  humanity: 7,
  generation: 13,
};

const ctx = (w: Partial<StoryWorld> = {}): StoryContext => ({
  sheet,
  clan: "brujah",
  selfControl: 3,
  flags: {},
  world: { knowledge: [], evidence: [], npc: {}, vouched: [], scenarios: {}, areas: {}, offices: {}, ...w },
});

const turn = (key: string, at: number, direction: "up" | "down" = "up", fired = false): Turn => ({
  key,
  clock: "maskeradkris",
  at,
  direction,
  fired,
});

describe("ringar på vattnet", () => {
  it("en ring når staden när tillräckligt många olika rollpersoner gjort samma sak, och bara en gång", () => {
    expect(rippleDue(1, 2, false)).toBe(false);
    expect(rippleDue(2, 2, false)).toBe(true);
    expect(rippleDue(5, 2, true)).toBe(false);
  });

  it("bara stories sätter ringar, och de syns inte direkt", () => {
    expect(effectAllowed("ripple", "story")).toBe(true);
    expect(effectAllowed("ripple", "scenario")).toBe(false);
    expect(EFFECTS.ripple!.visibility).toMatch(/nattbytet/);
  });

  it("en rings nyckel kontrolleras", () => {
    expect(effectProblem({ type: "ripple", scenario: "s", key: "kaj4.lea-tva-kallor" })).toBeNull();
    expect(effectProblem({ type: "ripple", scenario: "s", key: "Kaj 4!" })).toMatch(/nyckel/);
  });
});

describe("vändpunkter", () => {
  const turns = [turn("oro", 3), turn("kris", 5), turn("svag", 1, "down")];

  it("inträffar när klockan når värdet", () => {
    expect(turnsCrossed(turns, "maskeradkris", 2, 3).map((t) => t.key)).toEqual(["oro"]);
    expect(turnsCrossed(turns, "maskeradkris", 1, 2)).toEqual([]);
  });

  it("och när klockan hoppar förbi det, i ordning", () => {
    expect(turnsCrossed(turns, "maskeradkris", 2, 6).map((t) => t.key)).toEqual(["oro", "kris"]);
  });

  it("nedåt bara för vändpunkter som gäller nedåt", () => {
    expect(turnsCrossed(turns, "maskeradkris", 3, 1).map((t) => t.key)).toEqual(["svag"]);
    expect(turnsCrossed(turns, "maskeradkris", 1, 3).map((t) => t.key)).toEqual(["oro"]);
  });

  it("en gång, och bara för sin klocka", () => {
    expect(turnsCrossed([turn("oro", 3, "up", true)], "maskeradkris", 2, 3)).toEqual([]);
    expect(turnsCrossed(turns, "sheriffen", 2, 3)).toEqual([]);
  });

  it("en vändpunkt avgör aldrig själv en persons skuld", () => {
    expect(turnProblem([{ type: "propose" }, { type: "opening" }, { type: "phase" }])).toBeNull();
    expect(turnProblem([{ type: "revoke_mandate" }])).toMatch(/förslag/);
  });

  it("vändpunkter kan föra scenariot framåt och lägga förslag hos spelledningen", () => {
    expect(effectAllowed("phase", "scenario")).toBe(true);
    expect(effectAllowed("propose", "scenario")).toBe(true);
    expect(effectAllowed("propose", "story")).toBe(false);
    expect(effectAllowed("rumor", "scenario")).toBe(true);
  });
});

describe("storymotorn ser vändpunkter och säsonger", () => {
  const sc = (turns: string[]) => ({
    scenarios: { kaj4: { status: "active", clocks: { maskeradkris: 3 }, turns } },
  });

  it("en story kan kräva att en vändpunkt har inträffat", () => {
    const c = { type: "scenario" as const, scenario: "kaj4", turned: "oro" };
    expect(meets(ctx(sc([])), c)).toBe(false);
    expect(meets(ctx(sc(["oro"])), c)).toBe(true);
  });

  it("säsongens nummer och arvet från tidigare säsonger", () => {
    const s2 = ctx({ season: { number: 2, legacy: ["vittnet-fran-kaj-4:revoke"] } });
    expect(meets(s2, { type: "season", min: 2 })).toBe(true);
    expect(meets(s2, { type: "season", max: 1 })).toBe(false);
    expect(meets(s2, { type: "season", legacy: "vittnet-fran-kaj-4:revoke" })).toBe(true);
    expect(meets(s2, { type: "season", legacy: "vittnet-fran-kaj-4:keep" })).toBe(false);
    expect(meets(ctx(), { type: "season", min: 1 })).toBe(false);
  });

  const s: Story = {
    id: "brevet",
    version: 1,
    title: "Brevet",
    teaser: "…",
    type: "street",
    area: "gamla-stan",
    themes: [],
    hours: 1,
    cooldown: "once",
    entry: "a",
    requires: [{ type: "season", min: 2 }],
    nodes: {
      a: {
        id: "a",
        text: "Ett brev.",
        variants: [
          { when: [{ type: "season", legacy: "k:revoke" }], text: "Ett brev från den förra sheriffen." },
        ],
        choices: [
          {
            id: "read",
            label: "Läs.",
            showWhenUnavailable: true,
            requires: [{ type: "season", legacy: "k:keep" }],
            outcomes: { auto: { next: "END" } },
          },
          { id: "go", label: "Gå.", outcomes: { auto: { next: "END" } } },
        ],
      },
    },
  };

  it("samma ögonblick ser olika ut beroende på hur förra säsongen slutade", () => {
    expect(nodeText(s.nodes.a!, ctx({ season: { number: 2, legacy: ["k:revoke"] } }))).toMatch(
      /förra sheriffen/,
    );
    expect(nodeText(s.nodes.a!, ctx({ season: { number: 2, legacy: [] } }))).toBe("Ett brev.");
  });

  it("ett nedtonat val får inte avslöja arvet eller en dold vändpunkt", () => {
    expect(validateStory(s).join(" ")).toMatch(/dolt läge/);
  });
});
