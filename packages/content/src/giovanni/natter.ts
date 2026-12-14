/**
 * Nätterna i staden (Giovannikrönikan: en modigare krönika, 14 december). Mellan två huvudscener ligger ett fönster
 * av fria nätter. Där finns sidoscener: rollen kan besöka sin by, jaga, lyssna, träffa människor och ställa till
 * saker. Nätterna är färre än scenerna, så spelaren måste välja. Huvudscenen finns kvar som nästa steg hela tiden,
 * och den som börjar den lämnar resten av nätterna oanvända.
 *
 * Klockan är flaggor med ett prefix: varje sidoscen sätter `<prefix><id>` när den tar slut, och villkoret `count`
 * räknar dem. Ryktet räknas på samma sätt, med flaggor under `<del>.rykte.`.
 */
import type { Condition, Effect, Outcome, Story } from "../../../rules-engine/src/index.ts";

export interface NightWindow {
  id: string;
  /** Rubriken i listan, till exempel "Veckan före offret". */
  title: string;
  /** Kort rad om vad nätterna är. */
  intro: string;
  /** Flaggornas prefix för nätter som är använda. */
  prefix: string;
  nights: number;
  /** När fönstret är öppet. */
  open: readonly Condition[];
  /** Prefixet för ryktet i delen. */
  rumor: string;
}

export const NIGHT_WINDOWS: Readonly<Record<string, NightWindow>> = {
  lammet: {
    id: "lammet",
    title: "Dagarna före middagen",
    intro:
      "Inbjudan ligger på bordet. Det är två dagar kvar till vagnen kommer, och du är fortfarande människa.",
    prefix: "karpaterna.natt.lammet.",
    nights: 2,
    open: [{ type: "flag", key: "karpaterna.anfallet", value: false }],
    rumor: "karpaterna.rykte.",
  },
  deverick: {
    id: "deverick",
    title: "Nätterna i Deverick",
    intro: "Grundarna har släppt kedjorna men inte dig. Borgen är din värld några nätter till.",
    prefix: "karpaterna.natt.deverick.",
    nights: 2,
    open: [
      { type: "flag", key: "karpaterna.akt2-borgen" },
      { type: "flag", key: "karpaterna.akt2-klostret", value: false },
    ],
    rumor: "karpaterna.rykte.",
  },
  veckan: {
    id: "veckan",
    title: "Veckan före offret",
    intro:
      "Claudius kommer om sju nätter. Några av dem är dina. Det du gör med dem följer med dig, långt efter den här veckan.",
    prefix: "karpaterna.natt.veckan.",
    nights: 4,
    open: [
      { type: "flag", key: "karpaterna.akt2-klostret" },
      { type: "flag", key: "karpaterna.del1-slut", value: false },
    ],
    rumor: "karpaterna.rykte.",
  },
  hemkomsten: {
    id: "hemkomsten",
    title: "Tvåhundra år",
    intro: "Innan London tar dig: en natt för att minnas det du har gjort sedan elden.",
    prefix: "viktoria.natt.hemkomsten.",
    nights: 1,
    open: [
      { type: "flag", key: "viktoria.paris", value: false },
      { type: "flag", key: "viktoria.astor", value: false },
    ],
    rumor: "viktoria.rykte.",
  },
  london48: {
    id: "london48",
    title: "Nätter i London",
    intro:
      "Gasljus, kolrök och fyra miljoner människor. Staden är din några nätter, innan sekterna kräver dig igen.",
    prefix: "viktoria.natt.london.",
    nights: 4,
    open: [
      { type: "flag", key: "viktoria.spar" },
      { type: "flag", key: "viktoria.bok1", value: false },
    ],
    rumor: "viktoria.rykte.",
  },
  egypten: {
    id: "egypten",
    title: "Nätter i Egypten",
    intro:
      "Kairo, Alexandria och öknen söderut. Giovanni är redan på väg mot graven, men vägen dit går att köpa, stjäla eller be om.",
    prefix: "viktoria.natt.egypten.",
    nights: 2,
    open: [
      { type: "flag", key: "viktoria.kartan" },
      { type: "flag", key: "viktoria.del3-slut", value: false },
    ],
    rumor: "viktoria.rykte.",
  },
  boston29: {
    id: "boston29",
    title: "Nätter i Boston 1929",
    intro:
      "Förbudstiden, jazz och sprit från Kanada. Staden är ung och girig, och några av dess nätter är dina.",
    prefix: "boston.natt.1929.",
    nights: 2,
    open: [
      { type: "flag", key: "boston.massan" },
      { type: "flag", key: "boston.akt1", value: false },
    ],
    rumor: "boston.rykte.",
  },
  boston59: {
    id: "boston59",
    title: "Nätter i Boston 1959",
    intro: "Trettio år senare. De du kände 1929 har grått hår, utom de som dricker av dig.",
    prefix: "boston.natt.1959.",
    nights: 1,
    open: [
      { type: "flag", key: "boston.akt1" },
      { type: "flag", key: "boston.akt2", value: false },
    ],
    rumor: "boston.rykte.",
  },
  boston72: {
    id: "boston72",
    title: "Nätter i Boston 1972",
    intro: "RICO-lagen, FBI och en rättegång. Staden har börjat ställa frågor om dem som inte åldras.",
    prefix: "boston.natt.1972.",
    nights: 2,
    open: [
      { type: "flag", key: "boston.akt2" },
      { type: "flag", key: "boston.akt3", value: false },
    ],
    rumor: "boston.rykte.",
  },
  boston99: {
    id: "boston99",
    title: "Nätter i Boston 1999",
    intro:
      "Sjuttio år i samma stad. Röda mattan är en parkering nu. Några av dem som var unga 1929 lever fortfarande.",
    prefix: "boston.natt.1999.",
    nights: 2,
    open: [
      { type: "flag", key: "boston.akt3" },
      { type: "flag", key: "boston.del4-slut", value: false },
    ],
    rumor: "boston.rykte.",
  },
  rom: {
    id: "rom",
    title: "Nätter i Rom",
    intro:
      "Rom 1666: palats och gränder, kardinaler och tjuvar. Tjuvens spår kallnar för varje natt, men några av dem är dina.",
    prefix: "europa.natt.rom.",
    nights: 2,
    open: [
      { type: "flag", key: "europa.kallelsen" },
      { type: "flag", key: "europa.akt1-slut", value: false },
    ],
    rumor: "europa.rykte.",
  },
  alperna: {
    id: "alperna",
    title: "Passet över Alperna",
    intro: "Snö, rövare och munkar med en tro som bränns. En natt i passet innan Svarta klostret.",
    prefix: "europa.natt.alperna.",
    nights: 1,
    open: [
      { type: "flag", key: "europa.akt1-slut" },
      { type: "flag", key: "europa.akt2-ankomst", value: false },
    ],
    rumor: "europa.rykte.",
  },
  london66: {
    id: "london66",
    title: "London efter pesten",
    intro: "Staden har begravt var sjätte invånare på ett år. Den som går om nätterna här går bland de döda.",
    prefix: "europa.natt.london.",
    nights: 2,
    open: [
      { type: "flag", key: "europa.akt3-london" },
      { type: "flag", key: "europa.akt3-finalen", value: false },
    ],
    rumor: "europa.rykte.",
  },
};

/** Hur många av fönstrets nätter som är använda. */
export function nightsUsed(w: NightWindow, flags: Readonly<Record<string, boolean>>): number {
  return Object.entries(flags).filter(([k, v]) => v && k.startsWith(w.prefix)).length;
}

/** Hur mycket det talas om rollen i delen, i ord. */
export function rumorWord(w: NightWindow, flags: Readonly<Record<string, boolean>>): string {
  const n = Object.entries(flags).filter(([k, v]) => v && k.startsWith(w.rumor)).length;
  return n === 0
    ? "Ingen talar om dig."
    : n === 1
      ? "Någon har börjat viska."
      : n <= 3
        ? "Det viskas om dig."
        : "Det talas om dig, öppet.";
}

const withEnd = (o: Outcome | undefined, done: Effect): Outcome | undefined =>
  o && o.next === "END" ? { ...o, effects: [...(o.effects ?? []), done] } : o;

/**
 * Gör en berättelse till en natt i fönstret: den erbjuds bara medan fönstret är öppet och nätterna räcker, bara en
 * gång, och den tar en natt när den tar slut.
 */
export function nightStory(windowId: keyof typeof NIGHT_WINDOWS & string, story: Story): Story {
  const w = NIGHT_WINDOWS[windowId]!;
  const done: Effect = { type: "flag", key: `${w.prefix}${story.id}`, value: true };
  return {
    ...story,
    night: w.id,
    requires: [
      ...w.open,
      { type: "count", prefix: w.prefix, min: 0, max: w.nights - 1 },
      { type: "flag", key: `${w.prefix}${story.id}`, value: false },
      ...(story.requires ?? []),
    ],
    nodes: Object.fromEntries(
      Object.entries(story.nodes).map(([id, n]) => [
        id,
        {
          ...n,
          choices: n.choices.map((c) => ({
            ...c,
            outcomes: {
              success: withEnd(c.outcomes.success, done),
              failure: withEnd(c.outcomes.failure, done),
              botch: withEnd(c.outcomes.botch, done),
              auto: withEnd(c.outcomes.auto, done),
            },
            ...(c.beast ? { beast: { ...c.beast, outcome: withEnd(c.beast.outcome, done)! } } : {}),
          })),
        },
      ]),
    ),
  };
}
