/**
 * Den mänskliga fasen och förvandlingen (G5). I del I spelar rollen akt I som människa (mortal_pc). Hon har fördelat
 * sina fripoäng i förberättelsen men kan inte använda dem förrän hon förvandlats (T56). Förvandlingen ger henne
 * klan, generation och skapare, och 2 blod; disciplinerna låses upp först när någon förklarar vad hon har blivit (T57).
 */
import type { CharacterKind, Sheet } from "./sheet.ts";

/** Kan rollen spendera fripoäng eller erfarenhet på vampyrens egenskaper? Inte som människa. */
export function freebiesAllowed(kind: CharacterKind): boolean {
  return kind !== "mortal_pc";
}

export interface Embraced {
  sheet: Sheet;
  /** Disciplinerna är låsta tills effekten unlock_disciplines. */
  disciplinesLocked: true;
}

/** Rollformuläret efter förvandlingen: vampyr, med 2 blod i ådrorna och samma generation som skaparen plus ett. */
export function embrace(sheet: Sheet, generation: number): Embraced {
  return {
    sheet: { ...sheet, kind: "vampire", bloodCur: 2, generation, tempGeneration: undefined },
    disciplinesLocked: true,
  };
}
