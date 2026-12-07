/**
 * Lagarna i trapphallen: seneschalen Carl Holm läser Camarillans traditioner för dem som är nya vid hovet. Den som
 * har hört dem kan läsa dem igen under Hovet. Texterna är egna sammanfattningar av de sex traditionerna, som de
 * låter i Vinterhamn.
 *
 * Carl Holm är samme man som betalade för Viktors tystnad. Han läser lagen om maskeraden med samma lugna röst som
 * resten. Den som vet det hör det.
 */
import type { Effect, Story } from "../../rules-engine/src/index.ts";

export const TRADITIONS: readonly { id: string; title: string; text: string }[] = [
  {
    id: "lag.maskeraden",
    title: "Den första traditionen: Maskeraden",
    text: "Du ska inte visa dig för de levande som det du är. Den som gör det förlorar sina rättigheter, och den som avslöjar en annan förlorar dem också. Varje vittne är en skuld som någon måste betala.",
  },
  {
    id: "lag.domanen",
    title: "Den andra traditionen: Domänen",
    text: "Din domän är din så länge fursten erkänner den. Där bestämmer du vem som jagar. Den som kommer till en ny stad presenterar sig för den som håller den, och väntar på svar.",
  },
  {
    id: "lag.avkomman",
    title: "Den tredje traditionen: Avkomman",
    text: "Du ska inte skapa någon av ditt blod utan furstens tillstånd. Den som gör det utan lov dör, och den som blev skapad följer med i fallet.",
  },
  {
    id: "lag.ansvaret",
    title: "Den fjärde traditionen: Ansvaret",
    text: "Den du skapar är ditt ansvar tills fursten säger annat. Brott som hen begår är dina brott.",
  },
  {
    id: "lag.gastfriheten",
    title: "Den femte traditionen: Gästfriheten",
    text: "Visa den som håller staden respekt. Den som kommer hit ska presentera sig vid hovet inom tre nätter och lämna dess beslut ostört.",
  },
  {
    id: "lag.forintelsen",
    title: "Den sjätte traditionen: Förintelsen",
    text: "Du får inte ta en annan av ditt slags liv. Bara fursten kan ge den rätten, och bara den äldste kan kalla till blodsjakt.",
  },
];

const lore = (ids: readonly string[]): Effect[] =>
  TRADITIONS.filter((t) => ids.includes(t.id)).map((t) => ({
    type: "lore",
    id: t.id,
    title: t.title,
    text: t.text,
  }));
const ALL = TRADITIONS.map((t) => t.id);

export const LAGARNA_I_TRAPPHALLEN: Story = {
  id: "lagarna-i-trapphallen",
  version: 1,
  title: "Lagarna i trapphallen",
  teaser:
    "Seneschalen läser traditionerna för dem som är nya vid hovet. Han gör det varje natt, för den som lyssnar.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Trapphallen på Stadsmuseet luktar kall sten och fernissa. Carl Holm står på tredje trappsteget med en läderbunden bok som han aldrig öppnar. Tove Svarte står vid dörren och skriver ner vem som kommer in. ”Sex lagar”, säger Carl Holm. ”De är äldre än staden, och de gäller i den. Lyssna, så slipper ni lära er dem på annat sätt.”",
      choices: [
        {
          id: "listen",
          label: "Lyssna till slutet.",
          intent: "Höra alla sex, så som de låter här.",
          outcomes: { auto: { next: "lagarna" } },
        },
        {
          id: "ask",
          label: "Fråga vad Domänen betyder i Vinterhamn.",
          intent: "Få veta hur lagen tillämpas här, inte bara vad den säger.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "lagarna",
              text: "Carl Holm ler, som åt en elev som frågat rätt sak. ”Här betyder det att kajerna inte är någons. Ännu. Fursten ger dem till den som visar att hamnen kan hållas tyst.” Tove Svarte skriver något i sin bok.",
              effects: [
                {
                  type: "knowledge",
                  key: "lag.kajerna-ingens",
                  title: "Kajerna är ingens, ännu",
                  text: "Enligt seneschalen Carl Holm ger fursten kajerna till den som visar att hamnen kan hållas tyst.",
                  certainty: "trolig",
                },
                { type: "npc", npc: "carl-holm", delta: 1, note: "Frågade rätt sak i trapphallen." },
              ],
            },
            failure: {
              next: "lagarna",
              text: "”Domänen betyder det som står”, säger Carl Holm, och fortsätter läsa.",
            },
          },
        },
        {
          id: "leave",
          label: "Gå innan han är klar.",
          intent: "Du har bättre saker för dig i natt.",
          risk: "Du hör bara de två första.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du går hör du honom säga ”Avkomman” i ryggen. Tove Svarte stryker under något i sin bok.",
              effects: lore(["lag.maskeraden", "lag.domanen"]),
            },
          },
        },
      ],
    },
    lagarna: {
      id: "lagarna",
      text: "Han läser dem utan att se ner i boken. Maskeraden, Domänen, Avkomman, Ansvaret, Gästfriheten och Förintelsen. Vid den första stannar han en stund längre än vid de andra, och hans röst ändras inte. ”Nu har ni hört dem”, säger han. ”Ingen kan säga att ni inte visste.”",
      variants: [
        {
          when: [{ type: "holds", key: "kaj4.garderobskvittot" }],
          text: "Han läser dem utan att se ner i boken. När han kommer till Maskeraden tänker du på garderobskvittot i din ficka: ”betalt – C.H.” Hans röst ändras inte. ”Varje vittne är en skuld som någon måste betala”, säger han, och ser rakt på dig. ”Nu har ni hört dem. Ingen kan säga att ni inte visste.”",
        },
      ],
      choices: [
        {
          id: "thank",
          label: "Tacka honom och gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "Lagarna står nu under Hovet, så som du hörde dem.",
              effects: lore(ALL),
            },
          },
        },
        {
          id: "read-last",
          label: "Be att få läsa den sista lagen högt själv.",
          intent: "Låta hovet höra din röst säga den.",
          requires: [{ type: "ambition", ambitions: ["hovet"] }],
          binding: {
            confirm: "Läs Förintelsen högt inför hovet",
            witnesses: "Alla i trapphallen hör dig, och Tove Svarte skriver ner det i sin bok.",
          },
          outcomes: {
            auto: {
              next: "END",
              text: "Carl Holm räcker dig boken, uppslagen på fel sida. Du läser den ändå, utantill. Någon längst bak slutar viska. Tove Svarte skriver ner ditt namn.",
              effects: [
                ...lore(ALL),
                {
                  type: "npc",
                  npc: "carl-holm",
                  delta: 1,
                  mark: "läste-lagen",
                  note: "Läste den sjätte lagen inför hovet.",
                },
                {
                  type: "rumor",
                  claim:
                    "En av de nya läste den sjätte traditionen högt i trapphallen, utan att titta i boken.",
                  source: "något du hörde på Elysium",
                  teller: "en röst i trapphallen",
                },
              ],
            },
          },
        },
      ],
    },
  },
};
