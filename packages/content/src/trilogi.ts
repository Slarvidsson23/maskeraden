/**
 * Vinterhamnstrilogin, säsong I, akt 1: kortberättelser knutna till scenariot Vittnet från kaj 4.
 * De följer principen att ensamspelet ger insatser, inte avgöranden: ett bevis, en kunskap, en bifigur som
 * minns och en öppning som andra spelare kan svara på. Avgörandet sker vid hovet.
 * Underlag: Vinterhamnstrilogin – anpassad för Maskeraden.
 */
import type { Story } from "../../rules-engine/src/index.ts";

const SCENARIO = "vittnet-fran-kaj-4";

export const GARDEROBSKVITTOT: Story = {
  id: "garderobskvittot",
  version: 1,
  title: "Garderobskvittot",
  teaser:
    "I Sista Skiftets stängda garderob hänger en arbetsjacka som ingen har hämtat sedan natten mot tisdag.",
  type: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SCENARIO,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Garderoben bakom baren är stängd för kvällen. På en krok hänger en reflexjacka med hamnbolagets märke. I bröstfickan ligger ett vikt garderobskvitto. Numret är bortnött, men någon har skrivit ett telefonnummer på baksidan, och under det: ”betalt – C.H.”",
      variants: [
        {
          when: [{ type: "npc_vouched", npc: "viktor" }],
          text: "Garderoben bakom baren är stängd för kvällen. Du vet vems jackan är, för någon du känner har pratat med honom: Viktor Ed, nattarbetaren från kaj 4. I bröstfickan ligger ett vikt garderobskvitto med ett telefonnummer på baksidan, och under det: ”betalt – C.H.”",
        },
      ],
      choices: [
        {
          id: "take",
          label: "Ta kvittot.",
          outcomes: {
            auto: {
              next: "number",
              text: "Du stoppar kvittot i fickan. Det är papper, men det är också någons tystnad.",
              effects: [
                {
                  type: "evidence",
                  key: "kaj4.garderobskvittot",
                  title: "Garderobskvittot",
                  text: "Ett garderobskvitto från Sista Skiftet med Viktor Eds nummer. På baksidan: ”betalt – C.H.” Någon betalade för vittnets tystnad.",
                  pointsTo: "carl-holm",
                  copy: {
                    title: "Någon har redan tagit kvittot",
                    text: "Kroken där Viktors jacka hängde är tom. Nadja säger att någon tog ett kvitto ur fickan för ett par nätter sedan.",
                  },
                },
                { type: "contribution", scenario: SCENARIO, note: "Hittade garderobskvittot." },
              ],
            },
          },
        },
        {
          id: "nadja",
          label: "Fråga Nadja i baren vem som hängde jackan där.",
          requires: [{ type: "flag", key: "kaj4.fragade-nadja", value: false }],
          roll: { pool: ["attributes.charisma", "abilities.streetwise"], difficulty: 6 },
          outcomes: {
            success: {
              next: "start",
              text: "”Viktor Ed. Han jobbar natt vid reservporten. En man i fin rock betalade hans nota och sa att han kunde gå hem.”",
              effects: [
                { type: "flag", key: "kaj4.fragade-nadja", value: true },
                {
                  type: "knowledge",
                  key: "kaj4.viktors-nota",
                  title: "Någon betalade Viktors nota",
                  text: "En man i fin rock betalade Viktor Eds nota på Sista Skiftet natten efter kaj 4 och sa åt honom att gå hem.",
                  certainty: "trolig",
                },
                {
                  type: "npc",
                  npc: "nadja",
                  delta: 1,
                  note: "Frågade om Viktors jacka utan att ställa till något.",
                },
              ],
            },
            failure: {
              next: "start",
              text: "Nadja ler och torkar bänken. ”Jag minns inte jackor.”",
              effects: [{ type: "flag", key: "kaj4.fragade-nadja", value: true }],
            },
            botch: {
              next: "start",
              text: "Nadja slutar le. ”Varför frågar alla om just den jackan?”",
              effects: [
                { type: "flag", key: "kaj4.fragade-nadja", value: true },
                { type: "npc", npc: "nadja", delta: -1, note: "Frågade för mycket om Viktors jacka." },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Låt jackan hänga.",
          outcomes: {
            auto: { next: "END", text: "Du stänger garderoben. Någon annan kommer att hitta den." },
          },
        },
      ],
    },
    number: {
      id: "number",
      text: "Numret på baksidan går till en mobil. Klockan är kvart över två.",
      choices: [
        {
          id: "call",
          label: "Ring och fråga hur han mår.",
          outcomes: {
            auto: {
              next: "END",
              text: "Viktor svarar efter sju signaler. Han säger inte mycket, men han frågar vad färjan kostar och tackar för att du ringde.",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "ringde",
                  note: "Ringde efter garderobskvittot och frågade hur han mådde.",
                },
                {
                  type: "knowledge",
                  key: "kaj4.viktor-vill-ga",
                  title: "Viktor vill lämna staden",
                  text: "Viktor Ed tänker ta färjan till sin syster. Han vill att sambon får förklaringen av honom själv.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "keep",
          label: "Spara numret till senare.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du sparar numret. Kvittot är värt mer i rätt händer: hos sheriffen, eller hos den som vill veta vem C.H. är.",
            },
          },
        },
      ],
    },
  },
};

export const TVA_KOPPAR_KVAR: Story = {
  id: "tva-koppar-kvar",
  version: 1,
  title: "Två koppar kvar",
  teaser: "Disa i nattköket har hittat ett brev under den enda reserverade platsen.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SCENARIO,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Kocken har redan hällt ut kaffet när du kommer in. Disa tar fram två koppar. ”Du kan välja vem jag sparade den åt.” Under den reserverade platsen låg ett brev till den som brukar betala en äldre kvinnas mat. Den personen har just blivit uppsagd från reservporten.",
      variants: [
        {
          when: [{ type: "npc", npc: "disa", min: 1 }],
          text: "Disa känner igen dig och häller upp utan att fråga. ”Du igen. Bra.” Under den reserverade platsen låg ett brev till den som brukar betala en äldre kvinnas mat. Den personen har just blivit uppsagd från reservporten.",
        },
      ],
      choices: [
        {
          id: "pass",
          label: "Låt Disa ge brevet vidare, utan ditt namn.",
          outcomes: {
            auto: {
              next: "END",
              text: "Disa nickar och stoppar brevet i förklädet. ”Hen vill inte synas. Det respekterar jag.”",
              effects: [
                {
                  type: "npc",
                  npc: "disa",
                  delta: 1,
                  mark: "bar-brevet",
                  note: "Lät brevet gå vidare utan att kräva tack.",
                },
              ],
            },
          },
        },
        {
          id: "help",
          label: "Erbjud hjälp i eget namn.",
          outcomes: {
            auto: {
              next: "END",
              text: "Disa ser på dig en lång stund. ”Då vet du det här: det är inte bara hen. Tre skift vid reservporten har inte fått lön sedan kajen stängdes. Jag behöver någon som kan ordna mat till dem i natt.”",
              effects: [
                {
                  type: "npc",
                  npc: "disa",
                  delta: 1,
                  mark: "erbjod-hjalp",
                  note: "Erbjöd hjälp i eget namn till de uppsagda vid reservporten.",
                },
                {
                  type: "knowledge",
                  key: "kaj4.lonerna",
                  title: "Lönerna vid reservporten",
                  text: "Tre skift vid reservporten har inte fått lön sedan kaj 4 stängdes. Disa i nattköket vet vilka de är.",
                  certainty: "säker",
                },
                {
                  type: "opening",
                  key: "kaj4.disa-maten",
                  from: "Disa i nattköket",
                  npc: "disa",
                  title: "Mat till ett inställt skift",
                  text: "Disa behöver någon som kan ordna mat till tre skift som inte fått lön. Samtalet kostar inga timmar. Disa kommer att veta vem som hjälpte till.",
                  audience: "everyone",
                  nights: 3,
                  scenario: SCENARIO,
                  thanks:
                    "Någon har svarat Disa. Skiftet vid reservporten får mat i natt, och det var du som fick saken att börja röra sig.",
                },
              ],
            },
          },
        },
        {
          id: "employer",
          label: "Sök upp arbetsgivaren och fråga om de uteblivna lönerna.",
          requires: [{ type: "flag", key: "kaj4.skiftledaren", value: false }],
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Skiftledaren vid reservporten visar listan. Lönerna är stoppade på order från hamnbolaget i väntan på ”utredningen av kaj 4”.",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.lonestoppet",
                  title: "Lönestoppet",
                  text: "Hamnbolaget har stoppat lönerna vid reservporten i väntan på utredningen av kaj 4. Någon vill att skiften ska tystna.",
                  certainty: "säker",
                },
                { type: "flag", key: "kaj4.skiftledaren", value: true },
                {
                  type: "contribution",
                  scenario: SCENARIO,
                  note: "Tog reda på varför lönerna vid reservporten stoppats.",
                },
              ],
            },
            failure: {
              next: "start",
              text: "Skiftledaren har inget att säga till en främling. Disa skakar på huvudet när du kommer tillbaka. ”Börja med maten.”",
              effects: [{ type: "flag", key: "kaj4.skiftledaren", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const FORE_FORSTA_BUSSEN: Story = {
  id: "fore-forsta-bussen",
  version: 1,
  title: "En timme före första bussen",
  teaser: "På en bänk vid Centralstationen ligger en vante virad runt ett passerkort.",
  type: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SCENARIO,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Hållplatsen har ljus men ingen tidtabell. På bänken ligger en enda vante, virad runt ett passerkort till hamnen. Namnet på kortet är Bo Vik, nattchef vid reservporten.",
      choices: [
        {
          id: "return",
          label: "Lämna tillbaka kortet till Bo Vik.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bo Vik tar emot kortet vid grinden. Han vill bara hem. Innan han går säger han att porten var öppen längre än den skulle natten mot tisdag, och att det inte var hans kort som öppnade den.",
              effects: [
                {
                  type: "npc",
                  npc: "bo-vik",
                  delta: 2,
                  mark: "lamnade-kortet",
                  note: "Lämnade tillbaka hans passerkort utan att fråga något.",
                },
                {
                  type: "knowledge",
                  key: "kaj4.porten",
                  title: "Reservporten stod öppen",
                  text: "Reservporten var öppen längre än den skulle natten mot tisdag. Nattchefen Bo Vik säger att det inte var hans kort som öppnade den.",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
        {
          id: "keep",
          label: "Behåll kortet. Det visar vem som kom in.",
          outcomes: {
            auto: {
              next: "END",
              text: "Kortet är ett av få som öppnade reservporten den natten. Någon kommer att sakna det.",
              effects: [
                {
                  type: "evidence",
                  key: "kaj4.passerkortet",
                  title: "Bo Viks passerkort",
                  text: "Nattchefen Bo Viks passerkort till reservporten. Passageloggen kan visa när det användes natten mot tisdag.",
                  copy: {
                    title: "Ett passerkort har försvunnit",
                    text: "Bänken är tom. En väktare säger att nattchefen letar efter sitt passerkort och att någon tog det.",
                  },
                },
                { type: "npc", npc: "bo-vik", delta: -1, note: "Tog hans passerkort." },
                { type: "trace", kind: "witness", severity: 1 },
              ],
            },
          },
        },
      ],
    },
  },
};

export const TVA_KALLOR: Story = {
  id: "tva-kallor",
  version: 1,
  title: "Två källor",
  teaser:
    "En reporter från Vinterhamns Tidning sitter kvar i nattcaféet vid Stortorget och frågar alla om kaj 4.",
  type: "street",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SCENARIO,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Lea Nordin har en anteckningsbok full av överstrukna namn. ”Jag har en källa som säger att kvinnan på filmen reste sig. Redaktören kräver två. Såg du något vid kaj 4?”",
      variants: [
        {
          when: [{ type: "scenario", scenario: SCENARIO, turned: "oro" }],
          text: "Lea Nordin ser trött ut. Filmen finns nu på tre sajter, och redaktören vill ha texten före helgen. ”Jag har en källa. Jag behöver en till, eller någon som säger att allt är påhittat.”",
        },
      ],
      choices: [
        {
          id: "witness",
          label: "Berätta vad Viktor Ed såg vid kaj 4.",
          intent: "Ge Lea ett vittnesmål i andra hand, från någon som stod där.",
          requires: [{ type: "knows", key: "kaj4.viktors-vittnesmal" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Lea skriver snabbt och frågar inte efter ditt namn. ”Nattarbetaren. Han är min första källa också.” Hon tittar upp. ”Men du har detaljer han inte gav mig. Grinden två gånger. Det räcker.”",
              effects: [
                {
                  type: "ripple",
                  scenario: SCENARIO,
                  key: "kaj4.lea-tva-kallor",
                  note: "Gav Lea Viktors vittnesmål.",
                },
                {
                  type: "npc",
                  npc: "lea-nordin",
                  delta: 1,
                  mark: "kalla",
                  note: "Gav henne Viktors vittnesmål om kaj 4.",
                },
                { type: "contribution", scenario: SCENARIO, note: "Talade med reportern om kaj 4." },
              ],
            },
          },
        },
        {
          id: "object",
          label: "Visa henne garderobskvittot.",
          intent: "Ett föremål väger mer än en röst.",
          requires: [{ type: "holds", key: "kaj4.garderobskvittot" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Lea fotograferar kvittot från tre håll och lämnar tillbaka det. ”Betalt, C.H.” Hon säger det tyst, som om hon prövade hur det skulle låta i tryck. ”Det här är min andra källa. Tack.”",
              effects: [
                {
                  type: "ripple",
                  scenario: SCENARIO,
                  key: "kaj4.lea-tva-kallor",
                  note: "Visade Lea garderobskvittot.",
                },
                {
                  type: "npc",
                  npc: "lea-nordin",
                  delta: 2,
                  mark: "kalla",
                  note: "Visade henne garderobskvittot.",
                },
                { type: "contribution", scenario: SCENARIO, note: "Visade reportern garderobskvittot." },
              ],
            },
          },
        },
        {
          id: "hearsay",
          label: "Berätta det du har hört om filmen.",
          intent: "Det är vad du har. Det är ett rykte.",
          outcomes: {
            auto: {
              next: "END",
              text: "Lea lyssnar artigt och skriver ingenting. ”Det är ett rykte. Jag har tio sådana.” Hon räcker dig ett visitkort. ”Kom tillbaka om du får tag i något du själv har sett, eller något jag kan ta i.”",
              effects: [
                { type: "npc", npc: "lea-nordin", note: "Kom med ett rykte om kaj 4." },
                {
                  type: "knowledge",
                  key: "kaj4.lea-vill-ha-belagg",
                  title: "Lea Nordin vill ha belägg",
                  text: "Reportern Lea Nordin har en källa om kaj 4 och behöver en till. Ett rykte räcker inte. Egen iakttagelse eller ett föremål gör det.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "mislead",
          label: "Ge henne en bättre historia: filmen var en reklamkampanj.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Lea suckar och stryker en rad. ”Det är inte första gången någon försöker sälja in sig via mig.”",
              effects: [
                { type: "ripple", scenario: SCENARIO, key: "kaj4.lea-tappar-sparet", note: "Ledde Lea fel." },
                {
                  type: "npc",
                  npc: "lea-nordin",
                  delta: -1,
                  mark: "ljog",
                  note: "Sa att filmen var en reklamkampanj.",
                },
                { type: "contribution", scenario: SCENARIO, note: "Försökte få reportern att släppa kaj 4." },
              ],
            },
            failure: {
              next: "END",
              text: "Lea ser på dig en stund för länge. ”Varför bryr du dig om vad jag skriver?”",
              effects: [
                {
                  type: "npc",
                  npc: "lea-nordin",
                  delta: -1,
                  mark: "misstanke",
                  note: "Försökte vilseleda henne.",
                },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Säg att du inte vet något och gå.",
          outcomes: { auto: { next: "END", text: "Hon nickar och vänder sig till nästa bord." } },
        },
      ],
    },
  },
};

export const MINNESSTUNDEN: Story = {
  id: "minnesstunden",
  version: 1,
  title: "Minnesstunden",
  teaser: "Facket tänder ljus vid kaj 4 för dem som dött i hamnen. Kassören har en lista med namn.",
  type: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SCENARIO,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Ett trettiotal hamnarbetare står i blåsten vid kaj 4. Marit Berg läser namn från en lista. Ett av dem är hennes brors. ”Han dog vid reservporten 2009. Vi lovades en ersättning. Den finns inte i några papper.”",
      choices: [
        {
          id: "stay",
          label: "Stanna och lyssna till slutet.",
          outcomes: {
            auto: {
              next: "END",
              text: "Efteråt räcker Marit dig ett kopierat följebrev. ”Originalet ligger någonstans i Gamla arkivet. Det här är allt jag har.”",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.ersattningen-2009",
                  title: "Ersättningen 2009",
                  text: "Familjen Berg lovades 2009 en ersättning efter en dödsolycka vid reservporten. Följebrevet finns kvar, men bilagan med beloppet saknas. Originalet bör ligga i Gamla arkivet.",
                  certainty: "säker",
                },
                {
                  type: "npc",
                  npc: "marit-berg",
                  delta: 1,
                  mark: "stannade",
                  note: "Stannade kvar vid minnesstunden.",
                },
                {
                  type: "ripple",
                  scenario: SCENARIO,
                  key: "kaj4.minnesstunden",
                  note: "Var med vid minnesstunden.",
                },
              ],
            },
          },
        },
        {
          id: "feed",
          label: "Smyg ut i mörkret bakom folksamlingen. Någon står ensam och fryser.",
          requires: [{ type: "hungry" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han märker knappt bettet. När ljusen blåser ut står han kvar och undrar varför han är så trött.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "exposure", amount: 1 },
                { type: "trace", kind: "witness", severity: 1 },
              ],
            },
          },
        },
      ],
    },
  },
};

export const TRILOGI_STORIES: readonly Story[] = [
  GARDEROBSKVITTOT,
  TVA_KOPPAR_KVAR,
  FORE_FORSTA_BUSSEN,
  TVA_KALLOR,
  MINNESSTUNDEN,
];

/** Säsong II börjar i det kaj 4 lämnade efter sig. Storyn ser olika ut beroende på hur frågan avgjordes. */
export const FOLJEBREVET: Story = {
  id: "foljebrevet",
  version: 1,
  title: "Följebrevet",
  teaser: "Marit Berg har fått tillgång till ett skåp i Gamla arkivet. Hon vill inte öppna det ensam.",
  type: "street",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "season", min: 2 }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Arkivets källare luktar damm och fukt. Marit Berg håller en nyckel som någon på hamnkontoret lånat ut. ”Om bilagan finns, så finns den här.”",
      variants: [
        {
          when: [{ type: "season", legacy: `${SCENARIO}:revoke` }],
          text: "Arkivets källare luktar damm och fukt. Marit Berg håller en nyckel. ”Den förra sheriffen sa att jag skulle leta här. Hon sa att hon inte längre hade något att förlora.”",
        },
        {
          when: [{ type: "season", legacy: `${SCENARIO}:nobody` }],
          text: "Arkivets källare luktar damm och fukt. Marit Berg håller ett vykort från färjan. ”Viktor skrev att svaret finns i arkivet. Sedan slutade han svara.”",
        },
      ],
      choices: [
        {
          id: "open",
          label: "Öppna skåpet tillsammans med henne.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bilagan finns där. Beloppet är överstruket, och under det står en signatur från hovet och ett datum: 1987.",
              effects: [
                {
                  type: "evidence",
                  key: "nattavtalet.bilagan",
                  title: "Bilagan från 2009",
                  text: "Bilagan till följebrevet om familjen Bergs ersättning. Beloppet är överstruket, och under står en signatur från hovet med hänvisning till ett avtal från 1987.",
                  copy: {
                    title: "Bilagan är redan hämtad",
                    text: "Skåpet är tomt. Marit Berg säger att någon annan redan har varit här med henne.",
                  },
                },
                {
                  type: "npc",
                  npc: "marit-berg",
                  delta: 1,
                  mark: "arkivet",
                  note: "Öppnade arkivskåpet med henne.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const TRILOGI_S2_STORIES: readonly Story[] = [FOLJEBREVET];
