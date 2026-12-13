import { describe, expect, it } from "vitest";
import {
  calibrate,
  choose,
  type Effect,
  isDenied,
  type Sheet,
  type Story,
  type StoryContext,
  validateStory,
  vignetteProblems,
  viewNode,
} from "../../rules-engine/src/index.ts";
import { ENSEMBLE_CAST, GUESTS, KARPATERNA_OPEN_CLANS, KARPATERNA_PROLOGUE } from "../src/giovanni/prolog.ts";
import { HARROWING, MIDDAGEN, SIRES } from "../src/giovanni/middagen.ts";
import { BORGEN, LEJONET } from "../src/giovanni/borgen.ts";
import { VALET } from "../src/giovanni/valet.ts";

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

function play(
  clan: string,
  pick: (node: string, ids: string[]) => string = calm,
  story: Story = MIDDAGEN,
  start: Partial<StoryContext> = {},
) {
  let ctx: StoryContext = {
    sheet: sheet(),
    clan,
    selfControl: 3,
    flags: {},
    era: "1444",
    ensembleCast: ENSEMBLE_CAST,
    ...start,
  };
  const visited: string[] = [];
  const at: Record<string, StoryContext> = {};
  const effects: Effect[] = [];
  let node = story.entry;
  for (let i = 0; i < 60 && node !== "END"; i++) {
    visited.push(node);
    at[node] = ctx;
    const view = viewNode(story, node, ctx)!;
    const ids = view.choices.filter((c) => c.available).map((c) => c.id);
    const step = choose(story, node, pick(node, ids), ctx, { d10: () => 8 });
    if (isDenied(step)) throw new Error(`${node}: ${step.reason}`);
    effects.push(...step.effects);
    const flags = { ...ctx.flags };
    let conditions = [...(ctx.conditions ?? [])];
    const seen = { ...(ctx.ensemble?.middagen ?? {}) };
    let items = [...(ctx.items ?? [])];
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
      if (e.type === "item" && e.give !== false)
        items = [
          ...items.filter((i) => i.key !== e.key),
          { key: e.key, state: e.state ?? items.find((i) => i.key === e.key)?.state ?? "dormant", wear: 0 },
        ];
    }
    ctx = { ...ctx, flags, conditions, items, ensemble: { middagen: seen } };
    node = step.next;
  }
  return { visited, effects, ctx, at, ended: node === "END" };
}

describe("Giovannikrönikan, del I: Middagen (G4)", () => {
  it("hänger ihop, och vinjettuppsättningen har en ersättning", () => {
    expect(validateStory(MIDDAGEN)).toEqual([]);
    expect(vignetteProblems(HARROWING)).toEqual([]);
  });

  it("Brujah möter Marchettus, Ventrue Lady Jadviga och övriga klaner ersättningen", () => {
    expect(play("brujah").visited).toContain("marchettus");
    expect(play("ventrue").visited).toContain("jadviga");
    const other = play("lasombra");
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
    const v = viewNode(MIDDAGEN, "middagen", run.at.middagen!)!;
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

describe("akt I till slut (G7)", () => {
  const VIGNETTE: Record<string, string> = {
    brujah: "marchettus",
    gangrel: "dimitra",
    malkavian: "theophana",
    nosferatu: "violetta",
    toreador: "wenceslas",
    tremere: "casmir",
    ventrue: "jadviga",
  };

  it("alla sju Camarillaklaner får sin plågoscen och förvandlas av sin konspiratör, i generation 7", () => {
    expect(KARPATERNA_OPEN_CLANS).toHaveLength(7);
    for (const clan of KARPATERNA_OPEN_CLANS) {
      const run = play(clan);
      expect(run.visited, clan).toContain(VIGNETTE[clan]);
      expect(run.effects, clan).toContainEqual({ type: "embrace", generation: 7, sire: SIRES[clan] });
      expect(run.effects, clan).toContainEqual(expect.objectContaining({ type: "move", place: "borgen" }));
      expect(run.ended, clan).toBe(true);
    }
  });

  it("den som ger sig och ber för gästerna räddar dem; Marianna är borta hur det än går", () => {
    const pick = (node: string, ids: string[]) =>
      node === "striden" ? "ge-upp" : node === "vadjan" ? "be-for-gasterna" : calm(node, ids);
    const run = play("toreador", pick);
    const fates = run.effects.filter((e) => e.type === "fate" && e.member !== "paul");
    expect(fates).toContainEqual({ type: "fate", ensemble: "middagen", member: "ilona", fate: "alive" });
    expect(fates).toContainEqual({ type: "fate", ensemble: "middagen", member: "marianna", fate: "missing" });
    expect(run.effects).toContainEqual({ type: "legacy", key: "giovanni-1:bad-for-gasterna" });
  });

  it("alla tolv gäster har namn, och presentationen på värdshuset låter rollen veta vad de heter", () => {
    expect(GUESTS).toHaveLength(12);
    const run = play("brujah", (node, ids) => (node === "vardshuset" ? "gasterna" : calm(node, ids)));
    const named = Object.entries(run.at.lothar!.ensemble!.middagen!).filter(([, m]) => m.named);
    expect(named.map(([id]) => id).sort()).toEqual([...GUESTS].sort());
  });
});

describe("akt II (G7)", () => {
  it("borgen hänger ihop och slutar med att Roderigo förklarar och disciplinerna låses upp", () => {
    expect(validateStory(BORGEN)).toEqual([]);
    const run = play("tremere", calm, BORGEN, { flags: { "karpaterna.anfallet": true } });
    expect(run.ended).toBe(true);
    expect(run.visited).toContain("radslaget");
    expect(run.effects).toContainEqual({ type: "unlock_disciplines" });
    expect(run.effects.some((e) => e.type === "release")).toBe(true);
  });

  it("den som piskade tjänaren möter honom igen vid förhöret", () => {
    const ctx = { flags: { "karpaterna.anfallet": true }, legacy: ["giovanni-1:piskade-tjanaren"] };
    const run = play("ventrue", calm, BORGEN, ctx);
    expect(viewNode(BORGEN, "forhoret", run.at.forhoret!)!.text).toContain("tjänaren du piskade");
  });

  it("Lejonet: från Hardestadts order till klostret, med budet till Cappadocius", () => {
    expect(validateStory(LEJONET)).toEqual([]);
    const run = play("brujah", calm, LEJONET, { flags: { "karpaterna.akt2-borgen": true } });
    expect(run.ended).toBe(true);
    expect(run.effects).toContainEqual(expect.objectContaining({ type: "move", place: "klostret" }));
    expect(run.effects).toContainEqual({ type: "flag", key: "karpaterna.akt2-klostret", value: true });
  });
});

describe("akt III (G7)", () => {
  const start = { flags: { "karpaterna.akt2-klostret": true } };

  it("valet hänger ihop och slutar del I med förseglat arv", () => {
    expect(validateStory(VALET)).toEqual([]);
    const run = play(
      "brujah",
      (node, ids) => (node === "veckan" ? "tradgarden" : calm(node, ids)),
      VALET,
      start,
    );
    expect(run.ended).toBe(true);
    expect(run.effects).toContainEqual({ type: "legacy_seal", part: 1 });
    expect(run.effects).toContainEqual({ type: "legacy", key: "giovanni-1:del-i-slut" });
  });

  it("den som får svepningen av Japheth kan gå in i Maelströmmen, och den som inte har den kan inte", () => {
    const withShroud = play(
      "gangrel",
      (node, ids) =>
        node === "veckan"
          ? ids.includes("japheth")
            ? "japheth"
            : "tradgarden"
          : node === "japheth"
            ? "vill-att-du-lever"
            : node === "cappadocius"
              ? "svepningen"
              : calm(node, ids),
      VALET,
      start,
    );
    expect(withShroud.visited).toContain("maelstrommen");
    expect(withShroud.effects).toContainEqual(expect.objectContaining({ type: "item", key: "svepningen" }));
    const without = play(
      "gangrel",
      (node, ids) => (node === "veckan" ? "tradgarden" : calm(node, ids)),
      VALET,
      start,
    );
    const shroud = viewNode(VALET, "cappadocius", without.at.cappadocius!)!.choices.find(
      (c) => c.id === "svepningen",
    )!;
    expect(shroud.available).toBe(false);
    expect(shroud.locked).toBe("Du har inget som skyddar din själ.");
  });

  it("veckans besök går att göra en gång var, och navet leder alltid till trädgården", () => {
    const run = play(
      "nosferatu",
      (node, ids) =>
        node === "veckan" ? (ids.find((i) => i !== "tradgarden") ?? "tradgarden") : calm(node, ids),
      VALET,
      start,
    );
    expect(run.ended).toBe(true);
    for (const v of ["grundarna", "claudius", "durga", "japheth", "marianna"])
      expect(run.visited).toContain(v);
  });
});
