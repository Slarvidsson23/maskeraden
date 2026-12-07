import { describe, expect, it } from "vitest";
import { webProblems } from "../../rules-engine/src/index.ts";
import { STORIES } from "../src/stories.ts";

describe("uppdragsväven", () => {
  it("har inga återvändsgränder, inga spår ut i tomma intet och inga upprepade scener", () => {
    expect(webProblems(STORIES)).toEqual([]);
  });
});
