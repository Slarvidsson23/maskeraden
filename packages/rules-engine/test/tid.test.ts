import { describe, expect, it } from "vitest";
import { cannotAfford, costLine, TIME, TIME_RULE } from "../src/index.ts";

describe("prisboken för nattens tid", () => {
  it("att gå, prata, läsa, ringa och fortsätta kostar inget; jakt kostar en timme", () => {
    expect([TIME.move, TIME.talk, TIME.read, TIME.phone, TIME.resume]).toEqual([0, 0, 0, 0, 0]);
    expect(TIME.hunt).toBe(1);
    expect(TIME_RULE).toContain("också när du inte hittar något");
  });
  it("knappens text visar kostnad och vad som är kvar", () => {
    expect(costLine(1, 6, 6)).toBe("1 timme · 6 av 6 kvar");
    expect(costLine(2)).toBe("2 timmar");
    expect(costLine(0, 3, 6)).toBe("Kostar ingen tid");
  });
  it("en låst handling säger varför och vad som går i stället", () => {
    expect(cannotAfford(2, 1, "Övningen")).toBe("Du har 1 timme kvar. Övningen kostar 2 timmar.");
    expect(cannotAfford(1, 0)).toContain("Gå till vila");
    expect(cannotAfford(1, 3)).toBeNull();
  });
});
