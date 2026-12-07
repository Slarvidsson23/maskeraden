/**
 * Prisboken för nattens tid (M0 efter granskningen). En källa för vad varje handling kostar, som spelservern drar och
 * webben visar. Regeln, som Björn bestämde 7 december 2026: att gå mellan platser, prata, läsa och använda telefonen
 * kostar ingenting. Att börja en berättelse kostar det som står på knappen, och att fortsätta en som redan är betald
 * kostar inget. Jakt tar en timme, också när rollen inte hittar något (V20 s. 259–260).
 */
export const TIME = {
  move: 0,
  talk: 0,
  phone: 0,
  read: 0,
  resume: 0,
  hunt: 1,
  wait: 1,
  askAround: 1,
  press: 1,
  sheriffAsk: 1,
  training: 2,
  shadow: 2,
} as const;

export type TimedAction = keyof typeof TIME;

/** Regeln i en mening, som Nadja, Lotsen och I natt säger den. */
export const TIME_RULE =
  "Att gå mellan platser, prata, läsa och använda telefonen kostar ingen tid. Att börja en berättelse kostar det som står på knappen, och att fortsätta en som du redan har börjat kostar inget. Jakt tar en timme, också när du inte hittar något.";

export function hoursWord(h: number): string {
  return h === 0 ? "ingen tid" : `${h} ${h === 1 ? "timme" : "timmar"}`;
}

/** Texten vid en knapp: "1 timme · 5 av 6 kvar", eller "Kostar ingen tid". */
export function costLine(h: number, left?: number | null, max?: number | null): string {
  if (h === 0) return "Kostar ingen tid";
  const base = hoursWord(h);
  return left == null ? base : `${base} · ${left} av ${max ?? left} kvar`;
}

/** Varför en handling inte går, med vad som går i stället. Null när den går. */
export function cannotAfford(h: number, left: number | null | undefined, what = "Det"): string | null {
  if (left == null || h <= left) return null;
  return left === 0
    ? `Du har använt nattens timmar. Du kan fortfarande prata, läsa och gå mellan platser. Gå till vila när du är klar.`
    : `Du har ${hoursWord(left)} kvar. ${what} kostar ${hoursWord(h)}.`;
}
