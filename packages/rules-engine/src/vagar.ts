/**
 * Vägar (G5, V20 s. 268–277): moral som data. Humanity är en Väg bland andra, med Samvete och Självbehärskning.
 * Andra Vägar har egna dygder (Övertygelse och Instinkt) och en egen syndastege, och samvetsslaget görs med Vägens
 * första dygd mot Vägens stege (T61). Del I använder bara Humanity; del II låter rollen dras mot en Väg i Svarta
 * klostret.
 */
import { roll, type Roll } from "./dice.ts";
import type { Rng } from "./rng.ts";

export type PathVirtue = "conscience" | "conviction" | "self_control" | "instinct";

export interface MoralityPath {
  id: string;
  name: string;
  /** Dygden som prövas efter en synd, och den som håller tillbaka Odjuret. */
  virtues: readonly [PathVirtue, PathVirtue];
  /** Syndastegen: vad som är en synd på varje nivå 10–1. */
  sins: Readonly<Record<number, string>>;
  /** Bara för bifigurer (Infernalismens Väg). */
  npcOnly?: boolean;
}

export const PATHS: Readonly<Record<string, MoralityPath>> = {
  humanity: {
    id: "humanity",
    name: "Mänskligheten",
    virtues: ["conscience", "self_control"],
    sins: {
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
    },
  },
  caine: {
    id: "caine",
    name: "Kains Väg",
    virtues: ["conviction", "instinct"],
    sins: {
      10: "Att inte studera Kains lära varje natt",
      9: "Att inte pröva andra vampyrer",
      8: "Att vägra dricka när tillfälle ges",
      7: "Att glömma sig i frenesi",
      6: "Att visa människor medlidande",
      5: "Att inte ta tillvara en annans visdom",
      4: "Att hindra en annans uppvaknande",
      3: "Att tjäna dödliga",
      2: "Att låta sig styras av Odjuret",
      1: "Att förneka sin natur",
    },
  },
  night: {
    id: "night",
    name: "Nattens Väg",
    virtues: ["conviction", "instinct"],
    sins: {
      10: "Att döda utan att det tjänar skräcken",
      9: "Att göra gott",
      8: "Att be om förlåtelse",
      7: "Att hjälpa en annan vampyr",
      6: "Att döda i hetta i stället för med avsikt",
      5: "Att sätta sig själv före Vägen",
      4: "Att visa medlidande",
      3: "Att låta en möjlighet att skrämma gå förbi",
      2: "Att hjälpa någon utan att det tjänar mörkret",
      1: "Att ångra sig",
    },
  },
  infernalism: {
    id: "infernalism",
    name: "Infernalismens Väg",
    virtues: ["conviction", "instinct"],
    sins: { 1: "Att svika sin herre" },
    npcOnly: true,
  },
};

export interface PathCheckResult {
  roll: Roll;
  result: "held" | "lost" | "broken";
  /** Dygden som prövades. */
  virtue: PathVirtue;
}

/** Prövas synden alls? Som för Humanity: när rollens värde på Vägen är lika med eller över syndens nivå. */
export function pathSinReaches(level: number, rating: number): boolean {
  return rating >= level;
}

/** Samvetsslaget på en Väg: Vägens första dygd mot svårighet 8. Botch tar också en punkt av dygden. */
export function pathCheck(
  path: MoralityPath,
  virtues: Partial<Record<PathVirtue, number>>,
  rng: Rng,
): PathCheckResult {
  const virtue = path.virtues[0];
  const r = roll({ pool: Math.max(1, virtues[virtue] ?? 1), difficulty: 8 }, rng);
  return {
    roll: r,
    virtue,
    result: r.result === "success" ? "held" : r.result === "botch" ? "broken" : "lost",
  };
}
