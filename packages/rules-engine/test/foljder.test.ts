import { describe, expect, it } from "vitest";
import type { Story } from "../src/index.ts";
import { effectAllowed, effectNotes, validateStory } from "../src/index.ts";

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
