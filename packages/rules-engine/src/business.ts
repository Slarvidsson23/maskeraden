/**
 * Affärer som rutin: Intelligence + Finance mot 6 (Manipulation + Finance för den som hellre förhandlar).
 * Varje framgång ger 1 K, högst Resources + 1 per natt. Rutinbart och lågrisk; en botch pausar rutinen.
 */
import type { Roll } from "./dice.ts";
import { roll } from "./dice.ts";
import type { Rng } from "./rng.ts";
import type { Sheet } from "./sheet.ts";
import { traitPool } from "./physical.ts";

export function business(
  sheet: Sheet,
  resources: number,
  style: "intelligence" | "manipulation",
  rng: Rng,
): { roll: Roll; capital: number } {
  const r = roll({ pool: traitPool(sheet, style, "finance"), difficulty: 6 }, rng);
  return { roll: r, capital: r.result === "success" ? Math.min(r.total, resources + 1) : 0 };
}
