import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLACES } from "../src/platskatalog.ts";
import { STORIES } from "../src/stories.ts";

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
});
