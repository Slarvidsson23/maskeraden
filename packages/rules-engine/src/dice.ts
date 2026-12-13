/**
 * Tärningsmotorn (V20 s. 246–253), enligt regelmotorspecifikationen, avsnitt Tärningsmotorn.
 */
import type { Rng } from "./rng.ts";

export type RollResult = "success" | "failure" | "botch";

export type Degree = "none" | "marginal" | "moderate" | "complete" | "exceptional" | "phenomenal";

export interface RollInput {
  /** Pott före sårstraff och tärningsmodifierare. */
  pool: number;
  /** Svårighet före modifierare. */
  difficulty: number;
  /** Tillämplig specialitet: varje 10 ger två framgångar. */
  specialty?: boolean;
  /** Vilja deklarerad före slaget: en framgång som ettor inte tar bort. */
  willpower?: boolean;
  /** Antal tärningar som dras bort för sår. */
  woundPenalty?: number;
  /** Tärningsmodifierare (+/−). */
  diceModifiers?: readonly number[];
  /** Svårighetsmodifierare (+/−). */
  difficultyModifiers?: readonly number[];
  /** Övriga automatiska framgångar, till exempel från en kraft. */
  autoSuccesses?: number;
}

export interface Roll {
  dice: number[];
  pool: number;
  /** Svårighet efter modifierare och klampning till 2–10. */
  difficulty: number;
  /** Framgångar som krävs utöver den första, när svårigheten var över 10. */
  extraRequired: number;
  successes: number;
  ones: number;
  /** Nettoframgångar från tärningarna (aldrig negativt). */
  net: number;
  /** Framgångar som ettor inte tar bort (Vilja, automatiska). */
  guaranteed: number;
  /** Slutligt antal framgångar. */
  total: number;
  result: RollResult;
  degree: Degree;
}

const sum = (xs: readonly number[] | undefined) => (xs ?? []).reduce((a, b) => a + b, 0);

export function clampDifficulty(raw: number): { difficulty: number; extraRequired: number } {
  return { difficulty: Math.min(10, Math.max(2, raw)), extraRequired: Math.max(0, raw - 10) };
}

export function effectivePool(input: RollInput): number {
  return Math.max(0, input.pool - (input.woundPenalty ?? 0) + sum(input.diceModifiers));
}

export function degreeOf(total: number): Degree {
  if (total <= 0) return "none";
  if (total === 1) return "marginal";
  if (total === 2) return "moderate";
  if (total === 3) return "complete";
  if (total === 4) return "exceptional";
  return "phenomenal";
}

/** Utvärderar redan slagna tärningar. Används av roll() och av tester med kända tärningar. */
export function evaluate(dice: readonly number[], input: RollInput): Roll {
  const rawDifficulty = input.difficulty + sum(input.difficultyModifiers);
  const { difficulty, extraRequired } = clampDifficulty(rawDifficulty);
  const specialty = input.specialty ?? false;

  let successes = 0;
  let ones = 0;
  let anySuccessDie = false;
  for (const d of dice) {
    if (d >= difficulty) {
      successes += specialty && d === 10 ? 2 : 1;
      anySuccessDie = true;
    }
    if (d === 1) ones += 1;
  }

  let net = successes - ones;
  let result: RollResult | undefined;
  if (net <= 0) {
    result = anySuccessDie || ones === 0 ? "failure" : "botch";
    net = 0;
  }
  const guaranteed = (input.willpower ? 1 : 0) + (input.autoSuccesses ?? 0);
  const total = Math.max(0, net + guaranteed - extraRequired);
  if (result === "botch" && guaranteed > 0) result = total > 0 ? "success" : "failure";
  if (result === undefined) result = total > 0 ? "success" : "failure";
  if (result === "failure" && total > 0) result = "success";

  return {
    dice: [...dice],
    pool: dice.length,
    difficulty,
    extraRequired,
    successes,
    ones,
    net,
    guaranteed,
    total,
    result,
    degree: degreeOf(result === "success" ? total : 0),
  };
}

export function roll(input: RollInput, rng: Rng): Roll {
  const n = effectivePool(input);
  const dice: number[] = [];
  for (let i = 0; i < n; i++) dice.push(rng.d10());
  return evaluate(dice, input);
}

/**
 * Exakt sannolikhet för utfallen, utan att slå. Används av förhandsvisningen på handlingskortet.
 * Räknas med dynamisk programmering över tärningarna.
 */
export function chance(input: RollInput): { success: number; failure: number; botch: number } {
  const n = effectivePool(input);
  const { difficulty, extraRequired } = clampDifficulty(input.difficulty + sum(input.difficultyModifiers));
  const specialty = input.specialty ?? false;
  const guaranteed = (input.willpower ? 1 : 0) + (input.autoSuccesses ?? 0);

  // Tillstånd: (framgångar, ettor, någon framgångstärning) -> sannolikhet
  type Key = string;
  let dist = new Map<Key, number>([["0,0,0", 1]]);
  const pOne = 0.1;
  const pTen = specialty && difficulty <= 10 ? 0.1 : 0;
  const pHit = (11 - difficulty) / 10 - pTen; // träff som ger 1 framgång
  const pBlank = 1 - pOne - pHit - pTen; // varken etta eller träff
  for (let i = 0; i < n; i++) {
    const next = new Map<Key, number>();
    for (const [k, p] of dist) {
      const [s, o, a] = k.split(",").map(Number) as [number, number, number];
      const add = (key: Key, q: number) => q > 0 && next.set(key, (next.get(key) ?? 0) + p * q);
      add(`${s},${o + 1},${a}`, pOne);
      add(`${s + 1},${o},1`, pHit);
      add(`${s + 2},${o},1`, pTen);
      add(`${s},${o},${a}`, pBlank);
    }
    dist = next;
  }
  let success = 0;
  let botch = 0;
  for (const [k, p] of dist) {
    const [s, o, a] = k.split(",").map(Number) as [number, number, number];
    let net = s - o;
    let isBotch = false;
    if (net <= 0) {
      isBotch = !(a || o === 0);
      net = 0;
    }
    const total = net + guaranteed - extraRequired;
    if (total > 0) success += p;
    else if (isBotch && guaranteed === 0) botch += p;
  }
  return { success, botch, failure: Math.max(0, 1 - success - botch) };
}

/**
 * Ord för chansen att nå det kortsiktiga målet, samma i stories och på handlingskorten.
 * Små under 30 %, Rimliga från 30 till under 70 %, Goda från 70 %. Procent visas bara i hover.
 */
export function chanceLabel(p: number): "Små" | "Rimliga" | "Goda" {
  if (p < 0.3) return "Små";
  if (p < 0.7) return "Rimliga";
  return "Goda";
}

/* Förlängda slag (G5, V20 s. 249). Spelaren slår samma pott flera gånger och samlar framgångar mot ett mål.
   En botch gör att allt som samlats försvinner och att handlingen misslyckas (T48). Automatiska framgångar, till
   exempel Potence på ett styrkeslag, läggs till i varje slag (T49). */

export interface ExtendedInput extends RollInput {
  /** Framgångar som krävs sammanlagt. */
  target: number;
  /** Högsta antal slag innan tiden är ute. */
  maxRolls: number;
}

export interface ExtendedRoll {
  rolls: Roll[];
  /** Samlade framgångar. Noll efter en botch. */
  successes: number;
  result: RollResult;
}

export function extendedRoll(input: ExtendedInput, rng: Rng): ExtendedRoll {
  const rolls: Roll[] = [];
  let successes = 0;
  for (let i = 0; i < input.maxRolls; i++) {
    const r = roll(input, rng);
    rolls.push(r);
    if (r.result === "botch") return { rolls, successes: 0, result: "botch" };
    successes += r.total;
    if (successes >= input.target) return { rolls, successes, result: "success" };
  }
  return { rolls, successes, result: "failure" };
}

/**
 * Sannolikheten att nå målet inom antalet slag, och att botcha på vägen. Räknas exakt över fördelningen för ett slag
 * (framgångar eller botch), med dynamisk programmering över slagen.
 */
export function extendedChance(input: ExtendedInput): { success: number; botch: number; failure: number } {
  const one = singleRollDistribution(input);
  let dist = new Map<number, number>([[0, 1]]);
  let success = 0;
  let botch = 0;
  for (let i = 0; i < input.maxRolls; i++) {
    const next = new Map<number, number>();
    for (const [have, p] of dist) {
      botch += p * one.botch;
      for (const [got, q] of one.totals) {
        const sum = have + got;
        if (sum >= input.target) success += p * q;
        else next.set(sum, (next.get(sum) ?? 0) + p * q);
      }
    }
    dist = next;
  }
  return { success, botch, failure: Math.max(0, 1 - success - botch) };
}

/** Fördelningen för ett enda slag: sannolikhet per antal framgångar (utan botch), och för botch. */
function singleRollDistribution(input: RollInput): { totals: Map<number, number>; botch: number } {
  const n = effectivePool(input);
  const { difficulty, extraRequired } = clampDifficulty(input.difficulty + sum(input.difficultyModifiers));
  const pTen = input.specialty && difficulty <= 10 ? 0.1 : 0;
  const pHit = (11 - difficulty) / 10 - pTen;
  const pOne = 0.1;
  const pBlank = 1 - pOne - pHit - pTen;
  const guaranteed = (input.willpower ? 1 : 0) + (input.autoSuccesses ?? 0);
  let dist = new Map<string, number>([["0,0,0", 1]]);
  for (let i = 0; i < n; i++) {
    const next = new Map<string, number>();
    for (const [k, p] of dist) {
      const [s, o, a] = k.split(",").map(Number) as [number, number, number];
      const add = (key: string, q: number) => q > 0 && next.set(key, (next.get(key) ?? 0) + p * q);
      add(`${s},${o + 1},${a}`, pOne);
      add(`${s + 1},${o},1`, pHit);
      add(`${s + 2},${o},1`, pTen);
      add(`${s},${o},${a}`, pBlank);
    }
    dist = next;
  }
  const totals = new Map<number, number>();
  let botch = 0;
  for (const [k, p] of dist) {
    const [s, o, a] = k.split(",").map(Number) as [number, number, number];
    let net = s - o;
    if (net <= 0) {
      if (!(a || o === 0) && guaranteed === 0) {
        botch += p;
        continue;
      }
      net = 0;
    }
    const total = Math.max(0, net + guaranteed - extraRequired);
    totals.set(total, (totals.get(total) ?? 0) + p);
  }
  return { totals, botch };
}
