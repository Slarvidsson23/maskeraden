/**
 * Giovannikrönikan, del I: Karpaterna 1444. Berättelserna här hör till epoken 1444 och erbjuds bara i en krönika
 * byggd ur mallen karpaterna-1444 (supabase/templates). Platsernas slug står i mallen.
 *
 * G3 bygger det som resorna behöver: resescenen till borgen och kvällen på värdshuset som slutar med att rollen
 * förs bort. Middagen, gästerna och vinjetterna kommer i G4. Texten är skriven på nytt i Maskeradens röst; inget
 * står ordagrant som i boken.
 */
import type { Story } from "../../../rules-engine/src/index.ts";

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

/**
 * Kvällen på värdshuset: rollen väntar med de andra gästerna, och vinet smakar fel. Hur det än går vaknar hon någon
 * annanstans. Det fasta i händelsen döljs: det som spelaren påverkar är vad hon minns, och vem hon såg.
 */
export const KVALLEN_PA_VARDSHUSET: Story = {
  id: "kvallen-pa-vardshuset",
  version: 1,
  era: "1444",
  title: "Kvällen på Röda lammet",
  teaser: "Inbjudan sa att ni skulle hämtas efter mörkrets inbrott. Ingen har kommit.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "flag", key: "karpaterna.bortford", value: false }],
  entry: "vantan",
  nodes: {
    vantan: {
      id: "vantan",
      text: "Elden i Röda lammets skänkrum brinner för högt för en så liten sal. Tolv främlingar väntar med dig, och alla har samma inbjudan i fickan, förseglad med samma lack. Värden bär in vin som ingen har beställt och säger att det är betalt. En köpman från Brassó skålar med dig utan att fråga vad du heter.",
      choices: [
        {
          id: "dricka",
          label: "Ta emot bägaren. Det vore oartigt att låta bli.",
          intent: "Smälta in bland de andra gästerna.",
          outcomes: {
            auto: {
              next: "morkret",
              text: "Vinet är tungt och sött, med något bittert längst bak på tungan som du skyller på tunnan.",
            },
          },
        },
        {
          id: "smaka",
          label: "Håll bägaren mot läpparna, och se vem som tittar.",
          intent: "Ta reda på vem som har ordnat kvällen.",
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "morkret",
              text: "Värden tittar inte på gästerna. Han tittar på kannorna, och på en man i kusklivré vid dörren som räknar bägare. När kuskens blick möter din ler han, och du förstår att det inte spelar någon roll vad du dricker. Någon har redan lagt något i luften, i elden eller i brödet. Du minns hans ansikte.",
              effects: [{ type: "flag", key: "karpaterna.sag-kusken", value: true }],
            },
            failure: {
              next: "morkret",
              text: "Ingen tittar på dig. Det är det sista du tänker innan rummet börjar luta.",
            },
          },
        },
      ],
    },
    morkret: {
      id: "morkret",
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.sag-kusken" }],
          text: "Köpmannen från Brassó har somnat med huvudet på bordet. Elden låter som ett hav. Det är kusken som lyfter dig under armarna, och han nynnar. Det sista du ser av Röda lammet är skyltens lamm, rött i lyktskenet, och hans ansikte, som du lovar dig själv att komma ihåg.",
        },
      ],
      text: "Köpmannen från Brassó har somnat med huvudet på bordet. Elden låter som ett hav. Någon lyfter dig under armarna, och det sista du ser av Röda lammet är skyltens lamm, rött i lyktskenet, som gungar fast det inte blåser.",
      choices: [
        {
          id: "ge-efter",
          label: "Låt mörkret ta dig.",
          intent: "Det finns inget annat att göra.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du vaknar på ett stengolv som är kallt på ett sätt som inget golv på ett värdshus är.",
              effects: [
                { type: "flag", key: "karpaterna.bortford", value: true },
                {
                  type: "move",
                  place: "herresatet",
                  reason: "kidnapped",
                  note: "Du minns vinet, elden och skylten. Sedan ingenting.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KARPATERNA_STORIES: readonly Story[] = [VAGEN_TILL_BORGEN, KVALLEN_PA_VARDSHUSET];
