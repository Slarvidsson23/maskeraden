/**
 * Uppdragsväven, del två (steg 12). Lampan i kranen: någon sover i hytten på en kran som inte har rört sig på åtta år,
 * och läser tidningar från vintern då isen låg till Fyrskäret. Det ser ut som ett spöke, och sedan som en Lasombra. Det
 * är en gammal man som fursten tror är död.
 */
import { followsLead, lead, type Story } from "../../rules-engine/src/index.ts";

const KRANEN = { id: "kranen", title: "Lampan i kranen" } as const;

const TILL_TIDNINGARNA = lead(
  "gamla-tidningar",
  "Mannen som köper gamla tidningar",
  "Någon i hytten läser tidningar från vintern 1911. Pressbyrån i Väntsalen letar fram gamla nummer åt den som frågar.",
);
const TILL_ISVINTERN = lead(
  "isvintern",
  "Isvintern",
  "Vintern 1911 låg isen till Fyrskäret. Stadsarkivet har tidningarna från den vintern inbundna, och någon har lånat dem nyligen.",
);
const TILL_FARJAN = lead(
  "den-gamle-pa-farjan",
  "Den gamle på färjan",
  "En gammal man tar nattfärjan fram och tillbaka utan att kliva av. Han har gjort det i veckor.",
);
const TILL_FURSTEN = lead(
  "vad-fursten-inte-vet",
  "Vad fursten inte vet",
  "Gustav Wrede lever. Hans barn är furstinna i Vinterhamn och tror att han dog på isen.",
);

export const LAMPAN_I_KRANEN: Story = {
  id: "lampan-i-kranen",
  version: 1,
  title: "Lampan i kranen",
  teaser: "En kran på varvet har inte rört sig på åtta år. Det lyser i hytten ändå.",
  type: "street",
  register: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: KRANEN,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Kranen står längst ut på varvet, rostig upp till hytten fyrtio meter upp. Stegen har en kedja med hänglås vid foten, men låset är uppbrutet och kedjan hänger löst. Uppe i hytten lyser en lampa. Den släcks när du tittar på den. Ruth sitter på sin båt ett stenkast bort och ser åt andra hållet, demonstrativt. ”Spöken”, säger hon utan att vända sig om. ”Hamnarbetarna säger att det är en kranförare som föll. Jag säger att det inte är mitt problem så länge ingen blir biten.”",
      present: ["Ruth, på avstånd"],
      choices: [
        {
          id: "klattra",
          label: "Klättra upp till hytten.",
          intent: "Se vem som bor där uppe.",
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 6 },
          outcomes: {
            success: { next: "hytten" },
            failure: {
              next: "hytten",
              text: "Halvvägs upp glider foten på en isig pinne, och du hänger i armarna en lång sekund. När du kommer upp är hytten tom, men filten är fortfarande varm.",
            },
          },
        },
        {
          id: "ruth",
          label: "Fråga Ruth vad hon själv tror.",
          intent: "Låt sheriffen säga det hon inte säger till hamnarbetarna.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth tittar till slut på dig. ”Jag tror att det är någon som är äldre än jag, och som har bett mig att inte fråga.” Hon dricker ur sin tomma mugg. ”Han köper tidningar. Gamla. Fråga i Väntsalen, om du måste.”",
              effects: [
                TILL_TIDNINGARNA,
                { type: "relation", npc: "ruth", trust: 1, note: "Frågade henne i stället för att klättra." },
              ],
            },
          },
        },
      ],
    },
    hytten: {
      id: "hytten",
      text: "Hytten är liten och full. En filt, en termos utan innehåll, ett schackbräde med ett parti som har stått still länge. På golvet ligger tidningar i prydliga högar, alla från januari och februari 1911. Förstasidorna handlar om isen: ”Isen når Fyrskäret”, ”Skärgårdsbor går till fastlandet”, ”Redare saknad efter olycka på isen”. Den sista är understruken, en gång, med blyerts. Bredvid schackbrädet ligger en färjebiljett till Kiel, ostämplad.",
      choices: [
        {
          id: "las",
          label: "Läs artikeln om redaren.",
          intent: "Förstå varför just den är understruken.",
          outcomes: {
            auto: {
              next: "END",
              text: "Redaren hette Gustav Wrede. Han gick ut på isen en natt i februari för att se till ett fartyg som frös fast, och kom aldrig tillbaka. Kroppen hittades inte. Namnet Wrede känner du igen från hovet, och det är ingen slump.",
              effects: [TILL_ISVINTERN],
            },
          },
        },
        {
          id: "biljett",
          label: "Titta närmare på färjebiljetten.",
          intent: "Se vart han tänker ta vägen.",
          roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Biljetten är köpt för tre veckor sedan och har aldrig använts. På baksidan står med blyerts: ”I morgon.” Det har stått i morgon i tre veckor.",
              effects: [TILL_FARJAN],
            },
            failure: {
              next: "END",
              text: "En biljett till Kiel. Den säger ingenting mer. Men tidningarna under den har köpts i Väntsalen: Pressbyråns stämpel sitter på varenda en.",
              effects: [TILL_TIDNINGARNA],
            },
          },
        },
      ],
    },
  },
};

export const GAMLA_TIDNINGAR: Story = {
  id: "gamla-tidningar",
  version: 1,
  title: "Mannen som köper gamla tidningar",
  teaser: "Biträdet i Pressbyrån säljer gamla nummer till en kund som bara kommer efter tre.",
  type: "street",
  register: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: KRANEN,
  requires: [followsLead("gamla-tidningar")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Mannen i Pressbyrån har korsordet uppslaget och pennan bakom örat. När du frågar om gamla tidningar blir han tyst en stund. ”Det finns en kund”, säger han. ”Han beställer nummer från vintern nittonhundraelva. Jag letar hos samlare och antikvariat, och han väntar så länge det tar. Han betalar med sedlar som inte har gällt sedan min far var ung, och jag växlar dem hos en myntsamlare utan att fråga.” Han lägger fram en sedel med ett porträtt du inte känner igen. ”Han är artig. Han ser ut som min farfar. Han ser ut som min farfar såg ut när jag var barn, menar jag. Han har inte blivit äldre.”",
      present: ["biträdet i Pressbyrån"],
      choices: [
        {
          id: "vanta",
          label: "Vänta i Väntsalen tills han kommer.",
          intent: "Se honom själv.",
          roll: { pool: ["attributes.wits", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han kommer klockan tjugo över tre: lång, mager, i en överrock som var dyr för fyrtio år sedan. Han hämtar sitt paket och går rakt till färjeterminalen utan att se sig om. Du följer efter tills han går ombord på nattfärjan. Den går inte till Kiel. Den går till Frederikshavn och tillbaka, och han kliver inte av.",
              effects: [TILL_FARJAN],
            },
            failure: {
              next: "END",
              text: "Han kommer inte. Men biträdet räcker dig paketet han skulle ha hämtat, med en lapp: ”Till den som väntade. Läs om isen, om du vill förstå. Fråga inte fursten.”",
              effects: [TILL_ISVINTERN],
            },
          },
        },
        {
          id: "sedeln",
          label: "Be att få köpa sedeln.",
          intent: "Ha något att visa, om det behövs.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han säljer den för en hundralapp, glad att slippa banken. Sedeln är från 1985. På baksidan har någon skrivit en adress i Gamla stan, och strukit den: furstens adress, den som alla vet men ingen säger högt.",
              effects: [
                TILL_ISVINTERN,
                {
                  type: "knowledge",
                  key: "kranen.sedeln",
                  title: "Sedeln från 1985",
                  text: "Mannen i kranen betalar med sedlar från 1980-talet. På en av dem har han skrivit furstens adress, och strukit den.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const ISVINTERN: Story = {
  id: "isvintern",
  version: 1,
  title: "Isvintern",
  teaser: "Stadsarkivet har tidningarna från vintern 1911 inbundna. Någon har lånat dem nyligen.",
  type: "lore",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: KRANEN,
  requires: [followsLead("isvintern")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Den inbundna volymen ligger på ett lånebord, uppslagen som om den som läste den gick för en minut sedan. Februari 1911. Redaren Gustav Wrede gick ut på isen och försvann. En vecka senare gick hans barn, ett av fyra, ut och letade och kom tillbaka ensam, i gryningen, utan att frysa. Det står inte så i tidningen, förstås. Det står att barnet ”trots allt var oskadd”. Längre ner på sidan en notis till: en kusin, också Wrede, drunknade samma vinter när en släde gick genom isen vid Fyrskäret. Någon har ringat in kusinens namn.",
      choices: [
        {
          id: "kusinen",
          label: "Följ kusinen.",
          intent: "Se varför någon har ringat in just honom.",
          roll: { pool: ["attributes.intelligence", "abilities.academics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Kusinen är ett villospår, och någon har lagt det med flit. Drunkningen finns i kyrkboken, med ett namn, en kropp, en begravning. Det är det som inte finns för Gustav. Den som ringade in kusinen ville att läsaren skulle tro att det var han som försvann. Den som ringade in honom var Gustav själv, gissar du. Han vill inte bli hittad, men han vill att det ska stå någonstans.",
              effects: [TILL_FARJAN],
            },
            failure: {
              next: "END",
              text: "Kusinen dog, begravdes, glömdes. Det leder ingenstans. Men i marginalen, med samma blyerts som i kranen, står ett klockslag: 03.40. Nattfärjans avgång.",
              effects: [TILL_FARJAN],
            },
          },
        },
        {
          id: "barnet",
          label: "Läs om barnet som kom tillbaka.",
          intent: "Förstå vem som gick ut på isen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Barnet hette Agnes. Hon var tjugoåtta år, och hon har inte åldrats en dag sedan dess. Hon berättade aldrig vad hon hittade på isen. Furstinnan tror att hennes sire dog där ute. Det har hon sagt vid hovet, mer än en gång. Någon som bor i en kran på varvet läser om den natten varje natt.",
              effects: [
                TILL_FARJAN,
                {
                  type: "knowledge",
                  key: "kranen.agnes",
                  title: "Natten på isen",
                  text: "Agnes Wrede, född 1883, gick ut på isen i februari 1911 för att leta efter sin far, redaren Gustav Wrede, och kom tillbaka förvandlad. Kroppen hittades aldrig.",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const DEN_GAMLE_PA_FARJAN: Story = {
  id: "den-gamle-pa-farjan",
  version: 1,
  title: "Den gamle på färjan",
  teaser: "En gammal man tar nattfärjan fram och tillbaka utan att kliva av.",
  type: "personal",
  register: "private",
  area: "farjelaget",
  themes: [],
  hours: 2,
  cooldown: "once",
  web: KRANEN,
  requires: [followsLead("den-gamle-pa-farjan")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Nattfärjan är nästan tom. I salongen på övre däck sitter en gammal man vid ett fönster och spelar schack mot sig själv. Han flyttar en pjäs, väntar, flyttar en annan. När du sätter dig mitt emot honom ser han inte upp. ”Svart drar”, säger han. ”Det har det gjort i trettiosju år.” Hans röst är vänlig och mycket trött. Han är äldre än någon du har mött, och han är svag på ett sätt som inte har med åren att göra. ”Du har läst om isen”, säger han. ”Då vet du vem jag är. Frågan är vad du tänker göra med det.”",
      present: ["Gustav Wrede"],
      choices: [
        {
          id: "varfor",
          label: "Fråga varför han låter henne tro att han är död.",
          intent: "Förstå honom innan du bestämmer något.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: { next: "svar" },
            failure: {
              next: "svar",
              text: "Han ler, inte ovänligt. ”Du frågar som en polis. Men jag svarar ändå. Jag har inte pratat med någon på länge.”",
            },
          },
        },
        {
          id: "drag",
          label: "Flytta en svart pjäs.",
          intent: "Spela med honom, och låt honom säga det i sin egen takt.",
          outcomes: {
            auto: {
              next: "svar",
              text: "Han ser på draget en lång stund. ”Inte dumt”, säger han. ”Inte bra heller. Men inte dumt.”",
            },
          },
        },
      ],
    },
    svar: {
      id: "svar",
      text: "”Jag gjorde henne till det hon är”, säger Gustav. ”På isen, för att hon skulle överleva natten. Jag hade inte frågat någon om lov. Inte fursten då, inte henne. Hon vaknade och trodde att jag hade dött när jag bet henne, och jag lät henne tro det. Jag skämdes. Sedan blev hon furstinna, och då var det för sent att komma tillbaka. En sire som har brutit mot den tredje traditionen och skapat en furstinna utan lov. Vad tror du att hennes hov skulle göra med mig?” Han flyttar en pjäs. ”Jag ska åka till Kiel. I morgon. Det har jag sagt i tre veckor.”",
      present: ["Gustav Wrede"],
      choices: [
        {
          id: "lova",
          label: "Lova att inte säga något förrän han har bestämt sig.",
          intent: "Ge honom tid.",
          binding: { confirm: "Jag lovar", witnesses: "Bara Gustav hör det." },
          audience: "private",
          outcomes: {
            auto: {
              next: "END",
              text: "Han nickar, som om du hade sagt något han inte vågade hoppas på. ”Då vet du var jag är. Jag är alltid här.”",
              effects: [TILL_FURSTEN],
            },
          },
        },
        {
          id: "ga",
          label: "Säg att du inte kan bära det ensam.",
          intent: "Göra det tydligt att det här inte kommer att stanna här.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Nej”, säger han. ”Ingen kan det. Det är därför jag sitter på en färja.” Han ser ut genom fönstret, där kajerna glider förbi i mörkret. ”Gör det du måste. Men gör det själv. Låt inte Carl skriva det i sin bok först.”",
              effects: [TILL_FURSTEN],
            },
          },
        },
      ],
    },
  },
};

export const VAD_FURSTEN_INTE_VET: Story = {
  id: "vad-fursten-inte-vet",
  version: 2,
  title: "Vad fursten inte vet",
  teaser: "Gustav Wrede lever. Någon måste bestämma vem som får veta det.",
  type: "personal",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 2,
  cooldown: "once",
  web: { ...KRANEN, final: true },
  requires: [followsLead("vad-fursten-inte-vet")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Det är lördag, och Elysium är fullt. Agnes Wrede står vid den stora trappan och lyssnar på någon som talar om kaj 4. Hon ser ut som hon alltid ser ut: ung, orörlig, uttråkad på ett sätt som är en form av makt. Carl Holm står två steg bakom henne med sin bok. Någonstans ute på vattnet tar en gammal man nattfärjan för trettioåttonde gången i rad. Du har en sak som ingen annan i rummet har, och den är tung som en sten i fickan.",
      // Det inre livet: makten och löftet står mot varandra.
      inner: [
        {
          voice: "Strategen",
          tier: "person",
          when: [{ type: "ambition", ambitions: ["hovet"] }],
          text: "Det här är den sortens hemlighet som köper en plats vid trappan. Du kommer inte att få en till.",
        },
        {
          voice: "Samvetet",
          tier: "lofte",
          text: "En gammal man på en färja litar på att du gör det som är rätt. Han sa inte vad det var.",
        },
        {
          voice: "Etikett",
          tier: "formaga",
          when: [{ type: "trait", ref: "abilities.etiquette", min: 2 }],
          text: "Den som ber om ett enskilt ord inför hela hovet säger något till alla som ser det.",
        },
      ],
      present: ["Agnes Wrede", "Carl Holm", "hovet"],
      choices: [
        {
          id: "agnes",
          label: "Be furstinnan om ett enskilt ord, och berätta.",
          intent: "Låt henne få veta det av dig, och inte av någon annan.",
          risk: "Hon kan straffa budbäraren.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Agnes Wrede lyssnar utan att röra en muskel. När du är klar står hon tyst så länge att du tror att hon inte har förstått. Sedan säger hon, mycket lågt: ”Han spelade alltid svart.” Hon går ut ur rummet. Hovet tystnar och börjar viska. Två nätter senare står det i protokollet att furstinnan har en gäst, under hennes eget beskydd, och att den som frågar om honom kommer att få svara inför henne.",
              effects: [
                {
                  type: "boon",
                  npc: "agnes-wrede",
                  direction: "npc_owes",
                  level: "minor",
                  terms:
                    "Du berättade för furstinnan att hennes sire lever, och ingen annan fick veta det först.",
                },
                {
                  type: "relation",
                  npc: "agnes-wrede",
                  trust: 2,
                  belief: "diskret",
                  note: "Berättade om Gustav.",
                },
                { type: "deed", deed: "talade-sanning", circles: ["hovet"] },
              ],
            },
            failure: {
              next: "END",
              text: "Hon hör vad du säger, och hennes ansikte stängs som en dörr. ”Den som sprider lögner om de döda i mitt Elysium”, säger hon, högt nog för att de närmaste ska höra, ”får göra det någon annanstans.” Men när du går ser du henne säga något till Carl Holm, och Carl skriver. Nästa natt är nattfärjan försenad, och en svart bil väntar vid terminalen.",
              effects: [
                { type: "relation", npc: "agnes-wrede", trust: -1, note: "Talade om de döda i Elysium." },
                {
                  type: "relation",
                  npc: "carl-holm",
                  trust: 1,
                  belief: "vet saker",
                  note: "Fick veta något genom dig.",
                },
              ],
            },
          },
        },
        {
          id: "tiga",
          label: "Säg ingenting. Låt Gustav välja själv.",
          intent: "Hålla det du lovade, eller det du borde ha lovat.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du står kvar en stund och lyssnar på hovet. Ingen vet. När du går hem tar du vägen förbi färjeterminalen. På anslagstavlan sitter en lapp med blyerts, i en handstil du känner igen: ”Svart drar. Tack.” Färjan till Kiel gick klockan 03.40, och den här gången steg någon av i Kiel.",
              effects: [
                {
                  type: "insight",
                  key: "kranen.tystnad",
                  title: "Det du inte sa",
                  text: "Du hade en hemlighet som kunde ha köpt dig en plats vid hovet. Du lät en gammal man åka i stället.",
                },
                {
                  type: "knowledge",
                  key: "kranen.gustav-reste",
                  title: "Gustav reste",
                  text: "Gustav Wrede tog färjan till Kiel. Ingen vid hovet vet att han levde.",
                  certainty: "säker",
                },
                { type: "deed", deed: "holl-tyst" },
              ],
            },
          },
        },
        {
          id: "carl",
          label: "Berätta för Carl Holm, och låt honom avgöra.",
          intent: "Lägga det i protokollets händer.",
          risk: "Gustav bad dig att inte göra just det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Carl Holm lyssnar och skriver. Han skriver i båda sina böcker, märker du: först i den ena, sedan i den andra. ”Det här är värt mycket”, säger han. ”För dig, och för mig. Jag kommer att minnas vem som sa det.” Han ser på dig över glasögonen. ”Furstinnan får veta det när det passar.” Du förstår att det inte är när det passar henne.",
              effects: [
                {
                  type: "boon",
                  npc: "carl-holm",
                  direction: "npc_owes",
                  level: "minor",
                  terms: "Du gav seneschalen något om furstinnans sire som ingen annan vet.",
                },
                {
                  type: "relation",
                  npc: "carl-holm",
                  trust: 1,
                  belief: "användbar",
                  note: "Kom till honom med Gustav.",
                },
                { type: "deed", deed: "brot-lofte", circles: ["hovet"] },
              ],
            },
          },
        },
      ],
    },
  },
};

export const VAVEN_KRANEN: readonly Story[] = [
  LAMPAN_I_KRANEN,
  GAMLA_TIDNINGAR,
  ISVINTERN,
  DEN_GAMLE_PA_FARJAN,
  VAD_FURSTEN_INTE_VET,
];
