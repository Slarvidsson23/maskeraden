/**
 * Konflikt mellan två rollpersoner: en strid som går tur för tur, där båda väljer inför varje tur och
 * kan ge upp när som helst. Regelmotorspecifikationen, Starta en konflikt (V20 s. 271–285).
 *
 * - Målet sätts av den som börjar: få den andra att dra sig tillbaka, eller slå ut henne.
 * - Konsekvensnivån hos den som blir anfallen sätter taket. En skyddad rollperson kan bara drivas
 *   bort. Den som anfaller får inte veta varför striden slutade där, bara att den andra gav sig.
 * - Den som inte har valt när tiden är ute kämpar försiktigt (standardsvaret).
 *
 * Namnen i loggen är platshållarna ⟨a⟩ och ⟨b⟩. Klienten byter dem mot det namn eller den beskrivning
 * som läsaren känner personen under.
 */
import type { Rng } from "./rng.ts";
import { fightTurn, isOut, type FightEvent, type Fighter, type FighterState, type Weapon } from "./strid.ts";
import type { Sheet } from "./sheet.ts";

export type ConflictGoal = "retirera" | "sla-ut";

export const CONFLICT_GOALS: Record<ConflictGoal, { label: string; help: string }> = {
  retirera: {
    label: "Få hen att dra sig tillbaka",
    help: "Striden slutar när någon har tagit tre nivåer skada eller ger upp. Den som förlorar lämnar platsen.",
  },
  "sla-ut": {
    label: "Slå ut hen",
    help: "Striden slutar när någon är utslagen eller ger upp. Den som förlorar lämnar platsen, svårt skadad.",
  },
};

export type ConflictTactic = "anfall" | "forsiktig" | "forsvar";

export const CONFLICT_TACTICS: Record<ConflictTactic, { label: string; help: string }> = {
  anfall: { label: "Anfall", help: "Hela din pott på att träffa. Inget försvar." },
  forsiktig: { label: "Försiktigt", help: "Halva potten på att träffa, halva på att vika undan." },
  forsvar: { label: "Försvara dig", help: "Inget anfall. Hela din pott på att vika undan." },
};

export interface Declaration {
  tactic: ConflictTactic;
  /** Spendera blod på Celerity och på att läka mitt i striden. */
  useBlood: boolean;
  /** Ge upp: striden slutar och den andra får sitt mål. */
  yield?: boolean;
}

/** Det den som inte har valt i tid gör. */
export const DEFAULT_DECLARATION: Declaration = { tactic: "forsiktig", useBlood: true };

/** Längsta striden. Sedan orkar ingen mer. */
export const CONFLICT_MAX_TURNS = 10;

/** Hur mycket ny skada som avgör striden, efter målet och den anfallnas konsekvensnivå. */
export function conflictLimit(goal: ConflictGoal, defenderConsequence: number): number {
  if (goal === "retirera" || defenderConsequence <= 1) return 3;
  return 7;
}

export interface ConflictSide {
  sheet: Sheet;
  weapon: Weapon;
  state: FighterState;
}

export interface ConflictEnd {
  /** Vem som vann, eller null om ingen gjorde det. */
  winner: "a" | "b" | null;
  reason: "gav-upp" | "drevs-bort" | "utslagen" | "oavgjort";
}

export interface ConflictTurn {
  log: FightEvent[];
  end: ConflictEnd | null;
}

const TOKEN = { a: "⟨a⟩", b: "⟨b⟩" } as const;

/** Avgör en tur. Lägena i `a.state` och `b.state` ändras på plats. */
export function resolveConflictTurn(
  a: ConflictSide,
  b: ConflictSide,
  da: Declaration,
  db: Declaration,
  turn: number,
  limit: number,
  rng: Rng,
): ConflictTurn {
  if (da.yield || db.yield) {
    if (da.yield && db.yield)
      return {
        log: [{ turn, text: `${TOKEN.a} och ${TOKEN.b} sänker båda händerna. Ingen vill fortsätta.` }],
        end: { winner: null, reason: "oavgjort" },
      };
    const loser = da.yield ? TOKEN.a : TOKEN.b;
    return {
      log: [{ turn, text: `${loser} ger upp.` }],
      end: { winner: da.yield ? "b" : "a", reason: "gav-upp" },
    };
  }
  const fa: Fighter = {
    name: TOKEN.a,
    sheet: a.sheet,
    weapon: a.weapon,
    tactic: da.tactic,
    useBlood: da.useBlood,
  };
  const fb: Fighter = {
    name: TOKEN.b,
    sheet: b.sheet,
    weapon: b.weapon,
    tactic: db.tactic,
    useBlood: db.useBlood,
  };
  const log = fightTurn(fa, fb, a.state, b.state, turn, rng, limit);
  const outA = isOut(a.state, limit);
  const outB = isOut(b.state, limit);
  const dmg = (s: FighterState) => s.agg + s.lethal + s.bashing;
  if (outA || outB) {
    const loserState = outA ? a.state : b.state;
    const loser = outA ? TOKEN.a : TOKEN.b;
    const knockedOut = dmg(loserState) >= 7;
    log.push({
      turn,
      text: knockedOut ? `${loser} faller och blir liggande.` : `${loser} har fått nog och backar undan.`,
    });
    return { log, end: { winner: outA ? "b" : "a", reason: knockedOut ? "utslagen" : "drevs-bort" } };
  }
  if (turn >= CONFLICT_MAX_TURNS) {
    log.push({ turn, text: "Ingen av er orkar mer. Striden ebbar ut." });
    return { log, end: { winner: null, reason: "oavgjort" } };
  }
  return { log, end: null };
}

/** Är en deklaration som kommer utifrån giltig? */
export function isDeclaration(v: unknown): v is Declaration {
  if (typeof v !== "object" || v === null) return false;
  const d = v as Record<string, unknown>;
  return (
    typeof d.tactic === "string" &&
    d.tactic in CONFLICT_TACTICS &&
    typeof d.useBlood === "boolean" &&
    (d.yield === undefined || typeof d.yield === "boolean")
  );
}
