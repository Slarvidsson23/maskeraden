import { describe, expect, it } from "vitest";
import { PLATSER, platsFor, ROSTER, rosterFor, GIOVANNI_TIDER } from "../src/index.ts";

describe("scenens lager i Giovannikrönikan (feedbacken 13 december, kväll)", () => {
  it("en människa hör aldrig Hungern eller Odjuret", () => {
    for (const key of Object.keys(ROSTER)) {
      const [story, node] = key.split("/") as [string, string];
      for (const v of rosterFor(story, node, true, () => true))
        expect(["Hungern", "Odjuret"]).not.toContain(v.name);
    }
  });
  it("varje berättelse i krönikan med en tid har en plats", () => {
    const utan = Object.keys(GIOVANNI_TIDER).filter(
      (id) => !id.includes("-till-") && !id.startsWith("ny-i-") && id !== "sekten" && !PLATSER[id],
    );
    expect(utan).toEqual([]);
  });
  it("läsningar kräver förmågan", () => {
    expect(
      platsFor(
        "massan",
        () => true,
        () => 0,
      )!.lasningar,
    ).toEqual([]);
    expect(
      platsFor(
        "massan",
        () => true,
        () => 3,
      )!.lasningar.length,
    ).toBeGreaterThan(0);
  });
});
