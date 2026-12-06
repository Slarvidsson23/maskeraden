/**
 * Status och tjänsteskulder (E1.9), enligt speldesigndokumentet avsnittet Socialt spel.
 */

export const BOON_LEVELS = ["trivial", "minor", "major", "life"] as const;
export type BoonLevel = (typeof BOON_LEVELS)[number];

export const BOON_LABEL: Record<BoonLevel, string> = {
  trivial: "Trivial",
  minor: "Mindre",
  major: "Större",
  life: "Livstjänst",
};

export type BoonStatus =
  "proposed" | "active" | "invoked" | "disputed" | "paid" | "settled" | "forgiven" | "broken" | "declined";

export type BoonAction =
  | "accept"
  | "decline"
  | "invoke"
  | "fulfil"
  | "offer_equivalent"
  | "dispute"
  | "refuse"
  | "confirm_paid"
  | "forgive"
  | "transfer";

/** Vem som får göra vad i vilket läge. "creditor" är den som har skulden till godo. */
const ALLOWED: Record<
  BoonAction,
  { from: readonly BoonStatus[]; by: "creditor" | "debtor" | "other" | "either" }
> = {
  accept: { from: ["proposed"], by: "other" },
  decline: { from: ["proposed"], by: "other" },
  invoke: { from: ["active"], by: "creditor" },
  fulfil: { from: ["invoked"], by: "debtor" },
  offer_equivalent: { from: ["invoked"], by: "debtor" },
  dispute: { from: ["invoked"], by: "debtor" },
  refuse: { from: ["invoked"], by: "debtor" },
  confirm_paid: { from: ["invoked"], by: "creditor" },
  forgive: { from: ["active", "invoked", "disputed"], by: "creditor" },
  transfer: { from: ["active"], by: "creditor" },
};

export interface BoonState {
  status: BoonStatus;
  /** Den som föreslog avtalet; den andra parten bekräftar. */
  proposedBy: "creditor" | "debtor";
  transferable: boolean;
  /** Avtalet är bevittnat av en Harpya och därmed erkänt av hovet. */
  witnessed: boolean;
}

export interface BoonTransition {
  status: BoonStatus;
  /** En vägran i en krets som erkänner skulden ger en negativ statusmarkör. */
  negativeMarker: boolean;
}

/** Nästa läge för en tjänsteskuld, eller ett skäl att neka. */
export function boonTransition(
  b: BoonState,
  action: BoonAction,
  actor: "creditor" | "debtor",
): BoonTransition | { denied: string } {
  const rule = ALLOWED[action];
  if (!rule.from.includes(b.status)) return { denied: "Det går inte i det här läget." };
  const by = rule.by === "other" ? (b.proposedBy === "creditor" ? "debtor" : "creditor") : rule.by;
  if (by !== "either" && by !== actor) return { denied: "Det är inte din sak att göra." };
  if (action === "transfer" && !b.transferable)
    return { denied: "Avtalet tillåter inte att skulden överlåts." };
  const next: Record<BoonAction, BoonStatus> = {
    accept: "active",
    decline: "declined",
    invoke: "invoked",
    fulfil: "invoked",
    offer_equivalent: "invoked",
    dispute: "disputed",
    refuse: "broken",
    confirm_paid: "paid",
    forgive: "forgiven",
    transfer: "active",
  };
  return { status: next[action], negativeMarker: action === "refuse" && b.witnessed };
}

/** Statusmarkörer: tre av samma slag i samma krets ändrar Status med 1. */
export const MARKERS_PER_STEP = 3;

export interface MarkerTally {
  positive: number;
  negative: number;
}

/** Hur mycket Status ändras av de oförbrukade markörerna, och hur många som förbrukas. */
export function markerEffect(t: MarkerTally): {
  change: number;
  consumePositive: number;
  consumeNegative: number;
} {
  const up = Math.floor(t.positive / MARKERS_PER_STEP);
  const down = Math.floor(t.negative / MARKERS_PER_STEP);
  return {
    change: up - down,
    consumePositive: up * MARKERS_PER_STEP,
    consumeNegative: down * MARKERS_PER_STEP,
  };
}

export const POSITIVE_MARKERS = ["Hedervärd", "Upplyst", "Gästfri", "Pålitlig", "Modig"] as const;
export const NEGATIVE_MARKERS = [
  "Löftesbrytare",
  "Okunnig om etikett",
  "Feg",
  "Skandalös",
  "Opålitlig",
] as const;
