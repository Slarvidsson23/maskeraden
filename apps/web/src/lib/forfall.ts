/**
 * Långt förfall (korrigeringsplanen 12 dec, P2): rollens språk om människorna ändras innan Mänskligheten gör det.
 * Samma gränser som i databasen (forfall.glider vid tre skador, forfall.kall vid sex).
 */
import type { PersonTrace } from "./foljder.ts";

export type Decay = "nara" | "glider" | "kall";

export function decayOf(rows: readonly Pick<PersonTrace, "kind">[]): Decay {
  const harms = rows.filter((r) => r.kind === "skada").length;
  return harms >= 6 ? "kall" : harms >= 3 ? "glider" : "nara";
}

/** Hur rollen talar om dem hon har påverkat. */
export function decayVoice(d: Decay, names: readonly string[]): string {
  if (d === "kall") return "Den som inte saknas. Du minns inte längre vad de hette, bara var de stod.";
  if (d === "glider") return "Det blir lättare att inte minnas vad de hette. Du minns vad de gav.";
  return names.length > 0 ? `Du minns dem med namn: ${names.slice(0, 4).join(", ")}.` : "";
}
