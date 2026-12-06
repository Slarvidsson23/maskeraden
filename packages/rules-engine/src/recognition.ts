/**
 * Igenkänning, förklädnad och masker, enligt regelmotorspecifikationen avsnitten
 * Igenkänning vid möte och Misstanke och bekräftat samband.
 *
 * Servern ger motorn observatörens nivå för den persona hon känner sedan tidigare,
 * och hur den nya personan ser ut. Motorn avgör om ansiktet känns igen. Ett igenkänt ansikte
 * under ett annat namn ger en misstanke, aldrig ett bekräftat samband.
 */
import type { Roll } from "./dice.ts";
import { roll } from "./dice.ts";
import type { Rng } from "./rng.ts";
import type { Sheet } from "./sheet.ts";
import { ability } from "./sheet.ts";
import { detect } from "./perception.ts";

export interface Look {
  /** Samma utseende-id som en persona observatören redan känner? */
  sameAppearance: boolean;
  /** "none" = eget ansikte, "disguise" = vanlig förklädnad, "mask" = Obfuscate 3. */
  cover: "none" | "disguise" | "mask";
  /** Förklädnadens styrka (antal framgångar, högst 5). */
  strength: number;
}

export interface RecognitionResult {
  recognized: boolean;
  roll?: Roll;
  /** Auspex såg igenom en mask. */
  sawThroughMask?: boolean;
}

/** Bonustärningar efter igenkänningsnivå: +1 vid 3, +2 vid 4, +3 vid 5. */
export function levelBonus(level: number): number {
  return Math.max(0, Math.min(3, level - 2));
}

/**
 * Känner observatören igen ansiktet? `level` är hennes nivå för den persona som delar ansiktet.
 * T31: nytt namn, samma utseende, nivå 1: igenkänt direkt.
 * T32: Obfuscate 3-mask mot nivå 5 utan Auspex: inte igenkänt.
 */
export function recognize(
  observer: Sheet,
  level: number,
  look: Look,
  rng: Rng,
  bearer?: Sheet,
): RecognitionResult {
  if (level < 1 || !look.sameAppearance) return { recognized: false };
  if (look.cover === "mask") {
    // Bara Auspex kan se igenom, enligt reglerna för Auspex mot Obfuscate.
    if (!bearer) return { recognized: false };
    const d = detect(observer, bearer, rng);
    return { recognized: d.tested && d.success, roll: d.observerRoll, sawThroughMask: d.tested && d.success };
  }
  if (look.cover === "none" || look.strength <= 0) return { recognized: true };
  const r = roll(
    {
      pool: observer.attributes.perception + ability(observer, "alertness") + levelBonus(level),
      difficulty: Math.min(9, 6 + look.strength),
    },
    rng,
  );
  return { recognized: r.result === "success", roll: r };
}

/** Förklädnad: Manipulation + Performance mot 7. Framgångarna blir styrkan, högst 5. */
export function disguise(sheet: Sheet, clan: string, rng: Rng): { roll: Roll; strength: number } | null {
  // Nosferatu utan Obfuscate kan inte förkläda sig med vanliga medel.
  if (clan === "nosferatu" && (sheet.disciplines.obfuscate ?? 0) === 0) return null;
  const r = roll({ pool: sheet.attributes.manipulation + ability(sheet, "performance"), difficulty: 7 }, rng);
  return { roll: r, strength: r.result === "success" ? Math.min(5, r.total) : 0 };
}

/** Obfuscate 3, Mask of a Thousand Faces: Manipulation + Performance mot 7. */
export function mask(sheet: Sheet, rng: Rng): { roll: Roll; strength: number } | null {
  if ((sheet.disciplines.obfuscate ?? 0) < 3) return null;
  const r = roll({ pool: sheet.attributes.manipulation + ability(sheet, "performance"), difficulty: 7 }, rng);
  return { roll: r, strength: r.result === "success" ? Math.min(5, r.total) : 0 };
}

export type Certainty = "confirmed" | "claimed" | "suspicion";

/** Vilka källor som räcker för ett bekräftat samband mellan två personas. */
export function confirmsLink(
  source: "evidence" | "witness" | "admission" | "court",
  witnessLevel = 0,
): boolean {
  if (source === "witness") return witnessLevel >= 4;
  return true;
}
