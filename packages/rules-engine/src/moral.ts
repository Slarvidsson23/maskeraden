/**
 * Moraliska följder av det som faktiskt hände (M2 efter granskningen). Samma handling ska ge samma bedömning i en
 * berättelse och i en jakt. Här klassas jaktens verkställda utfall efter V20:s moralhierarki (s. 309–314):
 *
 * - ett offer som dog: nivå 4, ett dödande i hetta, och löftet att aldrig döda bryts;
 * - ett offer som hamnade på sjukhus: nivå 8, skada på en annan människa;
 * - ett försvagat eller oskatt offer, eller ingen måltid: ingen synd.
 *
 * Samvetet prövas mot 8 utan Vilja när nivån når rollens Humanity. Ett löfte bryts oavsett Humanity.
 */
import type { Rng } from "./rng.ts";
import { conscienceCheck, sinReaches, transformationLine, type ConscienceResult } from "./manniskan.ts";
import type { Effect } from "./story.ts";

export type VesselOutcome = "fine" | "weak" | "hospital" | "dead" | "none";

export const HUNT_SINS: Readonly<
  Partial<Record<VesselOutcome, { level: number; act: string; breaks?: string }>>
> = {
  dead: { level: 4, act: "Drack tills människan dog", breaks: "doda" },
  hospital: { level: 8, act: "Drack så mycket att människan hamnade på sjukhus" },
};

export function huntConsequences(
  vessel: VesselOutcome,
  who: { humanity: number; conscience: number; vows?: readonly string[]; tieName?: string | null },
  rng: Rng,
): { effects: Effect[]; conscience: ConscienceResult | null } {
  const sin = HUNT_SINS[vessel];
  if (!sin) return { effects: [], conscience: null };
  const effects: Effect[] = [];
  let conscience: ConscienceResult | null = null;
  if (sinReaches(sin.level, who.humanity)) {
    conscience = conscienceCheck(who.conscience, rng);
    if (conscience.result !== "held")
      effects.push({
        type: "humanity",
        amount: -1,
        ...(conscience.result === "broken" ? { conscience: -1 } : {}),
        reason: sin.act,
      });
  }
  if (sin.breaks && (who.vows ?? []).includes(sin.breaks))
    effects.push({
      type: "vow",
      vow: sin.breaks,
      line: transformationLine(sin.breaks, sin.act, who.tieName ?? null),
    });
  return { effects, conscience };
}
