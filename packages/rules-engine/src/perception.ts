/**
 * Auspex mot Obfuscate, enligt regelmotorspecifikationen avsnittet Auspex mot Obfuscate.
 *
 * | Jämförelse    | Utfall                                                                     |
 * | Auspex lägre  | Målet förblir dolt                                                         |
 * | Samma nivå    | Motsatt slag mot 7: Perception + Awareness mot Manipulation + Subterfuge   |
 * | Auspex högre  | Perception + Awareness mot svårighet 7 minus skillnaden i nivå             |
 */
import type { Roll } from "./dice.ts";
import { roll } from "./dice.ts";
import type { Rng } from "./rng.ts";
import type { Sheet } from "./sheet.ts";
import { ability } from "./sheet.ts";

export interface Detection {
  /** Gjordes ett prov över huvud taget? */
  tested: boolean;
  success: boolean;
  observerRoll?: Roll;
  hiddenRoll?: Roll;
}

export function detect(observer: Sheet, hidden: Sheet, rng: Rng): Detection {
  const auspex = observer.disciplines.auspex ?? 0;
  const obfuscate = hidden.disciplines.obfuscate ?? 0;
  if (obfuscate === 0) return { tested: false, success: true };
  if (auspex < obfuscate) return { tested: false, success: false };
  const observerPool = observer.attributes.perception + ability(observer, "awareness");
  if (auspex === obfuscate) {
    const o = roll({ pool: observerPool, difficulty: 7 }, rng);
    const h = roll(
      { pool: hidden.attributes.manipulation + ability(hidden, "subterfuge"), difficulty: 7 },
      rng,
    );
    // Lika: läget före provet består, alltså förblir målet dolt.
    return { tested: true, success: o.total > h.total, observerRoll: o, hiddenRoll: h };
  }
  const o = roll({ pool: observerPool, difficulty: 7 - (auspex - obfuscate) }, rng);
  return { tested: true, success: o.result === "success", observerRoll: o };
}
