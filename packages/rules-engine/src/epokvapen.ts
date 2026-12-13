/**
 * Vapen och motståndare i de äldre epokerna (G9 i utvecklingsplanen för Giovannikrönikan).
 *
 * Vapen per epok. 1444 har inga skjutvapen. 1666 har flintlåspistoler och musköter, som måste laddas om efter varje
 * skott: enligt Blood and Fire skjuter den som kan Skjutvapen med pistolen varje tur och den som inte kan varannan,
 * med en tung revolvers skada men halva räckvidden; musköten skjuter var tredje tur, går inte att använda utan
 * träning och har ett gevärs skada med halva räckvidden. Värjan är adelns vapen.
 *
 * Motståndare som inte är vampyrer. En Lupin river med aggraverad skada och tål bara silver och eld ordentligt; den
 * som jagar en ska ha silver. En ande (en vålnad) syns och hörs bara med Auspex, flyttar inte genom väggar om den
 * inte vill, och drivs bort av ett enda träffande slag. Båda används av berättelserna i del II.
 */
import type { DamageType } from "./strid.ts";
import type { EraId } from "./epok.ts";
import type { Rng } from "./rng.ts";
import type { Sheet } from "./sheet.ts";
import { roll } from "./dice.ts";

export interface EraWeapon {
  name: string;
  kind: "melee" | "firearm";
  /** Skada: Styrka + bonus för närstrid, fast antal tärningar för skjutvapen. */
  damage: number;
  bonusIsStrength: boolean;
  type: DamageType;
  /** Räckvidd i meter, för skjutvapen. */
  range?: number;
  /** Hur många turer mellan skotten för den som kan Skjutvapen (1 = varje tur). */
  reloadTrained?: number;
  /** Samma för den som inte kan: undefined betyder att vapnet inte går att använda utan träning. */
  reloadUntrained?: number;
}

const FLINTLAS: EraWeapon = {
  name: "en flintlåspistol",
  kind: "firearm",
  damage: 6,
  bonusIsStrength: false,
  type: "lethal",
  range: 25,
  reloadTrained: 1,
  reloadUntrained: 2,
};
const MUSKOT: EraWeapon = {
  name: "en musköt",
  kind: "firearm",
  damage: 8,
  bonusIsStrength: false,
  type: "lethal",
  range: 100,
  reloadTrained: 3,
};

export const ERA_WEAPONS: Readonly<Record<EraId, Readonly<Record<string, EraWeapon>>>> = {
  nutid: {},
  "1444": {
    svard: { name: "ett svärd", kind: "melee", damage: 2, bonusIsStrength: true, type: "lethal" },
    armborst: {
      name: "ett armborst",
      kind: "firearm",
      damage: 5,
      bonusIsStrength: false,
      type: "lethal",
      range: 80,
      reloadTrained: 2,
    },
  },
  "1666": {
    varja: { name: "en värja", kind: "melee", damage: 2, bonusIsStrength: true, type: "lethal" },
    flintlaspistol: FLINTLAS,
    muskot: MUSKOT,
  },
  // 1848: slaglåsrevolvern skjuter sex skott innan den måste laddas om, och geväret är en musköt som har lärt sig
  // sikta. Käppvärjan är en herremans vapen på gatan.
  "1848": {
    kappvarja: { name: "en käppvärja", kind: "melee", damage: 2, bonusIsStrength: true, type: "lethal" },
    revolver: {
      name: "en revolver",
      kind: "firearm",
      damage: 5,
      bonusIsStrength: false,
      type: "lethal",
      range: 30,
      reloadTrained: 1,
      reloadUntrained: 1,
    },
    gevar: {
      name: "ett gevär",
      kind: "firearm",
      damage: 8,
      bonusIsStrength: false,
      type: "lethal",
      range: 200,
      reloadTrained: 2,
    },
  },
  // 1929: förbudstidens vapen. Kulsprutepistolen sprejar en gata på ett ögonblick, pistolen ryms i en kavaj och
  // hagelgeväret är bondens och poliskårens. Senare i seklet blir vapnen lättare men inte snällare.
  "1929": {
    pistol: {
      name: "en pistol",
      kind: "firearm",
      damage: 4,
      bonusIsStrength: false,
      type: "lethal",
      range: 20,
      reloadTrained: 1,
      reloadUntrained: 1,
    },
    kulsprutepistol: {
      name: "en kulsprutepistol",
      kind: "firearm",
      damage: 5,
      bonusIsStrength: false,
      type: "lethal",
      range: 50,
      reloadTrained: 1,
    },
    hagelgevar: {
      name: "ett hagelgevär",
      kind: "firearm",
      damage: 8,
      bonusIsStrength: false,
      type: "lethal",
      range: 20,
      reloadTrained: 1,
      reloadUntrained: 2,
    },
  },
};

/** Skjutvapnen som finns i epoken. 1444 har inga krutvapen. */
export function firearmsInEra(era: EraId): string[] {
  return Object.entries(ERA_WEAPONS[era])
    .filter(([k, w]) => w.kind === "firearm" && k !== "armborst")
    .map(([k]) => k);
}

/** Kan rollen skjuta den här turen? `since` är turer sedan förra skottet (Infinity om vapnet är laddat). */
export function canFire(w: EraWeapon, firearms: number, since: number): { ok: boolean; reason?: string } {
  if (w.kind !== "firearm") return { ok: false, reason: "Det går inte att skjuta med det." };
  const every = firearms > 0 ? w.reloadTrained : w.reloadUntrained;
  if (every === undefined)
    return { ok: false, reason: `Du kan inte använda ${w.name} utan att ha lärt dig.` };
  if (since < every)
    return { ok: false, reason: `${w.name[0]!.toUpperCase()}${w.name.slice(1)} är inte omladdad.` };
  return { ok: true };
}

/** Tärningspotten för ett skott: Smidighet + Skjutvapen. */
export function shotPool(sheet: Sheet): number {
  return (sheet.attributes.dexterity ?? 1) + (sheet.abilities.firearms ?? 0);
}

/** Tärningspotten för skadan: fast för skjutvapen, Styrka + bonus för närstrid. Nettoframgångar över ett läggs till. */
export function weaponDamagePool(w: EraWeapon, sheet: Sheet, extraSuccesses = 0): number {
  return (w.bonusIsStrength ? sheet.attributes.strength + w.damage : w.damage) + Math.max(0, extraSuccesses);
}

/* ---------- Motståndare ---------- */

export interface Foe {
  name: string;
  /** Tärningar motståndaren slår när den anfaller. */
  attack: number;
  /** Svårighet för den som slår mot den. */
  difficulty: number;
  /** Skadetypen i motståndarens anfall. */
  damage: DamageType;
  /** Det som skadar den ordentligt. */
  weakTo: readonly ("silver" | "fire" | "struck")[];
  /** Kräver Auspex på den här nivån för att ses och höras. */
  seenWith?: number;
  /** Hur många framgångar som driver bort den. */
  driveOff: number;
}

export const FOES: Readonly<Record<"lupin" | "ande", Foe>> = {
  /** Lupinerna i Jurabergen: en flock om åtta, men de anfaller den som går ensam. */
  lupin: {
    name: "en Lupin",
    attack: 9,
    difficulty: 7,
    damage: "aggravated",
    weakTo: ["silver", "fire"],
    driveOff: 4,
  },
  /** Andarna Ambrogino satt att vakta sitt spår. Ett enda slag som träffar driver bort dem. */
  ande: {
    name: "en ande",
    attack: 4,
    difficulty: 6,
    damage: "bashing",
    weakTo: ["struck"],
    seenWith: 2,
    driveOff: 1,
  },
};

/** Ser rollen motståndaren? En ande syns bara med Auspex. */
export function canPerceive(foe: Foe, sheet: Sheet): boolean {
  return foe.seenWith === undefined || (sheet.disciplines.auspex ?? 0) >= foe.seenWith;
}

export interface FoeClash {
  /** Rollen drev bort eller fällde motståndaren. */
  won: boolean;
  successes: number;
  /** Skada rollen tog, i nivåer, och av vilken typ. */
  harm: number;
  harmType: DamageType;
}

/**
 * Ett möte med en motståndare: rollens pott mot motståndarens svårighet, och motståndarens anfall mot rollen. Silver
 * eller eld mot en Lupin räknar varje framgång dubbelt. En ande som rollen inte ser går inte att träffa alls.
 */
export function clash(
  foe: Foe,
  sheet: Sheet,
  pool: number,
  rng: Rng,
  opts: { silver?: boolean; fire?: boolean } = {},
): FoeClash {
  const seen = canPerceive(foe, sheet);
  const mine = seen ? roll({ pool, difficulty: foe.difficulty }, rng).total : 0;
  const strong = (opts.silver && foe.weakTo.includes("silver")) || (opts.fire && foe.weakTo.includes("fire"));
  const successes = strong ? mine * 2 : mine;
  const won = successes >= foe.driveOff;
  const theirs = roll({ pool: foe.attack, difficulty: 6 }, rng).total;
  const harm = won ? Math.max(0, theirs - successes) : theirs;
  return { won, successes, harm, harmType: foe.damage };
}
