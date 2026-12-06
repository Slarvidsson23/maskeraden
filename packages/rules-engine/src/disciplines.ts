/**
 * Disciplines mot en annan rollperson i en scen (pipelinen discipline.use).
 * Se regelmotorspecifikationen, avsnitten Pilotens kort, Dominate och Generation och
 * Discipline mot en annan rollperson i en scen.
 *
 * Motorn är ren: den får hela tillståndet (även dolda värden) av servern och returnerar
 * ett utfall med en observation per mottagare. Servern ansvarar för att bara skicka
 * varje mottagares observation till just den mottagaren.
 */
import type { Roll } from "./dice.ts";
import { chance, chanceLabel, roll } from "./dice.ts";
import { effectiveGeneration } from "./generation.ts";
import type { RuleProfile, ScenePace } from "./profile.ts";
import type { Denied } from "./result.ts";
import { deny } from "./result.ts";
import type { Rng } from "./rng.ts";
import type { Discipline, Sheet } from "./sheet.ts";
import { ability, disciplineLevel } from "./sheet.ts";

/* ---------- Tillstånd som servern ger motorn ---------- */

export interface AuraSource {
  /** Känsloläget som en färg, i spelets ord, till exempel "blekt guld". */
  mood: string;
  diablerist: boolean;
  thaumaturge: boolean;
}

export interface Participant {
  characterId: string;
  personaId: string;
  sheet: Sheet;
  /** Virtues, för förmågor vars svårighet beror på dem (Skräckblick: Wits + Courage). */
  virtues?: Readonly<Record<string, number>>;
  /** Rollperson-id som den här rollpersonen är blodsbunden till. */
  bondedTo?: readonly string[];
  aura?: AuraSource;
}

export interface Observer extends Participant {
  /** Uppfattar observatören den som använder förmågan, respektive målet? Från perceptionsfiltret. */
  perceivesActor: boolean;
  perceivesTarget: boolean;
}

export interface SceneContext {
  sceneId: string;
  pace: ScenePace;
  /** Elysium: att tvinga någon är ett brott mot friden om det märks. */
  isElysium: boolean;
}

export interface UseState {
  actor: Participant;
  /** Målet. För Vördnad: den man riktar sig mot först. */
  target: Participant;
  /** Uppfattar användaren målet? */
  actorPerceivesTarget: boolean;
  /** Har användaren ögonkontakt med målet just nu? */
  eyeContact: boolean;
  /** Övriga i scenen (inte användaren och målet). */
  observers: readonly Observer[];
  scene: SceneContext;
  profile: RuleProfile;
}

export interface UseIntent {
  powerId: PowerId;
  /** Befallningens ord, för Dominate. */
  text?: string;
  /** Vilja för en automatisk framgång, deklarerad före slaget. */
  willpower?: boolean;
}

/* ---------- Förmågorna ---------- */

export type PowerId =
  | "dominate.command"
  | "dominate.mesmerize"
  | "presence.awe"
  | "presence.dread_gaze"
  | "auspex.aura_perception";

export type TargetChoice = "play" | "struggle" | "spend_willpower" | "content_limit";

interface PowerDef {
  id: PowerId;
  discipline: Discipline;
  level: number;
  name: string;
  poolTraits: readonly [attribute: keyof Sheet["attributes"], ability: string];
  /** Målet märker förmågan och får ett svarskort. */
  noticedByTarget: boolean;
  /** Förmågan styr målets handlingar eller känslor: innehållsgränsen gäller. */
  controlsTarget: boolean;
  /** Användaren känner inte svårigheten (den beror på målets dolda värden). */
  hiddenDifficulty: boolean;
  difficulty(state: UseState): number;
  choices: readonly TargetChoice[];
  defaultChoice: TargetChoice;
}

const POWERS: Record<PowerId, PowerDef> = {
  "dominate.command": {
    id: "dominate.command",
    discipline: "dominate",
    level: 1,
    name: "Befallning",
    poolTraits: ["manipulation", "intimidation"],
    noticedByTarget: true,
    controlsTarget: true,
    hiddenDifficulty: true,
    difficulty: (s) => {
      const bonded = s.target.bondedTo?.includes(s.actor.characterId) ?? false;
      return s.target.sheet.willpowerCur - (bonded ? s.profile.bondedResistanceModifier : 0);
    },
    choices: ["play", "struggle", "content_limit"],
    defaultChoice: "play",
  },
  "presence.awe": {
    id: "presence.awe",
    discipline: "presence",
    level: 1,
    name: "Vördnad",
    poolTraits: ["charisma", "performance"],
    noticedByTarget: true,
    controlsTarget: true,
    hiddenDifficulty: false,
    difficulty: () => 7,
    // V19: om och hur länge målet kan stå emot med Vilja ska verifieras mot boken.
    choices: ["play", "spend_willpower", "content_limit"],
    defaultChoice: "play",
  },
  "dominate.mesmerize": {
    id: "dominate.mesmerize",
    discipline: "dominate",
    level: 2,
    name: "Hypnos",
    poolTraits: ["manipulation", "leadership"],
    noticedByTarget: true,
    controlsTarget: true,
    hiddenDifficulty: true,
    difficulty: (s) => {
      const bonded = s.target.bondedTo?.includes(s.actor.characterId) ?? false;
      return s.target.sheet.willpowerCur - (bonded ? s.profile.bondedResistanceModifier : 0);
    },
    choices: ["play", "struggle", "content_limit"],
    defaultChoice: "play",
  },
  "presence.dread_gaze": {
    id: "presence.dread_gaze",
    discipline: "presence",
    level: 2,
    name: "Skräckblick",
    poolTraits: ["charisma", "intimidation"],
    noticedByTarget: true,
    controlsTarget: true,
    // Svårigheten är målets Wits + Courage, som användaren inte känner till.
    hiddenDifficulty: true,
    difficulty: (s) => Math.min(10, s.target.sheet.attributes.wits + (s.target.virtues?.courage ?? 1)),
    choices: ["play", "content_limit"],
    defaultChoice: "play",
  },
  "auspex.aura_perception": {
    id: "auspex.aura_perception",
    discipline: "auspex",
    level: 2,
    name: "Aurasyn",
    poolTraits: ["perception", "empathy"],
    noticedByTarget: false,
    controlsTarget: false,
    hiddenDifficulty: false,
    difficulty: () => 8,
    choices: [],
    defaultChoice: "play",
  },
};

export function powerDefinition(id: PowerId): Readonly<PowerDef> {
  return POWERS[id];
}

/* ---------- Validering och förhandsvisning ---------- */

export interface Preview {
  powerId: PowerId;
  name: string;
  pool: number;
  poolLabel: string;
  /** null när svårigheten beror på något användaren inte vet. */
  difficulty: number | null;
  chance: { success: number; label: string } | null;
  cost: { blood: number; willpower: number };
  /** Vilka som kan uppfatta det, i spelarens ord. */
  seenBy: string;
  risks: string[];
}

const SELF_HARM =
  /\b(döda|skada|skär|bränn|dränk|hugg|skjut)\s+(dig|er)\b|\bgå ut i (sol|dags)ljuset\b|\bsolen\b/i;

function validate(state: UseState, intent: UseIntent): PowerDef | Denied {
  const def = POWERS[intent.powerId];
  if (!def) return deny("INVALID", "Okänd förmåga.");
  const key = `${def.discipline}:${def.level}`;
  if (!state.profile.enabledPowers.includes(key))
    return deny("REQUIREMENT", "Den här förmågan är inte öppnad i spelet än.");
  if (disciplineLevel(state.actor.sheet, def.discipline) < def.level)
    return deny("REQUIREMENT", "Du behärskar inte den förmågan.");
  if (!state.actorPerceivesTarget) return deny("NOT_PRESENT", "Du ser inte den personen här.");
  if (def.discipline === "dominate") {
    if (!state.eyeContact) return deny("REQUIREMENT", "Ögonkontakt krävs.");
    const words = (intent.text ?? "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return deny("INVALID", "Skriv befallningen.");
    const max =
      def.id === "dominate.mesmerize"
        ? state.profile.dominate.mesmerizeMaxWords
        : state.profile.dominate.commandMaxWords;
    if (words.length > max) return deny("INVALID", `En befallning är högst ${max} ord.`);
    if (SELF_HARM.test(intent.text ?? ""))
      return deny("CONTENT", "En befallning kan aldrig tvinga någon att skada sig själv.");
  }
  if (intent.willpower && state.actor.sheet.willpowerCur < 1)
    return deny("INSUFFICIENT_WILLPOWER", "Du har ingen Vilja kvar.");
  return def;
}

function poolOf(def: PowerDef, sheet: Sheet): { pool: number; label: string } {
  const [attr, abil] = def.poolTraits;
  const a = sheet.attributes[attr];
  const b = ability(sheet, abil);
  const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
  return { pool: a + b, label: `${cap(attr)} ${a} + ${cap(abil)} ${b}` };
}

function seenByText(def: PowerDef): string {
  if (def.id === "dominate.command") return "Alla i rummet hör orden. Bara målet känner tvånget.";
  if (def.id === "dominate.mesmerize")
    return "Andra ser att ni ser varandra i ögonen. Bara målet känner det.";
  if (def.id === "presence.awe") return "Alla i rummet som ser dig känner dragningen.";
  if (def.id === "presence.dread_gaze") return "De som ser er märker att något i din blick skrämmer.";
  return "Ingen märker det.";
}

export function preview(state: UseState, intent: UseIntent): Preview | Denied {
  const def = validate(state, intent);
  if ("denied" in def) return def;
  const { pool, label } = poolOf(def, state.actor.sheet);
  const difficulty = def.hiddenDifficulty ? null : def.difficulty(state);
  const c =
    difficulty === null ? null : chance({ pool, difficulty, willpower: intent.willpower ?? false }).success;
  const risks: string[] = [];
  if (state.scene.isElysium && def.controlsTarget)
    risks.push("Elysium: att tvinga någon här är ett brott om det märks.");
  if (def.discipline === "dominate")
    risks.push("Fungerar inte om målet har starkare blod än du. Det får du veta först efteråt.");
  return {
    powerId: def.id,
    name: def.name,
    pool,
    poolLabel: label,
    difficulty,
    chance: c === null ? null : { success: c, label: chanceLabel(c) },
    cost: { blood: 0, willpower: intent.willpower ? 1 : 0 },
    seenBy: seenByText(def),
    risks,
  };
}

/* ---------- Utfall ---------- */

/** En observation för en mottagare. Texten renderas av i18n-paketet från mallen. */
export interface ObservationDraft {
  recipientCharacterId: string;
  template: string;
  params: Record<string, string | number | boolean>;
  /** Personas som visas i observationen. */
  shownPersonaIds: string[];
}

export interface StatusEffectDraft {
  characterId: string;
  kind: "commanded" | "mesmerized" | "drawn_to" | "dread" | "lose_next_action";
  sourcePersonaId: string;
  duration: "turn" | "scene";
  params: Record<string, string | number | boolean>;
}

export interface ResponseWindowDraft {
  characterId: string;
  choices: readonly TargetChoice[];
  defaultChoice: TargetChoice;
  seconds: number;
  /** Den verkan som gäller om målet väljer "play" eller inte svarar. */
  pendingEffect: StatusEffectDraft;
}

export interface TraceDraft {
  kind: "elysium_peace_breach";
  sceneId: string;
  offenderPersonaId: string;
  victimPersonaId: string;
  witnessCharacterIds: string[];
}

export interface UseOutcome {
  powerId: PowerId;
  roll: Roll;
  /** Hade förmågan verkan? false även när ett dolt skydd stoppade den. */
  took: boolean;
  /** Intern orsak, för logg och spelledare. Visas aldrig för användaren. */
  internalReason: "success" | "failure" | "botch" | "generation_shield";
  observations: ObservationDraft[];
  responseWindows: ResponseWindowDraft[];
  /** Verkan som gäller direkt, utan svarsfönster. */
  effects: StatusEffectDraft[];
  traces: TraceDraft[];
  cost: { blood: number; willpower: number };
}

function witnessTemplate(id: PowerId, visible: boolean): string {
  switch (id) {
    case "dominate.command":
      return visible ? "discipline.dominate.witnessed" : "discipline.dominate.words_heard";
    case "dominate.mesmerize":
      return visible ? "discipline.mesmerize.witnessed" : "discipline.dominate.words_heard";
    case "presence.dread_gaze":
      return visible ? "discipline.dread.witnessed" : "discipline.awe.nothing";
    default:
      return visible ? "discipline.awe.witnessed" : "discipline.awe.nothing";
  }
}

function auspexLayerFor(obs: Observer, rng: Rng): Roll | null {
  if (disciplineLevel(obs.sheet, "auspex") < 2) return null;
  return roll({ pool: obs.sheet.attributes.perception + ability(obs.sheet, "empathy"), difficulty: 8 }, rng);
}

export function resolve(state: UseState, intent: UseIntent, rng: Rng): UseOutcome | Denied {
  const def = validate(state, intent);
  if ("denied" in def) return def;
  const { actor, target } = state;
  const { pool } = poolOf(def, actor.sheet);
  const r = roll({ pool, difficulty: def.difficulty(state), willpower: intent.willpower ?? false }, rng);

  const out: UseOutcome = {
    powerId: def.id,
    roll: r,
    took: false,
    internalReason: r.result,
    observations: [],
    responseWindows: [],
    effects: [],
    traces: [],
    cost: { blood: 0, willpower: intent.willpower ? 1 : 0 },
  };
  const obs = (recipient: string, template: string, params: ObservationDraft["params"], shown: string[]) =>
    out.observations.push({ recipientCharacterId: recipient, template, params, shownPersonaIds: shown });

  /* Aurasyn: märks inte. Bara användaren får en observation (T45). */
  if (def.id === "auspex.aura_perception") {
    out.took = r.result === "success";
    const aura = target.aura;
    const reading: Record<string, string | number | boolean> = { successes: r.total };
    if (out.took && aura) {
      reading.mood = aura.mood;
      if (r.total >= 2) reading.being = target.sheet.kind;
      if (r.total >= 3) {
        reading.diablerie = aura.diablerist;
        reading.thaumaturgy = aura.thaumaturge;
      }
    }
    obs(actor.characterId, `discipline.aura.${out.took ? "read" : "failed"}`, reading, [target.personaId]);
    return out;
  }

  /* Dominate och generation: dolt skydd, användaren ser ett misslyckande, målet märker försöket (T43). */
  if (def.discipline === "dominate" && target.sheet.kind === "vampire" && actor.sheet.generation != null) {
    const actorGen = effectiveGeneration(actor.sheet.generation, actor.sheet.tempGeneration);
    const targetGen = effectiveGeneration(target.sheet.generation ?? 13, target.sheet.tempGeneration);
    if (targetGen < actorGen) {
      out.internalReason = "generation_shield";
      obs(actor.characterId, "discipline.dominate.slides_off", {}, [target.personaId]);
      obs(target.characterId, "discipline.dominate.attempt_felt", { text: intent.text ?? "" }, [
        actor.personaId,
      ]);
      for (const o of state.observers)
        if (o.perceivesActor)
          obs(o.characterId, "discipline.dominate.words_heard", { text: intent.text ?? "" }, [
            actor.personaId,
          ]);
      return out;
    }
  }

  const success = r.result === "success";
  out.took = success;
  const window = state.profile.responseWindowSeconds[state.scene.pace];

  if (def.id === "dominate.command") {
    obs(
      actor.characterId,
      success ? "discipline.dominate.took" : "discipline.dominate.failed",
      { text: intent.text ?? "", botch: r.result === "botch" },
      [target.personaId],
    );
    obs(
      target.characterId,
      success ? "discipline.dominate.compelled" : "discipline.dominate.attempt_felt",
      { text: intent.text ?? "" },
      [actor.personaId],
    );
    if (success)
      out.responseWindows.push({
        characterId: target.characterId,
        choices: def.choices,
        defaultChoice: def.defaultChoice,
        seconds: window,
        pendingEffect: {
          characterId: target.characterId,
          kind: "commanded",
          sourcePersonaId: actor.personaId,
          duration: "turn",
          params: { text: intent.text ?? "" },
        },
      });
  }

  if (def.id === "dominate.mesmerize" || def.id === "presence.dread_gaze") {
    const key = def.id === "dominate.mesmerize" ? "mesmerize" : "dread";
    obs(actor.characterId, `discipline.${key}.${success ? "took" : "failed"}`, { text: intent.text ?? "" }, [
      target.personaId,
    ]);
    obs(
      target.characterId,
      success ? `discipline.${key}.felt` : `discipline.${key}.resisted`,
      { text: intent.text ?? "" },
      [actor.personaId],
    );
    if (success)
      out.responseWindows.push({
        characterId: target.characterId,
        choices: def.choices,
        defaultChoice: def.defaultChoice,
        seconds: window,
        pendingEffect: {
          characterId: target.characterId,
          kind: def.id === "dominate.mesmerize" ? "mesmerized" : "dread",
          sourcePersonaId: actor.personaId,
          // Hypnos gäller tills utlösaren inträffat eller scenen tar slut. Skräcken en tur.
          duration: def.id === "dominate.mesmerize" ? "scene" : "turn",
          params: { text: intent.text ?? "" },
        },
      });
  }

  const affected: Participant[] = [];
  if (def.id === "presence.awe") {
    // Antalet framgångar styr hur många som dras till personen: målet först, sedan övriga som ser henne.
    const candidates: Participant[] = [target, ...state.observers.filter((o) => o.perceivesActor)];
    if (success) affected.push(...candidates.slice(0, r.total));
    obs(
      actor.characterId,
      success ? "discipline.awe.took" : "discipline.awe.failed",
      { count: affected.length },
      [],
    );
    for (const p of affected) {
      obs(p.characterId, "discipline.awe.drawn", {}, [actor.personaId]);
      out.responseWindows.push({
        characterId: p.characterId,
        choices: def.choices,
        defaultChoice: def.defaultChoice,
        seconds: window,
        pendingEffect: {
          characterId: p.characterId,
          kind: "drawn_to",
          sourcePersonaId: actor.personaId,
          duration: "scene",
          params: {},
        },
      });
    }
  }

  /* Åskådare: det som syns utifrån, och ett extra lager för den med Auspex. */
  const witnesses: string[] = [];
  for (const o of state.observers) {
    if (!o.perceivesActor && !o.perceivesTarget) continue;
    if (affected.some((a) => a.characterId === o.characterId)) continue;
    const shown = [
      o.perceivesActor ? actor.personaId : null,
      o.perceivesTarget ? target.personaId : null,
    ].filter((x): x is string => x !== null);
    const visible = success;
    obs(
      o.characterId,
      witnessTemplate(def.id, visible),
      { text: def.discipline === "dominate" ? (intent.text ?? "") : "" },
      shown,
    );
    if (visible) witnesses.push(o.characterId);
    const layer = auspexLayerFor(o, rng);
    if (layer && layer.result === "success" && success)
      obs(o.characterId, "discipline.auspex.sees_compulsion", { power: def.id }, shown);
  }

  /* Spår: tvång i Elysium som någon uppfattade (T44). */
  if (state.scene.isElysium && def.controlsTarget && success && witnesses.length > 0)
    out.traces.push({
      kind: "elysium_peace_breach",
      sceneId: state.scene.sceneId,
      offenderPersonaId: actor.personaId,
      victimPersonaId: target.personaId,
      witnessCharacterIds: witnesses,
    });

  return out;
}

/* ---------- Målets svar ---------- */

export interface ResponseResolution {
  choice: TargetChoice;
  /** Svarade spelaren inte inom fönstret (T46)? Då får hon en notis efteråt. */
  timedOut: boolean;
  effect: StatusEffectDraft | null;
  cost: { willpower: number };
  /** Innehållsgränsen loggas utan straff för den som använde förmågan (T47). */
  contentLimitUsed: boolean;
}

export function respond(
  window: ResponseWindowDraft,
  choice: TargetChoice | null,
  target: Sheet,
): ResponseResolution | Denied {
  if (choice !== null && !window.choices.includes(choice))
    return deny("INVALID", "Det valet finns inte här.");
  const c = choice ?? window.defaultChoice;
  const base = { choice: c, timedOut: choice === null, cost: { willpower: 0 }, contentLimitUsed: false };
  switch (c) {
    case "play":
    case "struggle":
      return { ...base, effect: window.pendingEffect };
    case "spend_willpower":
      if (target.willpowerCur < 1) return deny("INSUFFICIENT_WILLPOWER", "Du har ingen Vilja kvar.");
      // Står emot en tur. Dragningen gäller igen nästa tur om scenen fortsätter.
      return { ...base, effect: null, cost: { willpower: 1 } };
    case "content_limit":
      return {
        ...base,
        contentLimitUsed: true,
        effect: { ...window.pendingEffect, kind: "lose_next_action", duration: "turn", params: {} },
      };
  }
}
