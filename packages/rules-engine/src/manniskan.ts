/**
 * Mänskligheten: syndahierarkin, samvetsslaget och de lägen som berättelserna läser. Regelmotorspecifikationen,
 * avsnittet Humanity och degeneration (V20 s. 309–314).
 *
 * - Ett val kan vara en synd med en nivå 10–1. Är rollens Humanity lika med eller högre än syndens nivå slås ett
 *   samvetsslag: Samvete mot svårighet 8, utan Vilja. Misslyckas det sjunker Humanity ett steg. Vid en botch
 *   sjunker även Samvete.
 * - En roll med lägre Humanity än syndens nivå märker inte synden. Den som har Humanity 5 prövas inte för en
 *   stöld (7). Det är också det som gör förfallet farligt.
 */
import { roll, type Roll } from "./dice.ts";
import type { Rng } from "./rng.ts";

export const SIN_LEVELS: Readonly<Record<number, string>> = {
  10: "Själviska tankar",
  9: "Mindre själviska handlingar",
  8: "Att skada någon",
  7: "Stöld och rån",
  6: "Oavsiktlig kränkning",
  5: "Avsiktlig förstörelse",
  4: "Kränkning i affekt",
  3: "Planerad kränkning",
  2: "Likgiltig kränkning",
  1: "Det mest avskyvärda",
};

/** Når synden rollens moraliska tröskel (Humanity lika med eller högre än nivån)? Då prövas samvetet. */
export function sinReaches(level: number, humanity: number): boolean {
  return humanity >= level;
}

export interface ConscienceResult {
  roll: Roll;
  /** held: Humanity står kvar. lost: −1 Humanity. broken: −1 Humanity och −1 Samvete. */
  result: "held" | "lost" | "broken";
}

/** Samvetsslaget efter en synd: Samvete mot svårighet 8. Vilja får inte användas. */
export function conscienceCheck(conscience: number, rng: Rng): ConscienceResult {
  const r = roll({ pool: Math.max(1, conscience), difficulty: 8 }, rng);
  return { roll: r, result: r.result === "success" ? "held" : r.result === "botch" ? "broken" : "lost" };
}

/** Hur mänskligheten känns, i spelets ord. Samma steg som tabellen i designen. */
export function humanityTier(humanity: number): { word: string; text: string } {
  if (humanity >= 8)
    return { word: "Ovanligt mänsklig", text: "Vissa dödliga litar på dig utan att veta varför." };
  if (humanity >= 6)
    return { word: "Fortfarande någon", text: "Du kan äta middag med dem du älskar, om du låtsas." };
  if (humanity === 5) return { word: "Kylig", text: "Människor känner ett obehag de inte kan förklara." };
  if (humanity >= 3)
    return { word: "Odjuret nära", text: "Jakten blir svårare. Det du älskar kräver mer av dig." };
  if (humanity >= 1)
    return { word: "Odjuret talar", text: "Vissa mänskliga val minns du inte längre hur man gör." };
  return { word: "Odjuret", text: "Det finns ingen kvar som väljer." };
}

/** Det rollen vill även när Kaj 4 är avgjort. */
export const AMBITIONS: Readonly<Record<string, { label: string; text: string }>> = {
  doman: { label: "En egen domän", text: "Ett område som är ditt, där du jagar och bestämmer." },
  upprattelse: { label: "Upprättelse från min sire", text: "Den som gjorde dig till det här ska se dig." },
  hovet: { label: "En plats vid hovet", text: "Ett ämbete, en röst, en plats nära fursten." },
  sanningen: { label: "Att få veta vem som gjorde mig", text: "Någon valde dig. Du vill veta varför." },
  skydda: {
    label: "Att skydda en människa",
    text: "Någon som fortfarande tror att du lever ska få fortsätta leva.",
  },
};

/** Vad det mänskliga bandet är för rollen. */
export const TIE_RELATIONS: Readonly<Record<string, string>> = {
  syster: "din syster",
  bror: "din bror",
  mor: "din mor",
  far: "din far",
  dotter: "din dotter",
  son: "din son",
  van: "din bästa vän",
  karlek: "din gamla kärlek",
  gudbarn: "ditt gudbarn",
};

export type TieState = "tryggt" | "oroligt" | "hotat" | "forlorat";

export const TIE_STATES: Readonly<Record<TieState, string>> = {
  tryggt: "Tryggt. Hen vet inget och saknar dig lagom.",
  oroligt: "Oroligt. Hen undrar var du är och varför du aldrig ses på dagen.",
  hotat: "Hotat. Någon i natten vet om hen.",
  forlorat: "Förlorat. Det som fanns mellan er finns inte längre.",
};

export interface Tie {
  name: string;
  relation: string;
  state: TieState;
  /** Någon i natten vet om människan (eget fält bredvid läget). */
  threat?: boolean;
}

/** Byter {band} mot bandets namn och {relation} mot vad hen är för rollen, i en berättelses text. */
export function personalize(text: string, tie: Tie | null | undefined): string {
  if (!text.includes("{")) return text;
  const name = tie?.name ?? "någon du älskar";
  const rel = tie ? (TIE_RELATIONS[tie.relation] ?? "någon du älskar") : "någon du älskar";
  return text.replaceAll("{band}", name).replaceAll("{relation}", rel);
}

/*
 * Löftena från första natten och förvandlingen (greppet från Förvaltningen): rollen säger vad hon aldrig skulle
 * göra. När hon har gjort det står båda meningarna i dagboken, bredvid varandra.
 */
/** Löften rollen ger första natten: det hon aldrig skulle göra. */
export const VOWS: Readonly<Record<string, string>> = {
  sovande: "Jag skulle aldrig dricka från någon som sover.",
  karlek: "Jag skulle aldrig böja viljan hos någon jag älskar.",
  ljuga: "Jag skulle aldrig ljuga för {band}.",
  minne: "Jag skulle aldrig ta något ur någons minne.",
  tomma: "Jag skulle aldrig lämna någon jag druckit av.",
  doda: "Jag skulle aldrig döda.",
};

/** Raden i dagboken när ett löfte bryts: det hon sa, och det hon gjorde. */
export function transformationLine(vow: string, act: string, tie: string | null): string {
  const said = (VOWS[vow] ?? "").replaceAll("{band}", tie ?? "någon du älskar");
  return `Första natten sa du: ”${said}” I natt: ${act.charAt(0).toLowerCase()}${act.slice(1)}.`;
}
