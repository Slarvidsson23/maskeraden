import { describe, expect, it } from "vitest";
import type { Story } from "../src/index.ts";
import {
  chanceLabel,
  effectAllowed,
  effectNotes,
  resultNotes,
  validateStory,
  viewNode,
} from "../src/index.ts";

describe("spelaren ser vad ett val ändrade", () => {
  it("blod, Vilja, kunskap, bevis och bifigurer i spelets ord", () => {
    expect(
      effectNotes(
        [
          { type: "blood", amount: 2 },
          { type: "willpower", amount: 1 },
          { type: "knowledge", key: "k", title: "Viktor Ed på Nattkliniken", text: "…" },
          { type: "evidence", key: "e", title: "Kvittot", text: "…", copy: { title: "x", text: "y" } },
          { type: "npc", npc: "nadja", delta: 1, note: "…" },
          { type: "npc", npc: "viktor", delta: -2, note: "…" },
        ],
        { nadja: "Nadja Ryd", viktor: "Viktor Ed" },
      ),
    ).toEqual([
      "+2 blod",
      "+1 Vilja",
      "Du vet nu: Viktor Ed på Nattkliniken.",
      "Du har: Kvittot.",
      "Nadja Ryd kommer ihåg det här.",
      "Viktor Ed kommer inte att glömma det här.",
    ]);
  });

  it("följder som kommer senare och sådant andra kan se", () => {
    expect(
      effectNotes([
        { type: "exposure", amount: 1 },
        { type: "trace", kind: "witness", severity: 1 },
        { type: "later", nights: 1, effects: [], note: "…" },
        { type: "humanity_check", reason: "…" },
        { type: "scenario_start", scenario: "s" },
      ]),
    ).toEqual([
      "Någon kan ha sett något.",
      "Du lämnade spår efter dig.",
      "Det här får följder längre fram.",
      "Spelledningen bedömer vad det här gör med dig.",
      "Något har satts i rörelse i staden.",
    ]);
  });

  it("dolda saker nämns inte", () => {
    expect(
      effectNotes([
        { type: "flag", key: "fn.1", value: true },
        { type: "clock", scenario: "s", key: "k", by: 1 },
        { type: "contribution", scenario: "s", note: "…" },
      ]),
    ).toEqual([]);
  });

  it("bara stories sätter igång ett scenario", () => {
    expect(effectAllowed("scenario_start", "story")).toBe(true);
    expect(effectAllowed("scenario_start", "staff")).toBe(false);
  });
});

describe("en story får inte låsa fast spelaren", () => {
  it("varje läge behöver minst ett val utan krav", () => {
    const s: Story = {
      id: "las",
      version: 1,
      title: "Lås",
      teaser: "…",
      type: "street",
      area: "kajerna",
      themes: [],
      hours: 1,
      cooldown: "once",
      entry: "a",
      nodes: {
        a: {
          id: "a",
          text: "…",
          choices: [
            {
              id: "x",
              label: "Bara med Auspex.",
              requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
              outcomes: { auto: { next: "END" } },
            },
          ],
        },
      },
    };
    expect(validateStory(s).join(" ")).toMatch(/låsa fast/);
  });
});

describe("kvittot bygger på det som faktiskt hände", () => {
  it("blod efter taket, och inget om fullt", () => {
    expect(resultNotes([{ type: "blood", amount: 3, applied: 1 }])).toEqual(["+1 blod"]);
    expect(resultNotes([{ type: "blood", amount: 3, applied: 0 }])).toEqual([
      "Du kan inte ta emot mer blod.",
    ]);
  });

  it("kopians uppgift när originalet redan var taget", () => {
    expect(
      resultNotes([
        {
          type: "evidence",
          key: "kaj4.kvittot",
          title: "Garderobskvittot",
          text: "…",
          copy: { title: "Någon har redan tagit kvittot", text: "Kroken är tom." },
          result: "copy",
        },
      ]),
    ).toEqual(["Du vet nu: Någon har redan tagit kvittot."]);
  });

  it("en uppgift rollen redan kände till nämns inte", () => {
    expect(
      resultNotes([{ type: "knowledge", key: "k", title: "Notan", text: "…", result: "known" }]),
    ).toEqual([]);
  });
});

describe("valet säger vad det är innan spelaren klickar", () => {
  const sheet = {
    kind: "vampire" as const,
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
    abilities: { empathy: 2 },
    disciplines: {},
    willpowerPerm: 4,
    willpowerCur: 4,
    bloodCur: 7,
    humanity: 7,
    generation: 13,
  };
  const ctx = (limits: Record<string, string> = {}) => ({
    sheet,
    clan: "brujah",
    selfControl: 3,
    flags: {},
    limits,
  });
  const s: Story = {
    id: "v",
    version: 1,
    title: "V",
    teaser: "…",
    type: "street",
    area: "kajerna",
    themes: [],
    hours: 1,
    cooldown: "once",
    entry: "a",
    nodes: {
      a: {
        id: "a",
        text: "…",
        choices: [
          {
            id: "talk",
            label: "Följ henne till bussen.",
            intent: "Prata med Elin utan att jaga.",
            outcomes: { auto: { next: "a" } },
          },
          {
            id: "drink",
            label: "Försök dricka diskret.",
            risk: "Om hon märker bettet kan hon bli rädd.",
            roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
            outcomes: { success: { next: "END" }, failure: { next: "END" } },
          },
          {
            id: "eyes",
            label: "Se henne i ögonen.",
            themes: ["compulsion"],
            requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
            showWhenUnavailable: true,
            outcomes: { auto: { next: "END" } },
          },
        ],
      },
    },
  };

  it("avsikt, slag, slut, chans och varför ett val är låst", () => {
    const v = viewNode(s, "a", ctx())!;
    expect(v.choices[0]).toMatchObject({
      intent: "Prata med Elin utan att jaga.",
      roll: false,
      ends: false,
      chance: null,
    });
    expect(v.choices[1]).toMatchObject({
      roll: true,
      ends: true,
      risk: "Om hon märker bettet kan hon bli rädd.",
    });
    expect(["Små", "Rimliga", "Goda"]).toContain(v.choices[1]!.chance);
    expect(v.choices[2]).toMatchObject({ available: false, locked: "Kräver Dominate 1." });
  });

  it("chansorden följer de fastställda gränserna", () => {
    expect(chanceLabel(0.29)).toBe("Små");
    expect(chanceLabel(0.3)).toBe("Rimliga");
    expect(chanceLabel(0.69)).toBe("Rimliga");
    expect(chanceLabel(0.7)).toBe("Goda");
  });

  it("ett val som spelaren har sagt nej till visas inte och går inte att göra", () => {
    expect(viewNode(s, "a", ctx({ compulsion: "no" }))!.choices.map((c) => c.id)).toEqual(["talk", "drink"]);
    expect(viewNode(s, "a", ctx({ compulsion: "fade" }))!.choices.map((c) => c.id)).toContain("eyes");
  });
});
