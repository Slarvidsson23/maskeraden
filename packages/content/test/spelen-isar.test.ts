/**
 * Spelen hålls isär (designgenomgången 14 december): scenens lager för ett spel lämnar aldrig ut det andra spelets
 * platser, röster eller personer, och de gemensamma funktionerna har innehåll i båda spelen.
 */
import { describe, expect, it } from "vitest";
import { featuresOfEra, GAME_FEATURES, gameOfEra } from "../../rules-engine/src/index.ts";
import { PERSONER, PLACES, PLATSER, sceneLayers, STORIES, tidFor, VINTERHAMN_PLATSER } from "../src/index.ts";

const alla = () => true;
const max = () => 5;
const giovanniStories = STORIES.filter((s) => tidFor(s.id));
const vinterhamnStories = STORIES.filter((s) => !tidFor(s.id));

describe("spelen hålls isär", () => {
  it("epoken avgör spelet", () => {
    expect(gameOfEra("nutid")).toBe("vinterhamn");
    expect(gameOfEra(null)).toBe("vinterhamn");
    expect(gameOfEra("karpaterna")).toBe("giovanni");
    expect(featuresOfEra("nutid").city).toBe(true);
    expect(featuresOfEra("karpaterna").city).toBe(false);
  });

  it("de gemensamma funktionerna finns i båda spelen", () => {
    for (const k of [
      "choiceCosts",
      "dice",
      "innerLife",
      "humanityCandles",
      "placeNotes",
      "personReadings",
    ] as const)
      expect(GAME_FEATURES.vinterhamn[k] && GAME_FEATURES.giovanni[k]).toBe(true);
  });

  it("de unika funktionerna finns bara i sitt spel", () => {
    for (const k of ["city", "court", "nightClock", "exposure", "dossiers", "restart"] as const)
      expect([GAME_FEATURES.vinterhamn[k], GAME_FEATURES.giovanni[k]]).toEqual([true, false]);
    for (const k of ["parts", "chapters", "mortalPrelude", "register"] as const)
      expect([GAME_FEATURES.vinterhamn[k], GAME_FEATURES.giovanni[k]]).toEqual([false, true]);
  });

  it("Vinterhamns lager visar aldrig en plats, röst eller person ur Giovannikrönikan", () => {
    const v = sceneLayers("vinterhamn");
    const giovanniNamn = new Set(Object.values(PLATSER).map((p) => p.namn));
    for (const s of giovanniStories) {
      expect(v.place(s, alla, max)).toBeNull();
      for (const n of Object.keys(s.nodes)) expect(v.voices(s.id, n, false, alla)).toBeNull();
    }
    for (const s of vinterhamnStories) {
      const p = v.place(s, alla, max);
      if (p) expect(giovanniNamn.has(p.namn)).toBe(false);
    }
    for (const p of PERSONER) expect(v.readings(p.namn, max)).toEqual([]);
  });

  it("Giovannikrönikans lager visar aldrig en plats eller röst ur Vinterhamn", () => {
    const g = sceneLayers("giovanni");
    const vinterhamnNamn = new Set(Object.values(VINTERHAMN_PLATSER).map((p) => p.namn));
    for (const s of vinterhamnStories) {
      expect(g.place(s, alla, max)).toBeNull();
      for (const n of Object.keys(s.nodes)) expect(g.voices(s.id, n, false, alla)).toBeNull();
    }
    for (const s of giovanniStories) {
      const p = g.place(s, alla, max);
      if (p) expect(vinterhamnNamn.has(p.namn)).toBe(false);
    }
  });

  it("Vinterhamns platsrutor täcker platserna i katalogen och berättelserna där", () => {
    for (const slug of Object.keys(PLACES)) expect(VINTERHAMN_PLATSER[slug], slug).toBeDefined();
    const v = sceneLayers("vinterhamn");
    const kaj = vinterhamnStories.find((s) => s.place === "kaj-4");
    expect(kaj && v.place(kaj, alla, max)?.namn).toBe("Kaj 4");
  });

  it("läsningarna i platsrutan kräver förmågan", () => {
    const v = sceneLayers("vinterhamn");
    const kaj = vinterhamnStories.find((s) => s.place === "kaj-4")!;
    expect(v.place(kaj, alla, () => 0)?.lasningar).toEqual([]);
    expect(v.place(kaj, alla, () => 5)?.lasningar.length).toBeGreaterThan(0);
  });
});
