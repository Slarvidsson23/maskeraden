/**
 * Diableri (G5, V20 s. 285). Den som dricker en annan vampyrs själ sjunker en generation om offret hade lägre
 * generation, prövas av samvetet och får svarta ådror i auran (T52). I Maelströmmen i del I kan rollen försöka dricka
 * av Cappadocius: varje blodpoäng kräver ett Humanity-slag, och ett misslyckat slag tar henne (T53).
 */
import { roll, type Roll } from "./dice.ts";
import type { Rng } from "./rng.ts";

export interface DiablerieResult {
  /** Generationen efter diableriet. */
  generation: number;
  /** Ett samvetsslag följer alltid (synd på nivå 1 för den som har Humanity). */
  conscienceCheck: true;
  /** Svarta ådror i auran, synliga för Auspex, i ett år per generation offret hade under henne. */
  auraYears: number;
}

export function diablerie(diablerist: number, victim: number): DiablerieResult {
  const lower = victim < diablerist;
  return {
    generation: lower ? diablerist - 1 : diablerist,
    conscienceCheck: true,
    auraYears: Math.max(1, diablerist - victim),
  };
}

export interface ElderDrinkResult {
  rolls: Roll[];
  /** Blodpoäng hon fick i sig innan ett slag misslyckades, eller alla. */
  drunk: number;
  /** Tog den äldres blod henne (ett misslyckat Humanity-slag)? */
  overwhelmed: boolean;
}

/**
 * Att dricka av en mycket gammal vampyr i Maelströmmen: ett Humanity-slag (svårighet 8) per blodpoäng. Ett
 * misslyckat eller botchat slag avbryter och tar henne.
 */
export function drinkFromElder(points: number, humanity: number, rng: Rng): ElderDrinkResult {
  const rolls: Roll[] = [];
  for (let i = 0; i < points; i++) {
    const r = roll({ pool: Math.max(1, humanity), difficulty: 8 }, rng);
    rolls.push(r);
    if (r.result !== "success") return { rolls, drunk: i, overwhelmed: true };
  }
  return { rolls, drunk: points, overwhelmed: false };
}
