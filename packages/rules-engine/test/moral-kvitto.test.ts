import { describe, expect, it } from "vitest";
import { moralLine, vowAgainLine } from "../src/story.ts";

// Omtestet 7 december, R3: kvittot säger vad som hände och varför det räknas, eller inte, vid tröskeln.
describe("R3 moralens kvitto", () => {
  it("en lögn på nivå 9 prövar inte samvetet vid mänsklighet 6", () => {
    const line = moralLine({ act: "du ljög för Elin", level: 9, humanity: 6, tested: false });
    expect(line).toContain("Det du gjorde: du ljög för Elin. En synd på nivå 9.");
    expect(line).toContain("prövades inte");
  });
  it("en gärning på nivå 7 prövar samvetet vid mänsklighet 7", () => {
    expect(moralLine({ act: "du tog för mycket", level: 7, humanity: 7, tested: true })).toContain(
      "så det prövades.",
    );
  });
  it("ett avbrutet försök är ingen gärning", () => {
    expect(moralLine({ act: null, level: 5, humanity: 7, tested: false })).toBe(
      "Försöket blev aldrig en gärning, så samvetet prövades inte.",
    );
  });
});

describe("ett löfte som bryts igen", () => {
  it("hänvisar till Förvandlingen med bandets namn", () => {
    const line = vowAgainLine("ljuga", { name: "Elin", relation: "syster", state: "oroligt" });
    expect(line).toContain("Elin");
    expect(line).toContain("Förvandlingen");
    expect(line).not.toContain("{band}");
  });
});
