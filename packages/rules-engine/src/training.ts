/**
 * Träning och studier, enligt regelmotorspecifikationen avsnittet Träning och studier.
 * Träning ger aldrig XP. Den uppfyller lärandekravet för nästa köp.
 */
import type { Roll } from "./dice.ts";
import { roll } from "./dice.ts";
import type { Rng } from "./rng.ts";
import type { Attribute, Sheet } from "./sheet.ts";
import { ABILITY_GROUPS } from "./catalog.ts";
import { traitPool } from "./physical.ts";

/** Den Attribute som tränas tillsammans med en Ability. */
const PARTNER: Record<string, Attribute> = {
  alertness: "perception",
  athletics: "dexterity",
  awareness: "perception",
  brawl: "strength",
  empathy: "perception",
  expression: "charisma",
  intimidation: "manipulation",
  leadership: "charisma",
  streetwise: "wits",
  subterfuge: "manipulation",
  animal_ken: "charisma",
  crafts: "dexterity",
  drive: "dexterity",
  etiquette: "charisma",
  firearms: "dexterity",
  larceny: "dexterity",
  melee: "dexterity",
  performance: "charisma",
  stealth: "dexterity",
  survival: "wits",
};

export function trainingPartner(ability: string): Attribute {
  return PARTNER[ability] ?? "intelligence";
}

export function isKnowledge(ability: string): boolean {
  return (ABILITY_GROUPS.knowledges as readonly string[]).includes(ability);
}

/** Framsteg som krävs för att nå nästa nivå. */
export function trainingThreshold(current: number): number {
  return (current + 1) * 3;
}

export interface TrainingResult {
  roll: Roll;
  /** Nettoframgångar som läggs till framsteget. */
  gained: number;
  hours: 2;
}

export function train(
  sheet: Sheet,
  ability: string,
  opts: { teacher?: boolean; room?: boolean },
  rng: Rng,
): TrainingResult {
  const attr = trainingPartner(ability);
  // Celerity och Potence ger tärningar även när man övar.
  const pool = traitPool(sheet, attr, ability) + (opts.teacher ? 2 : 0) + (opts.room ? 1 : 0);
  const r = roll({ pool, difficulty: 6 }, rng);
  // Ett genomfört pass lär alltid något (M4 efter granskningen): minst ett steg, fler vid ett bra slag. Bara en
  // botch ger inget, så att övning inte blir ett lotteri som skjuter undan scenerna.
  const gained = r.result === "botch" ? 0 : Math.max(1, r.result === "success" ? r.total : 0);
  return { roll: r, gained, hours: 2 };
}
