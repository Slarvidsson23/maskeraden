/**
 * Strid i närstrid mellan två, enligt regelmotorspecifikationen avsnitt Strid (V20 s. 271–285):
 * initiativ, anfall, försvar, skada och absorption, med sårstraff och de fysiska disciplinernas
 * aktiveringar. Ren: tärningarna kommer från en injicerad Rng.
 *
 * Förenklingar i den här första versionen, som alla står i specifikationens startvärden:
 * - Bara närstrid och slagsmål. Avståndsvapen, grepp och manövrer som fotsvep kommer senare.
 * - Var och en väljer en taktik i förväg i stället för att deklarera varje tur.
 * - Celerity: varje blodpoäng som spenderas ger en extra handling med full pott, upp till Celerity
 *   och generationens blod per tur. Celerity som inte används ger tärningar på initiativet. Den som är
 *   sårad läker hellre än skyndar, och hälften av blodet sparas till läkning.
 * - Potence ger automatiska framgångar på skadan. Fortitude ger absorptionstärningar, även mot
 *   aggraverad skada.
 * - Vampyrer läker en nivå slag- eller dödlig skada per blodpoäng i slutet av turen, inom
 *   blodet per tur som inte gick till Celerity.
 * - Slagskada mot vampyrer halveras efter absorption, avrundat nedåt.
 */
import { evaluate } from "./dice.ts";
import { generationLimits } from "./generation.ts";
import type { Rng } from "./rng.ts";
import type { Discipline, Sheet } from "./sheet.ts";

export type DamageType = "bashing" | "lethal" | "aggravated";

export interface Weapon {
  name: string;
  /** Läggs till Styrka i skadepotten. */
  bonus: number;
  type: DamageType;
}

export const WEAPONS: Record<string, Weapon> = {
  hand: { name: "nävarna", bonus: 0, type: "bashing" },
  klubba: { name: "en klubba", bonus: 2, type: "bashing" },
  kniv: { name: "en kniv", bonus: 1, type: "lethal" },
  svard: { name: "ett svärd", bonus: 2, type: "lethal" },
  yxa: { name: "en yxa", bonus: 3, type: "lethal" },
};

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
  | "vanta";

export interface Fighter {
  name: string;
  sheet: Sheet;
  weapon: Weapon;
  tactic: Tactic;
  /** Spendera blod på Celerity och läkning. */
  useBlood: boolean;
}

interface State {
  f: Fighter;
  /** Skadenivåer, i ordning: aggraverad, dödlig, slag (det svåraste fyller först i V20). */
  agg: number;
  lethal: number;
  bashing: number;
  blood: number;
  hurtOther: boolean;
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
/** Blodet som sparas till läkning: hälften av det man hade när striden började. */
const reserve = (s: State) => Math.ceil(s.f.sheet.bloodCur / 2);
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

function attackPool(f: Fighter): number {
  const skill = f.weapon.bonus === 0 && f.weapon.type === "bashing" ? ab(f, "brawl") : ab(f, "melee");
  return f.sheet.attributes.dexterity + skill;
}

function dodgePool(f: Fighter): number {
  return f.sheet.attributes.dexterity + ab(f, "athletics");
}

function soakPoolFor(f: Fighter, type: DamageType): number {
  const fort = disc(f, "fortitude");
  if (type === "aggravated") return fort;
  if (type === "lethal" && !isVampire(f)) return fort;
  return f.sheet.attributes.stamina + fort;
}

function takeDamage(s: State, levels: number, type: DamageType) {
  if (type === "aggravated") s.agg += levels;
  else if (type === "lethal") s.lethal += levels;
  else s.bashing += levels;
  // Mer än sju nivåer: slagskada övergår i dödlig (V20). Här räcker det att taket är sju.
  const over = damageOf(s) - 7;
  if (over > 0) s.bashing = Math.max(0, s.bashing - over);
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
  const mk = (f: Fighter): State => ({
    f,
    agg: 0,
    lethal: 0,
    bashing: 0,
    blood: f.sheet.bloodCur,
    hurtOther: false,
  });
  const A = mk(a);
  const B = mk(b);
  const log: FightEvent[] = [];
  const out = (s: State) => damageOf(s) >= limit;

  let turn = 0;
  while (turn < maxTurns && !out(A) && !out(B)) {
    turn += 1;
    // Deklaration: hur mycket blod som går till Celerity, och hur mycket som sparas för läkning.
    const plan = new Map<State, { extra: number; budget: number }>();
    for (const s of [A, B]) {
      const perTurn = isVampire(s.f) ? generationLimits(s.f.sheet.generation ?? 13).bloodPerTurn : 0;
      const cel = disc(s.f, "celerity");
      // Den som är sårad läker hellre än skyndar. Den som har ont om blod sparar det.
      const wantsHeal = isVampire(s.f) && s.bashing + s.lethal > 0 && damageOf(s) >= 3;
      const extra =
        s.f.useBlood && !wantsHeal && s.blood > reserve(s) ? Math.min(cel, perTurn, s.blood - reserve(s)) : 0;
      s.blood -= extra;
      plan.set(s, { extra, budget: perTurn - extra });
    }
    // Initiativ: Smidighet + Slagfärdighet + 1d10 − sårstraff, plus Celerity som inte blev handlingar.
    const init = (s: State) =>
      s.f.sheet.attributes.dexterity +
      s.f.sheet.attributes.wits +
      rng.d10() -
      woundPenalty(damageOf(s)) +
      (disc(s.f, "celerity") - plan.get(s)!.extra);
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

    const strike = (s: State, t: State, extraAction: boolean) => {
      if (out(s) || out(t)) return;
      // Den som väntar gör det högst två turer, eller tills motståndaren har skadat någon.
      const waiting = s.f.tactic === "vanta" && !t.hurtOther && !extraAction && turn <= 2;
      if (waiting) {
        log.push({ turn, text: `${s.f.name} väntar, med parerande händer.` });
        return;
      }
      const careful = s.f.tactic === "forsiktig" && !extraAction;
      const pen = woundPenalty(damageOf(s));
      let pool = attackPool(s.f) - pen;
      if (careful) pool = Math.floor(Math.min(pool, dodgePool(s.f) - pen) / 2);
      const hit = rollDice(pool, 6, rng);
      // Försvar: den som väntar har fullt försvar, den försiktiga sin halva pott.
      let defense = 0;
      const tWaiting = t.f.tactic === "vanta" && !s.hurtOther && turn <= 2;
      const tCareful = t.f.tactic === "forsiktig";
      if (tWaiting || tCareful) {
        const tp = dodgePool(t.f) - woundPenalty(damageOf(t));
        const d = rollDice(tWaiting ? tp : Math.floor(Math.min(attackPool(t.f), tp) / 2), 6, rng);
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
      const dmgPool = s.f.sheet.attributes.strength + s.f.weapon.bonus + net - 1;
      const dmg = rollDice(dmgPool, 6, rng, disc(s.f, "potence"));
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
  }

  const loser = out(A) ? A : out(B) ? B : null;
  const winner = loser ? (loser === A ? B : A) : null;
  if (winner)
    log.push({
      turn,
      text:
        stopAt === "forsta-blodet"
          ? `${loser!.f.name} ger upp. ${winner.f.name} vinner provstriden.`
          : `${loser!.f.name} faller. ${winner.f.name} står kvar.`,
    });
  else log.push({ turn, text: "Ingen av er orkar mer. Oavgjort." });
  return {
    winner: winner ? winner.f.name : null,
    turns: turn,
    end: winner ? (stopAt === "forsta-blodet" ? "forsta-blodet" : "utslagen") : "oavgjort",
    log,
    after: Object.fromEntries(
      [A, B].map((s) => [s.f.name, { damage: damageOf(s), worst: healthName(damageOf(s)), blood: s.blood }]),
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
