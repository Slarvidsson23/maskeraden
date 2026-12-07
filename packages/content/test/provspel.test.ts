import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { playthrough, storyWarnings, TEST_ROLES } from "../../rules-engine/src/index.ts";
import { STORIES } from "../src/index.ts";

// Varningar som fanns när provspelet byggdes. Många av dem läses av spelservern (epiloger, bifigurernas drag) och
// är inga fel. En ny berättelse får inte lägga till fler: ett löfte ska hållas, ett minne ska användas.
const baseline = new Set<string>(
  JSON.parse(readFileSync(new URL("./provspel-baslinje.json", import.meta.url), "utf8")) as string[],
);

describe("författarens provspel (steg 7)", () => {
  it("varje berättelse går att spela med varje provroll utan att motorn fastnar", () => {
    for (const s of STORIES)
      for (const r of TEST_ROLES) {
        const p = playthrough(s, r, {}, 7);
        expect(p.steps.length, `${s.id} med ${r.id}`).toBeGreaterThan(0);
      }
  });

  it("samma frö ger samma förlopp, och ett annat val ger ett annat", () => {
    const s = STORIES.find((x) => Object.values(x.nodes).some((n) => n.choices.length > 1))!;
    const a = playthrough(s, TEST_ROLES[1]!, {}, 3);
    const b = playthrough(s, TEST_ROLES[1]!, {}, 3);
    expect(b).toEqual(a);
    const other = a.steps[0]!.choices.find((c) => c.available && c.id !== a.steps[0]!.picked);
    if (other) {
      const c = playthrough(s, TEST_ROLES[1]!, { 0: other.id }, 3);
      expect(c.steps[0]!.picked).toBe(other.id);
    }
  });

  it("inget läge där varje val är att dricka, skada eller tvinga", () => {
    expect(storyWarnings(STORIES).filter((w) => w.kind === "trap")).toEqual([]);
  });

  it("inga nya löften som aldrig följs upp, och inga nya minnen som inget möte använder", () => {
    const fresh = storyWarnings(STORIES)
      .filter((w) => w.kind === "promise" || w.kind === "memory")
      .map((w) => `${w.story}: ${w.text}`)
      .filter((w) => !baseline.has(w));
    expect(fresh).toEqual([]);
  });
});
