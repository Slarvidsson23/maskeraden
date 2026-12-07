import { describe, expect, it } from "vitest";
import type { Story, StoryContext } from "../src/index.ts";
import { choose, isDenied, sequenceRng, validateStory, viewNode } from "../src/index.ts";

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
const ctx = (blood: number): StoryContext => ({
  sheet: { ...sheet, bloodCur: blood },
  clan: "brujah",
  selfControl: 2,
  flags: {},
});

const court: Story = {
  id: "hovet-prov",
  version: 1,
  title: "Hovet prövar",
  teaser: "…",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "chapter",
  entry: "start",
  brief: {
    question: "Vem bär ansvaret?",
    decides: "Fursten.",
    proposals: [{ text: "Sheriffen redogör.", status: "På dagordningen." }],
    positions: [{ who: "Ruth", stance: "Säger lite." }],
    risks: ["Det som sägs går inte att ta tillbaka."],
  },
  nodes: {
    start: {
      id: "start",
      text: "Trapphallen.",
      choices: [
        {
          id: "ask",
          label: "Fråga sheriffen.",
          audience: "public",
          beast: {
            label: "Väs åt sheriffen.",
            outcome: {
              next: "END",
              minutes: { decision: "Den nya visade tänderna.", owner: "Sheriffen" },
              effects: [{ type: "npc", npc: "ruth", delta: -2, note: "…" }],
            },
          },
          outcomes: {
            auto: {
              next: "END",
              minutes: { decision: "Sheriffen svarade.", owner: "Sheriffen", deadline: "i morgon" },
              effects: [
                { type: "npc", npc: "ruth", delta: 1, note: "…" },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        { id: "quiet", label: "Tig.", outcomes: { auto: { next: "END" } } },
      ],
    },
  },
};

describe("hovet sammanträder som spel", () => {
  it("storyn med odjur, underlag och protokoll är giltig", () => {
    expect(validateStory(court)).toEqual([]);
  });

  it("valen vid hovet visar vad de brukar leda till", () => {
    const v = viewNode(court, "start", ctx(7))!;
    expect(v.choices[0]!.tends).toEqual(["Maskeraden tunnas ut", "Förtroendet växer"]);
    expect(v.choices[1]!.tends).toEqual([]);
  });

  it("odjuret visar sig bara när rollen är hungrig", () => {
    expect(viewNode(court, "start", ctx(7))!.choices[0]!.beast).toBeNull();
    expect(viewNode(court, "start", ctx(2))!.choices[0]!.beast).toContain("Väs åt sheriffen.");
  });

  it("en hungrig roll som missar Självbehärskningen låter odjuret tala, och det skrivs i protokollet", () => {
    const r = choose(court, "start", "ask", ctx(2), sequenceRng([2, 3]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.beast).toBe("took");
    expect(r.minutes?.decision).toBe("Den nya visade tänderna.");
    expect(r.effects).toEqual([{ type: "npc", npc: "ruth", delta: -2, note: "…" }]);
  });

  it("en hungrig roll som klarar slaget säger det hon tänkt", () => {
    const r = choose(court, "start", "ask", ctx(2), sequenceRng([9, 3]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.beast).toBe("held");
    expect(r.minutes?.deadline).toBe("i morgon");
  });

  it("en mätt roll slår inget slag för odjuret", () => {
    const r = choose(court, "start", "ask", ctx(7), sequenceRng([]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.beast).toBeNull();
  });

  it("ett odjur utan replik fångas", () => {
    const bad = structuredClone(court) as Story;
    (bad.nodes.start!.choices[0] as { beast: { label: string } }).beast.label = " ";
    expect(validateStory(bad)).toContain("Valet start/ask har ett odjur utan replik.");
  });
});
