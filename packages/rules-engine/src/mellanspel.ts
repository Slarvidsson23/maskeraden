/**
 * Mellanspelet (G8 i utvecklingsplanen för Giovannikrönikan). Mellan delarna går det år, ibland sekler. Rollen
 * förs över till nästa del som en ny rad (carry_character), och spelaren berättar vad som hände under åren med några
 * frågor, fördelar de fripoäng tiden har gett och får flytta några punkter mellan förmågor och mellan bakgrunder.
 *
 * Strukturen är densamma vid varje tidshopp: mellan del I och II (222 år, 30 fripoäng), mellan 1666 och 1848 och
 * mellan 1848 och 1882 i del III, och de tre hoppen i del IV. Innehållet står i paketet content; här finns bara
 * reglerna, utan slump, klocka eller databas.
 */
import type { ClanId } from "./catalog.ts";
import { BACKGROUNDS, CLANS, VIRTUES } from "./catalog.ts";
import { FREEBIE_COST } from "./creation.ts";
import { type EraId, eraAbilities } from "./epok.ts";
import { ATTRIBUTES, DISCIPLINES } from "./sheet.ts";
import type { AgeTier } from "./alder.ts";

/** Ett svar i mellanspelet: en kort minnesbild och vad den ger. Inget av det kostar fripoäng. */
export interface InterludeOption {
  id: string;
  label: string;
  /** Vad som hände, skrivet till spelaren. Visas efter valet och sparas som minne i nästa del. */
  text: string;
  /** Arvsnycklar som skrivs för den nya rollen, med delens prefix (giovanni-2: osv.). */
  legacy?: readonly string[];
  /** Språk rollen lärde sig under åren. */
  languages?: readonly string[];
  /** Punkter som åren gav utan kostnad, till exempel en punkt i Etikett efter ett sekel i salongerna. */
  grants?: readonly FreebiePurchase[];
  /** Svaret syns bara för den som har den här arvsnyckeln från förra delen, eller någon av dem i en lista. */
  requires?: string | readonly string[];
  /** Svaret syns inte för den som har den här arvsnyckeln, eller någon av dem i en lista. */
  unless?: string | readonly string[];
  /** Platsen (slug i mallen) rollen vaknar på efter det här svaret, i stället för mellanspelets. */
  arrival?: string;
}

export interface InterludeQuestion {
  id: string;
  text: string;
  options: readonly InterludeOption[];
  /**
   * Frågan ställs bara till den som har någon av arvsnycklarna (provspelet 13 december: frågan om svepningen
   * ställdes till den som aldrig fick den).
   */
  requires?: string | readonly string[];
}

const anyOf = (keys: string | readonly string[], legacy: readonly string[]) =>
  (typeof keys === "string" ? [keys] : keys).some((k) => legacy.includes(k));

/** Ställs frågan till den här rollen? */
export function questionAsked(q: InterludeQuestion, legacy: readonly string[]): boolean {
  return !q.requires || anyOf(q.requires, legacy);
}

export interface Interlude {
  id: string;
  /** Delen rollen kommer från, och den hon går till. */
  from: number;
  to: number;
  /** Världsmallen nästa del spelas i. */
  template: string;
  era: EraId;
  years: number;
  /** Fripoäng som tiden ger, enligt boken. */
  freebies: number;
  /** Hur många punkter som får flyttas mellan förmågor och mellan bakgrunder. */
  moveLimit: number;
  title: string;
  intro: string;
  questions: readonly InterludeQuestion[];
  outro: string;
  /** Platsen (slug i mallen) rollen vaknar på. Ett svar kan ange en annan. */
  arrival: string;
  /**
   * Hur länge rollen har varit vampyr efter hoppet, för åldersklassen. Saknas det räknas bara hoppets år, som
   * mellan del I och II där rollen var nyss förvandlad.
   */
  undeadYears?: number;
  /**
   * Det rollen bär med sig från förra delen: en mening för varje arvsnyckel hon har, före frågorna (granskningen
   * 13 december: mellanspelen läste bara några få av rollens val).
   */
  recall?: readonly { legacy: string; text: string }[];
}

/** Platsen rollen vaknar på: det sista svaret som anger en, annars mellanspelets. */
export function arrivalOf(interlude: Interlude, chosen: readonly InterludeOption[]): string {
  return [...chosen].reverse().find((o) => o.arrival)?.arrival ?? interlude.arrival;
}

/** Åldersklassen efter mellanspelet. */
export function ageTierOf(interlude: Interlude): AgeTier {
  return ageTierAfter(interlude.undeadYears ?? interlude.years);
}

export type PointKind =
  "attribute" | "ability" | "discipline" | "background" | "virtue" | "humanity" | "willpower";

/** Ett köp med fripoäng: så många punkter i det värdet. Humanity och Willpower har ingen nyckel. */
export interface FreebiePurchase {
  kind: PointKind;
  key?: string;
  dots: number;
}

/** En flytt: punkter från ett värde till ett annat i samma grupp. Kostar inga fripoäng. */
export interface PointMove {
  kind: "ability" | "background";
  from: string;
  to: string;
  dots: number;
}

/** De värden mellanspelet rör: siffrorna på rollformuläret. */
export interface SheetPoints {
  attributes: Record<string, number>;
  abilities: Record<string, number>;
  disciplines: Record<string, number>;
  backgrounds: Record<string, number>;
  virtues: Record<string, number>;
  humanity: number;
  willpower: number;
}

export interface InterludeRules {
  freebies: number;
  moveLimit: number;
  era: EraId;
  clan: ClanId;
  /** Högsta värde för egenskaper, förmågor, discipliner och bakgrunder. V20 för generation 7 och högre: 5. */
  max?: number;
}

export interface InterludeResult {
  ok: boolean;
  sheet: SheetPoints;
  spent: number;
  moved: number;
  issues: string[];
}

const KIND_LABEL: Record<PointKind, string> = {
  attribute: "egenskap",
  ability: "förmåga",
  discipline: "disciplin",
  background: "bakgrund",
  virtue: "dygd",
  humanity: "Mänsklighet",
  willpower: "Vilja",
};

function copy(sheet: SheetPoints): SheetPoints {
  return {
    attributes: { ...sheet.attributes },
    abilities: { ...sheet.abilities },
    disciplines: { ...sheet.disciplines },
    backgrounds: { ...sheet.backgrounds },
    virtues: { ...sheet.virtues },
    humanity: sheet.humanity,
    willpower: sheet.willpower,
  };
}

/** Kostnaden i fripoäng för ett köp. */
export function purchaseCost(p: FreebiePurchase): number {
  return FREEBIE_COST[p.kind] * Math.max(0, p.dots);
}

/** Om ett värde får köpas i epoken och klanen. Discipliner utanför klanen får köpas bara om rollen redan har dem. */
function validKey(
  kind: PointKind,
  key: string | undefined,
  sheet: SheetPoints,
  rules: InterludeRules,
): boolean {
  if (kind === "humanity" || kind === "willpower") return key === undefined;
  if (!key) return false;
  switch (kind) {
    case "attribute":
      return (ATTRIBUTES as readonly string[]).includes(key);
    case "ability":
      return eraAbilities(rules.era).includes(key);
    case "discipline":
      return (
        (DISCIPLINES as readonly string[]).includes(key) &&
        ((CLANS[rules.clan].disciplines as readonly string[]).includes(key) ||
          (sheet.disciplines[key] ?? 0) > 0)
      );
    case "background":
      // Generation köps inte i ett mellanspel: blodet blir inte tunnare eller tjockare av att åren går.
      return (BACKGROUNDS as readonly string[]).includes(key) && key !== "generation";
    case "virtue":
      return (VIRTUES as readonly string[]).includes(key);
  }
}

function group(
  sheet: SheetPoints,
  kind: Exclude<PointKind, "humanity" | "willpower">,
): Record<string, number> {
  switch (kind) {
    case "attribute":
      return sheet.attributes;
    case "ability":
      return sheet.abilities;
    case "discipline":
      return sheet.disciplines;
    case "background":
      return sheet.backgrounds;
    case "virtue":
      return sheet.virtues;
  }
}

/** Lägger till punkter utan kostnad, till exempel det ett svar i mellanspelet ger. Taket gäller ändå. */
export function grantPoints(
  sheet: SheetPoints,
  grants: readonly FreebiePurchase[],
  rules: InterludeRules,
): SheetPoints {
  const out = copy(sheet);
  const max = rules.max ?? 5;
  for (const g of grants) {
    if (g.dots <= 0 || !validKey(g.kind, g.key, out, rules)) continue;
    if (g.kind === "humanity") out.humanity = Math.min(10, out.humanity + g.dots);
    else if (g.kind === "willpower") out.willpower = Math.min(10, out.willpower + g.dots);
    else {
      const grp = group(out, g.kind);
      grp[g.key!] = Math.min(max, (grp[g.key!] ?? 0) + g.dots);
    }
  }
  return out;
}

/**
 * Mellanspelets poäng: först flyttarna, sedan köpen. Allt prövas mot reglerna och resultatet är ett nytt
 * rollformulär; det gamla ändras inte. Ett fel stoppar inte de andra kontrollerna, så alla fel kommer på en gång.
 */
export function applyInterlude(
  sheet: SheetPoints,
  purchases: readonly FreebiePurchase[],
  moves: readonly PointMove[],
  rules: InterludeRules,
): InterludeResult {
  const issues: string[] = [];
  const out = copy(sheet);
  const max = rules.max ?? 5;

  let moved = 0;
  for (const m of moves) {
    if (!Number.isInteger(m.dots) || m.dots <= 0) {
      issues.push("En flytt måste vara minst en hel punkt.");
      continue;
    }
    if (m.from === m.to) {
      issues.push("En punkt kan inte flyttas till samma värde.");
      continue;
    }
    if (!validKey(m.kind, m.from, out, rules) || !validKey(m.kind, m.to, out, rules)) {
      issues.push(`Den ${KIND_LABEL[m.kind]}en finns inte i den här tiden.`);
      continue;
    }
    const grp = group(out, m.kind);
    if ((grp[m.from] ?? 0) < m.dots) {
      issues.push(`Det finns inte ${m.dots} punkter att flytta från ${m.from}.`);
      continue;
    }
    if ((grp[m.to] ?? 0) + m.dots > max) {
      issues.push(`${m.to} kan inte bli högre än ${max}.`);
      continue;
    }
    grp[m.from] = (grp[m.from] ?? 0) - m.dots;
    if (grp[m.from] === 0) delete grp[m.from];
    grp[m.to] = (grp[m.to] ?? 0) + m.dots;
    moved += m.dots;
  }
  if (moved > rules.moveLimit)
    issues.push(`Du får flytta högst ${rules.moveLimit} punkter. Du har flyttat ${moved}.`);

  let spent = 0;
  for (const p of purchases) {
    if (!Number.isInteger(p.dots) || p.dots <= 0) {
      issues.push("Ett köp måste vara minst en hel punkt.");
      continue;
    }
    if (!validKey(p.kind, p.key, out, rules)) {
      issues.push(
        p.kind === "discipline"
          ? "Den disciplinen kan du inte köpa: den hör inte till din klan och du har den inte."
          : `Den ${KIND_LABEL[p.kind]}en finns inte i den här tiden.`,
      );
      continue;
    }
    if (p.kind === "humanity") {
      if (out.humanity + p.dots > 10) issues.push("Mänsklighet kan inte bli högre än 10.");
      else out.humanity += p.dots;
    } else if (p.kind === "willpower") {
      if (out.willpower + p.dots > 10) issues.push("Vilja kan inte bli högre än 10.");
      else out.willpower += p.dots;
    } else {
      const grp = group(out, p.kind);
      if ((grp[p.key!] ?? 0) + p.dots > max) {
        issues.push(`${p.key} kan inte bli högre än ${max}.`);
        continue;
      }
      grp[p.key!] = (grp[p.key!] ?? 0) + p.dots;
    }
    spent += purchaseCost(p);
  }
  if (spent > rules.freebies) issues.push(`Det kostar ${spent} fripoäng. Du har ${rules.freebies}.`);

  return { ok: issues.length === 0, sheet: out, spent, moved, issues };
}

/** Åldersklassen efter så många år som vampyr. */
export function ageTierAfter(yearsUndead: number): AgeTier {
  if (yearsUndead < 1) return "fledgling";
  if (yearsUndead < 100) return "neonate";
  if (yearsUndead < 350) return "ancilla";
  return "elder";
}

/** Slitage efter ett tidshopp: ett vilande föremål slits en punkt per sekel, ett som bars två. Tio är förstört. */
export function wearAfter(wear: number, years: number, worn: boolean): number {
  const per = worn ? 2 : 1;
  return Math.min(10, wear + Math.floor(years / 100) * per);
}

/** Svaren spelaren får se: de som kräver en arvsnyckel hon har, och inte de som stängs av en hon har. */
export function interludeOptions(q: InterludeQuestion, legacy: readonly string[]): InterludeOption[] {
  return q.options.filter(
    (o) => (!o.requires || anyOf(o.requires, legacy)) && (!o.unless || !anyOf(o.unless, legacy)),
  );
}

export interface InterludeAnswers {
  ok: boolean;
  chosen: InterludeOption[];
  error?: string;
}

/** Prövar svaren: ett svar per fråga, och bara svar spelaren fick se. */
export function checkInterludeAnswers(
  interlude: Interlude,
  answers: Readonly<Record<string, string>>,
  legacy: readonly string[],
): InterludeAnswers {
  const chosen: InterludeOption[] = [];
  for (const q of interlude.questions) {
    if (!questionAsked(q, legacy)) continue;
    const pick = answers[q.id];
    const opt = interludeOptions(q, legacy).find((o) => o.id === pick);
    if (!opt) return { ok: false, chosen, error: `Svara på frågan: ${q.text}` };
    chosen.push(opt);
  }
  return { ok: true, chosen };
}
