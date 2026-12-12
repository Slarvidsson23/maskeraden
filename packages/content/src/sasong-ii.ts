/**
 * Säsong II, akt 1: Budgivningen (Vinterhamnstrilogin, "Staden till salu"). Hamnens arrende ska säljas. Tre anbud
 * ligger hos furstinnan, och varje anbud behöver en garant vid hovet:
 *
 * - **Kajbolaget AB**, ett bolag utan ansikte. Bakom det står mannen i grå rock, och bakom honom pengar från Holm & Söner.
 * - **Rederiet Norrström**, Agneta Norrströms familjeföretag. Tove Svarte, Ventrues primogen, bär ringen bakom det.
 * - **Hamnkooperativet**, facket och Bo Vik. Nadja Ryd vill att någon av natten står för det, och det kan inte vara hon.
 *
 * Frågan är vem som går i borgen. Rollen kan själv bli garant (utfallet `player`) eller låta furstinnan bli det
 * (`court`). Fursten avgör när kapitlet tar slut, med det förslag som ligger (#143). Scenerna läser fortsättningarna
 * från epilogerna, så att det rollen valde när vintern började om finns kvar.
 */
import type { Story } from "../../rules-engine/src/index.ts";

const BUDG = "budgivningen";
const AKTIV = { type: "scenario", scenario: BUDG, status: ["active", "resolution"] } as const;

export const ANBUDEN: Story = {
  id: "budg-anbuden",
  version: 1,
  title: "Anbuden",
  teaser: "Härolden läser upp de tre anbuden på hamnens arrende. Alla i trapphallen räknar.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  scenario: BUDG,
  requires: [AKTIV],
  brief: {
    question: "Vem ska ha hamnens arrende, och vem går i borgen för den som vinner?",
    decides: "Furstinnan, när kapitlet tar slut. Varje anbud behöver en garant vid hovet.",
    proposals: [
      { text: "Kajbolaget AB tar över arrendet.", status: "Inget ansikte. Ett ombud har lämnat in det." },
      { text: "Rederiet Norrström tar över arrendet.", status: "Tove Svarte står bakom, utan att säga det." },
      { text: "Hamnkooperativet tar över arrendet.", status: "Facket har inga pengar. Det har Nadja." },
    ],
    positions: [
      {
        who: "Carl Holm",
        stance: "Säger att hovet inte ska ta ställning. Det säger han alltid när han redan har det.",
      },
      { who: "Tove Svarte", stance: "Skriver ner vem som frågar om Norrström." },
      { who: "Nadja Ryd", stance: "Är inte här. Det märks." },
    ],
    risks: [
      "Den som går i borgen svarar inför hovet om arrendatorn sviker.",
      "Den som inte väljer får inget att säga till om.",
    ],
  },
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["hovets härold", "Carl Holm, seneschal", "Tove Svarte", "hovet"],
      text: "Härolden läser upp anbuden med samma röst som han läser upp allt: Kajbolaget AB, med ett belopp som får någon längst bak att skratta högt. Rederiet Norrström, med ett lägre belopp och en lista över fartyg. Hamnkooperativet, med inget belopp alls, bara en rad om att hamnen ska ägas av dem som arbetar där. ”Varje anbud behöver en garant vid hovet”, säger han. ”Furstinnan avgör när veckan är slut.”",
      notices: [
        {
          when: [{ type: "flag", key: "fortsattning.staden.budgivarna" }],
          text: "Du såg alla tre vid grinden i vintras. Mannen i grå rock, ringen och Nadja. Nu har de namn på papper.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.hovet.ambete" }],
          text: "Carl Holm ser på dig när härolden säger ordet garant. Han minns vad du sa till honom i vintras.",
        },
      ],
      choices: [
        {
          id: "lyssna",
          label: "Lyssna på vad som sägs efteråt, i grupperna som bildas.",
          intent: "Höra vem som redan har bestämt sig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Alla talar om beloppet från Kajbolaget. Ingen vet vem som står bakom. Två röster säger, var för sig, att det inte spelar någon roll vem som äger hamnen så länge det inte är facket.",
              effects: [
                { type: "flag", key: "budg.anbuden", value: true },
                {
                  type: "knowledge",
                  key: "budg.tre-anbud",
                  title: "Tre anbud på hamnen",
                  text: "Kajbolaget AB bjuder mest och har inget ansikte. Rederiet Norrström har Tove Svarte bakom sig. Hamnkooperativet har facket och inga pengar.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga härolden vem som har lämnat in Kajbolagets anbud.",
          intent: "Få ett namn på det som saknar ansikte.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "”Ett ombud”, säger härolden. ”Med fullmakt.” Han ser på Carl Holm innan han svarar, och det är svaret.",
              effects: [
                { type: "flag", key: "budg.anbuden", value: true },
                {
                  type: "knowledge",
                  key: "budg.tre-anbud",
                  title: "Tre anbud på hamnen",
                  text: "Kajbolaget AB bjuder mest och har inget ansikte; härolden såg på Carl Holm när du frågade vem som stod bakom. Rederiet Norrström har Tove Svarte bakom sig. Hamnkooperativet har facket och inga pengar.",
                  certainty: "säker",
                },
                {
                  type: "standing",
                  positive: true,
                  label: "Frågar högt",
                  event: "Frågade härolden vem som stod bakom Kajbolagets anbud.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KOOPERATIVET: Story = {
  id: "budg-kooperativet",
  version: 1,
  title: "Kooperativet",
  teaser: "Facket har lagt ett anbud utan pengar. Bo Vik vill att någon av natten står för det.",
  type: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: BUDG,
  requires: [AKTIV, { type: "flag", key: "budg.anbuden" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Bo Vik", "Nadja Ryd"],
      text: "Fackets lokal luktar kaffe som har stått sedan i går. Bo Vik har lagt anbudet på bordet, ett enda papper. Nadja Ryd sitter på fönsterbänken och äter ingenting. ”Vi behöver en garant vid hovet”, säger Bo. ”Nadja kan inte. Hon är inte välkommen där.” Nadja ler. ”Det är det enda de har rätt i.”",
      notices: [
        {
          when: [{ type: "flag", key: "fortsattning.staden.manniskorna" }],
          text: "Bo Viks lista ligger under anbudet. Du läste den i vintras. Den har blivit längre.",
        },
      ],
      choices: [
        {
          id: "lova",
          label: "Lova att stå för kooperativet vid hovet.",
          intent: "Låta hamnen ägas av dem som arbetar där.",
          risk: "Ett löfte vid hovet håller man, eller så kostar det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bo Vik tar din hand i båda sina. Nadja hoppar ner från fönsterbänken. ”Då ses vi i trapphallen”, säger hon. ”Jag står utanför och lyssnar.”",
              effects: [
                { type: "flag", key: "budg.kooperativet.lofte", value: true },
                { type: "npc", npc: "bo-vik", delta: 1, note: "Lovade att stå för kooperativet." },
                { type: "npc", npc: "nadja", delta: 1, note: "Lovade att stå för kooperativet vid hovet." },
                { type: "contribution", scenario: BUDG, note: "Lovade att stå för kooperativet." },
              ],
            },
          },
        },
        {
          id: "nadja",
          label: "Fråga Nadja vad hon själv får ut av det.",
          intent: "Veta vad du går i borgen för, innan du gör det.",
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon ser på dig länge. ”En hamn där ingen av dem äger människorna”, säger hon. ”Och en plats att jaga där furstinnan inte bestämmer.” Det är mer än hon brukar säga. Det är fortfarande inte allt.",
              effects: [
                {
                  type: "knowledge",
                  key: "budg.nadjas-skal",
                  title: "Vad Nadja vill med hamnen",
                  text: "Nadja vill ha en hamn där ingen av natten äger människorna, och en plats att jaga där furstinnan inte bestämmer.",
                  certainty: "trolig",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Ingenting”, säger hon, och skrattar. Bo Vik skrattar inte.",
            },
          },
        },
        {
          id: "nej",
          label: "Säg att du inte kan stå för något som inte har pengar bakom sig.",
          intent: "Inte lova det du inte kan hålla.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bo Vik viker anbudet och stoppar det i bröstfickan. ”Det är ingen som har det”, säger han. ”Det är därför vi frågade dig.”",
              effects: [{ type: "npc", npc: "bo-vik", delta: -1, note: "Sa nej till kooperativet." }],
            },
          },
        },
      ],
    },
  },
};

export const NORRSTROMS_ANBUD: Story = {
  id: "budg-norrstrom",
  version: 1,
  title: "Norrströms anbud",
  teaser: "Tove Svarte har sparat en plats bredvid sig. Hon säger inte vad den kostar.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: BUDG,
  requires: [AKTIV, { type: "flag", key: "budg.anbuden" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Tove Svarte"],
      text: "Tove Svarte sitter längst från furstinnan, som hon alltid gör, med boken i knät. När du kommer flyttar hon på kappan så att platsen bredvid henne blir ledig. ”Rederiet Norrström har ägt fartyg i den här staden i hundrafyrtio år”, säger hon. ”Det kommer att göra det i hundrafyrtio till, om någon står för det i trapphallen. Ventrue har en primogen nu. Primogenen har ett minne.”",
      variants: [
        {
          when: [{ type: "flag", key: "fortsattning.hovet.allians" }],
          text: "Tove Svarte sitter längst från furstinnan, med boken i knät. Platsen bredvid henne är redan ledig; den har varit det sedan i vintras. ”Du letade efter den som förlorade mest”, säger hon utan att se upp. ”Du hittade mig. Rederiet Norrström behöver en garant, och jag behöver någon som minns att jag frågade.”",
        },
      ],
      choices: [
        {
          id: "satt",
          label: "Sätt dig bredvid henne.",
          intent: "Ta platsen, och det som följer med den.",
          risk: "Den som sitter bredvid en primogen sitter inte längre fritt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon skriver något i boken. ”Bra”, säger hon. ”Nu vet de var du sitter.” Det gör de. Flera har sett det.",
              effects: [
                { type: "flag", key: "budg.norrstrom.plats", value: true },
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  note: "Satte sig bredvid henne när hon bad om det.",
                },
                {
                  type: "standing",
                  positive: true,
                  label: "Nära primogenen",
                  event: "Satte sig bredvid Tove Svarte, Ventrues primogen, när budgivningen pågick.",
                },
              ],
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga vad som händer med dem som arbetar i hamnen om Norrström vinner.",
          intent: "Veta vem som betalar för platsen.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Det som alltid har hänt”, säger Tove. ”De arbetar. Några av dem slutar. Det är inte min sak, och om du sätter dig här blir det inte din heller.” Hon flyttar inte kappan tillbaka.",
              effects: [
                {
                  type: "knowledge",
                  key: "budg.norrstrom-villkor",
                  title: "Norrströms villkor",
                  text: "Tove Svarte säger att hamnens folk kommer att arbeta som de alltid har gjort om Norrström vinner, och att några av dem slutar.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Tacka, och sätt dig någon annanstans.",
          intent: "Inte stå i skuld till en primogen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon nickar, som om hon hade väntat sig det. ”Platsen står kvar en vecka”, säger hon. ”Sedan står någon annan där.”",
            },
          },
        },
      ],
    },
  },
};

export const KAJBOLAGET: Story = {
  id: "budg-kajbolaget",
  version: 1,
  title: "Kajbolaget",
  teaser: "Kajbolaget AB har ett kontor på Hamngatan. Lampan lyser där när alla andra har gått hem.",
  type: "street",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: BUDG,
  requires: [AKTIV, { type: "flag", key: "budg.anbuden" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Kontoret på Hamngatan har ett namn på dörren och ingenting annat. Mannen i grå rock sitter vid ett skrivbord utan papper. Han ser inte förvånad ut. ”Du är den som såg mig vid grinden”, säger han, eller ”Du är den som frågar”, beroende på hur man räknar. ”Kajbolaget behöver en garant. Jag betalar bra för den sortens tjänster.”",
      variants: [
        {
          when: [{ type: "flag", key: "fortsattning.graa-rocken" }],
          text: "Kontoret på Hamngatan har ett namn på dörren och ingenting annat. Mannen i grå rock sitter vid ett skrivbord utan papper. ”Du letade efter mig i folkmassan när domen lästes”, säger han. ”Jag uppskattade det. Det gör så få.” Han skjuter fram ett kuvert. ”Kajbolaget behöver en garant.”",
        },
      ],
      notices: [
        {
          when: [{ type: "holds", key: "kaj4.lanehandlingen" }],
          text: "Du har lånehandlingen från Holm & Söner i fickan. Kajbolagets adress på dörren är samma som stod på den.",
        },
      ],
      choices: [
        {
          id: "ta",
          label: "Ta kuvertet.",
          intent: "Pengar är pengar, och arrendet är ändå till salu.",
          risk: "Den som tar betalt har sålt något. Det vet han, och snart fler.",
          outcomes: {
            auto: {
              next: "END",
              text: "Kuvertet är tjockare än det ser ut. Han reser sig inte när du går. ”Vi ses i trapphallen”, säger han.",
              effects: [{ type: "flag", key: "budg.kajbolaget.pengar", value: true }],
            },
          },
        },
        {
          id: "holm",
          label: "Fråga honom vad Carl Holm får för pengarna.",
          intent: "Se om han ljuger om det du redan vet.",
          requires: [{ type: "holds", key: "kaj4.lanehandlingen" }],
          roll: { pool: ["attributes.manipulation", "abilities.investigation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han ler för första gången. ”Seneschalen får det han alltid får”, säger han. ”En stad som är lugn.” Det är ingen lögn. Det är ingen sanning heller. Men nu vet du att han vet att du vet.",
              effects: [
                { type: "flag", key: "budg.holm-bakom", value: true },
                {
                  type: "knowledge",
                  key: "budg.holm-bakom",
                  title: "Holm & Söner bakom Kajbolaget",
                  text: "Kajbolaget AB har samma adress som Holm & Söner. Mannen i grå rock förnekade inte att seneschalen står bakom pengarna.",
                  certainty: "trolig",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Jag känner ingen Holm”, säger han, och skjuter tillbaka kuvertet in i lådan. ”Du är inte den jag trodde.”",
            },
          },
        },
        {
          id: "ga",
          label: "Gå därifrån utan att svara.",
          intent: "Inte låta honom veta vad du tänker.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han säger ingenting när du går. Lampan lyser fortfarande när du ser dig om från gatan.",
            },
          },
        },
      ],
    },
  },
};

export const GARANTEN: Story = {
  id: "budg-garanten",
  version: 1,
  title: "Garanten",
  teaser: "Sista natten innan furstinnan avgör. Härolden frågar vem som går i borgen.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  scenario: BUDG,
  requires: [AKTIV, { type: "flag", key: "budg.anbuden" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Agnes Wrede, furste", "Carl Holm, seneschal", "Tove Svarte", "mannen i grå rock", "hovet"],
      text: "Härolden läser frågan en sista gång: vem går i borgen för hamnens nya arrendator? Furstinnan sitter i trappan och ser ut över hallen som om svaret redan stod skrivet någonstans och hon bara väntade på att någon skulle läsa det högt.",
      notices: [
        {
          when: [{ type: "flag", key: "budg.kooperativet.lofte" }],
          text: "Nadja står i dörren, precis utanför. Hon har inte gått in. Hon har inte gått därifrån heller.",
        },
        {
          when: [{ type: "flag", key: "budg.norrstrom.plats" }],
          text: "Tove Svarte har sparat platsen bredvid sig. Den står tom, och alla ser att den är din.",
        },
        {
          when: [{ type: "flag", key: "budg.kajbolaget.pengar" }],
          text: "Kuvertet ligger i din innerficka. Mannen i grå rock ser på den, inte på dig.",
        },
      ],
      choices: [
        {
          id: "kooperativet",
          label: "Gå i borgen för Hamnkooperativet.",
          intent: "Låta hamnen ägas av dem som arbetar där.",
          risk: "Kooperativet har inga pengar. Om det sviker är det du som svarar.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Det blir tyst. Någon skrattar och slutar. Nadja i dörren lyfter handen, en gång, och går.",
              effects: [
                { type: "propose", scenario: BUDG, outcome: "player" },
                { type: "flag", key: "budg.garant.kooperativet", value: true },
                { type: "contribution", scenario: BUDG, note: "Gick i borgen för Hamnkooperativet." },
                {
                  type: "standing",
                  positive: false,
                  label: "Står för facket",
                  event: "Gick i borgen för Hamnkooperativet inför hovet.",
                },
                { type: "deed", deed: "stod-bakom" },
                { type: "npc", npc: "bo-vik", delta: 1, note: "Gick i borgen för kooperativet." },
              ],
            },
          },
        },
        {
          id: "norrstrom",
          label: "Gå i borgen för Rederiet Norrström, och sätt dig bredvid Tove Svarte.",
          intent: "Stå där makten redan står, och bli ihågkommen för det.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Du sätter dig. Tove Svarte skriver i boken utan att se på dig. Furstinnan nickar, en gång, som åt ett väntat svar.",
              effects: [
                { type: "propose", scenario: BUDG, outcome: "player" },
                { type: "flag", key: "budg.garant.norrstrom", value: true },
                { type: "contribution", scenario: BUDG, note: "Gick i borgen för Rederiet Norrström." },
                {
                  type: "standing",
                  positive: true,
                  label: "Nära primogenen",
                  event: "Gick i borgen för Rederiet Norrström och satte sig bredvid Tove Svarte.",
                },
                { type: "npc", npc: "tove-svarte", delta: 1, note: "Gick i borgen för Norrström." },
              ],
            },
          },
        },
        {
          id: "kajbolaget",
          label: "Gå i borgen för Kajbolaget AB.",
          intent: "Låta den som betalar bäst få det han har betalat för.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Mannen i grå rock lyfter två fingrar mot ett hattbrätte han inte har. Carl Holm skriver ditt namn i protokollet med en hand som inte darrar.",
              effects: [
                { type: "propose", scenario: BUDG, outcome: "player" },
                { type: "flag", key: "budg.garant.kajbolaget", value: true },
                { type: "contribution", scenario: BUDG, note: "Gick i borgen för Kajbolaget AB." },
              ],
            },
          },
        },
        {
          id: "avsloja",
          label: "Säg högt vem som står bakom Kajbolaget, och vad hovet skrev under 2009.",
          intent: "Låta hovet veta vem som köper hamnen, innan furstinnan avgör.",
          risk: "Seneschalen glömmer aldrig.",
          audience: "public",
          requires: [
            {
              type: "any",
              of: [
                { type: "flag", key: "budg.holm-bakom" },
                { type: "holds", key: "nattavtalet.bilagan" },
              ],
            },
          ],
          outcomes: {
            auto: {
              next: "END",
              text: "Det blir så tyst att man hör Carl Holms penna stanna. Furstinnan vänder på huvudet, långsamt, och ser på sin seneschal. ”Hovet går själv i borgen”, säger hon. ”Ingen annan. Och det som hovet skrev under 2009 ska läsas upp innan arrendet skrivs.” Mannen i grå rock går innan hon har talat färdigt.",
              effects: [
                { type: "propose", scenario: BUDG, outcome: "court" },
                { type: "flag", key: "budg.garant.fursten", value: true },
                { type: "contribution", scenario: BUDG, note: "Avslöjade vem som stod bakom Kajbolaget." },
                { type: "deed", deed: "avslojade-logn" },
                { type: "npc", npc: "carl-holm", delta: -2, note: "Avslöjade honom inför hovet." },
                {
                  type: "standing",
                  positive: true,
                  label: "Vet vad som hände",
                  event: "Avslöjade inför hovet vem som stod bakom Kajbolaget.",
                },
              ],
            },
          },
        },
        {
          id: "fursten",
          label: "Säg att furstinnan själv bör gå i borgen.",
          intent: "Låta den som äger staden ta ansvaret för den.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Furstinnan ser på dig en lång stund. ”Det är ett klokt förslag”, säger hon, ”och ett fegt.” Hon låter det stå kvar i rummet tills alla har hört det.",
              effects: [
                { type: "propose", scenario: BUDG, outcome: "court" },
                { type: "flag", key: "budg.garant.fursten", value: true },
                { type: "contribution", scenario: BUDG, note: "Föreslog att furstinnan själv går i borgen." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const ARRENDET: Story = {
  id: "budg-arrendet",
  version: 1,
  title: "Den nya arrendatorn",
  teaser: "Hamnen har fått en ny arrendator. Vid grinden till kaj 4 hänger ett nytt anslag.",
  type: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "scenario", scenario: BUDG, status: ["epilogue", "archived"] }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Det nya anslaget på grinden till kaj 4 är tryckt på bättre papper än det gamla. Någon har redan rivit ett hörn av det.",
      variants: [
        {
          when: [{ type: "flag", key: "budg.garant.kooperativet" }],
          text: "Det nya anslaget på grinden till kaj 4 är handskrivet: ”Hamnen ägs av dem som arbetar här. Möte på torsdag.” Under det har någon skrivit ditt namn och ”garant”, och någon annan har ritat en liten krona bredvid. Bo Vik står vid grinden och väntar på dig.",
        },
        {
          when: [{ type: "flag", key: "budg.garant.norrstrom" }],
          text: "Det nya anslaget på grinden till kaj 4 bär Rederiet Norrströms flagga. Under den står tre namn som ska ”se över bemanningen”. Någon har redan rivit ett hörn av det. Hörnet ligger i en vattenpöl, och det är det hörnet där ditt namn stod.",
        },
        {
          when: [{ type: "flag", key: "budg.garant.kajbolaget" }],
          text: "Det nya anslaget på grinden till kaj 4 är från Kajbolaget AB och säger nästan ingenting. Lampan på kontoret på Hamngatan lyser varje natt nu. Ingen har sett mannen i grå rock sedan avgörandet, men alla vet var han sitter.",
        },
        {
          when: [{ type: "flag", key: "budg.garant.fursten" }],
          text: "Det nya anslaget på grinden till kaj 4 bär furstinnans sigill. Hamnen står under hovets borgen tills vidare. Carl Holm har inte synts i trapphallen sedan avgörandet, och hans plats i trappan står tom.",
        },
      ],
      choices: [
        {
          id: "stanna",
          label: "Stanna vid grinden en stund och se vem som kommer till skiftet.",
          intent: "Se vad avgörandet gjorde med människorna.",
          outcomes: {
            auto: {
              next: "END",
              text: "De kommer som de alltid har kommit, med termosar och trötta axlar. Några nickar åt dig. Några gör det inte. Det är fler av de första än du trodde.",
              effects: [
                {
                  type: "insight",
                  key: "budg.arrendet",
                  title: "Hamnen efter budgivningen",
                  text: "Du stod vid grinden när den första skiftet kom efter avgörandet om hamnens arrende.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Gå vidare. Hamnen är någon annans nu.",
          intent: "Lämna det som är avgjort.",
          outcomes: {
            auto: {
              next: "END",
              text: "Kranarna står stilla bakom dig. Någon gång i natt börjar de röra sig igen.",
            },
          },
        },
      ],
    },
  },
};

export const SASONG_II: readonly Story[] = [
  ANBUDEN,
  KOOPERATIVET,
  NORRSTROMS_ANBUD,
  KAJBOLAGET,
  GARANTEN,
  ARRENDET,
];
