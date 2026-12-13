import { describe, expect, it } from "vitest";
import { introduktioner, PERSONER, personerI, registret, storyById } from "../src/index.ts";

describe("personregistret (feedbacken 13 december)", () => {
  it("varje person har minst ett steg och unika namn", () => {
    const namn = PERSONER.map((p) => p.namn);
    expect(new Set(namn).size).toBe(namn.length);
    for (const p of PERSONER) {
      expect(p.steg.length).toBeGreaterThan(0);
      for (const s of p.steg) expect(s.length).toBeGreaterThan(20);
    }
  });

  it("Paul vid middagen är inte Paul DiCarlo 1972", () => {
    expect(personerI("Paul ser på dig.", [], 1).map((p) => p.namn)).toEqual(["Paul"]);
    expect(personerI("Paul DiCarlo frågar.", [], 4).map((p) => p.namn)).toEqual(["Paul DiCarlo"]);
    expect(personerI("Paulus ber.", [], 1)).toEqual([]);
  });

  it("första mötet beskriver, nästa berättelse fördjupar", () => {
    const middagen = storyById("middagen")!;
    const forsta = introduktioner([], middagen, ["paul"], "paul");
    expect(forsta.find((i) => i.namn === "Paul")?.slag).toBe("forsta");
    const efter = registret([{ story_id: "middagen", node_id: "END", log: [{ from: "paul" }] }], storyById);
    const paul = efter.find((k) => k.namn === "Paul")!;
    expect(paul.niva).toBe(1);
    // Samma nod i samma berättelse en gång till ger ingen ny rad.
    expect(
      introduktioner(efter, middagen, ["paul", "lothar"], "lothar").some(
        (i) => i.namn === "Paul" && i.slag === "forsta",
      ),
    ).toBe(false);
  });

  it("Marianna i del II börjar med klostret, inte middagen", () => {
    const k = registret([{ story_id: "svarta-klostret", node_id: "marianna", log: [] }], storyById);
    expect(k.find((x) => x.namn === "Marianna")?.vet[0]).toMatch(/svart klänning/);
  });
});
