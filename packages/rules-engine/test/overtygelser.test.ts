import { describe, expect, it } from "vitest";
import {
  CONCEPT_CONVICTIONS,
  CONCEPTS,
  CONVICTIONS,
  convictionLine,
  convictionStep,
  isDeed,
} from "../src/index.ts";

describe("det du fortfarande tror på", () => {
  it("varje övertygelse pekar på handlingar som finns", () => {
    for (const [k, c] of Object.entries(CONVICTIONS))
      for (const d of [...c.betrayedBy, ...c.keptBy]) expect(isDeed(d), `${k}: ${d}`).toBe(true);
  });

  it("varje koncept har två övertygelser", () => {
    for (const c of CONCEPTS) expect(CONCEPT_CONVICTIONS[c.id]?.length, c.id).toBe(2);
  });

  it("en handling emot får den att svikta, en till får den att brista", () => {
    const a = convictionStep(
      [{ key: "ingen-ska-do", state: "lever", checked: 10 }],
      [{ deed: "skadade-manniska", night: 11 }],
      11,
    );
    expect(a.convictions[0]!.state).toBe("sviktar");
    expect(a.events[0]!.kind).toBe("sviktar");
    const b = convictionStep(a.convictions, [{ deed: "sog-ut", night: 12 }], 12);
    expect(b.convictions[0]!.state).toBe("brusten");
    expect(convictionLine(b.convictions[0]!)).toContain("en gång");
  });

  it("en handling som håller lagar det som sviktade, och ger Vilja när den redan höll", () => {
    const a = convictionStep(
      [{ key: "halla-ord", state: "sviktar", checked: 1 }],
      [{ deed: "holl-ord", night: 2 }],
      2,
    );
    expect(a.convictions[0]!.state).toBe("lever");
    expect(a.willpower).toBe(0);
    const b = convictionStep(a.convictions, [{ deed: "holl-ord", night: 3 }], 3);
    expect(b.willpower).toBe(1);
  });

  it("det som redan är prövat räknas inte igen, och en brusten lagas inte av en handling", () => {
    const a = convictionStep(
      [{ key: "halla-ord", state: "lever", checked: 5 }],
      [{ deed: "brot-lofte", night: 4 }],
      6,
    );
    expect(a.convictions[0]!.state).toBe("lever");
    const b = convictionStep(
      [{ key: "halla-ord", state: "brusten", checked: 5 }],
      [{ deed: "holl-ord", night: 6 }],
      6,
    );
    expect(b.convictions[0]!.state).toBe("brusten");
  });
});
