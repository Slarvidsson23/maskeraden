import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { COURT_AGE, npcTime, TIME_SOURCES } from "../src/index.ts";
import { STORIES } from "../src/stories.ts";

describe("klan, ålder och vem som vet vad (Perspektiv och vampyrålder, 12 dec)", () => {
  it("utan belägg är allt okänt, men hovets räkning syns", () => {
    const t = npcTime("agnes-wrede", { knowledge: [], lore: [] })!;
    expect(t.tier?.label).toBe("äldre");
    expect(t.entries.every((e) => e.status === "okant")).toBe(true);
  });

  it("ett osäkert belägg är obekräftat och visar sin källa", () => {
    const t = npcTime("agnes-wrede", {
      knowledge: [{ key: "kranen.agnes", certainty: "trolig", source_label: "Lampan i kranen" }],
      lore: [],
    })!;
    const f = t.entries.find((e) => e.slot === "forvandling")!;
    expect(f.status).toBe("obekraftat");
    expect(f.claims[0]!.source).toBe("Lampan i kranen");
    expect(f.claims[0]!.text).toContain("1987");
  });

  it("brevet från 1911 daterar brevet, inte furstinnan", () => {
    const t = npcTime("agnes-wrede", {
      knowledge: [],
      lore: [{ lore_id: "arkivet-1911", title: "Brevet från 1911" }],
    })!;
    const a = t.entries.find((e) => e.slot === "ankomst")!;
    expect(a.claims[0]!.certainty).toBe("hörsägen");
    expect(a.claims[0]!.text).toContain("säger brevet inget om");
  });

  it("människor och ghouler har ingen åldersklass i hovet", () => {
    expect(npcTime("viktor", { knowledge: [], lore: [] })).toBeNull();
    expect(npcTime("inez-sand", { knowledge: [], lore: [] })).toBeNull();
  });

  it("varje belägg finns i en berättelse", () => {
    const text = JSON.stringify(STORIES);
    for (const s of TIME_SOURCES) expect(text).toContain(`"${s.knowledge ?? s.lore}"`);
  });

  it("hovets räkning är densamma som i startdatan", () => {
    const seed = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");
    // Furstinnan är äldre i startdatan; de andra hovpersonerna är ancilla eller neonat.
    expect(seed).toMatch(/'ventrue', 'camarilla', 7, 'elder'/);
    expect(Object.values(COURT_AGE)).toContain("neonate");
  });
});
