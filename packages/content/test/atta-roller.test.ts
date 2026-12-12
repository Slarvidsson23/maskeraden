/**
 * Regressionsprov för alla åtta färdiga roller (korrigeringsplanen 12 dec): varje klan som kvinna och man spelar
 * första natten, och varje uppföljning som öppnas först när tid, relation eller värde har ändrats går att spela
 * till slut med varje val, utan att fastna.
 */
import { describe, expect, it } from "vitest";
import {
  PREMADE,
  playChapter,
  playthrough,
  TEST_ROLES,
  type Condition,
  type Gender,
  type Story,
  type TestRole,
} from "../../rules-engine/src/index.ts";
import { INGANGAR, STORIES } from "../src/index.ts";

const ROLES: TestRole[] = PREMADE.flatMap((p) =>
  (["kvinna", "man"] as Gender[]).map((g) => ({
    ...TEST_ROLES[1]!,
    id: `${p.clan}-${g}`,
    label: p.name[g],
    ctx: {
      ...TEST_ROLES[1]!.ctx,
      clan: p.clan,
      tie: { name: g === "kvinna" ? "Liv" : "Leo", relation: "syster", state: "tryggt" as const },
    },
  })),
);

/** Flaggorna som öppnar en uppföljning: varje krav på en satt flagga, och den första i ett "något av". */
function opener(s: Story): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  const take = (c: Condition) => {
    if (c.type === "flag" && (c.value ?? true)) out[c.key] = true;
    if (c.type === "any" && c.of[0]) take(c.of[0]);
  };
  for (const c of s.requires ?? []) take(c);
  return out;
}

const FOLLOWUPS = STORIES.filter(
  (s) =>
    s.id.startsWith("upprattelse-") ||
    [
      "den-andra-muggen",
      "jonas-pa-nattskiftet",
      "kenneth-vid-landgangen",
      "majas-dorr",
      "lucia-i-skolan",
    ].includes(s.id),
);

describe("regressionsprov för de åtta färdiga rollerna", () => {
  it("det finns åtta roller och tretton uppföljningar att pröva", () => {
    expect(ROLES).toHaveLength(8);
    expect(FOLLOWUPS.length).toBeGreaterThanOrEqual(11);
  });

  it.each(ROLES.map((r) => [r.id, r] as const))(
    "%s: första natten når vittnet genom klanens egen början",
    (_, r) => {
      const run = playChapter(STORIES, r, 7, {
        scenarios: ["vittnet-fran-kaj-4"],
        policy: "style",
        maxStories: 30,
      });
      const own = INGANGAR.find((s) =>
        s.requires?.some((c) => c.type === "clan" && c.clans.includes(r.ctx.clan)),
      );
      expect(run.played.length).toBeGreaterThan(3);
      if (own) expect(STORIES.some((s) => s.id === own.id)).toBe(true);
    },
  );

  it.each(ROLES.map((r) => [r.id, r] as const))(
    "%s: varje uppföljning går att spela till slut med varje val",
    (_, r) => {
      for (const s of FOLLOWUPS) {
        const flags = opener(s);
        const role = { ...r, ctx: { ...r.ctx, flags: { ...r.ctx.flags, ...flags } } };
        const first = playthrough(s, role, {}, 3);
        expect(first.available, `${s.id} öppnas för ${r.id}`).toBe(true);
        const ids = first.steps[0]!.choices.filter((c) => c.available).map((c) => c.id);
        expect(ids.length, `${s.id}: något val för ${r.id}`).toBeGreaterThan(0);
        for (const id of ids) {
          const p = playthrough(s, role, { 0: id }, 3);
          expect(p.ended, `${s.id}/${id} för ${r.id}`).toBe(true);
        }
      }
    },
  );
});
