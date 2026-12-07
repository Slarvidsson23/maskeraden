/**
 * Natten som ork, som orken i Förvaltningen. I en egen stad är natten inte alltid sex timmar: den som vaknar mätt och
 * med Viljan i behåll orkar mer, den som vaknar hungrig eller tom på Vilja orkar mindre. Databasens night_budget
 * räknar på samma sätt (pgTAP 41 prövar att de stämmer).
 */
export const NIGHT_BASE = 6;

export function nightBudget(s: {
  blood: number;
  bloodMax: number;
  willpower: number;
  willpowerPerm: number;
}): number {
  let h = NIGHT_BASE;
  // Hungern gnager: den som vaknar med två blod eller mindre orkar en timme mindre.
  if (s.blood <= 2) h -= 1;
  // Utan Vilja går allt tyngre.
  if (s.willpower <= 0) h -= 1;
  // Mätt och hel: en timme till.
  if (s.blood >= s.bloodMax - 1 && s.willpower >= s.willpowerPerm) h += 1;
  return h;
}
