/**
 * Hemligheter om andra: att skugga någon, och att pressa någon med det man vet.
 *
 * Att skugga (V20: Fingerfärdighet + Smygande) kostar två timmar och prövas mot målets vaksamhet. Varje lyckat
 * slag ger en sak rollen inte redan visste, i en fast ordning: var hen jagar, var hen bor, vad hen äger och vem
 * hen fortfarande håller av bland de levande. Den som lyckas riktigt väl ser två saker, och kan ana klanen.
 * Den som misslyckas kan bli sedd. Ingenting här slumpar på egen hand: slaget görs med den slumpkälla som ges.
 *
 * Att pressa någon kräver en uppgift rollen faktiskt har. Kravet är kapital; den som vägrar riskerar att
 * hemligheten blir ett rykte vid hovet och att fler börjar titta på henne.
 */
import { roll, type Roll } from "./dice.ts";
import type { Rng } from "./rng.ts";
import type { Sheet } from "./sheet.ts";

/** Det en skuggning kan avslöja, i den ordning det upptäcks. */
export type ShadowField = "jaktmark" | "tillhåll" | "rörelse" | "människa" | "klan";
export const SHADOW_ORDER: readonly ShadowField[] = ["jaktmark", "tillhåll", "rörelse", "människa", "klan"];

export const SHADOW_FIELD_LABEL: Record<ShadowField, string> = {
  jaktmark: "Var hen jagar",
  tillhåll: "Var hen bor",
  rörelse: "Vad hen äger",
  människa: "En levande hen håller av",
  klan: "Klanen",
};

/** Skuggning kostar två timmar av natten. */
export const SHADOW_HOURS = 2;

export interface ShadowFact {
  field: ShadowField;
  /** Det rollen ser, i klartext. */
  value: string;
  /** Rörelsens nyckel, när det är en rörelse rollen ser. */
  business?: string;
}

export interface ShadowTarget {
  perception: number;
  alertness: number;
  /** Det som går att se om hen, från källdatan. Stannar på servern; bara det som upptäcks går vidare. */
  facts: readonly ShadowFact[];
}

export interface ShadowOutcome {
  roll: Roll;
  /** Det rollen fick veta. */
  learned: ShadowFact[];
  /** Märkte målet att någon följde efter? "seen" betyder att hen såg vem. */
  noticed: "no" | "felt" | "seen";
}

/** Svårigheten: 4 plus halva målets Uppfattning + Vaksamhet, mellan 5 och 9. */
export function shadowDifficulty(t: { perception: number; alertness: number }): number {
  return Math.max(5, Math.min(9, 4 + Math.ceil((t.perception + t.alertness) / 2)));
}

export function shadowPool(sheet: Sheet): number {
  return (sheet.attributes.dexterity ?? 0) + (sheet.abilities.stealth ?? 0);
}

/**
 * Skugga någon. `known` är fälten rollen redan har en säker uppgift om: de hoppas över. Klanen syns bara vid
 * tre framgångar eller fler, och då som en misstanke.
 */
export function shadow(
  sheet: Sheet,
  target: ShadowTarget,
  known: readonly ShadowField[],
  rng: Rng,
): ShadowOutcome {
  const r = roll({ pool: Math.max(1, shadowPool(sheet)), difficulty: shadowDifficulty(target) }, rng);
  const have = new Set(known);
  const open = SHADOW_ORDER.filter((f) => !have.has(f) && (f !== "klan" || r.total >= 3)).flatMap((f) =>
    target.facts.filter((x) => x.field === f).slice(0, 1),
  );
  const learned = r.result === "success" ? open.slice(0, r.total >= 3 ? 2 : 1) : [];
  const watchful = target.perception + target.alertness >= shadowPool(sheet);
  const noticed = r.result === "botch" ? "seen" : r.result === "failure" && watchful ? "felt" : "no";
  return { roll: r, learned, noticed };
}

/** Uppgifter det går att pressa någon med. Ett namn eller en klan räcker inte: det måste vara något hen döljer. */
export const PRESSABLE: readonly string[] = [
  "jaktmark",
  "tillhåll",
  "rörelse",
  "människa",
  "klan",
  "alias",
  "sire",
];

/** Kravet: mellan 1 och 20 K. */
export function demandProblem(amountK: number): string | null {
  if (!Number.isInteger(amountK) || amountK < 1 || amountK > 20) return "Kravet är mellan 1 och 20 K.";
  return null;
}

/** Vad det kostar den som vägrar när hemligheten sprids: hur mycket mer hon syns. */
export const REVEAL_HEAT = 2;
