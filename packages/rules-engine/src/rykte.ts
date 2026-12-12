/**
 * Rykte, epitet, statusar och rykten (12 december). Allt räknas fram ur en logg av handlingar: vad rollen gjorde,
 * inför vem och vilken natt. Ingenting sätts för hand. Spelaren ser bara ord, aldrig talen.
 *
 * - Handlingar (DEEDS): vad en gärning flyttar, hur synlig den är, vilka kretsar den når och hur fort den bleknar.
 * - Rykteslinjer (reputation): hur hovet, gatan, klanen och människorna ser på rollen, sex linjer från −3 till +3.
 * - Epitet (EPITHETS, epithetStep): namn som någon annan ger, med livscykeln viskat → fäst → buret → blekt → borta,
 *   eller förlorat när rollen gör tvärtom. Ärr är negativa epitet som sitter längre.
 * - Statusar (STATUSES, statuses): lägen med en början och ett slut, och spelaren ser alltid hur de tar slut.
 * - Rykten (rumors): det som sägs om en handling. Sprids, växer, matas, motsägs och dör.
 *
 * Rent: ingen slump, ingen klocka. Nätter räknas som heltal (dagnummer i rollens tid).
 */
import type { Gender } from "./klanstart.ts";

export type Circle = "hovet" | "gatan" | "klanen" | "manniskorna";
export type Track = "ord" | "mod" | "omsorg" | "diskretion" | "lojalitet" | "makt";
export type DeedVisibility = "privat" | "vittnen" | "offentlig";

export const CIRCLES: readonly Circle[] = ["hovet", "gatan", "klanen", "manniskorna"];
export const TRACKS: readonly Track[] = ["ord", "mod", "omsorg", "diskretion", "lojalitet", "makt"];

export const CIRCLE_LABEL: Record<Circle, string> = {
  hovet: "Hovet",
  gatan: "Gatan",
  klanen: "Klanen",
  manniskorna: "Människorna",
};

/** Var något hörs eller sägs: ”i hovet”, ”på gatan”. */
export const CIRCLE_WHERE: Record<Circle, string> = {
  hovet: "i hovet",
  gatan: "på gatan",
  klanen: "i klanen",
  manniskorna: "bland människorna",
};

export interface DeedInfo {
  label: string;
  tracks: Partial<Record<Track, number>>;
  visibility: DeedVisibility;
  circles: readonly Circle[];
  /** Nätter tills handlingen väger hälften. */
  halfLife: number;
  /** Vad som sägs, och hur det växer för varje krets ryktet når. */
  rumor?: readonly string[];
  /** Kan bara lyfta en linje upp till noll: lindrar, gör inte ogjort (upprättelse). */
  capAtZero?: boolean;
}

export const DEEDS = {
  "holl-ord": {
    label: "Höll sitt ord inför hovet",
    tracks: { ord: 1 },
    visibility: "offentlig",
    circles: ["hovet"],
    halfLife: 14,
    rumor: ["Hen höll vad hen lovade inför hovet.", "Hens ord går att bygga på."],
  },
  "brot-lofte": {
    label: "Bröt ett löfte",
    tracks: { ord: -2 },
    visibility: "vittnen",
    circles: ["manniskorna"],
    halfLife: 21,
    rumor: [
      "Hen lovade och kom inte.",
      "Hens löften är inget värda.",
      "Hen ljuger för dem som litar på hen.",
    ],
  },
  "talade-sanning": {
    label: "Talade sanning inför hovet",
    tracks: { ord: 1, mod: 1 },
    visibility: "offentlig",
    circles: ["hovet"],
    halfLife: 10,
    rumor: ["Hen sa som det var, inför alla.", "Hen är en av få som inte ljuger vid hovet."],
  },
  "lade-skulden": {
    label: "Lade skulden på någon annan",
    tracks: { ord: -1, lojalitet: -1 },
    visibility: "offentlig",
    circles: ["hovet", "gatan"],
    halfLife: 21,
    rumor: ["Hen lade skulden på vittnet.", "Hen offrar den som står närmast.", "Hen säljer vem som helst."],
  },
  trotsade: {
    label: "Trotsade en överordnad",
    tracks: { mod: 1, lojalitet: -1 },
    visibility: "offentlig",
    circles: ["hovet", "gatan"],
    halfLife: 10,
    rumor: ["Hen sa emot sheriffen, högt.", "Hen är inte rädd för hovet."],
  },
  "stod-bakom": {
    label: "Stod bakom sin överordnade",
    tracks: { lojalitet: 1 },
    visibility: "offentlig",
    circles: ["hovet"],
    halfLife: 10,
    rumor: ["Hen talade för hovets folk.", "Hen är någons skugga."],
  },
  uteblev: {
    label: "Uteblev från hovet",
    tracks: { makt: -1, lojalitet: -1 },
    visibility: "offentlig",
    circles: ["hovet"],
    halfLife: 7,
    rumor: ["Hen kom inte när hovet sammanträdde.", "Hen bryr sig inte om hovet."],
  },
  "sedd-i-salongen": {
    label: "Blev sedd i salongen",
    tracks: { makt: 1 },
    visibility: "offentlig",
    circles: ["hovet"],
    halfLife: 5,
    rumor: ["Henrietta presenterade hen i sin salong."],
  },
  medlade: {
    label: "Medlade inför hovet",
    tracks: { ord: 1, makt: 1 },
    visibility: "offentlig",
    circles: ["hovet"],
    halfLife: 10,
  },
  "skyddade-manniska": {
    label: "Skyddade en människa",
    tracks: { omsorg: 1 },
    visibility: "vittnen",
    circles: ["manniskorna", "gatan"],
    halfLife: 10,
    rumor: ["Hen hjälpte en som ingen annan såg."],
  },
  "skadade-manniska": {
    label: "Skadade en människa",
    tracks: { omsorg: -2 },
    visibility: "privat",
    circles: ["manniskorna"],
    halfLife: 21,
    rumor: ["Någon har skadat en av våra.", "Det finns någon som tar av oss på natten."],
  },
  "jagade-bland-utsatta": {
    label: "Jagade bland de utsatta",
    tracks: { omsorg: -1, diskretion: -1 },
    visibility: "vittnen",
    circles: ["gatan", "manniskorna"],
    halfLife: 21,
    rumor: ["Hen jagar i brödkön.", "Hen tar av dem ingen saknar.", "Hen tömmer de fattiga."],
  },
  "svek-bandet": {
    label: "Gjorde den hen älskar illa",
    tracks: { omsorg: -1, lojalitet: -1 },
    visibility: "privat",
    circles: ["manniskorna"],
    halfLife: 21,
  },
  "stod-vid-bandet": {
    label: "Stod vid den hen älskar",
    tracks: { omsorg: 1, lojalitet: 1 },
    visibility: "privat",
    circles: ["manniskorna"],
    halfLife: 14,
  },
  "holl-tyst": {
    label: "Höll tyst om en hemlighet",
    tracks: { diskretion: 1 },
    visibility: "privat",
    circles: ["klanen"],
    halfLife: 14,
  },
  pressade: {
    label: "Pressade någon med en hemlighet",
    tracks: { diskretion: -1, makt: 1 },
    visibility: "vittnen",
    circles: ["gatan", "klanen"],
    halfLife: 21,
    rumor: ["Hen vet saker och använder dem.", "Ingen hemlighet är säker hos hen."],
  },
  "betalade-tjanst": {
    label: "Betalade en tjänst",
    tracks: { ord: 1 },
    visibility: "vittnen",
    circles: ["hovet"],
    halfLife: 10,
  },
  "vagrade-betala": {
    label: "Vägrade betala en tjänst",
    tracks: { ord: -2, lojalitet: -1 },
    visibility: "offentlig",
    circles: ["hovet", "gatan"],
    halfLife: 28,
    rumor: ["Hen betalar inte det hen är skyldig.", "Hens skulder är andras problem."],
  },
  "generos-mot-folket": {
    label: "Var generös mot sitt folk",
    tracks: { omsorg: 1, lojalitet: 1 },
    visibility: "vittnen",
    circles: ["gatan"],
    halfLife: 10,
    rumor: ["Hen tar hand om dem som arbetar för hen."],
  },
  "sog-ut": {
    label: "Sög ut en rörelse",
    tracks: { omsorg: -1, makt: 1 },
    visibility: "vittnen",
    circles: ["gatan"],
    halfLife: 21,
    rumor: ["Någon tömmer rörelsen, och personalen får betala.", "Hen äter upp det hen äger."],
  },
  "offrade-tjanare": {
    label: "Lät en tjänare ta fallet",
    tracks: { lojalitet: -2 },
    visibility: "vittnen",
    circles: ["gatan", "klanen"],
    halfLife: 28,
    rumor: ["Hens folk får ta smällen."],
  },
  "skyddade-tjanare": {
    label: "Skyddade sin tjänare",
    tracks: { lojalitet: 1 },
    visibility: "vittnen",
    circles: ["gatan", "klanen"],
    halfLife: 10,
  },
  "brot-maskeraden": {
    label: "Bröt maskeraden",
    tracks: { diskretion: -2 },
    visibility: "vittnen",
    circles: ["hovet", "gatan"],
    halfLife: 28,
    rumor: ["Någon har synts.", "Hen är en fara för oss alla."],
  },
  "lat-nykomling-do": {
    label: "Lät en nykomling dö",
    tracks: { omsorg: -1, lojalitet: -1 },
    visibility: "vittnen",
    circles: ["gatan"],
    halfLife: 21,
    rumor: ["Hen lät en ny gå under."],
  },
  "gav-gava": {
    label: "Gav en gåva vid hovet",
    tracks: { makt: 1 },
    visibility: "offentlig",
    circles: ["hovet"],
    halfLife: 5,
  },
  "avslojade-logn": {
    label: "Avslöjade en lögn inför hovet",
    tracks: { ord: 1, makt: 1 },
    visibility: "offentlig",
    circles: ["hovet"],
    halfLife: 14,
    rumor: ["Hen hade papper på det.", "Hen vet mer än hovet."],
  },
  gottgjorde: {
    label: "Gottgjorde det hen hade gjort",
    tracks: { omsorg: 1 },
    visibility: "vittnen",
    circles: ["manniskorna"],
    halfLife: 14,
    capAtZero: true,
  },
  anmald: {
    label: "Blev anmäld av någon i sin egen rörelse",
    tracks: { diskretion: -2 },
    visibility: "vittnen",
    circles: ["hovet"],
    halfLife: 14,
    rumor: ["Någon har gått till sheriffen med hens namn."],
  },
} as const satisfies Record<string, DeedInfo>;

export type DeedId = keyof typeof DEEDS;

export function isDeed(id: string): id is DeedId {
  return id in DEEDS;
}

/** En rad i loggen. `circles` ersätter handlingens egna kretsar när berättelsen vet bättre. */
export interface DeedEntry {
  deed: DeedId;
  night: number;
  circles?: readonly Circle[];
}

export type Reputation = Record<Circle, Record<Track, number>>;

/** Vad klanen väger: klanens egna linjer räknas dubbelt i kretsen Klanen. */
export const CLAN_VALUES: Readonly<Record<string, readonly Track[]>> = {
  ventrue: ["ord", "makt"],
  brujah: ["mod", "lojalitet"],
  toreador: ["makt", "diskretion"],
  nosferatu: ["diskretion"],
  malkavian: ["diskretion", "mod"],
};

/** Vad kretsen ser alls. Hovet bryr sig om grymhet först när den hotar maskeraden. */
const CIRCLE_SEES: Record<Circle, readonly Track[]> = {
  hovet: ["ord", "mod", "diskretion", "lojalitet", "makt"],
  gatan: ["ord", "mod", "omsorg", "diskretion", "lojalitet", "makt"],
  klanen: ["ord", "mod", "omsorg", "diskretion", "lojalitet", "makt"],
  manniskorna: ["ord", "omsorg"],
};

const round1 = (n: number) => Math.round(n * 10) / 10;

function empty(): Reputation {
  return Object.fromEntries(
    CIRCLES.map((c) => [c, Object.fromEntries(TRACKS.map((t) => [t, 0]))]),
  ) as Reputation;
}

/** Vikten av en handling `age` nätter efteråt. */
export function weightAt(deed: DeedId, age: number): number {
  return Math.pow(0.5, Math.max(0, age) / DEEDS[deed].halfLife);
}

/** Hur kretsarna ser på rollen nu, av loggen. Rykten väger med halv vikt i kretsar som inte såg handlingen. */
export function reputation(log: readonly DeedEntry[], now: number, clan?: string): Reputation {
  const rep = empty();
  const lift = empty(); // det upprättelser har lyft, som inte får ta en linje över noll
  for (const e of log) {
    const info: DeedInfo = DEEDS[e.deed];
    const w = weightAt(e.deed, now - e.night);
    for (const c of e.circles ?? info.circles)
      for (const [t, v] of Object.entries(info.tracks) as [Track, number][]) {
        if (!CIRCLE_SEES[c].includes(t)) continue;
        const k = c === "klanen" && clan && CLAN_VALUES[clan]?.includes(t) ? 2 : 1;
        if (info.capAtZero && v > 0) lift[c][t] += v * w * k;
        else rep[c][t] += v * w * k;
      }
  }
  for (const c of CIRCLES)
    for (const t of TRACKS) {
      const base = rep[c][t];
      const lifted = base < 0 ? Math.min(0, base + lift[c][t]) : base;
      rep[c][t] = Math.max(-3, Math.min(3, round1(lifted)));
    }
  return rep;
}

/** Vet kretsen något alls om rollen? */
export function knownIn(log: readonly DeedEntry[], circle: Circle): boolean {
  return log.some((e) => (e.circles ?? DEEDS[e.deed].circles).includes(circle));
}

const WORDS: Record<Track, [string, string, string, string]> = {
  // +3, +1, −1, −3
  ord: ["ett ord man bygger på", "pålitlig", "opålitlig", "en som bräcker sitt ord"],
  mod: ["orubblig", "modig", "försiktig", "feg"],
  omsorg: ["barmhärtig", "omtänksam", "hård", "grym"],
  diskretion: ["en grav", "diskret", "pratsam", "en fara för maskeraden"],
  lojalitet: ["trogen in i döden", "lojal", "osäker", "förrädisk"],
  makt: ["en att räkna med", "på väg uppåt", "obetydlig", "ingen"],
};

/** Ordet för en linje, eller null när kretsen inte har någon mening om den. */
export function trackWord(t: Track, v: number): string | null {
  if (v >= 2.5) return WORDS[t][0];
  if (v >= 0.5) return WORDS[t][1];
  if (v <= -2.5) return WORDS[t][3];
  if (v <= -0.5) return WORDS[t][2];
  return null;
}

/** En mening per krets: de två linjer rollen sticker ut mest på. */
export function circleLine(circle: Circle, rep: Reputation, known: boolean): string {
  if (!known) return `${CIRCLE_LABEL[circle]}: ingen där har en mening om dig än.`;
  const words = TRACKS.map((t) => ({ t, v: rep[circle][t], w: trackWord(t, rep[circle][t]) }))
    .filter((x) => x.w)
    .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
    .slice(0, 2)
    .map((x) => x.w!);
  if (words.length === 0)
    return circle === "manniskorna"
      ? "Människorna: någon man inte vet var man har."
      : `${CIRCLE_LABEL[circle]}: de vet vem du är, men har inte bestämt sig.`;
  return `${CIRCLE_LABEL[circle]} håller dig för ${words.join(" och ")}.`;
}

/* ---------------------------------------------------------------------------------------------------------------
 * Epitet
 * ------------------------------------------------------------------------------------------------------------- */

export interface EpithetInfo {
  text: Record<Gender, string>;
  circle: Circle;
  /** Linjerna som ska hålla, och gränsen. */
  when: readonly { track: Track; min?: number; max?: number }[];
  /** Vem som ger det, i spelets ord. */
  giver: string;
  /** Nätter utan förstärkning innan det bleknar. */
  fade: number;
  /** Handlingar som tar det på en gång. */
  lostBy: readonly DeedId[];
  /** Ett negativt epitet: fäster efter en enda tung handling, bleknar dubbelt så långsamt, förloras bara av upprättelse. */
  scar?: boolean;
}

const both = (t: string): Record<Gender, string> => ({ kvinna: t, man: t });

export const EPITHETS = {
  "haller-ord": {
    text: both("Den som håller sitt ord"),
    circle: "hovet",
    when: [{ track: "ord", min: 2 }],
    giver: "en harpya",
    fade: 14,
    lostBy: ["brot-lofte", "vagrade-betala"],
  },
  ordbrytaren: {
    text: both("Ordbrytaren"),
    circle: "hovet",
    when: [{ track: "ord", max: -2 }],
    giver: "en harpya",
    fade: 14,
    lostBy: ["gottgjorde"],
    scar: true,
  },
  "fragar-hogt": {
    text: both("Den som frågar högt"),
    circle: "hovet",
    when: [{ track: "mod", min: 2 }],
    giver: "en harpya",
    fade: 10,
    lostBy: ["uteblev"],
  },
  "sheriffens-skugga": {
    text: both("Sheriffens skugga"),
    circle: "hovet",
    when: [{ track: "lojalitet", min: 2 }],
    giver: "en harpya",
    fade: 14,
    lostBy: ["trotsade"],
  },
  "salongens-favorit": {
    text: both("Salongens favorit"),
    circle: "hovet",
    when: [{ track: "makt", min: 2 }],
    giver: "Henrietta Löwe",
    fade: 7,
    lostBy: ["uteblev"],
  },
  "den-som-uteblir": {
    text: both("Den som uteblir"),
    circle: "hovet",
    when: [{ track: "makt", max: -2 }],
    giver: "en harpya",
    fade: 7,
    lostBy: ["talade-sanning", "avslojade-logn", "medlade"],
    scar: true,
  },
  "den-tysta": {
    text: { kvinna: "Den tysta", man: "Den tyste" },
    circle: "klanen",
    when: [{ track: "diskretion", min: 2 }],
    giver: "klanens äldsta",
    fade: 21,
    lostBy: ["pressade"],
  },
  skvallret: {
    text: both("Skvallret"),
    circle: "klanen",
    when: [{ track: "diskretion", max: -2 }],
    giver: "klanens äldsta",
    fade: 14,
    lostBy: ["gottgjorde"],
    scar: true,
  },
  "hamnens-hund": {
    text: both("Hamnens hund"),
    circle: "gatan",
    when: [
      { track: "lojalitet", min: 2 },
      { track: "mod", min: 1 },
    ],
    giver: "Bo Vik",
    fade: 14,
    lostBy: ["lade-skulden", "offrade-tjanare"],
  },
  "nykomlingarnas-van": {
    text: both("Nykomlingarnas vän"),
    circle: "gatan",
    when: [{ track: "omsorg", min: 2 }],
    giver: "Nadja Ryd",
    fade: 14,
    lostBy: ["lat-nykomling-do"],
  },
  "den-som-tommer": {
    text: both("Den som tömmer"),
    circle: "gatan",
    when: [{ track: "omsorg", max: -2 }],
    giver: "Nadja Ryd",
    fade: 14,
    lostBy: ["gottgjorde"],
    scar: true,
  },
  "alltid-kommer": {
    text: { kvinna: "Hon som alltid kommer", man: "Han som alltid kommer" },
    circle: "manniskorna",
    when: [
      { track: "omsorg", min: 2 },
      { track: "ord", min: 1 },
    ],
    giver: "den som väntade",
    fade: 14,
    lostBy: ["brot-lofte"],
  },
  "inte-vander-ryggen": {
    text: both("Den man inte vänder ryggen åt"),
    circle: "manniskorna",
    when: [{ track: "omsorg", max: -2 }],
    giver: "den som drabbades",
    fade: 14,
    lostBy: ["gottgjorde"],
    scar: true,
  },
} as const satisfies Record<string, EpithetInfo>;

export type EpithetId = keyof typeof EPITHETS;

export type EpithetState = "viskat" | "fast" | "buret" | "blekt" | "forlorat";

export const EPITHET_STATE_LABEL: Record<EpithetState, string> = {
  viskat: "viskas",
  fast: "har fäst",
  buret: "bärs",
  blekt: "bleknar",
  forlorat: "förlorat",
};

export interface EpithetRecord {
  id: EpithetId;
  state: EpithetState;
  /** Natten epitetet fick sitt nuvarande läge. */
  since: number;
  /** Senaste natten en handling förstärkte det. */
  reinforced: number;
}

export interface EpithetEvent {
  kind: "viskat" | "fast" | "blekt" | "borta" | "forlorat";
  id: EpithetId;
  text: string;
  giver: string;
  circle: Circle;
}

function qualifies(info: EpithetInfo, rep: Reputation): boolean {
  return info.when.every(
    (w) =>
      (w.min === undefined || rep[info.circle][w.track] >= w.min) &&
      (w.max === undefined || rep[info.circle][w.track] <= w.max),
  );
}

/** Handlingar i loggen som bär epitetet: rätt krets, och åt rätt håll på någon av dess linjer. */
function supporting(info: EpithetInfo, log: readonly DeedEntry[]): DeedEntry[] {
  return log.filter((e) => {
    const d: DeedInfo = DEEDS[e.deed];
    if (!(e.circles ?? d.circles).includes(info.circle)) return false;
    return info.when.some((w) => {
      const v = d.tracks[w.track] ?? 0;
      return w.min !== undefined ? v > 0 : v < 0;
    });
  });
}

/**
 * Ett steg i epitetens liv, natten `now`. Tar de gamla posterna och ger de nya, och vad som hände (för notiserna).
 * `forgotten`: rollen är bortglömd, och epiteten bleknar dubbelt så fort.
 */
export function epithetStep(
  records: readonly EpithetRecord[],
  log: readonly DeedEntry[],
  now: number,
  opts: { clan?: string; gender?: Gender; forgotten?: boolean } = {},
): { records: EpithetRecord[]; events: EpithetEvent[] } {
  const rep = reputation(log, now, opts.clan);
  const g = opts.gender ?? "kvinna";
  const out = new Map<EpithetId, EpithetRecord>(records.map((r) => [r.id, { ...r }]));
  const events: EpithetEvent[] = [];
  const say = (kind: EpithetEvent["kind"], id: EpithetId) => {
    const e: EpithetInfo = EPITHETS[id];
    events.push({ kind, id, text: e.text[g], giver: e.giver, circle: e.circle });
  };
  for (const id of Object.keys(EPITHETS) as EpithetId[]) {
    const info: EpithetInfo = EPITHETS[id];
    const r = out.get(id);
    const fade = info.fade * (info.scar ? 2 : 1) * (opts.forgotten ? 0.5 : 1);
    const support = supporting(info, log);
    const lastSupport = Math.max(-Infinity, ...support.map((e) => e.night));
    // Förlorat: en handling som går emot epitetet, efter att det fäste.
    if (r && (r.state === "fast" || r.state === "buret" || r.state === "blekt")) {
      if (log.some((e) => e.night >= r.since && (info.lostBy as readonly DeedId[]).includes(e.deed))) {
        out.set(id, { ...r, state: "forlorat", since: now });
        say("forlorat", id);
        continue;
      }
      if (lastSupport > r.reinforced) {
        out.set(id, { ...r, state: "buret", reinforced: lastSupport });
        continue;
      }
      if (r.state !== "blekt" && now - r.reinforced > fade) {
        out.set(id, { ...r, state: "blekt", since: now });
        say("blekt", id);
        continue;
      }
      if (r.state === "blekt" && now - r.reinforced > 2 * fade) {
        out.delete(id);
        say("borta", id);
      }
      continue;
    }
    if (!qualifies(info, rep)) {
      if (r?.state === "viskat" && now - r.since > fade) out.delete(id);
      continue;
    }
    const nights = new Set(support.map((e) => e.night)).size;
    const heavy = support.some((e) =>
      info.when.some((w) => Math.abs((DEEDS[e.deed] as DeedInfo).tracks[w.track] ?? 0) >= 2),
    );
    if (nights >= 2 || (info.scar && heavy)) {
      out.set(id, {
        id,
        state: "fast",
        since: now,
        reinforced: Number.isFinite(lastSupport) ? lastSupport : now,
      });
      say("fast", id);
      // Högst ett epitet per krets: det gamla bleknar.
      for (const [oid, o] of out)
        if (
          oid !== id &&
          EPITHETS[oid].circle === info.circle &&
          (o.state === "fast" || o.state === "buret")
        ) {
          out.set(oid, { ...o, state: "blekt", since: now });
          say("blekt", oid);
        }
    } else if (!r) {
      out.set(id, { id, state: "viskat", since: now, reinforced: now });
      say("viskat", id);
    }
  }
  return { records: [...out.values()].filter((r) => r.state !== "forlorat" || now - r.since <= 7), events };
}

/** Hur epitetet låter i ett meddelande till spelaren. */
export function epithetNotice(e: EpithetEvent): string {
  switch (e.kind) {
    case "viskat":
      return `Någon ${CIRCLE_WHERE[e.circle]} har börjat kalla dig ”${e.text}”. Det har inte fäst än.`;
    case "fast":
      return `${cap(e.giver)} kallar dig ”${e.text}”, och det har fäst.`;
    case "blekt":
      return `”${e.text}” sägs mest i dåtid nu. Ingen har sett dig göra skäl för det på länge.`;
    case "borta":
      return `Ingen kallar dig ”${e.text}” längre.`;
    case "forlorat":
      return `Ingen kallar dig ”${e.text}” längre, efter det du gjorde.`;
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------------------------------------------------------------------------------------------------------
 * Statusar
 * ------------------------------------------------------------------------------------------------------------- */

export type StatusKind = "tid" | "villkor" | "handelse";

export interface StatusInfo {
  label: string;
  meaning: string;
  kind: StatusKind;
  /** Hur läget tar slut, i spelets ord. */
  ends: string;
  /** Hur det märks i spelet. */
  effect?: string;
}

export const STATUSES = {
  nykomling: {
    label: "Nykomling",
    meaning: "Hovet vet att du finns men har inte tagit emot dig.",
    kind: "handelse",
    ends: "När Alva Hed har presenterat dig.",
  },
  gast: {
    label: "Gäst",
    meaning: "Du får vara här medan fursten bestämmer sig.",
    kind: "handelse",
    ends: "När fursten erkänner eller nekar dig, eller när fristen går ut.",
  },
  erkand: {
    label: "Erkänd",
    meaning: "Du har en plats vid hovet.",
    kind: "handelse",
    ends: "Bara om fursten drar tillbaka erkännandet.",
  },
  nekad: {
    label: "Nekad",
    meaning: "Fursten har sagt nej. Du är här på andras nåd.",
    kind: "handelse",
    ends: "Först om du presenteras på nytt.",
  },
  "i-ropet": {
    label: "I ropet",
    meaning: "Alla pratar om dig just nu.",
    kind: "tid",
    ends: "Tre nätter utan något som görs inför andra.",
    effect: "Du känns igen: det är svårare att smyga och att ljuga.",
  },
  "i-onad": {
    label: "I onåd",
    meaning: "Hovet håller dig på avstånd.",
    kind: "villkor",
    ends: "När det som talar för dig väger lika mycket som det som talar emot.",
    effect: "Det är svårare att bli hörd vid hovet, och salongen tar inte emot dig som förut.",
  },
  favorit: {
    label: "Favorit",
    meaning: "En av hovets egna håller dig om ryggen.",
    kind: "villkor",
    ends: "När hen inte längre tycker lika mycket om dig.",
    effect: "En tärning extra när du talar vid hovet, och hen kan berätta vad som sägs.",
  },
  skuldsatt: {
    label: "Skuldsatt",
    meaning: "Du står i skuld, och hovet vet det.",
    kind: "handelse",
    ends: "När skulden är betald eller efterskänkt.",
    effect: "Den du står i skuld till påminner dig om det inför hovet.",
  },
  misstankt: {
    label: "Misstänkt",
    meaning: "Sheriffen har ditt namn på en lapp.",
    kind: "tid",
    ends: "Fem nätter utan något nytt som syns.",
    effect: "Sheriffen iakttar dig: det är svårare att smyga och att ljuga.",
  },
  utfryst: {
    label: "Utfryst",
    meaning: "En krets har slutat tala med dig.",
    kind: "villkor",
    ends: "När upprättelse lyfter ryktet där.",
    effect: "Det är svårare att bli hörd i den kretsen, och vissa vägar där är stängda.",
  },
  bortglomd: {
    label: "Bortglömd",
    meaning: "Ingen talar om dig.",
    kind: "handelse",
    ends: "Första gången du gör något som någon ser.",
    effect: "Epiteten bleknar dubbelt så fort.",
  },
} as const satisfies Record<string, StatusInfo>;

export type StatusId = keyof typeof STATUSES;

export interface ActiveStatus {
  id: StatusId;
  label: string;
  meaning: string;
  ends: string;
  /** Ett konkret slut, när det går att räkna: "om 2 nätter". */
  left?: string;
  /** Vem eller vad det gäller (favorit hos vem, skuld till vem, utfryst var). */
  about?: string;
  effect?: string;
}

export interface StatusInput {
  now: number;
  log: readonly DeedEntry[];
  standing: "newcomer" | "guest" | "recognized" | "denied";
  /** Statusmarkörer i hovet som fortfarande gäller. */
  markers: { positive: number; negative: number };
  /** Hovets folk och hur mycket de tycker om rollen (sympati). */
  favorites?: readonly { name: string; attitude: number }[];
  /** Obetalda tjänster rollen står i skuld för, med vem som har dem. */
  debts?: readonly string[];
  clan?: string;
}

const PUBLIC_OR_SEEN = (e: DeedEntry) => DEEDS[e.deed].visibility !== "privat";
const nightsWord = (n: number) => `${n} ${n === 1 ? "natt" : "nätter"}`;

/** Rollens statusar nu, med hur var och en tar slut. */
export function statuses(input: StatusInput): ActiveStatus[] {
  const out: ActiveStatus[] = [];
  const add = (id: StatusId, extra: Partial<ActiveStatus> = {}) => {
    const s: StatusInfo = STATUSES[id];
    out.push({ id, label: s.label, meaning: s.meaning, ends: s.ends, effect: s.effect, ...extra });
  };
  const { now, log } = input;
  add(
    input.standing === "guest"
      ? "gast"
      : input.standing === "recognized"
        ? "erkand"
        : input.standing === "denied"
          ? "nekad"
          : "nykomling",
  );
  const seen = log.filter(PUBLIC_OR_SEEN);
  const recentPublic = log.filter((e) => DEEDS[e.deed].visibility === "offentlig" && now - e.night <= 3);
  if (new Set(recentPublic.map((e) => e.night)).size >= 3 || recentPublic.length >= 3) {
    const last = Math.max(...recentPublic.map((e) => e.night));
    add("i-ropet", { left: `om ${nightsWord(Math.max(1, last + 3 - now))} utan något offentligt` });
  }
  if (input.markers.negative - input.markers.positive >= 2) add("i-onad");
  for (const f of input.favorites ?? []) if (f.attitude >= 3) add("favorit", { about: `hos ${f.name}` });
  for (const d of input.debts ?? []) add("skuldsatt", { about: `till ${d}` });
  const suspicious = log.filter(
    (e) => (e.deed === "brot-maskeraden" || e.deed === "anmald") && now - e.night <= 5,
  );
  if (suspicious.length > 0) {
    const last = Math.max(...suspicious.map((e) => e.night));
    add("misstankt", { left: `om ${nightsWord(Math.max(1, last + 5 - now))} utan något nytt` });
  }
  const rep = reputation(log, now, input.clan);
  for (const c of CIRCLES)
    if (TRACKS.some((t) => rep[c][t] <= -3)) add("utfryst", { about: CIRCLE_LABEL[c].toLowerCase() });
  const lastSeen = seen.length ? Math.max(...seen.map((e) => e.night)) : null;
  if (lastSeen === null ? false : now - lastSeen >= 7) add("bortglomd");
  return out;
}

/* ---------------------------------------------------------------------------------------------------------------
 * Rykten
 * ------------------------------------------------------------------------------------------------------------- */

export type Truth = "sant" | "halvsant" | "falskt";

export interface Rumor {
  deed: DeedId;
  /** Det som sägs, som det låter nu. */
  claim: string;
  truth: Truth;
  /** 0–5. */
  strength: number;
  /** Kretsarna det har nått, i den ordning det kom dit. */
  circles: Circle[];
  born: number;
}

/** Ordningen ryktena går i. Ett rykte från hovet går åt andra hållet. */
const SPREAD: readonly Circle[] = ["manniskorna", "gatan", "klanen", "hovet"];

function nextCircle(circles: readonly Circle[]): Circle | null {
  const first = circles[0]!;
  const order = first === "hovet" ? [...SPREAD].reverse() : SPREAD;
  return order.find((c) => !circles.includes(c)) ?? null;
}

/** Går handlingen emot den andra? Samma linje, motsatt håll. */
function contradicts(a: DeedId, b: DeedId): boolean {
  const ta: Partial<Record<Track, number>> = DEEDS[a].tracks;
  const tb: Partial<Record<Track, number>> = DEEDS[b].tracks;
  return (Object.keys(ta) as Track[]).some((t) => (ta[t] ?? 0) * (tb[t] ?? 0) < 0);
}

/**
 * Ryktena om rollen natten `now`, framräknade ur loggen: varje handling med vittnen eller inför alla som har ett
 * rykte föder ett, som sedan sprids, växer, matas, motsägs och dör natt för natt.
 */
export function rumors(log: readonly DeedEntry[], now: number): Rumor[] {
  const out: Rumor[] = [];
  const sorted = [...log].sort((a, b) => a.night - b.night);
  for (const e of sorted) {
    const info: DeedInfo = DEEDS[e.deed];
    if (!info.rumor || info.visibility === "privat") continue;
    // Samma slags handling matar ett levande rykte i stället för att föda ett nytt.
    const alive = out.find((r) => r.deed === e.deed && r.strength > 0);
    if (alive) continue;
    const origin = (e.circles ?? info.circles)[0]!;
    let r: Rumor = {
      deed: e.deed,
      claim: info.rumor[0]!,
      truth: "sant",
      strength: info.visibility === "offentlig" ? 3 : 2,
      circles: [origin],
      born: e.night,
    };
    let fed = e.night;
    for (let n = e.night + 1; n <= now && r.strength > 0; n++) {
      if (n - e.night > 12) {
        r = { ...r, strength: 0 };
        break;
      }
      for (const x of sorted.filter((x) => x.night === n)) {
        if (x.deed === r.deed) {
          r = { ...r, strength: Math.min(5, r.strength + 1) };
          fed = n;
        } else if (
          contradicts(x.deed, r.deed) &&
          (x.circles ?? DEEDS[x.deed].circles).some((c) => r.circles.includes(c))
        )
          r = { ...r, strength: Math.max(0, r.strength - 2) };
      }
      if ((n - fed) % 2 === 0 && n !== fed) r = { ...r, strength: Math.max(0, r.strength - 1) };
      if (r.strength >= 3) {
        const next = nextCircle(r.circles);
        if (next) {
          const hops = r.circles.length;
          const grown = info.rumor[Math.min(hops, info.rumor.length - 1)]!;
          r = {
            ...r,
            circles: [...r.circles, next],
            claim: grown,
            truth:
              hops >= 2 && grown !== info.rumor[0]
                ? "falskt"
                : grown !== info.rumor[0]
                  ? "halvsant"
                  : r.truth,
          };
        }
      }
    }
    out.push(r);
  }
  return out.filter((r) => r.strength > 0);
}

/* ---------------------------------------------------------------------------------------------------------------
 * Handlingar ur det som händer i berättelserna
 * ------------------------------------------------------------------------------------------------------------- */

/** Statusmarkörernas etiketter i berättelserna och vilken handling de är. */
export const DEED_FOR_STANDING: Readonly<Record<string, DeedId>> = {
  "Ärlig inför hovet": "talade-sanning",
  "Håller sitt ord": "lade-skulden",
  "Har papper på det": "avslojade-logn",
  "Står för sitt vittne": "talade-sanning",
  "Skyddar sina källor": "holl-tyst",
  "Vet vad som hände": "avslojade-logn",
  "Seneschalens röst": "stod-bakom",
  "Lojal mot sheriffen": "stod-bakom",
  "Värnar maskeraden": "trotsade",
  Medlare: "medlade",
  "Frågar högt": "trotsade",
  "Har ett vittne": "talade-sanning",
  "Lovade inför hovet": "holl-ord",
  "Uteblev från hovet": "uteblev",
  "Sedd i salongen": "sedd-i-salongen",
  "Gick tidigt från salongen": "uteblev",
};

/** Följder vars nyckel säger att det var jakt bland dem som ingen saknar. */
const PREY_KEYS = ["brodet.granden", "kenneth.kon", "nattbussen."];

/**
 * Handlingarna i ett steg av en berättelse, ur effekterna: statusmarkörer, följder för människor, uttryckliga
 * handlingar. Spelservern loggar dem; berättelserna behöver inte skriva dem själva.
 */
export function deedsFromEffects(
  effects: readonly { type: string; [k: string]: unknown }[],
): { deed: DeedId; circles?: Circle[] }[] {
  const out: { deed: DeedId; circles?: Circle[] }[] = [];
  for (const e of effects) {
    if (e.type === "deed" && typeof e.deed === "string" && isDeed(e.deed))
      out.push({ deed: e.deed, ...(Array.isArray(e.circles) ? { circles: e.circles as Circle[] } : {}) });
    if (e.type === "standing" && typeof e.label === "string" && DEED_FOR_STANDING[e.label])
      out.push({ deed: DEED_FOR_STANDING[e.label]! });
    if (e.type === "affected" && typeof e.key === "string") {
      const key = e.key;
      if (key.endsWith(".tog-emot")) out.push({ deed: "gottgjorde" });
      else if (e.kind === "skada" && PREY_KEYS.some((p) => key.startsWith(p)))
        out.push({ deed: "jagade-bland-utsatta" });
      else if (e.kind === "skada" && key.startsWith("band."))
        out.push({ deed: "brot-lofte" }, { deed: "svek-bandet" });
      else if (e.kind === "skada" && key.endsWith(".svikit")) out.push({ deed: "brot-lofte" });
      else if (e.kind === "hjalp" && key.startsWith("band.")) out.push({ deed: "stod-vid-bandet" });
      else if (e.kind === "skada") out.push({ deed: "skadade-manniska" });
      else if (e.kind === "hjalp") out.push({ deed: "skyddade-manniska" });
    }
    // En fördröjd följd (ett brutet löfte) loggas av databasen när den händer, inte nu.
  }
  return out;
}
