/**
 * Verksamheterna: avkastning, uttagsnivå och kunskap om ägare. Samma tal som settle_businesses och
 * business_acquire i databasen.
 */
import { type AssetKind, ASSETS } from "./economy.ts";

export const EXTRACTION_LEVELS = ["varsamt", "normalt", "hart", "utsugning"] as const;
export type ExtractionLevel = (typeof EXTRACTION_LEVELS)[number];

export interface Extraction {
  label: string;
  text: string;
  /** Avkastningen gånger detta. */
  factor: number;
  /** Lojaliteten hos människan som driver verksamheten, per kapitel. */
  loyalty: number;
  /** Synligheten, per kapitel. */
  visibility: number;
  /** Att välja nivån är en synd på den här nivån. */
  sin?: { level: number; act: string };
}

export const EXTRACTION: Readonly<Record<ExtractionLevel, Extraction>> = {
  varsamt: {
    label: "Varsamt",
    text: "Halva avkastningen. Människorna märker att någon bryr sig, och pratet tystnar.",
    factor: 0.5,
    loyalty: 1,
    visibility: -1,
  },
  normalt: {
    label: "Normalt",
    text: "Full avkastning. Ingen märker något.",
    factor: 1,
    loyalty: 0,
    visibility: 0,
  },
  hart: {
    label: "Hårt",
    text: "En och en halv gång så mycket. Människorna börjar fråga, och lojaliteten sjunker.",
    factor: 1.5,
    loyalty: -1,
    visibility: 1,
    sin: { level: 9, act: "Att pressa människor för egen vinning" },
  },
  utsugning: {
    label: "Utsugning",
    text: "Dubbelt så mycket. Efter två kapitel i rad går något sönder och verksamheten krymper.",
    factor: 2,
    loyalty: -2,
    visibility: 2,
    sin: { level: 7, act: "Att suga ut människor som litar på en" },
  },
};

export const isExtraction = (v: unknown): v is ExtractionLevel =>
  typeof v === "string" && (EXTRACTION_LEVELS as readonly string[]).includes(v);

/** Kunskap om vem som står bakom en verksamhet. */
export const KNOWLEDGE = { 1: "Anar", 2: "Misstänker", 3: "Vet" } as const;

/** Vid den här synligheten och mer blir det rykten vid nattbytet. Vid 5 nämns ett namn. */
export const RUMOR_VISIBILITY = 3;
export const NAMED_VISIBILITY = 5;

/** Priset för att köpa in sig i en verksamhet som ingen äger: 5 K per nivå, i hundradelar. */
export const businessPrice = (level: number) => level * 500;

/** Hur många verksamheter en rollperson hinner hålla: 1 + Resources. */
export const businessLimit = (resources: number) => 1 + Math.min(5, Math.max(0, resources));

/**
 * Avkastningen för ett kapitel, i hundradelar. Rätt klan räknas som en nivå mer. En människa som har slutat bry
 * sig (lojalitet 0) ger hälften. Ingen tionde: fursten vet inte om verksamheten.
 */
export function businessYield(
  kind: AssetKind,
  level: number,
  extraction: ExtractionLevel,
  clanFit: boolean,
  loyalty: number,
) {
  const a = ASSETS[kind];
  const lvl = level + (clanFit ? 1 : 0);
  const factor = EXTRACTION[extraction].factor * (loyalty <= 0 ? 0.5 : 1);
  const c = (x: number) => Math.round(x * 100 * lvl * factor);
  return { capital: c(a.capital), influence: c(a.influence), sphere: a.sphere, intel: c(a.intel) };
}

// =====================================================================
// Rörelserna som strategispel: uppmärksamhet, kedjor, skötsel och utmaningar.
// Samma tal som empire_pressure, settle_empire och resolve_business_challenges i databasen.
// =====================================================================

/** Uppmärksamheten går från 0 till 10. Staden glömmer 3 per kapitel. */
export const HEAT_MAX = 10;
export const HEAT_COOLING = 3;

/** Trösklarna. Varje tröskel gäller också allt under den. */
export const HEAT_THRESHOLDS = [
  { at: 3, key: "pratas", label: "Det pratas", text: "Den mest synliga verksamheten blir ännu synligare." },
  { at: 5, key: "rival", label: "Någon rör sig", text: "En rival utmanar den mest synliga verksamheten." },
  {
    at: 7,
    key: "hovet",
    label: "Hovet vill veta",
    text: "Fursten tar en fjärdedel av kapitalet från Rörelserna.",
  },
  { at: 9, key: "maskeraden", label: "Maskeraden", text: "Den hårdast pressade verksamheten går sönder." },
] as const;
export type HeatThreshold = (typeof HEAT_THRESHOLDS)[number]["key"];

export const heatThresholds = (heat: number): HeatThreshold[] =>
  HEAT_THRESHOLDS.filter((t) => heat >= t.at).map((t) => t.key);

/** Verksamheter som hör ihop. Båda räknas en nivå högre i avkastning, men kedjan syns. */
export const CHAINS = [
  { key: "smuggelvagen", label: "Smuggelvägen", kinds: ["harbour", "crime"] },
  { key: "lasten", label: "Lasten", kinds: ["industry", "harbour"] },
  { key: "kreditlinjen", label: "Kreditlinjen", kinds: ["bank", "city_hall"] },
  { key: "ogat", label: "Ögat som blundar", kinds: ["police", "crime"] },
  { key: "ordningen", label: "Ordningen", kinds: ["police", "city_hall"] },
  { key: "rampljuset", label: "Rampljuset", kinds: ["media", "nightlife"] },
  { key: "kvarteret", label: "Kvarteret", kinds: ["residential", "mall"] },
  { key: "remissen", label: "Remissen", kinds: ["hospital", "university"] },
] as const satisfies readonly { key: string; label: string; kinds: readonly [AssetKind, AssetKind] }[];

export interface Holding {
  kind: AssetKind;
  level: number;
  extraction: ExtractionLevel;
  area: string;
}

/** Kedjorna som en samling verksamheter bildar. */
export function activeChains(holdings: readonly Pick<Holding, "kind">[]) {
  const kinds = new Set(holdings.map((h) => h.kind));
  return CHAINS.filter((c) => kinds.has(c.kinds[0]) && kinds.has(c.kinds[1]));
}

/** Gör kinden del av en aktiv kedja? Då räknas den en nivå högre. */
export const inChain = (kind: AssetKind, holdings: readonly Pick<Holding, "kind">[]) =>
  activeChains(holdings).some((c) => (c.kinds as readonly string[]).includes(kind));

const levelWeight = (level: number) => (level >= 5 ? 3 : level >= 3 ? 2 : 1);
const extractionWeight: Record<ExtractionLevel, number> = { varsamt: -1, normalt: 0, hart: 1, utsugning: 2 };

/** Trycket från allt en rollperson håller, ett kapitel. Uppdelat så att spelaren kan se varför. */
export function empirePressure(holdings: readonly Holding[]) {
  const holdingsPart = holdings.reduce(
    (s, h) => s + Math.max(0, levelWeight(h.level) + extractionWeight[h.extraction]),
    0,
  );
  const perArea = new Map<string, number>();
  for (const h of holdings) perArea.set(h.area, (perArea.get(h.area) ?? 0) + 1);
  const concentration = [...perArea.values()].reduce((s, n) => s + Math.max(0, n - 1), 0);
  const chains = activeChains(holdings).length;
  return { holdings: holdingsPart, concentration, chains, total: holdingsPart + concentration + chains };
}

/** Uppmärksamheten efter ett kapitelskifte. */
export const nextHeat = (heat: number, pressure: number) =>
  Math.max(0, Math.min(HEAT_MAX, heat + pressure - HEAT_COOLING));

/** Skötsel: vad det kostar, i hundradelar av K. */
export const tendCost = (level: number) => level * 100;
export const expandCost = (level: number) => (level + 1) * 800;
/** Att bygga ut kräver en människa som fortfarande bryr sig. */
export const EXPAND_MIN_LOYALTY = 3;

export const CHALLENGE_KINDS = [
  "uppkop",
  "svaltning",
  "smutskastning",
  "overbelastning",
  "forestandaren",
] as const;
export type ChallengeKind = (typeof CHALLENGE_KINDS)[number];
export const isChallengeKind = (v: unknown): v is ChallengeKind =>
  typeof v === "string" && (CHALLENGE_KINDS as readonly string[]).includes(v);

export const CHALLENGES: Readonly<
  Record<ChallengeKind, { label: string; currency: "capital" | "intel"; lost: string }>
> = {
  uppkop: { label: "Uppköp", currency: "capital", lost: "Verksamheten går fri." },
  svaltning: {
    label: "Svältning",
    currency: "capital",
    lost: "Ingen avkastning och inget blod det kapitlet.",
  },
  smutskastning: {
    label: "Smutskastning",
    currency: "intel",
    lost: "Synligheten +2, och angriparen får veta vem som äger.",
  },
  overbelastning: { label: "Överbelastning", currency: "intel", lost: "Nivån −1 och lojaliteten −2." },
  forestandaren: {
    label: "Ta föreståndaren",
    currency: "capital",
    lost: "Föreståndaren slutar bry sig om ägaren, och angriparen får veta vem det är.",
  },
};

/** Varje styrkepoäng kostar 3 K eller 3 underrättelser. Högst 5 poäng åt gången. */
export const CHALLENGE_POINT_COST = 300;
export const CHALLENGE_MAX_POINTS = 5;

/** En rival som rör sig vid tröskel 5. */
export const rivalStrength = (heat: number) => 1 + Math.floor(heat / 3);

/** Försvaret som en verksamhet har gratis. */
export function freeDefense(
  kind: ChallengeKind,
  b: { level: number; loyalty: number; extraction: ExtractionLevel },
) {
  let d = 0;
  if (b.loyalty >= 4) d += 1; // en lojal människa
  if (b.level >= 4) d += 1; // dödmansgreppet: bara ägaren vet hur den sköts
  if (b.extraction === "varsamt" && (kind === "svaltning" || kind === "overbelastning")) d += 1;
  return d;
}

/** Utan tärning: anfall mot försvar, och lika går till försvaret. */
export const challengeHolds = (attack: number, defense: number) => defense >= attack;
