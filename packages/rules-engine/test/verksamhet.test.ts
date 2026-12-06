import { describe, expect, it } from "vitest";
import {
  activeChains,
  businessLimit,
  businessPrice,
  businessYield,
  EXTRACTION,
  EXTRACTION_LEVELS,
  empirePressure,
  expandCost,
  freeDefense,
  HEAT_MAX,
  type Holding,
  heatThresholds,
  inChain,
  nextHeat,
  rivalStrength,
  challengeHolds,
  tendCost,
  isExtraction,
  sinReaches,
} from "../src/index.ts";

describe("verksamheterna", () => {
  it("normal avkastning är samma som tillgången på samma nivå", () => {
    expect(businessYield("harbour", 2, "normalt", false, 3)).toEqual({
      capital: 400,
      influence: 200,
      sphere: "industri",
      intel: 0,
    });
  });

  it("rätt klan räknas som en nivå mer", () => {
    expect(businessYield("nightlife", 2, "normalt", true, 3).capital).toBe(300);
  });

  it("uttagsnivån styr avkastningen", () => {
    const c = (e: (typeof EXTRACTION_LEVELS)[number]) => businessYield("bank", 1, e, false, 3).capital;
    expect([c("varsamt"), c("normalt"), c("hart"), c("utsugning")]).toEqual([150, 300, 450, 600]);
  });

  it("en människa som slutat bry sig ger hälften", () => {
    expect(businessYield("bank", 1, "utsugning", false, 0).capital).toBe(300);
  });

  it("hårt och utsugning är synder, varsamt sänker synligheten", () => {
    expect(EXTRACTION.varsamt.visibility).toBeLessThan(0);
    expect(EXTRACTION.normalt.sin).toBeUndefined();
    // Hårt prövas bara för den som har mycket mänsklighet kvar, utsugning för de flesta.
    expect(sinReaches(EXTRACTION.hart.sin!.level, 7)).toBe(false);
    expect(sinReaches(EXTRACTION.utsugning.sin!.level, 7)).toBe(true);
  });

  it("pris och antal", () => {
    expect(businessPrice(3)).toBe(1500);
    expect(businessLimit(0)).toBe(1);
    expect(businessLimit(9)).toBe(6);
    expect(isExtraction("hart")).toBe(true);
    expect(isExtraction("allt")).toBe(false);
  });
});

describe("Rörelserna som strategispel", () => {
  const h = (
    kind: Holding["kind"],
    level: number,
    extraction: Holding["extraction"],
    area = "a",
  ): Holding => ({
    kind,
    level,
    extraction,
    area,
  });

  it("två små verksamheter som sköts normalt svalnar", () => {
    const p = empirePressure([h("nightlife", 2, "normalt", "a"), h("mall", 2, "normalt", "b")]);
    expect(p.total).toBe(2);
    expect(nextHeat(4, p.total)).toBe(3);
  });

  it("tre medelstora på hårt tar uppmärksamheten uppåt, och samling i ett område syns", () => {
    const p = empirePressure([h("industry", 3, "hart"), h("media", 3, "hart"), h("bank", 4, "hart")]);
    expect(p.holdings).toBe(9);
    expect(p.concentration).toBe(2);
    expect(nextHeat(0, p.total)).toBe(8);
    expect(nextHeat(8, p.total)).toBe(HEAT_MAX);
  });

  it("varsamt drar ner men aldrig under noll per verksamhet", () => {
    expect(empirePressure([h("nightlife", 1, "varsamt")]).total).toBe(0);
    expect(empirePressure([h("nightlife", 5, "varsamt")]).total).toBe(2);
  });

  it("kedjor ger nivå i avkastning och tryck", () => {
    const hs = [
      h("harbour", 2, "normalt", "a"),
      h("crime", 2, "normalt", "b"),
      h("industry", 1, "normalt", "c"),
    ];
    expect(activeChains(hs).map((c) => c.key)).toEqual(["smuggelvagen", "lasten"]);
    expect(empirePressure(hs).chains).toBe(2);
    expect(inChain("crime", hs)).toBe(true);
    expect(inChain("mall", hs)).toBe(false);
  });

  it("trösklarna staplas", () => {
    expect(heatThresholds(2)).toEqual([]);
    expect(heatThresholds(5)).toEqual(["pratas", "rival"]);
    expect(heatThresholds(10)).toEqual(["pratas", "rival", "hovet", "maskeraden"]);
  });

  it("utmaningar avgörs utan tärning och lika går till försvaret", () => {
    expect(rivalStrength(5)).toBe(2);
    expect(rivalStrength(9)).toBe(4);
    expect(freeDefense("svaltning", { level: 4, loyalty: 4, extraction: "varsamt" })).toBe(3);
    expect(freeDefense("uppkop", { level: 4, loyalty: 4, extraction: "varsamt" })).toBe(2);
    expect(challengeHolds(2, 2)).toBe(true);
    expect(challengeHolds(3, 2)).toBe(false);
  });

  it("skötseln kostar", () => {
    expect(tendCost(3)).toBe(300);
    expect(expandCost(3)).toBe(3200);
  });
});
