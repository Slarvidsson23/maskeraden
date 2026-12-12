import { describe, expect, it } from "vitest";
import { ghoulDeadline } from "./views/Tjanare.tsx";
import { chapterYieldK } from "./views/Makten.tsx";

describe("makten syns natt för natt (genomspelningarna 12 dec)", () => {
  it("rörelsernas avkastning räknas bara för det rollen äger", () => {
    const owned = { slug: "fiskauktionen", name: "Fiskauktionen", level: 2, mine: true, clan_fit: true };
    expect(chapterYieldK([owned])).toBeGreaterThan(0);
    expect(chapterYieldK([{ ...owned, mine: false }])).toBe(0);
  });
  it("en ghouls frist står i spelets nätter", () => {
    expect(ghoulDeadline("Sara Holt", 0)).toBe("Sara behöver blod inom 7 nätter.");
    expect(ghoulDeadline("Sara Holt", 6)).toBe("Sara behöver blod senast i natt.");
    expect(ghoulDeadline("Sara Holt", 8)).toContain("Lojaliteten sjunker");
  });
});
