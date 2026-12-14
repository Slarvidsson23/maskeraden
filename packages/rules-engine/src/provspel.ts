/**
 * Författarens provspel (byggordningens steg 7). Spela en berättelse från början till slut med en av fyra
 * provroller, byt ett val och se vad som blir annorlunda. Varje steg visas ur tre perspektiv: vad rollen gjorde
 * och fick veta, vad bifigurerna tror hände och vad staden har beslutat. Ingenting skrivs någonstans: allt körs
 * mot en kopia av berättelsen och ett låtsat stadsläge.
 *
 * Varningarna läser alla berättelser på en gång: löften som ingen nod läser, minnen som inget möte använder,
 * slut utan väg vidare, val som borde vara synder och grenar som ingen provroll når. Samma kontroller körs i CI.
 */
import type { Rng } from "./rng.ts";
import type { Sheet } from "./sheet.ts";
import { isDenied } from "./result.ts";
import { chance } from "./dice.ts";
import {
  flatConditions,
  choose,
  EMPTY_WORLD,
  kronor,
  storyAvailable,
  viewNode,
  type ChoiceView,
  type Condition,
  type Effect,
  type Story,
  type StoryContext,
  type StoryWorld,
} from "./story.ts";

export interface TestRole {
  id: string;
  label: string;
  /** Vad rollen prövar, som en fråga. */
  tests: string;
  ctx: StoryContext;
}

const BASE: Sheet = {
  kind: "vampire",
  attributes: {
    strength: 2,
    dexterity: 2,
    stamina: 2,
    charisma: 2,
    manipulation: 2,
    appearance: 2,
    perception: 2,
    intelligence: 2,
    wits: 2,
  },
  abilities: { alertness: 1, empathy: 1, streetwise: 1, subterfuge: 1, investigation: 1, etiquette: 1 },
  disciplines: {},
  willpowerPerm: 5,
  willpowerCur: 5,
  bloodCur: 7,
  humanity: 7,
  generation: 13,
};

const VIRTUES = { conscience: 3, self_control: 3, courage: 2 };

/** De fyra provrollerna ur "Att förbli människa". */
export const TEST_ROLES: readonly TestRole[] = [
  {
    id: "hungrig",
    label: "Den hungriga nykomlingen",
    tests: "Hunger, låg Vilja, inga kontakter. Finns det alltid en väg fram?",
    ctx: {
      sheet: { ...BASE, bloodCur: 1, willpowerCur: 1, abilities: { streetwise: 2, brawl: 2 } },
      clan: "brujah",
      selfControl: 2,
      virtues: { conscience: 2, self_control: 2, courage: 3 },
      flags: {},
      world: EMPTY_WORLD,
      tie: { name: "Lina", relation: "syster", state: "tryggt" },
    },
  },
  {
    id: "lojal",
    label: "Den lojala",
    tests: "Hög ställning, tjänster till hovet. Blir lojaliteten någonsin dyr?",
    ctx: {
      sheet: {
        ...BASE,
        abilities: { ...BASE.abilities, etiquette: 3, politics: 2 },
        disciplines: { presence: 1 },
      },
      clan: "ventrue",
      selfControl: 4,
      virtues: { conscience: 3, self_control: 4, courage: 2 },
      flags: { "hovet.presenterad": true },
      world: {
        ...EMPTY_WORLD,
        npc: {
          "agnes-wrede": { attitude: 2, marks: ["träffat"] },
          "carl-holm": { attitude: 2, marks: ["träffat"] },
          "tove-svarte": { attitude: 2, marks: ["träffat"] },
        },
        vouched: ["carl-holm"],
      },
      tie: { name: "Henrik", relation: "far", state: "tryggt" },
    },
  },
  {
    id: "tvang",
    label: "Den som väljer tvång",
    tests: "Dominate och Presence först. Kostar det Humanity, och märks det?",
    ctx: {
      sheet: { ...BASE, disciplines: { dominate: 3, presence: 3 }, humanity: 7 },
      clan: "ventrue",
      selfControl: 3,
      virtues: VIRTUES,
      flags: {},
      world: EMPTY_WORLD,
      tie: { name: "Maja", relation: "dotter", state: "tryggt" },
    },
  },
  {
    id: "sen",
    label: "Den som kommer sent",
    tests: "Staden har redan avgjort saken. Får hon en epilog och en väg vidare?",
    ctx: {
      sheet: BASE,
      clan: "toreador",
      selfControl: 3,
      virtues: VIRTUES,
      flags: {},
      world: {
        ...EMPTY_WORLD,
        scenarios: {
          "kaj-4": { status: "resolved", clocks: { utredning: 4 }, outcome: "avslojad" },
        },
        season: { number: 1, legacy: [] },
      },
      tie: { name: "Ella", relation: "van", state: "oroligt" },
    },
  },
];

/** Ett deterministiskt slumpflöde för provspel: samma frö ger samma tärningar. */
export function seededRng(seed: number): Rng {
  let x = seed >>> 0 || 1;
  return {
    d10() {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      return (x % 10) + 1;
    },
  };
}

export interface PlayStep {
  node: string;
  text: string;
  choices: ChoiceView[];
  picked: string | null;
  label: string | null;
  outcome: string | null;
  dice: number[] | null;
  result: string | null;
  /** Tre perspektiv på samma steg. */
  role: string[];
  npcs: string[];
  city: string[];
}

export interface Playthrough {
  available: boolean;
  steps: PlayStep[];
  ended: boolean;
  /** Det rollen har efteråt: flaggor och vad bifigurerna minns. */
  flags: Record<string, boolean>;
  npc: StoryWorld["npc"];
}

/** Vilket val provrollen tar när författaren inte har bestämt: det rollen är byggd för, annars det första som går. */
function preferred(
  role: TestRole,
  choices: readonly ChoiceView[],
  story: Story,
  nodeId: string,
): ChoiceView | undefined {
  const open = choices.filter((c) => c.available);
  const def = (id: string) => story.nodes[nodeId]?.choices.find((c) => c.id === id);
  const uses = (id: string, d: string) =>
    (def(id)?.requires ?? []).some((r) => r.type === "trait" && r.ref === `disciplines.${d}`);
  if (role.id === "tvang")
    return open.find((c) => uses(c.id, "dominate") || uses(c.id, "presence") || def(c.id)?.sin) ?? open[0];
  if (role.id === "lojal") return open.find((c) => c.binding || def(c.id)?.audience === "public") ?? open[0];
  if (role.id === "hungrig")
    return open.find((c) => (def(c.id)?.requires ?? []).some((r) => r.type === "hungry")) ?? open[0];
  return open[0];
}

/** Vad ett steg betyder för rollen, bifigurerna och staden. */
function perspectives(effects: readonly Effect[]): { role: string[]; npcs: string[]; city: string[] } {
  const role: string[] = [];
  const npcs: string[] = [];
  const city: string[] = [];
  for (const e of effects) {
    switch (e.type) {
      case "npc":
        npcs.push(
          `${e.npc}${e.delta ? ` ${e.delta > 0 ? "+" : ""}${e.delta}` : ""}${e.mark ? `, minns "${e.mark}"` : ""}: ${e.note}`,
        );
        break;
      case "relation":
        npcs.push(
          `${e.npc}${e.trust ? ` förtroende ${e.trust > 0 ? "+" : ""}${e.trust}` : ""}${e.belief ? `, tror "${e.belief}"` : ""}${e.note ? `: ${e.note}` : ""}`,
        );
        break;
      case "boon":
        npcs.push(
          `Tjänst med ${e.npc} (${e.direction === "npc_owes" ? "hen står i skuld" : "rollen står i skuld"}): ${e.terms}`,
        );
        break;
      case "clock":
        city.push(`Klockan ${e.scenario}/${e.key} ${e.by > 0 ? "+1" : "−1"}`);
        break;
      case "ripple":
        city.push(`En ring på vattnet i ${e.scenario}: ${e.key}`);
        break;
      case "contribution":
        city.push(`Bidrag till ${e.scenario}: ${e.note}`);
        break;
      case "scenario_start":
        city.push(`Scenariot ${e.scenario} börjar`);
        break;
      case "propose":
        city.push(`Förslag till fursten om ${e.scenario}: ${e.outcome}`);
        break;
      case "news":
        city.push(`Nyhet: ${e.headline}`);
        break;
      case "rumor":
        city.push(`Rykte: ${e.claim}`);
        break;
      case "exposure":
        city.push(`Exponering ${e.amount > 0 ? "+" : ""}${e.amount}`);
        break;
      case "trace":
        city.push(`Spår: ${e.kind} (${e.severity})`);
        break;
      case "opening":
        city.push(`Öppning till andra spelare: ${e.title}`);
        break;
      case "business":
        city.push(`Rörelsen ${e.slug}: ${e.note}`);
        break;
      case "affected":
        npcs.push(`${e.person}: ${e.note}`);
        break;
      case "standing":
        city.push(`Status ${e.positive ? "+" : "−"}: ${e.label}`);
        break;
      case "capital":
        role.push(`Betalar ${kronor(-e.amount)}: ${e.note}`);
        break;
      case "flag":
        role.push(`Flagga ${e.key} = ${e.value}`);
        break;
      case "knowledge":
        role.push(`Vet: ${e.title}`);
        break;
      case "evidence":
        role.push(`Bevis: ${e.title}`);
        break;
      case "insight":
        role.push(`Insikt: ${e.title}`);
        break;
      case "lore":
        role.push(`Lära: ${e.title}`);
        break;
      case "humanity":
        role.push(`Humanity ${e.amount > 0 ? "+" : ""}${e.amount}: ${e.reason}`);
        break;
      case "humanity_check":
        role.push(`Samvetet prövas: ${e.reason}`);
        break;
      case "tie":
        role.push(`Bandet blir ${e.state}: ${e.note}`);
        break;
      case "later": {
        const inner = perspectives(e.effects);
        role.push(`Om ${e.nights} nätter: ${e.note}`, ...inner.role.map((x) => `  ${x}`));
        npcs.push(...inner.npcs.map((x) => `Om ${e.nights} nätter: ${x}`));
        city.push(...inner.city.map((x) => `Om ${e.nights} nätter: ${x}`));
        break;
      }
      case "unless":
        role.push(`Löfte: ${e.promise}`);
        break;
      default:
        role.push(`${e.type}`);
    }
  }
  return { role, npcs, city };
}

/** Låt effekterna gälla i provrollens låtsade läge, så att nästa nod ser det som har hänt. */
function applyToContext(ctx: StoryContext, effects: readonly Effect[]): StoryContext {
  let next = ctx;
  for (const e of effects) {
    const w = next.world ?? EMPTY_WORLD;
    switch (e.type) {
      case "flag":
        next = { ...next, flags: { ...next.flags, [e.key]: e.value } };
        break;
      case "affected":
        next = { ...next, flags: { ...next.flags, [e.key]: true } };
        break;
      case "knowledge":
        next = { ...next, world: { ...w, knowledge: [...w.knowledge, e.key] } };
        break;
      case "evidence":
        next = { ...next, world: { ...w, evidence: [...w.evidence, e.key] } };
        break;
      case "insight":
        next = { ...next, insights: [...(next.insights ?? []), e.key] };
        break;
      case "blood":
        next = { ...next, sheet: { ...next.sheet, bloodCur: Math.max(0, next.sheet.bloodCur + e.amount) } };
        break;
      case "willpower":
        next = {
          ...next,
          sheet: { ...next.sheet, willpowerCur: Math.max(0, next.sheet.willpowerCur + e.amount) },
        };
        break;
      case "humanity":
        next = { ...next, sheet: { ...next.sheet, humanity: Math.max(0, next.sheet.humanity + e.amount) } };
        break;
      case "tie":
        next = next.tie ? { ...next, tie: { ...next.tie, state: e.state } } : next;
        break;
      case "npc": {
        const m = w.npc[e.npc] ?? { attitude: 0, marks: [] };
        next = {
          ...next,
          world: {
            ...w,
            npc: {
              ...w.npc,
              [e.npc]: {
                ...m,
                attitude: Math.max(-3, Math.min(3, m.attitude + (e.delta ?? 0))),
                marks: e.mark ? [...m.marks, e.mark] : m.marks,
              },
            },
          },
        };
        break;
      }
      case "relation": {
        const m = w.npc[e.npc] ?? { attitude: 0, marks: [] };
        const beliefs = m.beliefs ?? [];
        const b = e.belief;
        next = {
          ...next,
          world: {
            ...w,
            npc: {
              ...w.npc,
              [e.npc]: {
                ...m,
                trust: Math.max(-3, Math.min(3, (m.trust ?? 0) + (e.trust ?? 0))),
                respect: Math.max(-3, Math.min(3, (m.respect ?? 0) + (e.respect ?? 0))),
                loyalty: Math.max(-3, Math.min(3, (m.loyalty ?? 0) + (e.loyalty ?? 0))),
                beliefs: !b
                  ? beliefs
                  : b.startsWith("-")
                    ? beliefs.filter((x) => x !== b.slice(1))
                    : beliefs.includes(b)
                      ? beliefs
                      : [...beliefs, b],
              },
            },
          },
        };
        break;
      }
    }
  }
  return next;
}

/**
 * Spela en berättelse med en provroll. `picks` säger vilket val som tas i ett visst steg (stegets nummer från 0);
 * annars tar rollen det hon är byggd för. Slagen görs med fröet, så samma frö ger samma förlopp.
 */
export function playthrough(
  story: Story,
  role: TestRole,
  picks: Readonly<Record<number, string>> = {},
  seed = 1,
  maxSteps = 25,
): Playthrough {
  const rng = seededRng(seed);
  let ctx: StoryContext = {
    ...role.ctx,
    // Den som kommer sent ser scenariot avgjort; övriga ser det pågå, så att berättelsen går att spela.
    world:
      story.scenario && !role.ctx.world?.scenarios[story.scenario]
        ? {
            ...(role.ctx.world ?? EMPTY_WORLD),
            scenarios: {
              ...(role.ctx.world ?? EMPTY_WORLD).scenarios,
              [story.scenario]: { status: "active", clocks: {} },
            },
          }
        : role.ctx.world,
  };
  const steps: PlayStep[] = [];
  const available = storyAvailable(story, ctx);
  let node = story.entry;
  for (let i = 0; i < maxSteps; i++) {
    const view = viewNode(story, node, ctx);
    if (!view) break;
    const want = picks[i];
    const pick =
      (want && view.choices.find((c) => c.id === want && c.available)) ||
      preferred(role, view.choices, story, node);
    if (!pick) {
      steps.push({
        node,
        text: view.text,
        choices: view.choices,
        picked: null,
        label: null,
        outcome: null,
        dice: null,
        result: null,
        role: ["Inget val går att ta här."],
        npcs: [],
        city: [],
      });
      return { available, steps, ended: false, flags: { ...ctx.flags }, npc: ctx.world?.npc ?? {} };
    }
    const r = choose(story, node, pick.id, ctx, rng);
    if (isDenied(r)) {
      steps.push({
        node,
        text: view.text,
        choices: view.choices,
        picked: pick.id,
        label: pick.label,
        outcome: null,
        dice: null,
        result: null,
        role: [r.reason],
        npcs: [],
        city: [],
      });
      return { available, steps, ended: false, flags: { ...ctx.flags }, npc: ctx.world?.npc ?? {} };
    }
    const p = perspectives(r.effects);
    steps.push({
      node,
      text: view.text,
      choices: view.choices,
      picked: pick.id,
      label: pick.label,
      outcome: r.text,
      dice: r.roll?.dice ?? null,
      result: r.outcome,
      role: [...(r.conscience ? [`Samvetsslag: ${r.conscience.result}`] : []), ...p.role],
      npcs: p.npcs,
      city: p.city,
    });
    ctx = applyToContext(ctx, r.effects);
    if (r.next === "END")
      return { available, steps, ended: true, flags: { ...ctx.flags }, npc: ctx.world?.npc ?? {} };
    node = r.next;
  }
  return { available, steps, ended: false, flags: { ...ctx.flags }, npc: ctx.world?.npc ?? {} };
}

export interface Warning {
  kind: "promise" | "memory" | "dead_end" | "sin" | "unreached" | "trap";
  story: string;
  text: string;
}

function conditionsOf(s: Story): Condition[] {
  const out: Condition[] = [...(s.requires ?? [])];
  for (const b of s.thread?.because ?? []) out.push(...b.when);
  for (const n of Object.values(s.nodes)) {
    for (const v of n.variants ?? []) out.push(...v.when);
    for (const v of n.notices ?? []) out.push(...v.when);
    for (const c of n.choices) out.push(...(c.requires ?? []));
  }
  return flatConditions(out);
}

function effectsOf(s: Story): { effect: Effect; choice: string; ending: boolean }[] {
  const out: { effect: Effect; choice: string; ending: boolean }[] = [];
  const walk = (effects: readonly Effect[], choice: string, ending: boolean) => {
    for (const e of effects) {
      out.push({ effect: e, choice, ending });
      if (e.type === "later") walk(e.effects, choice, ending);
    }
  };
  for (const n of Object.values(s.nodes))
    for (const c of n.choices)
      for (const o of Object.values(c.outcomes))
        if (o) walk(o.effects ?? [], `${n.id}/${c.id}`, o.next === "END");
  return out;
}

/** Ord som tyder på att ett val skadar en människa. Ett sådant val bör vara en synd eller pröva samvetet. */
const HARM = /\b(döda|dräp|tvinga|bit |biter|tömm|dricker? (?:ur|av) |sårar|misshandla)/i;

/**
 * Varningar över alla berättelser. `externalFlags` och `externalMarks` är sådant som läses utanför berättelserna
 * (spelservern eller bifigurernas repliker) och därför räknas som lästa.
 */
export function storyWarnings(
  stories: readonly Story[],
  opts: {
    externalFlags?: readonly string[];
    externalMarks?: readonly string[];
    roles?: readonly TestRole[];
  } = {},
): Warning[] {
  const warnings: Warning[] = [];
  const readFlags = new Set(opts.externalFlags ?? []);
  // En klocka läser alla flaggor med sitt prefix (nätterna i staden, ryktet).
  const readPrefixes: string[] = [];
  const readMarks = new Set(opts.externalMarks ?? []);
  for (const s of stories)
    for (const c of conditionsOf(s)) {
      if (c.type === "flag") readFlags.add(c.key);
      if (c.type === "count") readPrefixes.push(c.prefix);
      if (c.type === "npc" && c.mark) readMarks.add(c.mark);
    }
  for (const s of stories)
    for (const { effect: e } of effectsOf(s)) if (e.type === "unless") readFlags.add(e.flag);
  // Ord som beror på en flagga mitt i en text ({om:nyckel|…|…}) räknas också som att flaggan läses.
  for (const s of stories)
    for (const m of JSON.stringify(s).matchAll(/\{om:([a-z0-9.:_-]+)\|/g)) readFlags.add(m[1]!);

  for (const s of stories) {
    const seenFlag = new Set<string>();
    const seenMark = new Set<string>();
    for (const { effect: e, choice } of effectsOf(s)) {
      if (
        e.type === "flag" &&
        e.value &&
        !readFlags.has(e.key) &&
        !readPrefixes.some((p) => e.key.startsWith(p)) &&
        !seenFlag.has(e.key)
      ) {
        seenFlag.add(e.key);
        warnings.push({
          kind: "promise",
          story: s.id,
          text: `Flaggan ${e.key} sätts i ${choice} men läses aldrig.`,
        });
      }
      if (e.type === "npc" && e.mark && !readMarks.has(e.mark) && !seenMark.has(e.mark)) {
        seenMark.add(e.mark);
        warnings.push({
          kind: "memory",
          story: s.id,
          text: `${e.npc} minns "${e.mark}" efter ${choice}, men inget möte använder det.`,
        });
      }
    }
    // Fällor: ett läge där varje val är att dricka, skada eller tvinga. Det ska alltid finnas ett val att låta bli.
    for (const n of Object.values(s.nodes)) {
      const acts = n.choices.filter((c) => {
        const outs = Object.values(c.outcomes).filter(Boolean);
        return (
          !!c.sin ||
          HARM.test(`${c.label} ${c.intent ?? ""}`) ||
          /\bdrick|\bdricka/i.test(c.label) ||
          outs.some((o) => (o!.effects ?? []).some((e) => e.type === "blood" && e.amount > 0))
        );
      });
      if (n.choices.length > 1 && acts.length === n.choices.length)
        warnings.push({
          kind: "trap",
          story: s.id,
          text: `I ${n.id} är varje val att dricka, skada eller tvinga. Det behövs ett val att låta bli.`,
        });
    }
    for (const n of Object.values(s.nodes))
      for (const c of n.choices) {
        for (const o of Object.values(c.outcomes))
          if (o && o.next === "END" && (o.effects ?? []).length === 0 && !c.roll)
            warnings.push({
              kind: "dead_end",
              story: s.id,
              text: `${n.id}/${c.id} avslutar berättelsen utan att något ändras eller öppnas.`,
            });
        const harms = HARM.test(`${c.label} ${c.intent ?? ""}`);
        const checked = Object.values(c.outcomes).some((o) =>
          (o?.effects ?? []).some((e) => e.type === "humanity_check" || e.type === "humanity"),
        );
        if (harms && !c.sin && !checked)
          warnings.push({
            kind: "sin",
            story: s.id,
            text: `${n.id}/${c.id} ("${c.label}") ser ut att skada någon men är ingen synd och prövar inte samvetet.`,
          });
      }

    // Grenar som ingen provroll når: val som aldrig är tillgängliga för någon av dem, i någon nod de kan nå.
    const reached = new Set<string>();
    for (const role of opts.roles ?? TEST_ROLES) {
      const seen = new Set<string>();
      const stack = [s.entry];
      while (stack.length) {
        const id = stack.pop()!;
        if (seen.has(id)) continue;
        seen.add(id);
        const view = viewNode(s, id, role.ctx);
        if (!view) continue;
        for (const c of view.choices.filter((x) => x.available)) {
          reached.add(`${id}/${c.id}`);
          const def = s.nodes[id]!.choices.find((x) => x.id === c.id)!;
          for (const o of Object.values(def.outcomes)) if (o && o.next !== "END") stack.push(o.next);
        }
      }
    }
    for (const n of Object.values(s.nodes))
      for (const c of n.choices)
        if (!reached.has(`${n.id}/${c.id}`))
          warnings.push({
            kind: "unreached",
            story: s.id,
            text: `${n.id}/${c.id} ("${c.label}") nås inte av någon provroll.`,
          });
  }
  return warnings;
}

/** Ett tal 0..n-1 ur två tärningar. Fröat, så samma frö ger samma förlopp. */
function pickIndex(rng: Rng, n: number): number {
  return ((rng.d10() - 1) * 10 + (rng.d10() - 1)) % n;
}

export interface ChapterRun {
  /** Berättelserna i den ordning de spelades. */
  played: string[];
  ctx: StoryContext;
}

/**
 * Spela ett helt kapitel på måfå: av berättelserna som går att börja tas den som ligger tidigast i sin tråd, och i
 * varje nod väljs ett av de val som går. Rollens läge följer med från berättelse till berättelse. Används för att
 * räkna hur ofta varje slut kommer (steg 20): det goda slutet ska gå att nå, men inte av en slump.
 */
export function playChapter(
  stories: readonly Story[],
  role: TestRole,
  seed: number,
  opts: {
    scenarios?: readonly string[];
    maxStories?: number;
    flags?: Readonly<Record<string, boolean>>;
    /** "random": vilket val som helst. "style": provrollens eget sätt (tvång, lojalitet, hunger), annars måfå. */
    policy?: "random" | "style";
  } = {},
): ChapterRun {
  const rng = seededRng(seed);
  const w = role.ctx.world ?? EMPTY_WORLD;
  let ctx: StoryContext = {
    ...role.ctx,
    flags: { ...role.ctx.flags, ...opts.flags },
    world: {
      ...w,
      scenarios: {
        ...w.scenarios,
        ...Object.fromEntries((opts.scenarios ?? []).map((s) => [s, { status: "active", clocks: {} }])),
      },
    },
  };
  const played: string[] = [];
  // Det som händer senare: varje berättelse räknas som en natt.
  let later: { nights: number; effects: readonly Effect[] }[] = [];
  for (let n = 0; n < (opts.maxStories ?? 20); n++) {
    const open = stories.filter((s) => !played.includes(s.id) && storyAvailable(s, ctx));
    if (open.length === 0) break;
    const first = Math.min(...open.map((s) => s.thread?.step ?? 99));
    const now = open.filter((s) => (s.thread?.step ?? 99) === first);
    const story = now[pickIndex(rng, now.length)]!;
    played.push(story.id);
    let node = story.entry;
    for (let i = 0; i < 25; i++) {
      const view = viewNode(story, node, ctx);
      const choices = view?.choices.filter((c) => c.available) ?? [];
      if (choices.length === 0) break;
      const styled = opts.policy === "style" ? preferred(role, view!.choices, story, node) : undefined;
      const pick = styled && styled !== choices[0] ? styled : choices[pickIndex(rng, choices.length)]!;
      const r = choose(story, node, pick.id, ctx, rng);
      if (isDenied(r)) break;
      ctx = applyToContext(ctx, r.effects);
      for (const e of r.effects) if (e.type === "later") later.push({ nights: e.nights, effects: e.effects });
      if (r.next === "END") break;
      node = r.next;
    }
    later = later.map((l) => ({ ...l, nights: l.nights - 1 }));
    for (const l of later.filter((x) => x.nights <= 0))
      ctx = applyToContext(
        ctx,
        l.effects.filter((e) => e.type !== "unless"),
      );
    later = later.filter((x) => x.nights > 0);
  }
  return { played, ctx };
}

export interface SimulatedChoice {
  /** Hur många gånger valet togs. */
  picked: number;
  /** Hur ofta det fanns men var låst när någon stod i noden. */
  locked: number;
  rolled: number;
  success: number;
  botch: number;
  /** Regelmotorns chans för slaget, i snitt över de gånger det slogs. Null utan slag. */
  expected: number | null;
}

export interface Simulation {
  plays: number;
  ended: number;
  /** Hur många genomspelningar som kom fram till noden. */
  reached: Record<string, number>;
  /** Per "nod/val". */
  choices: Record<string, SimulatedChoice>;
  /** Summan av Mänsklighet, blod och vilja per genomspelning, i snitt. */
  humanity: number;
  blood: number;
  willpower: number;
}

/**
 * Simulerade genomspelningar (14 december): varje provroll spelar berättelsen många gånger och väljer på måfå bland
 * valen som går. Utvärderingen lägger resultatet bredvid det spelarna faktiskt gjorde: var regelmotorns förväntan och
 * utfallet skiljer sig, vilka noder ingen roll når och vilka val som alltid är låsta.
 */
export function simulateStory(
  story: Story,
  roles: readonly TestRole[] = TEST_ROLES,
  seeds = 25,
  maxSteps = 25,
): Simulation {
  const sim: Simulation = {
    plays: 0,
    ended: 0,
    reached: {},
    choices: {},
    humanity: 0,
    blood: 0,
    willpower: 0,
  };
  const expectedSum: Record<string, number> = {};
  const slot = (key: string): SimulatedChoice =>
    (sim.choices[key] ??= { picked: 0, locked: 0, rolled: 0, success: 0, botch: 0, expected: null });
  for (const role of roles)
    for (let seed = 1; seed <= seeds; seed++) {
      const rng = seededRng(seed * 7919 + role.id.length);
      let ctx: StoryContext = {
        ...role.ctx,
        world:
          story.scenario && !role.ctx.world?.scenarios[story.scenario]
            ? {
                ...(role.ctx.world ?? EMPTY_WORLD),
                scenarios: {
                  ...(role.ctx.world ?? EMPTY_WORLD).scenarios,
                  [story.scenario]: { status: "active", clocks: {} },
                },
              }
            : role.ctx.world,
      };
      sim.plays++;
      const seen = new Set<string>();
      let node = story.entry;
      for (let i = 0; i < maxSteps; i++) {
        const view = viewNode(story, node, ctx);
        if (!view) break;
        if (!seen.has(node)) {
          seen.add(node);
          sim.reached[node] = (sim.reached[node] ?? 0) + 1;
        }
        for (const c of view.choices) if (!c.available) slot(`${node}/${c.id}`).locked++;
        const open = view.choices.filter((c) => c.available);
        if (open.length === 0) break;
        const pick = open[pickIndex(rng, open.length)]!;
        const r = choose(story, node, pick.id, ctx, rng);
        if (isDenied(r)) break;
        const s = slot(`${node}/${pick.id}`);
        s.picked++;
        if (pick.dice && r.outcome !== "auto") {
          s.rolled++;
          if (r.outcome === "success") s.success++;
          if (r.outcome === "botch") s.botch++;
          const key = `${node}/${pick.id}`;
          expectedSum[key] = (expectedSum[key] ?? 0) + chance(pick.dice).success;
        }
        for (const e of r.effects) {
          if (e.type === "humanity") sim.humanity += e.amount;
          if (e.type === "blood") sim.blood += e.amount;
          if (e.type === "willpower") sim.willpower += e.amount;
        }
        ctx = applyToContext(ctx, r.effects);
        if (r.next === "END") {
          sim.ended++;
          break;
        }
        node = r.next;
      }
    }
  for (const [key, sum] of Object.entries(expectedSum)) {
    const s = sim.choices[key]!;
    s.expected = s.rolled ? sum / s.rolled : null;
  }
  if (sim.plays) {
    sim.humanity /= sim.plays;
    sim.blood /= sim.plays;
    sim.willpower /= sim.plays;
  }
  return sim;
}
