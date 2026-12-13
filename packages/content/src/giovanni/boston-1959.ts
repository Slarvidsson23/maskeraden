/**
 * Giovannikrönikan, del IV, akt II: Boston 1959. Bok IV:s andra akt, "Hennes fienders blod", har ett gängkrig, en
 * historiker som skriver om maffian, och tavlorna med Anexhexeton som kommer till Boston med båt och tas av
 * familjens tjänare i hamnen. I boken är det Isaks barn som kommer till staden i den akten och stannar. Här kommer
 * rollen tillbaka efter trettio år, och tavlan i lådan är den hon själv lämnade efter sig i Egypten, eller en
 * avskrift av den.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import {
  NORA_FRI,
  NORA_GHOUL,
  NY_I_BOSTON,
  SABBAT_IV,
  TAVLAN_HOS_DIG,
  TAVLAN_KROSSAD,
  TAVLAN_SETITERNA,
} from "./boston-gemensamt.ts";

const BRUTET = { type: "flag" as const, key: "boston.nora-band-brutet" };

export const TRETTIO_AR: Story = {
  id: "trettio-ar",
  version: 1,
  era: "1929",
  locked: true,
  title: "Trettio år",
  teaser:
    "1959. En historiker har hittat ditt ansikte i en gammal tidning, och familjen vill att hon tystnar.",
  type: "personal",
  register: "street",
  area: "boston",
  themes: ["violence", "torture"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.akt1" },
    { type: "flag", key: "boston.trettio-ar", value: false },
  ],
  entry: "aren",
  nodes: {
    aren: {
      id: "aren",
      text: "Trettio år går. Börsen rasar, och sedan kommer fattigdomen och sedan kriget. I augusti 1945 faller en bomb över en japansk stad, och de döda i Boston slutar viska i en vecka. När de börjar igen talar de om en storm i sin värld, större än någon de har sett, som aldrig riktigt har lagt sig. Familjens nekromantiker har svårare att höra sina andar sedan dess. Spriten blir laglig igen, och familjen säljer annat. Bankiren Francis Milliner blev en av dem 1954. Nu är det hösten 1959, och en ny man i Providence, Raymond Patriarca, vill ha hela New England.",
      variants: [
        {
          when: [
            { type: "flag", key: "boston.avtal-andreas" },
            { type: "flag", key: "boston.avtal-brutet" },
          ],
          text: "Trettio år går, men avtalet med Andreas Giovanni höll inte en vecka. Du bröt det samma vår, och han lät dig veta det med ett kort i guldkant utan text. Sedan tog han det han hade sagt att han skulle ta. Börsen rasar, kriget kommer, och i augusti 1945 faller en bomb över en japansk stad; de döda i Boston slutar viska i en vecka. Francis Milliner blev en av familjen 1954. Nu är det hösten 1959, och en ny man i Providence, Raymond Patriarca, vill ha hela New England. Andreas har inte glömt, och han har inte förlåtit.",
        },
        {
          when: [{ type: "flag", key: "boston.avtal-andreas" }],
          text: "Trettio år går, och du håller avtalet med Andreas Giovanni: inga prinsar, inga sekter, inga gamla vänner i Boston. Börsen rasar, kriget kommer, och i augusti 1945 faller en bomb över en japansk stad. De döda slutar viska i en vecka, och när de börjar igen talar de om en storm i sin värld som aldrig riktigt har lagt sig. Francis Milliner blev en av familjen 1954. Nu är det hösten 1959. Avtalet har gått ut, och en ny man i Providence, Raymond Patriarca, vill ha hela New England.",
        },
      ],
      notices: [
        {
          when: [
            { type: "flag", key: "boston.avtal-klausul" },
            { type: "flag", key: "boston.avtal-brutet", value: false },
          ],
          text: "Nora ringde två gånger på trettio år, båda gångerna från en telefonkiosk och båda gångerna efter midnatt. Första gången ville hon bara höra att numret fortfarande gick fram. Andra gången bad hon om pengar till en läkare för sin dotter, och fick dem. Andreas sa ingenting. Det var hennes rätt.",
        },
        {
          when: [{ type: "flag", key: "boston.andreas-vet-om-telefonen" }],
          text: "Det första året lyssnade någon på din telefon i New York. Du hörde klicket varje gång. Andreas ville veta om Nora skulle ringa.",
        },
        {
          when: [{ type: "flag", key: "boston.avtal-nekat" }],
          text: "Du sa nej till Andreas på kyrktrappan. Han har inte haft något att hålla, och du har inte haft något att lita på. Det har varit trettio år av att inte veta.",
        },
        {
          when: [{ type: "flag", key: "boston.lofte-1528-nora" }],
          text: "Andreas höll det lilla han gav på trappan: ingen i familjen har rört Nora där du har kunnat se det. Vad som hände där du inte såg vet du inte.",
        },
        {
          when: [{ type: "flag", key: "boston.nora-ansprak" }],
          text: "Andreas har inte glömt att du gjorde anspråk på Nora på kyrktrappan. Varje år på samma dag kommer ett kort från honom: Hon mår bra. Han skriver aldrig vem.",
        },
        {
          when: [{ type: "flag", key: "boston.vet-om-marianna" }],
          text: "Marianna har varit i staden hela tiden. Du har sett henne två gånger på trettio år, på avstånd, och båda gångerna försvann hon innan du hann fram.",
        },
        {
          when: [{ type: "flag", key: "boston.slog-mot-familjen" }],
          text: "Familjen har inte glömt att du stod bredvid King Solomon i Röda mattan. Två av dina hus i New York brann under trettiotalet, och ingen polis hittade någon skyldig.",
        },
        {
          when: [NORA_GHOUL],
          text: "Nora Ferraro ser fortfarande ut som tjugofem. Hon arbetar för Milliners bank nu, i ett kontor utan fönster, och hon dricker familjens blod en gång i månaden. Folk i North End har slutat fråga varför hon inte åldras.",
        },
        {
          when: [NORA_GHOUL, BRUTET],
          text: "Hon har ljugit för Andreas i trettio år. Hon dricker hans blod när han ger det och låtsas älska honom, och varje jul kommer ett kort till din adress i New York med en enda rad: Jag är fortfarande jag.",
        },
        {
          when: [NORA_FRI],
          text: "Nora Ferraro är femtiofem nu, gift med en bagare och mor till en flicka som heter Lucia. Hon syr fortfarande. Hon har medaljongen eller platsen där den hängde, och hon har aldrig gått i S:t Leonard igen.",
        },
        {
          when: [{ type: "flag", key: "boston.prinsen-skuld" }],
          text: "Prinsen på Beacon Hill har inte glömt natten före Columbia Trust. Varje år kommer ett brev med hans sigill och samma rad: Sir Gawain är välkommen vid bordet.",
        },
        {
          when: [{ type: "flag", key: "boston.hjalpte-familjen" }],
          text: "Hank Rothenstein har skickat dig en flaska varje nyår sedan natten i Röda mattan, med ett kort från herr Giovanni: För en tjänst som inte är glömd.",
        },
        {
          when: [{ type: "flag", key: "boston.doyle" }],
          text: "Tommy Doyle från ringen i Röda mattan är förman i hamnen nu, med fyra barn och en lagård i Southie. Han känner igen dig på gatan och tar av sig hatten.",
        },
      ],
      choices: [
        {
          id: "nora",
          label: "Gå först till Salem Street, där Nora bodde.",
          intent: "Se med egna ögon vad trettio år har gjort med henne.",
          outcomes: {
            auto: {
              next: "teresa",
              text: "Huset står kvar. Skylten över sömnadsfirman är ny, men fönstret på andra våningen har samma spruckna ruta. {om:boston.nora-ghoul|Hon kommer ut strax efter midnatt, ser ut som tjugofem och går som någon som har bråttom till en man som inte väntar.|En äldre kvinna tar in tvätten från en lina mellan husen. Hon ser upp mot gatan, rakt på dig, och tar in tvätten lite fortare.} Du går därifrån innan hon hinner bestämma sig för vad hon såg.",
              effects: [{ type: "flag", key: "boston.1959-forst-nora", value: true }],
            },
          },
        },
        {
          id: "familjen",
          label: "Gå först till North End, och se vad familjen äger nu.",
          intent: "Veta hur stor fienden har blivit innan någon vet att du är här.",
          outcomes: {
            auto: {
              next: "teresa",
              text: "Familjen äger tre banker, en begravningsbyrå och halva hamnen. Röda mattan heter något annat nu och har ingen ring i källaren. I fönstret på Milliners bank står ett namn i guld som inte fanns 1929, och vakten vid dörren har för blanka ögon.",
              effects: [{ type: "flag", key: "boston.1959-forst-familjen", value: true }],
            },
          },
        },
        {
          id: "arkivet",
          label: "Gå först till tidningsarkivet, där någon har frågat efter dig.",
          intent: "Ta reda på vem som har hittat ditt ansikte i en gammal tidning.",
          outcomes: {
            auto: {
              next: "teresa",
              text: "Arkivarien är en gammal man med gröna ärmskydd. Någon har lånat samma årgång tre gånger den här månaden, säger han, en ung kvinna med anteckningsbok. Hon lämnade sitt kort, ifall någon annan skulle fråga efter samma bild.",
              effects: [{ type: "flag", key: "boston.1959-forst-arkivet", value: true }],
            },
          },
        },
      ],
    },
    teresa: {
      id: "teresa",
      present: ["Teresa Powers", "Jason Milliner"],
      text: "Hon hittar dig innan du hittar henne. Teresa Powers är trettio, har glasögon och en anteckningsbok, och hon skriver en bok om maffian i New England. I tidningsarkivet har hon hittat ett fotografi från 1929, från en polisrazzia på en klubb i North End. Du står längst bak i bilden. Du ser likadan ut nu. Hon vill veta hur. Samma vecka har en ung man med dyr kostym och sin farbrors ögon, Jason Milliner, börjat fråga efter henne. Han säger att familjen inte tycker om böcker.",
      notices: [
        {
          when: [{ type: "flag", key: "boston.1959-forst-arkivet" }],
          text: "Du har redan hennes kort i fickan. Hon ser att du har det, och hon ler som någon som har vunnit en liten vadslagning med sig själv.",
        },
        {
          when: [{ type: "flag", key: "boston.1959-forst-nora" }],
          text: "Du kommer direkt från Salem Street, och det syns på dig. Teresa frågar inte varifrån, men hon skriver något i marginalen.",
        },
        {
          when: [{ type: "flag", key: "boston.1959-forst-familjen" }],
          text: "Vakten vid Milliners bank har redan ringt någon. Jason Milliner vet att du är i staden innan Teresa gör det.",
        },
      ],
      variants: [
        {
          when: [NY_I_BOSTON],
          text: "Hon hittar dig innan du hittar henne. Teresa Powers är trettio, har glasögon och en anteckningsbok, och hon skriver en bok om maffian i New England. I tidningsarkivet har hon hittat ett fotografi från 1929, från en polisrazzia på en klubb i North End, och du står längst bak. Du ser likadan ut nu. Hon har också hittat ett gammalt porträtt i en kyrkbok i Salem, och det är ditt ansikte där med. Samma vecka har en ung man med dyr kostym, Jason Milliner, börjat fråga efter henne.",
        },
      ],
      choices: [
        {
          id: "ge",
          label: "Berätta för henne vad familjen gör, men inte vad du är.",
          intent: "Ge henne sanningen om Giovanni, och ett vittne som kan tala när det behövs.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kriget",
              text: "Du ger henne namn, datum och adresser, och en förklaring till fotografiet som duger: din far, en kusin, en slump. Hon tror på det mesta. Hon skriver allt, och när hon går har hon nog för tre böcker och ingen som skulle våga ge ut dem. Hon säger att hon ska vänta. Hon säger att det kommer en dag när någon vill höra.",
              effects: [
                { type: "flag", key: "boston.teresa-vet", value: true },
                { type: "legacy", key: "giovanni-4:gav-teresa-sanningen" },
              ],
            },
            failure: {
              next: "kriget",
              text: "Du ger henne namn och datum, men förklaringen till fotografiet håller inte. Hon ser på dig med något som liknar rädsla, och hon tar sina anteckningar och går. Hon kommer att skriva om dig också.",
              effects: [
                { type: "flag", key: "boston.teresa-vet", value: true },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "skydda",
          label: "Få henne att lämna staden innan Jason Milliner hittar henne.",
          intent: "Rädda henne från familjen, även om boken aldrig blir skriven.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "kriget",
              text: "Hon vill inte. Sedan berättar du vad som hände en journalist 1934 som skrev om fel familj, och hon blir tyst. Hon tar tåget till Chicago samma natt. Boken blir aldrig skriven. Men hon lever, och när Jason Milliner kommer till hennes rum hittar han bara en tom hylla.",
              effects: [
                { type: "flag", key: "boston.teresa-skyddad", value: true },
                {
                  type: "affected",
                  person: "Teresa Powers",
                  key: "boston.teresa",
                  kind: "hjalp",
                  place: "north-end",
                  note: "Teresa Powers lämnade Boston innan familjen Giovanni hann tysta henne, för att en främling varnade henne.",
                },
              ],
            },
            failure: {
              next: "kriget",
              text: "Hon skrattar och säger att hon inte är rädd för gangsters. Hon stannar. Du ser henne en gång till den hösten, på en restaurang i North End, vid ett bord med Jason Milliner. Hon skrattar åt något han säger.",
              effects: [{ type: "flag", key: "boston.teresa-vet", value: true }],
            },
          },
        },
        {
          id: "jason",
          label:
            "Säg till Jason Milliner att du håller henne tyst, mot att han berättar vad familjen väntar på.",
          intent: "Köpa hennes liv och en hemlighet på samma gång, av en ung man som vill stiga.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kriget",
              text: "Jason är ung och ärelysten, och han tycker om att bli tagen på allvar av en av de gamla. Han lovar att lämna historikern ifred. Och han säger, för att visa att han vet saker, att familjen väntar på en båt från Alexandria nästa månad. Det ska finnas en låda ombord som hans farbror har betalat mycket för att ingen annan får.",
              effects: [
                { type: "flag", key: "boston.jason-avtal", value: true },
                { type: "legacy", key: "giovanni-4:avtal-med-jason-milliner" },
              ],
            },
            failure: {
              next: "kriget",
              text: "Jason ler och säger att han ska tänka på saken. Han tänker inte på saken. Han berättar för sin farbror att en av de gamla bryr sig om historikern, och det är värt mer för honom än något du kunde ge.",
              effects: [
                { type: "flag", key: "boston.teresa-vet", value: true },
                { type: "flag", key: "boston.andreas-vet", value: true },
              ],
            },
          },
        },
        {
          id: "presence",
          label: "Låt Teresa lita på dig, mer än hon borde.",
          intent: "Göra henne till din, inte familjens, innan Jason hinner fram.",
          requires: [{ type: "trait", ref: "disciplines.presence", min: 1 }],
          roll: { pool: ["attributes.charisma", "disciplines.presence"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kriget",
              text: "Hon lägger ner pennan och ser på dig som om hon har känt dig hela livet. Hon kommer att skriva din version. Du vet inte om det är en gåva eller en stöld.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:trettio_ar-teresa-presence" },
              ],
            },
            failure: {
              next: "kriget",
              text: "Hon lägger ner pennan och ser på dig. Sedan skriver hon något i marginalen och stryker under det två gånger. Hon har märkt att du försökte, och det är det mest intressanta hon har skrivit på länge.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    kriget: {
      id: "kriget",
      present: ["Micky Patriarca"],
      text: "Kriget mellan Providence och North End börjar med en bomb i en bil och fortsätter med män som försvinner. Patriarcas brorson Micky, en tjugotvååring som boxas för pengar i ringen som en gång var Röda mattans, är den som familjens unga vampyrer vill ha. De tänker skicka hans kropp hem till Providence i bitar, och hans själ tänker de behålla. Han vet det inte. Han boxas i kväll.",
      choices: [
        {
          id: "micky",
          label: "Få Micky Patriarca ut ur staden innan matchen.",
          intent: "Ta ifrån familjen den de vill ha, och ge kriget ett slut som ingen räknar med.",
          roll: { pool: ["attributes.wits", "abilities.streetwise"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han tror att du är en polis, och sedan tror han att du är en präst. Det spelar ingen roll. Han sitter i en bil på väg till Providence när matchen skulle ha börjat, och familjens unga vampyrer väntar i omklädningsrummet på ingen. Kriget pågår ett år till, och sedan tar det slut av sig självt.",
              effects: [
                { type: "flag", key: "boston.trettio-ar", value: true },
                { type: "flag", key: "boston.micky", value: true },
                {
                  type: "affected",
                  person: "Micky Patriarca",
                  key: "boston.micky",
                  kind: "hjalp",
                  place: "north-end",
                  note: "Micky Patriarca kom hem levande till Providence, för att någon fick ut honom ur Boston före matchen.",
                },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Han slår dig nästan, och sedan springer han rakt i armarna på två unga män i dyra kostymer. Du hör aldrig mer om honom. Ett år senare tar kriget slut, och familjen vann.",
              effects: [
                { type: "flag", key: "boston.trettio-ar", value: true },
                { type: "legacy", key: "giovanni-4:sag-micky-tas" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "max",
          label: "Ring numret i Chelsea och tala med Max Lowell.",
          intent: "Låta Sabbat använda kriget mot familjen, och ha en bundsförvant när det blir dags.",
          requires: [SABBAT_IV],
          outcomes: {
            auto: {
              next: "END",
              text: "Max Lowell är en stadsgangrel, förvandlad 1948, med en sjömans tatueringar och en präst bakom sig i New York. Han vill ha Boston, och han ser kriget som en present. Han lovar att hans flock ska ta två av familjens unga innan våren. Han håller det. Familjen tror att det var Patriarca.",
              effects: [
                { type: "flag", key: "boston.trettio-ar", value: true },
                { type: "flag", key: "boston.max-kontakt", value: true },
                { type: "legacy", key: "giovanni-4:talade-med-max-lowell" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "lat",
          label: "Låt kriget ha sin gång, och se vem familjen offrar.",
          intent: "Lära dig hur familjen slåss nu, utan att visa dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Familjen offrar sina tjänare, inte sig själva. Det är alltid tjänarna som står i bilen när den sprängs. Efter ett år tar kriget slut, och Patriarca behåller Providence och familjen Boston.",
              effects: [
                { type: "flag", key: "boston.trettio-ar", value: true },
                { type: "legacy", key: "giovanni-4:sag-kriget-1959" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "ring",
          label: "Gå till matchen och se Micky boxas, och se vilka som väntar på honom.",
          intent: "Lära känna familjens unga vampyrer, och vara där om det blir för mycket.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Han vinner, och det är vackert. Familjens unga är två: en med sin farbrors ögon och en som ler mot publiken som en präst. Du följer dem när de följer Micky ut. De ser dig i gränden och stannar. Ingen av dem vill vara den första som drar. Micky går hem den kvällen, och de vet att det var för din skull.",
              effects: [
                { type: "flag", key: "boston.trettio-ar", value: true },
                { type: "flag", key: "boston.micky", value: true },
                { type: "legacy", key: "giovanni-4:stod-i-grand-for-micky" },
                {
                  type: "affected",
                  person: "Micky Patriarca",
                  key: "boston.micky",
                  kind: "hjalp",
                  place: "north-end",
                  note: "Micky Patriarca gick hem levande från matchen, för att en främling stod i gränden.",
                },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Han vinner, och sedan är han borta i folkmassan, och de två unga männen i dyra kostymer också. Du hittar dem inte i natt.",
              effects: [{ type: "flag", key: "boston.trettio-ar", value: true }, { type: "release" }],
            },
          },
        },
        {
          id: "kallaren",
          label:
            "Gå ner i källaren under begravningsbyrån, där Andreas har sagt att han vill visa dig något.",
          intent: "Se vad familjen gör med Providence män, och vad den vill att du ska göra.",
          outcomes: {
            auto: {
              next: "kallaren",
              text: "Hank öppnar en dörr bakom kistlagret. Trappan luktar formalin och någonting sötare.",
            },
          },
        },
      ],
    },
    kallaren: {
      id: "kallaren",
      present: ["Andreas Giovanni"],
      text: "På ett zinkbord under en lampa ligger en av Patriarcas män, naken, fastspänd med läderremmar. Han har fått behålla ansiktet. Resten har Andreas arbetat med i två nätter, med verktyg från en firma på Beacon Hill som syr åt honom på beställning. Mannen lever. Han vänder huvudet mot dig och försöker säga något. Andreas torkar händerna på en handduk och ser inte ut som en torterare. Han ser ut som en pojke som har tagit isär en klocka och blivit förvånad över hur mycket som finns inuti. ”Han har inte sagt något på hela tiden”, säger han, nästan stolt. ”Är du hungrig?”",
      choices: [
        {
          id: "dricka",
          label: "Drick, som han erbjuder.",
          intent: "Ta det som finns kvar av mannen, och låta Andreas se att du är en av dem.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han är varm och han smakar rädsla. Medan du dricker slutar han försöka säga något. Andreas ser på dig hela tiden, med huvudet på sned, och när du reser dig nickar han som en lärare. Nu vet han något om dig.",
              effects: [
                { type: "blood", amount: 4 },
                { type: "legacy", key: "giovanni-4:drack-i-andreas-kallare" },
                { type: "flag", key: "boston.trettio-ar", value: true },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "slut",
          label: "Bryt nacken på honom, snabbt, innan Andreas hinner säga något.",
          intent: "Ge mannen det enda som går att ge honom nu.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det går fort. Andreas står stilla en stund. Sedan skrattar han till och säger att du har förstört två nätters arbete, och att han kommer att minnas det. Han låter dig gå. Han låter dig alltid gå.",
              effects: [
                { type: "legacy", key: "giovanni-4:gav-fangen-doden" },
                { type: "flag", key: "boston.trettio-ar", value: true },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga mannen själv vad han vill att du ska göra, och lyssna.",
          intent: "Låta honom vara en människa en sista gång, inte en sak på ett bord.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Han säger ett namn, en gata i Providence och ordet ”mamma”. Du lovar honom. Andreas lyssnar och säger ingenting, och när du har gått skickar han kroppen hem till adressen, hel och tvättad. Det är det närmaste nåd han kan, och han gör det för att se vad du gör sedan.",
              effects: [
                { type: "legacy", key: "giovanni-4:lyssnade-pa-fangen" },
                { type: "flag", key: "boston.trettio-ar", value: true },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Han kan inte prata längre. Han försöker, och det som kommer är bara luft. Andreas lägger en hand på din axel och säger att han förstår. Han förstår ingenting.",
              effects: [{ type: "flag", key: "boston.trettio-ar", value: true }, { type: "release" }],
            },
          },
        },
      ],
    },
  },
};

export const HAMNEN: Story = {
  id: "hamnen",
  version: 1,
  era: "1929",
  locked: true,
  title: "Lådan från Alexandria",
  teaser: "En båt från Egypten lägger till i East Boston. Lådan i lastrummet är adresserad till dig.",
  type: "personal",
  register: "street",
  area: "boston",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.trettio-ar" },
    { type: "flag", key: "boston.akt2", value: false },
  ],
  entry: "kajen",
  nodes: {
    kajen: {
      id: "kajen",
      present: ["Nora Ferraro", "Hank Rothenstein"],
      text: "Ångaren Ibis från Alexandria lägger till vid pir 7 strax efter midnatt. I lastrummet står en låda av cederträ, märkt med en adress du känner igen: till Isaks barn, Boston. En Malkavian i Kairo har skickat den, står det i fraktsedeln, efter en dröm om att den måste finnas i den nya världen. I lådan ligger två stentavlor. Det är Sargonfragmentet, och det som står under det. Familjens tjänare står redan på kajen med en lastbil och en tulltjänsteman som har fått betalt.",
      variants: [
        {
          when: [TAVLAN_HOS_DIG],
          text: "Ångaren Ibis från Alexandria lägger till vid pir 7 strax efter midnatt. I lastrummet står en låda av cederträ med din egen adress i New York överstruken och en ny skriven över: till Isaks barn, Boston. Tjänaren som försvann ur ditt valv sålde tavlan i Kairo, och en Malkavian köpte den efter en dröm om att den måste finnas i den nya världen. Nu kommer den tillbaka till dig, eller till den som når den först. Familjens tjänare står redan på kajen med en lastbil och en tulltjänsteman som har fått betalt.",
        },
        {
          when: [TAVLAN_KROSSAD],
          text: "Ångaren Ibis från Alexandria lägger till vid pir 7 strax efter midnatt. I lastrummet står en låda av cederträ märkt: till Isaks barn, Boston. I lådan ligger inte stenen, den är grus i en grav i Egypten. Där ligger avskriften: Rossellinis kopists bok, i kalvskinn, med varje tecken från tavlan. En Malkavian i Kairo köpte den och skickade den hit efter en dröm. Familjens tjänare står redan på kajen med en lastbil och en tulltjänsteman som har fått betalt.",
        },
        {
          when: [TAVLAN_SETITERNA],
          text: "Ångaren Ibis från Alexandria lägger till vid pir 7 strax efter midnatt. I lastrummet står en låda av cederträ märkt: till Isaks barn, Boston. Setiternas präster sålde tavlan till en Malkavian, och han skickade den hit efter en dröm om att den måste finnas i den nya världen. Alexei skulle inte tycka om det. Familjens tjänare står redan på kajen med en lastbil och en tulltjänsteman som har fått betalt.",
        },
      ],
      notices: [
        {
          when: [NORA_GHOUL],
          text: "En av tjänarna på kajen är Nora. Hon har en skrivbräda och räknar lådorna, och hon har sett dig. Hon räknar vidare.",
        },
        {
          when: [{ type: "flag", key: "boston.jason-avtal" }],
          text: "Jason Milliner höll sitt ord om båten. Han står inte på kajen. Han står i ett fönster i lagerhuset mittemot och ser vem som kommer.",
        },
        {
          when: [{ type: "flag", key: "boston.teresa-vet" }],
          text: "Längre bort på kajen står en kvinna med glasögon och en kamera, gömd bakom en kran. Teresa Powers skriver fortfarande sin bok.",
        },
      ],
      choices: [
        {
          id: "ta",
          label: "Ta lådan innan lastbilen kör.",
          intent: "Få tavlan i dina händer, och visa familjens tjänare vad en av de gamla är.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: "efter",
              text: "Det tar mindre än en minut. Tulltjänstemannen springer, och familjens tjänare ligger på kajen och undrar vad som hände. Lådan är tung som en kista. Du bär den ensam.",
              effects: [
                { type: "flag", key: "boston.tavlan-din", value: true },
                { type: "legacy", key: "giovanni-4:tog-tavlan-i-hamnen" },
              ],
            },
            failure: {
              next: "efter",
              text: "Det är fler av dem än du såg, och en av dem har ett hagelgevär laddat med något som bränner. Lastbilen kör med lådan. Du står kvar på kajen med hål i rocken.",
              effects: [
                { type: "flag", key: "boston.tavlan-familjen", value: true },
                { type: "blood", amount: -2 },
              ],
            },
          },
        },
        {
          id: "nora",
          label: "Gå fram till Nora och be henne skriva fel siffra på sin skrivbräda.",
          intent: "Låta henne ge dig lådan, och lägga hennes liv i dina händer.",
          requires: [NORA_GHOUL],
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "efter",
              text: "Hon ser på dig länge. Sedan skriver hon: elva lådor, inte tolv. Den tolfte står kvar i lastrummet när lastbilen kör, och den är din. Nora går med de andra. Hon ser sig inte om. Om Andreas räknar själv någon gång är hon död.",
              effects: [
                { type: "flag", key: "boston.tavlan-din", value: true },
                { type: "flag", key: "boston.nora-riskerade", value: true },
                { type: "legacy", key: "giovanni-4:nora-gav-dig-tavlan" },
              ],
            },
            failure: {
              next: "efter",
              text: "Hon skakar på huvudet, nästan omärkligt, och räknar tolv. Lastbilen kör. Senare samma natt hör du att hon gick direkt till Andreas och berättade att du var där. Hon vet inte själv varför hon gjorde det.",
              effects: [
                { type: "flag", key: "boston.tavlan-familjen", value: true },
                { type: "flag", key: "boston.andreas-vet", value: true },
              ],
            },
          },
        },
        {
          id: "marianna",
          label: "Skicka bud till Marianna. Hon har jagat det här i fem hundra år.",
          intent: "Låta den som har störst rätt till det avgöra vad som händer med det.",
          outcomes: {
            auto: {
              next: "efter",
              text: "Hon kommer innan lastbilen har startat, ingen ser henne komma. Två tjänare faller och de andra springer. Hon står med lådan i famnen och ser på dig över kajen. Hon säger inte tack. Hon säger att det här är det sista, och att hon är trött. Sedan är hon borta med den.",
              effects: [
                { type: "flag", key: "boston.tavlan-marianna", value: true },
                { type: "legacy", key: "giovanni-4:gav-marianna-tavlan" },
              ],
            },
          },
        },
        {
          id: "folj",
          label: "Låt familjen ta den, och följ lastbilen.",
          intent: "Veta var familjen förvarar tavlan, så att du kan välja tid och plats själv.",
          roll: { pool: ["attributes.wits", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "efter",
              text: "Lastbilen kör inte till North End. Den kör till Milliners bank på State Street och lastar av vid en port på baksidan. Lådan bärs ner i ett valv tre våningar under gatan. Du vet nu var den är. Det vet ingen annan utanför familjen.",
              effects: [
                { type: "flag", key: "boston.tavlan-familjen", value: true },
                { type: "flag", key: "boston.vet-om-valvet", value: true },
                { type: "legacy", key: "giovanni-4:folde-tavlan-till-banken" },
              ],
            },
            failure: {
              next: "efter",
              text: "Du tappar bort lastbilen vid Haymarket, i en trafikstockning som ingen kunde ha planerat. Eller som någon planerade.",
              effects: [{ type: "flag", key: "boston.tavlan-familjen", value: true }],
            },
          },
        },
        {
          id: "auspex",
          label: "Läs lådan med händerna, som du läser människor.",
          intent: "Veta vem som har haft den sedan Alexandria, innan du väljer vad du gör.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "disciplines.auspex"], difficulty: 7 },
          outcomes: {
            success: {
              next: "efter",
              text: "Cederträt minns. Rosauras handskar, en tullare i Neapel, ett skepp som läckte, och sist Andreas, som lade handen på locket och inte öppnade det. Det är originalet.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:hamnen-kajen-auspex" },
              ],
            },
            failure: {
              next: "efter",
              text: "Cederträt minns för mycket: havet, en man som dog i lastrummet, och något under locket som vänder sig mot din hand. Du drar den till dig. Hank ser att du gjorde det.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
      ],
    },
    efter: {
      id: "efter",
      present: ["Andreas Giovanni", "Jason Milliner"],
      text: "En vecka senare förvandlas Jason Milliner, i en ceremoni i Milliners hus i Brookline, och två av familjens tjänare samma natt i S:t Leonard. Kriget med Providence tar slut. Familjen sitter säkrare än någonsin. Men alla i staden som räknar sådant vet nu att några av de gamla har kommit till Boston för att stanna, och att de tycker illa om familjen Giovanni.",
      variants: [
        {
          when: [{ type: "flag", key: "boston.tavlan-din" }],
          text: "En vecka senare förvandlas Jason Milliner, i en ceremoni i Milliners hus i Brookline. Kriget med Providence tar slut. Andreas Giovanni har inte sagt ett ord om lådan, och det är det mest skrämmande med honom. Tavlan ligger i ditt rum, i sin låda av cederträ. Den väger lika mycket som en människa. Du har inte läst den.",
        },
        {
          when: [{ type: "flag", key: "boston.tavlan-marianna" }],
          text: "En vecka senare förvandlas Jason Milliner, i en ceremoni i Milliners hus i Brookline. Kriget med Providence tar slut. Familjen letar efter Marianna i varje källare i North End, och hittar henne inte. Hon skickar dig ett kort utan avsändare: Den ligger där ingen av dem kan gå. Det är det sista du hör från henne på länge.",
        },
      ],
      choices: [
        {
          id: "las",
          label: "Läs tavlan.",
          intent: "Veta vad Anexhexeton är, vad det än kostar.",
          requires: [{ type: "flag", key: "boston.tavlan-din" }],
          roll: { pool: ["attributes.intelligence", "abilities.occult"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Det tar dig en vinter. Det är inte en bok om att dricka Gud. Det är en bok om att Gud redan har druckits, en gång, av den första, och att det som är kvar av honom är det de döda ser när de ser ljuset. Du förstår varför Cappadocius ville ha den. Du förstår varför Marianna ville krossa den. Du sover inte på en månad.",
              effects: [
                { type: "flag", key: "boston.akt2", value: true },
                { type: "flag", key: "boston.laste-tavlan", value: true },
                { type: "legacy", key: "giovanni-4:laste-anexhexeton" },
                { type: "willpower", amount: -1 },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Tecknen glider undan när du ser på dem, som fiskar i mörkt vatten. Efter en vinter har du läst en enda mening, och den handlar om dig. Du lägger tillbaka locket.",
              effects: [
                { type: "flag", key: "boston.akt2", value: true },
                { type: "willpower", amount: -1 },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "gomma",
          label: "Gräv ner lådan där ingen ande kan hitta den.",
          intent: "Hålla den borta från alla, dig själv också.",
          requires: [{ type: "flag", key: "boston.tavlan-din" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Det finns en lada två timmar från staden där inga andar vill gå, för under den öppnar sig deras värld som ett hål. Du gräver ner lådan under golvet. Ingen nekromantiker kommer att höra den där.",
              effects: [
                { type: "flag", key: "boston.akt2", value: true },
                { type: "flag", key: "boston.tavlan-i-ladan", value: true },
                { type: "legacy", key: "giovanni-4:gomde-tavlan-i-ladan" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "prinsen",
          label: "Gå till prinsen och kräv att familjen lämnar ut det som var adresserat till dig.",
          intent: "Använda Camarillans lag mot familjen, och se hur långt prinsen vågar gå.",
          requires: [
            { type: "flag", key: "boston.tavlan-din", value: false },
            { type: "flag", key: "boston.tavlan-marianna", value: false },
          ],
          roll: { pool: ["attributes.charisma", "abilities.politics"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Quentin King kallar Andreas till Beacon Hill, och Andreas kommer, med ett leende och en advokat. Han lämnar inte ut lådan, men han lovar inför prinsen att den inte ska öppnas förrän de gamla har fått se den. Det är mer än någon har fått av familjen på hundra år.",
              effects: [
                { type: "flag", key: "boston.akt2", value: true },
                { type: "flag", key: "boston.andreas-lovade-prinsen", value: true },
                { type: "legacy", key: "giovanni-4:prinsen-tvingade-andreas" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Prinsen lyssnar, och hans riddare lyssnar, och sedan säger han att Camarillans lag inte gäller lådor från Egypten. Andreas skickar dig blommor nästa dag.",
              effects: [{ type: "flag", key: "boston.akt2", value: true }, { type: "release" }],
            },
          },
        },
        {
          id: "lejd",
          label: "Gå till prinsen och be om lejd för Marianna, så att familjen inte kan jaga henne öppet.",
          intent: "Skydda den som har lådan nu, i stället för att kräva den själv.",
          requires: [{ type: "flag", key: "boston.tavlan-marianna" }],
          roll: { pool: ["attributes.charisma", "abilities.politics"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Quentin King ger lejd åt en dam han aldrig har sett, för att en riddare har bett honom. Familjen får inte jaga henne i hans stad. De kommer att göra det ändå, men inte öppet, och inte med hans riddare som vittnen.",
              effects: [
                { type: "flag", key: "boston.akt2", value: true },
                { type: "flag", key: "boston.marianna-lejd", value: true },
                { type: "legacy", key: "giovanni-4:lejd-for-marianna" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Prinsen säger att han inte ger lejd åt någon som inte har presenterat sig. Marianna kommer aldrig att presentera sig. Ni vet det båda.",
              effects: [{ type: "flag", key: "boston.akt2", value: true }, { type: "release" }],
            },
          },
        },
        {
          id: "vanta",
          label: "Vänta. De gamla har tid, och familjen har mer att förlora.",
          intent: "Inte röra något förrän du vet var allt står.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du köper ett hus på Beacon Hill under ett annat namn och låter staden vänja sig vid att du finns. Familjen gör samma sak med dig. Det är så de gamla krigar: med tålamod, tills någon gör ett misstag.",
              effects: [
                { type: "flag", key: "boston.akt2", value: true },
                { type: "legacy", key: "giovanni-4:stannade-i-boston" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "marianna",
          label: "Följ Mariannas kort, och fråga henne vart hon tog den.",
          intent: "Veta att den är säker, och att hon är det.",
          requires: [{ type: "flag", key: "boston.tavlan-marianna" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Du hittar henne inte, men hon hittar dig, en natt på Boston Common. Hon har grävt ner den i en lada där andarna inte kan gå, säger hon. Hon vill inte att du ska veta mer. Hon ser äldre ut än du minns, fast det är omöjligt.",
              effects: [
                { type: "flag", key: "boston.akt2", value: true },
                { type: "flag", key: "boston.tavlan-i-ladan", value: true },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
