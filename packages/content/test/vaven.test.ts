import { describe, expect, it } from "vitest";
import { storyEraProblems, webProblems } from "../../rules-engine/src/index.ts";
import { STORIES } from "../src/stories.ts";

describe("uppdragsväven", () => {
  it("har inga återvändsgränder, inga spår ut i tomma intet och inga upprepade scener", () => {
    expect(webProblems(STORIES)).toEqual([]);
  });

  it("varje berättelse använder bara förmågor som finns i dess epok (Vinterhamn: nutid)", () => {
    expect(STORIES.flatMap((s) => storyEraProblems(s, s.era ?? "nutid"))).toEqual([]);
  });

  it("Brödet får sitt svar ur stadens lott: listan ger ett belägg om säljaren, och sheriffen prövar det", () => {
    const effects = (id: string) =>
      Object.values(STORIES.find((s) => s.id === id)!.nodes).flatMap((n) =>
        n.choices.flatMap((c) => Object.values(c.outcomes).flatMap((o) => o?.effects ?? [])),
      );
    expect(effects("nattjobbet")).toContainEqual({ type: "intrigue_clue", role: "seller", kind: "culprit" });
    expect(effects("mona-bakar-for-en-till")).toContainEqual({
      type: "intrigue_clue",
      role: "seller",
      kind: "verify",
    });
  });
});
