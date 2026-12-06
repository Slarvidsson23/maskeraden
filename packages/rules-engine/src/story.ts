/**
 * Story-motorn, enligt regelmotorspecifikationen avsnittet Story-motorn. En story är en riktad graf
 * av noder med val. Val har krav, ett eventuellt slag och utfall som leder vidare och ger effekter.
 * Motorn är ren: servern ger tillståndet och verkställer effekterna.
 */
import { chance, roll, type Roll } from "./dice.ts";
import type { Denied } from "./result.ts";
import { deny } from "./result.ts";
import type { Rng } from "./rng.ts";
import type { Attribute, Sheet } from "./sheet.ts";
import { physicalBonus } from "./physical.ts";

export type TraitRef = `${"attributes" | "abilities" | "disciplines" | "virtues"}.${string}`;

export type Condition =
  | { type: "trait"; ref: TraitRef; min: number }
  | { type: "hungry" }
  | { type: "not_hungry" }
  | { type: "blood"; min: number }
  | { type: "flag"; key: string; value?: boolean }
  | { type: "clan"; clans: readonly string[] };

export type Effect =
  | { type: "blood"; amount: number }
  | { type: "willpower"; amount: number }
  | { type: "exposure"; amount: number }
  | { type: "trace"; kind: string; severity: number }
  | { type: "flag"; key: string; value: boolean }
  | { type: "lore"; id: string; title: string; text: string }
  | { type: "rumor"; claim: string; source: string; teller: string }
  | { type: "humanity_check"; reason: string }
  /** En nyhet i stadens nyhetsflöde. Mediet ger alltid en vardaglig förklaring. */
  | { type: "news"; medium: string; headline: string; body: string }
  /** En fördröjd följd: effekterna verkställs efter ett antal nätter. */
  | { type: "later"; nights: number; effects: readonly Effect[]; note: string };

export interface Outcome {
  next: string | "END";
  /** Text som visas innan nästa nod, till exempel vad slaget ledde till. */
  text?: string;
  effects?: readonly Effect[];
}

export interface Choice {
  id: string;
  label: string;
  requires?: readonly Condition[];
  /** Visa valet nedtonat när kraven inte är uppfyllda. Annars döljs det. */
  showWhenUnavailable?: boolean;
  roll?: { pool: readonly TraitRef[]; difficulty: number };
  outcomes: { success?: Outcome; failure?: Outcome; botch?: Outcome; auto?: Outcome };
}

export interface StoryNode {
  id: string;
  text: string;
  choices: readonly Choice[];
}

export interface Story {
  id: string;
  version: number;
  title: string;
  /** Kort lockrad i listan. */
  teaser: string;
  type: "street" | "job" | "personal" | "lore";
  /** Området där storyn utspelar sig, som slug. */
  area: string;
  /** Teman för innehållsgränser. */
  themes: readonly string[];
  hours: number;
  /** Hur ofta samma rollperson kan uppleva den. */
  cooldown: "chapter" | "once";
  entry: string;
  nodes: Readonly<Record<string, StoryNode>>;
}

export interface StoryContext {
  sheet: Sheet;
  clan: string;
  selfControl: number;
  virtues?: Readonly<Record<string, number>>;
  flags: Readonly<Record<string, boolean>>;
}

function traitValue(ctx: StoryContext, ref: TraitRef): number {
  const [group, key] = ref.split(".") as [string, string];
  if (group === "attributes") return ctx.sheet.attributes[key as keyof Sheet["attributes"]] ?? 0;
  if (group === "abilities") return ctx.sheet.abilities[key] ?? 0;
  if (group === "disciplines") return ctx.sheet.disciplines[key as keyof Sheet["disciplines"]] ?? 0;
  if (group === "virtues") return ctx.virtues?.[key] ?? (key === "self_control" ? ctx.selfControl : 0);
  return 0;
}

export function isHungry(ctx: StoryContext): boolean {
  return ctx.sheet.bloodCur < 7 - ctx.selfControl;
}

export function meets(ctx: StoryContext, c: Condition): boolean {
  switch (c.type) {
    case "trait":
      return traitValue(ctx, c.ref) >= c.min;
    case "hungry":
      return isHungry(ctx);
    case "not_hungry":
      return !isHungry(ctx);
    case "blood":
      return ctx.sheet.bloodCur >= c.min;
    case "flag":
      return (ctx.flags[c.key] ?? false) === (c.value ?? true);
    case "clan":
      return c.clans.includes(ctx.clan);
  }
}

export type ChanceWord = "goda" | "jämna" | "dåliga";

export function poolOf(ctx: StoryContext, refs: readonly TraitRef[]): number {
  // Celerity och Potence ger tärningar på Dexterity- och Strength-slag.
  const physical = refs
    .filter((r) => r.startsWith("attributes."))
    .reduce((sum, r) => sum + physicalBonus(ctx.sheet, r.split(".")[1] as Attribute), 0);
  return refs.reduce((sum, r) => sum + traitValue(ctx, r), 0) + physical;
}

/** Goda: förväntat minst 2 framgångar. Dåliga: under 30 % chans till minst 1. Annars jämna. */
export function chanceWord(pool: number, difficulty: number): ChanceWord {
  const p = chance({ pool, difficulty }).success;
  const expected = pool * ((11 - difficulty) / 10 - 0.1);
  if (p < 0.3) return "dåliga";
  if (expected >= 2) return "goda";
  return "jämna";
}

export interface ChoiceView {
  id: string;
  label: string;
  available: boolean;
  chance: ChanceWord | null;
}

export function viewNode(
  story: Story,
  nodeId: string,
  ctx: StoryContext,
): { text: string; choices: ChoiceView[] } | null {
  const node = story.nodes[nodeId];
  if (!node) return null;
  const choices: ChoiceView[] = [];
  for (const c of node.choices) {
    const ok = (c.requires ?? []).every((r) => meets(ctx, r));
    if (!ok && !c.showWhenUnavailable) continue;
    choices.push({
      id: c.id,
      label: c.label,
      available: ok,
      chance: c.roll ? chanceWord(poolOf(ctx, c.roll.pool), c.roll.difficulty) : null,
    });
  }
  return { text: node.text, choices };
}

export interface StepResult {
  roll: Roll | null;
  outcome: "success" | "failure" | "botch" | "auto";
  next: string | "END";
  text: string | null;
  effects: Effect[];
}

export function choose(
  story: Story,
  nodeId: string,
  choiceId: string,
  ctx: StoryContext,
  rng: Rng,
): StepResult | Denied {
  const node = story.nodes[nodeId];
  const c = node?.choices.find((x) => x.id === choiceId);
  if (!node || !c) return deny("INVALID", "Det valet finns inte här.");
  if (!(c.requires ?? []).every((r) => meets(ctx, r))) return deny("REQUIREMENT", "Det kan du inte göra.");
  let r: Roll | null = null;
  let key: StepResult["outcome"] = "auto";
  if (c.roll) {
    r = roll({ pool: poolOf(ctx, c.roll.pool), difficulty: c.roll.difficulty }, rng);
    key = r.result;
  }
  const out = c.outcomes[key] ?? (key === "botch" ? c.outcomes.failure : undefined) ?? c.outcomes.auto;
  if (!out) return deny("INVALID", "Storyn saknar ett utfall här.");
  return { roll: r, outcome: key, next: out.next, text: out.text ?? null, effects: [...(out.effects ?? [])] };
}

/** Noderna som ett val i noden kan leda till (inte END). */
function exits(node: StoryNode): string[] {
  return node.choices.flatMap((c) =>
    Object.values(c.outcomes)
      .filter((o): o is Outcome => !!o && o.next !== "END")
      .map((o) => o.next),
  );
}

/** Kan noden leda direkt till ett slut? */
function endsHere(node: StoryNode): boolean {
  return node.choices.some((c) => Object.values(c.outcomes).some((o) => o?.next === "END"));
}

/**
 * Kontroll vid publicering: alla val leder till noder som finns, alla noder går att nå från startnoden, och
 * från varje nod finns en väg till ett slut.
 */
export function validateStory(story: Story): string[] {
  const problems: string[] = [];
  if (!story.nodes[story.entry]) problems.push(`Startnoden ${story.entry} finns inte.`);

  // Nåbart: bara det som går att nå från startnoden räknas.
  const reached = new Set<string>();
  const queue = story.nodes[story.entry] ? [story.entry] : [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (reached.has(id)) continue;
    reached.add(id);
    const node = story.nodes[id];
    if (node) for (const next of exits(node)) if (!reached.has(next) && story.nodes[next]) queue.push(next);
  }

  // Ett slut: noder som kan leda till END, direkt eller genom andra sådana noder.
  const canEnd = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const node of Object.values(story.nodes)) {
      if (canEnd.has(node.id)) continue;
      if (endsHere(node) || exits(node).some((n) => canEnd.has(n))) {
        canEnd.add(node.id);
        grew = true;
      }
    }
  }

  for (const node of Object.values(story.nodes)) {
    if (node.choices.length === 0) problems.push(`Noden ${node.id} har inga val.`);
    for (const c of node.choices) {
      const outs = Object.values(c.outcomes);
      if (outs.length === 0) problems.push(`Valet ${node.id}/${c.id} saknar utfall.`);
      if (c.roll && !c.outcomes.success)
        problems.push(`Valet ${node.id}/${c.id} har slag men inget utfall för framgång.`);
      if (c.roll && !c.outcomes.failure)
        problems.push(`Valet ${node.id}/${c.id} har slag men inget utfall för misslyckande.`);
      for (const o of outs) {
        if (!o) continue;
        if (o.next !== "END" && !story.nodes[o.next])
          problems.push(`Valet ${node.id}/${c.id} leder till ${o.next}, som saknas.`);
      }
    }
  }
  for (const id of Object.keys(story.nodes))
    if (!reached.has(id)) problems.push(`Noden ${id} går inte att nå.`);
    else if (!canEnd.has(id)) problems.push(`Från noden ${id} finns ingen väg till ett slut.`);
  for (const node of Object.values(story.nodes))
    for (const c of node.choices)
      for (const o of Object.values(c.outcomes))
        for (const e of o?.effects ?? [])
          if (
            e.type === "later" &&
            (e.nights < 1 || e.nights > 28 || e.effects.some((x) => x.type === "later"))
          )
            problems.push(`Valet ${node.id}/${c.id} har en fördröjd följd som inte går att schemalägga.`);
  return problems;
}
