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
