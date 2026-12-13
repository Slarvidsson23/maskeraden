import { describe, expect, it } from "vitest";
import {
  calibrate,
  choose,
  type Effect,
  isDenied,
  type Sheet,
  type StoryContext,
  validateStory,
  vignetteProblems,
  viewNode,
} from "../../rules-engine/src/index.ts";
import { ENSEMBLE_CAST, KARPATERNA_OPEN_CLANS, KARPATERNA_PROLOGUE } from "../src/giovanni/prolog.ts";
import { HARROWING, MIDDAGEN } from "../src/giovanni/middagen.ts";

const sheet = (): Sheet =>
  ({
    kind: "mortal_pc",
    attributes: {
      strength: 3,
      dexterity: 3,
      stamina: 2,
      charisma: 3,
      manipulation: 3,
      appearance: 2,
      perception: 3,
      intelligence: 2,
      wits: 3,
    },
    abilities: { stealth: 2, awareness: 2, leadership: 2, athletics: 2, melee: 2 },
    disciplines: {},
    willpowerPerm: 4,
    willpowerCur: 4,
    bloodCur: 7,
    humanity: 7,
  }) as Sheet;

/** Spelar Middagen med en strategi och en kontext som effekterna ändrar, som spelservern gör. */
/** Standardvägen: följer med till herresätet, utan att försvara munken eller smyga ut på natten. */
const calm = (_n: string, ids: string[]) => ids.find((id) => id !== "forsvara" && id !== "smyga") ?? ids[0]!;

function play(clan: string, pick: (node: string, ids: string[]) => string = calm) {
  let ctx: StoryContext = {
    sheet: sheet(),
    clan,
    selfControl: 3,
    flags: {},
    era: "1444",
    ensembleCast: ENSEMBLE_CAST,
  };
  const visited: string[] = [];
  const effects: Effect[] = [];
  let node = MIDDAGEN.entry;
  for (let i = 0; i < 60 && node !== "END"; i++) {
    visited.push(node);
    const view = viewNode(MIDDAGEN, node, ctx)!;
    const ids = view.choices.filter((c) => c.available).map((c) => c.id);
    const step = choose(MIDDAGEN, node, pick(node, ids), ctx, { d10: () => 8 });
    if (isDenied(step)) throw new Error(`${node}: ${step.reason}`);
    effects.push(...step.effects);
    const flags = { ...ctx.flags };
    let conditions = [...(ctx.conditions ?? [])];
    const seen = { ...(ctx.ensemble?.middagen ?? {}) };
    for (const e of step.effects) {
      if (e.type === "flag") flags[e.key] = e.value;
      if (e.type === "condition")
        conditions =
          e.on === false
            ? conditions.filter((c) => c.kind !== e.kind)
            : [...conditions.filter((c) => c.kind !== e.kind), { kind: e.kind, by: e.by ?? null }];
      if (e.type === "meet")
        seen[e.member] = {
          fate: seen[e.member]?.fate ?? "alive",
          named: !!e.name || !!seen[e.member]?.named,
        };
      if (e.type === "fate" && seen[e.member]) seen[e.member] = { ...seen[e.member]!, fate: e.fate };
    }
    ctx = { ...ctx, flags, conditions, ensemble: { middagen: seen } };
    node = step.next;
  }
  return { visited, effects, ctx, ended: node === "END" };
}

describe("Giovannikrönikan, del I: Middagen (G4)", () => {
  it("hänger ihop, och vinjettuppsättningen har en ersättning", () => {
    expect(validateStory(MIDDAGEN)).toEqual([]);
    expect(vignetteProblems(HARROWING)).toEqual([]);
  });

  it("Brujah möter Marchettus, Ventrue Lady Jadviga och övriga klaner ersättningen", () => {
    expect(play("brujah").visited).toContain("marchettus");
    expect(play("ventrue").visited).toContain("jadviga");
    const other = play("toreador");
    expect(other.visited).toContain("leopold");
    expect(other.visited).not.toContain("marchettus");
  });

  it("bara en vinjett erbjuds vid välkomnandet", () => {
    const v = viewNode(MIDDAGEN, "valkomnandet", {
      sheet: sheet(),
      clan: "ventrue",
      selfControl: 3,
      flags: {},
      era: "1444",
    })!;
    expect(v.choices.map((c) => c.id)).toEqual(["vinjett-ventrue"]);
    const denied = choose(
      MIDDAGEN,
      "valkomnandet",
      "vinjett-ovriga",
      { sheet: sheet(), clan: "ventrue", selfControl: 3, flags: {}, era: "1444" },
      { d10: () => 8 },
    );
    expect(isDenied(denied)).toBe(true);
  });

  it("från värdshuset till anfallet: låset släpps och arvet skrivs", () => {
    for (const clan of KARPATERNA_OPEN_CLANS) {
      const run = play(clan);
      expect(run.ended, clan).toBe(true);
      expect(run.visited[0]).toBe("vardshuset");
      expect(run.visited).toContain("anfallet");
      expect(run.effects.some((e) => e.type === "release")).toBe(true);
      expect(run.effects).toContainEqual({ type: "legacy", key: "giovanni-1:overlevde-middagen" });
    }
  });

  it("den som släpper piskan blir dominerad av Lady Jadviga och kan inte fly när Grundarna anfaller", () => {
    const run = play("ventrue", (node, ids) => (node === "piskan" ? "vagra" : calm(node, ids)));
    expect(run.visited).toContain("anfallet");
    const atAttack = play("ventrue", (node, ids) => (node === "piskan" ? "vagra" : calm(node, ids)));
    const fly = viewNode(MIDDAGEN, "anfallet", {
      ...atAttack.ctx,
      conditions: [{ kind: "dominated", by: "Lady Jadviga" }],
    })!.choices.find((c) => c.id === "fly")!;
    expect(fly.available).toBe(false);
    expect(fly.locked).toBe("Lady Jadviga håller dig. Du kan inte.");
  });

  it("den som försvarar munken förs bort och vaknar vid bordet", () => {
    const run = play("brujah", (node, ids) => (node === "lothar" ? "forsvara" : ids[0]!));
    expect(run.visited).toContain("vaknar-vid-bordet");
    expect(run.visited).not.toContain("vagnen");
    expect(run.effects).toContainEqual(
      expect.objectContaining({ type: "move", place: "herresatet", reason: "kidnapped" }),
    );
  });

  it("Här är: gästerna rollen har uppfattat, med namn när hon vet det", () => {
    const run = play("brujah");
    const v = viewNode(MIDDAGEN, "middagen", run.ctx)!;
    expect(v.present).toContain("Paul");
    expect(v.present.some((p) => p.includes("ung kvinna"))).toBe(true);
  });
});

describe("förberättelsen kalibrerar klanen", () => {
  it("svaren föreslår en öppen klan och sätter ståndet", () => {
    const r = calibrate(KARPATERNA_PROLOGUE, ["adel", "ordning", "makt", "namnet"], KARPATERNA_OPEN_CLANS);
    expect(r.clan).toBe("ventrue");
    expect(r.estate).toBe("adel");
    expect(
      calibrate(KARPATERNA_PROLOGUE, ["bonde", "ingriper", "se", "frihet"], KARPATERNA_OPEN_CLANS).clan,
    ).toBe("brujah");
  });

  it("en klan som inte är öppen föreslås aldrig, och ett ofullständigt svar ger inget förslag", () => {
    const r = calibrate(KARPATERNA_PROLOGUE, ["prast", "betalar", "okant", "skonhet"], KARPATERNA_OPEN_CLANS);
    expect(KARPATERNA_OPEN_CLANS).toContain(r.clan);
    expect(calibrate(KARPATERNA_PROLOGUE, ["adel"], KARPATERNA_OPEN_CLANS).done).toBe(false);
    expect(
      calibrate(KARPATERNA_PROLOGUE, ["adel", "x", "makt", "namnet"], KARPATERNA_OPEN_CLANS).error,
    ).toContain("Okänt svar");
  });
});
