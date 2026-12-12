/**
 * Säsong II, akt 2: Tiondet. Arrendet är sålt, och den nya arrendatorn betalar ett tionde till hovet, i pengar och i
 * nätter då grinden står öppen. Carl Holm har alltid tagit upp det i sin bok. Nu vill fler hålla i boken:
 *
 * - **Carl Holm** vill att allt ska vara som förut (utfallet `court`).
 * - **Tove Svarte** vill att tiondet ska föras av någon Ventrue kan lita på, och det kan vara rollen (`player`).
 * - **Marit Berg** vill att tiondet först betalar ersättningen från 2009 (`hamnen`).
 *
 * Seneschalen för två böcker. Den som hittar den andra kan säga det inför hovet. Fursten avgör när kapitlet tar slut,
 * med förslaget från Avräkningen. Akten startar när budgivningen är avgjord (scenario.follows).
 */
import type { Story } from "../../rules-engine/src/index.ts";

const TIOND = "tiondet";
const AKTIV = { type: "scenario", scenario: TIOND, status: ["active", "resolution"] } as const;

export const TIONDET: Story = {
  id: "tiond-boken",
  version: 1,
  title: "Tiondet",
  teaser:
    "Carl Holm läser upp hamnens första tionde inför hovet. Summan är rund. Det brukar inte siffror vara.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  scenario: TIOND,
  requires: [AKTIV],
  brief: {
    question: "Vem tar upp hamnens tionde, och vad ska det betala?",
    decides: "Furstinnan, när kapitlet tar slut. Den som har ett förslag lägger det vid Avräkningen.",
    proposals: [
      { text: "Seneschalen tar upp tiondet, som förut.", status: "Carl Holm räknar med det." },
      { text: "En fogde tar upp tiondet och för en egen bok.", status: "Tove Svarte letar efter någon." },
      { text: "Tiondet betalar först ersättningen från 2009.", status: "Facket har räknat ut beloppet." },
    ],
    positions: [
      { who: "Carl Holm", stance: "Säger att boken alltid har stämt." },
      { who: "Tove Svarte", stance: "Säger att pengar är Ventrues sak." },
      { who: "Marit Berg", stance: "Är inte här. Hon är människa. Hon vet ändå." },
    ],
    risks: [
      "Den som rör boken rör seneschalen.",
      "Den som lovar facket något har lovat det i hamnen, inte i hovet.",
    ],
  },
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Carl Holm, seneschal", "Tove Svarte", "hovet"],
      text: "Carl Holm läser upp tiondet från hamnens nya arrendator: en summa i kronor, tre nätter i månaden då grinden till kaj 4 står öppen och ingen frågar, och en container per kvartal som ingen öppnar. Summan är jämn. Han stänger boken innan han har sagt den sista siffran, och öppnar den igen när han märker att någon ser på.",
      notices: [
        {
          when: [{ type: "scenario", scenario: "budgivningen", outcome: ["player"] }],
          text: "Du gick i borgen för arrendatorn. Flera i trappan ser på dig när summan läses, som om den var din.",
        },
        {
          when: [{ type: "scenario", scenario: "budgivningen", outcome: ["court"] }],
          text: "Furstinnan gick själv i borgen. Det är hennes namn under summan, och Carl Holms handstil.",
        },
      ],
      choices: [
        {
          id: "fraga",
          label: "Fråga högt om du får se boken.",
          intent: "Låta hovet höra att någon vill veta hur tiondet räknas.",
          risk: "Seneschalen glömmer inte vem som frågar.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "”Naturligtvis”, säger Carl Holm, och vänder boken mot dig. Siffrorna stämmer. Det är det som är fel med dem: de stämmer för bra, som om ingen någonsin hade strukit något.",
              effects: [
                { type: "flag", key: "tiond.borjat", value: true },
                { type: "flag", key: "tiond.fragade", value: true },
                { type: "deed", deed: "sedd-i-salongen", circles: ["hovet"] },
                { type: "npc", npc: "carl-holm", delta: -1, note: "Bad att få se boken inför hovet." },
              ],
            },
          },
        },
        {
          id: "rakna",
          label: "Räkna efter i huvudet medan han läser.",
          intent: "Veta om summan går ihop, utan att någon märker att du räknar.",
          roll: { pool: ["attributes.intelligence", "abilities.finance"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Arrendet, tiondet, nätterna. Det går ihop på kronan. Det enda som inte går ihop är containern: den finns i tiondet men inte i arrendet. Någon får något som ingen har betalat för.",
              effects: [
                { type: "flag", key: "tiond.borjat", value: true },
                {
                  type: "knowledge",
                  key: "tiond.containern",
                  title: "Containern som ingen öppnar",
                  text: "Tiondet tar en container per kvartal som inte står i arrendet. Någon får något som ingen har betalat för.",
                  certainty: "trolig",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Du tappar räkningen vid nätterna. Hur mycket är en natt med öppen grind värd? Ingen i hallen verkar veta det, och alla verkar tycka att det är rätt.",
              effects: [{ type: "flag", key: "tiond.borjat", value: true }],
            },
          },
        },
        {
          id: "tyst",
          label: "Lyssna och säg ingenting.",
          intent: "Se vem som reagerar på summan.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tove Svarte skriver ner summan i sin egen bok. Det är det enda hon skriver i kväll.",
              effects: [{ type: "flag", key: "tiond.borjat", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const ANDRA_BOKEN: Story = {
  id: "tiond-andra-boken",
  version: 1,
  title: "Den andra boken",
  teaser:
    "Carl Holms arbetsrum i Stadsmuseet är låst efter midnatt. Han för två böcker. Alla vet det. Ingen har sett den andra.",
  type: "personal",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 2,
  cooldown: "once",
  scenario: TIOND,
  requires: [AKTIV, { type: "flag", key: "tiond.borjat" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Arbetsrummet ligger innanför arkivet, bakom en dörr med messingskylt. Vakten går sin runda var fyrtionde minut. Han går fortare förbi den dörren än de andra.",
      notices: [
        {
          when: [{ type: "flag", key: "tiond.fragade" }],
          text: "Sedan du bad att få se boken låser Carl Holm arbetsrummet två gånger.",
        },
        {
          when: [{ type: "knows", key: "tiond.containern" }],
          text: "Du vet vad du letar efter: en container per kvartal, och vart den tar vägen.",
        },
      ],
      choices: [
        {
          id: "smyg",
          label: "Gå in mellan två rundor.",
          intent: "Hitta den andra boken och se vad som står i den.",
          risk: "Blir du sedd är det seneschalens rum du var i.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "boken",
              text: "Låset är gammalt och dörren tung. Boken ligger inte i skrivbordet utan under det, fasttejpad, som i en film som Carl Holm aldrig skulle erkänna att han har sett.",
            },
            failure: {
              next: "END",
              text: "Vakten kommer tillbaka för tidigt. Han säger ingenting, bara tittar på dig och sedan på dörren. Nästa natt vet Carl Holm att någon har varit där. Han vet vem.",
              effects: [
                { type: "npc", npc: "carl-holm", delta: -2, note: "Var vid hans arbetsrum om natten." },
                { type: "flag", key: "tiond.sedd", value: true },
              ],
            },
          },
        },
        {
          id: "arkivet",
          label: "Sök i arkivet i stället. Den som för två böcker lämnar spår i den tredje.",
          intent: "Hitta spåret utan att röra seneschalens rum.",
          roll: { pool: ["attributes.intelligence", "abilities.investigation"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Hamnens fraktsedlar ligger i arkivet, ordnade efter år. Varje kvartal sedan 2009 saknas en sedel. De saknade sedlarna har samma nummerserie som Holm & Söners.",
              effects: [
                {
                  type: "knowledge",
                  key: "tiond.andra-boken",
                  title: "Den andra boken",
                  text: "Varje kvartal sedan 2009 har en container gått från hamnen till Holm & Söner utan fraktsedel. Tiondet har betalat seneschalens familj.",
                  certainty: "trolig",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Fraktsedlarna är för många och natten för kort. Du hittar luckor, men en lucka bevisar ingenting.",
            },
          },
        },
        {
          id: "lat-bli",
          label: "Låt dörren vara.",
          intent: "Inte bli den som bröt sig in hos seneschalen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går förbi dörren som vakten gör: lite fortare än förbi de andra.",
            },
          },
        },
      ],
    },
    boken: {
      id: "boken",
      text: "Den andra boken är tunnare. Varje kvartal sedan 2009 står samma sak: en container, ett nummer och två bokstäver, H & S. Ingen summa. Den som skrev behövde ingen.",
      choices: [
        {
          id: "ta",
          label: "Ta boken med dig.",
          intent: "Ha något att lägga på bordet inför hovet.",
          risk: "Saknas den vet han det före gryningen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Boken är lätt. Den känns tyngre när du har den under rocken.",
              effects: [
                {
                  type: "knowledge",
                  key: "tiond.andra-boken",
                  title: "Den andra boken",
                  text: "Varje kvartal sedan 2009 har en container gått från hamnen till Holm & Söner. Du har boken.",
                  certainty: "säker",
                },
                { type: "flag", key: "tiond.boken-tagen", value: true },
                { type: "npc", npc: "carl-holm", delta: -1, note: "Den andra boken är borta." },
              ],
            },
          },
        },
        {
          id: "las",
          label: "Läs den, lägg tillbaka den och gå.",
          intent: "Veta utan att han vet att du vet.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du tejpar fast den precis som den satt. Bitarna av tejp sitter i samma vinkel. Han kommer inte att märka något, och du kommer inte att glömma något.",
              effects: [
                {
                  type: "knowledge",
                  key: "tiond.andra-boken",
                  title: "Den andra boken",
                  text: "Varje kvartal sedan 2009 har en container gått från hamnen till Holm & Söner. Boken ligger kvar under skrivbordet.",
                  certainty: "säker",
                },
                { type: "deed", deed: "holl-tyst" },
              ],
            },
          },
        },
      ],
    },
  },
};

export const TOVES_KALKYL: Story = {
  id: "tiond-tove",
  version: 1,
  title: "Toves kalkyl",
  teaser: "Tove Svarte har räknat på tiondet. Hon vill att någon annan än seneschalen ska föra boken.",
  type: "personal",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: TIOND,
  requires: [AKTIV, { type: "flag", key: "tiond.borjat" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Tove Svarte, Ventrues primogen"],
      text: "Tove Svarte har sin bok uppslagen på bordet i Elysiums bakre rum. ”Tiondet har gått genom samma hand i trettio år”, säger hon. ”Det har aldrig fattats en krona. Det är det som oroar mig. Hovet behöver en fogde som för en egen bok, och som jag kan läsa.”",
      notices: [
        {
          when: [{ type: "flag", key: "budg.garant.norrstrom" }],
          text: "Hon nämner inte att du gick i borgen för Norrström. Hon behöver inte.",
        },
        {
          when: [{ type: "clan", clans: ["ventrue"] }],
          text: "”Klanen är liten i Vinterhamn”, säger hon. ”Den som för boken för den åt oss.”",
        },
      ],
      choices: [
        {
          id: "ja",
          label: "Säg att du kan föra boken.",
          intent: "Bli fogde över tiondet, med Ventrues stöd.",
          risk: "Den som för boken svarar för den.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tove nickar och skriver något. ”Säg det vid Avräkningen”, säger hon. ”Inte förut. Och inte till honom.”",
              effects: [
                { type: "flag", key: "tiond.tove", value: true },
                { type: "npc", npc: "tove-svarte", delta: 1, note: "Erbjöd sig att föra tiondets bok." },
              ],
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga vem som får läsa boken utom hon.",
          intent: "Veta vad Ventrue vill ha för sitt stöd.",
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "”Ingen”, säger hon, och det är sant. Hon vill inte ha pengarna. Hon vill veta vart de går. Det är hennes sätt att äga dem.",
              effects: [
                { type: "flag", key: "tiond.tove", value: true },
                {
                  type: "insight",
                  key: "tiond.toves-sakerhet",
                  title: "Toves bok",
                  text: "Tove Svarte vill inte ha pengarna. Hon vill veta vart de går.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Hovet”, säger hon, och stänger boken. Svaret är inte fel, men det är inte heller ett svar.",
            },
          },
        },
        {
          id: "nej",
          label: "Säg nej. Tiondet är inte din sak.",
          intent: "Hålla dig utanför Ventrues räknande.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Då är det hans”, säger Tove, ”som det alltid har varit.” Hon säger det utan förebråelse, som en uppgift i boken.",
            },
          },
        },
      ],
    },
  },
};

export const ERSATTNINGEN: Story = {
  id: "tiond-marit",
  version: 1,
  title: "Ersättningen från 2009",
  teaser:
    "Marit Berg har räknat ut vad ersättningen från 2009 skulle vara värd i dag. Hon har skrivit det på baksidan av en lönespecifikation.",
  type: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: TIOND,
  requires: [AKTIV],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Marit Berg sitter i fackets bod vid kaj 4 med en termos och en lönespecifikation. På baksidan har hon skrivit tre namn och en summa. ”Tre familjer”, säger hon. ”De fick aldrig något. Nu har hamnen en ny ägare som betalar någon något. Jag vet inte vem. Men det är inte de här tre.”",
      notices: [
        {
          when: [{ type: "flag", key: "budg.garant.kooperativet" }],
          text: "Hon vet att du gick i borgen för kooperativet. Hon tackar inte för det. Det är så hon visar att hon räknar med dig.",
        },
        {
          when: [{ type: "knows", key: "tiond.andra-boken" }],
          text: "Du vet vart pengarna har gått sedan 2009. Det är inte till de här tre.",
        },
      ],
      choices: [
        {
          id: "lova",
          label: "Lova att tiondet ska betala de tre familjerna först.",
          intent: "Låta hamnen få tillbaka det den förlorade.",
          risk: "Ett löfte till en människa om något som hovet avgör.",
          outcomes: {
            auto: {
              next: "END",
              text: "Marit ser på dig länge. Sedan viker hon papperet och ger det till dig. ”Då har du summan”, säger hon. ”Jag har den i huvudet.”",
              effects: [
                { type: "flag", key: "tiond.marit.lofte", value: true },
                {
                  type: "affected",
                  person: "Marit Berg",
                  key: "tiond.marit",
                  kind: "hjalp",
                  place: "kaj-4",
                  note: "Lovade att ersättningen från 2009 ska betalas först.",
                },
                { type: "npc", npc: "marit-berg", delta: 1, note: "Lovade ersättningen." },
              ],
            },
          },
        },
        {
          id: "lyssna",
          label: "Fråga om familjerna, och lyssna.",
          intent: "Veta vilka det gäller innan du lovar något.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon berättar om en man som föll mellan kaj och skrov, en som blev sjuk av något i en container, en som bara slutade komma. Hon berättar utan att höja rösten. Du märker att du inte har tänkt på hungern på en halvtimme.",
              effects: [
                {
                  type: "insight",
                  key: "tiond.familjerna",
                  title: "De tre familjerna",
                  text: "Tre familjer i hamnen fick aldrig ersättningen från 2009. Marit Berg vet deras namn.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Säg att det här inte är något du kan påverka.",
          intent: "Inte lova något du inte kan hålla.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Nej”, säger Marit, ”det har ingen kunnat.” Hon skruvar på locket på termosen.",
            },
          },
        },
      ],
    },
  },
};

export const AVRAKNINGEN: Story = {
  id: "tiond-avrakningen",
  version: 1,
  title: "Avräkningen",
  teaser:
    "Sista natten innan furstinnan avgör vem som tar upp tiondet. Carl Holm har boken med sig. Den ena.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  scenario: TIOND,
  requires: [AKTIV, { type: "flag", key: "tiond.borjat" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Agnes Wrede, furste", "Carl Holm, seneschal", "Tove Svarte", "hovet"],
      text: "Härolden frågar vem som ska ta upp hamnens tionde. Carl Holm har boken i knät och händerna på boken. Furstinnan väntar på att någon annan än han ska svara.",
      notices: [
        {
          when: [{ type: "flag", key: "tiond.tove" }],
          text: "Tove Svarte ser inte på dig. Hon har lagt pennan bredvid boken, som om hon väntade på ett namn.",
        },
        {
          when: [{ type: "flag", key: "tiond.boken-tagen" }],
          text: "Carl Holm har inte sovit, om de döda nu sover. Han vet att den andra boken är borta. Han vet inte var den är.",
        },
        {
          when: [{ type: "flag", key: "tiond.sedd" }],
          text: "Seneschalen ser på dig när du kommer in, och sedan på vakten vid dörren.",
        },
      ],
      choices: [
        {
          id: "holm",
          label: "Säg att boken har stämt i trettio år, och att seneschalen ska behålla den.",
          intent: "Låta allt vara som förut.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Carl Holm böjer på huvudet, en centimeter. ”Tack”, säger han, och det är första gången du har hört honom säga det.",
              effects: [
                { type: "propose", scenario: TIOND, outcome: "court" },
                { type: "contribution", scenario: TIOND, note: "Föreslog att seneschalen behåller boken." },
                { type: "npc", npc: "carl-holm", delta: 1, note: "Stod för honom vid Avräkningen." },
                { type: "deed", deed: "stod-bakom", circles: ["hovet"] },
              ],
            },
          },
        },
        {
          id: "fogde",
          label: "Säg att hovet behöver en fogde med en egen bok, och att du kan vara den.",
          intent: "Ta upp tiondet själv.",
          risk: "Den som för boken svarar för den inför hovet.",
          audience: "public",
          requires: [
            {
              type: "any",
              of: [
                { type: "flag", key: "tiond.tove" },
                { type: "npc", npc: "tove-svarte", min: 1 },
              ],
            },
          ],
          outcomes: {
            auto: {
              next: "END",
              text: "Det blir tyst. Tove Svarte tar upp pennan. Carl Holm ser på furstinnan, och furstinnan ser på dig.",
              effects: [
                { type: "propose", scenario: TIOND, outcome: "player" },
                { type: "contribution", scenario: TIOND, note: "Erbjöd sig att bli tiondets fogde." },
                { type: "flag", key: "tiond.fogde", value: true },
                {
                  type: "standing",
                  positive: true,
                  label: "Fogde i vardande",
                  event: "Erbjöd sig att föra tiondets bok inför hovet.",
                },
              ],
            },
          },
        },
        {
          id: "hamnen",
          label: "Säg att tiondet först ska betala de tre familjerna från 2009.",
          intent: "Hålla det du lovade Marit Berg.",
          risk: "Hovet tycker inte om att höra om människors pengar.",
          audience: "public",
          requires: [{ type: "flag", key: "tiond.marit.lofte" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Någon längst bak fnissar. Furstinnan vänder sig om, och fnisset slutar. ”Hur mycket?” frågar hon. Du säger summan. Den är mindre än en container.",
              effects: [
                { type: "propose", scenario: TIOND, outcome: "hamnen" },
                {
                  type: "contribution",
                  scenario: TIOND,
                  note: "Föreslog att tiondet betalar ersättningen från 2009.",
                },
                { type: "deed", deed: "holl-ord" },
              ],
            },
          },
        },
        {
          id: "avsloja",
          label: "Säg vart containern har gått varje kvartal sedan 2009.",
          intent: "Låta hovet veta att tiondet har betalat seneschalens familj.",
          risk: "Det här förlåter han aldrig.",
          audience: "public",
          requires: [{ type: "knows", key: "tiond.andra-boken" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Du säger H & S, och sedan ingenting mer. Det behövs inte. Carl Holm stänger boken i knät. Furstinnan säger: ”Tiondet betalar först det som hamnen har förlorat. Sedan talar vi om resten.”",
              effects: [
                { type: "propose", scenario: TIOND, outcome: "hamnen" },
                { type: "contribution", scenario: TIOND, note: "Avslöjade vart containrarna gick." },
                { type: "deed", deed: "avslojade-logn", circles: ["hovet"] },
                { type: "npc", npc: "carl-holm", delta: -2, note: "Avslöjade den andra boken." },
                { type: "flag", key: "tiond.avslojat", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const EFTER_TIONDET: Story = {
  id: "tiond-efterat",
  version: 1,
  title: "Efter tiondet",
  teaser:
    "Det första kvartalet efter avgörandet. En container står vid kaj 4 och väntar på att någon ska bestämma om den ska öppnas.",
  type: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "scenario", scenario: TIOND, status: ["epilogue", "archived"] }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Containern står vid kaj 4 med plomben hel. Ingen har bestämt vad som ska hända med den.",
      notices: [
        {
          when: [{ type: "flag", key: "tiond.avslojat" }],
          text: "Lastbilen från Holm & Söner kommer inte. Det står ett nytt nummer på fraktsedeln, och det är inte deras.",
        },
        {
          when: [
            { type: "flag", key: "tiond.fogde" },
            { type: "scenario", scenario: TIOND, outcome: ["court", "hamnen"] },
          ],
          text: "Du erbjöd dig att föra boken. Furstinnan valde annorlunda. Tove Svarte har inte nämnt det, vilket är hennes sätt att nämna det.",
        },
      ],
      variants: [
        {
          when: [{ type: "scenario", scenario: TIOND, outcome: ["court"] }],
          text: "Containern står vid kaj 4 med plomben hel. I morgon hämtar en lastbil från Holm & Söner den, som varje kvartal. Ingen i hamnen frågar. Det har de slutat med.",
        },
        {
          when: [{ type: "scenario", scenario: TIOND, outcome: ["player"] }],
          text: "Containern står vid kaj 4 med plomben hel, och nyckeln till plomben ligger i din ficka. Du är fogde. Det betyder att det är du som bestämmer vad som är i den, och vem som får veta det.",
        },
        {
          when: [{ type: "scenario", scenario: TIOND, outcome: ["hamnen"] }],
          text: "Containern står vid kaj 4 med plomben bruten. Den är tom. På fackets anslagstavla sitter tre kvitton, och under dem har Marit Berg skrivit: ”Betalt.”",
        },
      ],
      choices: [
        {
          id: "oppna",
          label: "Öppna den.",
          intent: "Veta vad tiondet har varit.",
          requires: [{ type: "scenario", scenario: TIOND, outcome: ["player"] }],
          outcomes: {
            auto: {
              next: "END",
              text: "Den är full av ingenting särskilt: reservdelar, papper, en låda vin. Det är inte innehållet som har varit värt något. Det är att ingen har fått öppna den.",
              effects: [
                {
                  type: "insight",
                  key: "tiond.containern-oppnad",
                  title: "Containern",
                  text: "Det som var värt något var aldrig innehållet. Det var att ingen fick öppna den.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Gå därifrån.",
          intent: "Låta det som är avgjort vara avgjort.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du går hör du en fackföreningsvisa från boden. Den är inte glad. Den är inte ledsen heller.",
            },
          },
        },
      ],
    },
  },
};

export const TIONDET_AKT: readonly Story[] = [
  TIONDET,
  ANDRA_BOKEN,
  TOVES_KALKYL,
  ERSATTNINGEN,
  AVRAKNINGEN,
  EFTER_TIONDET,
];
