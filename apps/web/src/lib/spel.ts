/**
 * Spelen på startsidan. Varje rollperson har sin egen krönika, och krönikans epok avgör vilket spel det är: nutid
 * är Vinterhamn, äldre epoker är Giovannikrönikan. Samma regel står i databasen (game_of).
 */
import { tidFor, tidText } from "@maskeraden/content";
import { type GameId, gameOfEra } from "@maskeraden/rules-engine";
import type { MyCharacter } from "./session.ts";

export type { GameId };

export interface GameInfo {
  id: GameId;
  title: string;
  tagline: string;
  text: string;
  /** Knappen för en ny spelomgång. */
  newLabel: string;
}

export const GAMES: readonly GameInfo[] = [
  {
    id: "vinterhamn",
    title: "Vinterhamn",
    tagline: "En hamnstad i nutid",
    text: "En ny vampyr kommer till en stad där hovet redan har bestämt sig om nästan allt. Sju nätter till hovet sammanträder.",
    newLabel: "Ny rollperson i Vinterhamn",
  },
  {
    id: "giovanni",
    title: "Giovannikrönikan",
    tagline: "En krönika i fyra delar, 1444–1999",
    text: "Du bjuds på middag i Karpaterna 1444 och blir middagen. Det du väljer följer med genom fem hundra år.",
    newLabel: "Ny spelomgång",
  },
];

/** Vilket spel rollpersonen hör till. */
export function gameOf(c: Pick<MyCharacter, "chronicle">): GameId {
  return gameOfEra(c.chronicle?.era);
}

/** Högst tre pågående spelomgångar per spel (samma gräns som create_character). */
export const ROUNDS_PER_GAME = 3;

const KEY = "maskeraden.rollperson";

/** Rollpersonen spelaren valde senast på startsidan, om den finns. */
export function rememberedCharacter(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function rememberCharacter(id: string | null): void {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    // Utan lagring väljer spelaren på startsidan varje gång.
  }
}

/**
 * Platsen och året i Giovannikrönikan: den pågående berättelsen, annars nästa låsta steg, annars epokens år
 * (feedbacken 13 december: "Eran och klockan förblir 1929").
 */
export function giovanniTime(
  currentId: string | null,
  stories: readonly { id: string; locked?: boolean; status: string }[],
  year: number,
): string {
  const next = stories.find(
    (s) => s.locked && (s.status === "paused" || s.status === "open" || s.status === "active"),
  );
  const t = tidFor(currentId) ?? tidFor(next?.id ?? null);
  return t ? tidText(t) : String(year);
}

/** Delen i krönikan för sidhuvudets tecken: den pågående berättelsens år, annars epokens. */
export function giovanniPart(currentId: string | null, year: number): 1 | 2 | 3 | 4 {
  const ar = tidFor(currentId)?.ar ?? year;
  return ar < 1600 ? 1 : ar < 1800 ? 2 : ar < 1900 ? 3 : 4;
}
