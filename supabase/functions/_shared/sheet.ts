// Översätter databasens rollblad till regelmotorns form.
import { ATTRIBUTES, type Sheet } from "../../../packages/rules-engine/src/index.ts";

export interface SheetRow {
  attributes: Record<string, number>;
  abilities: Record<string, number>;
  specialties: Record<string, string>;
  disciplines: Record<string, number>;
  willpower_perm: number;
  willpower_cur: number;
  blood_cur: number;
  humanity: number;
}

export interface CharacterRow {
  id: string;
  kind: Sheet["kind"];
  true_generation: number | null;
  temp_generation: number | null;
  domitor_character_id: string | null;
}

export function toSheet(c: CharacterRow, s: SheetRow): Sheet {
  const attributes = Object.fromEntries(
    ATTRIBUTES.map((a) => [a, s.attributes[a] ?? 1]),
  ) as Sheet["attributes"];
  return {
    kind: c.kind,
    attributes,
    abilities: s.abilities,
    disciplines: s.disciplines as Sheet["disciplines"],
    specialties: s.specialties,
    willpowerPerm: s.willpower_perm,
    willpowerCur: s.willpower_cur,
    bloodCur: s.blood_cur,
    humanity: s.humanity,
    generation: c.true_generation ?? undefined,
    tempGeneration: c.temp_generation,
    domitorId: c.domitor_character_id,
  };
}
