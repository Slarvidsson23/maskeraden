import { describe, expect, it } from "vitest";
import { nextMoves } from "./views/NastaDrag.tsx";

const base = { blood: { current: 8, max: 10 }, hasHaven: true, xp: 0, hoursLeft: 6, conversations: [] };

describe("det som står på spel", () => {
  it("föreslår bara det rollen behöver, med varför", () => {
    expect(nextMoves(base)).toEqual([]);
    const m = nextMoves({
      ...base,
      blood: { current: 3, max: 10 },
      hasHaven: false,
      courtStanding: "newcomer",
    });
    expect(m.map((x) => x.key)).toEqual(["blod", "tillhall", "hovet"]);
    expect(m[0]!.why).toContain("3 av 10");
  });
  it("föreslår inget som kostar tid när natten är slut, men hovet kostar ingen tid", () => {
    const m = nextMoves({
      ...base,
      blood: { current: 2, max: 10 },
      hasHaven: false,
      courtStanding: "guest",
      hoursLeft: 0,
    });
    expect(m.map((x) => x.key)).toEqual(["hovet"]);
  });
  it("vet inte spelet om rollen har ett tillhåll föreslås det inte", () => {
    expect(nextMoves({ ...base, hasHaven: undefined })).toEqual([]);
  });
});
