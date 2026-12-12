/**
 * Flera vägar in till kaj 4 (tredje omtestet). Varje klan har ett eget första drag som börjar där rollkortet lovar
 * ett försprång: rederiets papper, facket i hamnen, museets magasin och kulverten under kliniken. Alla leder till
 * samma vittne, Viktor Ed vid reservporten, men från olika håll och med olika saker i händerna.
 *
 * Stegen hör till tråden Första natten och står bredvid Nadja som en annan början. Bänken vid reservporten
 * öppnas av vilken väg som helst (`fn.ingang`).
 */
import type { Effect, Story } from "../../rules-engine/src/index.ts";

const THREAD = { id: "forsta-natten", title: "Första natten i Vinterhamn" };

/** Det alla vägarna slutar i: rollen vet var vittnet är. */
const VIKTOR: readonly Effect[] = [
  {
    type: "knowledge",
    key: "fn.viktor-ingang",
    title: "Viktor Ed vid reservporten",
    text: "Viktor Ed gick nattskiftet vid kaj 4 natten för skottet. Nu är han sjukskriven, men han sitter vid reservporten om nätterna.",
    certainty: "säker",
  },
  { type: "flag", key: "fn.ingang", value: true },
];

export const IN_VENTRUE: Story = {
  id: "in-rederiet",
  version: 1,
  title: "Rederiets papper",
  teaser:
    "På rederiets kontor ligger lånet till Hamnbolaget kvar. Någon har lagt skiftlistan för kaj 4 ovanpå.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "clan", clans: ["ventrue"] }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation: "Du har kvar nycklarna till rederiets kontor. Papperen där vet mer om kaj 4 än hovet gör.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Rederiets kontor ligger på tredje våningen i ett stenhus i Gamla stan. Nycklarna är fortfarande dina, fast ingen i familjen förstår varför du bara kommer på nätterna. På skrivbordet ligger lånet från Holm & Söner till Hamnbolaget, med din fars namnteckning. Ovanpå det ligger en kopia av nattskiftets lista för kaj 4, natten för skottet. Ett namn är överstruket med rött: Viktor Ed, reservporten. I marginalen står: ”Sjukskriven. Sitter kvar vid porten om nätterna ändå.”",
      choices: [
        {
          id: "audiens",
          label: "Skriv till Tove Svarte och be om en audiens hos fursten.",
          intent: "Använda familjens namn för att komma före i kön till hovet.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du skriver på rederiets brevpapper och förseglar med din fars sigill. Vakten i porten lovar att brevet ligger på Stadsmuseet före gryningen. Namnet öppnar dörrar. Det betyder också att alla vet vems dörr du kom in genom. Skiftlistan tar du med dig.",
              effects: [
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  note: "Fick ett brev med rederiets sigill och en begäran om audiens.",
                },
                ...VIKTOR,
              ],
            },
          },
        },
        {
          id: "pengarna",
          label: "Följ pengarna: när betalades lånet?",
          intent: "Ta reda på vem som tjänade på natten vid kaj 4.",
          roll: { pool: ["attributes.intelligence", "abilities.finance"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Lånet förföll natten efter skottet. Det betalades samma morgon, kontant, genom ett ombud vars namn ingen har skrivit ned. Någon hade bråttom att bli av med en skuld till Hamnbolaget, och ännu mer bråttom att inte synas göra det.",
              effects: [
                {
                  type: "knowledge",
                  key: "in.lanet",
                  title: "Lånet som betalades kontant",
                  text: "Lånet från Holm & Söner till Hamnbolaget betalades kontant morgonen efter skottet vid kaj 4, genom ett ombud utan namn.",
                  certainty: "säker",
                },
                ...VIKTOR,
              ],
            },
            failure: {
              next: "END",
              text: "Siffrorna glider undan. Du förstår att något i böckerna är fel men inte vad, och klockan på väggen säger att natten går. Skiftlistan tar du med dig.",
              effects: [...VIKTOR],
            },
          },
        },
        {
          id: "nattvakten",
          label: "Ring Hamnbolagets nattvakt och fråga efter Viktor Ed.",
          intent: "Veta var vittnet är innan någon annan frågar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Nattvakten känner igen rederiets namn och svarar utan att fråga varför. ”Viktor? Han sitter på bänken vid reservporten, varje natt. Vi låter honom vara.” Du vet var vittnet är innan hovet vet att det finns ett.",
              effects: [...VIKTOR],
            },
          },
        },
      ],
    },
  },
};

export const IN_BRUJAH: Story = {
  id: "in-facket",
  version: 1,
  title: "Skiftet som inte fick lön",
  teaser: "I fackets lunchrum i hamnen ligger tre tomma lönekuvert och ett som inte är tomt.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "clan", clans: ["brujah"] }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation: "Bo Vik väntar i fackets lunchrum i hamnen. Skiftet vid reservporten har inte fått lön.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Fackets lokal i hamnen är ett före detta lunchrum med en kaffebryggare som har gått sedan sjuttiotalet. Bo Vik sitter vid bordet med tre lönekuvert från Hamnbolaget framför sig. Alla är tomma. ”Tre skift vid reservporten. Ingen lön sedan kajen stängdes.” Han lägger fram ett fjärde kuvert. Det är inte tomt. Det är en uppsägning, ställd till Viktor Ed. ”Han såg något den natten. Nu vill de bli av med honom.”",
      choices: [
        {
          id: "lova",
          label: "Lova Bo att du tar reda på varför lönerna uteblev.",
          intent: "Stå för skiftet, som förut.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bo nickar, som om han visste att du skulle säga det. ”Viktor sitter vid reservporten om nätterna. Gå dit. Dig har han alltid lyssnat på.”",
              effects: [
                {
                  type: "npc",
                  npc: "bo-vik",
                  delta: 1,
                  note: "Lovade att ta reda på varför lönerna uteblev.",
                },
                ...VIKTOR,
              ],
            },
          },
        },
        {
          id: "kuvertet",
          label: "Ta uppsägningen och gå till Viktor själv.",
          intent: "Hinna före kontoret.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du viker kuvertet och stoppar det i innerfickan. Om Hamnbolaget vill bli av med Viktor finns det en anledning, och den står inte i kuvertet. Bo ser efter dig när du går. Han säger ingenting om att du tog det.",
              effects: [
                {
                  type: "knowledge",
                  key: "in.uppsagningen",
                  title: "Viktors uppsägning",
                  text: "Hamnbolaget har skrivit en uppsägning till Viktor Ed efter natten vid kaj 4. Den ligger i din innerficka, inte hos honom.",
                  certainty: "säker",
                },
                ...VIKTOR,
              ],
            },
          },
        },
        {
          id: "vem",
          label: "Fråga Bo vem på kontoret som stoppade lönerna.",
          intent: "Hitta den som håller i pengarna.",
          roll: { pool: ["attributes.charisma", "abilities.streetwise"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "”Kontoret säger att det kom ett brev uppifrån. Inte från Hamnbolaget. Från någon som äger en bit av Hamnbolaget.” Bo ser på dig. ”Du vet hur det är. Den som betalar syns aldrig på kajen. Prata med Viktor. Han sitter vid reservporten.”",
              effects: [
                {
                  type: "knowledge",
                  key: "in.brevet-uppifran",
                  title: "Brevet uppifrån",
                  text: "Lönerna vid reservporten stoppades efter ett brev från någon som äger en del av Hamnbolaget, inte från bolaget självt.",
                  certainty: "trolig",
                },
                ...VIKTOR,
              ],
            },
            failure: {
              next: "END",
              text: "Bo skakar på huvudet. Han vet inte, eller så vill han inte säga det till någon som har varit borta så länge. ”Viktor sitter vid reservporten”, säger han bara. ”Fråga honom.”",
              effects: [...VIKTOR],
            },
          },
        },
      ],
    },
  },
};

export const IN_TOREADOR: Story = {
  id: "in-magasinet",
  version: 1,
  title: "Bladet i magasinet",
  teaser: "Bakom trapphallen på Stadsmuseet står din gamla städvagn. Någon har använt den.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "clan", clans: ["toreador"] }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation: "I magasinet bakom trapphallen på Stadsmuseet ligger något som inte borde ligga där.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Stadsmuseet är ditt på det sätt som ett hus blir ens när man har torkat dess golv i sju år. I magasinet bakom trapphallen står städvagnen kvar där du lämnade den. Någon har använt den. I soporna ligger ett hårt vikt blad ur en svart bok, en lista med datum i en prydlig handstil. Den sista raden är natten för kaj 4. Bredvid står två initialer och en tid: ”V. E., reservporten, 02.40.”",
      choices: [
        {
          id: "tillbaka",
          label: "Lägg tillbaka bladet i Toves bok utan att säga något.",
          intent: "Skydda förvaltaren och det hon förvarar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Boken ligger på Toves pulpet. Du hittar kanten där bladet satt och stoppar in det. När du vänder dig om står Tove i dörren. Hon nickar en gång. ”Det här är veckans blad”, säger hon. ”Det gamla, det som revs ut för fyrtio år sedan, saknas fortfarande. Den som hittar det vet var jag står.” På väg ut ser du initialerna framför dig. Det finns bara en V. E. som folk i trapphallen har viskat om den här veckan: nattarbetaren Viktor Ed, han som sitter vid reservporten.",
              effects: [
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  note: "Lade tillbaka bladet som saknades i hennes bok.",
                },
                ...VIKTOR,
              ],
            },
          },
        },
        {
          id: "behall",
          label: "Behåll bladet och ta reda på vem V. E. är.",
          intent: "Ha något som ingen annan i trapphallen har.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du viker bladet och stoppar det i kappfickan. V. E. är lätt att hitta: Viktor Ed, nattarbetare, en av dem som sitter vid reservporten. Svårare är frågan varför Toves bok visste var han var klockan 02.40.",
              effects: [
                {
                  type: "knowledge",
                  key: "in.bladet",
                  title: "Bladet ur Toves bok",
                  text: "Tove Svartes svarta bok visste att Viktor Ed var vid reservporten klockan 02.40 natten för skottet. Bladet ligger i din kappficka.",
                  certainty: "säker",
                },
                ...VIKTOR,
              ],
            },
          },
        },
        {
          id: "alva",
          label: "Visa bladet för Alva Hed.",
          intent: "Köpa dig en plats i trapphallen med något hon vill ha.",
          outcomes: {
            auto: {
              next: "END",
              text: "Alva läser bladet två gånger. ”Tove skriver upp vittnen”, säger hon tyst. ”Det har hon alltid gjort.” Hon ger tillbaka det. ”V. E. är Viktor Ed, han som sitter vid reservporten. Behåll bladet. Jag kommer ihåg att det var du som visade mig.”",
              effects: [
                { type: "npc", npc: "alva-hed", delta: 1, note: "Fick se ett blad ur Toves bok." },
                ...VIKTOR,
              ],
            },
          },
        },
      ],
    },
  },
};

export const IN_NOSFERATU: Story = {
  id: "in-kulverten",
  version: 2,
  title: "Rösten genom gallret",
  teaser: "Genom ett galler i kulverten under Färjeläget hörs Nattklinikens väntsal.",
  type: "personal",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "clan", clans: ["nosferatu"] }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation: "I kulverten under Nattkliniken hör du väntsalen. Någon där säger samma sak om och om igen.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Kulverten under Färjeläget luktar havsvatten och desinfektionsmedel. Genom ett galler i taket hör du Nattklinikens väntsal: kaffeautomaten, en radio och en man som säger samma sak för tredje gången till en sköterska. ”Jag vill bara ha min journal. Jag har inte sagt något. Säg till dem att jag inte har sagt något.” Du känner igen rösten. Du har hört den i telefon. Det är Viktor Ed.",
      // Det inre livet: Nosferatus skam och längtan efter närhet.
      inner: [
        {
          voice: "Klanen",
          tier: "klan",
          text: "Du kan höra hela hans liv genom gallret utan att han någonsin behöver se dig.",
        },
        {
          voice: "Minnet",
          tier: "minne",
          when: [{ type: "concept", concepts: ["lakarstudenten", "sjukskoterskan"] }],
          text: "Du har stått på andra sidan den disken. Du vet vad en sköterska svarar när hon inte får säga något.",
        },
        {
          voice: "Empati",
          tier: "formaga",
          when: [{ type: "trait", ref: "abilities.empathy", min: 2 }],
          text: "Han säger samma sak tre gånger för att ingen har svarat honom första gången.",
        },
      ],
      choices: [
        {
          id: "folj",
          label: "Lyssna tills han går, och följ honom under gatan.",
          intent: "Veta var han håller till, utan att han ser dig.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Han går mot hamnen. Du följer under gatan, galler för galler, tills han sätter sig på bänken vid reservporten. Han köper två koppar kaffe i automaten där. Han dricker inget av dem.",
              effects: [...VIKTOR],
            },
            failure: {
              next: "END",
              text: "En lucka slår igen bakom dig. När du kommer upp är han borta. Men det finns bara ett håll en nattarbetare utan arbete går mitt i natten: mot hamnen och reservporten.",
              effects: [...VIKTOR],
            },
          },
        },
        {
          id: "ring",
          label: "Ring honom från telefonen i kulverten.",
          intent: "Låta en röst han känner lugna honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han svarar på första signalen. Du säger inte vem du är, bara att han kan andas. Han andas. ”Jag sitter vid reservporten om nätterna”, säger han till slut. ”Om du vill prata.”",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  note: "En mjuk röst i telefon sa att han kunde andas.",
                },
                ...VIKTOR,
              ],
            },
          },
        },
        {
          id: "journalen",
          label: "Ta hans journal ur arkivet innan någon annan gör det.",
          intent: "Se till att det som står om kaj 4 inte hamnar hos fel person.",
          risk: "Inez räknar mer än blodpåsar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Arkivet ligger vägg i vägg med kulverten. Viktors journal är tunn. Längst bak står det med blyerts: ”Säger att han såg en död kvinna resa sig vid kaj 4.” Nu är det du som har den.",
              effects: [
                { type: "flag", key: "in.journalen", value: true },
                {
                  type: "knowledge",
                  key: "fn.viktor-pa-kliniken",
                  title: "Viktor Ed på Nattkliniken",
                  text: "Nattarbetaren Viktor Ed kom in till Nattkliniken med panikångest natten efter kaj 4. Han sa att han hade sett en död kvinna resa sig. Journalen har du.",
                  certainty: "säker",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "Inez Sand har märkt att en journal saknas i arkivet.",
                  effects: [
                    {
                      type: "npc",
                      npc: "inez-sand",
                      delta: -1,
                      note: "En journal försvann ur hennes arkiv.",
                    },
                  ],
                },
                ...VIKTOR,
              ],
            },
          },
        },
      ],
    },
  },
};

export const INGANGAR: readonly Story[] = [IN_VENTRUE, IN_BRUJAH, IN_TOREADOR, IN_NOSFERATU];
