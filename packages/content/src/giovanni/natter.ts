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
