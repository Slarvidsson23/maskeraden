import { describe, expect, it } from "vitest";
import { followsLead, lead, webProblems, type Story } from "../src/index.ts";

function story(
  id: string,
  opts: Partial<Story>,
  effects: Story["nodes"][string]["choices"][number]["outcomes"]["auto"],
): Story {
  return {
    id,
    version: 1,
    title: id,
    teaser: id,
    type: "street",
    area: "soderport",
    themes: [],
    hours: 1,
    cooldown: "once",
    entry: "start",
    nodes: {
      start: {
        id: "start",
        text: `Scenen i ${id}, som inte finns någon annanstans i staden.`,
        choices: [{ id: "a", label: "Gå", outcomes: { auto: effects } }],
      },
    },
    ...opts,
  };
}

describe("uppdragsväven", () => {
  const web = { id: "v", title: "Väven" };
  it("en väv där varje slut leder vidare är hel", () => {
    const a = story("a", { web }, { next: "END", effects: [lead("b", "B", "Till B.")] });
    const b = story("b", { web: { ...web, final: true }, requires: [followsLead("b")] }, { next: "END" });
    expect(webProblems([a, b])).toEqual([]);
  });
  it("ett slut utan spår är en återvändsgränd, och en story utan krav på sitt spår syns för tidigt", () => {
    const a = story("a", { web }, { next: "END" });
    const b = story("b", { web: { ...web, final: true } }, { next: "END" });
    const p = webProblems([a, b]);
    expect(p.some((x) => x.includes("leder ingenstans"))).toBe(true);
    expect(p.some((x) => x.includes("precis en första"))).toBe(true);
  });
  it("samma scen två gånger upptäcks", () => {
    const a = story("a", {}, { next: "END" });
    const b = { ...story("b", {}, { next: "END" }), nodes: a.nodes };
    expect(webProblems([a, b]).some((x) => x.includes("samma scen"))).toBe(true);
  });
});
