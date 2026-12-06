import { describe, expect, it } from "vitest";
import type { Story, StoryContext, StoryWorld } from "../src/index.ts";
import {
  EFFECTS,
  effectAllowed,
  meets,
  nodeText,
  storyAvailable,
  validateStory,
  viewNode,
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

const world = (over: Partial<StoryWorld> = {}): StoryWorld => ({
  knowledge: [],
  evidence: [],
  npc: {},
  vouched: [],
  scenarios: {},
  areas: {},
  offices: {},
  ...over,
});

const ctx = (w: Partial<StoryWorld> = {}): StoryContext => ({
  sheet,
  clan: "brujah",
  selfControl: 3,
  flags: {},
  world: world(w),
});

const story: Story = {
  id: "prov",
  version: 1,
  title: "Prov",
  teaser: "…",
  type: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  entry: "a",
  scenario: "vittnet-fran-kaj-4",
  nodes: {
    a: {
      id: "a",
      text: "Viktor tittar förbi dig.",
      variants: [
        { when: [{ type: "npc_vouched", npc: "viktor" }], text: "Viktor nickar. ”Ada sa att du var okej.”" },
      ],
      choices: [
        {
          id: "ask",
          label: "Fråga om porten.",
          requires: [{ type: "npc", npc: "viktor", min: 1 }],
          outcomes: { auto: { next: "END" } },
        },
        { id: "go", label: "Gå.", outcomes: { auto: { next: "END" } } },
      ],
    },
  },
};

describe("storymotorn läser staden", () => {
  it("en story knuten till ett scenario erbjuds bara medan scenariot pågår", () => {
    expect(storyAvailable(story, ctx())).toBe(false);
    expect(
      storyAvailable(story, ctx({ scenarios: { "vittnet-fran-kaj-4": { status: "planned", clocks: {} } } })),
    ).toBe(false);
    expect(
      storyAvailable(story, ctx({ scenarios: { "vittnet-fran-kaj-4": { status: "active", clocks: {} } } })),
    ).toBe(true);
  });

  it("en bifigur som någon du känner litar på möter dig annorlunda", () => {
    expect(nodeText(story.nodes.a!, ctx())).toBe("Viktor tittar förbi dig.");
    expect(nodeText(story.nodes.a!, ctx({ vouched: ["viktor"] }))).toContain("Ada sa att du var okej");
  });

  it("ett val kan kräva bifigurens förtroende", () => {
    expect(viewNode(story, "a", ctx())!.choices.map((c) => c.id)).toEqual(["go"]);
    const trusted = ctx({ npc: { viktor: { attitude: 1, marks: [] } } });
    expect(viewNode(story, "a", trusted)!.choices.map((c) => c.id)).toEqual(["ask", "go"]);
  });

  it("kunskap, bevis, områden och ämbeten", () => {
    const c = ctx({
      knowledge: ["kaj4.porten"],
      evidence: ["kaj4.kvittot"],
      areas: { kajerna: { status: "vacant", exposure: 4 } },
      offices: { sheriff: "npc" },
    });
    expect(meets(c, { type: "knows", key: "kaj4.porten" })).toBe(true);
    expect(meets(c, { type: "knows", key: "kaj4.annat", value: false })).toBe(true);
    expect(meets(c, { type: "holds", key: "kaj4.kvittot" })).toBe(true);
    expect(meets(c, { type: "area", area: "kajerna", status: ["vacant"], exposureMin: 3 })).toBe(true);
    expect(meets(c, { type: "area", area: "kajerna", exposureMax: 3 })).toBe(false);
    expect(meets(c, { type: "office", office: "sheriff", holder: ["npc", "player"] })).toBe(true);
    expect(meets(c, { type: "office", office: "harpy", holder: ["npc"] })).toBe(false);
  });
});

describe("kontroll av stories med stadens effekter", () => {
  it("ett nedtonat val får inte avslöja ett dolt läge", () => {
    const s: Story = {
      ...story,
      nodes: {
        a: {
          id: "a",
          text: "…",
          choices: [
            {
              id: "x",
              label: "…",
              showWhenUnavailable: true,
              requires: [{ type: "office", office: "sheriff", holder: ["vacant"] }],
              outcomes: { auto: { next: "END" } },
            },
          ],
        },
      },
    };
    expect(validateStory(s).join(" ")).toContain("dolt läge");
  });

  it("effekternas gränser", () => {
    const s: Story = {
      ...story,
      nodes: {
        a: {
          id: "a",
          text: "…",
          choices: [
            {
              id: "x",
              label: "…",
              outcomes: {
                auto: {
                  next: "END",
                  effects: [
                    { type: "npc", npc: "viktor", delta: 3, note: "…" },
                    {
                      type: "opening",
                      key: "k",
                      from: "Disa",
                      title: "…",
                      text: "…",
                      audience: "knows_npc",
                      nights: 30,
                      thanks: "…",
                    },
                  ],
                },
              },
            },
          ],
        },
      },
    };
    const p = validateStory(s).join(" ");
    expect(p).toContain("två steg");
    expect(p).toContain("fjorton nätter");
    expect(p).toContain("bifigurens nyckel");
  });

  it("effektkatalogen säger vilka källor som får använda en effekt", () => {
    expect(effectAllowed("evidence", "story")).toBe(true);
    expect(effectAllowed("revoke_mandate", "story")).toBe(false);
    for (const t of ["knowledge", "evidence", "npc", "contribution", "clock", "opening"])
      expect(EFFECTS[t]).toBeDefined();
  });
});
