/**
 * Nettot för rörelsernas uttag (M4 efter granskningen). Kapital, lojalitet och synlighet över sex kapitel för varje
 * uttagsnivå, i en industri på nivå 2 med lojalitet 3 från början. Testet skriver ut tabellen och vaktar balansen:
 * utsugning ska inte löna sig mer än normalt, hårt uttag får ge mer pengar men bara till ett pris som syns (namnet
 * blir känt och människan slutar bry sig), och varsamt ska ge något annat än pengar.
 */
import { describe, expect, it } from "vitest";
import {
  businessYield,
  EXTRACTION,
  EXTRACTION_LEVELS,
  NAMED_VISIBILITY,
  type ExtractionLevel,
} from "../../rules-engine/src/index.ts";

function run(ex: ExtractionLevel, chapters: number) {
  let loyalty = 3;
  let level = 2;
  let capital = 0;
  let streak = 0;
  let visibility = 0;
  for (let ch = 0; ch < chapters; ch++) {
    capital += businessYield("industry", level, ex, false, loyalty).capital;
    loyalty = Math.max(0, Math.min(5, loyalty + EXTRACTION[ex].loyalty));
    visibility = Math.max(0, visibility + EXTRACTION[ex].visibility);
    streak = ex === "utsugning" ? streak + 1 : 0;
    if (streak >= 2) {
      level = Math.max(1, level - 1);
      streak = 0;
    }
  }
  return { capital: capital / 100, loyalty, visibility };
}

describe("rörelsernas netto (M4)", () => {
  it("tabellen över sex kapitel, och balansen", () => {
    const six = Object.fromEntries(EXTRACTION_LEVELS.map((e) => [e, run(e, 6)])) as Record<
      ExtractionLevel,
      ReturnType<typeof run>
    >;
    console.log(
      EXTRACTION_LEVELS.map(
        (e) => `${e}: ${six[e].capital} K, lojalitet ${six[e].loyalty}, synlighet ${six[e].visibility}`,
      ).join("\n"),
    );
    expect(six.utsugning.capital).toBeLessThanOrEqual(six.normalt.capital);
    expect(six.hart.capital).toBeLessThanOrEqual(six.normalt.capital * 1.25);
    // Det hårda uttaget har ett pris som syns: namnet blir känt och människan slutar bry sig.
    expect(six.hart.visibility).toBeGreaterThanOrEqual(NAMED_VISIBILITY);
    expect(six.hart.loyalty).toBe(0);
    // Det varsamma ger en människa som står på din sida.
    expect(six.varsamt.loyalty).toBe(5);
    expect(six.varsamt.visibility).toBe(0);
  });
});
