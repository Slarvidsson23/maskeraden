/**
 * Ekonomi och domäner, grund (E1.10), enligt speldesigndokumentet avsnittet Ekonomi och resurser
 * och regelmotorspecifikationen avsnittet Kapitelskifte.
 *
 * Motorn räknar i hundradelar för att bråkdelar ska sparas exakt till nästa kapitel.
 */

export const SPHERES = [
  "politik",
  "rattsvasende",
  "media",
  "finans",
  "industri",
  "halsa",
  "akademi",
  "gatan",
] as const;
export type Sphere = (typeof SPHERES)[number];

export const SPHERE_LABEL: Record<Sphere, string> = {
  politik: "Politik",
  rattsvasende: "Rättsväsende",
  media: "Media",
  finans: "Finans och handel",
  industri: "Industri och transport",
  halsa: "Hälsa",
  akademi: "Akademi och teknik",
  gatan: "Gatan",
};

export interface AssetType {
  name: string;
  capital: number;
  influence: number;
  sphere: Sphere | null;
  intel: number;
  huntCapacity: number;
  bloodReserve: number;
}

/** Avkastning per nivå och kapitel. */
export const ASSETS = {
  residential: {
    name: "Bostadsområde",
    capital: 0,
    influence: 0,
    sphere: "gatan",
    intel: 0.5,
    huntCapacity: 2,
    bloodReserve: 0,
  },
  industry: {
    name: "Industri",
    capital: 2,
    influence: 1,
    sphere: "industri",
    intel: 0,
    huntCapacity: 0,
    bloodReserve: 0,
  },
  science_park: {
    name: "Science park",
    capital: 1,
    influence: 1,
    sphere: "akademi",
    intel: 1,
    huntCapacity: 0,
    bloodReserve: 0,
  },
  mall: {
    name: "Galleria",
    capital: 2,
    influence: 1,
    sphere: "finans",
    intel: 0,
    huntCapacity: 1,
    bloodReserve: 0,
  },
  harbour: {
    name: "Hamn eller terminal",
    capital: 2,
    influence: 1,
    sphere: "industri",
    intel: 0,
    huntCapacity: 0,
    bloodReserve: 0,
  },
  hospital: {
    name: "Sjukhus eller nattklinik",
    capital: 1,
    influence: 1,
    sphere: "halsa",
    intel: 0,
    huntCapacity: 0,
    bloodReserve: 2,
  },
  blood_bank: {
    name: "Blodcentral",
    capital: 0,
    influence: 0,
    sphere: null,
    intel: 0,
    huntCapacity: 0,
    bloodReserve: 4,
  },
  media: {
    name: "Mediehus",
    capital: 1,
    influence: 1,
    sphere: "media",
    intel: 1,
    huntCapacity: 0,
    bloodReserve: 0,
  },
  police: {
    name: "Polisstation",
    capital: 0,
    influence: 1,
    sphere: "rattsvasende",
    intel: 0,
    huntCapacity: 0,
    bloodReserve: 0,
  },
  city_hall: {
    name: "Stadshus",
    capital: 0,
    influence: 2,
    sphere: "politik",
    intel: 0,
    huntCapacity: 0,
    bloodReserve: 0,
  },
  university: {
    name: "Universitet",
    capital: 0,
    influence: 1,
    sphere: "akademi",
    intel: 1,
    huntCapacity: 0,
    bloodReserve: 0,
  },
  bank: {
    name: "Bank",
    capital: 3,
    influence: 1,
    sphere: "finans",
    intel: 0,
    huntCapacity: 0,
    bloodReserve: 0,
  },
  nightlife: {
    name: "Nattliv",
    capital: 1,
    influence: 0.5,
    sphere: "gatan",
    intel: 0.5,
    huntCapacity: 2,
    bloodReserve: 0,
  },
  crime: {
    name: "Kriminellt nätverk",
    capital: 2,
    influence: 1,
    sphere: "gatan",
    intel: 0,
    huntCapacity: 0,
    bloodReserve: 0,
  },
} as const satisfies Record<string, AssetType>;
export type AssetKind = keyof typeof ASSETS;

export const RESOURCES_INCOME = [0, 2, 4, 7, 11, 16] as const;
/** Startkapital i K efter Resources 0–5 (databasens start_capital). */
export const RESOURCES_START = [0, 3, 6, 10, 15, 22] as const;
export const PRINCE_TITHE = 0.1;
/** Över den här nivån halveras avkastningen i området. */
export const EXPOSURE_HALVES_YIELD = 7;
/** Inflytande och underrättelser över det här försvinner vid kapitelskiftet. */
export const FRESH_CAP = 3;

/** Avkastningen från en tillgång för ett kapitel, i hundradelar. */
export function assetYield(kind: AssetKind, level: number, exposure: number) {
  const a: AssetType = ASSETS[kind];
  const factor = exposure >= EXPOSURE_HALVES_YIELD ? 0.5 : 1;
  const c = (x: number) => Math.round(x * level * factor * 100);
  return { capital: c(a.capital), influence: c(a.influence), sphere: a.sphere, intel: c(a.intel) };
}

/** Furstens tionde i hundradelar (T38: 6 K ger 0,6 K till fursten). */
export function tithe(capitalCents: number, rate = PRINCE_TITHE): number {
  return Math.round(capitalCents * rate);
}

/** Underhåll för områden: 2 K för det första, sedan 3, 4, 5 … för varje ytterligare. */
export function areaUpkeep(areas: number): number {
  let sum = 0;
  for (let i = 0; i < areas; i++) sum += 2 + i;
  return sum;
}

/** Tillhållet kostar 1 K per säkerhetsnivå. */
export function havenUpkeep(security: number): number {
  return Math.max(0, security);
}

/** Kapitaltak: (Resources + 1) × 20. Nyinkomst stannar vid taket, men inget tas bort. */
export function capitalCap(resources: number): number {
  return (resources + 1) * 20;
}

/** Högst så många områden direkt: 1 + Status + Domain, upp till 5. */
export function maxDomains(status: number, domain: number): number {
  return Math.min(5, 1 + status + domain);
}

/** Utbetalning av hundradelar: hela enheter betalas, resten sparas (T38). */
export function payout(cents: number): { whole: number; rest: number } {
  const whole = Math.floor(cents / 100);
  return { whole, rest: cents - whole * 100 };
}

/** Färskvara: det som överstiger taket försvinner. */
export function spoil(value: number, cap = FRESH_CAP): number {
  return Math.min(value, cap);
}
