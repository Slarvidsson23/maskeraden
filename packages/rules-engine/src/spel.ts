/**
 * De två spelen och vad som hör till vilket (designgenomgången 14 december).
 *
 * Krönikans epok avgör spelet: nutid är Vinterhamn, äldre epoker är Giovannikrönikan. Samma regel står i databasen
 * (game_of) och i webbappen.
 *
 * Funktionerna delas i tre slag:
 * - Gemensamma: det som gör båda spelen bättre och inte bär något av det andra spelets innehåll. Valens följder,
 *   tärningarna, det inre livet, Mänsklighetens ljus, platsens ruta och läsningar av personer. Varje spel har sitt
 *   eget innehåll för dem (scenlagret i paketet content).
 * - Vinterhamns egna: staden och kartan, hovet och ställningen där, nattens timmar, Maskeraden i staden,
 *   personakterna och att börja om.
 * - Giovannikrönikans egna: delarna och mellanspelen, kapitel i stället för datum, människan före förvandlingen och
 *   personregistret.
 *
 * En funktion som är avstängd för ett spel visas inte i appen, och servern lämnar inte ut dess data för det spelet.
 */

export type GameId = "vinterhamn" | "giovanni";

/** Spelet en epok hör till. Okänd eller saknad epok är Vinterhamn, som förut. */
export function gameOfEra(era: string | null | undefined): GameId {
  return (era ?? "nutid") === "nutid" ? "vinterhamn" : "giovanni";
}

export interface GameFeatures {
  // Gemensamma
  /** Kostnaden för ett val (blod, Vilja, Mänsklighet, bindande) står på valet innan det väljs. */
  choiceCosts: boolean;
  /** Slaget visas som tärningar. */
  dice: boolean;
  /** De inre rösterna i scenens marginal. */
  innerLife: boolean;
  /** Mänskligheten som ljus i sidhuvudet och i marginalen. */
  humanityCandles: boolean;
  /** Platsens ruta i scenen, med det förmågorna visar. */
  placeNotes: boolean;
  /** Läsningar av personer med förmågor och färdigheter. */
  personReadings: boolean;
  // Vinterhamn
  /** Staden: kartan, områdena och platserna. */
  city: boolean;
  /** Hovet: ställning, åldersklass och kortet Din tid. */
  court: boolean;
  /** Nattens timmar i sidhuvudet. */
  nightClock: boolean;
  /** Maskeraden i staden i kompassen. */
  exposure: boolean;
  /** Personakterna i kontaktboken. */
  dossiers: boolean;
  /** Att börja om med samma rollperson. */
  restart: boolean;
  // Giovannikrönikan
  /** Delarna, deras tecken och mellanspelen. */
  parts: boolean;
  /** Kapitel i stället för datum i krönikan och dagboken. */
  chapters: boolean;
  /** En människa före förvandlingen. */
  mortalPrelude: boolean;
  /** Personregistret med beskrivningar som växer. */
  register: boolean;
}

const SHARED = {
  choiceCosts: true,
  dice: true,
  innerLife: true,
  humanityCandles: true,
  placeNotes: true,
  personReadings: true,
} as const;

export const GAME_FEATURES: Readonly<Record<GameId, Readonly<GameFeatures>>> = {
  vinterhamn: {
    ...SHARED,
    city: true,
    court: true,
    nightClock: true,
    exposure: true,
    dossiers: true,
    restart: true,
    parts: false,
    chapters: false,
    mortalPrelude: false,
    register: false,
  },
  giovanni: {
    ...SHARED,
    city: false,
    court: false,
    nightClock: false,
    exposure: false,
    dossiers: false,
    restart: false,
    parts: true,
    chapters: true,
    mortalPrelude: true,
    register: true,
  },
};

/** Funktionerna för en epoks spel. */
export function featuresOfEra(era: string | null | undefined): Readonly<GameFeatures> {
  return GAME_FEATURES[gameOfEra(era)];
}

/** Ord som skiljer sig mellan spelen, där samma vy finns i båda. */
export const GAME_WORDS: Readonly<
  Record<GameId, { brand: string; scene: string; tonight: string; places: string }>
> = {
  vinterhamn: {
    brand: "Vinterhamn",
    scene: "Staden",
    tonight: "I staden i natt",
    places: "Staden: kartan över Vinterhamn",
  },
  giovanni: {
    brand: "Giovannikrönikan",
    scene: "Scenen",
    tonight: "Krönikan i natt",
    places: "Platserna du känner till",
  },
};
