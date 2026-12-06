/**
 * Fysiska Disciplines, enligt regelmotorspecifikationen avsnittet Fysiska Disciplines.
 *
 * | Discipline | Passiv effekt per punkt                         |
 * | Celerity   | +1 tärning på Dexterity-slag                    |
 * | Potence    | +1 tärning på Strength-slag                     |
 * | Fortitude  | +1 tärning på absorption, även mot Aggravated   |
 *
 * Aktiveringarna (Celerity: extra handlingar, Potence: automatiska framgångar) hör till striden,
 * som byggs i fas 2. Fram till dess gäller de passiva tärningarna i alla slag utanför strid.
 */
import type { Attribute, Sheet } from "./sheet.ts";
import { ability, disciplineLevel } from "./sheet.ts";

/** Extra tärningar från en fysisk Discipline för ett slag med den här Attribute. */
export function physicalBonus(sheet: Sheet, attribute: Attribute): number {
  if (sheet.kind === "mortal_pc") return 0;
  if (attribute === "dexterity") return disciplineLevel(sheet, "celerity");
  if (attribute === "strength") return disciplineLevel(sheet, "potence");
  return 0;
}

/** Attribute + Ability, med de passiva fysiska tärningarna. */
export function traitPool(sheet: Sheet, attribute: Attribute, abilityName?: string): number {
  return (
    sheet.attributes[attribute] +
    (abilityName ? ability(sheet, abilityName) : 0) +
    physicalBonus(sheet, attribute)
  );
}

/** Absorptionspotten: Stamina + Fortitude. Fortitude gäller även mot Aggravated. */
export function soakPool(sheet: Sheet, damage: "bashing" | "lethal" | "aggravated"): number {
  const fort = disciplineLevel(sheet, "fortitude");
  if (damage === "aggravated") return fort;
  // Vampyrer absorberar Lethal med Stamina; dödliga bara Bashing.
  if (damage === "lethal" && sheet.kind === "mortal_pc") return fort;
  return sheet.attributes.stamina + fort;
}
