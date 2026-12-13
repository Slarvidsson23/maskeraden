import { describe, expect, it } from "vitest";
import { meets, type StoryContext } from "../src/index.ts";

const ctx = (extra: Partial<StoryContext>): StoryContext =>
  ({ sheet: {}, clan: "", selfControl: 3, flags: {}, ...extra }) as unknown as StoryContext;

describe("arvet (G6)", () => {
  it("villkoret legacy läser arvsnycklarna från tidigare delar", () => {
    const c = ctx({ legacy: ["giovanni-1:sida:grundarna"] });
    expect(meets(c, { type: "legacy", key: "giovanni-1:sida:grundarna" })).toBe(true);
    expect(meets(c, { type: "legacy", key: "giovanni-1:svepningen" })).toBe(false);
    expect(meets(c, { type: "legacy", key: "giovanni-1:svepningen", value: false })).toBe(true);
    expect(meets(ctx({}), { type: "legacy", key: "giovanni-1:sida:grundarna" })).toBe(false);
  });

  it("ett föremål räknas som att ha det tills det är förstört, och holds läser både bevis och föremål", () => {
    const c = ctx({
      items: [
        { key: "svepningen", state: "worn", wear: 7 },
        { key: "skorna", state: "destroyed", wear: 10 },
      ],
    });
    expect(meets(c, { type: "item", key: "svepningen" })).toBe(true);
    expect(meets(c, { type: "item", key: "svepningen", states: ["active"] })).toBe(false);
    expect(meets(c, { type: "item", key: "skorna" })).toBe(false);
    expect(meets(c, { type: "holds", key: "svepningen" })).toBe(true);
    expect(meets(c, { type: "holds", key: "skorna" })).toBe(false);
  });
});
