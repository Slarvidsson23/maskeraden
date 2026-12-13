/** Rollbladets form så som motorn ser det. Lagring och validering av utkast sker utanför motorn. */

export const ATTRIBUTES = [
  "strength",
  "dexterity",
  "stamina",
  "charisma",
  "manipulation",
  "appearance",
  "perception",
  "intelligence",
  "wits",
] as const;
export type Attribute = (typeof ATTRIBUTES)[number];

export const DISCIPLINES = [
  "animalism",
  "auspex",
  "celerity",
  "dementation",
  "dominate",
  "fortitude",
  "obfuscate",
  "potence",
  "presence",
  "protean",
  "thaumaturgy",
  // Giovannikrönikan (G5): klanerna utanför Camarillan. Bifigurer använder dem berättande; spelbara kort byggs för
  // det spelarklanerna i del II kan ha.
  "obtenebration",
  "vicissitude",
  "serpentis",
  "quietus",
  "chimerstry",
  "necromancy",
  "mortis",
] as const;
export type Discipline = (typeof DISCIPLINES)[number];

export type CharacterKind = "vampire" | "ghoul" | "mortal_pc";

export interface Sheet {
  kind: CharacterKind;
  attributes: Record<Attribute, number>;
  /** Abilities med engelska nyckelnamn i gemener, till exempel "intimidation". Saknas = 0. */
  abilities: Partial<Record<string, number>>;
  disciplines: Partial<Record<Discipline, number>>;
  /** Abilities eller Attributes som har en specialitet, med specialitetens namn. */
  specialties?: Partial<Record<string, string>>;
  willpowerPerm: number;
  willpowerCur: number;
  bloodCur: number;
  humanity: number;
  /** Verklig generation. Saknas för dödliga och ghouls. */
  generation?: number;
  /** Tillfälligt sänkt generation, om en sådan effekt gäller. */
  tempGeneration?: number | null;
  /** Domitor, för en ghoul. Rollperson-id. */
  domitorId?: string | null;
}

export function ability(sheet: Sheet, name: string): number {
  return sheet.abilities[name] ?? 0;
}

export function disciplineLevel(sheet: Sheet, d: Discipline): number {
  return sheet.disciplines[d] ?? 0;
}
