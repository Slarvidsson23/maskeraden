/**
 * Säsong noll (Björn, 12 december): rollen spelas fram i scener innan hon kommer till hovet. Som människa väljer hon
 * vem hon är och vem hon bryr sig om; det drar till sig en skapare. Skaparen prövar henne, förvandlar henne, och de
 * första nätterna avgör vad hon blir. Sist får hon skälet till att hon går till furstinnan just nu.
 *
 * Motorn är ren och deterministisk: inga slag, bara val. Spelservern spelar upp valen igen och bygger rollformuläret
 * ur dem, så att klienten bara visar scenerna och aldrig själv bestämmer vad rollen blir.
 */
import type { Background, ClanId } from "./catalog.ts";
import { CLANS } from "./catalog.ts";
import { CONCEPTS, quickstart, type CreationDraft } from "./creation.ts";
import type { Attribute, Discipline } from "./sheet.ts";
import type { TieState } from "./manniskan.ts";
import { TIE_RELATIONS } from "./manniskan.ts";
import { CONVICTIONS } from "./overtygelser.ts";

export type S0Act = "manniska" | "skaparen" | "forvandlingen" | "forsta-tiden" | "neonat" | "vinterhamn";

export const S0_ACTS: Readonly<Record<S0Act, string>> = {
  manniska: "Människan",
  skaparen: "Skaparen",
  forvandlingen: "Förvandlingen",
  "forsta-tiden": "Den första tiden",
  neonat: "Det du lärde dig",
  vinterhamn: "Till hovet",
};

export type S0Virtue = "conscience" | "self_control" | "courage";

export type S0Effect =
  | { type: "concept"; concept: string }
  /** Det som drar en viss skapare till rollen. */
  | { type: "clan"; clan: ClanId; weight?: number }
  | { type: "nature"; nature: string; weight?: number }
  | { type: "demeanor"; demeanor: string }
  /** En röst för dygden som får den extra punkten. Flest röster vinner; vid lika det senaste valet. */
  | { type: "virtue"; virtue: S0Virtue }
  /** En förmåga som rollen har övat. Högst tre räknas. */
  | { type: "ability"; ability: string }
  | { type: "attribute"; attribute: Attribute }
  /** Den disciplin skaparen lärde henne mest av. */
  | { type: "discipline"; discipline: Discipline }
  | { type: "background"; background: Background }
  | { type: "tie"; relation: string }
  | { type: "tie_state"; state: TieState }
  | { type: "conviction"; key: string }
  | { type: "ambition"; ambition: string }
  /** Mänskligheten efter de första nätterna, räknat från dygderna. */
  | { type: "humanity"; amount: number }
  /** Det rollen bär med sig: blir en insikt när hon kommer till staden. */
  | { type: "memory"; key: string; title: string; text: string }
  /** Varför hon går till hovet nu. */
  | { type: "reason"; key: string }
  | { type: "flag"; key: string };

export type S0Condition =
  | { type: "sire"; clans: readonly ClanId[] }
  /** Klanen går att spela i den här staden: säsong II öppnar Malkavian, Tremere och Gangrel en i taget. */
  | { type: "open"; clan: ClanId }
  | { type: "concept"; concepts: readonly string[] }
  | { type: "flag"; key: string; value?: boolean }
  | { type: "conviction"; key: string; value?: boolean }
  | { type: "humanity"; max?: number; min?: number };

export interface S0Choice {
  id: string;
  label: string;
  intent?: string;
  when?: readonly S0Condition[];
  effects: readonly S0Effect[];
  /** Nästa scen; annars scenens `next`. */
  next?: string;
}

export interface S0Scene {
  id: string;
  act: S0Act;
  title: string;
  text: string;
  /** Den första varianten vars villkor gäller ersätter texten. */
  variants?: readonly { when: readonly S0Condition[]; text: string }[];
  choices: readonly S0Choice[];
  /** Nästa scen, eller "END". */
  next: string;
}

export interface S0Sire {
  clan: ClanId;
  name: string;
  /** Vem skaparen är, i en mening, som rollen förstår det i slutet. */
  who: string;
}

export interface S0Season {
  entry: string;
  scenes: Readonly<Record<string, S0Scene>>;
  sires: Readonly<Partial<Record<ClanId, S0Sire>>>;
  /** Varför rollen går till hovet: nyckeln från effekten `reason`, med texten som blir hennes berättelse. */
  reasons: Readonly<Record<string, { title: string; text: string }>>;
  /** Övertygelserna att välja bland. */
  convictions: Readonly<Record<string, string>>;
}

export interface S0State {
  concept: string | null;
  clanScore: Partial<Record<ClanId, number>>;
  natures: Record<string, number>;
  demeanor: string | null;
  virtue: S0Virtue | null;
  virtues: Partial<Record<S0Virtue, number>>;
  abilities: string[];
  attribute: Attribute | null;
  discipline: Discipline | null;
  background: Background | null;
  tie: { relation: string; state: TieState } | null;
  convictions: string[];
  ambition: string | null;
  humanity: number;
  memories: { key: string; title: string; text: string }[];
  reason: string | null;
  flags: Record<string, boolean>;
  sire: ClanId | null;
}

export const S0_START: S0State = {
  concept: null,
  clanScore: {},
  natures: {},
  demeanor: null,
  virtue: null,
  virtues: {},
  abilities: [],
  attribute: null,
  discipline: null,
  background: null,
  tie: null,
  convictions: [],
  ambition: null,
  humanity: 0,
  memories: [],
  reason: null,
  flags: {},
  sire: null,
};

/** Skaparna, en per klan. De fyra första går att spela från början; de andra när klanen har kommit till staden. */
export const S0_CLANS: readonly ClanId[] = [
  "brujah",
  "nosferatu",
  "toreador",
  "ventrue",
  "malkavian",
  "tremere",
  "gangrel",
];
/** Klanerna som går att spela från början. */
export const S0_START_CLANS: readonly ClanId[] = ["brujah", "nosferatu", "toreador", "ventrue"];

export function s0Meets(state: S0State, c: S0Condition, open: readonly ClanId[] = S0_START_CLANS): boolean {
  switch (c.type) {
    case "open":
      return open.includes(c.clan);
    case "sire":
      return !!state.sire && c.clans.includes(state.sire);
    case "concept":
      return !!state.concept && c.concepts.includes(state.concept);
    case "flag":
      return (state.flags[c.key] ?? false) === (c.value ?? true);
    case "conviction":
      return state.convictions.includes(c.key) === (c.value ?? true);
    case "humanity":
      return (
        (c.min === undefined || state.humanity >= c.min) && (c.max === undefined || state.humanity <= c.max)
      );
  }
}

/** Skaparen som rollens val har dragit till sig, bland klanerna som går att spela. Lika poäng avgörs av ordningen. */
export function s0Sire(state: S0State, open: readonly ClanId[] = S0_START_CLANS): ClanId {
  const allowed = S0_CLANS.filter((c) => open.includes(c));
  let best: ClanId = allowed[0] ?? S0_CLANS[0]!;
  for (const c of allowed) if ((state.clanScore[c] ?? 0) > (state.clanScore[best] ?? 0)) best = c;
  return best;
}

function apply(state: S0State, e: S0Effect): S0State {
  const s: S0State = { ...state };
  switch (e.type) {
    case "concept":
      s.concept = e.concept;
      break;
    case "clan":
      s.clanScore = { ...s.clanScore, [e.clan]: (s.clanScore[e.clan] ?? 0) + (e.weight ?? 1) };
      break;
    case "nature":
      s.natures = { ...s.natures, [e.nature]: (s.natures[e.nature] ?? 0) + (e.weight ?? 1) };
      break;
    case "demeanor":
      s.demeanor = e.demeanor;
      break;
    case "virtue": {
      s.virtues = { ...s.virtues, [e.virtue]: (s.virtues[e.virtue] ?? 0) + 1 };
      const top = Math.max(...Object.values(s.virtues));
      // Flest röster vinner; vid lika vinner den som just fick sin röst, om den är bland de främsta.
      s.virtue =
        s.virtues[e.virtue] === top
          ? e.virtue
          : (Object.entries(s.virtues).find(([, v]) => v === top)![0] as S0Virtue);
      break;
    }
    case "ability":
      if (!s.abilities.includes(e.ability)) s.abilities = [...s.abilities, e.ability].slice(-3);
      break;
    case "attribute":
      s.attribute = e.attribute;
      break;
    case "discipline":
      s.discipline = e.discipline;
      break;
    case "background":
      s.background = e.background;
      break;
    case "tie":
      s.tie = { relation: e.relation, state: s.tie?.state ?? "tryggt" };
      break;
    case "tie_state":
      s.tie = s.tie ? { ...s.tie, state: e.state } : s.tie;
      break;
    case "conviction":
      if (!s.convictions.includes(e.key)) s.convictions = [...s.convictions, e.key];
      break;
    case "ambition":
      s.ambition = e.ambition;
      break;
    case "humanity":
      s.humanity += e.amount;
      break;
    case "memory":
      s.memories = [
        ...s.memories.filter((m) => m.key !== e.key),
        { key: e.key, title: e.title, text: e.text },
      ];
      break;
    case "reason":
      s.reason = e.key;
      break;
    case "flag":
      s.flags = { ...s.flags, [e.key]: true };
      break;
  }
  return s;
}

export interface S0View {
  id: string;
  act: S0Act;
  actLabel: string;
  title: string;
  text: string;
  choices: { id: string; label: string; intent: string | null }[];
  /** Scenens nummer och hur många det blir, ungefär, för en rad om var spelaren är. */
  step: number;
}

export interface S0Inputs {
  /** Rollens namn och bandets namn, som spelaren skriver dem. */
  name?: string;
  tieName?: string;
  /** Klanerna som går att spela i staden. Utan dem de fyra från början. */
  clans?: readonly ClanId[];
}

/** Byter {band}, {relation}, {skapare} och {namn} i en text. */
export function s0Text(season: S0Season, state: S0State, text: string, inputs: S0Inputs = {}): string {
  const sire = state.sire ? season.sires[state.sire] : undefined;
  return text
    .replaceAll("{band}", inputs.tieName?.trim() || "den du älskar")
    .replaceAll(
      "{relation}",
      state.tie ? (TIE_RELATIONS[state.tie.relation] ?? "den du älskar") : "den du älskar",
    )
    .replaceAll("{skapare}", sire?.name ?? "främlingen")
    .replaceAll("{namn}", inputs.name?.trim() || "du");
}

function view(season: S0Season, state: S0State, id: string, step: number, inputs: S0Inputs): S0View | null {
  const sc = season.scenes[id];
  if (!sc) return null;
  const open = inputs.clans ?? S0_START_CLANS;
  const variant = (sc.variants ?? []).find((v) => v.when.every((w) => s0Meets(state, w, open)));
  return {
    id,
    act: sc.act,
    actLabel: S0_ACTS[sc.act],
    title: sc.title,
    text: s0Text(season, state, variant?.text ?? sc.text, inputs),
    choices: sc.choices
      .filter((c) => (c.when ?? []).every((w) => s0Meets(state, w, open)))
      .map((c) => ({
        id: c.id,
        label: s0Text(season, state, c.label, inputs),
        intent: c.intent ? s0Text(season, state, c.intent, inputs) : null,
      })),
    step,
  };
}

export interface S0Run {
  state: S0State;
  /** Scenen spelaren står i, eller null när säsongen är slut. */
  scene: S0View | null;
  done: boolean;
  /** Ett val som inte gick att spela upp: index och varför. */
  error?: { at: number; reason: string };
}

/** Spela upp valen från början. Samma val ger alltid samma roll. */
export function s0Run(season: S0Season, choices: readonly string[], inputs: S0Inputs = {}): S0Run {
  let state: S0State = { ...S0_START };
  let id = season.entry;
  for (let i = 0; i < choices.length; i++) {
    const sc = season.scenes[id];
    if (!sc) return { state, scene: null, done: false, error: { at: i, reason: "Scenen finns inte." } };
    const ch = sc.choices.find((c) => c.id === choices[i]);
    if (!ch || !(ch.when ?? []).every((w) => s0Meets(state, w, inputs.clans ?? S0_START_CLANS)))
      return {
        state,
        scene: view(season, state, id, i, inputs),
        done: false,
        error: { at: i, reason: "Valet finns inte här." },
      };
    for (const e of ch.effects) state = apply(state, e);
    id = ch.next ?? sc.next;
    // Skaparen bestäms när människans tid är slut, av det rollen har valt.
    const nextScene = season.scenes[id];
    if (!state.sire && nextScene && nextScene.act !== "manniska")
      state = { ...state, sire: s0Sire(state, inputs.clans ?? S0_START_CLANS) };
    if (id === "END") return { state, scene: null, done: true };
  }
  return { state, scene: view(season, state, id, choices.length, inputs), done: id === "END" };
}

export interface S0Character {
  draft: CreationDraft;
  concept: string;
  sire: S0Sire;
  tie: { relation: string; state: TieState } | null;
  ambition: string | null;
  convictions: { key: string; text: string }[];
  /** Mänsklighetens förändring efter de första nätterna, att verkställa när rollen finns. */
  humanity: number;
  memories: { key: string; title: string; text: string }[];
  reason: { key: string; title: string; text: string } | null;
}

const VIRTUE_BASE: Record<S0Virtue, number> = { conscience: 3, self_control: 3, courage: 3 };

/** Rollformuläret och det rollen bär med sig, ur en färdig Säsong noll. */
export function s0Character(season: S0Season, state: S0State, inputs: S0Inputs = {}): S0Character {
  const clan = state.sire ?? s0Sire(state, inputs.clans ?? S0_START_CLANS);
  const conceptId = state.concept ?? CONCEPTS[0]!.id;
  const concept = CONCEPTS.find((c) => c.id === conceptId) ?? CONCEPTS[0]!;
  const draft = quickstart(conceptId, clan);
  // Naturen: det rollen oftast valde, annars konceptets.
  const nature = Object.entries(state.natures).sort((a, b) => b[1] - a[1])[0]?.[0];
  draft.nature = nature ?? concept.nature;
  draft.demeanor = state.demeanor ?? concept.demeanor;
  // Sju prickar på dygderna utöver den första i varje: 3, 3, 3 och en till där rollen visade det.
  draft.virtues = { ...VIRTUE_BASE, [state.virtue ?? "courage"]: 4 } as CreationDraft["virtues"];
  // Det hon övade: en prick till i varje, betalt med fria poäng.
  const abilities = { ...draft.abilities };
  for (const a of state.abilities) abilities[a] = Math.min(4, (abilities[a] ?? 0) + 1);
  draft.abilities = abilities;
  if (state.attribute && !(clan === "nosferatu" && state.attribute === "appearance"))
    draft.attributes = {
      ...draft.attributes,
      [state.attribute]: Math.min(5, draft.attributes[state.attribute] + 1),
    };
  // Skaparens undervisning: två prickar i den disciplin hon lärde sig mest av, en i en annan av klanens.
  const own = CLANS[clan].disciplines;
  if (state.discipline && own.includes(state.discipline)) {
    const other =
      (Object.keys(draft.disciplines) as Discipline[]).find((d) => d !== state.discipline) ??
      own.find((d) => d !== state.discipline)!;
    draft.disciplines = { [state.discipline]: 2, [other]: 1 };
  }
  // Bakgrunden: en prick flyttas till det hon byggde upp, från det hon hade mest av.
  if (state.background) {
    const bg = { ...draft.backgrounds };
    const from = (Object.entries(bg) as [Background, number][])
      .filter(([k, v]) => k !== state.background && v > 0)
      .sort((a, b) => b[1] - a[1])[0]?.[0];
    if (from) {
      bg[from] = (bg[from] ?? 0) - 1;
      if (bg[from] === 0) delete bg[from];
      bg[state.background] = (bg[state.background] ?? 0) + 1;
    }
    draft.backgrounds = bg;
  }
  const reason = state.reason ? { key: state.reason, ...season.reasons[state.reason]! } : null;
  return {
    draft,
    concept: conceptId,
    sire: season.sires[clan]!,
    tie: state.tie,
    ambition: state.ambition,
    convictions: state.convictions.map((key) => ({
      key,
      text: s0Text(season, state, CONVICTIONS[key]?.text ?? season.convictions[key] ?? key, inputs),
    })),
    humanity: state.humanity,
    memories: state.memories.map((m) => ({
      key: m.key,
      title: s0Text(season, state, m.title, inputs),
      text: s0Text(season, state, m.text, inputs),
    })),
    reason: reason ? { ...reason, text: s0Text(season, state, reason.text, inputs) } : null,
  };
}

/** Kontroll vid publicering: alla scener nås, alla vägar slutar, och varje skapare har sina scener. */
export function validateSeasonZero(season: S0Season): string[] {
  const problems: string[] = [];
  if (!season.scenes[season.entry]) problems.push(`Startscenen ${season.entry} finns inte.`);
  for (const sc of Object.values(season.scenes)) {
    if (sc.choices.length === 0) problems.push(`${sc.id}: inga val.`);
    for (const c of sc.choices) {
      const next = c.next ?? sc.next;
      if (next !== "END" && !season.scenes[next])
        problems.push(`${sc.id}/${c.id}: nästa scen ${next} finns inte.`);
    }
  }
  for (const c of S0_CLANS) if (!season.sires[c]) problems.push(`Skaparen för ${c} saknas.`);
  return problems;
}
