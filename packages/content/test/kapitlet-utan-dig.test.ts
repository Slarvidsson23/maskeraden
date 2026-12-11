import { describe, expect, it } from "vitest";
import { absenceLine, CHAPTER_WITHOUT_YOU, NPCS } from "../src/index.ts";

describe("fjärde omtestet: kapitlet utan dig", () => {
  it("budgivningen säger vem som vinner på att rollen höll sig undan, med klockans läge", () => {
    const l = absenceLine("budgivningen", "Vem är garant?", [{ label: "Brist", value: 2, steps: 6 }]);
    expect(l.text).toContain("fursten själv blir garant");
    expect(l.text).toContain("Brist: 2 av 6.");
    expect(l.text).not.toContain("{klockor}");
  });

  it("en fråga utan egen rad får ett besked med frågan", () => {
    const l = absenceLine("okand", "Vem äger natten?", []);
    expect(l.text).toContain("”Vem äger natten?”");
    expect(l.text.endsWith(".")).toBe(true);
  });

  it("varje besked kommer från en bifigur som finns i staden", () => {
    const slugs = new Set(NPCS.map((n) => n.slug));
    for (const l of Object.values(CHAPTER_WITHOUT_YOU)) expect(slugs.has(l.npc), l.npc).toBe(true);
  });
});
