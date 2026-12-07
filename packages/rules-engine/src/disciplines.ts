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
import { TRAIT_LABEL } from "./catalog.ts";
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
  /** Nature, för Kaosets ögon (Dementation 3). Källdata: skickas bara till den som läser den. */
  nature?: string;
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
  | "auspex.aura_perception"
  | "animalism.quell"
  | "dementation.passion"
  | "dementation.haunting"
  | "dementation.eyes_of_chaos"
  | "thaumaturgy.taste"
  | "thaumaturgy.blood_rage";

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
  /** Thaumaturgy: potten är permanent Vilja i stället för Attribut + Förmåga. */
  willpowerPool?: true;
  /** Blod som förmågan kostar användaren. */
  bloodCost?: number;
  /** Verkan på målet som gäller om förmågan tar och målet spelar med. */
  effectKind?: StatusEffectDraft["kind"];
  effectDuration?: StatusEffectDraft["duration"];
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
  "animalism.quell": {
    id: "animalism.quell",
    discipline: "animalism",
    level: 3,
    name: "Tämj odjuret",
    poolTraits: ["manipulation", "intimidation"],
    noticedByTarget: true,
    controlsTarget: true,
    hiddenDifficulty: false,
    difficulty: () => 7,
    choices: ["play", "spend_willpower", "content_limit"],
    defaultChoice: "play",
    effectKind: "quelled",
    effectDuration: "scene",
  },
  "dementation.passion": {
    id: "dementation.passion",
    discipline: "dementation",
    level: 1,
    name: "Passion",
    poolTraits: ["charisma", "empathy"],
    noticedByTarget: true,
    controlsTarget: true,
    // Svårigheten är målets Humanity, som användaren inte känner till.
    hiddenDifficulty: true,
    difficulty: (s) => Math.max(3, Math.min(10, s.target.sheet.humanity)),
    choices: ["play", "content_limit"],
    defaultChoice: "play",
    effectKind: "passion",
    effectDuration: "scene",
  },
  "dementation.haunting": {
    id: "dementation.haunting",
    discipline: "dementation",
    level: 2,
    name: "Hemsökelsen",
    poolTraits: ["manipulation", "subterfuge"],
    noticedByTarget: true,
    controlsTarget: true,
    // Målets Perception + Self-Control.
    hiddenDifficulty: true,
    difficulty: (s) =>
      Math.min(10, s.target.sheet.attributes.perception + (s.target.virtues?.self_control ?? 1)),
    choices: ["play", "spend_willpower", "content_limit"],
    defaultChoice: "play",
    effectKind: "haunted",
    effectDuration: "scene",
  },
  "dementation.eyes_of_chaos": {
    id: "dementation.eyes_of_chaos",
    discipline: "dementation",
    level: 3,
    name: "Kaosets ögon",
    poolTraits: ["perception", "occult"],
    noticedByTarget: false,
    controlsTarget: false,
    hiddenDifficulty: false,
    difficulty: () => 7,
    choices: [],
    defaultChoice: "play",
  },
  "thaumaturgy.taste": {
    id: "thaumaturgy.taste",
    discipline: "thaumaturgy",
    level: 1,
    name: "Blodets smak",
    poolTraits: ["perception", "occult"],
    willpowerPool: true,
    bloodCost: 1,
    noticedByTarget: false,
    controlsTarget: false,
    hiddenDifficulty: false,
    difficulty: () => 4,
    choices: [],
    defaultChoice: "play",
  },
  "thaumaturgy.blood_rage": {
    id: "thaumaturgy.blood_rage",
    discipline: "thaumaturgy",
    level: 2,
    name: "Blodets vrede",
    poolTraits: ["perception", "occult"],
    willpowerPool: true,
    bloodCost: 1,
    noticedByTarget: true,
    controlsTarget: true,
    hiddenDifficulty: false,
    difficulty: () => 5,
    choices: ["play", "content_limit"],
    defaultChoice: "play",
    effectKind: "blood_rage",
    effectDuration: "turn",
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
  if ((def.bloodCost ?? 0) > state.actor.sheet.bloodCur)
    return deny("INSUFFICIENT_BLOOD", "Du har inte blod nog.");
  return def;
}

function poolOf(def: PowerDef, sheet: Sheet): { pool: number; label: string } {
  if (def.willpowerPool) return { pool: sheet.willpowerPerm, label: `Vilja ${sheet.willpowerPerm}` };
  const [attr, abil] = def.poolTraits;
  const a = sheet.attributes[attr];
  const b = ability(sheet, abil);
  const name = (s: string) => TRAIT_LABEL[s] ?? s;
  return { pool: a + b, label: `${name(attr)} ${a} + ${name(abil)} ${b}` };
}

function seenByText(def: PowerDef): string {
  if (def.id === "dominate.command") return "Alla i rummet hör orden. Bara målet känner tvånget.";
  if (def.id === "dominate.mesmerize")
    return "Andra ser att ni ser varandra i ögonen. Bara målet känner det.";
  if (def.id === "presence.awe") return "Alla i rummet som ser dig känner dragningen.";
  if (def.id === "presence.dread_gaze") return "De som ser er märker att något i din blick skrämmer.";
  if (def.id === "animalism.quell") return "De som ser er märker att något i målet lägger sig.";
  if (def.id === "dementation.passion") return "Bara målet känner det. Andra ser bara en känsla som växer.";
  if (def.id === "dementation.haunting") return "Bara målet ser och hör det.";
  if (def.id === "thaumaturgy.taste") return "Andra ser att du smakar på blod.";
  if (def.id === "thaumaturgy.blood_rage")
    return "Andra ser att du rör vid målet, och att något händer i hennes blod.";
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
    cost: { blood: def.bloodCost ?? 0, willpower: intent.willpower ? 1 : 0 },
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
  kind:
    | "commanded"
    | "mesmerized"
    | "drawn_to"
    | "dread"
    | "lose_next_action"
    | "quelled"
    | "passion"
    | "haunted"
    | "blood_rage";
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
  /** Blod som målet tvingas spendera (Blodets vrede). */
  drain: { characterId: string; amount: number }[];
}

/**
 * Ögonkontakt kräver att båda ser varandra. Den som är dold kan inte möta någons blick, och ingen kan möta
 * blicken hos den hon inte uppfattar.
 */
export function hasEyeContact(actorPerceivesTarget: boolean, targetPerceivesActor: boolean): boolean {
  return actorPerceivesTarget && targetPerceivesActor;
}

function witnessTemplate(id: PowerId, visible: boolean): string {
  switch (id) {
    case "dominate.command":
      return visible ? "discipline.dominate.witnessed" : "discipline.dominate.words_heard";
    case "dominate.mesmerize":
      return visible ? "discipline.mesmerize.witnessed" : "discipline.dominate.words_heard";
    case "presence.dread_gaze":
      return visible ? "discipline.dread.witnessed" : "discipline.awe.nothing";
    case "animalism.quell":
      return visible ? "discipline.quell.witnessed" : "discipline.awe.nothing";
    case "thaumaturgy.blood_rage":
      return visible ? "discipline.blood_rage.witnessed" : "discipline.awe.nothing";
    case "dementation.passion":
    case "dementation.haunting":
      return "discipline.awe.nothing";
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
    cost: { blood: def.bloodCost ?? 0, willpower: intent.willpower ? 1 : 0 },
    drain: [],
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

  /* Kaosets ögon: märks inte. Användaren ser mönstret i målets galenskap, hennes Nature. */
  if (def.id === "dementation.eyes_of_chaos") {
    out.took = r.result === "success";
    const reading: Record<string, string | number | boolean> = { successes: r.total };
    if (out.took && target.nature) reading.nature = target.nature;
    obs(actor.characterId, `discipline.chaos.${out.took ? "read" : "failed"}`, reading, [target.personaId]);
    return out;
  }

  /* Blodets smak: märks av den som ser. Framgångarna avgör vad blodet berättar. */
  if (def.id === "thaumaturgy.taste") {
    out.took = r.result === "success";
    const reading: Record<string, string | number | boolean> = { successes: r.total };
    if (out.took) {
      reading.blood = target.sheet.bloodCur;
      if (r.total >= 2 && target.sheet.kind === "vampire") {
        const g = target.sheet.generation ?? 13;
        reading.generation = g <= 9 ? "gammalt och tungt" : g <= 11 ? "starkare än de flesta" : "ungt";
      }
      if (r.total >= 3) reading.diablerie = target.aura?.diablerist ?? false;
    }
    obs(actor.characterId, `discipline.taste.${out.took ? "read" : "failed"}`, reading, [target.personaId]);
    return out;
  }

  /* Dominate och generation: ett dolt skydd. Kraften verkar inte, och alla får exakt samma utfall som vid ett
     vanligt misslyckande, så att ingen kan sluta sig till målets generation (T43). */
  const shielded =
    def.discipline === "dominate" &&
    target.sheet.kind === "vampire" &&
    actor.sheet.generation != null &&
    effectiveGeneration(target.sheet.generation ?? 13, target.sheet.tempGeneration) <
      effectiveGeneration(actor.sheet.generation, actor.sheet.tempGeneration);
  if (shielded) out.internalReason = "generation_shield";

  const success = !shielded && r.result === "success";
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

  if (def.effectKind) {
    const key = def.id.split(".")[1]!;
    obs(actor.characterId, `discipline.${key}.${success ? "took" : "failed"}`, {}, [target.personaId]);
    obs(target.characterId, `discipline.${key}.${success ? "felt" : "resisted"}`, {}, [actor.personaId]);
    if (success) {
      if (def.id === "thaumaturgy.blood_rage")
        out.drain.push({ characterId: target.characterId, amount: Math.min(r.total, target.sheet.bloodCur) });
      out.responseWindows.push({
        characterId: target.characterId,
        choices: def.choices,
        defaultChoice: def.defaultChoice,
        seconds: window,
        pendingEffect: {
          characterId: target.characterId,
          kind: def.effectKind,
          sourcePersonaId: actor.personaId,
          duration: def.effectDuration ?? "scene",
          params: {},
        },
      });
    }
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
