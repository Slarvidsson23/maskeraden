/**
 * Utgiftsgränser per tur: blodbudget (generationens blod per tur) och högst en Viljepoäng för
 * automatisk framgång. Funktionerna är rena: de tar en budget och returnerar en ny eller ett avslag.
 */
import type { Denied } from "./result.ts";
import { deny } from "./result.ts";

export interface TurnBudget {
  /** Blod per tur enligt effektiv generation. */
  bloodPerTurn: number;
  /** Blod som redan spenderats eller reserverats denna tur och räknas mot budgeten. */
  bloodSpent: number;
  /** Blod i poolen som inte är reserverat. */
  bloodAvailable: number;
  willpowerAutoSuccessUsed: boolean;
  willpowerAvailable: number;
}

export interface BloodSpend {
  amount: number;
  /** Undantag från turbudgeten, till exempel Celeritys aktivering. Kortet anger det uttryckligen. */
  exemptFromTurnLimit?: boolean;
}

export function spendBlood(budget: TurnBudget, spend: BloodSpend): TurnBudget | Denied {
  if (!Number.isInteger(spend.amount) || spend.amount < 1) return deny("INVALID", "Ogiltig blodmängd");
  if (spend.amount > budget.bloodAvailable)
    return deny("INSUFFICIENT_BLOOD", "Du har inte så mycket blod kvar, eller så är det redan reserverat.");
  if (!spend.exemptFromTurnLimit && budget.bloodSpent + spend.amount > budget.bloodPerTurn)
    return deny(
      "TURN_LIMIT",
      `Ditt blod räcker bara till ${budget.bloodPerTurn} poäng per tur. Du har redan använt ${budget.bloodSpent}.`,
    );
  return {
    ...budget,
    bloodAvailable: budget.bloodAvailable - spend.amount,
    bloodSpent: budget.bloodSpent + (spend.exemptFromTurnLimit ? 0 : spend.amount),
  };
}

export function useWillpowerForSuccess(budget: TurnBudget): TurnBudget | Denied {
  if (budget.willpowerAutoSuccessUsed)
    return deny("TURN_LIMIT", "Du har redan använt Vilja för en automatisk framgång den här turen.");
  if (budget.willpowerAvailable < 1) return deny("INSUFFICIENT_WILLPOWER", "Du har ingen Vilja kvar.");
  return { ...budget, willpowerAutoSuccessUsed: true, willpowerAvailable: budget.willpowerAvailable - 1 };
}
