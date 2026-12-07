/**
 * Takt och balans (M4 efter granskningen): 7 och 21 berättelser i följd med de fyra provrollernas spelstilar. Varje
 * berättelse räknas som en natt. Testet skriver ut fördelningen i CI-loggen och stoppar det som granskningen varnar
 * för: blinda gränder (inget att göra), en Humanity som rasar av småsaker, och moralpress som inte märks.
 */
import { describe, expect, it } from "vitest";
import { playChapter, TEST_ROLES } from "../../rules-engine/src/index.ts";
import { STORIES } from "../src/stories.ts";

const RUNS = 120;

function simulate(nights: number) {
  return TEST_ROLES.map((role) => {
    const runs = Array.from({ length: RUNS }, (_, i) =>
      playChapter(STORIES, role, i + 1, {
        scenarios: ["vittnet-fran-kaj-4"],
        flags: { "fn.6": true },
        maxStories: nights,
        policy: "style",
      }),
    );
    const loss = runs.map((r) => role.ctx.sheet.humanity - r.ctx.sheet.humanity);
    return {
      role: role.id,
      stuck: runs.filter((r) => r.played.length < nights).length,
      meanLoss: loss.reduce((a, b) => a + b, 0) / RUNS,
      maxLoss: Math.max(...loss),
    };
  });
}

describe("takt över 7 och 21 nätter (M4)", () => {
  for (const nights of [7, 21]) {
    it(`${nights} nätter: alltid något att göra, och Humanity sjunker av gärningar, inte av småsaker`, () => {
      const rows = simulate(nights);
      console.log(
        `${nights} nätter\n` +
          rows
            .map(
              (r) =>
                `${r.role}: fastnade ${r.stuck}, Humanity −${r.meanLoss.toFixed(2)} (högst −${r.maxLoss})`,
            )
            .join("\n"),
      );
      for (const r of rows) {
        expect(r.stuck, `${r.role} fastnade`).toBe(0);
        expect(r.meanLoss, `${r.role} tappar för fort`).toBeLessThan(nights === 7 ? 1 : 2);
      }
      if (nights === 21) {
        const by = Object.fromEntries(rows.map((r) => [r.role, r.meanLoss]));
        // Den som tvingar sig fram ska märka det mer än den som håller sig till hovets ordning.
        expect(by.tvang!).toBeGreaterThan(by.lojal!);
      }
    });
  }
});
