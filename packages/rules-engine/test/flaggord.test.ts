import { describe, expect, it } from "vitest";
import { flagWords } from "../src/story.ts";

describe("ord som beror på en flagga (granskningen 13 december)", () => {
  it("väljer ord efter flagga eller arv", () => {
    const t = "{om:boston.nora-mariannas-barn|Hon|Han} går. {om:giovanni-4:sekt-sabbat|Fiende|Främling}.";
    expect(flagWords(t, { flags: { "boston.nora-mariannas-barn": true }, legacy: [] })).toBe(
      "Hon går. Främling.",
    );
    expect(flagWords(t, { flags: {}, legacy: ["giovanni-4:sekt-sabbat"] })).toBe("Han går. Fiende.");
    expect(flagWords("{om:x|a|}", { flags: {} })).toBe("");
  });
});
