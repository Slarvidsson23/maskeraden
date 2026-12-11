import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLACES } from "../src/platskatalog.ts";
import { STORIES, STORY_PLACE } from "../src/stories.ts";

const seed = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");
const text = JSON.stringify(STORIES);

describe("platskatalogen (granskningens F2)", () => {
  it("varje plats ligger i samma område på kartan som i katalogen", () => {
    for (const p of Object.values(PLACES)) {
      const tuple = new RegExp(`\\('${p.slug}', '${p.name}', '([a-z-]+)'`).exec(seed)?.[1];
      const pair = new RegExp(`\\('${p.slug}', '([a-z-]+)'\\)`).exec(seed)?.[1];
      expect(tuple ?? pair, p.slug).toBe(p.area);
    }
  });

  it("Nattkliniken ligger vid Färjeläget, i berättelserna också", () => {
    expect(PLACES.nattkliniken!.area).toBe("farjelaget");
    expect(STORIES.find((s) => s.id === "fn-nattkliniken")?.area).toBe("farjelaget");
    expect(text).not.toMatch(/Nattkliniken (bakom|vid) Centralstationen/);
  });

  it("Sista Skiftet ligger under järnvägsbron i Söderport, på kartan också", () => {
    expect(seed).toContain("Klubben under järnvägsbron i Söderport");
    expect(seed).not.toContain("Klubben under hamnmagasinet");
  });

  it("en berättelse på en plats ligger i platsens område, och varje id finns", () => {
    for (const [id, place] of Object.entries(STORY_PLACE)) {
      const story = STORIES.find((s) => s.id === id);
      expect(story, id).toBeDefined();
      expect(PLACES[place], place).toBeDefined();
      expect(story!.area, id).toBe(PLACES[place]!.area);
      expect(story!.place).toBe(place);
    }
  });

  it("varje namngiven plats utom torget har minst en berättelse", () => {
    const withStory = new Set(Object.values(STORY_PLACE));
    for (const slug of Object.keys(PLACES).filter((p) => p !== "sodra-torget"))
      expect(withStory.has(slug), slug).toBe(true);
  });
});
