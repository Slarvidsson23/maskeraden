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
      text: "Maja på tredje våningen. Dottern heter Elsa och är sju. ”Du är ju alltid uppe när vi kommer hem”, säger Maja och flyttar barnet till andra axeln. ”Elsa spelar lucia i skolan på fredag kväll. Klockan sju. Hon har frågat om du kommer. Jag vet inte varför, hon har bara sett dig i trappan.”",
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
                promise({
                  kept: "ogonblick.elsa-hallet",
                  text: "Du lovade Maja att komma när Elsa spelar lucia på fredag.",
                  nights: 4,
                  note: "Fredagen kom och gick. Elsa letade efter dig i salen, säger Maja i trappan, och tittar inte på dig när hon säger det.",
                  broken: [
                    { type: "humanity_check", reason: "Du lovade ett barn att komma, och kom inte." },
                    { type: "flag", key: "ogonblick.elsa-svikit", value: true },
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
              effects: [{ type: "flag", key: "ogonblick.elsa-hallet", value: true }],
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
