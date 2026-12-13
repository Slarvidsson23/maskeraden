/**
 * Personregistret räknat ur rollens berättelser: vilka hon har mött, hur många gånger och vad hon vet om dem.
 * Rent: bara berättelserna och de noder rollen har gått igenom (story_run.log). Används av spelservern för
 * Människorna och för de första mötena i scenen.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { type Del, delAvAr, type Person, personerI, vadRollenVet } from "./personer.ts";
import { tidFor } from "./tider.ts";
import { BOSTON_STORIES } from "./boston.ts";
import { EUROPA_STORIES } from "./europa.ts";
import { KARPATERNA_STORIES } from "./karpaterna.ts";
import { VIKTORIANSK_STORIES } from "./viktoriansk.ts";

/** Berättelserna där varje person står i någon nods present-lista. Räknas en gång. */
let STAR_I: Map<string, Set<string>> | null = null;
function starI(): Map<string, Set<string>> {
  if (STAR_I) return STAR_I;
  STAR_I = new Map();
  for (const s of [...KARPATERNA_STORIES, ...EUROPA_STORIES, ...VIKTORIANSK_STORIES, ...BOSTON_STORIES]) {
    const tid = tidFor(s.id);
    if (!tid) continue;
    for (const n of Object.values(s.nodes))
      for (const p of personerI("", n.present ?? [], delAvAr(tid.ar)))
        (STAR_I.get(p.namn) ?? STAR_I.set(p.namn, new Set()).get(p.namn)!).add(s.id);
  }
  return STAR_I;
}

/**
 * Är ett namn i texten ett möte? Ja om personen står i berättelsen någon gång, om berättelsen är en där hon är med
 * utan present-lista, eller om hon aldrig står i någon present-lista alls (gästerna vid middagen).
 */
function motsI(p: Person, storyId: string): boolean {
  const i = starI().get(p.namn);
  return !i || i.has(storyId) || (p.med ?? []).includes(storyId);
}

export interface KordaBerattelse {
  story_id: string;
  node_id: string;
  log: readonly { from?: string }[] | null;
}

export interface Kannedom {
  namn: string;
  /** Antal möten, efter regeln i personer.ts. */
  moten: number;
  /** Hur mycket rollen vet: antalet steg. */
  niva: number;
  /** Delen där rollen först mötte personen. */
  forstaDel: Del;
  /** Det rollen vet, steg för steg. */
  vet: string[];
  /** Berättelsen där de möttes först. */
  forst: string;
}

/** Noderna rollen har varit i, i ordning, utan dubbletter. */
export function besoktaNoder(run: KordaBerattelse): string[] {
  const ut: string[] = [];
  for (const l of run.log ?? []) if (l.from && !ut.includes(l.from)) ut.push(l.from);
  if (!ut.includes(run.node_id) && run.node_id !== "END") ut.push(run.node_id);
  return ut;
}

/** Personerna i en nod: de som står där och de som nämns i nodens text eller i någon av dess varianter. */
const NOD_CACHE = new Map<string, Person[]>();

export function personerINod(story: Story, nodeId: string): Person[] {
  // Svaret beror bara på berättelsen och noden, så det räknas en gång per process (svarstiderna, granskningen).
  const key = `${story.id}@${story.version}/${nodeId}`;
  const hit = NOD_CACHE.get(key);
  if (hit) return hit;
  const res = personerINodOcachad(story, nodeId);
  NOD_CACHE.set(key, res);
  return res;
}

function personerINodOcachad(story: Story, nodeId: string): Person[] {
  const node = story.nodes[nodeId];
  const tid = tidFor(story.id);
  if (!node || !tid) return [];
  const text = [node.text, ...(node.variants ?? []).map((v: { text: string }) => v.text)].join(" ");
  const present = personerI("", node.present ?? [], delAvAr(tid.ar)).map((p) => p.namn);
  return personerI(text, node.present ?? [], delAvAr(tid.ar)).filter(
    (p) => present.includes(p.namn) || motsI(p, story.id),
  );
}

/**
 * Registret efter de berättelser rollen har spelat. Ett möte per berättelse; minst tre noder med personen i samma
 * berättelse ger ett möte till. Ordningen är den rollen mötte dem i.
 */
export function registret(
  runs: readonly KordaBerattelse[],
  storyById: (id: string) => Story | undefined,
): Kannedom[] {
  const per = new Map<string, { person: Person; moten: number; forstaDel: Del; forst: string }>();
  for (const run of runs) {
    const story = storyById(run.story_id);
    const tid = tidFor(run.story_id);
    if (!story || !tid) continue;
    const antal = new Map<string, { person: Person; noder: number }>();
    for (const n of besoktaNoder(run))
      for (const p of personerINod(story, n)) {
        const a = antal.get(p.namn) ?? { person: p, noder: 0 };
        a.noder++;
        antal.set(p.namn, a);
      }
    for (const { person, noder } of antal.values()) {
      const k = per.get(person.namn) ?? { person, moten: 0, forstaDel: delAvAr(tid.ar), forst: story.title };
      k.moten += noder >= 3 ? 2 : 1;
      per.set(person.namn, k);
    }
  }
  return [...per.values()].map(({ person, moten, forstaDel, forst }) => {
    const vet = vadRollenVet(person, moten, forstaDel);
    return { namn: person.namn, moten, niva: vet.length, forstaDel, vet, forst };
  });
}

export interface Introduktion {
  namn: string;
  /** Första mötet, eller ett nytt möte där rollen lär sig mer. */
  slag: "forsta" | "mer";
  text: string;
}

/**
 * Det scenen ska säga om personerna i den nod rollen står i: första gången hon ser dem, eller det nya hon förstår
 * när de möts igen i en ny berättelse. Bara första noden i berättelsen där personen syns får en rad.
 */
export function introduktioner(
  fore: readonly Kannedom[],
  story: Story,
  besokta: readonly string[],
  nodeId: string,
): Introduktion[] {
  const tid = tidFor(story.id);
  if (!tid) return [];
  const del = delAvAr(tid.ar);
  const tidigare = new Set(
    besokta.filter((n) => n !== nodeId).flatMap((n) => personerINod(story, n).map((p) => p.namn)),
  );
  const ut: Introduktion[] = [];
  for (const p of personerINod(story, nodeId)) {
    if (tidigare.has(p.namn)) continue;
    const k = fore.find((x) => x.namn === p.namn);
    if (!k) {
      ut.push({ namn: p.namn, slag: "forsta", text: vadRollenVet(p, 1, del)[0]! });
      continue;
    }
    const vet = vadRollenVet(p, k.moten + 1, k.forstaDel);
    if (vet.length > k.niva) ut.push({ namn: p.namn, slag: "mer", text: vet[vet.length - 1]! });
  }
  return ut;
}
