/**
 * Del IV: mellanspelet från 1882, nya äldste, och genomspelning av hela delen som spelservern gör den. Hundratals
 * vägar med slumpade val, klaner, arv och tärningar. Varje väg ska komma till slutet och försegla del IV, och varje
 * nod ska nås av någon väg.
 */
import { describe, expect, it } from "vitest";
import {
  arrivalOf,
  checkInterludeAnswers,
  choose,
  type ClanId,
  type Effect,
  grantPoints,
  interludeOptions,
  questionAsked,
  isDenied,
  type Sheet,
  type SheetPoints,
  type StoryContext,
  storyAvailable,
  viewNode,
} from "../../rules-engine/src/index.ts";
import { BOSTON_PLACES, BOSTON_STORIES } from "../src/giovanni/boston.ts";
import {
  BOSTON_CLAN_HINT,
  BOSTON_OPEN_CLANS,
  DEL_III_TILL_IV,
  INTERLUDES,
  NEW_IN_PART,
  NEXT_PART,
  NY_I_DEL_IV,
  PART_OF_ERA,
} from "../src/giovanni/mellanspel.ts";
import { VIKTORIANSK_STORIES } from "../src/giovanni/viktoriansk.ts";

const points = (): SheetPoints => ({
  attributes: { strength: 2, dexterity: 2, stamina: 2 },
  abilities: {},
  disciplines: {},
  backgrounds: {},
  virtues: { conscience: 2, self_control: 2, courage: 2 },
  humanity: 5,
  willpower: 3,
});

describe("mellanspelet till del IV", () => {
  for (const i of [DEL_III_TILL_IV, NY_I_DEL_IV])
    it(`${i.id}: nycklar, språk, platser och punkter håller`, () => {
      expect(i.era).toBe("1929");
      expect(BOSTON_PLACES[i.arrival]).toBeTruthy();
      for (const q of i.questions) {
        expect(q.options.length).toBeGreaterThan(1);
        for (const o of q.options) {
          for (const k of o.legacy ?? []) expect(k).toMatch(/^giovanni-4:[a-z0-9][a-z0-9.:-]{0,79}$/);
          for (const l of o.languages ?? []) expect(l).toMatch(/^[a-z]{2,24}$/);
          if (o.arrival) expect(BOSTON_PLACES[o.arrival], o.id).toBeTruthy();
          const before = points();
          const after = grantPoints(before, o.grants ?? [], {
            freebies: 0,
            moveLimit: 0,
            era: "1929",
            clan: "brujah",
          });
          const sum = (s: SheetPoints) =>
            [s.attributes, s.abilities, s.backgrounds, s.virtues]
              .flatMap(Object.values)
              .reduce((a, b) => a + b, 0) + s.willpower;
          expect(sum(after) - sum(before), `${q.id}/${o.id}`).toBe(
            (o.grants ?? []).reduce((a, g) => a + g.dots, 0),
          );
        }
      }
    });

  it("varje fråga har ett svar, med och utan arv från del III", () => {
    const arv = [
      [],
      ["giovanni-3:sekt-camarilla", "giovanni-3:behollt-anexhexeton", "giovanni-3:befriade-marianna"],
      ["giovanni-3:sekt-sabbat", "giovanni-3:krossade-anexhexeton", "giovanni-3:lamnade-marianna-i-buren"],
      ["giovanni-3:marianna-krossade-tavlan", "giovanni-3:marianna-allierad"],
      ["giovanni-3:gav-alexei-anexhexeton"],
    ];
    for (const i of [DEL_III_TILL_IV, NY_I_DEL_IV])
      for (const q of i.questions)
        for (const legacy of arv)
          if (questionAsked(q, legacy))
            expect(interludeOptions(q, legacy).length, `${q.id} ${legacy}`).toBeGreaterThan(0);
  });

  it("tavlan och Marianna följer slutet i del III", () => {
    const ids = (q: string, legacy: string[]) =>
      interludeOptions(
        DEL_III_TILL_IV.questions.find((x) => x.id === q)!,
        legacy,
      ).map((o) => o.id);
    expect(ids("tavlan", ["giovanni-3:behollt-anexhexeton"])).toEqual(["hos-dig"]);
    expect(ids("tavlan", ["giovanni-3:krossade-anexhexeton"])).toEqual(["krossad"]);
    expect(ids("tavlan", [])).toEqual(["vet-inte"]);
    expect(ids("marianna", ["giovanni-3:befriade-marianna"])).toEqual(["allierad"]);
    expect(ids("marianna", [])).toEqual(["ett-namn"]);
    expect(ids("sekten", ["giovanni-3:sekt-sabbat"])).toEqual(["sabbat", "camarilla-ny", "oberoende"]);
  });

  it("alla vaknar på sjukhuset", () => {
    const r = checkInterludeAnswers(
      DEL_III_TILL_IV,
      { aren: "amerika", tavlan: "vet-inte", marianna: "ett-namn", sekten: "oberoende" },
      [],
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(arrivalOf(DEL_III_TILL_IV, r.chosen)).toBe("sjukhuset");
  });

  it("del III leder till del IV, och del IV går att börja med en ny äldste i tolv klaner", () => {
    expect(NEXT_PART["1848"]).toBe(4);
    expect(NEXT_PART["1929"]).toBeUndefined();
    expect(PART_OF_ERA["1929"]).toBe(4);
    expect(INTERLUDES[4]).toBe(DEL_III_TILL_IV);
    expect(NEW_IN_PART[4]!.interlude).toBe(NY_I_DEL_IV);
    expect(BOSTON_OPEN_CLANS).toHaveLength(12);
    expect(BOSTON_OPEN_CLANS).not.toContain("giovanni");
    for (const c of BOSTON_OPEN_CLANS) expect(BOSTON_CLAN_HINT[c]).toBeTruthy();
  });
});

/** Ett litet deterministiskt slumptal (mulberry32), så att ett misslyckat frö går att spela om. */
function rand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ARV = [
  "giovanni-3:bar-svepningen",
  "giovanni-4:tavlan-hos-dig",
  "giovanni-4:tavlan-krossad",
  "giovanni-4:tavlan-hos-setiterna",
  "giovanni-4:marianna-van",
  "giovanni-4:marianna-lamnad",
  "giovanni-4:nya-aldste",
];
const SEKTER = ["giovanni-4:sekt-camarilla", "giovanni-4:sekt-sabbat", "giovanni-4:sekt-oberoende"];

function sheet(r: () => number): Sheet {
  const d = () => 1 + Math.floor(r() * 5);
  return {
    kind: "vampire",
    attributes: {
      strength: d(),
      dexterity: d(),
      stamina: d(),
      charisma: d(),
      manipulation: d(),
      appearance: d(),
      perception: d(),
      intelligence: d(),
      wits: d(),
    },
    abilities: {
      brawl: d(),
      melee: d(),
      stealth: d(),
      alertness: d(),
      investigation: d(),
      athletics: d(),
      occult: d(),
    },
    disciplines:
      r() < 0.5
        ? { dominate: 4, auspex: 4, presence: 2, thaumaturgy: 4, obfuscate: 3 }
        : { potence: 3, protean: 3, fortitude: 2 },
    virtues: { conscience: d(), self_control: d(), courage: d() },
    willpowerPerm: 7,
    willpowerCur: 7,
    bloodCur: 12,
    humanity: 6,
  } as Sheet;
}

function playPart(seed: number) {
  const r = rand(seed);
  const clan = BOSTON_OPEN_CLANS[Math.floor(r() * BOSTON_OPEN_CLANS.length)]! as ClanId;
  const sekt = SEKTER[Math.floor(r() * SEKTER.length)]!;
  const legacy = [sekt, ...ARV.filter(() => r() < 0.35)];
  let ctx: StoryContext = {
    sheet: sheet(r),
    clan,
    selfControl: 3,
    flags: {},
    era: "1929",
    legacy,
    languages: ["engelska"],
    items: [],
  };
  const order: string[] = [];
  const nodes: string[] = [];
  const effects: Effect[] = [];
  for (let s = 0; s < 20; s++) {
    // Nätterna emellan prövas i natter.test.ts; här spelas huvudscenerna i ordning.
    const story = BOSTON_STORIES.find((x) => !x.night && !order.includes(x.id) && storyAvailable(x, ctx));
    if (!story) break;
    order.push(story.id);
    let node = story.entry;
    for (let i = 0; i < 200 && node !== "END"; i++) {
      nodes.push(`${story.id}/${node}`);
      const view = viewNode(story, node, ctx);
      if (!view) throw new Error(`frö ${seed}: ${story.id}/${node} saknas`);
      const ids = view.choices.filter((c) => c.available).map((c) => c.id);
      if (!ids.length) throw new Error(`frö ${seed}: ${story.id}/${node} har inget val`);
      const pick = ids[Math.floor(r() * ids.length)]!;
      const step = choose(story, node, pick, ctx, { d10: () => 1 + Math.floor(r() * 10) });
      if (isDenied(step)) throw new Error(`frö ${seed}: ${story.id}/${node}/${pick}: ${step.reason}`);
      effects.push(...step.effects);
      const flags = { ...ctx.flags };
      let items = [...(ctx.items ?? [])];
      const leg = [...(ctx.legacy ?? [])];
      for (const e of step.effects) {
        if (e.type === "flag") flags[e.key] = e.value;
        if (e.type === "legacy" && !leg.includes(e.key)) leg.push(e.key);
        if (e.type === "item" && e.drop) items = items.filter((x) => x.key !== e.key);
        else if (e.type === "item" && e.give !== false)
          items = [
            ...items.filter((x) => x.key !== e.key),
            { key: e.key, state: e.state ?? items.find((x) => x.key === e.key)?.state ?? "dormant", wear: 0 },
          ];
        if (e.type === "move") expect(BOSTON_PLACES[e.place], e.place).toBeTruthy();
      }
      ctx = { ...ctx, flags, items, legacy: leg };
      node = step.next;
    }
    if (node !== "END") throw new Error(`frö ${seed}: ${story.id} tog aldrig slut`);
  }
  return { order, nodes, effects, ctx };
}

describe("del IV från sjukhuset 1929 till stadsgränsen 1999", () => {
  const runs = Array.from({ length: 500 }, (_, i) => playPart(i + 1));

  it("berättelserna kommer i krönikans ordning, akt för akt", () => {
    for (const run of runs)
      expect(run.order).toEqual(BOSTON_STORIES.filter((s) => !s.night).map((s) => s.id));
  });

  it("varje väg slutar med förseglat arv för del IV", () => {
    for (const run of runs) {
      expect(run.effects).toContainEqual({ type: "legacy_seal", part: 4 });
      expect(run.ctx.flags["boston.del4-slut"]).toBe(true);
      expect(run.ctx.legacy).toContain("giovanni-4:del-iv-slut");
      expect(run.ctx.legacy).toContain("giovanni-4:marianna-dog");
    }
  });

  it("Nora kan sluta som Mariannas barn, som familjens tjänare eller som en fri människa", () => {
    expect(runs.some((r) => r.ctx.flags["boston.nora-mariannas-barn"])).toBe(true);
    expect(
      runs.some((r) => r.ctx.flags["boston.nora-ghoul"] && !r.ctx.flags["boston.nora-mariannas-barn"]),
    ).toBe(true);
    expect(runs.some((r) => r.ctx.flags["boston.nora-fri"])).toBe(true);
  });

  it("varje nod i del IV nås av någon väg", () => {
    const seen = new Set(runs.flatMap((r) => r.nodes));
    const all = BOSTON_STORIES.filter((s) => !s.night).flatMap((s) =>
      Object.keys(s.nodes).map((n) => `${s.id}/${n}`),
    );
    expect(all.filter((n) => !seen.has(n))).toEqual([]);
  });

  it("ingen berättelse i del IV erbjuds i 1848 eller i Vinterhamn, och ingen i del III i 1929", () => {
    const base = {
      sheet: sheet(rand(1)),
      clan: "brujah" as ClanId,
      selfControl: 3,
      flags: {},
      legacy: SEKTER,
    };
    for (const s of BOSTON_STORIES) {
      expect(storyAvailable(s, { ...base, era: "1848" }), s.id).toBe(false);
      expect(storyAvailable(s, { ...base, era: undefined }), s.id).toBe(false);
    }
    for (const s of VIKTORIANSK_STORIES)
      expect(storyAvailable(s, { ...base, era: "1929" }), s.id).toBe(false);
  });
});
