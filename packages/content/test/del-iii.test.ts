/**
 * Del III (G10): mellanspelet från 1666 med sektvalet, nya äldste, och genomspelning av hela delen som spelservern gör
 * den. Hundratals vägar med slumpade val, klaner, arv och tärningar för Camarillan och för Sabbat. Varje väg ska komma
 * till slutet, och varje nod ska nås av någon väg.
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
import { VIKTORIANSK_PLACES, VIKTORIANSK_STORIES } from "../src/giovanni/viktoriansk.ts";
import {
  DEL_II_TILL_III,
  INTERLUDES,
  NEW_IN_PART,
  NEXT_PART,
  NY_I_DEL_III,
  VIKTORIANSK_CLAN_HINT,
  VIKTORIANSK_OPEN_CLANS,
} from "../src/giovanni/mellanspel.ts";
import { EUROPA_STORIES } from "../src/giovanni/europa.ts";

const points = (): SheetPoints => ({
  attributes: { strength: 2, dexterity: 2, stamina: 2 },
  abilities: {},
  disciplines: {},
  backgrounds: {},
  virtues: { conscience: 2, self_control: 2, courage: 2 },
  humanity: 5,
  willpower: 3,
});

describe("mellanspelet till del III", () => {
  for (const i of [DEL_II_TILL_III, NY_I_DEL_III])
    it(`${i.id}: nycklar, språk, platser och punkter håller`, () => {
      expect(i.era).toBe("1848");
      expect(VIKTORIANSK_PLACES[i.arrival]).toBeTruthy();
      for (const q of i.questions) {
        expect(q.options.length).toBeGreaterThan(1);
        for (const o of q.options) {
          for (const k of o.legacy ?? []) expect(k).toMatch(/^giovanni-3:[a-z0-9][a-z0-9.:-]{0,79}$/);
          for (const l of o.languages ?? []) expect(l).toMatch(/^[a-z]{2,24}$/);
          if (o.arrival) expect(VIKTORIANSK_PLACES[o.arrival], o.id).toBeTruthy();
          const before = points();
          const after = grantPoints(before, o.grants ?? [], {
            freebies: 0,
            moveLimit: 0,
            era: "1848",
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

  it("varje fråga har ett svar för den som saknar arv och för den som har det", () => {
    for (const i of [DEL_II_TILL_III, NY_I_DEL_III])
      for (const q of i.questions) {
        if (questionAsked(q, [])) expect(interludeOptions(q, []).length, q.id).toBeGreaterThan(0);
        expect(
          interludeOptions(q, [
            "giovanni-2:bar-svepningen",
            "giovanni-2:marianna-allierad",
            "giovanni-2:gick-over-till-sabbat",
          ]).length,
          q.id,
        ).toBeGreaterThan(0);
      }
  });

  it("sektvalet avgör var rollen vaknar: Paris för Camarillan, Lady Astors hus för Sabbat", () => {
    const pick = (sekt: string) =>
      checkInterludeAnswers(DEL_II_TILL_III, { aren: "formogenhet", marianna: "ett-namn", sekten: sekt }, []);
    const c = pick("camarilla");
    const s = pick("sabbat");
    expect(c.ok && s.ok).toBe(true);
    expect(arrivalOf(DEL_II_TILL_III, c.chosen)).toBe("elysiet-vid-seine");
    expect(arrivalOf(DEL_II_TILL_III, s.chosen)).toBe("st-katharine");
    expect(c.chosen.flatMap((o) => o.legacy ?? [])).toContain("giovanni-3:sekt-camarilla");
    expect(s.chosen.flatMap((o) => o.legacy ?? [])).toContain("giovanni-3:sekt-sabbat");
  });

  it("Mariannas slut på brandnatten går före det som sades i klostret", () => {
    const q = DEL_II_TILL_III.questions.find((x) => x.id === "marianna")!;
    const ids = (legacy: string[]) => interludeOptions(q, legacy).map((o) => o.id);
    expect(ids(["giovanni-2:marianna-fiende", "giovanni-2:marianna-van"])).toEqual(["van"]);
    expect(ids(["giovanni-2:marianna-allierad", "giovanni-2:marianna-gick"])).toEqual(["gick"]);
    expect(ids(["giovanni-2:marianna-pakt"])).toEqual(["pakt"]);
    expect(ids([])).toEqual(["ett-namn"]);
  });

  it("del II leder till del III, och del III går att börja med en ny äldste i alla tretton klaner", () => {
    expect(NEXT_PART["1666"]).toBe(3);
    expect(INTERLUDES[3]).toBe(DEL_II_TILL_III);
    expect(NEW_IN_PART[3]!.interlude).toBe(NY_I_DEL_III);
    expect(VIKTORIANSK_OPEN_CLANS).toHaveLength(13);
    for (const c of VIKTORIANSK_OPEN_CLANS) expect(VIKTORIANSK_CLAN_HINT[c]).toBeTruthy();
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
  "giovanni-2:violettas-bundsforvant",
  "giovanni-2:talade-med-mithras",
  "giovanni-2:motte-gillespi",
  "giovanni-2:raddade-gaiman",
  "giovanni-3:bar-svepningen",
  "giovanni-3:nya-aldste",
];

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
  const clan = VIKTORIANSK_OPEN_CLANS[Math.floor(r() * VIKTORIANSK_OPEN_CLANS.length)]! as ClanId;
  const sekt = r() < 0.5 ? "giovanni-3:sekt-camarilla" : "giovanni-3:sekt-sabbat";
  const legacy = [sekt, ...ARV.filter(() => r() < 0.4)];
  let ctx: StoryContext = {
    sheet: sheet(r),
    clan,
    selfControl: 3,
    flags: {},
    era: "1848",
    legacy,
    languages: r() < 0.3 ? ["engelska", "grekiska", "kaldeiska"] : ["engelska"],
    items: [],
  };
  const order: string[] = [];
  const nodes: string[] = [];
  const effects: Effect[] = [];
  for (let s = 0; s < 20; s++) {
    const story = VIKTORIANSK_STORIES.find((x) => !order.includes(x.id) && storyAvailable(x, ctx));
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
        if (e.type === "move") expect(VIKTORIANSK_PLACES[e.place], e.place).toBeTruthy();
      }
      ctx = { ...ctx, flags, items, legacy: leg };
      node = step.next;
    }
    if (node !== "END") throw new Error(`frö ${seed}: ${story.id} tog aldrig slut`);
  }
  return { order, nodes, effects, ctx, sekt };
}

const BOK_TVA = ["stjarnkartan", "kairo", "alexandria", "vagen-till-luxor", "eldhovet", "lasarus-grav"];

describe("del III från London 1848 till Lasarus grav", () => {
  const runs = Array.from({ length: 400 }, (_, i) => playPart(i + 1));

  it("Camarillans väg börjar i Paris, Sabbats hos Lady Astor, och båda möts i bryggeriet", () => {
    for (const run of runs) {
      const start =
        run.sekt === "giovanni-3:sekt-camarilla"
          ? ["justitiarien", "kammarherren"]
          : ["viskgalleriet", "rattslottet"];
      // Den som vägrar Eldhovet och tar kyrkans bakdörr går direkt till graven.
      const bok2 = run.order.includes("eldhovet") ? BOK_TVA : BOK_TVA.filter((x) => x !== "eldhovet");
      expect(run.order).toEqual([...start, "bryggeriet", "festen", "anfallet", "kryptan", ...bok2]);
    }
  });

  it("en del vägar går förbi Eldhovet genom kyrkans bakdörr, andra genom hovet", () => {
    expect(runs.some((r) => !r.order.includes("eldhovet"))).toBe(true);
    expect(runs.some((r) => r.order.includes("eldhovet"))).toBe(true);
  });

  it("varje väg slutar med förseglat arv för del III", () => {
    for (const run of runs) {
      expect(run.effects).toContainEqual({ type: "legacy_seal", part: 3 });
      expect(run.ctx.flags["viktoria.del3-slut"]).toBe(true);
      expect(run.ctx.legacy).toContain("giovanni-3:del-iii-slut");
    }
  });

  it("varje nod i del III nås av någon väg", () => {
    const seen = new Set(runs.flatMap((r) => r.nodes));
    // Nätterna emellan prövas i natter.test.ts; här gäller huvudscenerna.
    const all = VIKTORIANSK_STORIES.filter((s) => !s.night).flatMap((s) =>
      Object.keys(s.nodes).map((n) => `${s.id}/${n}`),
    );
    expect(all.filter((n) => !seen.has(n))).toEqual([]);
  });

  it("ingen berättelse i del III erbjuds i 1666 eller i Vinterhamn, och ingen i del II i 1848", () => {
    const base = {
      sheet: sheet(rand(1)),
      clan: "brujah" as ClanId,
      selfControl: 3,
      flags: {},
      legacy: ["giovanni-3:sekt-camarilla", "giovanni-3:sekt-sabbat"],
    };
    for (const s of VIKTORIANSK_STORIES) {
      expect(storyAvailable(s, { ...base, era: "1666" }), s.id).toBe(false);
      expect(storyAvailable(s, { ...base, era: undefined }), s.id).toBe(false);
    }
    for (const s of EUROPA_STORIES) expect(storyAvailable(s, { ...base, era: "1848" }), s.id).toBe(false);
  });
});
