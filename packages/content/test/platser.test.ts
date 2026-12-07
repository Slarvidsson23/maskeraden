import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateStory, type Story } from "../../rules-engine/src/index.ts";
import { PLACE_EVENTS, unseenEvents } from "../src/platser.ts";

const seed = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");
const placeSlugs = [
  ...new Set(
    [
      ...seed.matchAll(
        /\('01938000-0000-7000-8000-000000000001', '([a-z0-9-]+)', '[^']+', '(?:permanent|club|elysium)'/g,
      ),
    ]
      .map((m) => m[1]!)
      .concat(
        [...seed.matchAll(/\('([a-z0-9-]+)', '[^']+', '[a-z-]+', '[^']+',\s*'\{"fredat"/g)].map((m) => m[1]!),
      ),
  ),
];

describe("platser som lever", () => {
  it("varje plats i startdatan har minst tre händelser", () => {
    expect(placeSlugs.length).toBeGreaterThanOrEqual(9);
    for (const p of placeSlugs) expect((PLACE_EVENTS[p] ?? []).length, p).toBeGreaterThanOrEqual(3);
  });

  it("varje händelse har en egen nyckel som börjar med platsen, och ingen text upprepas", () => {
    const keys = new Set<string>();
    const texts = new Set<string>();
    for (const [place, events] of Object.entries(PLACE_EVENTS)) {
      expect(placeSlugs, place).toContain(place);
      for (const e of events) {
        expect(e.key.startsWith(`${place}.`), e.key).toBe(true);
        expect(keys.has(e.key), e.key).toBe(false);
        expect(texts.has(e.text), e.key).toBe(false);
        keys.add(e.key);
        texts.add(e.text);
      }
    }
  });

  it("följderna håller samma regler som i en story", () => {
    for (const events of Object.values(PLACE_EVENTS))
      for (const e of events) {
        const s: Story = {
          id: e.key,
          version: 1,
          title: e.key,
          teaser: "",
          type: "street",
          area: "soderport",
          themes: [],
          hours: 1,
          cooldown: "once",
          entry: "n",
          nodes: {
            n: {
              id: "n",
              text: e.text,
              choices: [
                { id: "c", label: "Vänta", outcomes: { auto: { next: "END", effects: e.effects ?? [] } } },
              ],
            },
          },
        };
        expect(validateStory(s), e.key).toEqual([]);
      }
  });

  it("det man redan har sett kommer inte tillbaka", () => {
    expect(unseenEvents("varvet", ["varvet.containern"]).map((e) => e.key)).not.toContain(
      "varvet.containern",
    );
  });
});
