/**
 * Eld, Rötschreck och närheten till stor eld (G5, V20 s. 288 och 298). Rötschreck slås med Mod mot en svårighet
 * efter eldens storlek; ett misslyckande är flykt (T54). Eld ger aggraverad skada, och nära en stor eld har rollen
 * två tärningar mindre på allt hon gör (T55).
 */
import { roll, type Roll } from "./dice.ts";
import type { Rng } from "./rng.ts";

export type FireSize = "ljus" | "fackla" | "brasa" | "husbrand" | "stadsbrand";

/** Svårigheten för Rötschreck efter eldens storlek. */
export const ROTSCHRECK_DIFFICULTY: Record<FireSize, number> = {
  ljus: 3,
  fackla: 5,
  brasa: 6,
  husbrand: 7,
  stadsbrand: 9,
};

export interface RotschreckResult {
  roll: Roll;
  /** held: hon står kvar. flees: hon flyr i panik. */
  result: "held" | "flees";
}

export function rotschreck(courage: number, size: FireSize, rng: Rng): RotschreckResult {
  const r = roll({ pool: Math.max(1, courage), difficulty: ROTSCHRECK_DIFFICULTY[size] }, rng);
  return { roll: r, result: r.result === "success" ? "held" : "flees" };
}

/** Skada av eld: alltid aggraverad, fler nivåer ju större elden är. */
export function fireDamage(size: FireSize): { levels: number; kind: "aggravated" } {
  const levels = { ljus: 1, fackla: 1, brasa: 2, husbrand: 3, stadsbrand: 4 }[size];
  return { levels, kind: "aggravated" };
}

/** Tärningsavdrag nära elden: två för en stor eld (husbrand och större), annars inget. */
export function nearFirePenalty(size: FireSize): number {
  return size === "husbrand" || size === "stadsbrand" ? -2 : 0;
}
