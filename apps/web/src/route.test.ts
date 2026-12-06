import { describe, expect, it } from "vitest";
import { fromHash, toHash } from "./lib/route.ts";

describe("adresser", () => {
  it("vy och flik åt båda hållen", () => {
    expect(toHash("inbox", "calendar")).toBe("#/inkorg/kalender");
    expect(fromHash("#/inkorg/kalender")).toEqual({ view: "inbox", tab: "calendar" });
    expect(toHash("tonight")).toBe("#/i-natt");
    expect(fromHash("#/i-natt")).toEqual({ view: "tonight", tab: undefined });
  });

  it("en okänd adress ger ingen vy", () => {
    expect(fromHash("#/hemligt/rum")).toEqual({ view: undefined, tab: undefined });
    expect(fromHash("")).toEqual({ view: undefined, tab: undefined });
  });
});
