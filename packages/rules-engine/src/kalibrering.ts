/**
 * Kalibrering av klan genom en förberättelse (G4, beslut 13 december). Som i Säsong noll spelar rollen en kort tid
 * som människa innan inbjudan. Varje svar ger poäng till de klaner som passar det, och stånd och livet innan sätts av
 * svaren. Klanen med flest poäng bland de öppna föreslås; spelaren bekräftar eller byter.
 */
import type { ClanId } from "./catalog.ts";
import type { Estate } from "./epok.ts";

export interface CalibrationOption {
  id: string;
  label: string;
  /** Poäng per klan. */
  clans: Partial<Record<ClanId, number>>;
  /** Svaret avgör rollens stånd. */
  estate?: Estate;
  /** En flagga som berättelsen kan läsa senare (livet innan). */
  flag?: string;
}

export interface CalibrationQuestion {
  id: string;
  text: string;
  options: readonly CalibrationOption[];
}

export interface CalibrationResult {
  done: boolean;
  error?: string;
  /** Föreslagen klan bland de öppna. */
  clan: ClanId | null;
  scores: Partial<Record<ClanId, number>>;
  estate: Estate | null;
  flags: string[];
}

/** Räkna fram förslaget ur svaren, ett per fråga i ordning. Oavgjort: den som kommer först i `open`. */
export function calibrate(
  questions: readonly CalibrationQuestion[],
  answers: readonly string[],
  open: readonly ClanId[],
): CalibrationResult {
  const scores: Partial<Record<ClanId, number>> = {};
  const flags: string[] = [];
  let estate: Estate | null = null;
  if (answers.length !== questions.length)
    return { done: false, error: "Svara på alla frågor.", clan: null, scores, estate, flags };
  for (const [i, q] of questions.entries()) {
    const o = q.options.find((x) => x.id === answers[i]);
    if (!o) return { done: false, error: `Okänt svar på ${q.id}.`, clan: null, scores, estate, flags };
    for (const [c, n] of Object.entries(o.clans) as [ClanId, number][]) scores[c] = (scores[c] ?? 0) + n;
    if (o.estate) estate = o.estate;
    if (o.flag) flags.push(o.flag);
  }
  let clan: ClanId | null = null;
  for (const c of open) if (clan === null || (scores[c] ?? 0) > (scores[clan] ?? 0)) clan = c;
  return { done: true, clan, scores, estate, flags };
}
