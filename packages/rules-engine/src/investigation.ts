/**
 * Spår, sheriffen och utredningar, enligt regelmotorspecifikationen avsnitten Upptäckt av spår och
 * Sheriffens handlingar. Alla tal här är webbregler för Vinterhamn.
 */
import type { Roll } from "./dice.ts";
import { roll } from "./dice.ts";
import type { Rng } from "./rng.ts";
import type { Sheet } from "./sheet.ts";
import { traitPool } from "./physical.ts";

/** En hund är en av sheriffens ställföreträdare. Den har en fast pott och +2 för att den letar. */
export const HOUND_POOL = 5;

export interface Watcher {
  /** Perception + Alertness, eller HOUND_POOL för en hund. */
  pool: number;
  hound: boolean;
}

/** Svårigheten för att upptäcka ett spår: 7 − allvar + bevakning, mellan 3 och 9. */
export function traceDifficulty(severity: number, surveillance = 0): number {
  return Math.max(3, Math.min(9, 7 - severity + surveillance));
}

export function watcherPool(sheet: Sheet): number {
  return traitPool(sheet, "perception", "alertness");
}

/** Upptäcker vakten spåret? En upptäckt är inte en anmälan. */
export function discoverTrace(w: Watcher, severity: number, rng: Rng, surveillance = 0): Roll {
  return roll({ pool: w.pool + (w.hound ? 2 : 0), difficulty: traceDifficulty(severity, surveillance) }, rng);
}

/** Undersöka brottsplats: Perception + Investigation mot 6, +1 per natt sedan brottet (högst 9). */
export function investigateScene(sheet: Sheet, nightsSince: number, rng: Rng): { roll: Roll; found: number } {
  const r = roll(
    {
      pool: traitPool(sheet, "perception", "investigation"),
      difficulty: Math.min(9, 6 + Math.max(0, nightsSince)),
    },
    rng,
  );
  return { roll: r, found: r.result === "success" ? r.total : 0 };
}

/** Korsreferera register: Intelligence + Investigation mot 6. */
export function crossReference(sheet: Sheet, rng: Rng): { roll: Roll; ok: boolean } {
  const r = roll({ pool: traitPool(sheet, "intelligence", "investigation"), difficulty: 6 }, rng);
  return { roll: r, ok: r.result === "success" };
}

/** Sheriffen kan ha lika många hundar som sin Status + 1. */
export function maxHounds(status: number): number {
  return Math.max(1, status + 1);
}

/** Efterlysning: nivå 1–3. Högre kräver furstens beslut, vilket sker vid hovet och inte här. */
export function wantedLevelAllowed(level: number): boolean {
  return Number.isInteger(level) && level >= 1 && level <= 3;
}

/** Ett spår som pekar på någon pekar bara dit vid minst tre framgångar. */
export const IDENTIFY_SUCCESSES = 3;

export const TRACE_LABEL: Record<string, string> = {
  witness: "ett vittne",
  recording: "en inspelning",
  poaching: "tjuvjakt",
  vessel_harmed: "ett skadat byte",
  vessel_dead: "ett dött byte",
  elysium_peace_breach: "brott mot Elysiums frid",
  seal_broken: "ett brutet sigill",
  summons_ignored: "en kallelse som inte besvarats",
};
