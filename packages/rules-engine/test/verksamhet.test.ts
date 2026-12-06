import { describe, expect, it } from "vitest";
import {
  businessLimit,
  businessPrice,
  businessYield,
  EXTRACTION,
  EXTRACTION_LEVELS,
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
