import { describe, expect, it } from "vitest";
import { effectNotes, promise, type Story, validateStory } from "../src/index.ts";

const story = (effects: Story["nodes"][string]["choices"][number]["outcomes"]["auto"]): Story => ({
  id: "t",
  version: 1,
  title: "T",
  teaser: "T",
  type: "personal",
  area: "a",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "T",
      choices: [{ id: "c", label: "C", intent: "I", outcomes: { auto: effects } }],
    },
  },
});

describe("löften med deadline", () => {
  const p = promise({ kept: "f", text: "Du lovade.", nights: 3, broken: [], note: "Du kom inte." });

  it("är en fördröjd följd med villkoret först", () => {
    expect(p).toMatchObject({ type: "later", nights: 3, effects: [{ type: "unless", flag: "f" }] });
    expect(validateStory(story({ next: "END", effects: [p] }))).toEqual([]);
  });

  it("villkoret får bara stå först i en fördröjd följd", () => {
    expect(
      validateStory(story({ next: "END", effects: [{ type: "unless", flag: "f", promise: "x" }] })),
    ).toHaveLength(1);
  });

  it("säger vad rollen har lovat och hur länge hon har på sig", () => {
    expect(effectNotes([p]).join(" ")).toContain("Du lovade. Du har 3 nätter på dig.");
  });
});
