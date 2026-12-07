/**
 * Tjänare och ghouls (steg 8). En tjänare är en människa som arbetar för rollen för pengar eller lojalitet. En ghoul
 * har druckit hennes blod och är bunden till henne, och behöver blod minst en gång i veckan. En ghoul kan vara
 * godkänd av hovet, eller hållas i hemlighet. Uppdragen verkställs medan rollen vilar.
 */
import { roll, type Roll } from "./dice.ts";
import type { Rng } from "./rng.ts";

export type RetainerTask = "spana" | "tjana" | "vakta" | "blod";
export type RetainerKind = "servant" | "ghoul";

export const RETAINER_TASKS: Readonly<
  Record<RetainerTask, { label: string; text: string; ghoulOnly?: boolean }>
> = {
  spana: { label: "Spana", text: "Ta reda på något om någon du har mött." },
  tjana: { label: "Tjäna pengar", text: "Ett nattarbete, eller en affär vid sidan av. Ger kapital." },
  vakta: { label: "Vakta", text: "Hålla undan den som vill dig illa medan du sover." },
  blod: { label: "Skaffa blod", text: "Hämta blod åt dig till nästa natt.", ghoulOnly: true },
};

/** Högst så många tjänare och ghouls på en gång. */
export const RETAINER_MAX = 3;
/** En ghoul som inte har fått blod på så många nätter tappar i lojalitet. */
export const GHOUL_HUNGER_NIGHTS = 7;

export interface RetainerState {
  kind: RetainerKind;
  /** Färdighet i uppgiften, 1–5. */
  skill: number;
  /** Lojalitet, 0–5. */
  loyalty: number;
  /** Nätter sedan en ghoul senast fick blod. */
  unfedNights?: number;
  /** Ghoul som hovet inte vet om. */
  secret?: boolean;
}

export interface RetainerOutcome {
  roll: Roll;
  success: boolean;
  /** Ändring i lojalitet efter natten. */
  loyalty: number;
  /** Tjänaren lämnar rollen. */
  lost: boolean;
  /** En hemlig ghoul syntes, och sheriffen fick veta. */
  noticed: boolean;
}

/**
 * En natts arbete. Färdigheten slås mot 6, mot 7 för den som har låg lojalitet. En ghoul som har gått för länge utan
 * blod tappar lojalitet, och den som når noll går. En hemlig ghoul syns för hovet efter en botch, eller på en etta
 * på en extra tärning.
 */
export function retainerNight(r: RetainerState, rng: Rng): RetainerOutcome {
  const difficulty = r.loyalty <= 1 ? 7 : 6;
  const out = roll({ pool: Math.max(1, r.skill), difficulty }, rng);
  let loyalty = 0;
  if (r.kind === "ghoul" && (r.unfedNights ?? 0) > GHOUL_HUNGER_NIGHTS) loyalty -= 1;
  if (out.result === "botch") loyalty -= 1;
  const lost = r.loyalty + loyalty <= 0;
  const noticed = !!r.secret && r.kind === "ghoul" && (out.result === "botch" || rng.d10() === 1);
  return { roll: out, success: out.result === "success", loyalty, lost, noticed };
}
