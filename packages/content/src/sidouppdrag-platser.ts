/**
 * Sidouppdrag på platserna (M6, och fjärde omtestet: platserna ska ha något att göra där spelaren står). Varje
 * uppdrag är en kort scen i scenmallen med en människa i centrum: något att vinna, något att förlora och ett val som
 * säger något om vem rollen håller på att bli. De hör till en plats och syns i platsvyn.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const KAFFE_AT_NATTVAKTEN: Story = {
  id: "kaffe-at-nattvakten",
  version: 1,
  title: "Kaffe åt nattvakten",
  teaser: "Hassan vaktar Nattklinikens lastport från tio till sex. Ingen har pratat med honom på en vecka.",
  type: "street",
  register: "street",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Lastporten på Nattkliniken lyser vitt mot kajen. Hassan sitter på en pall bredvid den med en termos mellan knäna och en radio som spelar för lågt för att höras. Han nickar åt dig som åt någon som brukar gå förbi. ”Kallt i natt”, säger han. ”Vill du ha kaffe? Jag har en extra mugg. Det har jag alltid, ifall någon kommer.”",
      choices: [
        {
          id: "lyssna",
          label: "Ta emot muggen och låt honom prata.",
          intent: "Ge en ensam man en timme som inte handlar om något.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du dricker inte kaffet, men du håller muggen tills den kallnar. Hassan pratar om dottern som har flyttat söderut, om bussarna som slutade gå hit efter tolv, om att ingen tittar på nattvakter. När du går säger han: ”Kom tillbaka. Jag har alltid en mugg till.” Du vet inte varför det är det som stannar kvar i dig resten av natten.",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "insight",
                  key: "plats.hassan",
                  title: "En mugg till",
                  text: "Hassan har alltid en mugg till, ifall någon kommer. I natt kom någon. Det var jag, och jag drack inte.",
                },
                {
                  type: "affected",
                  person: "Hassan",
                  key: "hassan.kaffet",
                  kind: "hjalp",
                  place: "nattkliniken",
                  note: "Någon tog emot den andra muggen. Han ställer fram två i morgon också.",
                },
              ],
            },
          },
        },
        {
          id: "porten",
          label: "Fråga vem som brukar komma till lastporten efter klockan fyra.",
          intent: "Ta reda på vem som hämtar något här när ingen ser.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hassan sänker rösten fast ingen hör. ”En kylbil. Utan namn på sidan. Inez skriver på något, och så kör den. Jag ska inte se det, så jag ser inte det.” Han ser på dig. ”Du ser inte det heller, va?”",
              effects: [
                {
                  type: "knowledge",
                  key: "plats.kylbilen",
                  title: "Kylbilen vid lastporten",
                  text: "En kylbil utan namn hämtar något vid Nattklinikens lastport efter klockan fyra. Inez Sand skriver under. Nattvakten Hassan ska inte se det.",
                  certainty: "trolig",
                },
                {
                  type: "affected",
                  person: "Hassan",
                  key: "hassan.porten",
                  kind: "mote",
                  place: "nattkliniken",
                  note: "Han berättade om kylbilen för någon han inte känner. Han vet att han inte borde ha gjort det.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hassan skruvar upp radion lite. ”Ingen kommer hit efter fyra”, säger han, för fort. Han erbjuder dig inte mer kaffe.",
            },
          },
        },
        {
          id: "drick",
          label: "Vänta tills han somnar på pallen, och drick lite.",
          intent: "Ta det han inte skulle ha gett dig.",
          sin: { level: 7, act: "Att ta från någon som bjöd dig på kaffe" },
          outcomes: {
            auto: {
              next: "END",
              text: "Han somnar vid tre, som han säkert gör varje natt. Det tar en minut. När du går står den andra muggen kvar på marken, full och kall.",
              effects: [
                { type: "blood", amount: 2 },
                {
                  type: "affected",
                  person: "Hassan",
                  key: "hassan.svek",
                  kind: "skada",
                  place: "nattkliniken",
                  note: "Han vaknade på pallen med den andra muggen full och kall. Han somnar aldrig på passet.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const DEN_SISTA_GASTEN: Story = {
  id: "den-sista-gasten",
  version: 1,
  title: "Den sista gästen",
  teaser:
    "En gammal man sitter kvar på Sista Skiftet när nattens gäster börjar komma. Han vet inte vad stället är.",
  type: "street",
  register: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Vid fönsterbordet på Sista Skiftet sitter en man i åttioårsåldern med en halv öl som har slutat skumma. Han har kommit hit varje torsdag sedan varvet stängde, säger han till alla som går förbi. Nadja ser på klockan och sedan på dig. ”Om en halvtimme är det inte hans sorts ställe längre”, säger hon tyst. ”Han bor tre kvarter bort. Han går långsamt.”",
      choices: [
        {
          id: "folj",
          label: "Erbjud dig att följa honom hem.",
          intent: "Få honom därifrån utan att han förstår varför.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han heter Arne och har svetsat skrov i trettio år. Han berättar om varje fartyg han minns på vägen hem, och han minns alla. I porten tar han din hand i båda sina. ”Du är kall som en svetsare i januari”, säger han, och skrattar. ”Ta på dig handskar.” Nadja säger inget när du kommer tillbaka. Hon ställer fram ett glas vatten som du inte dricker, och det är ett tack.",
              effects: [
                {
                  type: "relation",
                  npc: "nadja",
                  trust: 1,
                  note: "Följde Arne hem innan nattens gäster kom.",
                },
                { type: "willpower", amount: 1 },
              ],
            },
          },
        },
        {
          id: "inte-tillbaka",
          label: "Säg till honom att inte komma tillbaka på torsdagar.",
          intent: "Skydda honom, även om det kostar honom stället.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han ser på dig länge. ”Varför det?” Du säger att det har bytt ägare, att det blivit stökigt. Han nickar långsamt och lämnar ölen. I dörren vänder han sig om, och han ser inte arg ut. Han ser ut som någon som har förlorat det sista stället han hade. Du gjorde rätt. Det känns inte så.",
              effects: [
                {
                  type: "insight",
                  key: "plats.arne",
                  title: "Torsdagarna",
                  text: "Jag tog torsdagarna från Arne för att ingen av oss skulle ta något annat från honom. Det var rätt. Det var också det sista han hade.",
                },
              ],
            },
          },
        },
        {
          id: "lat",
          label: "Låt honom sitta. Han är inte ditt ansvar.",
          intent: "Inte lägga dig i det som inte gäller dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Klockan ett kommer de första. En av dem sätter sig vid Arnes bord och börjar prata med honom om fartyg. Nadja ser det och säger något kort i hennes öra. Kvinnan reser sig och går. Nadja tittar inte på dig resten av natten.",
              effects: [
                { type: "relation", npc: "nadja", trust: -1, note: "Lät Arne sitta kvar när gästerna kom." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KOPIAN_I_SALEN: Story = {
  id: "kopian-i-salen",
  version: 1,
  title: "Kopian i salen",
  teaser:
    "En konststudent kopierar en målning i Stadsmuseet om nätterna. Någon i trapphallen har lagt märke till henne.",
  type: "street",
  register: "street",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "I den lilla salen bakom trapphallen sitter en ung kvinna på en pall med ett staffli och kopierar en vinterbild av hamnen, sjuttonhundratal, is och små svarta människor. Hon har tillstånd, säger hon innan du har frågat. Hon heter Saga. På bänken bakom henne ligger ett visitkort i tjockt papper. Inget namn, bara en adress i Gamla stan och en tid: ”Efter midnatt. Ta med kopian.”",
      choices: [
        {
          id: "varna",
          label: "Säg åt henne att inte gå dit.",
          intent: "Hålla henne borta från den som vill äga henne.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Du säger inte varför, bara att du har sett vad som händer med dem som går på sådana adresser. Hon tror dig, kanske för att du inte försöker sälja något. Hon river kortet i två delar och lägger dem i färgburken. ”Jag målar hemma i fortsättningen”, säger hon. Någon i trapphallen kommer att sakna henne. Det är meningen.",
              effects: [{ type: "willpower", amount: 1 }],
            },
            failure: {
              next: "END",
              text: "Hon skrattar. ”Du låter som min mamma.” Kortet går ner i fickan. Du kan inte följa henne. Du vet var hon kommer att vara efter midnatt.",
              effects: [
                {
                  type: "knowledge",
                  key: "plats.saga",
                  title: "Saga och adressen",
                  text: "Konststudenten Saga har fått en inbjudan till en adress i Gamla stan efter midnatt. Någon vid hovet vill ha henne, och kanske mer än hennes kopior.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "kop",
          label: "Köp kopian innan någon annan gör det.",
          intent: "Ta bort det som drar henne dit. Det kostar 2 K.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon begär för lite, och du betalar för mycket. Utan kopian har hon inget att ta med sig efter midnatt. Det kanske räcker. Det kanske bara skjuter upp det. Du tar tavlan med dig: is, sjuttonhundratal, och små svarta människor som går över den.",
              effects: [
                { type: "capital", amount: -200, note: "Du köpte kopian av Saga" },
                {
                  type: "insight",
                  key: "plats.kopian",
                  title: "Kopian",
                  text: "Jag köpte en kopia för att en flicka inte skulle ha något att ta med sig till den som ville ha henne. Jag har den kvar. Isen på den har aldrig smält.",
                },
              ],
            },
          },
        },
        {
          id: "tig",
          label: "Säg ingenting. Trapphallen har sina egna regler.",
          intent: "Inte stöta dig med någon vid hovet för en främlings skull.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du ser på målningen en stund, sedan på henne, och går. På trappan möter du Tove Svarte. Hon ser på dig som om hon vet var du har varit, och säger ingenting heller.",
            },
          },
        },
      ],
    },
  },
};

export const BREVEN_HAN_INTE_SER: Story = {
  id: "breven-han-inte-ser",
  version: 1,
  title: "Breven han inte ser",
  teaser:
    "Arkivarien i Stadsarkivet arbetar sent. Han kan inte läsa handstil längre, och det har han inte sagt till någon.",
  type: "street",
  register: "street",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Arkivarien sitter kvar i läsesalen fast det är stängt sedan sex. Framför honom ligger en bunt brev med ett band om, och ett förstoringsglas som han inte använder. ”Min fru skrev till mig när jag låg på sjön”, säger han utan att du frågat. ”Jag lämnade dem hit när hon dog, så att de skulle finnas kvar. Nu ser jag inte bokstäverna.” Han skjuter bunten mot dig, försiktigt.",
      choices: [
        {
          id: "las",
          label: "Läs breven högt för honom.",
          intent: "Ge honom tillbaka det han har förlorat.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon skrev om vädret, om grannarnas hund, om att hon saknade honom på ett sätt som inte gick att skriva och därför skrev om hunden. Du läser tills det ljusnar mot fönstren. Han säger ingenting, men han håller handen över ögonen. När du går har han skrivit ditt namn på en lapp: ”Läser på torsdagar.” Du har aldrig läst för någon förut. Inte så.",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "insight",
                  key: "plats.breven",
                  title: "Breven",
                  text: "Jag läste en död kvinnas brev för mannen hon skrev dem till. Hon skrev om hunden när hon menade honom. Jag förstod det, och det betyder att jag fortfarande förstår.",
                },
              ],
            },
          },
        },
        {
          id: "register",
          label: "Hjälp honom, och be om att få se arkivets utlåningsregister i gengäld.",
          intent: "Göra en tjänst som ger något tillbaka.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du läser tre brev, sedan hämtar han registret utan att fråga varför. Där står vem som har lånat vad den här månaden. De flesta namnen är studenter. Ett är det inte: någon har lånat ritningarna över hamnens gamla kulvertar, och betalat för att det inte ska synas. Namnet är överstruket, men bläcket är nytt.",
              effects: [
                {
                  type: "knowledge",
                  key: "plats.kulvertritningarna",
                  title: "Ritningarna över kulvertarna",
                  text: "Någon har lånat Stadsarkivets ritningar över hamnens gamla kulvertar den här månaden och betalat för att namnet ska strykas.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Säg att du måste gå. Det är inte därför du kom.",
          intent: "Hålla dig till ditt ärende.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han nickar och drar tillbaka bunten. ”Nej, nej. Förstås.” När du ser dig om i dörren sitter han med förstoringsglaset och försöker ändå, en bokstav i taget.",
            },
          },
        },
      ],
    },
  },
};

export const TAGET_KLOCKAN_SEX: Story = {
  id: "taget-klockan-sex",
  version: 1,
  title: "Tåget klockan sex",
  teaser:
    "En flicka med en ryggsäck väntar på första tåget i Väntsalen. En man har just erbjudit henne en säng.",
  type: "street",
  register: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "På bänken längst in i Väntsalen sitter en flicka i sextonårsåldern med en ryggsäck i knät och en tågbiljett i handen, till klockan sex. En man i dyr jacka står framför henne och pratar mjukt. Han har en bilnyckel i handen. ”Det är bara en säng”, säger han. ”Du kan inte sitta här hela natten.” Hon ser sig om efter någon. Hon ser dig.",
      choices: [
        {
          id: "skram",
          label: "Gå fram och låt honom se vad du är.",
          intent: "Få honom att gå, nu och för gott.",
          risk: "Det han ser kan han berätta.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Du säger ingenting. Du ser bara på honom och låter honom se tillbaka, längre än en människa borde. Han backar, tappar bilnyckeln, tar upp den och går. Han kommer inte tillbaka till Väntsalen. Flickan har inte sett vad han såg. Hon säger tack ändå.",
              effects: [{ type: "willpower", amount: 1 }],
            },
            failure: {
              next: "END",
              text: "Han ser dig, och han är rädd, men han är också arg. ”Vad är du för en?” säger han för högt. Två resenärer vänder sig om. Han går, men han tittar tillbaka från dörren, länge, som någon som tänker minnas ett ansikte.",
              effects: [
                { type: "trace", kind: "witness", severity: 1 },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "sitt",
          label: "Sätt dig bredvid henne och vänta, så länge natten räcker.",
          intent: "Vara den som sitter där, så att han inte är det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Mannen står kvar en stund och går sedan. Hon heter Amira och ska till sin moster i Stockholm. Ni pratar om ingenting till klockan fem. Då måste du gå, och du säger att du har ett tidigt jobb. Hon säger att hon klarar sig nu. Du tror henne inte, men solen frågar inte vad du tror. När du vänder dig om i dörren sover hon med biljetten i handen.",
              effects: [
                {
                  type: "insight",
                  key: "plats.amira",
                  title: "Till klockan fem",
                  text: "Jag satt med en flicka i Väntsalen tills gryningen tvingade mig att gå. Tåget gick klockan sex. Jag kommer aldrig att veta om hon kom med det.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Gå förbi. Det är inte din sak.",
          intent: "Inte synas i en väntsal full av ljus.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går ut genom de andra dörrarna. På perrongen hör du en bil starta. Det kan vara vilken bil som helst. Du bestämmer dig för att det är det.",
              effects: [{ type: "willpower", amount: -1 }],
            },
          },
        },
      ],
    },
  },
};

export const LJUSEN_VID_KAJ_4: Story = {
  id: "ljusen-vid-kaj-4",
  version: 1,
  title: "Ljusen vid avspärrningen",
  teaser:
    "Vid kaj 4 tänder en kvinna ljus för dem som har dött i hamnen. Hon frågar om du också har förlorat någon här.",
  type: "street",
  register: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Vid det trasiga avspärrningsbandet på kaj 4 står en kvinna med fackets jacka och tänder gravljus, ett i taget, i en rad längs kanten. Hon har tjugotre. ”Ett för varje sedan sjuttiotalet”, säger hon. ”Kommunen säger att det var olyckor. Jag heter Marit.” Hon räcker dig ett ljus. ”Har du förlorat någon här?”",
      choices: [
        {
          id: "sanning",
          label: "Säg som det är: du förlorade dig själv någonstans i den här staden.",
          intent: "Svara ärligt, så nära sanningen du kan komma.",
          outcomes: {
            auto: {
              next: "END",
              text: "Marit ser på dig och nickar, som om det var ett vanligt svar. Kanske är det det, här. Hon tänder ljuset åt dig när dina händer inte vill. ”Då står det ett för dig också”, säger hon. ”Det kostar inget.” Det tjugofjärde ljuset brinner längst ut. Det är kvar när du går.",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "insight",
                  key: "plats.ljuset",
                  title: "Det tjugofjärde ljuset",
                  text: "En kvinna tände ett ljus för mig vid kaj 4, för den jag förlorade. Hon frågade inte vem det var. Jag sa inte att det var jag.",
                },
              ],
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga vem det sista ljuset är för.",
          intent: "Förstå vad hon vet om natten för skotten.",
          outcomes: {
            auto: {
              next: "END",
              text: "”För den som ingen har letat efter”, säger Marit. ”Natten mot tisdag hörde två av våra skott här. Polisen säger att det var en båtmotor. Vi tände ett ljus ändå, för den som kanske låg här och som ingen saknar.” Hon ser på dig. ”Om du vet något om det, så vet jag var du kan hitta mig. Facket har kontor vid reservporten.”",
              effects: [
                {
                  type: "knowledge",
                  key: "plats.marit",
                  title: "Marit Berg och skotten",
                  text: "Två hamnarbetare hörde skott vid kaj 4 natten mot tisdag. Polisen kallade det en båtmotor. Fackets kassör Marit Berg tände ett ljus för en som ingen saknar.",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
        {
          id: "slack",
          label: "Säg att ljusen syns för långt och att hon borde släcka dem.",
          intent: "Hålla kajen mörk, för din egen skull.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon ser på dig som om du har slagit henne. Sedan börjar hon släcka, ett i taget, utan att säga något. Det tar längre tid än att tända dem. Kajen blir mörk. Den är tryggare så, för dig. Du står kvar tills det sista slocknar, och du vet inte varför.",
              effects: [
                { type: "willpower", amount: -1 },
                {
                  type: "insight",
                  key: "plats.morkret",
                  title: "Mörkret på kajen",
                  text: "Jag bad en kvinna släcka ljusen för de döda, för att mörkret är bättre för mig. Hon gjorde det. Det var det första jag har bett någon om som de levande kallar grymt.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KLOCKAN_PA_TORGET: Story = {
  id: "klockan-pa-torget",
  version: 1,
  title: "Klockan på torget",
  teaser:
    "Klockan på Södra torget har stått still i en vecka. Varje natt kommer en man med en stege och försöker.",
  type: "street",
  register: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Torgklockan visar tolv minuter över tre, och har gjort det i en vecka. Under den står en man i sjuttioårsåldern på en stege med en ficklampa i munnen och ett urverk öppet framför sig. ”Kommunen säger att den ska bytas mot en digital”, säger han när han ser dig. ”Jag har dragit upp den i fyrtio år. Den ska inte bytas. Den behöver en ny fjäder, och händer som inte skakar.” Hans händer skakar.",
      choices: [
        {
          id: "hjalp",
          label: "Klättra upp och håll urverket medan han arbetar.",
          intent: "Låna honom dina stilla händer.",
          roll: { pool: ["attributes.dexterity", "abilities.crafts"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Dina händer skakar inte, och det har de inte gjort sedan du dog. Han ser det och säger ingenting. Fjädern sitter efter en timme. När klockan slår fyra går det ett ryck genom hela torget, som om något har vaknat. Han klappar dig på axeln. ”Du har händer för det här.” Du hade aldrig tänkt på dem så.",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "insight",
                  key: "plats.klockan",
                  title: "Klockan på torget",
                  text: "Mina händer skakar inte längre. I natt fick de laga något i stället för att ta något. Torgklockan går.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Fjädern slinter två gånger. Den tredje gången håller den nästan. Klockan går i tio minuter och stannar på tjugotvå minuter över fyra. ”Bättre”, säger han. ”Tio minuter bättre.” Han låter som om han menar det.",
            },
          },
        },
        {
          id: "stege",
          label: "Håll stegen och låt honom göra det själv.",
          intent: "Hjälpa utan att ta över det som är hans.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det tar honom två timmar och en svordom per kugghjul. När klockan slår fyra kliver han ner och skakar hand med dig. ”Fyrtio år”, säger han. ”Och i natt var det någon som höll stegen.” Han heter Gunnar. Han kommer att berätta om dig för sin fru, säger han. Han kommer att säga att du var ung.",
              effects: [{ type: "willpower", amount: 1 }],
            },
          },
        },
        {
          id: "ga",
          label: "Säg att den digitala kommer att gå rätt, i alla fall.",
          intent: "Inte fastna i en gammal mans strid.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Den kommer att visa rätt tid”, säger han och fortsätter. ”Det är inte samma sak.” Du går. Tre nätter senare står det en byggställning runt torgklockan. Den digitala lyser rött.",
            },
          },
        },
      ],
    },
  },
};

export const MATEN_FRAN_FARJAN: Story = {
  id: "maten-fran-farjan",
  version: 1,
  title: "Maten från färjan",
  teaser: "Kocken på nattfärjan delar ut det som blev över i Färjeterminalen. Tullen vill att han slutar.",
  type: "street",
  register: "street",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "I avgångshallen i Färjeterminalen står en kock i vit rock med en vagn av plastlådor: köttbullar, potatis, en sockerkaka som ingen åt. Sex människor står i en tyst kö. En tulltjänsteman i reflexväst står bredvid med armarna i kors. ”Det är förbjudet att föra ut mat från fartyget”, säger hon. ”Det vet du, Kenneth.” Kenneth fortsätter lägga upp. ”Då får du skriva upp mig.”",
      choices: [
        {
          id: "tull",
          label: "Prata med tulltjänstemannen och få henne att titta bort.",
          intent: "Låta maten nå dem den är till för.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Du talar inte om regler. Du talar om klockan, om att hennes pass är slut om tjugo minuter, om att ingen kommer att fråga. Hon suckar och går mot kontoret. ”Jag såg ingenting”, säger hon. Kenneth nickar åt dig och lägger upp en portion till, åt någon som inte står i kön. Den får du. Du ger den till nästa.",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "affected",
                  person: "Kenneth",
                  key: "kenneth.tullen",
                  kind: "hjalp",
                  place: "farjeterminalen",
                  note: "Tullen tittade bort en natt. Kön fick äta i lugn och ro.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hon ser på dig som på en till som vill att hon ska bryta mot reglerna. Hon skriver upp Kenneth. Han fortsätter lägga upp tills lådorna är tomma. ”Det var värt det”, säger han till dig. ”Det är det varje gång.”",
            },
          },
        },
        {
          id: "bar",
          label: "Bär lådorna så att Kenneth hinner tillbaka till fartyget i tid.",
          intent: "Göra det lilla som gör att han kan fortsätta.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du bär. Kenneth hinner ombord innan landgången dras in, och han vinkar från relingen med en kastrull. De sex i kön äter vid fönstret mot hamnen. En av dem, en kvinna med två plastpåsar, nickar åt dig som åt en kollega.",
              effects: [
                {
                  type: "insight",
                  key: "plats.leif",
                  title: "Lådorna",
                  text: "Jag bar mat som jag aldrig mer kommer att äta, till människor som behövde den mer än jag behövde något. Det var lätt. Kanske är det därför ingen annan gjorde det.",
                },
                {
                  type: "affected",
                  person: "Kenneth",
                  key: "kenneth.ladorna",
                  kind: "hjalp",
                  place: "farjeterminalen",
                  note: "Han hann ombord. Han vinkade med en kastrull.",
                },
              ],
            },
          },
        },
        {
          id: "kon",
          label: "Se vem i kön som ingen skulle sakna.",
          intent: "Använda kön för det du är.",
          sin: { level: 7, act: "Att välja ett offer bland dem som står i matkön" },
          outcomes: {
            auto: {
              next: "END",
              text: "Det är inte svårt. Han står sist och äter långsamt, och ingen pratar med honom. Du väntar tills han går ut mot kajen. Efteråt sitter han på en bänk och tror att han har somnat. Kenneth ser er från landgången. Han vet inte vad han såg. Han slutar vinka.",
              effects: [
                { type: "blood", amount: 3 },
                {
                  type: "affected",
                  person: "Mannen sist i matkön",
                  key: "kenneth.kon",
                  kind: "skada",
                  place: "farjeterminalen",
                  note: "Han vaknade på en bänk vid kajen och tror att han somnade. Kenneth såg er gå ut tillsammans.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const SIDOUPPDRAG_PLATSER: readonly Story[] = [
  KAFFE_AT_NATTVAKTEN,
  DEN_SISTA_GASTEN,
  KOPIAN_I_SALEN,
  BREVEN_HAN_INTE_SER,
  TAGET_KLOCKAN_SEX,
  LJUSEN_VID_KAJ_4,
  KLOCKAN_PA_TORGET,
  MATEN_FRAN_FARJAN,
];
