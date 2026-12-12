/**
 * Slutet (steg 20, efter Förvaltningens epiloger). När frågan om kaj 4 är avgjord får rollen:
 *
 * - **Omdöme och sanning.** Hovets officiella omdöme, som ofta säger något annat än det som hände, bredvid sanningen.
 * - **Redovisningen** i samma nummerordning varje gång: beslutet, människan, hovet, du, staden och efterspelet för de
 *   tre hon stod närmast.
 * - **Arkivet** med utfall i grupper: kaj 4, människan, hovet, intrigen och du själv. Ett utfall som spelaren inte
 *   har nått visas utan titel.
 *
 * Allt räknas fram ur det rollen har gjort och vet. Provspelet i CI räknar hur ofta varje utfall kommer.
 */
import { humanityTier, TIE_STATES, traitInsightKey, type TieState } from "../../rules-engine/src/index.ts";
import { CITY, WANTED } from "./kaj4-kapitlet.ts";
import { PERSON_ARCS, arcStage } from "./manniskornas-bagar.ts";
import { NPCS } from "./npcs.ts";

export type EndingGroup = "kaj4" | "manniskan" | "hovet" | "intrigen" | "du";

export const ENDING_GROUPS: Readonly<Record<EndingGroup, string>> = {
  kaj4: "Kaj 4",
  manniskan: "Människan",
  hovet: "Hovet",
  intrigen: "Intrigen",
  du: "Du själv",
};

export interface EndingInput {
  flags: Readonly<Record<string, boolean>>;
  npc: Readonly<
    Record<
      string,
      { attitude: number; trust?: number; respect?: number; loyalty?: number; marks: readonly string[] }
    >
  >;
  humanity: number;
  tieName: string | null;
  tieState: string | null;
  standing: string;
  insights: readonly string[];
  /** Hur frågan om kaj 4 avgjordes, när den är avgjord. */
  outcome: string | null;
  /** Det värsta områdets exponering. */
  exposure: number;
}

export interface Ending {
  key: string;
  group: EndingGroup;
  title: string;
  /** En mening om vad som hände. */
  line: string;
  reached: (i: EndingInput) => boolean;
}

const f = (k: string) => (i: EndingInput) => !!i.flags[k];

export const ENDINGS: readonly Ending[] = [
  {
    key: "kaj4.skyddad",
    group: "kaj4",
    title: "Han stannade hos dig",
    line: "Du sa nej till sheriffen, och Viktor lever.",
    reached: f("kap.slut.a.skyddad"),
  },
  {
    key: "kaj4.skrift",
    group: "kaj4",
    title: "Papperet utan namn",
    line: "Viktor skrev ner det han såg, och ingen vet att det var han.",
    reached: f("kap.slut.a.skrift"),
  },
  {
    key: "kaj4.overlamnad",
    group: "kaj4",
    title: "Hovets ordning",
    line: "Du lät Ruth ta Viktor till hovet.",
    reached: f("kap.slut.a.overlamnad"),
  },
  {
    key: "kaj4.forlorad",
    group: "kaj4",
    title: "Genom dig",
    line: "Ruth hittade Viktor, och det var du som visade vägen.",
    reached: f("kap.slut.a.forlorad"),
  },
  {
    key: "kaj4.salde",
    group: "kaj4",
    title: "Sanningen hade ett pris",
    line: "Du sålde det du visste till mannen i grå rock.",
    reached: f("kap.slut.b.salde"),
  },
  {
    key: "kaj4.avslojad",
    group: "kaj4",
    title: "Seneschalens dörr",
    line: "Du följde mannen i grå rock och såg vart han gick.",
    reached: f("kap.slut.b.avslojad"),
  },
  {
    key: "manniskan.kvar",
    group: "manniskan",
    title: "Människan är kvar",
    line: "Den du inte ville förlora vet ingenting, och du är fortfarande dig själv.",
    reached: (i) => i.humanity >= 7 && !!i.tieName && (i.tieState ?? "tryggt") === "tryggt",
  },
  {
    key: "manniskan.brast",
    group: "manniskan",
    title: "Bandet brast",
    line: "Den du inte ville förlora finns inte längre i ditt liv.",
    reached: (i) => i.tieState === "forlorat",
  },
  {
    key: "manniskan.borta",
    group: "manniskan",
    title: "Odjuret tog dig",
    line: "Det som gick omkring i din kropp den sista natten var inte du.",
    reached: (i) => i.humanity <= 0,
  },
  {
    key: "manniskan.odjuret",
    group: "manniskan",
    title: "Närmare Odjuret",
    line: "Du har gjort saker du inte trodde att du kunde göra, och det kändes mindre än du trodde.",
    reached: (i) => i.humanity <= 5,
  },
  {
    key: "hovet.ordet",
    group: "hovet",
    title: "Ditt ord höll",
    line: "Du svarade sant när harpyan prövade dig.",
    reached: f("kap.slut.c.arlig"),
  },
  {
    key: "hovet.logn",
    group: "hovet",
    title: "En annans skuld",
    line: "Du lade din lögn på Viktor inför Elysium.",
    reached: f("kap.slut.c.forradde"),
  },
  {
    key: "hovet.backade",
    group: "hovet",
    title: "Platsen gick vidare",
    line: "Du backade, och platsen vid hovet gick till någon annan.",
    reached: f("kap.slut.c.backade"),
  },
  {
    key: "intrigen.ratt",
    group: "intrigen",
    title: "Rätt namn inför hovet",
    line: "Du anklagade rätt person, och du hade belägg.",
    reached: f("intrig.ratt"),
  },
  {
    key: "intrigen.fel",
    group: "intrigen",
    title: "Fel namn inför hovet",
    line: "Du anklagade någon, och det var inte den som gjorde det.",
    reached: f("intrig.fel"),
  },
  {
    key: "intrigen.tyst",
    group: "intrigen",
    title: "Det du visste",
    line: "Du visste vem det var, och du sa ingenting.",
    reached: f("intrig.tyst"),
  },
  {
    key: "du.kand",
    group: "du",
    title: "Känd i Elysium",
    line: "Hovet minns ditt ansikte.",
    reached: (i) => i.insights.includes(traitInsightKey("kand-i-elysium")),
  },
  {
    key: "du.fragar",
    group: "du",
    title: "Den som frågar runt",
    line: "Staden vet att du tar reda på saker.",
    reached: (i) => i.insights.includes(traitInsightKey("fragar-runt")),
  },
  {
    key: "du.odjur",
    group: "du",
    title: "Odjurets röst",
    line: "Odjuret har talat åt dig, och det kommer att göra det igen.",
    reached: (i) => i.insights.includes(traitInsightKey("odjurets-rost")),
  },
];

/** Utfallen rollen har nått, i katalogens ordning. */
export function endingsReached(i: EndingInput): string[] {
  return ENDINGS.filter((e) => e.reached(i)).map((e) => e.key);
}

/** Hovets omdöme och det som är sant. Den första regeln som passar gäller. */
const VERDICTS: readonly { when: (i: EndingInput) => boolean; verdict: string; truth: string }[] = [
  {
    when: (i) => i.humanity <= 0,
    verdict: "Hovet noterar att den nya inte längre syns vid Elysium. Sheriffen har fått ärendet.",
    truth: "Det finns ingen kvar som minns varför. Bara hungern.",
  },
  {
    when: f("kap.slut.c.forradde"),
    verdict: "Ett föredömligt vittnesmål inför Elysium.",
    truth: "Lögnen var din. Viktor fick bära den.",
  },
  {
    when: f("kap.slut.b.salde"),
    verdict: "Hovet har inget att anmärka.",
    truth: "Du sålde det du visste, och ingen frågade var pengarna kom ifrån.",
  },
  {
    when: f("kap.slut.a.skyddad"),
    verdict: "Hovet noterar att den nya vägrade sheriffen.",
    truth: "Viktor lever, för att du sa nej.",
  },
  {
    when: f("kap.slut.a.overlamnad"),
    verdict: "Lojal mot sheriffen och hovets ordning.",
    truth: "Viktor gick dit du skickade honom, för att han litade på dig.",
  },
  {
    when: f("kap.slut.a.skrift"),
    verdict: "Hovet fick ett vittnesmål utan namn.",
    truth: "Papperet skyddade vittnet. Det var du som lät honom skriva det.",
  },
  {
    when: f("kap.slut.a.forlorad"),
    verdict: "Den nya hjälpte sheriffen att hitta vittnet.",
    truth: "Du visade vägen utan att mena det. Viktor vet att det var du.",
  },
  {
    when: f("kap.forh.tyst"),
    verdict: "Den nya höll sig i bakgrunden.",
    truth: "Du visste mer än du sa.",
  },
];

export interface Reckoning {
  title: string;
  /** "8 av 18": hur många av utfallen rollen nådde. */
  score: string;
  verdict: string;
  truth: string;
  sections: { n: number; heading: string; lines: string[] }[];
  endings: string[];
}

const STANDING: Record<string, string> = {
  newcomer: "Du är fortfarande ny i staden.",
  guest: "Du är gäst vid hovet.",
  recognized: "Fursten har erkänt dig.",
  denied: "Fursten har nekat dig erkännande.",
};

const exposureLine = (e: number) =>
  e >= 7
    ? "Maskeraden är i kris. Polisen ställer frågor som ingen kan svara på."
    : e >= 5
      ? "Det pågår en utredning, och den kommer närmare."
      : e >= 3
        ? "Folk har börjat fråga. Det mesta glöms."
        : "Staden sover lugnt. Ingen vet.";

/** Redovisningen, i samma nummerordning varje gång. */
export function reckoning(i: EndingInput): Reckoning {
  const v = VERDICTS.find((x) => x.when(i)) ?? {
    verdict: "Hovet har inget att säga om dig ännu.",
    truth: "Det du gjorde vet bara du.",
  };
  const truth = i.humanity <= 5 ? `${v.truth} Och du har tappat något på vägen.` : v.truth;
  const wanted = Object.keys(WANTED).find((k) => i.flags[k]);
  const tier = humanityTier(i.humanity);
  const endings = endingsReached(i);
  // De tre rollen stod närmast: de som tycker om, litar på, respekterar och står bi henne mest.
  const close = Object.entries(i.npc)
    .map(([slug, m]) => ({
      slug,
      m,
      score: m.attitude + (m.trust ?? 0) + (m.respect ?? 0) + (m.loyalty ?? 0),
    }))
    .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug))
    .slice(0, 3);
  const name = (slug: string) => NPCS.find((n) => n.slug === slug)?.name ?? slug;
  const after = close.map(({ slug, m }) => {
    const arc = PERSON_ARCS.find((a) => a.slug === slug);
    if (!arc)
      return `${name(slug)} ${m.attitude >= 1 ? "minns dig väl" : m.attitude < 0 ? "minns dig med ett kallt ögonblick" : "minns dig"}.`;
    const stage = arcStage(
      {
        attitude: m.attitude,
        trust: m.trust ?? 0,
        respect: m.respect ?? 0,
        loyalty: m.loyalty ?? 0,
        marks: m.marks,
        beliefs: [],
        facts: [],
        storiesDone: [],
      },
      undefined,
    );
    return `${name(slug)}: ${arc.arc[stage - 1]}`;
  });
  return {
    title: i.humanity <= 0 ? "Odjuret tog dig" : "Kaj 4: slutet",
    score: `${endings.length} av ${ENDINGS.length}`,
    verdict: v.verdict,
    truth,
    endings,
    sections: [
      {
        n: 1,
        heading: "Beslutet",
        lines: [i.outcome ? (CITY[i.outcome] ?? "Frågan är avgjord.") : "Frågan om kaj 4 är avgjord."],
      },
      {
        n: 2,
        heading: "Människan",
        lines: [
          `${tier.word}. ${tier.text}`,
          ...(i.tieName ? [`${i.tieName}: ${TIE_STATES[(i.tieState ?? "tryggt") as TieState]}`] : []),
          ...(i.flags["band.tvungen"] ? [`${i.tieName ?? "Hen"} stannade, men inte av egen vilja.`] : []),
        ],
      },
      {
        n: 3,
        heading: "Hovet",
        lines: [STANDING[i.standing] ?? "", `Omdömet: ${v.verdict}`].filter(Boolean),
      },
      {
        n: 4,
        heading: "Du",
        lines: [
          wanted ? WANTED[wanted]! : "Du visste inte vad du ville, och natten bestämde åt dig.",
          ...(i.humanity <= 0
            ? [
                "Rollen kan inte spelas vidare. Under Rollblad kan du börja om med en ny rollperson i en ny stad.",
              ]
            : []),
          ...ENDINGS.filter((e) => e.group === "du" && endings.includes(e.key)).map(
            (e) => `${e.title}. ${e.line}`,
          ),
        ],
      },
      { n: 5, heading: "Staden", lines: [exposureLine(i.exposure)] },
      { n: 6, heading: "Efterspelet", lines: after.length ? after : ["Ingen i staden kom dig nära."] },
    ],
  };
}

/** Hur tiondet slutade, som staden berättar det (säsong II, akt 2). */
const TITHE: Readonly<Record<string, string>> = {
  court:
    "Arrendet är sålt och tiondet går genom Carl Holms bok, som det alltid har gjort. En container per kvartal lämnar hamnen utan fraktsedel, och ingen frågar.",
  player:
    "Arrendet är sålt, och tiondet har en ny fogde med en egen bok. Seneschalen hälsar fortfarande. Han hälsar lite för artigt.",
  hamnen:
    "Arrendet är sålt, och det första tiondet betalade tre familjer i hamnen det de skulle ha fått 2009. Hovet har inte glömt vem som föreslog det.",
};

/** Hur sändebudet slutade (säsong III). */
const ENVOY: Readonly<Record<string, string>> = {
  court:
    "Arkonten reste med furstinnans svar. Agnes Wrede sitter kvar i trappan, och hon har börjat se på sin seneschal som man ser på väder.",
  player:
    "Arkonten reste med ett namn i sin bok som inte var furstinnans. Från och med nu frågar Stockholm efter dig när Vinterhamn ska svara för något.",
  arkonten:
    "Camarillan har satt en förvaltare över Vinterhamn. Trappan står tom om nätterna, och Carl Holm står där han alltid har stått, bredvid den som sitter.",
};

/**
 * Säsongens epilog i en egen stad, när säsongens huvudfrågor är avgjorda. Säsong I avslutas med hur frågan om kaj 4
 * gick. Det rollen själv gjorde står i redovisningen; epilogen är stadens version.
 */
export function seasonEpilogue(season: number, outcome: string | null): string {
  if (season === 1)
    return [
      outcome ? (CITY[outcome] ?? "Frågan om kaj 4 avgjordes.") : "Frågan om kaj 4 avgjordes aldrig.",
      "Vinterhamn går in i en ny vinter. Hamnens arrende ska säljas, och alla som har något att förlora har börjat räkna.",
    ].join(" ");
  if (season === 2)
    return [
      TITHE[outcome ?? ""] ?? "Arrendet är sålt, och någon har gått i borgen.",
      "Camarillan har hört talas om Vinterhamn, och i Stockholm har någon börjat läsa protokollen.",
    ].join(" ");
  if (season === 3)
    return [
      ENVOY[outcome ?? ""] ??
        "Staden har fått svar på frågan om vem som äger natten. Det är inte ett svar alla tycker om.",
      "Isen har lagt sig över sundet igen. Vinterhamn går in i sin fjärde vinter med de svar den har fått, och med frågorna som ingen har ställt än.",
    ].join(" ");
  return "Ännu en vinter har gått i Vinterhamn.";
}
