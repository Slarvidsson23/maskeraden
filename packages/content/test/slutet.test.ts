import { describe, expect, it } from "vitest";
import { playChapter, TEST_ROLES } from "../../rules-engine/src/index.ts";
import { KAJ4_KAPITLET } from "../src/kaj4-kapitlet.ts";
import { ENDINGS, endingsReached, reckoning, type EndingInput } from "../src/slutet.ts";

const RUNS = 400;

const input = (flags: Record<string, boolean>, over: Partial<EndingInput> = {}): EndingInput => ({
  flags,
  npc: {},
  humanity: 7,
  tieName: null,
  tieState: null,
  standing: "recognized",
  insights: [],
  outcome: null,
  exposure: 0,
  ...over,
});

/** Spela kapitlet på måfå och räkna hur ofta varje utfall i gruppen kaj 4 kommer. */
function frequencies(): Record<string, number> {
  const count: Record<string, number> = Object.fromEntries(ENDINGS.map((e) => [e.key, 0]));
  for (let seed = 1; seed <= RUNS; seed++) {
    const role = TEST_ROLES[seed % TEST_ROLES.length]!;
    const run = playChapter(KAJ4_KAPITLET, role, seed, {
      scenarios: ["vittnet-fran-kaj-4"],
      flags: { "fn.6": true },
    });
    for (const k of endingsReached(
      input(run.ctx.flags, {
        npc: run.ctx.world?.npc ?? {},
        humanity: run.ctx.sheet.humanity,
        insights: run.ctx.insights ?? [],
      }),
    ))
      count[k]! += 1;
  }
  return count;
}

describe("slutet (steg 20)", () => {
  it("varje utfall har en egen nyckel, en grupp och en rad", () => {
    expect(new Set(ENDINGS.map((e) => e.key)).size).toBe(ENDINGS.length);
    for (const e of ENDINGS) expect(e.line.length).toBeGreaterThan(10);
  });

  it("redovisningen har alltid samma sex delar, och omdömet kan säga något annat än sanningen", () => {
    const r = reckoning(input({ "kap.slut.c.forradde": true, "kap.vag.hovet": true }, { humanity: 5 }));
    expect(r.sections.map((s) => s.heading)).toEqual([
      "Beslutet",
      "Människan",
      "Hovet",
      "Du",
      "Staden",
      "Efterspelet",
    ]);
    expect(r.verdict).toContain("föredömligt");
    expect(r.truth).toContain("Viktor fick bära den");
    expect(r.truth).toContain("tappat något");
    expect(r.score).toMatch(/^\d+ av \d+$/);
  });

  it("efterspelet tar de tre rollen stod närmast", () => {
    const r = reckoning(
      input(
        {},
        {
          npc: {
            nadja: { attitude: 2, trust: 2, marks: [] },
            ruth: { attitude: -2, marks: [] },
            viktor: { attitude: 1, marks: [] },
            "lea-nordin": { attitude: 1, trust: 1, marks: [] },
          },
        },
      ),
    );
    const last = r.sections.find((s) => s.heading === "Efterspelet")!.lines;
    expect(last).toHaveLength(3);
    expect(last[0]).toMatch(/^Nadja/);
    expect(last.join(" ")).not.toContain("Ruth");
  });

  it("provspelet: det goda slutet går att nå men kommer inte av en slump", () => {
    const freq = frequencies();
    const share = (k: string) => freq[k]! / RUNS;
    // Skriv ut fördelningen, så att den syns i CI-loggen.
    console.log(
      ENDINGS.filter((e) => e.group === "kaj4" || e.group === "hovet")
        .map((e) => `${e.key}: ${Math.round(share(e.key) * 100)} %`)
        .join("\n"),
    );
    const good = share("kaj4.skyddad") + share("kaj4.skrift");
    expect(good).toBeGreaterThan(0);
    expect(good).toBeLessThan(0.5);
    // Varje utfall i kaj 4 nås i någon körning.
    for (const e of ENDINGS.filter((x) => x.group === "kaj4")) expect(freq[e.key], e.key).toBeGreaterThan(0);
  });
});

describe("Humanity 0 (M3)", () => {
  it("Odjuret tar rollen: ett eget slut och en väg vidare", () => {
    const r = reckoning(input({}, { humanity: 0 }));
    expect(r.title).toBe("Odjuret tog dig");
    expect(r.endings).toContain("manniskan.borta");
    expect(r.sections.find((s) => s.heading === "Du")!.lines.join(" ")).toContain("börja om");
  });
});

describe("säsongens slut i en egen stad", () => {
  it("epilogen bygger på hur huvudfrågan gick", async () => {
    const { seasonEpilogue } = await import("../src/slutet.ts");
    expect(seasonEpilogue(1, "revoke")).toContain("drog in sheriffens mandat");
    expect(seasonEpilogue(1, null)).toContain("avgjordes aldrig");
    expect(seasonEpilogue(2, null).length).toBeGreaterThan(3);
    expect(seasonEpilogue(2, "hamnen")).toContain("2009");
    expect(seasonEpilogue(3, "arkonten")).toContain("förvaltare");
    expect(seasonEpilogue(3, "player")).toContain("Stockholm");
  });
});
