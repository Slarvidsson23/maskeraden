/**
 * Blodsband och Vinculum (G5, V20 s. 285–287). Tre klunkar av samma vampyrs blod på tre olika nätter ger ett fullt
 * band. Klunkar samma natt räknas som en: steget är antalet nätter med en klunk, högst tre (T50). Den bundna kan
 * handla mot den hon är bunden till genom att spendera en Vilja, och lyckas då för stunden (T51). Vaulderien ger
 * Vinculum mellan alla som delar den, ett tal 1–10 per person.
 */

export type BondStep = 0 | 1 | 2 | 3;

/** Bandets steg ur klunkarna, där varje klunk har nattens datum (ÅÅÅÅ-MM-DD). */
export function bondStep(sips: readonly { night: string }[]): BondStep {
  return Math.min(3, new Set(sips.map((s) => s.night)).size) as BondStep;
}

/** Vad bandet betyder i spelets ord. */
export function bondWord(step: BondStep): string {
  return ["Inget band", "Dragning", "Starkt band", "Bunden"][step]!;
}

export interface DefyResult {
  ok: boolean;
  /** Vilja som går åt. */
  willpowerCost: number;
  reason?: string;
}

/**
 * Att handla mot den man är bunden till. Steg 1 och 2: kostar inget men drar i henne; steg 3: kostar en Vilja för
 * en scen, och utan Vilja går det inte.
 */
export function defyBond(step: BondStep, willpowerCur: number): DefyResult {
  if (step < 3) return { ok: true, willpowerCost: 0 };
  if (willpowerCur < 1)
    return { ok: false, willpowerCost: 0, reason: "Du har ingen Vilja kvar att sätta emot bandet." };
  return { ok: true, willpowerCost: 1 };
}

/**
 * Vinculum efter en Vaulderie: varje deltagare får ett värde mot var och en av de andra. Första gången 1, sedan
 * höjs det med ett per Vaulderie, till högst 10.
 */
export function vinculumAfter(previous: number | undefined): number {
  return Math.min(10, (previous ?? 0) + 1);
}
