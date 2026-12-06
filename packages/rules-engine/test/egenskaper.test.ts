/**
 * Egenskapstester med fast-check: i stället för några utvalda exempel prövas tusentals genererade fall.
 * Ett fel skrivs ut med det frö och den förenklade indata som fäller testet, så att det går att återskapa.
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { ClanId, HuntInput, HuntRights, Sheet, Story, StoryNode } from "../src/index.ts";
import {
  CONCEPTS,
  chance,
  disciplines,
  DEFAULT_PROFILE,
  evaluate,
  generationLimits,
  hunt,
  isDenied,
  playableClans,
  quickstart,
  sequenceRng,
  validateCreation,
  validateStory,
} from "../src/index.ts";

const die = fc.integer({ min: 1, max: 10 });
const dice = (max = 12) => fc.array(die, { minLength: 0, maxLength: max });

describe("tärningar", () => {
  it("framgång betyder minst en framgång, och totalen är aldrig negativ", () => {
    fc.assert(
      fc.property(
        dice(),
        fc.integer({ min: 2, max: 12 }),
        fc.boolean(),
        fc.boolean(),
        (ds, diff, wp, spec) => {
          const r = evaluate(ds, { pool: ds.length, difficulty: diff, willpower: wp, specialty: spec });
          expect(r.total).toBeGreaterThanOrEqual(0);
          expect(r.result === "success").toBe(r.total > 0);
          if (r.result === "botch") {
            expect(r.ones).toBeGreaterThan(0);
            expect(ds.some((d) => d >= r.difficulty)).toBe(false);
            expect(wp).toBe(false);
          }
        },
      ),
    );
  });

  it("Vilja gör aldrig ett slag sämre", () => {
    fc.assert(
      fc.property(dice(), fc.integer({ min: 2, max: 12 }), (ds, diff) => {
        const utan = evaluate(ds, { pool: ds.length, difficulty: diff });
        const med = evaluate(ds, { pool: ds.length, difficulty: diff, willpower: true });
        expect(med.total).toBeGreaterThanOrEqual(utan.total);
        expect(med.result).not.toBe("botch");
      }),
    );
  });

  it("sannolikheterna för framgång, misslyckande och fiasko summerar till 1", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10 }),
        fc.integer({ min: 2, max: 12 }),
        fc.boolean(),
        (pool, diff, wp) => {
          const p = chance({ pool, difficulty: diff, willpower: wp });
          expect(p.success + p.failure + p.botch).toBeCloseTo(1, 9);
          for (const x of [p.success, p.failure, p.botch]) expect(x).toBeGreaterThanOrEqual(0);
        },
      ),
    );
  });
});

describe("generation", () => {
  it("starkare blod ger aldrig mindre blodpöl eller lägre gräns för egenskaper", () => {
    fc.assert(
      fc.property(fc.integer({ min: 5, max: 13 }), (g) => {
        const stronger = generationLimits(g - 1);
        const weaker = generationLimits(g);
        expect(stronger.maxBlood).toBeGreaterThanOrEqual(weaker.maxBlood);
        expect(stronger.maxTrait).toBeGreaterThanOrEqual(weaker.maxTrait);
      }),
    );
  });
});

describe("rollskaparen", () => {
  it("varje koncept med varje spelbar klan ger en giltig rollperson", () => {
    for (const c of CONCEPTS)
      for (const k of playableClans(1)) {
        const r = validateCreation(quickstart(c.id, k.id as ClanId));
        expect(r.issues, `${c.id} som ${k.id}`).toEqual([]);
        expect(r.valid).toBe(true);
      }
  });
});

const sheet = (bloodCur: number, willpowerCur: number): Sheet => ({
  kind: "vampire",
  attributes: {
    strength: 2,
    dexterity: 3,
    stamina: 2,
    charisma: 2,
    manipulation: 2,
    appearance: 2,
    perception: 3,
    intelligence: 2,
    wits: 3,
  },
  abilities: { streetwise: 2, subterfuge: 2, animal_ken: 1, survival: 1 },
  disciplines: {},
  willpowerPerm: 5,
  willpowerCur,
  bloodCur,
  humanity: 7,
  generation: 13,
});

const huntInput = fc.record({
  bloodCur: fc.integer({ min: 0, max: 10 }),
  willpowerCur: fc.integer({ min: 0, max: 5 }),
  selfControl: fc.integer({ min: 1, max: 5 }),
  capacityLeft: fc.integer({ min: -2, max: 30 }),
  exposure: fc.integer({ min: 0, max: 10 }),
  huntDifficulty: fc.integer({ min: 3, max: 9 }),
  rights: fc.constantFrom<HuntRights>("commons", "domain", "none", "forbidden"),
  method: fc.constantFrom("streetwise", "alleycat"),
  desired: fc.integer({ min: 1, max: 10 }),
  failuresTonight: fc.integer({ min: 0, max: 4 }),
  willpower: fc.boolean(),
  dice: fc.array(die, { minLength: 40, maxLength: 40 }),
});

describe("jakt", () => {
  it("ingen jakt ger mer blod än rollpersonen ryms, bytet tål, området har eller hon ville ha", () => {
    fc.assert(
      fc.property(huntInput, (h) => {
        const input: HuntInput = {
          sheet: sheet(h.bloodCur, h.willpowerCur),
          clan: "brujah",
          bloodMax: 10,
          selfControl: h.selfControl,
          area: { huntDifficulty: h.huntDifficulty, capacityLeft: h.capacityLeft, exposure: h.exposure },
          rights: h.rights,
          method: h.method as HuntInput["method"],
          desired: h.desired,
          failuresTonight: h.failuresTonight,
          willpower: h.willpower,
        };
        const out = hunt(input, sequenceRng(h.dice));
        if (h.rights === "forbidden") {
          expect(isDenied(out)).toBe(true);
          return;
        }
        if (isDenied(out)) return;
        expect(out.blood).toBeGreaterThanOrEqual(0);
        expect(out.blood).toBeLessThanOrEqual(10 - h.bloodCur);
        expect(out.blood).toBeLessThanOrEqual(Math.max(0, h.capacityLeft));
        expect(out.blood).toBeLessThanOrEqual(10);
        // Mer än hon ville bara när hungern tog över.
        if (out.blood > h.desired) expect(out.hunger.lostControl).toBe(true);
        expect(out.exposureDelta).toBeGreaterThanOrEqual(0);
        expect(out.difficulty).toBeGreaterThanOrEqual(3);
        // Tjuvjakt lämnar alltid spår när bytet fångas; jakt med rätt gör det aldrig av den anledningen.
        const poached = out.traces.some((t) => t.kind === "poaching");
        if (h.rights !== "none") expect(poached).toBe(false);
        if (h.rights === "none" && out.blood > 0) expect(poached).toBe(true);
      }),
    );
  });

  it("samma tärningar ger samma jakt", () => {
    fc.assert(
      fc.property(huntInput, (h) => {
        const input: HuntInput = {
          sheet: sheet(h.bloodCur, h.willpowerCur),
          clan: "brujah",
          bloodMax: 10,
          selfControl: h.selfControl,
          area: { huntDifficulty: h.huntDifficulty, capacityLeft: h.capacityLeft, exposure: h.exposure },
          rights: h.rights,
          method: "streetwise",
          desired: h.desired,
          failuresTonight: h.failuresTonight,
          willpower: h.willpower,
        };
        expect(hunt(input, sequenceRng(h.dice))).toEqual(hunt(input, sequenceRng(h.dice)));
      }),
    );
  });
});

describe("Dominate", () => {
  const participant = (id: string, generation: number, willpowerCur = 4) => ({
    characterId: `c-${id}`,
    personaId: `p-${id}`,
    sheet: {
      ...sheet(8, willpowerCur),
      disciplines: { dominate: 2 },
      generation,
      abilities: { intimidation: 2 },
    },
  });

  it("ett generationsskydd går aldrig att skilja från ett vanligt misslyckande (T43)", () => {
    fc.assert(
      fc.property(
        fc.array(die, { minLength: 30, maxLength: 30 }),
        fc.integer({ min: 4, max: 12 }),
        fc.boolean(),
        (ds, targetGen, perceivesActor) => {
          const state = (gen: number): disciplines.UseState => ({
            actor: participant("a", 13),
            target: participant("t", gen),
            actorPerceivesTarget: true,
            eyeContact: true,
            observers: [{ ...participant("o", 13), perceivesActor, perceivesTarget: true }],
            scene: { sceneId: "s", pace: "live", isElysium: false },
            profile: DEFAULT_PROFILE,
          });
          const intent = { powerId: "dominate.command", text: "Stanna" } as const;
          const ordinary = disciplines.resolve(state(13), intent, sequenceRng(ds));
          const shielded = disciplines.resolve(state(targetGen), intent, sequenceRng(ds));
          if (isDenied(ordinary) || isDenied(shielded)) return;
          if (targetGen >= 13) return;
          // Skyddet ska se ut som det misslyckande samma tärningar skulle ha gett utan skydd.
          if (ordinary.took) return;
          expect(shielded.took).toBe(false);
          expect(shielded.observations).toEqual(ordinary.observations);
          expect(shielded.cost).toEqual(ordinary.cost);
        },
      ),
    );
  });
});

/* ---------- Stories ---------- */

/** En slumpad berättelsegraf: n noder, där varje val leder till en nod eller till ett slut. */
const storyArb = fc
  .integer({ min: 1, max: 7 })
  .chain((n) =>
    fc.tuple(
      fc.constant(n),
      fc.array(
        fc.array(fc.array(fc.integer({ min: -1, max: n - 1 }), { minLength: 1, maxLength: 2 }), {
          minLength: 1,
          maxLength: 3,
        }),
        { minLength: n, maxLength: n },
      ),
    ),
  )
  .map(([n, nodes]): Story => {
    const id = (i: number) => `n${i}`;
    const out: Record<string, StoryNode> = {};
    for (let i = 0; i < n; i++)
      out[id(i)] = {
        id: id(i),
        text: "…",
        choices: nodes[i]!.map((targets, c) => ({
          id: `c${c}`,
          label: "Val",
          ...(targets.length > 1 ? { roll: { pool: ["attributes.wits" as const], difficulty: 6 } } : {}),
          outcomes:
            targets.length > 1
              ? {
                  success: { next: targets[0]! < 0 ? "END" : id(targets[0]!) },
                  failure: { next: targets[1]! < 0 ? "END" : id(targets[1]!) },
                }
              : { auto: { next: targets[0]! < 0 ? "END" : id(targets[0]!) } },
        })),
      };
    return {
      id: "prov",
      version: 1,
      title: "Prov",
      teaser: "…",
      type: "street",
      area: "kajerna",
      themes: [],
      hours: 1,
      cooldown: "chapter",
      entry: "n0",
      nodes: out,
    };
  });

describe("storykontrollen", () => {
  it("en godkänd story: varje nod nås från starten, och från varje nod går det att nå ett slut", () => {
    fc.assert(
      fc.property(storyArb, (story) => {
        if (validateStory(story).length > 0) return;
        // Oberoende kontroll: följ alla val från starten med en enkel sökning.
        const seen = new Set<string>();
        const stack = [story.entry];
        while (stack.length) {
          const id = stack.pop()!;
          if (seen.has(id)) continue;
          seen.add(id);
          for (const c of story.nodes[id]!.choices)
            for (const o of Object.values(c.outcomes)) if (o && o.next !== "END") stack.push(o.next);
        }
        expect([...seen].sort()).toEqual(Object.keys(story.nodes).sort());
        // En slumpad vandring når alltid ett slut, om man inte väljer att gå i cirklar för alltid.
        for (const start of Object.keys(story.nodes)) {
          const dist = new Map<string, number>();
          let frontier = Object.values(story.nodes)
            .filter((n) => n.choices.some((c) => Object.values(c.outcomes).some((o) => o?.next === "END")))
            .map((n) => n.id);
          frontier.forEach((id) => dist.set(id, 0));
          while (frontier.length) {
            const nextFrontier: string[] = [];
            for (const n of Object.values(story.nodes))
              if (
                !dist.has(n.id) &&
                n.choices.some((c) => Object.values(c.outcomes).some((o) => o && frontier.includes(o.next)))
              ) {
                dist.set(n.id, 1);
                nextFrontier.push(n.id);
              }
            frontier = nextFrontier;
          }
          expect(dist.has(start), `${start} når inget slut`).toBe(true);
        }
      }),
    );
  });

  it("en isolerad nod som bara pekar på sig själv fälls", () => {
    const story: Story = {
      id: "o",
      version: 1,
      title: "O",
      teaser: "…",
      type: "street",
      area: "kajerna",
      themes: [],
      hours: 1,
      cooldown: "chapter",
      entry: "a",
      nodes: {
        a: { id: "a", text: "…", choices: [{ id: "x", label: "Gå", outcomes: { auto: { next: "END" } } }] },
        b: { id: "b", text: "…", choices: [{ id: "y", label: "Igen", outcomes: { auto: { next: "b" } } }] },
      },
    };
    expect(validateStory(story)).toContain("Noden b går inte att nå.");
  });

  it("en slinga utan utgång fälls", () => {
    const story: Story = {
      id: "s",
      version: 1,
      title: "S",
      teaser: "…",
      type: "street",
      area: "kajerna",
      themes: [],
      hours: 1,
      cooldown: "chapter",
      entry: "a",
      nodes: {
        a: { id: "a", text: "…", choices: [{ id: "x", label: "In", outcomes: { auto: { next: "b" } } }] },
        b: { id: "b", text: "…", choices: [{ id: "y", label: "Runt", outcomes: { auto: { next: "a" } } }] },
      },
    };
    expect(validateStory(story)).toContain("Från noden a finns ingen väg till ett slut.");
  });
});
