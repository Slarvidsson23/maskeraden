/**
 * Scenens lager per spel (designgenomgången 14 december). Platsens ruta, scenens egna röster och läsningar av
 * personer är gemensamma funktioner, men innehållet hör till ett spel. Servern hämtar lagret för rollens spel och
 * får aldrig det andra spelets innehåll: en berättelse i Vinterhamn kan inte visa en plats eller en person ur
 * Giovannikrönikan, och tvärtom.
 */
import type { Condition, GameId, Story } from "../../rules-engine/src/index.ts";
import { lasningarFor, platsNote, PLATSER, rosterFor } from "./giovanni/scenlager.ts";
import { tidFor } from "./giovanni/tider.ts";
import { STORY_PLACE } from "./stories.ts";
import { VINTERHAMN_PLATSER } from "./vinterhamn/scenlager.ts";

export interface PlaceNoteData {
  namn: string;
  text: string;
  lasningar: { namn: string; text: string }[];
}

export interface SceneLayers {
  game: GameId;
  /** Platsens ruta för berättelsen, eller null. */
  place(
    story: Pick<Story, "id" | "place">,
    meets: (c: Condition) => boolean,
    trait: (ref: string) => number,
  ): PlaceNoteData | null;
  /** Scenens egna röster, eller null när spelet använder det inre livets allmänna röster. */
  voices(
    storyId: string,
    nodeId: string,
    mortal: boolean,
    meets: (c: Condition) => boolean,
  ): { name: string; line: string }[] | null;
  /** Läsningar av en person i spelets personregister. */
  readings(name: string, trait: (ref: string) => number): { namn: string; text: string }[];
}

const GIOVANNI: SceneLayers = {
  game: "giovanni",
  place: (story, meets, trait) => (tidFor(story.id) ? platsNote(PLATSER[story.id], meets, trait) : null),
  voices: (storyId, nodeId, mortal, meets) =>
    tidFor(storyId) ? rosterFor(storyId, nodeId, mortal, meets) : null,
  readings: lasningarFor,
};

const VINTERHAMN: SceneLayers = {
  game: "vinterhamn",
  place: (story, meets, trait) => {
    if (tidFor(story.id)) return null;
    const slug = story.place ?? STORY_PLACE[story.id];
    return slug ? platsNote(VINTERHAMN_PLATSER[slug], meets, trait) : null;
  },
  voices: () => null,
  readings: () => [],
};

export function sceneLayers(game: GameId): SceneLayers {
  return game === "giovanni" ? GIOVANNI : VINTERHAMN;
}
