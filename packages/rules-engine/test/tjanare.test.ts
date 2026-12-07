import { describe, expect, it } from "vitest";
import { retainerNight, sequenceRng } from "../src/index.ts";

describe("tjänare och ghouls", () => {
  it("ett lyckat slag är ett utfört uppdrag", () => {
    const o = retainerNight({ kind: "servant", skill: 3, loyalty: 3 }, sequenceRng([8, 2, 3]));
    expect(o.success).toBe(true);
    expect(o.lost).toBe(false);
  });
  it("en ghoul utan blod i över en vecka tappar lojalitet, och går vid noll", () => {
    const o = retainerNight({ kind: "ghoul", skill: 2, loyalty: 1, unfedNights: 9 }, sequenceRng([5, 5, 4]));
    expect(o.loyalty).toBe(-1);
    expect(o.lost).toBe(true);
  });
  it("en hemlig ghoul kan synas", () => {
    const o = retainerNight({ kind: "ghoul", skill: 2, loyalty: 3, secret: true }, sequenceRng([5, 5, 1]));
    expect(o.noticed).toBe(true);
    const ok = retainerNight({ kind: "ghoul", skill: 2, loyalty: 3, secret: false }, sequenceRng([5, 5]));
    expect(ok.noticed).toBe(false);
  });
});
