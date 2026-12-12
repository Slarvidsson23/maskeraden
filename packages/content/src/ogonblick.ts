/**
 * Ögonblick: korta berättelser som inte kostar några timmar. De är det som händer mellan allt annat, i trapphuset
 * eller på väg hem, och de prövar inget annat än vem man är när ingen räknar. Ett av dem ger ett löfte med deadline.
 */
import { promise, type Story } from "../../rules-engine/src/index.ts";

export const GRANNEN: Story = {
  id: "grannen-i-trapphuset",
  version: 1,
  title: "Grannen i trapphuset",
  teaser:
    "Hon står med nycklarna i handen och ett barn som sover på axeln. Hon har sett dig förut, alltid på kvällen.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Maja på tredje våningen. Dottern heter Elsa och är sju. ”Du är ju alltid uppe när vi kommer hem”, säger Maja och flyttar barnet till andra axeln. ”Elsa ska vara lucia i skolan, om fyra kvällar. Klockan sju. Hon har frågat om du kommer. Jag vet inte varför, hon har bara sett dig i trappan.”",
      choices: [
        {
          id: "promise",
          label: "Lova att komma.",
          intent: "Säga ja till något som hör till de levande.",
          risk: "Du måste hålla det. Ett barn kommer att titta efter dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Maja ler som om hon inte hade väntat sig det. ”Hon kommer att bli så glad.” Elsa sover vidare, med munnen öppen mot din jacka.",
              effects: [
                { type: "flag", key: "ogonblick.elsa-lovat", value: true },
                {
                  type: "affected",
                  person: "Elsa",
                  key: "elsa.lovat",
                  kind: "lofte",
                  place: "hemma",
                  note: "Hon har frågat om du kommer, och du sa ja. Hon räknar kvällarna.",
                },
                promise({
                  kept: "ogonblick.elsa-hallet",
                  text: "Du lovade Maja att komma när Elsa är lucia i skolan.",
                  nights: 4,
                  scene: "lucia-i-skolan",
                  renegotiated: "ogonblick.elsa-omforhandlat",
                  note: "Kvällen kom och gick. Elsa letade efter dig i salen, säger Maja i trappan, och tittar inte på dig när hon säger det.",
                  broken: [
                    { type: "humanity_check", reason: "Du lovade ett barn att komma, och kom inte." },
                    { type: "flag", key: "ogonblick.elsa-svikit", value: true },
                    {
                      type: "affected",
                      person: "Elsa",
                      key: "elsa.svikit",
                      kind: "skada",
                      place: "hemma",
                      note: "Hon letade efter dig i salen. Maja hälsar kortare i trappan nu.",
                    },
                  ],
                }),
              ],
            },
          },
        },
        {
          id: "nights",
          label: "Säg att du jobbar nätter.",
          intent: "Vara vänlig utan att lova något.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Klart du gör.” Maja nickar. ”Hon kommer att fråga igen nästa år.” Hon låser upp och går in. Du står kvar en stund i trapphuset.",
            },
          },
        },
        {
          id: "silent",
          label: "Le och gå förbi.",
          intent: "Inte bli någon i deras liv.",
          outcomes: {
            auto: {
              next: "END",
              text: "Maja ser efter dig. Dörren går igen bakom henne. I morgon kommer hon att hälsa lite kortare.",
            },
          },
        },
      ],
    },
  },
};

export const LUCIA: Story = {
  id: "lucia-i-skolan",
  version: 1,
  title: "Lucia i skolan",
  teaser:
    "Aulan luktar kaffe och våta jackor. Längst fram står en rad barn i vita särkar och väntar på att ljuset ska släckas.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 2,
  cooldown: "once",
  entry: "start",
  requires: [
    { type: "flag", key: "ogonblick.elsa-lovat", value: true },
    { type: "flag", key: "ogonblick.elsa-hallet", value: false },
    { type: "flag", key: "ogonblick.elsa-svikit", value: false },
    { type: "flag", key: "ogonblick.elsa-omforhandlat", value: false },
  ],
  nodes: {
    start: {
      id: "start",
      text: "Du står längst bak, där ljuset från korridoren inte når. Föräldrarna filmar. Någon har en termos. Ett hjärta slår hårt i rummet, och det är inte ditt. Elsa går tredje i ledet med ljuskronan lite sned. Hon tittar ut över salen.",
      choices: [
        {
          id: "wave",
          label: "Lyft handen så att hon ser dig.",
          intent: "Vara där, på riktigt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon ser dig. Hon vinkar inte, för man vinkar inte när man är lucia, men hon sjunger lite högre. Efteråt springer hon fram och säger att du kom. Maja säger ingenting, men hon kramar dig, och du låter henne.",
              effects: [
                { type: "flag", key: "ogonblick.elsa-hallet", value: true },
                {
                  type: "affected",
                  person: "Elsa",
                  key: "elsa.kom",
                  kind: "hjalp",
                  place: "hemma",
                  note: "Hon sjöng lite högre när hon såg dig. Hon berättar det för alla i trappan.",
                },
                {
                  type: "insight",
                  key: "elsa-lucia",
                  title: "Jag kom",
                  text: "Ett barn letade efter mig i en sal full av levande, och jag var där.",
                },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Gå innan sången är slut.",
          intent: "Hålla löftet utan att stanna i ljuset.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du hinner höra första versen. Sedan är du ute i snön. Maja skriver senare att Elsa såg dig, och att det räckte.",
              effects: [
                { type: "flag", key: "ogonblick.elsa-hallet", value: true },
                {
                  type: "affected",
                  person: "Elsa",
                  key: "elsa.gick-tidigt",
                  kind: "mote",
                  place: "hemma",
                  note: "Hon såg dig under första versen. När hon letade efter dig efteråt var du borta.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

/**
 * Majas dörr (korrigeringsplanen 12 dec): ett löfte går att omförhandla i förväg. Det kostar något, Maja svarar på
 * sitt eget sätt, och löftet står som omförhandlat i stället för brutet.
 */
export const MAJAS_DORR: Story = {
  id: "majas-dorr",
  version: 1,
  title: "Majas dörr",
  teaser: "Du har lovat att komma när Elsa är lucia. Det går fortfarande att knacka på och säga som det är.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "start",
  requires: [
    { type: "flag", key: "ogonblick.elsa-lovat", value: true },
    { type: "flag", key: "ogonblick.elsa-hallet", value: false },
    { type: "flag", key: "ogonblick.elsa-svikit", value: false },
  ],
  nodes: {
    start: {
      id: "start",
      text: "Det luktar fiskpinnar i trapphuset. Bakom Majas dörr övar någon på en sång, samma vers om och om igen, en halv ton för högt. Du står med handen lyft. Det är fortfarande några kvällar kvar.",
      choices: [
        {
          id: "knacka",
          label: "Knacka och säg att du inte kan komma.",
          intent: "Hellre en ärlig besvikelse nu än en tom stol sedan.",
          risk: "Maja kommer att minnas att du sa det i förväg. Elsa kommer att minnas att du inte kom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Maja öppnar med en sked i handen. Du säger det enkelt: att du inte kommer att kunna, att det inte handlar om Elsa. Hon står tyst en stund. ”Säg det till henne själv”, säger hon och kliver åt sidan. Elsa står i hallen i en särk som är för lång. Hon lyssnar med hela ansiktet. Sedan frågar hon om du kan lyssna på versen nu i stället. Du lyssnar. Den är en halv ton för hög hela vägen.",
              effects: [
                { type: "flag", key: "ogonblick.elsa-omforhandlat", value: true },
                {
                  type: "affected",
                  person: "Elsa",
                  key: "elsa.omforhandlat",
                  kind: "mote",
                  place: "hemma",
                  note: "Du sa i förväg att du inte kunde komma, och lyssnade på versen i hallen i stället.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Sänk handen och gå upp till dig.",
          intent: "Låta löftet stå, och se vad kvällarna ger.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går uppför trappan. Sången följer dig två våningar. Löftet står kvar, med sin frist.",
            },
          },
        },
      ],
    },
  },
};

export const SNON_PA_KAJEN: Story = {
  id: "snon-pa-kajen",
  version: 1,
  title: "Snön på kajen",
  teaser: "Det börjar snöa när du går längs vattnet. Det tar ingen tid alls.",
  type: "personal",
  area: "hamnen",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Snön faller rakt ner i ljuset från lyktorna. Den smälter inte på din hand. Den ligger kvar, flinga för flinga, tills du borstar bort den.",
      choices: [
        {
          id: "stay",
          label: "Stå still och se på den.",
          intent: "Minnas hur det var att frysa.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du minns kylan i fingrarna en januarimorgon för länge sedan, och hur någon blåste varm luft i dina händer. Du minns inte vem. Men du minns att det fanns någon.",
              effects: [
                {
                  type: "insight",
                  key: "snon",
                  title: "Någon blåste i mina händer",
                  text: "Jag minns inte vem, men jag minns att det fanns någon.",
                },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Gå vidare.",
          intent: "Natten är kort.",
          outcomes: {
            auto: { next: "END", text: "Snön lägger sig bakom dig. Dina spår är de enda som inte smälter." },
          },
        },
      ],
    },
  },
};
