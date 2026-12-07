/**
 * Jakten (V20 s. 259–260), enligt regelmotorspecifikationen avsnitten Jaktalgoritm och Exponering.
 * Allt som avgör utfallet ligger här. Servern ger områdets dolda värden och sparar resultatet.
 */
import type { Roll } from "./dice.ts";
import { roll } from "./dice.ts";
import type { Denied } from "./result.ts";
import { deny } from "./result.ts";
import type { Rng } from "./rng.ts";
import type { Sheet } from "./sheet.ts";
import { traitPool } from "./physical.ts";
import { chance, chanceLabel } from "./dice.ts";

export type HuntMethodId = "streetwise" | "siren" | "sandman" | "alleycat";

export interface HuntMethod {
  id: HuntMethodId;
  name: string;
  pitch: string;
  pool: readonly [attribute: keyof Sheet["attributes"], ability: string];
  /** Våldsam jakt lämnar lättare spår: en botch höjer Exponeringen ett steg till. */
  violent?: boolean;
}

export const HUNT_METHODS: Record<HuntMethodId, HuntMethod> = {
  streetwise: {
    id: "streetwise",
    name: "Gatans jakt",
    pitch: "Du läser staden och hittar den som ingen saknar i natt.",
    pool: ["perception", "streetwise"],
  },
  siren: {
    id: "siren",
    name: "Sirenen",
    pitch: "Du låter bytet komma till dig, i baren eller på dansgolvet.",
    pool: ["appearance", "subterfuge"],
  },
  sandman: {
    id: "sandman",
    name: "Sömngångaren",
    pitch: "Du tar dig in där de sover och är borta innan de vaknar.",
    pool: ["dexterity", "stealth"],
  },
  alleycat: {
    id: "alleycat",
    name: "Gatukatten",
    pitch: "Snabbt och hårt, i en gränd. Effektivt men riskabelt.",
    pool: ["strength", "brawl"],
    violent: true,
  },
};

export type HuntRights = "commons" | "domain" | "none" | "forbidden";

export interface HuntArea {
  huntDifficulty: number;
  capacityLeft: number;
  exposure: number;
}

export interface HuntInput {
  sheet: Sheet;
  clan: string;
  bloodMax: number;
  /** Self-Control (eller Instinct). */
  selfControl: number;
  area: HuntArea;
  rights: HuntRights;
  method: HuntMethodId;
  /** Hur många blod rollpersonen vill dricka. Mer än 2 skadar bytet. */
  desired: number;
  /** Misslyckade jaktslag tidigare i natt i samma område: +1 svårighet per styck. */
  failuresTonight: number;
  /** Vilja för en automatisk framgång. */
  willpower?: boolean;
  /** Backgrounds som påverkar jakten. */
  backgrounds?: { fame?: number; domain?: number; herd?: number };
}

export type Complication = "witness" | "camera" | "struggle";

export interface HuntOutcome {
  roll: Roll;
  difficulty: number;
  /** Krävdes ett hungerprov, och hur gick det? */
  hunger: { required: boolean; roll?: Roll; lostControl: boolean };
  blood: number;
  /** Bytets tillstånd efter måltiden. */
  vessel: "fine" | "weak" | "hospital" | "dead" | "none";
  complication: Complication | null;
  exposureDelta: number;
  traces: {
    kind: "poaching" | "witness" | "recording" | "vessel_harmed" | "vessel_dead";
    severity: number;
  }[];
  /** En död människa tynger samvetet. Degenerationsprovet görs av spelledaren tills vidare. */
  humanityCheck: boolean;
}

/** Vanlig vuxen människa: 10 blod, säkert uttag 2. Vid 5 behövs sjukhusvård. Vid 10 dör hon. */
export const VESSEL = { blood: 10, safe: 2, hospital: 5 } as const;

export function exposureModifier(exposure: number): { add: number; floor: number } {
  if (exposure >= 7) return { add: 0, floor: 8 };
  if (exposure >= 5) return { add: 2, floor: 0 };
  if (exposure >= 3) return { add: 1, floor: 0 };
  return { add: 0, floor: 0 };
}

export function huntDifficulty(input: Omit<HuntInput, "desired" | "willpower">): number {
  const { sheet, area } = input;
  const bg = input.backgrounds ?? {};
  const em = exposureModifier(area.exposure);
  let diff = area.huntDifficulty + em.add + (area.capacityLeft <= 0 ? 2 : 0) + input.failuresTonight;
  if (input.clan === "nosferatu" && (sheet.disciplines.obfuscate ?? 0) === 0) diff += 2;
  if (sheet.humanity <= 4) diff += 1;
  // Fame och Domain (i egen domän) sänker svårigheten, men aldrig under 3.
  diff -= (bg.fame ?? 0) + (input.rights === "domain" ? (bg.domain ?? 0) : 0);
  diff = Math.max(diff, em.floor);
  return Math.max(3, diff);
}

/** Förutsättningarna före en jakt (M4 efter granskningen): pott, svårighet och varför, i spelets ord. */
export interface HuntPreview {
  pool: number;
  difficulty: number;
  /** Chansen att hitta ett byte, i ord. */
  chance: string;
  reasons: string[];
}

export function huntPreview(input: Omit<HuntInput, "desired" | "willpower">): HuntPreview | Denied {
  if (input.rights === "forbidden") return deny("SCENE_RULE", "Jakt är förbjuden här.");
  const m = HUNT_METHODS[input.method];
  if (!m) return deny("INVALID", "Okänt sätt att jaga.");
  const { sheet, area } = input;
  const bg = input.backgrounds ?? {};
  const em = exposureModifier(area.exposure);
  const reasons: string[] = [];
  if (em.add) reasons.push(`Området är oroligt (+${em.add})`);
  if (em.floor) reasons.push(`Polisen är överallt: aldrig under ${em.floor}`);
  if (area.capacityLeft <= 0) reasons.push("Bytet är slut här i natt (+2)");
  if (input.failuresTonight)
    reasons.push(
      `${input.failuresTonight === 1 ? "Ett misslyckat försök" : `${input.failuresTonight} misslyckade försök`} här i natt (+${input.failuresTonight})`,
    );
  if (input.clan === "nosferatu" && (sheet.disciplines.obfuscate ?? 0) === 0)
    reasons.push("Ditt utseende utan Döljande (+2)");
  if (sheet.humanity <= 4) reasons.push("Människor drar sig undan dig (+1)");
  if (bg.fame) reasons.push(`Ditt rykte (−${bg.fame})`);
  if (input.rights === "domain" && bg.domain) reasons.push(`Din domän (−${bg.domain})`);
  const pool = traitPool(sheet, m.pool[0], m.pool[1]) + (bg.herd ?? 0);
  if (bg.herd) reasons.push(`Din hjord (+${bg.herd} tärningar)`);
  const difficulty = huntDifficulty(input);
  return { pool, difficulty, chance: chanceLabel(chance({ pool, difficulty }).success), reasons };
}

export function hunt(input: HuntInput, rng: Rng): HuntOutcome | Denied {
  if (input.rights === "forbidden") return deny("SCENE_RULE", "Jakt är förbjuden här.");
  const missing = input.bloodMax - input.sheet.bloodCur;
  if (missing <= 0) return deny("INVALID", "Du är redan mätt.");
  if (!Number.isInteger(input.desired) || input.desired < 1)
    return deny("INVALID", "Hur mycket vill du dricka?");
  if (input.willpower && input.sheet.willpowerCur < 1)
    return deny("INSUFFICIENT_WILLPOWER", "Du har ingen Vilja kvar.");
  const m = HUNT_METHODS[input.method];
  if (!m) return deny("INVALID", "Okänt sätt att jaga.");

  const difficulty = huntDifficulty(input);
  const pool = traitPool(input.sheet, m.pool[0], m.pool[1]) + (input.backgrounds?.herd ?? 0);
  const r = roll({ pool, difficulty, willpower: input.willpower ?? false }, rng);

  const out: HuntOutcome = {
    roll: r,
    difficulty,
    hunger: { required: false, lostControl: false },
    blood: 0,
    vessel: "none",
    complication: null,
    exposureDelta: 0,
    traces: [],
    humanityCheck: false,
  };

  if (r.result === "botch") {
    const options: Complication[] = ["witness", "camera", "struggle"];
    out.complication = options[(rng.d10() - 1) % options.length]!;
    out.exposureDelta = 1 + (m.violent ? 1 : 0);
    if (out.complication === "witness") out.traces.push({ kind: "witness", severity: 1 });
    if (out.complication === "camera") out.traces.push({ kind: "recording", severity: 2 });
    return out;
  }
  if (r.result === "failure") return out;

  /* Bytet är fångat. Hunger: under 7 − Self-Control krävs ett prov mot svårighet 4. */
  const available = Math.min(VESSEL.blood, Math.max(0, input.area.capacityLeft), missing);
  if (available <= 0) return out;
  let drink = Math.min(input.desired, available);
  if (input.sheet.bloodCur < 7 - input.selfControl) {
    out.hunger.required = true;
    const hr = roll({ pool: Math.min(input.selfControl, input.sheet.bloodCur), difficulty: 4 }, rng);
    out.hunger.roll = hr;
    if (hr.result !== "success") {
      out.hunger.lostControl = true;
      drink = available; // dricker tills poolen är full, så långt bytet och området räcker
    }
  }
  out.blood = drink;
  if (drink >= VESSEL.blood) {
    out.vessel = "dead";
    out.exposureDelta += 2;
    out.traces.push({ kind: "vessel_dead", severity: 3 });
    out.humanityCheck = true;
  } else if (drink >= VESSEL.hospital) {
    out.vessel = "hospital";
    out.exposureDelta += 1;
    out.traces.push({ kind: "vessel_harmed", severity: 2 });
  } else if (drink > VESSEL.safe) {
    out.vessel = "weak";
    out.traces.push({ kind: "vessel_harmed", severity: 1 });
  } else {
    out.vessel = "fine";
  }
  if (input.rights === "none") out.traces.push({ kind: "poaching", severity: 1 });
  return out;
}
