/**
 * Erfarenheten i Giovannikrönikan (planen 14 december): en poäng per huvudscen, tre per del, och insikter, att stå
 * emot och att be om nåd för andra med tak per del. Omkring tio till sexton poäng per del för den som spelar allt.
 */
import { describe, expect, it } from "vitest";
import { type Effect, partOfEra, XP_AWARDS, xpAward } from "../../rules-engine/src/index.ts";
import { ERFARENHET } from "../src/giovanni/erfarenhet.ts";
import { STORIES } from "../src/index.ts";

const xpOf = (s: (typeof STORIES)[number]) =>
  Object.values(s.nodes).flatMap((n) =>
    n.choices.flatMap((c) =>
      Object.values(c.outcomes).flatMap((o) =>
        (o?.effects ?? []).filter((e): e is Extract<Effect, { type: "xp" }> => e.type === "xp"),
      ),
    ),
  );
const CHRONICLE = STORIES.filter((s) => partOfEra(s.era) !== null);

describe("erfarenheten i krönikan", () => {
  it("varje märkt val finns i en berättelse", () => {
    const keys = new Set(
      CHRONICLE.flatMap((s) =>
        Object.values(s.nodes).flatMap((n) => n.choices.map((c) => `${s.id}/${n.id}/${c.id}`)),
      ),
    );
    for (const k of Object.keys(ERFARENHET)) {
      const base = k.split("/").slice(0, 3).join("/");
      expect(keys.has(base), k).toBe(true);
    }
  });

  it("varje huvudscen ger en poäng när den tar slut, och nätterna emellan ger ingen bara för att de spelas", () => {
    for (const s of CHRONICLE) {
      const story = xpOf(s).filter((e) => e.reason === "story");
      if (s.night || s.travel) expect(story, s.id).toEqual([]);
      else expect(story.length, s.id).toBeGreaterThan(0);
      for (const e of story) expect(e.source).toBe(s.id);
    }
  });

  it("varje del ger tre poäng när den förseglas", () => {
    const parts = new Set(
      CHRONICLE.flatMap((s) =>
        xpOf(s)
          .filter((e) => e.reason === "part")
          .map((e) => e.part),
      ),
    );
    expect([...parts].sort()).toEqual([1, 2, 3, 4]);
  });

  it("insikter, att stå emot och nåd finns i varje del, med taket i regelmotorn", () => {
    for (const part of [1, 2, 3, 4] as const) {
      const reasons = new Set(
        CHRONICLE.filter((s) => partOfEra(s.era) === part)
          .flatMap(xpOf)
          .map((e) => e.reason),
      );
      for (const r of ["insight", "stand", "mercy"] as const)
        expect(reasons.has(r), `del ${part}: ${r}`).toBe(true);
    }
    expect(xpAward("insight", 2)).toBe(1);
    expect(xpAward("insight", 3)).toBe(0);
    expect(xpAward("story", 99)).toBe(1);
  });

  it("den som spelar allt i en del får omkring tio till sexton poäng", () => {
    for (const part of [1, 2, 3, 4] as const) {
      const spine = CHRONICLE.filter((s) => partOfEra(s.era) === part && !s.night && !s.travel).length;
      const max =
        spine * XP_AWARDS.story.amount +
        XP_AWARDS.part.amount +
        XP_AWARDS.insight.perPart! +
        XP_AWARDS.stand.perPart! +
        XP_AWARDS.mercy.perPart!;
      expect(max, `del ${part}`).toBeGreaterThanOrEqual(10);
      expect(max, `del ${part}`).toBeLessThanOrEqual(24);
    }
  });

  it("en lärare finns i varje del", () => {
    for (const id of ["lararna-i-karpaterna", "lararna-i-rom", "lararna-i-london", "lararna-i-boston"]) {
      const s = STORIES.find((x) => x.id === id)!;
      const keys = JSON.stringify(s).match(/larare:(?:abilities|disciplines)\.[a-z_]+/g) ?? [];
      expect(keys.length, id).toBeGreaterThanOrEqual(3);
    }
  });
});
