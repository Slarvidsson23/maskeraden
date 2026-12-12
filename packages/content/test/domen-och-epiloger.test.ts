import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { validateStory } from "../../rules-engine/src/index.ts";
import { DOMEN_OCH_EPILOGER, FORTSATTNING_PREFIX, STORIES, VIKTORS_NATT } from "../src/index.ts";

describe("domen och epilogerna (12 december)", () => {
  it("scenerna håller och finns bland berättelserna", () => {
    for (const s of DOMEN_OCH_EPILOGER) {
      expect(validateStory(s), s.id).toEqual([]);
      expect(STORIES.some((x) => x.id === s.id)).toBe(true);
    }
  });

  it("varje väg genom en epilog lämnar en fortsättning till nästa säsong", () => {
    for (const s of DOMEN_OCH_EPILOGER.filter((x) => x.id.startsWith("epilog-")))
      for (const node of Object.values(s.nodes))
        for (const c of node.choices) {
          const effects = Object.values(c.outcomes).flatMap((o) => o?.effects ?? []);
          expect(
            effects.some((e) => e.type === "flag" && e.key.startsWith(FORTSATTNING_PREFIX)),
            `${s.id}/${c.id}`,
          ).toBe(true);
        }
  });
});

describe("Viktors natt i en version", () => {
  const src = readdirSync(new URL("../src/", import.meta.url))
    .filter((f) => f.endsWith(".ts"))
    .map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8"))
    .join("\n");

  it("ett skott, inte flera, och ingen båt utan lanternor", () => {
    expect(src).not.toMatch(/natten (för|efter) skotten/);
    expect(src).not.toMatch(/lanternor/);
    expect(src).not.toMatch(/stod alldeles stilla och tittade/);
  });

  it("kunskapen om vad Viktor såg är densamma överallt", () => {
    expect(VIKTORS_NATT).toContain("låg stilla en minut och reste sig");
    expect(src.match(/Viktor Ed såg en lång man i grå rock skjuta/g)?.length).toBe(1);
  });
});
