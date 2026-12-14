/** XP-kostnader (V20), enligt regelmotorspecifikationen, avsnitt XP-köp. */
import type { Denied } from "./result.ts";
import { deny } from "./result.ts";

export type TraitKind =
  | "attribute"
  | "ability"
  | "clanDiscipline"
  | "otherDiscipline"
  | "caitiffDiscipline"
  | "secondaryPath"
  | "virtue"
  | "humanityOrPath"
  | "willpower";

/** Kostnad för att höja ett värde en punkt, från `current`. */
export function xpCost(kind: TraitKind, current: number): number {
  if (current < 0 || !Number.isInteger(current)) throw new RangeError("Ogiltigt nuvarande värde");
  if (current === 0) {
    if (kind === "ability") return 3;
    if (kind === "clanDiscipline" || kind === "otherDiscipline" || kind === "caitiffDiscipline") return 10;
    if (kind === "secondaryPath") return 7;
  }
  switch (kind) {
    case "attribute":
      return current * 4;
    case "ability":
      return current * 2;
    case "clanDiscipline":
      return current * 5;
    case "otherDiscipline":
      return current * 7;
    case "caitiffDiscipline":
      return current * 6;
    case "secondaryPath":
      return current * 4;
    case "virtue":
      return current * 2;
    case "humanityOrPath":
      return current * 2;
    case "willpower":
      return current * 1;
  }
}

export interface PurchaseInput {
  kind: TraitKind;
  current: number;
  xpUnspent: number;
  /** Generationens tak för egenskaper, eller 5 för dödliga och ghouls. */
  maxTrait: number;
  /** En ny Ability eller Discipline kräver en godkänd lärandepost. */
  hasLearningRecord?: boolean;
  /** Discipline utanför klanen kräver att rollpersonen druckit blod från någon som har den. */
  hasTastedDiscipline?: boolean;
}

export interface Purchase {
  cost: number;
  from: number;
  to: number;
  xpAfter: number;
}

export function purchase(p: PurchaseInput): Purchase | Denied {
  const cost = xpCost(p.kind, p.current);
  const to = p.current + 1;
  if (to > p.maxTrait) return deny("TRAIT_CAP", `Ditt blod tillåter inte mer än ${p.maxTrait} här.`);
  if (p.xpUnspent < cost) return deny("INSUFFICIENT_XP", `Det kostar ${cost} XP. Du har ${p.xpUnspent}.`);
  const isDiscipline = p.kind.endsWith("Discipline");
  if (p.current === 0 && (p.kind === "ability" || isDiscipline) && !p.hasLearningRecord)
    return deny("REQUIREMENT", "Du behöver en lärare eller ett tillfälle att lära dig det i spelet.");
  if (p.kind === "otherDiscipline" && p.current === 0 && !p.hasTastedDiscipline)
    return deny("REQUIREMENT", "Du måste ha druckit blod från någon som behärskar den.");
  return { cost, from: p.current, to, xpAfter: p.xpUnspent - cost };
}

/* ---------- Erfarenhet i Giovannikrönikan (planen 14 december) ---------- */

/** Varför rollen får erfarenhet i krönikan. */
export type XpReason = "story" | "part" | "insight" | "stand" | "mercy";

/**
 * Vad varje slag av erfarenhet ger och hur många gånger per del. Omkring 10–14 per del: en per avslutad berättelse,
 * tre för delen, och högst tre insikter, två gånger att stå emot till ett pris och en bön om nåd för andra.
 */
export const XP_AWARDS: Readonly<
  Record<XpReason, { amount: number; perPart: number | null; label: string }>
> = {
  story: { amount: 1, perPart: null, label: "En berättelse spelad till slut" },
  part: { amount: 3, perPart: 1, label: "En del av krönikan spelad till slut" },
  insight: { amount: 1, perPart: 3, label: "En insikt" },
  stand: { amount: 1, perPart: 2, label: "Stod emot, och betalade för det" },
  mercy: { amount: 1, perPart: 1, label: "Bad om nåd för andra" },
};

/** Hur mycket en tilldelning ger, med vad rollen redan har fått av samma slag i samma del. Noll när taket är nått. */
export function xpAward(reason: XpReason, alreadyInPart: number): number {
  const a = XP_AWARDS[reason];
  return a.perPart !== null && alreadyInPart >= a.perPart ? 0 : a.amount;
}

/** Delen för en epok i krönikan. */
export function partOfEra(era: string | null | undefined): 1 | 2 | 3 | 4 | null {
  return era === "1444" ? 1 : era === "1666" ? 2 : era === "1848" ? 3 : era === "1929" ? 4 : null;
}
