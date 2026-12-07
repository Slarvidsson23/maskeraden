import { describe, expect, it } from "vitest";
import { huntConsequences, sequenceRng } from "../src/index.ts";

describe("jaktens moraliska följder (M2)", () => {
  it("ett oskatt offer ger ingen synd och inget slag", () => {
    expect(huntConsequences("fine", { humanity: 7, conscience: 3 }, sequenceRng([]))).toEqual({
      effects: [],
      conscience: null,
    });
  });
  it("sjukhus är nivå 8: Humanity 7 prövas inte, Humanity 8 prövas", () => {
    expect(
      huntConsequences("hospital", { humanity: 7, conscience: 3 }, sequenceRng([])).conscience,
    ).toBeNull();
    const r = huntConsequences("hospital", { humanity: 8, conscience: 3 }, sequenceRng([2, 3, 4]));
    expect(r.conscience?.result).toBe("lost");
    expect(r.effects).toContainEqual(expect.objectContaining({ type: "humanity", amount: -1 }));
  });
  it("ett dödat offer prövas vid Humanity 4 och uppåt och bryter löftet att aldrig döda", () => {
    const r = huntConsequences(
      "dead",
      { humanity: 6, conscience: 3, vows: ["doda"] },
      sequenceRng([9, 9, 2]),
    );
    expect(r.conscience?.result).toBe("held");
    expect(r.effects).toEqual([expect.objectContaining({ type: "vow", vow: "doda" })]);
    const low = huntConsequences("dead", { humanity: 3, conscience: 3 }, sequenceRng([]));
    expect(low.conscience).toBeNull();
  });
});
