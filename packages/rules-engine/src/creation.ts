/**
 * Rollskapande enligt V20, med Vinterhamns webbregler. Se regelmotorspecifikationen,
 * avsnittet Validering vid skapande, och speldesigndokumentet, avsnittet Skapa en rollperson.
 *
 * Spelaren sätter slutvärden. Motorn räknar ut den bästa fördelningen av prioriteter
 * (7/5/3 och 13/9/5) och vad som måste betalas med freebies. Så kan klienten visa
 * en levande budget medan spelaren klickar.
 */
import type { AbilityGroup, AttributeGroup, Background, ClanId, Virtue } from "./catalog.ts";
import { ARCHETYPES, ATTRIBUTE_GROUPS, BACKGROUNDS, CLANS, VIRTUES } from "./catalog.ts";
import { generationLimits } from "./generation.ts";
import { evaluateMerits } from "./merits.ts";
import type { Attribute, Discipline } from "./sheet.ts";
import { ATTRIBUTES } from "./sheet.ts";
import { ERAS, type EraId } from "./epok.ts";

export interface CreationRules {
  /** Högsta fas vars klaner är spelbara. Piloten är fas 1. */
  phase: number;
  /** Klanerna som går att välja i krönikan just nu. Saknas den gäller fasen. */
  openClans?: readonly string[];
  freebies: number;
  /** Högsta värde i Background Generation vid start. */
  maxGenerationBackground: number;
  /** Krönikans epok: vilka förmågor formuläret har. Saknas den gäller nutid (Vinterhamn). */
  era?: EraId;
}

export const DEFAULT_CREATION_RULES: CreationRules = { phase: 1, freebies: 15, maxGenerationBackground: 2 };

export const FREEBIE_COST = {
  attribute: 5,
  ability: 2,
  discipline: 7,
  background: 1,
  virtue: 2,
  humanity: 2,
  willpower: 1,
} as const;

export interface CreationDraft {
  clan: ClanId;
  nature: string;
  demeanor: string;
  attributes: Record<Attribute, number>;
  abilities: Partial<Record<string, number>>;
  disciplines: Partial<Record<Discipline, number>>;
  backgrounds: Partial<Record<Background, number>>;
  virtues: Record<Virtue, number>;
  /** Utelämnas = Conscience + Self-Control. Kan höjas med freebies. */
  humanity?: number;
  /** Utelämnas = Courage. Kan höjas med freebies. */
  willpower?: number;
  /** Specialiteter, bara för värden 4 eller högre. */
  specialties?: Partial<Record<string, string>>;
  /** Merits och Flaws, som id ur katalogen. */
  merits?: string[];
  flaws?: string[];
}

export interface CreationIssue {
  field: string;
  message: string;
}

export interface GroupBudget {
  budget: number;
  used: number;
}

export interface CreationReport {
  valid: boolean;
  issues: CreationIssue[];
  freebies: {
    available: number;
    spent: number;
    breakdown: Partial<Record<keyof typeof FREEBIE_COST | "merits", number>>;
  };
  /** Merits och Flaws som spelledaren ska bedöma. */
  stRequired: string[];
  attributes: Record<AttributeGroup, GroupBudget>;
  abilities: Record<AbilityGroup, GroupBudget>;
  disciplines: GroupBudget;
  backgrounds: GroupBudget;
  virtues: GroupBudget;
  derived: {
    generation: number;
    humanity: number;
    willpower: number;
    bloodMax: number;
    bloodStart: number;
    maxTrait: number;
  };
}

const PERMUTATIONS = <T>(xs: readonly T[]): T[][] =>
  xs.length <= 1
    ? [xs.slice()]
    : xs.flatMap((x, i) => PERMUTATIONS([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));

const int = (v: unknown) => (typeof v === "number" && Number.isInteger(v) ? v : 0);

/**
 * Fördelar prioriteter på grupper så att kostnaden i freebies blir lägst, och
 * i andra hand så att så få punkter som möjligt blir oanvända.
 */
function bestAssignment<G extends string>(
  groups: readonly G[],
  budgets: readonly number[],
  used: Record<G, number>,
  forced: number,
) {
  let best: { budgets: Record<G, number>; extra: number; unspent: number } | null = null;
  for (const perm of PERMUTATIONS(budgets)) {
    const b = Object.fromEntries(groups.map((g, i) => [g, perm[i]])) as Record<G, number>;
    let extra = forced;
    let unspent = 0;
    for (const g of groups) {
      extra += Math.max(0, used[g] - b[g]);
      unspent += Math.max(0, b[g] - used[g]);
    }
    if (!best || unspent < best.unspent || (unspent === best.unspent && extra < best.extra))
      best = { budgets: b, extra, unspent };
  }
  return best!;
}

export function validateCreation(
  draft: CreationDraft,
  rules: CreationRules = DEFAULT_CREATION_RULES,
): CreationReport {
  const issues: CreationIssue[] = [];
  const issue = (field: string, message: string) => issues.push({ field, message });
  const clan = CLANS[draft.clan];
  if (!clan) issue("clan", "Välj en klan.");
  else if (rules.openClans ? !rules.openClans.includes(clan.id) : clan.phase > rules.phase)
    issue("clan", `${clan.name} går inte att spela än.`);
  if (!(draft.nature in ARCHETYPES)) issue("nature", "Välj en Nature.");
  if (!(draft.demeanor in ARCHETYPES)) issue("demeanor", "Välj en Demeanor.");

  const genBg = int(draft.backgrounds.generation);
  const generation = 13 - Math.min(genBg, 2);
  const limits = generationLimits(generation);
  const maxTrait = Math.min(5, limits.maxTrait);

  /* Attributes: 7/5/3 utöver en gratispunkt. Nosferatu har Appearance 0. */
  const attrUsed = {} as Record<AttributeGroup, number>;
  for (const [g, keys] of Object.entries(ATTRIBUTE_GROUPS) as [AttributeGroup, readonly Attribute[]][]) {
    attrUsed[g] = 0;
    for (const a of keys) {
      const v = int(draft.attributes[a]);
      if (a === "appearance" && clan?.appearanceZero) {
        if (v !== 0) issue(`attributes.${a}`, "Nosferatu har alltid Utseende 0.");
        continue;
      }
      if (v < 1) issue(`attributes.${a}`, "Varje grundegenskap är minst 1.");
      if (v > maxTrait) issue(`attributes.${a}`, `Högst ${maxTrait}.`);
      attrUsed[g] += Math.max(0, v - 1);
    }
  }
  const attr = bestAssignment(["physical", "social", "mental"] as const, [7, 5, 3], attrUsed, 0);

  /* Abilities: 13/9/5, högst 3 före freebies. Förmågorna är epokens (epok.ts). */
  const groups = ERAS[rules.era ?? "nutid"].abilities;
  const abUsed = {} as Record<AbilityGroup, number>;
  let abForced = 0;
  for (const [g, keys] of Object.entries(groups) as [AbilityGroup, readonly string[]][]) {
    abUsed[g] = 0;
    for (const a of keys) {
      const v = int(draft.abilities[a]);
      if (v < 0 || v > maxTrait) issue(`abilities.${a}`, `Mellan 0 och ${maxTrait}.`);
      abUsed[g] += Math.min(v, 3);
      abForced += Math.max(0, v - 3);
    }
  }
  for (const k of Object.keys(draft.abilities))
    if (!Object.values(groups).some((l) => (l as readonly string[]).includes(k)))
      issue(`abilities.${k}`, "Okänd Ability, eller en som inte finns i den här tiden.");
  const ab = bestAssignment(["talents", "skills", "knowledges"] as const, [13, 9, 5], abUsed, abForced);

  /* Disciplines: 3 punkter i klanens Disciplines. */
  let discUsed = 0;
  for (const [d, v] of Object.entries(draft.disciplines)) {
    const n = int(v);
    if (n === 0) continue;
    if (clan && !clan.disciplines.includes(d as Discipline))
      issue(`disciplines.${d}`, "Bara klanens discipliner vid start.");
    if (n > 3) issue(`disciplines.${d}`, "Högst 3 i en Discipline vid start.");
    discUsed += n;
  }

  /* Backgrounds: 5 punkter. */
  let bgUsed = 0;
  for (const [b, v] of Object.entries(draft.backgrounds)) {
    const n = int(v);
    if (!(BACKGROUNDS as readonly string[]).includes(b)) issue(`backgrounds.${b}`, "Okänd Background.");
    if (n < 0 || n > 5) issue(`backgrounds.${b}`, "Mellan 0 och 5.");
    bgUsed += n;
  }
  if (genBg > rules.maxGenerationBackground)
    issue("backgrounds.generation", `Generation kan vara högst ${rules.maxGenerationBackground} vid start.`);
  if (int(draft.backgrounds.status) > 0)
    issue("backgrounds.status", "Status ges av hovet i spelet, inte vid start.");

  /* Virtues: 7 punkter utöver en gratispunkt i varje. */
  let virtUsed = 0;
  for (const v of VIRTUES) {
    const n = int(draft.virtues[v]);
    if (n < 1 || n > 5) issue(`virtues.${v}`, "Mellan 1 och 5.");
    virtUsed += Math.max(0, n - 1);
  }

  const humanityBase = int(draft.virtues.conscience) + int(draft.virtues.self_control);
  const humanity = draft.humanity ?? humanityBase;
  if (humanity < humanityBase)
    issue("humanity", "Mänsklighet kan inte vara lägre än Samvete + Självbehärskning.");
  if (humanity > 10) issue("humanity", "Högst 10.");
  const willBase = int(draft.virtues.courage);
  const willpower = draft.willpower ?? willBase;
  if (willpower < willBase) issue("willpower", "Vilja kan inte vara lägre än Mod.");
  if (willpower > 10) issue("willpower", "Högst 10.");

  for (const [k, s] of Object.entries(draft.specialties ?? {})) {
    if (!s) continue;
    const v = k in draft.attributes ? int(draft.attributes[k as Attribute]) : int(draft.abilities[k]);
    if (v < 4) issue(`specialties.${k}`, "En specialitet kräver värdet 4 eller mer.");
  }

  /* Merits och Flaws */
  const mr = evaluateMerits(draft.merits ?? [], draft.flaws ?? [], draft.clan);
  issues.push(...mr.issues);
  const available = rules.freebies + mr.flawBonus;

  /* Freebies */
  const breakdown = {
    merits: mr.meritCost,
    attribute: attr.extra * FREEBIE_COST.attribute,
    ability: ab.extra * FREEBIE_COST.ability,
    discipline: Math.max(0, discUsed - 3) * FREEBIE_COST.discipline,
    background: Math.max(0, bgUsed - 5) * FREEBIE_COST.background,
    virtue: Math.max(0, virtUsed - 7) * FREEBIE_COST.virtue,
    humanity: Math.max(0, humanity - humanityBase) * FREEBIE_COST.humanity,
    willpower: Math.max(0, willpower - willBase) * FREEBIE_COST.willpower,
  };
  const spent = Object.values(breakdown).reduce((a, b) => a + b, 0);
  if (spent > available) issue("freebies", `Det kostar ${spent} freebies. Du har ${available}.`);

  /* Oanvända punkter i grundfördelningen */
  if (attr.unspent > 0) issue("attributes", `${attr.unspent} punkter kvar att fördela på grundegenskaper.`);
  if (ab.unspent > 0) issue("abilities", `${ab.unspent} punkter kvar att fördela på förmågor.`);
  if (discUsed < 3) issue("disciplines", `${3 - discUsed} punkter kvar att fördela på discipliner.`);
  if (bgUsed < 5) issue("backgrounds", `${5 - bgUsed} punkter kvar att fördela på bakgrunder.`);
  if (virtUsed < 7) issue("virtues", `${7 - virtUsed} punkter kvar att fördela på dygder.`);

  const groupReport = <G extends string>(b: Record<G, number>, used: Record<G, number>) =>
    Object.fromEntries(Object.keys(b).map((g) => [g, { budget: b[g as G], used: used[g as G] }])) as Record<
      G,
      GroupBudget
    >;

  return {
    valid: issues.length === 0,
    issues,
    freebies: { available, spent, breakdown },
    stRequired: mr.stRequired,
    attributes: groupReport(attr.budgets, attrUsed),
    abilities: groupReport(ab.budgets, abUsed),
    disciplines: { budget: 3, used: discUsed },
    backgrounds: { budget: 5, used: bgUsed },
    virtues: { budget: 7, used: virtUsed },
    derived: {
      generation,
      humanity,
      willpower,
      bloodMax: limits.maxBlood,
      bloodStart: Math.ceil(limits.maxBlood / 2),
      maxTrait,
    },
  };
}

/* ---------- Snabbstart ---------- */

export interface Concept {
  id: string;
  name: string;
  pitch: string;
  attributeOrder: readonly AttributeGroup[];
  favoredAttributes: readonly Attribute[];
  abilityOrder: readonly AbilityGroup[];
  favoredAbilities: readonly string[];
  backgrounds: Partial<Record<Background, number>>;
  nature: string;
  demeanor: string;
}

export const CONCEPTS: readonly Concept[] = [
  {
    id: "hamnarbetaren",
    name: "Hamnarbetaren",
    pitch: "Kranförare på nattskiftet som kände varje kaj i Vinterhamn.",
    attributeOrder: ["physical", "mental", "social"],
    favoredAttributes: ["strength", "stamina", "wits", "dexterity", "perception"],
    abilityOrder: ["talents", "skills", "knowledges"],
    favoredAbilities: [
      "brawl",
      "streetwise",
      "alertness",
      "athletics",
      "drive",
      "melee",
      "intimidation",
      "crafts",
    ],
    backgrounds: { contacts: 2, allies: 1, herd: 2 },
    nature: "Survivor",
    demeanor: "Bravo",
  },
  {
    id: "konststaderskan",
    name: "Konststäderskan",
    pitch: "Städade gallerier om natten och såg mer än konstnärerna.",
    attributeOrder: ["mental", "social", "physical"],
    favoredAttributes: ["perception", "wits", "charisma", "dexterity", "appearance"],
    abilityOrder: ["skills", "talents", "knowledges"],
    favoredAbilities: [
      "stealth",
      "crafts",
      "alertness",
      "empathy",
      "performance",
      "academics",
      "etiquette",
      "subterfuge",
    ],
    backgrounds: { contacts: 2, resources: 1, alternate_identity: 2 },
    nature: "Visionary",
    demeanor: "Conformist",
  },
  {
    id: "lakarstudenten",
    name: "Läkarstudenten",
    pitch: "Sista terminen, alltid trött, alltid på jouren.",
    attributeOrder: ["mental", "physical", "social"],
    favoredAttributes: ["intelligence", "perception", "dexterity", "wits", "stamina"],
    abilityOrder: ["knowledges", "talents", "skills"],
    favoredAbilities: [
      "medicine",
      "science",
      "academics",
      "empathy",
      "alertness",
      "investigation",
      "drive",
      "computer",
    ],
    backgrounds: { contacts: 2, resources: 1, herd: 2 },
    nature: "Caregiver",
    demeanor: "Perfectionist",
  },
  {
    id: "polisen",
    name: "Polisen som föll",
    pitch: "Avstängd från tjänsten. Någon i staden vet varför.",
    attributeOrder: ["physical", "mental", "social"],
    favoredAttributes: ["dexterity", "perception", "strength", "wits", "stamina"],
    abilityOrder: ["talents", "skills", "knowledges"],
    favoredAbilities: [
      "investigation",
      "firearms",
      "intimidation",
      "streetwise",
      "alertness",
      "law",
      "brawl",
      "drive",
    ],
    backgrounds: { contacts: 3, allies: 1, influence: 1 },
    nature: "Judge",
    demeanor: "Curmudgeon",
  },
  {
    id: "influencern",
    name: "Influencern",
    pitch: "Tvåhundratusen följare som undrar varför hon bara postar på natten.",
    attributeOrder: ["social", "mental", "physical"],
    favoredAttributes: ["charisma", "appearance", "manipulation", "wits", "perception"],
    abilityOrder: ["talents", "skills", "knowledges"],
    favoredAbilities: [
      "expression",
      "performance",
      "subterfuge",
      "empathy",
      "etiquette",
      "technology",
      "computer",
      "awareness",
    ],
    backgrounds: { fame: 2, herd: 2, resources: 1 },
    nature: "Gallant",
    demeanor: "Bon Vivant",
  },
  {
    id: "arvtagaren",
    name: "Arvtagaren",
    pitch: "Gammal rederifamilj, nytt blod och ett arv att förvalta.",
    attributeOrder: ["social", "mental", "physical"],
    favoredAttributes: ["manipulation", "charisma", "intelligence", "wits", "appearance"],
    abilityOrder: ["knowledges", "talents", "skills"],
    favoredAbilities: [
      "finance",
      "etiquette",
      "politics",
      "leadership",
      "subterfuge",
      "law",
      "academics",
      "intimidation",
    ],
    backgrounds: { resources: 3, influence: 1, retainers: 1 },
    nature: "Autocrat",
    demeanor: "Traditionalist",
  },
  {
    id: "sjukskoterskan",
    name: "Sjuksköterskan på natten",
    pitch: "Nattskift på akuten. Vet hur blod luktar innan det blev viktigt.",
    attributeOrder: ["mental", "physical", "social"],
    favoredAttributes: ["perception", "wits", "stamina", "dexterity", "charisma"],
    abilityOrder: ["talents", "knowledges", "skills"],
    favoredAbilities: [
      "medicine",
      "empathy",
      "alertness",
      "awareness",
      "streetwise",
      "drive",
      "subterfuge",
      "science",
    ],
    backgrounds: { herd: 2, contacts: 2, allies: 1 },
    nature: "Martyr",
    demeanor: "Caregiver",
  },
  {
    id: "journalisten",
    name: "Journalisten",
    pitch: "Grävde för Vinterhamns-Posten tills en historia grävde tillbaka.",
    attributeOrder: ["mental", "social", "physical"],
    favoredAttributes: ["wits", "perception", "manipulation", "intelligence", "charisma"],
    abilityOrder: ["talents", "knowledges", "skills"],
    favoredAbilities: [
      "investigation",
      "subterfuge",
      "expression",
      "alertness",
      "computer",
      "streetwise",
      "law",
      "politics",
    ],
    backgrounds: { contacts: 3, influence: 1, resources: 1 },
    nature: "Rebel",
    demeanor: "Conniver",
  },
];

/** Disciplines vid start per klan: den mest spelbara fördelningen i piloten. */
const CLAN_START_DISCIPLINES: Record<ClanId, Partial<Record<Discipline, number>>> = {
  brujah: { potence: 1, celerity: 1, presence: 1 },
  nosferatu: { obfuscate: 2, potence: 1 },
  toreador: { auspex: 2, presence: 1 },
  ventrue: { dominate: 2, presence: 1 },
  malkavian: { auspex: 2, obfuscate: 1 },
  tremere: { auspex: 1, dominate: 1, thaumaturgy: 1 },
  gangrel: { protean: 2, fortitude: 1 },
  // Bifigursklanerna (fas 9): för bifigurer och senare delar av Giovannikrönikan.
  assamite: { quietus: 2, celerity: 1 },
  followers_of_set: { serpentis: 2, presence: 1 },
  giovanni: { necromancy: 2, dominate: 1 },
  lasombra: { obtenebration: 2, dominate: 1 },
  ravnos: { chimerstry: 2, fortitude: 1 },
  tzimisce: { vicissitude: 2, auspex: 1 },
  cappadocian: { mortis: 2, auspex: 1 },
};

/** Fördelar `budget` punkter på `keys` i ordning: först upp till 3, sedan resten jämnt, utan att gå över `cap`. */
function distribute(
  budget: number,
  favored: readonly string[],
  all: readonly string[],
  cap: number,
  base: number,
) {
  const out: Record<string, number> = Object.fromEntries(all.map((k) => [k, base]));
  const order = [...favored.filter((k) => all.includes(k)), ...all.filter((k) => !favored.includes(k))];
  const pattern = [3, 2, 2, 2, 1, 1, 1, 1, 1, 1];
  let left = budget;
  for (let i = 0; i < order.length && left > 0; i++) {
    const k = order[i]!;
    const add = Math.min(pattern[i] ?? 1, cap - out[k]!, left);
    out[k]! += add;
    left -= add;
  }
  for (let i = 0; left > 0 && i < order.length * cap; i++) {
    const k = order[i % order.length]!;
    if (out[k]! < base + cap) {
      out[k]! += 1;
      left -= 1;
    }
  }
  return out;
}

/** En giltig rollperson för ett koncept och en klan, utan freebies. Spelaren justerar efteråt. */
export function quickstart(conceptId: string, clanId: ClanId, era: EraId = "nutid"): CreationDraft {
  const c = CONCEPTS.find((x) => x.id === conceptId) ?? CONCEPTS[0]!;
  const clan = CLANS[clanId];
  const attributes = Object.fromEntries(ATTRIBUTES.map((a) => [a, 1])) as Record<Attribute, number>;
  const attrBudgets = [7, 5, 3];
  c.attributeOrder.forEach((g, i) => {
    let keys = ATTRIBUTE_GROUPS[g] as readonly Attribute[];
    if (clan.appearanceZero) keys = keys.filter((k) => k !== "appearance");
    const fav = c.favoredAttributes.filter((a) => keys.includes(a));
    const dist = distribute(attrBudgets[i]!, fav, keys, 4, 0);
    for (const k of keys) attributes[k] = 1 + dist[k]!;
  });
  if (clan.appearanceZero) attributes.appearance = 0;

  const abilities: Record<string, number> = {};
  const abBudgets = [13, 9, 5];
  c.abilityOrder.forEach((g, i) => {
    const keys = ERAS[era].abilities[g];
    const dist = distribute(abBudgets[i]!, c.favoredAbilities, keys, 3, 0);
    for (const k of keys) if (dist[k]! > 0) abilities[k] = dist[k]!;
  });

  return {
    clan: clanId,
    nature: c.nature,
    demeanor: c.demeanor,
    attributes,
    abilities,
    disciplines: { ...CLAN_START_DISCIPLINES[clanId] },
    backgrounds: { ...c.backgrounds },
    virtues: { conscience: 3, self_control: 3, courage: 4 },
  };
}
