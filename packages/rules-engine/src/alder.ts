/**
 * Klan, ålder och vem som vet vad (Perspektiv och vampyrålder, 12 december). Klan, åldersklass, ställning i hovet och
 * ämbete är skilda saker och visas i egna fält. Åldern i staden är hovets räkning, inte blodets sanning. När en vampyr
 * förvandlades, när hen kom till Vinterhamn och vem hen var som människa visas bara som det rollen har belägg för,
 * med källa och säkerhet; saknas belägg står det att det är okänt, och säger två belägg olika saker står det omstritt.
 */

export type AgeTier = "fledgling" | "neonate" | "ancilla" | "elder";

export const AGE_TIER_LABEL: Record<AgeTier, string> = {
  fledgling: "nyförvandlad",
  neonate: "neonat",
  ancilla: "ancilla",
  elder: "äldre",
};

/** Vad åldersklassen betyder just i Vinterhamn, i en mening. */
export const AGE_TIER_MEANING: Record<AgeTier, string> = {
  fledgling: "Förvandlad för mindre än ett år sedan. Hovet väntar på att se om du klarar vintern.",
  neonate: "Ung bland de döda. Har en plats i staden men ingen röst som väger i hovet.",
  ancilla: "Det etablerade mellanskiktet. Bär hovets ämbeten, och dess skulder.",
  elder: "Bland de äldsta i staden. Det är deras minne som hovet kallar tradition.",
};

export type CourtStanding = "newcomer" | "guest" | "recognized" | "denied";

export const COURT_STANDING_LABEL: Record<CourtStanding, string> = {
  newcomer: "nykomling, inte presenterad",
  guest: "gäst, med tidsfrist",
  recognized: "erkänd av fursten",
  denied: "nekad",
};

export type TimeSlot = "epok" | "forvandling" | "ankomst";

export const TIME_SLOT_LABEL: Record<TimeSlot, string> = {
  epok: "Som människa",
  forvandling: "Förvandlingen",
  ankomst: "I Vinterhamn",
};

export type TimeStatus = "okant" | "obekraftat" | "belagt" | "omstritt";

export const TIME_STATUS_LABEL: Record<TimeStatus, string> = {
  okant: "Okänt för dig",
  obekraftat: "Obekräftat",
  belagt: "Belagt",
  omstritt: "Omstritt",
};

/** Ett belägg rollen har: vad det säger, hur säkert, och varifrån. */
export interface TimeClaim {
  text: string;
  certainty: "säker" | "trolig" | "hörsägen";
  source: string;
}

export interface TimeEntry {
  slot: TimeSlot;
  status: TimeStatus;
  claims: TimeClaim[];
}

/**
 * Tidslinjen för en vampyr av det rollen vet. Ett säkert belägg är belagt, ett osäkert obekräftat, och två eller
 * fler belägg för samma sak är omstridda: rollen får se båda och avgöra själv.
 */
export function timeline(claims: Partial<Record<TimeSlot, readonly TimeClaim[]>>): TimeEntry[] {
  return (Object.keys(TIME_SLOT_LABEL) as TimeSlot[]).map((slot) => {
    const c = [...(claims[slot] ?? [])];
    const status: TimeStatus =
      c.length === 0
        ? "okant"
        : c.length > 1
          ? "omstritt"
          : c[0]!.certainty === "säker"
            ? "belagt"
            : "obekraftat";
    return { slot, status, claims: c };
  });
}
