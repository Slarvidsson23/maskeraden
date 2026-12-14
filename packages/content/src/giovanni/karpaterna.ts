/**
 * Giovannikrönikan, del I: Karpaterna 1444. Berättelserna här hör till epoken 1444 och erbjuds bara i en krönika
 * byggd ur mallen karpaterna-1444 (supabase/templates). Platsernas slug står i mallen.
 *
 * G3 byggde resescenen till borgen. G4 bygger Middagen (middagen.ts): kvällen på värdshuset, vagnen, plågoscenen
 * och anfallet, med förberättelsen och gästerna i prolog.ts. Texten är skriven på nytt i Maskeradens röst; inget
 * står ordagrant som i boken.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { medErfarenhet } from "./erfarenhet.ts";
import { MIDDAGEN } from "./middagen.ts";
import { BORGEN, LEJONET } from "./borgen.ts";
import { VALET } from "./valet.ts";
import { KARPATERNA_NATTER } from "./karpaterna-natter.ts";

/** Resescenen mellan värdshuset och borgen. Startas av vägen, och slutar med att rollen är framme eller vänder. */
export const VAGEN_TILL_BORGEN: Story = {
  id: "vagen-till-borgen",
  version: 1,
  era: "1444",
  travel: true,
  title: "Vägen genom passet",
  teaser: "Två timmar uppför, med skymningen i ryggen.",
  type: "street",
  register: "street",
  area: "karpaterna",
  themes: [],
  hours: 2,
  cooldown: "chapter",
  entry: "passet",
  nodes: {
    passet: {
      id: "passet",
      text: "Vägen smalnar där granarna går ända ner till stigen. Någon har lämnat en kärra med brutet hjul tvärs över passet, och oxen som borde dra den finns ingenstans. Det luktar rök, men ingen eld syns. Borgens torn skymtar ovanför trädtopparna, närmare än det borde vara.",
      choices: [
        {
          id: "se",
          label: "Stanna och se dig omkring innan du går fram till kärran.",
          intent: "Upptäcka vem som har ställt den där.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 7 },
          outcomes: {
            success: {
              next: "runt",
              text: "Bakom den tredje granen sitter en man på huk med en kniv i handen och väntar på att du ska böja dig över hjulet. Han har inte sett att du har sett honom.",
            },
            failure: {
              next: "bakhallet",
              text: "Du ser ingenting förrän du står vid kärran. Då är det för sent att inte ha sett dem.",
            },
            botch: {
              next: "bakhallet",
              text: "Du går rakt fram till hjulet och böjer dig över det. Någon skrattar bakom dig.",
            },
          },
        },
        {
          id: "varna",
          label: "Gå tillbaka till värdshuset och väck dem som ska samma väg.",
          intent: "Ge de andra ett försprång, även om din egen väg blir längre.",
          outcomes: {
            auto: {
              next: "END",
              text: "Sigismund öppnar i nattskjortan och svär, men han väcker dem. Två köpmän bestämmer sig för att vänta på dagsljus och en eskort från staden. Du går ensam tillbaka mot passet i gryningsgrått och hinner inte höra vad de sa till varandra. När du kommer fram står kärran kvar, men ingen sitter bakom granarna längre. Någon har varnat dem också.",
              effects: [
                { type: "arrive", back: true },
                { type: "legacy", key: "giovanni-1:varnade-vardshuset" },
              ],
            },
          },
        },
        {
          id: "vand",
          label: "Vänd om. Borgen finns kvar i morgon.",
          intent: "Inte gå in i något du inte ser slutet på.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går tillbaka samma väg du kom. Kärran står kvar i passet när du ser dig om, och nu är det någon som sitter på den.",
              effects: [{ type: "arrive", back: true }],
            },
          },
        },
      ],
    },
    runt: {
      id: "runt",
      text: "Det finns en fårstig ovanför vägen. Den är brant, och stenarna lossnar under fötterna.",
      choices: [
        {
          id: "klattra",
          label: "Ta fårstigen förbi dem.",
          intent: "Komma fram utan att någon vet att du gick här.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Du kommer ner på vägen igen långt ovanför kärran. När portvakten öppnar luckan i borgporten frågar han hur du kom förbi passet. Du svarar inte.",
              effects: [{ type: "arrive" }],
            },
            failure: {
              next: "bakhallet",
              text: "En sten rullar ner på vägen och slår i kärrans sida. Mannen bakom granen reser sig.",
            },
          },
        },
      ],
    },
    bakhallet: {
      id: "bakhallet",
      text: "De är tre. Den som talar har en tom hylsa där svärdet borde sitta och en röst som är vänligare än hans ärende. Han vill ha din börs, ditt sigill och ditt namn, i den ordningen.",
      choices: [
        {
          id: "slass",
          label: "Gå igenom dem.",
          intent: "Låta dem förstå att de valde fel resenär.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Den vänlige ligger kvar på vägen. De andra två springer in bland granarna. Du har blod på ärmen när du når borgporten, och inte bara ditt eget.",
              effects: [{ type: "arrive" }],
            },
            failure: {
              next: "END",
              text: "Du kommer fram till slut, utan börs och med en skåra över handen. Portvakten ser på dig länge innan han öppnar.",
              effects: [{ type: "arrive" }, { type: "capital", amount: -2, note: "Börsen i passet." }],
            },
          },
        },
        {
          id: "forhandla",
          label: "Förhandla om fri väg, och fråga vem som betalar dem för att stå här.",
          intent: "Komma förbi utan blod, och få veta vem som vill att vägen ska vara stängd.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Den vänlige hör att du förstår vad det är att vara utan sold. Han låter dig gå, och han följer med en bit. Det var en adelsman med ärr längs högra kinden som betalade dem, säger han, för att ingen skulle komma upp till borgen utan att han fick veta det. Han ville ha namnen. Inte börserna.",
              effects: [{ type: "arrive" }, { type: "legacy", key: "giovanni-1:passet-namngav-lothar" }],
            },
            failure: {
              next: "END",
              text: "Ni kommer överens till slut, men inte om allt. Han får hälften av din börs och ett löfte om en tjänst längre fram, och han skriver upp ditt ansikte i minnet. Du har en skuld i passet nu.",
              effects: [
                { type: "arrive" },
                { type: "capital", amount: -1, note: "Halva tullen i passet." },
                { type: "legacy", key: "giovanni-1:skuld-i-passet" },
              ],
            },
          },
        },
        {
          id: "betala",
          label: "Ge honom börsen men inte namnet.",
          intent: "Köpa sig förbi utan att lämna något som går att spåra.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han väger börsen i handen och nickar, som om ni hade gjort affärer förr. Namnet frågar han inte efter igen. Det är det som oroar dig hela vägen upp till porten.",
              effects: [{ type: "arrive" }, { type: "capital", amount: -1, note: "Tullen i passet." }],
            },
          },
        },
        {
          id: "fly",
          label: "Spring tillbaka nerför vägen.",
          intent: "Behålla allt utom värdigheten.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ingen följer efter. De skrattar bara. Värdshusets ljus syns nedanför passet långt innan du hör ditt eget andetag igen.",
              effects: [{ type: "arrive", back: true }],
            },
          },
        },
      ],
    },
  },
};

export const KARPATERNA_STORIES: readonly Story[] = medErfarenhet([
  VAGEN_TILL_BORGEN,
  MIDDAGEN,
  BORGEN,
  LEJONET,
  VALET,
  ...KARPATERNA_NATTER,
]);

/** Platserna i Karpaterna 1444, med samma slug som i mallen (supabase/templates/karpaterna-1444.sql). */
export const KARPATERNA_PLACES: Readonly<
  Record<string, { slug: string; name: string; area: string; where: string }>
> = {
  "roda-lammet": {
    slug: "roda-lammet",
    name: "Värdshuset Röda lammet",
    area: "karpaterna",
    where: "nedanför passet",
  },
  herresatet: { slug: "herresatet", name: "Herresätet", area: "karpaterna", where: "tre timmar in i skogen" },
  borgen: { slug: "borgen", name: "Borgen ovanför passet", area: "karpaterna", where: "ovanför passet" },
  lejonet: {
    slug: "lejonet",
    name: "Lejonets värdshus",
    area: "karpaterna",
    where: "en natts färd från borgen",
  },
  klostret: {
    slug: "klostret",
    name: "S:t Timoteus kloster",
    area: "karpaterna",
    where: "bland trädgårdarna i dalen",
  },
};
