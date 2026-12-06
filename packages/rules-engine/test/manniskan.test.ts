import { describe, expect, it } from "vitest";
import {
  choose,
  conscienceCheck,
  humanityTier,
  innerVoice,
  isDenied,
  meets,
  personalize,
  sinReaches,
  transformationLine,
  validateStory,
  viewNode,
  type Rng,
  type Story,
  type StoryContext,
} from "../src/index.ts";

const fixed = (values: number[]): Rng => {
  let i = 0;
  return { d10: () => values[i++ % values.length]! };
};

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
  disciplines: {},
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 10,
  humanity,
  generation: 13,
});

const ctx = (humanity: number, over: Partial<StoryContext> = {}): StoryContext => ({
  sheet: sheet(humanity),
  clan: "brujah",
  selfControl: 3,
  virtues: { conscience: 3, self_control: 3, courage: 2 },
  flags: {},
  tie: { name: "Elin", relation: "syster", state: "tryggt" },
  ambition: "skydda",
  ...over,
});

const STORY: Story = {
  id: "prov",
  version: 1,
  title: "Prov",
  teaser: "",
  type: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "a",
  nodes: {
    a: {
      id: "a",
      text: "{band} väntar. Hen är {relation}.",
      choices: [
        {
          id: "lie",
          label: "Ljug för {band}.",
          sin: { level: 9, act: "Att ljuga" },
          outcomes: { auto: { next: "END" } },
        },
        {
          id: "steal",
          label: "Ta plånboken.",
          sin: { level: 7, act: "Stöld" },
          outcomes: { auto: { next: "END" } },
        },
      ],
    },
  },
};

describe("mänskligheten", () => {
  it("synden når tröskeln när Humanity är lika med eller högre än syndens nivå", () => {
    expect(sinReaches(7, 7)).toBe(true);
    expect(sinReaches(6, 7)).toBe(true);
    expect(sinReaches(9, 7)).toBe(false);
  });

  it("förvarningen visas bara för synder som når rollens tröskel", () => {
    const v = viewNode(STORY, "a", ctx(8))!;
    expect(v.choices.find((c) => c.id === "steal")!.sin).toMatch(/mänsklighet/);
    expect(v.choices.find((c) => c.id === "lie")!.sin).toBeNull();
    // Vid Humanity 6 märker rollen inte ens stölden.
    expect(viewNode(STORY, "a", ctx(6))!.choices.every((c) => c.sin === null)).toBe(true);
  });

  it("samvetsslaget: framgång behåller Humanity, misslyckande sänker, botch sänker även Samvete", () => {
    expect(conscienceCheck(3, fixed([9, 2, 2])).result).toBe("held");
    expect(conscienceCheck(3, fixed([5, 4, 3])).result).toBe("lost");
    expect(conscienceCheck(3, fixed([1, 4, 3])).result).toBe("broken");
  });

  it("ett syndigt val som misslyckas med samvetet ger en effekt som sänker Humanity", () => {
    const r = choose(STORY, "a", "steal", ctx(8), fixed([5, 4, 3]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.conscience?.result).toBe("lost");
    expect(r.effects).toContainEqual({ type: "humanity", amount: -1, reason: "Stöld" });
  });

  it("under tröskeln slås inget samvetsslag", () => {
    const r = choose(STORY, "a", "steal", ctx(6), fixed([1]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.conscience).toBeNull();
    expect(r.effects).toEqual([]);
  });

  it("bandets namn och relation står i texten", () => {
    const v = viewNode(STORY, "a", ctx(7))!;
    expect(v.text).toBe("Elin väntar. Hen är din syster.");
    expect(v.choices[0]!.label).toBe("Ljug för Elin.");
    expect(personalize("{band}", null)).toBe("någon du älskar");
  });

  it("villkor för Humanity, ambition, band och insikt", () => {
    const c = ctx(5, { insights: ["x"] });
    expect(meets(c, { type: "humanity", max: 5 })).toBe(true);
    expect(meets(c, { type: "humanity", min: 6 })).toBe(false);
    expect(meets(c, { type: "ambition", ambitions: ["skydda"] })).toBe(true);
    expect(meets(c, { type: "tie", states: ["hotat"] })).toBe(false);
    expect(meets(ctx(5, { tie: null }), { type: "tie", states: ["forlorat"] })).toBe(true);
    expect(meets(c, { type: "insight", key: "x" })).toBe(true);
  });

  it("Humanity har ord i varje steg", () => {
    for (let h = 0; h <= 10; h++) expect(humanityTier(h).word.length).toBeGreaterThan(0);
  });
});

describe("rösterna och förvandlingen", () => {
  it("samma frö ger samma röst, och rösten säger något", () => {
    const a = innerVoice(ctx(7), "run:nod");
    expect(a).toEqual(innerVoice(ctx(7), "run:nod"));
    expect(a?.line.length).toBeGreaterThan(5);
  });

  it("Odjuret talar oftare när Humanity är låg och rollen är hungrig", () => {
    const count = (h: number, blood: number) => {
      let n = 0;
      for (let i = 0; i < 400; i++) {
        const c = ctx(h, { sheet: { ...sheet(h), bloodCur: blood } });
        if (innerVoice(c, `s${i}`)?.id === "odjuret") n++;
      }
      return n;
    };
    expect(count(3, 2)).toBeGreaterThan(count(8, 10) * 2);
  });

  it("ett val som bryter ett löfte ger förvandlingens rad, också när samvetet inte prövas", () => {
    const story: Story = {
      ...STORY,
      nodes: {
        a: {
          id: "a",
          text: "",
          choices: [
            {
              id: "sip",
              label: "Drick",
              sin: { level: 7, act: "Att ta från någon som sover", breaks: "sovande" },
              outcomes: { auto: { next: "END" } },
            },
          ],
        },
      },
    };
    const r = choose(story, "a", "sip", ctx(5), fixed([9]));
    if (isDenied(r)) throw new Error(r.reason);
    const vow = r.effects.find((e) => e.type === "vow");
    expect(vow).toMatchObject({ type: "vow", vow: "sovande" });
    expect((vow as { line: string }).line).toBe(
      "Första natten sa du: ”Jag skulle aldrig dricka från någon som sover.” I natt: att ta från någon som sover.",
    );
    expect(transformationLine("ljuga", "Att ljuga", "Elin")).toContain("ljuga för Elin");
  });

  it("ett löfte som inte finns är ett fel i berättelsen", () => {
    const bad: Story = {
      ...STORY,
      nodes: {
        a: {
          id: "a",
          text: "",
          choices: [
            {
              id: "x",
              label: "x",
              sin: { level: 7, act: "x", breaks: "finns-inte" },
              outcomes: { auto: { next: "END" } },
            },
          ],
        },
      },
    };
    expect(validateStory(bad).join(" ")).toMatch(/löfte som inte finns/);
  });
});
