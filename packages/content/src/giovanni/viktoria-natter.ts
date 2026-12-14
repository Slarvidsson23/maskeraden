/**
 * Giovannikrönikan, del III: nätterna mellan huvudscenerna (en modigare krönika, 14 december). Hemkomsten efter
 * tvåhundra år, nätterna i London 1848 och nätterna i Egypten 1882.
 *
 * Rollen är en äldste nu. Det modiga här är att låta henne vara mäktig och göra mäktiga varelsers synder: binda en
 * död själ, köpa en författare, delta i en blodig rit. Texten är ny, nära bokens personer och platser.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { nightStory } from "./natter.ts";

const R = (key: string) => ({ type: "flag" as const, key: `viktoria.rykte.${key}`, value: true });

export const TVAHUNDRA_AR: Story = nightStory("hemkomsten", {
  id: "tvahundra-ar",
  version: 1,
  era: "1848",
  title: "Tvåhundra år",
  teaser: "Innan London: tre nätter du aldrig har berättat om.",
  type: "personal",
  register: "private",
  area: "london",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "sekten",
  nodes: {
    sekten: {
      id: "sekten",
      text: "Tvåhundra år går inte. De rinner, som blod ur ett sår som aldrig riktigt läker, och det mesta av dem minns du inte. Men tre nätter minns du. Den första var natten du valde sida, någon gång när Europa brann igen och de unga vampyrerna kastade av sig sina äldste som ett ok. Du minns att det regnade. Du minns varför du valde som du valde.",
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-2:forvandlade-roderigo" }],
          text: "Roderigo skriver aldrig. Men varje år på samma natt i april står det en häst sadlad utanför ditt hus, och ingen vet vem som har ställt den där.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:slappte-theophana" }],
          text: "Lady Theophana har skickat dig vissna blommor tre gånger på två sekler, utan kort. Den senaste buketten kom förra månaden, till London.",
        },
      ],
      choices: [
        {
          id: "frihet",
          label: "Du valde för att ingen äldste någonsin skulle äga dig igen.",
          intent: "Minnas friheten som skälet.",
          outcomes: {
            auto: { next: "barnet", effects: [{ type: "legacy", key: "giovanni-3:minne:valde-friheten" }] },
          },
        },
        {
          id: "ordning",
          label: "Du valde för att du hade sett vad som händer när ingen håller ordning.",
          intent: "Minnas ordningen som skälet.",
          outcomes: {
            auto: { next: "barnet", effects: [{ type: "legacy", key: "giovanni-3:minne:valde-ordningen" }] },
          },
        },
        {
          id: "hamnd",
          label: "Du valde den sida som stod längst från Giovanni. Mer än så var det inte.",
          intent: "Minnas hämnden som skälet.",
          outcomes: {
            auto: { next: "barnet", effects: [{ type: "legacy", key: "giovanni-3:minne:valde-hamnden" }] },
          },
        },
      ],
    },
    barnet: {
      id: "barnet",
      text: "Den andra natten var natten då någon kom in i ditt liv för att stanna, eller gick ut ur det för alltid. Det var i en stad du sedan aldrig har återvänt till. Det fanns blod, och det fanns ett beslut som var ditt.",
      choices: [
        {
          id: "skapade",
          label: "Du gav någon ditt blod och din död. Hen lever fortfarande, någonstans.",
          intent: "Ha ett avkomma som minns dig.",
          outcomes: {
            auto: {
              next: "tystnaden",
              text: "Hen hette något vanligt när hen levde. Nu heter hen något annat, och skriver till dig en gång om året utan avsändare. Du svarar aldrig. Du läser varje brev två gånger.",
              effects: [{ type: "legacy", key: "giovanni-3:minne:skapade-ett-barn" }],
            },
          },
        },
        {
          id: "forlorade",
          label: "Du förlorade den du älskade till solen, för att du kom en timme för sent.",
          intent: "Bära en sorg som är din egen.",
          outcomes: {
            auto: {
              next: "tystnaden",
              text: "Det var ett tak i Lissabon. Det var en morgon i maj. Det finns fortfarande en fläck på teglet som ingen regnskur har tagit bort, och du vet exakt hur den ser ut fast du aldrig gick tillbaka.",
              effects: [{ type: "legacy", key: "giovanni-3:minne:forlorade-nagon" }],
            },
          },
        },
      ],
    },
    tystnaden: {
      id: "tystnaden",
      text: "Den tredje natten har du aldrig berättat om, för någon. Den kommer tillbaka när du är hungrig. Den kommer tillbaka när du ser en viss sorts ljus genom ett fönster.",
      choices: [
        {
          id: "staden",
          label: "Den natten lät du en by brinna för att ingen skulle få veta vad du var.",
          intent: "Bära skulden för Maskeraden.",
          outcomes: {
            auto: {
              next: "END",
              text: "Fjorton hus. Du räknade dem från kullen. Prinsen tackade dig. Du har aldrig kunnat höra kyrkklockor sedan dess utan att räkna slagen.",
              effects: [{ type: "legacy", key: "giovanni-3:minne:byn-som-brann" }],
            },
          },
        },
        {
          id: "prasten",
          label: "Den natten drack du en präst medan han bad för dig.",
          intent: "Bära skulden för hungern.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han slutade inte be. Det är det du inte kan glömma. Han bad ända tills han inte kunde längre, och den sista bönen var för dig.",
              effects: [{ type: "legacy", key: "giovanni-3:minne:prasten" }],
            },
          },
        },
        {
          id: "vannen",
          label: "Den natten sålde du en vän till Giovanni för en bok du behövde.",
          intent: "Bära skulden för sveket.",
          outcomes: {
            auto: {
              next: "END",
              text: "Boken var värdelös. Vännen är fortfarande hos dem, i någon form, i någon källare i Venedig. Ibland drömmer du att hen ropar ditt namn genom ett golv.",
              effects: [{ type: "legacy", key: "giovanni-3:minne:salde-en-van" }],
            },
          },
        },
      ],
    },
  },
});

export const SKUGGRIKET: Story = nightStory("london48", {
  id: "skuggriket",
  version: 1,
  era: "1848",
  title: "Skuggriket",
  teaser: "Under Southwark finns en dörr som inte går till någon källare. Giovanni använder den varje natt.",
  type: "lore",
  register: "private",
  area: "london",
  place: "southwark",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "dorren",
  nodes: {
    dorren: {
      id: "dorren",
      text: "Gillespi går nerför bryggeriets källartrappa med en lykta och en bunt nycklar, och du följer efter honom längre än du borde. Där trappan slutar fortsätter den. Väggarna blir grå. Ljudet av Themsen försvinner, och i stället hör du något som liknar vind genom gräs, fast här finns inget gräs. Lyktan brinner med en låga som inte värmer. Du är inte i London längre. Du är i London som de döda ser det: samma gator, i aska, och fulla av folk som inte har gått vidare.",
      choices: [
        {
          id: "folja",
          label: "Följ Gillespi djupare in, så tyst du kan.",
          intent: "Se vad Giovanni gör här.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: { next: "skarvan" },
            failure: {
              next: "skarvan",
              text: "Han vänder sig om en gång, länge, med lyktan höjd. Han ser dig inte. Men något annat gör det, något som har väntat i askan i fyrahundra år på att just du skulle komma.",
            },
          },
        },
      ],
    },
    skarvan: {
      id: "skarvan",
      text: "Den står i en gränd som inte finns i det levande London, med kedjor om handlederna som leder bort i mörkret, mot ett hus med Giovannis vapen över dörren. Det är en av gästerna från bordet 1444. Ansiktet är suddigt som en målning i regn, men du vet vem det är. Den ser på dig och säger ditt namn, det gamla, det du hade innan.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:sista-dagen:anca" }],
          text: "Den står i en gränd som inte finns i det levande London, med kedjor om handlederna som leder bort mot ett hus med Giovannis vapen. Det är Anca. Hon dog gammal, i byn, med ditt namn på läpparna; Giovanni köpte hennes skugga av en präst som inte visste vad han sålde, för att de ville ha något du älskade. Hon har mjöl på underarmarna fortfarande. Hon ser på dig och frågar om du har kommit tillbaka nu.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:lovade-roderigo" }],
          text: "Den står i en gränd som inte finns i det levande London, med kedjor om handlederna som leder bort mot ett hus med Giovannis vapen. Det är Roderigo. Han dog en människas död, som du lovade honom, och de tog honom ändå, efteråt, för att han hade svikit dem. Han borstar en häst som inte finns. ”Herre”, säger han. ”De lät mig inte gå till Gud.”",
        },
      ],
      choices: [
        {
          id: "befria",
          label: "Bryt kedjorna. Det kostar dig, men låt den gå vidare.",
          intent: "Ge skärvan tillbaka det de tog.",
          roll: { pool: ["attributes.strength", "virtues.courage"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Kedjorna är gjorda av något som inte är järn, och de skär in i dina händer som om du vore den döda. Den sista länken brister. Skärvan blir ljusare, och sedan är den borta, uppåt eller bort eller in, och i Giovannis hus slocknar ett fönster. De kommer att veta att det var du.",
              effects: [
                { type: "willpower", amount: -2 },
                { type: "legacy", key: "giovanni-3:befriade-skarvan" },
                R("skuggriket"),
                {
                  type: "affected",
                  person: "Skärvan i askan",
                  key: "viktoria.skarvan",
                  kind: "hjalp",
                  place: "southwark",
                  note: "En själ från middagen 1444 slapp Giovannis kedjor och fick gå vidare.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Kedjorna håller. Du drar tills dina händer är grå som askan, och sedan kommer Gillespis lykta runt hörnet. Du hinner inte se om skärvan ser efter dig när du flyr.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-3:forsokte-befria-skarvan" },
              ],
            },
          },
        },
        {
          id: "binda",
          label: "Bryt kedjan till Giovannis hus, och lägg den runt din egen handled i stället.",
          intent: "Behålla den, för dig själv, och ha en tjänare bland de döda.",
          sin: { level: 5, act: "Band en död själ till sig själv." },
          outcomes: {
            auto: {
              next: "END",
              text: "Kedjan är kall och lätt och sitter som om den alltid har suttit där. Skärvan följer efter dig upp genom askan och in i det levande London, osynlig, en halv meter bakom din axel. Den kommer att vara där i alla år som kommer. Den kommer att se allt du gör.",
              effects: [
                { type: "legacy", key: "giovanni-3:skarvan-bunden" },
                {
                  type: "affected",
                  person: "Skärvan i askan",
                  key: "viktoria.skarvan",
                  kind: "skada",
                  place: "southwark",
                  note: "En själ från middagen 1444 fick en ny herre, den som hade suttit vid samma bord.",
                },
              ],
            },
          },
        },
        {
          id: "lamna",
          label: "Säg dess namn, en gång, och gå tillbaka uppför trappan.",
          intent: "Inte röra något där nere.",
          outcomes: {
            auto: {
              next: "END",
              text: "Den står kvar i gränden när du går. När du kommer upp i bryggeriet luktar dina kläder aska, och lukten går inte ur på en vecka.",
              effects: [{ type: "legacy", key: "giovanni-3:lamnade-skarvan" }],
            },
          },
        },
      ],
    },
  },
});

export const CLAUDIUS_ATERKOMST: Story = nightStory("london48", {
  id: "claudius-aterkomst",
  version: 1,
  era: "1848",
  title: "Claudius återkomst",
  teaser: "Ett kort med en dödskalle i guld. Claudius Giovanni bjuder dig på middag. Igen.",
  type: "personal",
  register: "private",
  area: "london",
  place: "isle-of-dogs",
  themes: ["violence", "compulsion"],
  hours: 0,
  cooldown: "once",
  entry: "bordet",
  nodes: {
    bordet: {
      id: "bordet",
      present: ["Claudius Giovanni"],
      text: "Bordet är dukat för två i ett hus på Isle of Dogs, med utsikt över varven där skeppen byggs i järn nu. Claudius är fetare än du minns honom, och yngre: fyra hundra år i fångenskap, och ändå ser han utvilad ut. Familjen löste ut honom för tjugo år sedan. Han har samma dödskalle om halsen. ”Jag har tänkt på dig”, säger han, och fyller ditt glas med något mörkt och varmt ur en karaff av kristall. ”Du var den bästa middagen jag aldrig fick äta.”",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:sida:konspiratorerna" }],
          text: "Bordet är dukat för två i ett hus på Isle of Dogs. Claudius reser sig när du kommer in och tar båda dina händer. ”Mitt barn”, säger han, fast du inte är hans. ”Mitt trofasta, lilla lamm. De lät mig ruttna i fyrahundra år för det vi försökte göra, och du var den enda som inte förrådde mig.” Han fyller ditt glas ur en karaff av kristall. Det som är i den är varmt.",
        },
      ],
      choices: [
        {
          id: "dricka",
          label: "Drick ur glaset. Du vet vad det är.",
          intent: "Visa att du inte är rädd för honom, eller för det du är.",
          sin: { level: 8, act: "Drack blod som tappats ur en tjänare för att serveras." },
          outcomes: {
            auto: {
              next: "erbjudandet",
              text: "Det är ungt och rädd och fortfarande varmt, och någonstans i huset sitter den som det kommer ifrån med ett förband om armen. Claudius ser på dig medan du dricker, som en kock ser på en gäst.",
              effects: [
                { type: "blood", amount: 2 },
                {
                  type: "affected",
                  person: "Claudius tjänsteflicka",
                  key: "viktoria.claudius-tjanare",
                  kind: "skada",
                  place: "isle-of-dogs",
                  note: "En tjänsteflicka i Claudius hus tappades på blod för att det skulle serveras i kristall.",
                },
              ],
            },
          },
        },
        {
          id: "stalla",
          label: "Ställ ned glaset orört.",
          intent: "Inte ta emot något från honom.",
          outcomes: { auto: { next: "erbjudandet" } },
        },
      ],
    },
    erbjudandet: {
      id: "erbjudandet",
      present: ["Claudius Giovanni"],
      text: "Han talar om fyrahundra år i ett torn i Frankrike, om solstrimman som gled över golvet varje dag, om råttblod. Han talar om det utan bitterhet, som om det hade hänt någon annan. Sedan lutar han sig fram. ”Familjen behöver vänner i London nu. Den här staden håller på att bli världens hjärta, och hjärtan går att köpa. Jag erbjuder dig fred. Inte vänskap; det vore en lögn. Fred. Du lämnar familjens angelägenheter ifred, och jag glömmer vad du gjorde i trädgården.”",
      choices: [
        {
          id: "fred",
          label: "Ta emot freden.",
          intent: "Slippa en fiende som har haft fyrahundra år att tänka.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han höjer glaset. Ni skålar, och det är en ed, för ni vet båda vad det kostar att bryta den. På vägen ut ser du tjänsteflickan i korridoren. Hon har förband om båda armarna. Hon niger.",
              effects: [{ type: "legacy", key: "giovanni-3:claudius-fred" }],
            },
          },
        },
        {
          id: "vagra",
          label: "Säg att du kommer att se honom brinna, och gå.",
          intent: "Göra fiendskapen öppen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han skrattar så att kristallen klirrar. ”Brinna”, säger han. ”Ja. Kanske. Men inte i det här seklet, mitt lamm, och inte i nästa.” Han kommer att minnas det här i hundrafemtio år, och han kommer att vara i Boston när du kommer dit.",
              effects: [{ type: "legacy", key: "giovanni-3:claudius-fiende" }],
            },
          },
        },
        {
          id: "flickan",
          label: "Begär tjänsteflickan som gåva, och ta henne med dig härifrån.",
          intent: "Ge henne ett liv utanför hans hus.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han höjer på ögonbrynen och sedan på axlarna. ”Ta henne. Jag har fler.” Hon heter Mary Kettle och är nitton år och har aldrig varit utanför Isle of Dogs. Du ger henne pengar och en biljett till Bristol, och hon gråter för att hon inte vet vad hon ska göra med frihet. Claudius kommer att tolka det som att ni har fred.",
              effects: [
                { type: "capital", amount: -1, note: "Mary Kettles resa till Bristol." },
                { type: "legacy", key: "giovanni-3:claudius-fred" },
                { type: "legacy", key: "giovanni-3:raddade-mary-kettle" },
                {
                  type: "affected",
                  person: "Claudius tjänsteflicka",
                  key: "viktoria.claudius-tjanare",
                  kind: "hjalp",
                  place: "isle-of-dogs",
                  note: "Mary Kettle fick lämna Claudius hus och en biljett till Bristol.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Nej”, säger han vänligt. ”Hon är min. Som du en gång var.” Han klappar dig på handen. Freden blir av ändå, för du vill inte att det ska kosta henne mer.",
              effects: [{ type: "legacy", key: "giovanni-3:claudius-fred" }],
            },
          },
        },
      ],
    },
  },
});

export const PJASEN: Story = nightStory("london48", {
  id: "pjasen",
  version: 1,
  era: "1848",
  title: "Pjäsen",
  teaser: "En penny-teater i Whitechapel spelar ett drama om en middag i Karpaterna. Någon vet.",
  type: "street",
  register: "street",
  area: "london",
  place: "rattslottet",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "salongen",
  nodes: {
    salongen: {
      id: "salongen",
      text: "Salongen är ett före detta stall med bänkar och tvåhundra åskådare som äter ostron och kastar skalen på scenen. Pjäsen heter Den blodiga nattvarden, och publiken skriker oknamn åt skådespelarna, men de tystnar när ridån går upp för tredje akten. Där står ett långbord med tretton herrar och damer i pappersmasker, och tolv gäster i fattiga kläder. En flicka i vit klänning ligger på ett silverfat av målad plåt. Det är fel i varje detalj, och det är rätt. Någon har varit där, eller talat med någon som varit där. På affischen står en författare: Ezra Holloway.",
      choices: [
        {
          id: "leta",
          label: "Gå bakom scenen och leta upp Ezra Holloway.",
          intent: "Ta reda på var han fått det ifrån.",
          outcomes: { auto: { next: "holloway" } },
        },
        {
          id: "lata",
          label: "Stanna och se slutet. Låt den spelas.",
          intent: "Det är bara en pjäs. Ingen tror på pjäser.",
          outcomes: {
            auto: {
              next: "END",
              text: "I slutet reser sig flickan från fatet och förlåter dem allihop, och publiken gråter och kastar pennies. Det hände inte så. Men när du går ut hör du två unga män diskutera om sådant kan finnas, och en av dem säger att hans farfar berättade om just en sådan middag.",
              effects: [R("pjasen"), { type: "legacy", key: "giovanni-3:lat-pjasen-spelas" }],
            },
          },
        },
      ],
    },
    holloway: {
      id: "holloway",
      present: ["Ezra Holloway"],
      text: "Han sitter i en garderob som luktar lampolja och svett och räknar kvällens intäkter. Han är fyrtio, har bläck på fingrarna och lunginflammation i rösten. När du frågar var han fått sin historia ser han på dig länge och säger: ”Av en gammal kvinna på Paddy's Goose för tio år sedan, för en kanna gin. Hon sa att hon hade varit kokerska på det där slottet. Hon sa att jag skulle få det fel, och att det var bäst så.” Han hostar. ”Varför? Var ni också där?”",
      choices: [
        {
          id: "kopa",
          label: "Köp rättigheterna, och alla manus, och be honom skriva något annat.",
          intent: "Tysta pjäsen utan att tysta honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han tar pengarna och manusen med en blandning av lättnad och sorg. ”Det var det bästa jag skrivit”, säger han. Tre veckor senare har han en ny pjäs om en sjökapten och en sjöjungfru. Den går bra. Han dör av lungorna två år senare, och du betalar hans begravning utan att veta riktigt varför.",
              effects: [
                { type: "capital", amount: -2, note: "Ezra Holloways manus." },
                { type: "legacy", key: "giovanni-3:kopte-pjasen" },
                {
                  type: "affected",
                  person: "Ezra Holloway",
                  key: "viktoria.holloway",
                  kind: "hjalp",
                  place: "rattslottet",
                  note: "Ezra Holloway sålde sin bästa pjäs för pengar nog att skriva nästa.",
                },
              ],
            },
          },
        },
        {
          id: "tysta",
          label: "Stäng dörren bakom dig.",
          intent: "Göra det Maskeraden kräver, på det säkraste sättet.",
          sin: { level: 3, act: "Mördade en författare för Maskeradens skull." },
          outcomes: {
            auto: {
              next: "END",
              text: "Det tar inte lång tid. Han hostar en sista gång, mot din hand. Du bränner manusen i hans egen lampa och lämnar honom vid bordet med pengarna, så att det ska se ut som ett rån. Teatern spelar en annan pjäs nästa vecka. Ingen undrar länge över en fattig författare i Whitechapel.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "legacy", key: "giovanni-3:tystade-holloway" },
                {
                  type: "affected",
                  person: "Ezra Holloway",
                  key: "viktoria.holloway",
                  kind: "skada",
                  place: "rattslottet",
                  note: "Ezra Holloway hittades död i teaterns garderob, och hans manus var brända.",
                },
              ],
            },
          },
        },
        {
          id: "forvandla",
          label: "Berätta sanningen för honom. Hela. Och erbjud honom evigheten att skriva den i.",
          intent: "Göra honom till din, och hans pjäs till ett vapen du styr.",
          sin: { level: 7, act: "Förvandlade en döende man utan prinsens tillstånd." },
          outcomes: {
            auto: {
              next: "END",
              text: "Han lyssnar med öppen mun. När du är klar skrattar han, hostar, och skrattar igen. ”Ja”, säger han. ”Herregud, ja.” Hans lungor slutar värka den natten och börjar aldrig igen. Prinsen kommer att få veta. Men Ezra Holloway kommer att skriva i hundra år, och allt han skriver kommer att vara sant och ingen kommer att tro det.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "legacy", key: "giovanni-3:forvandlade-holloway" },
                R("holloway"),
                {
                  type: "affected",
                  person: "Ezra Holloway",
                  key: "viktoria.holloway",
                  kind: "mote",
                  place: "rattslottet",
                  note: "Ezra Holloway valde evigheten för att få skriva klart.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const BIKTEN_I_SACRED_HEART: Story = nightStory("london48", {
  id: "bikten-i-sacred-heart",
  version: 1,
  era: "1848",
  title: "Bikten",
  teaser: "Fader Coughlin i Sacred Heart håller biktstolen öppen om nätterna. Han vet vad du är.",
  type: "personal",
  register: "private",
  area: "london",
  place: "sacred-heart",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "kyrkan",
  nodes: {
    kyrkan: {
      id: "kyrkan",
      present: ["Fader Coughlin"],
      text: "Vår Fru av det heliga hjärtat ligger i Wandsworth, under en kupol som är för stor för kvarteret, och tron sitter i stenarna som ett tryck mot huden. Fader Coughlin sitter i biktstolen fast klockan är tre på natten; han har inte kunnat sova sedan fader Marcus dog, säger han, och han har slutat försöka. Genom gallret ser du bara hans profil och hans händer runt ett radband av olivträ. ”Jag har väntat på er”, säger han. ”Inte just er. Någon av er. Min företrädare hade ett efternamn som jag inte förstod förrän efter begravningen.” Luften i kyrkan trycker mot dig som vatten.",
      choices: [
        {
          id: "bikta",
          label: "Bikta det du aldrig har berättat för någon.",
          intent: "Lägga ifrån dig något, en gång på fyrahundra år.",
          roll: { pool: ["virtues.conscience"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du talar i en timme. Han avbryter aldrig. När du är klar säger han att han inte kan ge dig absolution, för han vet inte vad du är inför Gud. Men han säger att han har hört dig, och att det räknas för något. Du går ut i dimman lättare än du kom. Det håller i flera veckor.",
              effects: [
                { type: "willpower", amount: 2 },
                { type: "legacy", key: "giovanni-3:biktade-sig-for-coughlin" },
                {
                  type: "affected",
                  person: "Fader Coughlin",
                  key: "viktoria.coughlin",
                  kind: "mote",
                  place: "sacred-heart",
                  note: "Fader Coughlin tog emot en bikt från något som inte var människa, och bad för det.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Orden fastnar. Varje gång du försöker säga det värsta blir tystnaden längre, och till slut säger han milt att Gud har tålamod och att du kan komma tillbaka. Du kommer inte att göra det.",
            },
          },
        },
        {
          id: "varna",
          label: "Varna honom: Dunsirns folk köper kroppar från hans fattigaste församlingsbor.",
          intent: "Skydda hans folk från Giovanni.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han blir tyst. Sedan reser han sig och går ut ur biktstolen, en stor man med böjda axlar, och ser dig i ansiktet för första gången. ”Tack”, säger han. Följande vecka står det två hamnarbetare med påkar vid varje begravning i Sacred Heart, och Dunsirns män får gå tomhänta därifrån.",
              effects: [
                { type: "legacy", key: "giovanni-3:varnade-coughlin" },
                {
                  type: "affected",
                  person: "Fader Coughlin",
                  key: "viktoria.coughlin",
                  kind: "hjalp",
                  place: "sacred-heart",
                  note: "Fader Coughlin fick veta vem som köpte hans församlings döda, och satte vakter vid gravarna.",
                },
              ],
            },
          },
        },
        {
          id: "hota",
          label: "Säg åt honom att glömma att han har sett dig, annars kommer hans kyrka att brinna.",
          intent: "Inte lämna en präst som vet.",
          sin: { level: 8, act: "Hotade en präst med att bränna hans kyrka." },
          outcomes: {
            auto: {
              next: "END",
              text: "Han ser på dig genom gallret, och han är inte rädd, och det gör ont att se på honom. ”Bränn den då”, säger han. ”Gud bor inte i gips.” Du går därifrån. Kyrkan brinner inte. Men han har ditt ansikte nu, och han har vänner i Rom.",
              effects: [
                { type: "legacy", key: "giovanni-3:hotade-coughlin" },
                R("coughlin"),
                {
                  type: "affected",
                  person: "Fader Coughlin",
                  key: "viktoria.coughlin",
                  kind: "skada",
                  place: "sacred-heart",
                  note: "Fader Coughlin blev hotad med elden mitt i bikten, och skrev ett brev till Rom.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const FEST_FOR_SPOKEN: Story = nightStory("london48", {
  id: "en-fest-for-spoken",
  version: 1,
  era: "1848",
  title: "En fest för spöken",
  teaser: "Giovanni håller en fest. Hälften av gästerna har varit döda i hundra år.",
  type: "lore",
  register: "court",
  area: "london",
  place: "woolwich",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "salen",
  nodes: {
    salen: {
      id: "salen",
      present: ["Lucretia Giovanni"],
      text: "Lucretia Giovanni har hyrt en danssal i Woolwich och dukat för fyrtio. Hälften av stolarna är tomma, men bara för den som inte ser. Med Auspex, eller med ett minne av Maelströmmen i blodet, ser du dem: kvinnor i krinolin som dog av kolera, en matros utan ansikte, ett par som dansar i kläder från drottning Annas tid. De dricker inte. De lyssnar. Lucretia går mellan borden och talar till dem som man talar till gäster man har köpt.",
      choices: [
        {
          id: "lyssna",
          label: "Sätt dig vid ett av de tomma borden och lyssna på gästerna som inte syns.",
          intent: "Höra det de levande inte vet.",
          roll: { pool: ["attributes.perception", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "En gammal man i peruk berättar, utan att du frågar, att han var kammartjänare hos lord Camden, och att hans herre inte är död utan sover, under en kyrka, med en karta i händerna. Han säger att kartan visar vägen till en grav i Egypten där någon ligger som var död innan Kristus väckte honom. Sedan ser han på dig och frågar om du vet var hans fru är.",
              effects: [{ type: "legacy", key: "giovanni-3:hordes-om-camdens-karta" }],
            },
            failure: {
              next: "END",
              text: "Det är som att lyssna på ett rum fullt av folk genom en vägg. Du hör tonen men inte orden. Någon gråter. Någon skrattar. Lucretia ser på dig hela kvällen.",
            },
          },
        },
        {
          id: "ange",
          label: "Gå därifrån och berätta för prinsen vad Giovanni gör med Londons avlidna.",
          intent: "Få Camarillan att ingripa.",
          outcomes: {
            auto: {
              next: "END",
              text: "Prinsen lyssnar och tackar dig och gör ingenting. Löftet från 1528 håller ännu: Giovanni håller sig utanför och Camarillan låtsas att de döda inte finns. Men Lucretia får veta att du var där. Hon skickar dig en svart ros, utan kort.",
              effects: [
                { type: "legacy", key: "giovanni-3:angav-festen" },
                { type: "legacy", key: "giovanni-3:lucretia-minns-dig" },
              ],
            },
          },
        },
        {
          id: "ta",
          label: "Bjud upp den dansande kvinnan i grön sidenklänning, och led henne ut genom dörren.",
          intent: "Stjäla en av deras gäster.",
          sin: { level: 7, act: "Stal en död själ ur Giovannis sällskap." },
          roll: { pool: ["attributes.charisma", "abilities.performance"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              sin: { level: 7, act: "Stal en död själ ur Giovannis sällskap." },
              text: "Hon dansar med dig ut på terrassen, och vidare, och när du stänger grinden bakom er står hon kvar bredvid dig i dimman, osynlig för alla andra. Hon heter Henrietta. Hon vet inte att hon är död. Hon kommer att fråga efter musiken i hundra år.",
              effects: [
                { type: "legacy", key: "giovanni-3:stal-en-dansare" },
                { type: "legacy", key: "giovanni-3:lucretia-minns-dig" },
                {
                  type: "affected",
                  person: "Henrietta i grönt siden",
                  key: "viktoria.henrietta",
                  kind: "mote",
                  place: "woolwich",
                  note: "En död kvinna i grönt siden fick lämna Lucretias fest, men inte sin dans.",
                },
              ],
            },
            failure: {
              next: "END",
              sin: null,
              text: "Hon följer dig till dörren, och där stannar hon. Det finns en kedja om hennes fotled som du inte såg. Lucretia applåderar.",
              effects: [{ type: "legacy", key: "giovanni-3:lucretia-minns-dig" }],
            },
          },
        },
      ],
    },
  },
});

export const IMPETIGO: Story = nightStory("egypten", {
  id: "impetigo",
  version: 1,
  era: "1848",
  title: "Impetigo",
  teaser: "Hamnkvarteret i Kairo, där allt går att köpa, också vägen till Luxor.",
  type: "street",
  register: "street",
  area: "egypten",
  place: "kairo",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "hamnen",
  nodes: {
    hamnen: {
      id: "hamnen",
      text: "De kallar kvarteret Impetigo, efter sjukdomen, för att det sprider sig. Smala gränder, rök från vattenpipor, engelska soldater som köper hasch och egyptiska pojkar som säljer det. Hettan sitter kvar i murarna långt efter solnedgången. Mukhtar Bey, den klanlösa prinsen, styr här, och hans män står i varje gathörn med vita turbaner och blanka ögon. Du behöver papper för att resa söderut. Den engelska tjänstemannen som skriver dem, mr Ashby, sitter i ett tehus vid vattnet och väntar på något.",
      notices: [
        {
          when: [{ type: "count", prefix: "viktoria.rykte.", min: 2 }],
          text: "Ryktet om dig har seglat före dig från London. En av Mukhtar Beys män hälsar dig vid namn innan du har sagt det.",
        },
      ],
      choices: [
        {
          id: "muta",
          label: "Betala mr Ashby det han vill ha, med guld.",
          intent: "Köpa vägen till Luxor.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han väger guldet i handen som någon som har gjort det förut. Papperen är klara på en timme, med en stämpel som ser ut att vara äkta. Han säger att han hoppas att ni har trevligt i Övre Egypten, och han menar ingenting med det.",
              effects: [
                { type: "capital", amount: -2, note: "Mr Ashbys papper." },
                { type: "legacy", key: "giovanni-3:papper-fran-ashby" },
              ],
            },
          },
        },
        {
          id: "bey",
          label: "Gå till Mukhtar Bey och be om hans skydd i stället.",
          intent: "Ha en vampyr i Kairo som står i skuld till dig, eller du till honom.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han tar emot dig på ett tak, under stjärnor som ser närmare ut än i London. Han är ung, kanske hundra år, och han vet exakt hur gammal du är. Han ger dig en ring med sitt sigill och säger att den öppnar varje dörr mellan här och Aswan. Han säger inte vad han vill ha för den. Han kommer att be om det en dag.",
              effects: [{ type: "legacy", key: "giovanni-3:skuld-till-mukhtar-bey" }],
            },
            failure: {
              next: "END",
              text: "Han låter dig vänta på taket hela natten och tar inte emot dig. Budskapet är tydligt. Du får köpa papperen av engelsmannen ändå, till dubbelt pris.",
              effects: [{ type: "capital", amount: -3, note: "Papperen till dubbelt pris." }],
            },
          },
        },
        {
          id: "ashby",
          label: "Följ mr Ashby hem, och ta papperen och det du behöver av honom på vägen.",
          intent: "Få det du behöver utan att betala.",
          sin: { level: 7, act: "Rånade och drack av en tjänsteman i Kairo." },
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              sin: { level: 7, act: "Rånade och drack av en tjänsteman i Kairo." },
              text: "Han vaknar i en gränd med stämpeln borta och en sorg i blodet som han inte kan förklara. Han kommer att skylla på haschet. Mukhtar Beys män såg allt, och berättade det för sin herre innan solen gick upp.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "legacy", key: "giovanni-3:papper-fran-ashby" },
                R("ashby"),
                {
                  type: "affected",
                  person: "Mr Ashby",
                  key: "viktoria.ashby",
                  kind: "skada",
                  place: "kairo",
                  note: "Mr Ashby vaknade i en gränd i Impetigo utan sin stämpel och med blod på kragen.",
                },
              ],
            },
            failure: {
              next: "END",
              sin: null,
              text: "Han går in i ett hus med soldater framför, och du får vänta på gatan. När han kommer ut är det med en kapten från garnisonen, och de ser på dig länge. Papperen får du aldrig.",
              effects: [R("ashby")],
            },
          },
        },
      ],
    },
  },
});

export const LILIMS_NATT: Story = nightStory("egypten", {
  id: "lilims-natt",
  version: 1,
  era: "1848",
  title: "Lilims natt",
  teaser: "I en källare i Alexandria firar en mysteriekult den första kvinnan. Giovanni fruktar dem.",
  type: "lore",
  register: "private",
  area: "egypten",
  place: "alexandria",
  themes: ["sexual", "violence"],
  hours: 0,
  cooldown: "once",
  entry: "kallaren",
  nodes: {
    kallaren: {
      id: "kallaren",
      present: ["Prästinnan Nefret"],
      text: "Källaren under ett grekiskt badhus, med pelare som är äldre än staden ovanför. Ett trettiotal män och kvinnor, levande och döda, sitter i en ring med bara överkroppar, målade med henna och aska. I mitten står en kvinna med rakat huvud och en kniv av obsidian. Hon heter Nefret, och hon talar om Lilit, som var först och som sade nej och som gick ut i öknen hellre än att böja sig. Sedan skär hon sig över bröstet, långsamt, och de närmaste lutar sig fram för att dricka. Det är inte hunger i det. Det är tillbedjan. Hon ser upp och möter din blick, och hon har vetat hela tiden att du stod där.",
      choices: [
        {
          id: "delta",
          label: "Klä av dig till midjan, gå in i ringen och dricka med dem.",
          intent: "Bli en av dem för en natt, och få deras hjälp mot Giovanni.",
          themes: ["sexual"],
          outcomes: {
            auto: {
              next: "END",
              text: "Blodet smakar av myrra och av något mycket äldre. Ringen sluter sig om dig, händer över din rygg, munnar mot din hud, och det är inte våldsamt och det är inte kyskt, och någonstans i det slutar du vara rädd för första gången på fyrahundra år. I gryningen ger Nefret dig ett namn att säga i Luxor. Hon säger att Lilims barn känner igen varandra.",
              effects: [
                { type: "legacy", key: "giovanni-3:lilims-barn" },
                {
                  type: "affected",
                  person: "Prästinnan Nefret",
                  key: "viktoria.nefret",
                  kind: "mote",
                  place: "alexandria",
                  note: "Nefret tog emot en främling i Lilims ring och gav hen ett namn att säga i Luxor.",
                },
              ],
            },
          },
        },
        {
          id: "ange",
          label: "Gå därifrån, och sälj platsen till Ghiberti Giovanni.",
          intent: "Köpa Giovannis förtroende i Egypten med kultens blod.",
          sin: { level: 5, act: "Förrådde en kult till Giovanni för egen vinning." },
          outcomes: {
            auto: {
              next: "END",
              text: "Ghiberti betalar bra och frågar inte varför. Två nätter senare är badhuset stängt. Ingen vet vart de trettio tog vägen. En vecka senare flyter en kvinna med rakat huvud i hamnbassängen, med en kniv av obsidian fortfarande i handen.",
              effects: [
                { type: "legacy", key: "giovanni-3:forradde-lilim" },
                {
                  type: "affected",
                  person: "Prästinnan Nefret",
                  key: "viktoria.nefret",
                  kind: "skada",
                  place: "alexandria",
                  note: "Nefret och hennes ring förråddes till Giovanni, och hon hittades i hamnbassängen.",
                },
              ],
            },
          },
        },
        {
          id: "betrakta",
          label: "Stanna i skuggan och se riten till slut, utan att gå in.",
          intent: "Förstå vad de tror på, utan att binda dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det tar hela natten. I gryningen går de upp en och en i badhusets ångor, och Nefret går sist. Vid trappan stannar hon och säger, utan att vända sig om: ”Du kommer att behöva oss. Kom då.”",
              effects: [{ type: "legacy", key: "giovanni-3:sag-lilims-rit" }],
            },
          },
        },
      ],
    },
  },
});

export const DEN_HANGDE_MANNEN: Story = nightStory("egypten", {
  id: "den-hangde-mannen",
  version: 1,
  era: "1848",
  title: "Den hängde mannen",
  teaser: "Karavanerna säger att något i öknen tar en resenär varje natt det är nymåne.",
  type: "street",
  register: "street",
  area: "egypten",
  place: "luxor",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "lagret",
  nodes: {
    lagret: {
      id: "lagret",
      present: ["Yusuf"],
      text: "Lägerelden vid brunnen i Wadi Hammamat. Kamelföraren Yusuf, som har tre fruar och sjutton kameler och ett skratt som hörs över halva lägret, slutar skratta när månen inte går upp. Han pekar ut i mörkret. Där, vid det döda akaciaträdet, hänger en man i ett rep som inte är fäst i något. Han svänger sakta, som i vind, fast det inte blåser. Hans ögon är öppna, och de ser på er, en i taget, som någon som väljer.",
      choices: [
        {
          id: "bannlysa",
          label: "Gå ut till honom och befall honom att gå tillbaka dit han kom ifrån.",
          intent: "Skydda karavanen.",
          roll: { pool: ["virtues.courage", "abilities.occult"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Han ler med en mun full av sand. Sedan sjunker han, sakta, som om repet släpptes ned från himlen, och sanden tar emot honom. Yusuf skrattar igen innan natten är slut, högre än förut, och han ger dig sin bästa kamel för ingenting.",
              effects: [
                { type: "legacy", key: "giovanni-3:bannlyste-den-hangde" },
                {
                  type: "affected",
                  person: "Yusuf",
                  key: "viktoria.yusuf",
                  kind: "hjalp",
                  place: "luxor",
                  note: "Kamelföraren Yusuf och hans karavan kom levande genom nymånens natt i Wadi Hammamat.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Han ser på dig och skakar på huvudet, som åt ett barn som har sagt något dumt. Sedan är han borta, och en av vakterna också. De hittar honom i gryningen, i akaciaträdet, med samma slags rep. Yusuf ser inte på dig resten av resan.",
              effects: [
                { type: "willpower", amount: -1 },
                {
                  type: "affected",
                  person: "Yusuf",
                  key: "viktoria.yusuf",
                  kind: "skada",
                  place: "luxor",
                  note: "Yusufs karavan förlorade en vakt till den hängde mannen trots att någon försökte stoppa honom.",
                },
              ],
            },
          },
        },
        {
          id: "avtal",
          label: "Gå ut och fråga vad han vill ha för att låta karavanen vara.",
          intent: "Köpa fri lejd för karavanen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hans röst är som sand mot glas. Han vill ha ett namn, säger han. Inte ditt. Någon du har älskat. Han vill ha det i sin samling, så att han har något att säga i mörkret. Du ger honom ett. Karavanen kommer fram. Det namnet kommer du aldrig att kunna säga igen; det tar slut i munnen varje gång du försöker.",
              effects: [{ type: "legacy", key: "giovanni-3:gav-den-hangde-ett-namn" }],
            },
          },
        },
        {
          id: "offra",
          label:
            "Säg till Yusuf att skicka ut den sjuke unge mannen från Qena, han som ändå inte kommer att överleva resan.",
          intent: "Ge den döda en, så att resten får leva.",
          sin: { level: 3, act: "Offrade en sjuk man till en spectre i öknen." },
          outcomes: {
            auto: {
              next: "END",
              text: "Yusuf ser på dig och sedan på den sjuke, som är tjugo år och har feber och inte förstår vad som sägs. Det är du som leder honom ut. Den hängde mannen tar honom försiktigt, nästan ömt. Karavanen kommer fram till Luxor utan en enda förlust till, och ingen talar med dig på hela vägen.",
              effects: [
                { type: "legacy", key: "giovanni-3:offrade-i-oknen" },
                {
                  type: "affected",
                  person: "Yusuf",
                  key: "viktoria.yusuf",
                  kind: "skada",
                  place: "luxor",
                  note: "En sjuk ung man från Qena leddes ut till den hängde mannen för att resten av Yusufs karavan skulle få leva.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const LARARNA_I_LONDON: Story = nightStory("london48", {
  id: "lararna-i-london",
  version: 1,
  era: "1848",
  title: "Lärarna i London",
  teaser: "London har vampyrer från hela imperiet, och några av dem undervisar för rätt pris.",
  type: "lore",
  register: "private",
  area: "london",
  place: "st-katharine",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "lararna",
  nodes: {
    lararna: {
      id: "lararna",
      text: "Du är en äldste nu, och äldste lär sig inte gärna. Men London 1848 har lärare som inte fanns för två hundra år sedan. Victoria Ash, Toreadorns stjärna, som får hela Elysiet att vända sig om. Alice Seymour, gangrelen som jagar i hamnarna och aldrig bär skor. Och Monsieur Pachard, Tremerens lärde, som kan mer om de dödas land än han borde.",
      choices: [
        {
          id: "victoria",
          label: "Låt Victoria Ash bjuda dig på te.",
          intent: "Lära dig Presence, att bli sedd.",
          outcomes: { auto: { next: "victoria" } },
        },
        {
          id: "alice",
          label: "Följ Alice Seymour ner till hamnen en natt.",
          intent: "Lära dig Protean av en som har glömt hur man är människa.",
          outcomes: { auto: { next: "alice" } },
        },
        {
          id: "pachard",
          label: "Besök Monsieur Pachard i hans bibliotek.",
          intent: "Lära dig de dödas lära, Occult.",
          outcomes: { auto: { next: "pachard" } },
        },
        {
          id: "ingen",
          label: "Ingen av dem. Du lär dig själv, eller inte alls.",
          intent: "Inte stå i skuld till någon.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du lär dig av London själv: av gatorna, av hamnen, av hungern. Det tar längre tid. Det är ditt.",
              effects: [{ type: "legacy", key: "giovanni-3:larde-sig-sjalv" }],
            },
          },
        },
      ],
    },
    victoria: {
      id: "victoria",
      present: ["Victoria Ash"],
      text: "Hon tar emot dig i en salong där allt är rosa och guld och hon själv är det enda vackra. ”Du är så allvarlig”, säger hon. ”Fyrahundra år och ingen har lärt dig att le som om du menade det. Jag kan lära dig. Det kostar en tjänst, när jag ber om den, och en kyss nu, så att jag vet hur du smakar.”",
      choices: [
        {
          id: "kyss",
          label: "Ge henne kyssen.",
          intent: "Betala med en tjänst och en smak.",
          themes: ["sexual"],
          outcomes: {
            auto: {
              next: "END",
              text: "Det är en kyss med tänder, kort och exakt, och efteråt slickar hon läpparna som en kännare. Sedan lär hon dig hur man går in i ett rum så att rummet vänder sig mot en. Du kommer att använda det i hundrafemtio år. Hon kommer att be om sin tjänst 1888.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-3:larare:disciplines.presence" },
                { type: "legacy", key: "giovanni-3:larare:victoria" },
                { type: "legacy", key: "giovanni-3:skuld-till-victoria-ash" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Säg att du inte ger bort kyssar.",
          intent: "Behålla något för dig själv.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon skrattar, och hela salongen skrattar med henne fast ni är ensamma. ”Synd”, säger hon. ”Du skulle ha varit charmig.”",
              effects: [{ type: "legacy", key: "giovanni-3:larare:avstod-victoria" }],
            },
          },
        },
      ],
    },
    alice: {
      id: "alice",
      present: ["Alice Seymour"],
      text: "Hon står barfota på en pråm och äter något du inte vill se på. ”Du rör dig som en präst”, säger hon. ”Stel. Rädd att smutsa ner dig.” Hon kastar det hon åt i floden. ”Spring med mig till gryningen. Från Wapping till Greenwich, över taken. Klarar du det lär jag dig resten.”",
      choices: [
        {
          id: "spring",
          label: "Spring med henne.",
          intent: "Betala med kroppen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det är vansinne. Ni hoppar mellan tak, över gränder, genom ett lager där råttorna flyr. Vid Greenwich blöder dina fötter och du skrattar så som du inte har skrattat sedan 1444. Hon lär dig klorna samma natt.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-3:larare:disciplines.protean" },
                { type: "legacy", key: "giovanni-3:larare:alice-seymour" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Säg att du inte springer över tak längre.",
          intent: "Behålla din värdighet.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon ser på dig med något som liknar medlidande, och sedan är hon borta över takkanten.",
              effects: [{ type: "legacy", key: "giovanni-3:larare:avstod-alice" }],
            },
          },
        },
      ],
    },
    pachard: {
      id: "pachard",
      present: ["Monsieur Pachard"],
      text: "Han har böcker staplade till taket och glasögon han inte behöver. ”De dödas land”, säger han, ”är det enda ämne som Tremere och Giovanni är överens om att ingen annan ska förstå. Jag tycker om att vara oenig. Jag undervisar dig. I gengäld berättar du för mig allt om natten 1444. Allt. Jag skriver ned det.”",
      choices: [
        {
          id: "beratta",
          label: "Berätta allt om middagen och trädgården.",
          intent: "Betala med det du aldrig har berättat.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det tar fyra nätter. Han skriver utan att avbryta. Sedan lär han dig det han vet om strömmarna, om fjättrar och om vad som händer med en själ som ingen släpper. Hans bok om natten 1444 ligger i ett valv i Wien, och den är mer sann än något du själv skulle ha skrivit.",
              effects: [
                { type: "legacy", key: "giovanni-3:larare:abilities.occult" },
                { type: "legacy", key: "giovanni-3:larare:pachard" },
                { type: "legacy", key: "giovanni-3:pachard-har-historien" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Säg att den natten är din.",
          intent: "Behålla det som är ditt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han lägger ned pennan. ”Förståeligt”, säger han. ”Men den kommer att skrivas ändå, av någon som inte var där.”",
              effects: [{ type: "legacy", key: "giovanni-3:larare:avstod-pachard" }],
            },
          },
        },
      ],
    },
  },
});

/** Nätterna i del III, i fönstrens ordning. */
export const VIKTORIA_NATTER: readonly Story[] = [
  LARARNA_I_LONDON,
  TVAHUNDRA_AR,
  SKUGGRIKET,
  CLAUDIUS_ATERKOMST,
  PJASEN,
  BIKTEN_I_SACRED_HEART,
  FEST_FOR_SPOKEN,
  IMPETIGO,
  LILIMS_NATT,
  DEN_HANGDE_MANNEN,
];
