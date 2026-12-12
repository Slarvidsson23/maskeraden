/**
 * Manusinventeringen och följdmallen (korrigeringsplanen 12 dec). Inventeringen i docs/ ska följa manuset, och ingen
 * synd får sakna en följd för den som drabbas.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FOLJDER } from "../src/foljder.ts";
import { manusMarkdown, manusRows, STORIES } from "../src/index.ts";

describe("manusinventeringen", () => {
  it("docs/manusinventering.md följer manuset (kör pnpm manus)", () => {
    const file = readFileSync(new URL("../../../docs/manusinventering.md", import.meta.url), "utf8");
    expect(file).toBe(manusMarkdown(STORIES) + "\n");
  });

  it("följdmallen: varje synd har en följd för den som drabbas", () => {
    expect(
      manusRows(STORIES)
        .filter((r) => r.gap)
        .map((r) => `${r.story}/${r.node}/${r.choice}`),
    ).toEqual([]);
  });

  it("varje inlagd följd hör till ett val som finns", () => {
    const keys = new Set(
      STORIES.flatMap((s) =>
        Object.values(s.nodes).flatMap((n) => n.choices.map((c) => `${s.id}/${n.id}/${c.id}`)),
      ),
    );
    for (const k of Object.keys(FOLJDER)) expect(keys.has(k), k).toBe(true);
  });

  it("raden säger var följden syns nästa gång", () => {
    const kaffe = manusRows(STORIES).find((r) => r.story === "kaffe-at-nattvakten" && r.choice === "drick")!;
    expect(kaffe.affected).toContain("Hassan");
    expect(kaffe.next).toEqual(
      expect.arrayContaining(["den-andra-muggen", "kylrummet", "upprattelse-hassan-svek"]),
    );
  });
});

describe("vad den berörda själv vill", () => {
  it("varje val som berör någon säger vad hen vill", () => {
    const missing = manusRows(STORIES).filter((r) => r.affected.length > 0 && r.wants.length === 0);
    expect(missing.map((r) => `${r.story}/${r.choice}: ${r.affected.join(", ")}`)).toEqual([]);
  });
});
