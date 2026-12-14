/**
 * Genomspelning av hela del II (G9), som spelservern gör den: berättelserna i den ordning de blir tillgängliga,
 * med flaggor, arv och föremål som effekterna ändrar. Hundratals vägar med slumpade val, klaner, arv och tärningar.
 * Varje väg ska komma till slutet utan att fastna, och varje nod i del II ska nås av någon väg.
 */
import { describe, expect, it } from "vitest";
import {
  choose,
  type ClanId,
  type Effect,
  isDenied,
  type Sheet,
  type StoryContext,
  storyAvailable,
  viewNode,
} from "../../rules-engine/src/index.ts";
import { EUROPA_STORIES } from "../src/giovanni/europa.ts";
import { EUROPA_OPEN_CLANS } from "../src/giovanni/mellanspel.ts";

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
  "giovanni-1:sida:grundarna",
  "giovanni-1:sida:konspiratorerna",
  "giovanni-1:sida:ingen",
  "giovanni-1:sag-marianna",
  "giovanni-1:svepningen",
];

function sheet(r: () => number): Sheet {
  const d = () => 1 + Math.floor(r() * 4);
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
    abilities: { brawl: d(), melee: d(), stealth: d(), alertness: d(), investigation: d(), athletics: d() },
    disciplines: r() < 0.5 ? { dominate: 3, auspex: 2, presence: 1, thaumaturgy: 1 } : { potence: 2 },
    willpowerPerm: 5,
    willpowerCur: 5,
    bloodCur: 8,
    humanity: 6,
  } as Sheet;
}

function playPart(seed: number) {
  const r = rand(seed);
  const clan = EUROPA_OPEN_CLANS[Math.floor(r() * EUROPA_OPEN_CLANS.length)]! as ClanId;
  const legacy = ARV.filter(() => r() < 0.4);
  let ctx: StoryContext = {
    sheet: sheet(r),
    clan,
    selfControl: 3,
    flags: {},
    era: "1666",
    legacy,
    items: legacy.includes("giovanni-1:svepningen") ? [{ key: "svepningen", state: "dormant", wear: 2 }] : [],
  };
  const order: string[] = [];
  const nodes: string[] = [];
  const effects: Effect[] = [];
  for (let s = 0; s < 12; s++) {
    // Nätterna emellan prövas i natter.test.ts; här spelas huvudscenerna i ordning.
    const story = EUROPA_STORIES.find((x) => !x.night && !order.includes(x.id) && storyAvailable(x, ctx));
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
      }
      ctx = { ...ctx, flags, items, legacy: leg };
      node = step.next;
    }
    if (node !== "END") throw new Error(`frö ${seed}: ${story.id} tog aldrig slut`);
  }
  return { order, nodes, effects, ctx };
}

describe("del II från Kallelsen till branden", () => {
  const runs = Array.from({ length: 300 }, (_, i) => playPart(i + 1));

  it("varje väg spelar alla sju berättelser i ordning och slutar med förseglat arv", () => {
    for (const run of runs) {
      expect(run.order).toEqual([
        "kallelsen",
        "spaaret-i-rom",
        "vagen-till-klostret",
        "svarta-klostret",
        "overfarten",
        "london-1666",
        "branden",
      ]);
      expect(run.effects).toContainEqual({ type: "legacy_seal", part: 2 });
      expect(run.ctx.flags["europa.del2-slut"]).toBe(true);
    }
  });

  it("varje nod i del II nås av någon väg", () => {
    const seen = new Set(runs.flatMap((r) => r.nodes));
    const all = EUROPA_STORIES.filter((s) => !s.night).flatMap((s) =>
      Object.keys(s.nodes).map((n) => `${s.id}/${n}`),
    );
    expect(all.filter((n) => !seen.has(n))).toEqual([]);
  });

  it("ingen berättelse i del II erbjuds någon i Vinterhamn eller i 1444", () => {
    const ctx: StoryContext = {
      sheet: sheet(rand(1)),
      clan: "brujah",
      selfControl: 3,
      flags: {},
      era: "1444",
    };
    for (const s of EUROPA_STORIES) expect(storyAvailable(s, ctx), s.id).toBe(false);
    for (const s of EUROPA_STORIES) expect(storyAvailable(s, { ...ctx, era: undefined }), s.id).toBe(false);
  });
});
