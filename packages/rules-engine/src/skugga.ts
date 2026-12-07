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

/* ---------------------------------------------------------------------------------------------------------------
 * Hemligheter om bifigurerna (steg 5). Rollen tar reda på det som står i en bifigurs akt, och kan pressa hen med en
 * hemlighet, sälja den eller låta den vara. Bifiguren svarar efter hur mycket hemligheten väger och hur mycket
 * ryggrad hen har.
 * ------------------------------------------------------------------------------------------------------------- */

/** Fälten i en akt, i den ordning de upptäcks. */
export type DossierField = "home" | "routine" | "income" | "hunts" | "secret";

export const DOSSIER_LABEL: Record<DossierField, string> = {
  home: "Var hen bor",
  routine: "Hens nätter",
  income: "Vad hen lever av",
  hunts: "Var hen jagar",
  secret: "En hemlighet",
};

/** Två sätt att ta reda på något: fråga runt (en timme) eller skugga (två timmar, men närmare). */
export const INVESTIGATE = {
  ask: {
    hours: 1,
    pool: ["wits", "streetwise"] as const,
    order: ["routine", "income", "home"] as readonly DossierField[],
    label: "Fråga runt om hen",
  },
  shadow: {
    hours: 2,
    pool: ["dexterity", "stealth"] as const,
    order: ["home", "hunts", "routine", "secret"] as readonly DossierField[],
    label: "Skugga hen",
  },
} as const;

/**
 * Ta reda på något om en bifigur. `available` är fälten akten har; `known` det rollen redan vet. Ett lyckat slag ger
 * nästa okända fält i metodens ordning. En hemlighet kräver tre framgångar.
 */
export function investigateNpc(
  sheet: Sheet,
  method: keyof typeof INVESTIGATE,
  available: readonly DossierField[],
  known: readonly DossierField[],
  rng: Rng,
  /** Extra tärningar från klanen: Nosferatu hör mer, Toreador och Brujah vet var de ska fråga. */
  bonus = 0,
): { roll: Roll; learned: DossierField | null } {
  const m = INVESTIGATE[method];
  const a = m.pool[0] as keyof Sheet["attributes"];
  const pool = (sheet.attributes[a] ?? 0) + (sheet.abilities[m.pool[1]] ?? 0) + bonus;
  const r = roll({ pool: Math.max(1, pool), difficulty: 6 }, rng);
  if (r.result !== "success") return { roll: r, learned: null };
  const next = m.order.find(
    (f) =>
      available.includes(f) && (f !== "secret" || r.total >= 3) && (f === "secret" || !known.includes(f)),
  );
  return { roll: r, learned: next ?? null };
}

export interface PressOutcome {
  roll: Roll;
  /** Ger hen efter? Då ger hen det hemligheten är värd. */
  yields: boolean;
  /** Slår hen tillbaka? Då sprids något om rollen, och hen glömmer det inte. */
  retaliates: boolean;
  /** Pengarna, i K, om hen betalar. */
  pays: number;
}

/**
 * Pressa en bifigur med en hemlighet (Manipulation + Skrämsel). Ju mer hemligheten väger, desto lättare viker hen; ju
 * mer ryggrad, desto svårare. Den med mest ryggrad slår tillbaka när hen inte viker, och alla slår tillbaka efter en
 * botch.
 */
export function pressNpc(
  sheet: Sheet,
  target: { spine: 1 | 2 | 3; purse: number },
  secret: { value: 1 | 2 | 3; gives: "betalar" | "berättar" | "tjänst" },
  rng: Rng,
  /** Extra tärningar från klanen: Ventrue är vana att bli åtlydda. */
  bonus = 0,
): PressOutcome {
  const difficulty = Math.max(4, Math.min(9, 5 + target.spine - secret.value + 1));
  const pool = (sheet.attributes.manipulation ?? 0) + (sheet.abilities.intimidation ?? 0) + bonus;
  const r = roll({ pool: Math.max(1, pool), difficulty }, rng);
  const yields = r.result === "success";
  return {
    roll: r,
    yields,
    retaliates: r.result === "botch" || (!yields && target.spine === 3),
    pays: yields && secret.gives === "betalar" ? Math.min(target.purse, secret.value * 2) : 0,
  };
}

/** Vad en hemlighet är värd för den som köper, i K. */
export function secretPrice(value: 1 | 2 | 3): number {
  return value;
}
