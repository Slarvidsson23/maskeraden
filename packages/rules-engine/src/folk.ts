/**
 * Människorna i rollens tillgångar (12 december): föreståndare och personal i rörelserna, tjänare och ghouler. Var och
 * en har ett lynne och tre mått: lojalitet, rädsla och tillit. Måtten ger ett av sju lägen, och läget bestämmer hur
 * personen ser på sin ägare, vad hen säger och vad hen gör vid kapitelskiftet. Det rollen gör med sitt folk flyttar
 * måtten, och räknas som en handling i rykte-biblioteket.
 *
 * Rent: ingen slump, ingen klocka.
 */
import type { DeedId } from "./rykte.ts";
import type { ExtractionLevel as Extraction } from "./verksamhet.ts";

export type Temperament = "stolt" | "radd" | "plikttrogen" | "beraknande" | "omtanksam" | "trott";
export type Knows = "vet-inte" | "anar" | "vet";
export type PersonKind = "forestandare" | "personal" | "tjanare" | "ghoul";
export type Stance = "hangiven" | "lojal" | "plikttrogen" | "radd" | "bitter" | "pa-vag" | "fara";

export interface PersonState {
  kind: PersonKind;
  temperament: Temperament;
  /** 0–5. */
  loyalty: number;
  /** 0–5. */
  fear: number;
  /** 0–5. */
  trust: number;
  knows: Knows;
  /** För en ghoul: nätter utan blod. */
  unfed?: number;
}

export const STANCE_LABEL: Record<Stance, string> = {
  hangiven: "hängiven",
  lojal: "lojal",
  plikttrogen: "plikttrogen",
  radd: "rädd",
  bitter: "bitter",
  "pa-vag": "på väg att gå",
  fara: "en fara",
};

/** Vad läget gör vid kapitelskiftet. */
export const STANCE_DOES: Record<Stance, string> = {
  hangiven: "Ger mer än hen måste och berättar vad hen har sett.",
  lojal: "Gör sitt jobb och håller tyst.",
  plikttrogen: "Gör det hen måste, inte mer.",
  radd: "Gör som hen blir tillsagd, men döljer fel och berättar mindre.",
  bitter: "Pratar. Rörelsen syns mer, och det går rykten om ägaren.",
  "pa-vag": "Säger upp sig vid kapitelskiftet om ingen talar med hen.",
  fara: "Går till någon med makt med det hen vet.",
};

export const TEMPERAMENT_LABEL: Record<Temperament, string> = {
  stolt: "stolt",
  radd: "ängslig",
  plikttrogen: "plikttrogen",
  beraknande: "beräknande",
  omtanksam: "omtänksam",
  trott: "trött",
};

export const KNOWS_LABEL: Record<Knows, string> = {
  "vet-inte": "vet inte vem som äger",
  anar: "anar vem som äger",
  vet: "vet att det är du",
};

const clamp = (n: number) => Math.max(0, Math.min(5, n));

/** Rädslan av hur hårt rollen tar ut, och hot. */
export function fearFrom(extraction: Extraction, threats = 0): number {
  const base = { varsamt: 0, normalt: 1, hart: 3, utsugning: 5 }[extraction];
  return clamp(base + threats * 2);
}

/** Läget av måtten. En ghoul som har gått länge utan blod är rädd eller en fara, vad lojaliteten än säger. */
export function stanceOf(p: PersonState): Stance {
  const fear = clamp(p.fear + (p.kind === "ghoul" ? Math.max(0, (p.unfed ?? 0) - 3) : 0));
  const loyalty = clamp(p.loyalty);
  if (loyalty <= 1 && fear >= 4) return "fara";
  if (loyalty === 0) return "pa-vag";
  if (loyalty >= 4 && fear <= 1) return "hangiven";
  if (fear >= 3 && loyalty >= 2) return "radd";
  if (loyalty <= 1) return "bitter";
  if (loyalty >= 3) return "lojal";
  return "plikttrogen";
}

/** Vad personen säger om sin ägare, i egen ton. `owner` är det hen kallar ägaren. */
export function ownerLine(name: string, p: PersonState): string {
  const s = stanceOf(p);
  const who =
    p.knows === "vet" ? "dig" : p.knows === "anar" ? "den hen tror äger stället" : "ägaren, vem det nu är";
  const first = name.split(" ")[0];
  if (p.kind === "ghoul" && (p.unfed ?? 0) >= 5)
    return `${first} säger att allt går bra, att hen klarar sig, att hen inte behöver något. Händerna säger något annat.`;
  const lines: Record<Stance, string> = {
    hangiven: `”Säg bara vad du behöver”, säger ${first}. ”Jag har redan börjat.”`,
    lojal: `${first} nickar när hen ser dig. ”Det går bra. Det har gått bra hela veckan.”`,
    plikttrogen: `”Siffrorna står i pärmen”, säger ${first}. Hen tittar inte upp.`,
    radd: `${first} svarar innan du har frågat klart, och svaret är alltid ja. Hen vet vad ${p.knows === "vet" ? "du" : "ägaren"} kan göra.`,
    bitter: `”Pengarna försvinner och vi får jobba mer”, säger ${first} till någon i personalen, högt nog för att du ska höra. Hen menar ${who}.`,
    "pa-vag": `${first} har en kartong under disken. ”Jag har inte bestämt mig”, säger hen. ”Inte än.”`,
    fara: `${first} har slutat svara i telefon. Någon har sett hen på väg in på polisens nattreception.`,
  };
  const t = p.temperament;
  const flavor =
    t === "stolt" && (s === "radd" || s === "bitter")
      ? " Det kostar hen att säga det."
      : t === "omtanksam" && (s === "lojal" || s === "hangiven")
        ? " Hen frågar hur du mår, som om det vore en vanlig fråga."
        : t === "beraknande" && s !== "fara"
          ? " Hen räknar på något medan hen pratar."
          : "";
  return lines[s] + flavor;
}

export type OwnerAct = "tala" | "hoj-lonen" | "ge-sig-till-kanna" | "be-om-tjanst" | "hota" | "vakta";

export interface OwnerActInfo {
  label: string;
  cost: string;
  loyalty: number;
  fear: number;
  trust: number;
  /** Handlingen i rykte-biblioteket. */
  deed?: DeedId;
  knows?: Knows;
}

export const OWNER_ACTS: Readonly<Record<OwnerAct, OwnerActInfo>> = {
  tala: { label: "Tala med", cost: "1 timme", loyalty: 0, fear: 0, trust: 1 },
  "hoj-lonen": { label: "Höj lönen", cost: "1 K", loyalty: 1, fear: 0, trust: 1, deed: "generos-mot-folket" },
  "ge-sig-till-kanna": {
    label: "Ge dig till känna",
    cost: "inget",
    loyalty: 0,
    fear: 1,
    trust: 0,
    knows: "vet",
  },
  "be-om-tjanst": { label: "Be om en tjänst", cost: "tillit", loyalty: 0, fear: 0, trust: -1 },
  hota: { label: "Hota", cost: "inget", loyalty: -1, fear: 2, trust: -2, deed: "pressade" },
  vakta: {
    label: "Sätt en tjänare att vakta",
    cost: "tjänarens natt",
    loyalty: 1,
    fear: -1,
    trust: 0,
    deed: "skyddade-tjanare",
  },
};

/** Personen efter det rollen gjorde, eller varför hen sa nej. */
export function applyOwnerAct(p: PersonState, act: OwnerAct): { person: PersonState; refused?: string } {
  const s = stanceOf(p);
  if (act === "be-om-tjanst" && (s === "bitter" || s === "fara" || s === "pa-vag" || p.trust < 1))
    return { person: p, refused: "Hen säger nej. Inte till dig, inte nu." };
  const a = OWNER_ACTS[act];
  let loyalty = a.loyalty;
  // Att ge sig till känna gör den lojala lojalare och den andra mer misstänksam.
  if (act === "ge-sig-till-kanna") loyalty = s === "hangiven" || s === "lojal" ? 1 : -1;
  const knows: Knows =
    a.knows ?? (act === "tala" && p.knows === "vet-inte" && p.trust + a.trust >= 2 ? "anar" : p.knows);
  return {
    person: {
      ...p,
      loyalty: clamp(p.loyalty + loyalty),
      fear: clamp(p.fear + a.fear),
      trust: clamp(p.trust + a.trust),
      knows,
    },
  };
}

/** Vad uttaget gör med personen per kapitel. */
export function extractionChapter(p: PersonState, extraction: Extraction): PersonState {
  const d = { varsamt: [1, -1], normalt: [0, 0], hart: [-1, 1], utsugning: [-1, 2] }[extraction];
  return { ...p, loyalty: clamp(p.loyalty + d[0]!), fear: clamp(p.fear + d[1]!) };
}

export type Reaction = "mer" | "som-vanligt" | "doljer" | "pratar" | "slutar" | "anmaler";

/** Vad personen gör vid kapitelskiftet, av läget. */
export function chapterReaction(p: PersonState): { kind: Reaction; deed?: DeedId } {
  switch (stanceOf(p)) {
    case "hangiven":
      return { kind: "mer" };
    case "radd":
      return { kind: "doljer" };
    case "bitter":
      return { kind: "pratar" };
    case "pa-vag":
      return { kind: "slutar" };
    case "fara":
      return { kind: "anmaler", deed: "anmald" };
    default:
      return { kind: "som-vanligt" };
  }
}

/** Notisen om det som hände, i spelets ord. */
export function reactionNotice(name: string, place: string, r: Reaction): string | null {
  const first = name.split(" ")[0];
  switch (r) {
    case "mer":
      return `${first} på ${place} har lagt något extra i kuvertet, och en lapp om vem som frågade efter ägaren.`;
    case "doljer":
      return `${first} på ${place} säger att allt är som det ska. Kassan stämmer nästan.`;
    case "pratar":
      return `Det pratas om ${place}. ${first} har sagt för mycket till fel personer.`;
    case "slutar":
      return `${first} har slutat på ${place}. Den som tog över kan inte stället.`;
    case "anmaler":
      return `${first} på ${place} har gått till någon med makt. Sheriffen har ett namn till på sin lapp.`;
    default:
      return null;
  }
}

/**
 * Personalen under föreståndaren: de ser ägaren genom föreståndaren. Det de säger följer föreståndarens läge, och
 * ett hårt uttag märks först hos dem. `{n}` är den anställdes namn och `{k}` föreståndarens.
 */
export const STAFF_LINE: Readonly<Record<Stance, string>> = {
  hangiven: "{n} säger att {k} talar om ägaren som om det vore släkt. {n} vet inte vad hen ska tycka om det.",
  lojal: "{n} gör sitt pass och går hem. {k} har sagt att det räcker, och {n} tror på det.",
  plikttrogen:
    "{n} frågar inte om nätterna. {k} har sagt att man inte gör det, och {n} har slutat undra varför.",
  radd: "{n} har märkt att {k} låser kontoret nu. {n} har börjat låsa skåpet i personalrummet.",
  bitter: "{n} har hört {k} säga saker om ägaren i köket och har berättat det för två andra.",
  "pa-vag": "{n} har sett {k} läsa platsannonser på rasten. {n} läser dem också.",
  fara: "{n} säger att {k} har ringt någon från kontoret två gånger och stängt dörren. {n} vet inte vem.",
};

/** Vad personalen säger om ägaren, genom föreståndaren. Ett hårt uttag märks i lönekuvertet. */
export function staffLine(staff: string, keeper: string, p: PersonState, extraction: Extraction): string {
  const line = STAFF_LINE[stanceOf(p)].replaceAll("{n}", staff).replaceAll("{k}", keeper);
  return extraction === "hart" || extraction === "utsugning"
    ? `${line} Lönen har inte höjts sedan i somras, och ${staff} räknar.`
    : line;
}

/**
 * Slutar den anställda vid kapitelskiftet? När föreståndaren slutar går personalen med, och när uttaget är hårt går
 * den som arbetar under en bitter, en på väg eller en som är en fara.
 */
export function staffLeaves(p: PersonState, extraction: Extraction, keeperQuit: boolean): boolean {
  if (keeperQuit) return true;
  const hard = extraction === "hart" || extraction === "utsugning";
  return hard && ["bitter", "pa-vag", "fara"].includes(stanceOf(p));
}

/** Notisen när någon i personalen slutar och någon ny börjar. */
export function staffLeftNotice(left: string, next: string, place: string): string {
  return `${left} har slutat på ${place}. ${next} har börjat i stället, och vet ingenting om dig än.`;
}
