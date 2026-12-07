import { describe, expect, it } from "vitest";
import { validateStory, type Story } from "../../rules-engine/src/index.ts";
import { NPC_MOVES } from "../src/drag.ts";
import { NPCS } from "../src/npcs.ts";

describe("bifigurernas egna drag", () => {
  const slugs = new Set(NPCS.map((n) => n.slug));
  it("varje drag har en egen nyckel, en bifigur som finns och villkor på vad hen minns", () => {
    const keys = new Set<string>();
    for (const m of NPC_MOVES) {
      expect(keys.has(m.key), m.key).toBe(false);
      keys.add(m.key);
      expect(m.key.startsWith("drag.") || m.key.startsWith("borta."), m.key).toBe(true);
      expect(slugs.has(m.npc), m.npc).toBe(true);
      expect(m.requires.length, m.key).toBeGreaterThan(0);
    }
  });
  it("följderna håller samma regler som i en berättelse", () => {
    for (const m of NPC_MOVES) {
      const s: Story = {
        id: m.key,
        version: 1,
        title: m.key,
        teaser: "",
        type: "street",
        area: "soderport",
        themes: [],
        hours: 0,
        cooldown: "once",
        entry: "n",
        nodes: {
          n: {
            id: "n",
            text: m.text,
            choices: [
              { id: "c", label: "Vakna", outcomes: { auto: { next: "END", effects: m.effects ?? [] } } },
            ],
          },
        },
      };
      expect(validateStory(s), m.key).toEqual([]);
    }
  });
});
