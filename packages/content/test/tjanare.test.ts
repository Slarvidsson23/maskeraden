import { describe, expect, it } from "vitest";
import { recruitByKey, recruitMemory, retainerReport } from "../src/index.ts";

describe("tjänare och ghouler har egen röst (Perspektiv och vampyrålder, 12 dec)", () => {
  it("Hassan som anställd sätter en gräns, och som ghoul ber han om mer", () => {
    const servant = retainerReport("Hassan Amiri", "blod", true, undefined, {
      key: "hassan",
      kind: "servant",
    });
    const ghoul = retainerReport("Hassan Amiri", "blod", true, undefined, { key: "hassan", kind: "ghoul" });
    expect(servant).toContain("fler gånger än jag måste");
    expect(ghoul).toContain("Får jag");
  });

  it("Sara som hemlig ghoul berättar vem som fick täcka upp", () => {
    expect(retainerReport("Sara Holt", "blod", true, undefined, { key: "sara", kind: "ghoul" })).toContain(
      "kollegas pass",
    );
  });

  it("utan egen röst blir rapporten som förut, och spaningens rad sätts in", () => {
    expect(retainerReport("Dan Ek", "vakta", true)).toContain("Dan satt vid dörren");
    expect(
      retainerReport("Hassan Amiri", "spana", true, "Det står i akten nu.", {
        key: "hassan",
        kind: "servant",
      }),
    ).toContain("Det står i akten nu.");
  });

  it("samma Hassan: den som svek honom får inte anställa honom, den som drack kaffet får ett eget ja", () => {
    const h = recruitByKey("hassan")!;
    expect(recruitMemory(h, new Set(["hassan.svek"]))?.refuses).toBe(true);
    expect(recruitMemory(h, new Set(["hassan.kaffet"]))?.yes).toContain("kaffet");
    expect(recruitMemory(h, new Set())).toBeNull();
  });
});
