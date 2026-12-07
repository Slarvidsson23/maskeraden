/**
 * Strid i närstrid mellan två, enligt regelmotorspecifikationen avsnitt Strid (V20 s. 271–285):
 * initiativ, anfall, försvar, skada och absorption, med sårstraff och de fysiska disciplinernas
 * aktiveringar. Ren: tärningarna kommer från en injicerad Rng.
 *
 * Fysiska Disciplines enligt specifikationens tabell (avsnittet Fysiska Disciplines):
 * - Celerity: +1 tärning per punkt på Smidighetsslag (anfall, undanmanöver) och på initiativet. För 1 blod
 *   blir punkterna i stället lika många extra handlingar med full pott, i slutet av turen. Den blodpoängen
 *   räknas inte mot blod per tur.
 * - Potence: +1 tärning per punkt på Styrkeslag, även skadan i närstrid. För 1 blod blir tärningarna
 *   automatiska framgångar under turen.
 * - Fortitude: +1 tärning per punkt på absorption, även mot aggraverad skada. Ingen aktivering.
 *
 * Förenklingar, som alla står i specifikationens startvärden:
 * - Bara närstrid och slagsmål. Avståndsvapen, grepp och manövrer som fotsvep kommer senare.
 * - `useBlood` aktiverar Celerity och Potence för turen och läker sår med blodet som är kvar inom blod
 *   per tur. Den sista blodpoängen spenderas aldrig.
 * - Slagskada mot vampyrer halveras efter absorption, avrundat nedåt.
 */
import { evaluate } from "./dice.ts";
import { generationLimits } from "./generation.ts";
import { soakPool } from "./physical.ts";
import type { Rng } from "./rng.ts";
import type { Discipline, Sheet } from "./sheet.ts";

export type DamageType = "bashing" | "lethal" | "aggravated";

export interface Weapon {
  name: string;
  /** Läggs till Styrka i skadepotten. */
  bonus: number;
  type: DamageType;
  /** Slås med Närkamp (Brawl) i stället för Vapen (Melee). */
  brawl?: boolean;
  /** Kräver en Discipline på en viss nivå. */
  requires?: { discipline: Discipline; level: number };
}

export const WEAPONS: Record<string, Weapon> = {
  hand: { name: "nävarna", bonus: 0, type: "bashing" },
  klubba: { name: "en klubba", bonus: 2, type: "bashing" },
  kniv: { name: "en kniv", bonus: 1, type: "lethal" },
  svard: { name: "ett svärd", bonus: 2, type: "lethal" },
  yxa: { name: "en yxa", bonus: 3, type: "lethal" },
  /** Protean 2, Feral Claws: Styrka + 1, aggraverad skada, Närkamp. */
  klor: {
    name: "klorna",
    bonus: 1,
    type: "aggravated",
    brawl: true,
    requires: { discipline: "protean", level: 2 },
  },
};

/** Vapnen en rollperson kan använda: klor bara med Protean 2. */
export function weaponsFor(sheet: Sheet): string[] {
  return Object.entries(WEAPONS)
    .filter(([, w]) => !w.requires || (sheet.disciplines[w.requires.discipline] ?? 0) >= w.requires.level)
    .map(([k]) => k);
}

/** Hälsonivåerna, från lindrigast. Den sjunde är utslagen. */
export const HEALTH_LEVELS = [
  { name: "Blåslagen", penalty: 0 },
  { name: "Skadad", penalty: 1 },
  { name: "Sårad", penalty: 1 },
  { name: "Svårt sårad", penalty: 2 },
  { name: "Illa tilltygad", penalty: 2 },
  { name: "Krymplig", penalty: 5 },
  { name: "Utslagen", penalty: 0 },
] as const;

export type Tactic =
  /** Anfall varje tur. */
  | "anfall"
  /** Dela potten: ett anfall och en undanmanöver. */
  | "forsiktig"
  /** Fullt försvar de två första turerna, eller tills motståndaren har skadat någon. Sedan anfall. */
  | "vanta"
  /** Fullt försvar hela turen, utan anfall. Det en spelare väljer tur för tur i en konflikt. */
  | "forsvar";

export interface Fighter {
  name: string;
  sheet: Sheet;
  weapon: Weapon;
  tactic: Tactic;
  /** Spendera blod på Celerity och läkning. */
  useBlood: boolean;
}

/** Läget för en av de två mellan turerna. Sparas av servern i en konflikt som pågår över flera anrop. */
export interface FighterState {
  /** Skadenivåer, i ordning: aggraverad, dödlig, slag (det svåraste fyller först i V20). */
  agg: number;
  lethal: number;
  bashing: number;
  blood: number;
  hurtOther: boolean;
  /** Blodet när striden började: hälften sparas till läkning. */
  startBlood: number;
  /** Skadan när striden började. Gränsen för att ge upp räknas på det som har tillkommit. */
  startDamage: number;
}

interface State extends FighterState {
  f: Fighter;
}

export interface FightEvent {
  turn: number;
  text: string;
}

export interface FightResult {
  winner: string | null;
  turns: number;
  /** Varför striden slutade: utslagen, första blodet, eller oavgjort efter maxturer. */
  end: "utslagen" | "forsta-blodet" | "oavgjort";
  log: FightEvent[];
  /** Skadenivåer och blod kvar efteråt. */
  after: Record<string, { damage: number; worst: string; blood: number }>;
}

const damageOf = (s: State) => s.agg + s.lethal + s.bashing;
const isVampire = (f: Fighter) => f.sheet.kind === "vampire";
const disc = (f: Fighter, d: Discipline) => (isVampire(f) ? (f.sheet.disciplines[d] ?? 0) : 0);
const ab = (f: Fighter, a: string) => f.sheet.abilities[a] ?? 0;

/** Sårstraffet för den som har tagit `damage` nivåer. */
export function woundPenalty(damage: number): number {
  if (damage <= 0) return 0;
  const level = HEALTH_LEVELS[Math.min(damage, 7) - 1];
  return level ? level.penalty : 0;
}

function healthName(damage: number): string {
  if (damage <= 0) return "Oskadd";
  return HEALTH_LEVELS[Math.min(damage, 7) - 1]!.name;
}

function rollDice(n: number, difficulty: number, rng: Rng, auto = 0) {
  const dice: number[] = [];
  for (let i = 0; i < Math.max(0, n); i++) dice.push(rng.d10());
  return evaluate(dice, { pool: dice.length, difficulty, autoSuccesses: auto });
}

/** Turens aktiveringar: Celerity som handlingar i stället för tärningar, Potence som säkra framgångar. */
interface Plan {
  extra: number;
  potence: boolean;
  budget: number;
}

/** Celerity-tärningar på Smidighetsslag den här turen: inga om punkterna blev extra handlingar. */
const dexBonus = (f: Fighter, p: Plan) => (p.extra > 0 ? 0 : disc(f, "celerity"));

function attackPool(f: Fighter, p: Plan): number {
  const skill =
    f.weapon.brawl || (f.weapon.bonus === 0 && f.weapon.type === "bashing") ? ab(f, "brawl") : ab(f, "melee");
  return f.sheet.attributes.dexterity + dexBonus(f, p) + skill;
}

function dodgePool(f: Fighter, p: Plan): number {
  return f.sheet.attributes.dexterity + dexBonus(f, p) + ab(f, "athletics");
}

function soakPoolFor(f: Fighter, type: DamageType): number {
  return soakPool(f.sheet, type);
}

function takeDamage(s: State, levels: number, type: DamageType) {
  if (type === "aggravated") s.agg += levels;
  else if (type === "lethal") s.lethal += levels;
  else s.bashing += levels;
  // Mer än sju nivåer: slagskada övergår i dödlig (V20). Här räcker det att taket är sju.
  const over = damageOf(s) - 7;
  if (over > 0) s.bashing = Math.max(0, s.bashing - over);
}

/** Läget när en strid börjar, med skada som rollpersonen redan bär. */
export function initState(
  f: Fighter,
  carried: { agg?: number; lethal?: number; bashing?: number } = {},
): FighterState {
  const agg = carried.agg ?? 0;
  const lethal = carried.lethal ?? 0;
  const bashing = carried.bashing ?? 0;
  return {
    agg,
    lethal,
    bashing,
    blood: f.sheet.bloodCur,
    hurtOther: false,
    startBlood: f.sheet.bloodCur,
    startDamage: agg + lethal + bashing,
  };
}

/** Hälsonivån som ord, för den som har tagit `damage` nivåer. */
export function healthWord(damage: number): string {
  return healthName(damage);
}

/**
 * Är den här ute ur striden? Utslagen vid sju nivåer, och annars när den har tagit `limit` nya nivåer
 * sedan striden började (gränsen för att ge upp).
 */
export function isOut(s: FighterState, limit: number): boolean {
  const d = s.agg + s.lethal + s.bashing;
  return d >= 7 || d - s.startDamage >= limit;
}

/**
 * En tur mellan två. Läget i `sa` och `sb` ändras på plats. Fighter bär turens taktik och om blod får
 * användas, så att en spelare kan välja om inför varje tur.
 */
export function fightTurn(
  a: Fighter,
  b: Fighter,
  sa: FighterState,
  sb: FighterState,
  turn: number,
  rng: Rng,
  limit: number,
): FightEvent[] {
  const A = sa as State;
  const B = sb as State;
  A.f = a;
  B.f = b;
  const log: FightEvent[] = [];
  const out = (s: State) => isOut(s, limit);
  try {
    // Deklaration: blod till Celerity (utanför blod per tur), Potence och läkning (inom blod per tur).
    const plan = new Map<State, Plan>();
    for (const s of [A, B]) {
      const perTurn = isVampire(s.f) ? generationLimits(s.f.sheet.generation ?? 13).bloodPerTurn : 0;
      const p: Plan = { extra: 0, potence: false, budget: perTurn };
      if (s.f.useBlood && isVampire(s.f)) {
        const cel = disc(s.f, "celerity");
        if (cel > 0 && s.blood > 1) {
          s.blood -= 1;
          p.extra = cel;
        }
        if (disc(s.f, "potence") > 0 && s.blood > 1 && p.budget > 0) {
          s.blood -= 1;
          p.budget -= 1;
          p.potence = true;
        }
      }
      plan.set(s, p);
    }
    // Initiativ: Smidighet + Slagfärdighet + 1d10 − sårstraff, plus Celerity som inte blev handlingar.
    const init = (s: State) =>
      s.f.sheet.attributes.dexterity +
      s.f.sheet.attributes.wits +
      rng.d10() -
      woundPenalty(damageOf(s)) +
      dexBonus(s.f, plan.get(s)!);
    const ia = init(A);
    const ib = init(B);
    const order: [State, State][] =
      ia >= ib
        ? [
            [A, B],
            [B, A],
          ]
        : [
            [B, A],
            [A, B],
          ];
    log.push({ turn, text: `Tur ${turn}. ${order[0]![0].f.name} hinner först.` });

    // Fullt försvar: den som väntar (högst två turer, eller tills motståndaren har skadat någon) och den
    // som har valt försvar.
    const defending = (s: State, other: State, extraAction: boolean) =>
      !extraAction && (s.f.tactic === "forsvar" || (s.f.tactic === "vanta" && !other.hurtOther && turn <= 2));

    const strike = (s: State, t: State, extraAction: boolean) => {
      if (out(s) || out(t)) return;
      if (defending(s, t, extraAction)) {
        log.push({ turn, text: `${s.f.name} väntar, med parerande händer.` });
        return;
      }
      const careful = s.f.tactic === "forsiktig" && !extraAction;
      const ps = plan.get(s)!;
      const pt = plan.get(t)!;
      const pen = woundPenalty(damageOf(s));
      let pool = attackPool(s.f, ps) - pen;
      if (careful) pool = Math.floor(Math.min(pool, dodgePool(s.f, ps) - pen) / 2);
      const hit = rollDice(pool, 6, rng);
      // Försvar: fullt försvar ger hela potten, den försiktiga sin halva.
      let defense = 0;
      const tFull = defending(t, s, false);
      const tCareful = t.f.tactic === "forsiktig";
      if (tFull || tCareful) {
        const tp = dodgePool(t.f, pt) - woundPenalty(damageOf(t));
        const d = rollDice(tFull ? tp : Math.floor(Math.min(attackPool(t.f, pt), tp) / 2), 6, rng);
        defense = d.result === "success" ? d.total : 0;
      }
      const net = (hit.result === "success" ? hit.total : 0) - defense;
      if (hit.result === "botch") {
        log.push({ turn, text: `${s.f.name} snubblar och tappar rytmen.` });
        return;
      }
      if (net <= 0) {
        log.push({
          turn,
          text: defense > 0 ? `${t.f.name} viker undan för ${s.f.name}.` : `${s.f.name} missar.`,
        });
        return;
      }
      // Potence: tärningar på skadan, eller säkra framgångar den tur den är aktiverad med blod.
      const pot = disc(s.f, "potence");
      const dmgPool = s.f.sheet.attributes.strength + (ps.potence ? 0 : pot) + s.f.weapon.bonus + net - 1;
      const dmg = rollDice(dmgPool, 6, rng, ps.potence ? pot : 0);
      // Skadeslag kan inte botcha.
      const raw = dmg.result === "botch" ? 0 : dmg.total;
      const soak = rollDice(soakPoolFor(t.f, s.f.weapon.type), 6, rng);
      let levels = Math.max(0, raw - (soak.result === "success" ? soak.total : 0));
      if (s.f.weapon.type === "bashing" && isVampire(t.f)) levels = Math.floor(levels / 2);
      if (levels <= 0) {
        log.push({
          turn,
          text: `${s.f.name} träffar ${t.f.name} med ${s.f.weapon.name}, men ${t.f.name} tar det.`,
        });
        return;
      }
      takeDamage(t, levels, s.f.weapon.type);
      s.hurtOther = true;
      log.push({
        turn,
        text: `${s.f.name} träffar ${t.f.name} med ${s.f.weapon.name}: ${levels} ${levels === 1 ? "nivå" : "nivåer"}. ${t.f.name} är ${healthName(damageOf(t)).toLowerCase()}.`,
      });
    };

    for (const [s, t] of order) strike(s, t, false);
    // Celeritys extra handlingar i slutet av turen, i initiativordning.
    for (const [s, t] of order) {
      const n = plan.get(s)!.extra;
      for (let i = 0; i < n; i++) strike(s, t, true);
      if (n > 0 && !out(s))
        log.push({ turn, text: `${s.f.name} rör sig snabbare än ögat hinner med (${n} extra).` });
    }
    for (const [s] of order) {
      if (plan.get(s)!.potence && !out(s))
        log.push({ turn, text: `${s.f.name} låter blodet ge slagen tyngd.` });
    }
    // Läkning med blodet som är kvar den här turen.
    for (const s of [A, B]) {
      if (!s.f.useBlood || !isVampire(s.f) || out(s)) continue;
      let budget = plan.get(s)!.budget;
      while (budget > 0 && s.blood > 2 && s.bashing + s.lethal > 0 && damageOf(s) >= 3) {
        if (s.bashing > 0) s.bashing -= 1;
        else s.lethal -= 1;
        s.blood -= 1;
        budget -= 1;
        log.push({ turn, text: `${s.f.name} låter blodet läka ett sår.` });
      }
    }
  } finally {
    // Läget ska gå att spara som det är: utan rollbladet.
    delete (A as Partial<State>).f;
    delete (B as Partial<State>).f;
  }
  return log;
}

/**
 * En duell mellan två. `stopAt` avgör när den slutar: "utslagen" (sju nivåer) eller "forsta-blodet"
 * (den som först når Sårad ger upp), som är vad en provstrid i övningsrummet använder.
 */
export function fight(
  a: Fighter,
  b: Fighter,
  rng: Rng,
  opts: { stopAt?: "utslagen" | "forsta-blodet"; maxTurns?: number } = {},
): FightResult {
  const stopAt = opts.stopAt ?? "utslagen";
  const maxTurns = opts.maxTurns ?? 30;
  const limit = stopAt === "utslagen" ? 7 : 3;
  const A = initState(a);
  const B = initState(b);
  const log: FightEvent[] = [];
  let turn = 0;
  while (turn < maxTurns && !isOut(A, limit) && !isOut(B, limit)) {
    turn += 1;
    log.push(...fightTurn(a, b, A, B, turn, rng, limit));
  }
  const dmg = (s: FighterState) => s.agg + s.lethal + s.bashing;
  const loser = isOut(A, limit) ? a : isOut(B, limit) ? b : null;
  const winner = loser ? (loser === a ? b : a) : null;
  if (winner)
    log.push({
      turn,
      text:
        stopAt === "forsta-blodet"
          ? `${loser!.name} ger upp. ${winner.name} vinner provstriden.`
          : `${loser!.name} faller. ${winner.name} står kvar.`,
    });
  else log.push({ turn, text: "Ingen av er orkar mer. Oavgjort." });
  return {
    winner: winner ? winner.name : null,
    turns: turn,
    end: winner ? (stopAt === "forsta-blodet" ? "forsta-blodet" : "utslagen") : "oavgjort",
    log,
    after: Object.fromEntries(
      [
        [a, A],
        [b, B],
      ].map(([f, s]) => [
        (f as Fighter).name,
        {
          damage: dmg(s as FighterState),
          worst: healthName(dmg(s as FighterState)),
          blood: (s as FighterState).blood,
        },
      ]),
    ),
  };
}

/** Motståndare i övningsrummet, för den som vill pröva sin kropp utan följder. */
export const SPARRING: readonly { id: string; label: string; fighter: (name: string) => Fighter }[] = [
  {
    id: "nybliven",
    label: "En nybliven som du (jämn match)",
    fighter: (name) => ({
      name,
      tactic: "anfall",
      useBlood: true,
      weapon: WEAPONS.hand!,
      sheet: {
        kind: "vampire",
        attributes: {
          strength: 2,
          dexterity: 3,
          stamina: 2,
          charisma: 2,
          manipulation: 2,
          appearance: 2,
          perception: 2,
          intelligence: 2,
          wits: 2,
        },
        abilities: { brawl: 2, athletics: 2 },
        disciplines: {},
        willpowerPerm: 4,
        willpowerCur: 4,
        bloodCur: 8,
        humanity: 7,
        generation: 13,
      },
    }),
  },
  {
    id: "slagskampe",
    label: "En Brujah från hamnen (svår)",
    fighter: (name) => ({
      name,
      tactic: "anfall",
      useBlood: true,
      weapon: WEAPONS.hand!,
      sheet: {
        kind: "vampire",
        attributes: {
          strength: 4,
          dexterity: 3,
          stamina: 3,
          charisma: 2,
          manipulation: 2,
          appearance: 2,
          perception: 2,
          intelligence: 2,
          wits: 3,
        },
        abilities: { brawl: 4, athletics: 3 },
        disciplines: { potence: 2, celerity: 1 },
        willpowerPerm: 6,
        willpowerCur: 6,
        bloodCur: 11,
        humanity: 6,
        generation: 12,
      },
    }),
  },
  {
    id: "vakt",
    label: "En dödlig vakt med batong (lätt)",
    fighter: (name) => ({
      name,
      tactic: "forsiktig",
      useBlood: false,
      weapon: WEAPONS.klubba!,
      sheet: {
        kind: "mortal_pc",
        attributes: {
          strength: 3,
          dexterity: 2,
          stamina: 3,
          charisma: 2,
          manipulation: 2,
          appearance: 2,
          perception: 2,
          intelligence: 2,
          wits: 2,
        },
        abilities: { melee: 2, athletics: 1, brawl: 1 },
        disciplines: {},
        willpowerPerm: 3,
        willpowerCur: 3,
        bloodCur: 10,
        humanity: 7,
        generation: 13,
      },
    }),
  },
];
