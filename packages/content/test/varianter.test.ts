import { describe, expect, it } from "vitest";
import { BOSTON_STORIES, EUROPA_STORIES, VIKTORIANSK_STORIES } from "../src/index.ts";
import { KARPATERNA_STORIES } from "../src/giovanni/karpaterna.ts";

/**
 * Motorn väljer den första varianten vars villkor uppfylls. En senare variant vars villkor innehåller alla en
 * tidigare variants villkor nås därför aldrig (feedbacken 13 december: Noras brutna band doldes i ladan).
 */
describe("textvarianter i Giovannikrönikan", () => {
  it("ingen variant skyms av en bredare variant före den", () => {
    const fel: string[] = [];
    for (const s of [...KARPATERNA_STORIES, ...EUROPA_STORIES, ...VIKTORIANSK_STORIES, ...BOSTON_STORIES])
      for (const n of Object.values(s.nodes)) {
        const v = (n.variants ?? []).map((x) => x.when.map((w) => JSON.stringify(w)));
        for (let j = 1; j < v.length; j++)
          for (let i = 0; i < j; i++)
            if (v[i]!.every((w) => v[j]!.includes(w)))
              fel.push(`${s.id}/${n.id}: variant ${j} skyms av ${i}`);
      }
    expect(fel).toEqual([]);
  });
});
