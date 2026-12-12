import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ASSETS } from "../../rules-engine/src/index.ts";
import { BUSINESSES, KEEPER_TEMPERAMENT } from "../src/index.ts";

const seed = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");
const AREAS = ["kajerna", "farjelaget", "soderport", "centralstationen", "gamla-stan"];
const CLANS = ["brujah", "toreador", "ventrue", "nosferatu", "gangrel", "malkavian", "tremere"];

describe("verksamheterna", () => {
  it("har unika namn och slugs, och finns i kända områden", () => {
    expect(new Set(BUSINESSES.map((b) => b.slug)).size).toBe(BUSINESSES.length);
    expect(new Set(BUSINESSES.map((b) => b.name)).size).toBe(BUSINESSES.length);
    for (const b of BUSINESSES) {
      expect(AREAS).toContain(b.area);
      expect(Object.keys(ASSETS)).toContain(b.kind);
      for (const c of b.clans) expect(CLANS).toContain(c);
      expect(b.look.length && b.history.length && b.keeper.text.length && b.question.length).toBeTruthy();
    }
  });

  it("varje klan har minst två verksamheter som passar", () => {
    for (const c of CLANS)
      expect(BUSINESSES.filter((b) => b.clans.includes(c)).length).toBeGreaterThanOrEqual(2);
  });

  it("startdatan har samma rader som katalogen", () => {
    for (const b of BUSINESSES) {
      const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
      const row = `(${q(b.slug)}, ${q(b.area)}, ${q(b.kind)}, ${b.level}, ${q(b.name)}, ${q(`{${b.clans.join(",")}}`)}, ${b.blood ?? 0})`;
      expect(seed).toContain(row);
    }
  });
});

describe("föreståndarnas lynne (12 dec)", () => {
  it("varje rörelse har ett lynne", () => {
    for (const b of BUSINESSES) expect(KEEPER_TEMPERAMENT[b.slug], b.slug).toBeDefined();
  });
});
