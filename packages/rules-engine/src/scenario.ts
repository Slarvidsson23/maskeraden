/**
 * Scenarier (E1.11), enligt speldesigndokumentet avsnittet Scenarier.
 * Klockor, slutvillkor och ledtrådar. Spelledaren bekräftar alltid ett avslut.
 */
import type { Roll } from "./dice.ts";
import { roll } from "./dice.ts";
import type { Rng } from "./rng.ts";
import type { Attribute, Discipline, Sheet } from "./sheet.ts";
import { disciplineLevel } from "./sheet.ts";
import { traitPool } from "./physical.ts";
import { DECIDING_EFFECTS } from "./effects.ts";

export interface Clock {
  key: string;
  steps: number;
  value: number;
  /** Steg per kapitelskifte. */
  perChapter: number;
}

export interface EndCondition {
  kind: "clock_full" | "max_chapters";
  clock?: string;
}

export function advanceClock(c: Clock, by: number): Clock {
  return { ...c, value: Math.max(0, Math.min(c.steps, c.value + by)) };
}

/** Vid kapitelskiftet: klockor flyttas, och servern föreslår avslut om ett villkor är uppfyllt. */
export function chapterTick(
  clocks: readonly Clock[],
  chaptersRun: number,
  maxChapters: number,
): { clocks: Clock[]; proposeEnd: string | null } {
  const next = clocks.map((c) => advanceClock(c, c.perChapter));
  const full = next.find((c) => c.value >= c.steps);
  if (full) return { clocks: next, proposeEnd: `clock:${full.key}` };
  if (chaptersRun >= maxChapters) return { clocks: next, proposeEnd: "max_chapters" };
  return { clocks: next, proposeEnd: null };
}

export interface ClueRequirement {
  pool?: readonly [Attribute, string];
  difficulty?: number;
  discipline?: { name: Discipline; min: number };
}

/** Kan rollpersonen leta efter ledtråden alls? (Utan Auspex 3 går ett föremåls minne inte att läsa.) */
export function canSeek(sheet: Sheet, req: ClueRequirement): boolean {
  return !req.discipline || disciplineLevel(sheet, req.discipline.name) >= req.discipline.min;
}

/** Letar efter en ledtråd. Utan slag hittas den av den som uppfyller kraven. */
export function seekClue(
  sheet: Sheet,
  req: ClueRequirement,
  rng: Rng,
): { found: boolean; roll: Roll | null } {
  if (!canSeek(sheet, req)) return { found: false, roll: null };
  if (!req.pool) return { found: true, roll: null };
  const r = roll({ pool: traitPool(sheet, req.pool[0], req.pool[1]), difficulty: req.difficulty ?? 6 }, rng);
  return { found: r.result === "success", roll: r };
}

export const SCENARIO_STATUSES = [
  "draft",
  "planned",
  "active",
  "resolution",
  "epilogue",
  "archived",
] as const;
export type ScenarioStatus = (typeof SCENARIO_STATUSES)[number];

const NEXT: Record<ScenarioStatus, ScenarioStatus | null> = {
  draft: "planned",
  planned: "active",
  active: "resolution",
  resolution: "epilogue",
  epilogue: "archived",
  archived: null,
};

/** Livscykeln: Utkast → Planerat → Aktivt → Upplösning → Epilog → Arkiverat. */
export function nextStatus(s: ScenarioStatus): ScenarioStatus | null {
  return NEXT[s];
}

/**
 * En vändpunkt: när en klocka passerar ett värde händer något i staden. Den inträffar en gång, både när
 * klockan når värdet och när den hoppar förbi det.
 */
export interface Turn {
  key: string;
  clock: string;
  at: number;
  direction: "up" | "down";
  fired: boolean;
}

/** Vilka vändpunkter inträffar när klockan går från `before` till `after`? */
export function turnsCrossed(turns: readonly Turn[], clock: string, before: number, after: number): Turn[] {
  return turns
    .filter(
      (t) =>
        !t.fired &&
        t.clock === clock &&
        (t.direction === "up" ? before < t.at && after >= t.at : before > t.at && after <= t.at),
    )
    .sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));
}

/** Når ringen staden i natt? Den räknar olika rollpersoner och når staden en gång. */
export function rippleDue(marks: number, threshold: number, fired: boolean): boolean {
  return !fired && marks >= threshold;
}

/** En vändpunkt eller ring öppnar möjligheter men avgör aldrig själv en persons skuld. */
export function turnProblem(effects: readonly { type: string }[]): string | null {
  const bad = effects.find((e) => DECIDING_EFFECTS.includes(e.type));
  return bad ? "En vändpunkt avgör aldrig själv. Lägg ett förslag hos spelledningen i stället." : null;
}
