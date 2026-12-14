/**
 * Giovannikrönikan, del II, akt I: Oheliga banditer (G9). Rom, februari 1666.
 *
 * Kallelsen: tvånget som drar rollen till Rom, grinden till Casa Hardestadt, salongen med karaffen och glaset för
 * mycket, katakomberna och Grundarna vid skifferbordet. Mottagandet har tre lägen efter arvet från del I: gamla
 * allierade, gamla fiender och nya bönder. Hardestadt ger uppdraget och utlyser blodsjakt på tjuven; Mästarinnan
 * Fanchon viskar sitt eget erbjudande i rollens huvud; Camilla skrattar.
 *
 * Texten är skriven på nytt nära boken. Det mörka kommer av valen.
 */
import type { Condition, Story } from "../../../rules-engine/src/index.ts";
import { FOES } from "../../../rules-engine/src/index.ts";

const GRUNDARNA = [
  "Hardestadt",
  "Mästarinnan Fanchon",
  "Josef von Bauren",
  "Rafael de Corazón",
  "Milov Petrenkov",
  "Camilla",
  "Adana de Sforza",
];

/** Rollen stod på Grundarnas sida i del I. */
const ALLIERAD: Condition = { type: "legacy", key: "giovanni-1:sida:grundarna" };
/** Rollen stod på konspiratörernas sida i del I. */
const FIENDE: Condition = { type: "legacy", key: "giovanni-1:sida:konspiratorerna" };
/** Rollen spelade del I men valde ingen sida. */
const INGEN_SIDA: Condition = { type: "legacy", key: "giovanni-1:sida:ingen" };

export const KALLELSEN: Story = {
  id: "kallelsen",
  version: 1,
  era: "1666",
  locked: true,
  title: "Kallelsen",
  teaser: "En tanke som inte är din drar dig till Rom.",
  type: "personal",
  register: "private",
  area: "rom",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "flag", key: "europa.kallelsen", value: false }],
  entry: "grinden",
  nodes: {
    grinden: {
      id: "grinden",
      text: "Den trettonde februari 1666 står du på en regnvåt gata på Kapitolium. Dimman har krupit uppför kullen ända hit och slutar vid en järngrind. Bakom den ligger ett herresäte med rosa stuckmurar, en grusgång och en liten fontän där en Amor med hullingförsedda pilar porlar för ingen. Längre upp på kullen spelas en menuett. Vagnar med vapensköldar rullar förbi, och en lakej i pudrad peruk ser ner på dig som på något han har klivit i. Tvånget som har dragit dig hit släpper för ett ögonblick, just här vid grinden, som om någon vill att du ska hinna se dig omkring.",
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-1:paul-ghoul" }],
          text: "Paul går ett halvt steg bakom dig, som han har gjort i tvåhundra år. Han har inte åldrats en dag sedan stallet på Röda lammet, och benet bär honom fortfarande. Han ser på grinden och sedan på dig. Han frågar inte om ni ska in. Han har aldrig frågat.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:lovade-roderigo" }],
          text: "Vid stallporten längre ner står en gammal man och borstar en häst i regnet. Han rör sig som Roderigo gjorde. Han är för gammal för att vara han, och för ung för att inte vara det. Han höjer handen till hälsning, och sedan går han in.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:lothar-lever" }],
          text: "En vagn med Giovannis vapen rullar förbi i dimman. Kusken har ett ärr längs högra sidan av ansiktet. Han vänder inte på huvudet, men han slickar sig om läpparna.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:inkvisitionen:brevet-till-rom" }],
          text: "Det här är staden dit fader Dominic skrev sitt brev. Det ligger i ett arkiv någonstans i Vatikanen, med ditt namn i, och tvåhundra år är ingenting för den som har tålamod.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:hemma:anca-vet" }],
          text: "En kvinna i en fönsternisch har samma sätt att luta huvudet som Anca hade. Hon har varit död i hundrafemtio år. Det går över.",
        },
      ],
      choices: [
        {
          id: "smidet",
          label: "Läs det som står i smidet.",
          intent: "Förstå vems hus det är innan du går in.",
          roll: { pool: ["attributes.intelligence", "abilities.academics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "salongen",
              text: "Två rader latin i järnet. Den första är Ventrues gamla motto: att härska genom blodet är att härska i sanning. Klanens tecken är gömt i slingorna. Den andra raden är mindre: även ur graven ska jag segra. Du har sett den förut, på en sköld, för länge sedan. Hardestadt. Smidet är nytt. Någon har lagt ner pengar på att det här huset ska se bebott ut.",
              effects: [{ type: "legacy", key: "giovanni-2:kande-igen-mottot" }],
            },
            failure: {
              next: "salongen",
              text: "Latin, slingor och något som kan vara ett klanmärke. Du hinner inte mer innan en mager man i svart livré kommer ner för grusgången och låser upp.",
            },
          },
        },
        {
          id: "klattra",
          label: "Klättra över muren i stället för att vänta.",
          intent: "Inte stå vid en grind och vänta som en tiggare.",
          roll: { pool: ["attributes.stamina", "virtues.self_control"], difficulty: 8 },
          outcomes: {
            success: {
              next: "salongen",
              text: "Mitt i språnget blir du sömnig, som om någon har lagt en filt över dig. Du biter ihop och landar på gräset. Två steg till, och samma tyngd en gång till, starkare: det finns en ring till innanför den första. Du står kvar. Någon i huset vet nu att du kom in utan att bli bjuden. Tjänaren som hämtar dig säger ingenting om det, vilket är värre.",
              effects: [{ type: "legacy", key: "giovanni-2:brot-sig-in-hos-grundarna" }],
            },
            failure: {
              next: "salongen",
              text: "Mitt i språnget somnar du. Du vet inte hur länge du ligger i gräset. När du vaknar har någon burit in dig, och du sitter i en salong med en filt över knäna. Tjänaren som står bredvid dig ler inte.",
              effects: [{ type: "legacy", key: "giovanni-2:somnade-vid-muren" }],
            },
          },
        },
        {
          id: "vanta",
          label: "Vänta vid grinden.",
          intent: "Låta den som kallade dig visa att de vet att du är här.",
          outcomes: {
            auto: {
              next: "salongen",
              text: "Du väntar. Vagnarna rullar förbi. Till slut kommer en kort, mager man i svart livré ner för grusgången, låser upp och säger att du är välkommen. Fler ord blir det inte. Han låser efter dig, och tvånget lägger sig till rätta igen, nöjt.",
            },
          },
        },
      ],
    },
    salongen: {
      id: "salongen",
      text: "Salongen är dunkel och dyr utan att skryta: grekiska vaser, sammetskuddar i svart och grått, en tavla där Laokoon brottas med ormarna och mittemot en där örnen sliter i Prometheus. En tjänare står mitt i rummet med en silverbricka. På den står en karaff av slipat kristall full med blod, och glas. Du räknar dem. Det är ett för mycket.",
      choices: [
        {
          id: "glaset",
          label: "Fråga varför det står ett glas för mycket.",
          intent: "Få veta vem mer som skulle ha varit här.",
          outcomes: {
            auto: {
              next: "karaffen",
              text: "”Vi väntade ytterligare en”, säger tjänaren, och mer än så säger han inte, hur du än frågar.",
              effects: [{ type: "legacy", key: "giovanni-2:fragade-om-glaset" }],
            },
          },
        },
        {
          id: "vanta",
          label: "Säg ingenting och ta ett glas.",
          intent: "Inte visa att du räknar.",
          outcomes: { auto: { next: "karaffen" } },
        },
      ],
    },
    karaffen: {
      id: "karaffen",
      text: "Blodet är inte en människas. Det är en vampyrs, och gammalt: tungt på tungan, som vin som legat för länge i ek. Det är en muta, och det är en varning, och den som har dukat fram det vill att du ska förstå båda.",
      choices: [
        {
          id: "smaka",
          label: "Smaka.",
          intent: "Ta emot det som bjuds.",
          outcomes: {
            auto: {
              next: "katakomberna",
              text: "Det är det bästa du har druckit på två hundra år, eller någonsin. ”Den vars blod det är lever inte längre”, säger tjänaren när han ser din min. ”Ingen här skulle vara så ohövlig att servera blodet av någon som kunde binda er.” Han menar det. Det hjälper inte riktigt.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "legacy", key: "giovanni-2:drack-grundarnas-blod" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Ställ ner glaset orört.",
          intent: "Inte ta något från dem du inte vet vad det kostar.",
          outcomes: {
            auto: {
              next: "katakomberna",
              text: "Tjänaren lyfter på ögonbrynen, nästan omärkligt, och tar glaset tillbaka. Någon kommer att få veta att du tackade nej.",
              effects: [{ type: "legacy", key: "giovanni-2:avstod-grundarnas-blod" }],
            },
          },
        },
      ],
    },
    katakomberna: {
      id: "katakomberna",
      text: "Efter en stund kommer en rad tjänare in. Två rullar undan en persisk matta, två lyfter en golvsten med en järnring i. Under den är det mörkt. Ghoulen som går först har en låga dansande i handflatan, och du går ner i katakomberna som slingrar sig mil efter mil under Rom. De svänger och vänder så många gånger att du förstår att det är meningen.",
      choices: [
        {
          id: "folja",
          label: "Följ efter.",
          intent: "Komma fram.",
          outcomes: { auto: { next: "gravkammaren" } },
        },
        {
          id: "marka",
          label: "Försök märka ut vägen tillbaka.",
          intent: "Kunna gå härifrån utan deras nåd.",
          roll: { pool: ["attributes.wits", "abilities.stealth"], difficulty: 8 },
          outcomes: {
            success: {
              next: "gravkammaren",
              text: "Ett repat märke i kalken vid varje tredje sväng. Ingen ser det. Du vet inte om du kommer att våga använda det, men det finns där.",
              effects: [{ type: "legacy", key: "giovanni-2:markte-katakomberna" }],
            },
            failure: {
              next: "gravkammaren",
              text: "Ghoulen bakom dig lägger en hand på din arm, artigt och fast. ”Herrskapet föredrar att gästerna inte gör så.” Du slutar.",
            },
          },
        },
        {
          id: "smita",
          label: "Smit in i en sidogång när ingen ser.",
          intent: "Ta reda på vad de inte vill att du ska se.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "anden",
              text: "Du glider in i en gång där mörkret är fullständigt. Ghoulernas låga försvinner bakom en sväng. Här ligger ben, staplade och utspridda. Det blir kallt.",
            },
            failure: {
              next: "gravkammaren",
              text: "Du hinner två steg innan en ghoul står framför dig med lågan i handen. Han säger ingenting. Han behöver inte.",
            },
          },
        },
      ],
    },
    anden: {
      id: "anden",
      text: "Något slungar dig mot väggen. Något drar förbi dig med lukten av färskt, varmt blod, så nära att Besten vaknar, och är borta. Osynliga fingrar känner på dig, som om de prövade hur hårt själen sitter fast. De döda bor här, och de har inte haft något att leka med på länge.",
      choices: [
        {
          id: "sla",
          label: "Se dem, och slå mot den närmaste.",
          intent: "Visa de döda att du inte är deras leksak.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: FOES.ande.seenWith! }],
          roll: { pool: ["attributes.wits", "abilities.brawl"], difficulty: FOES.ande.difficulty },
          outcomes: {
            success: {
              next: "gravkammaren",
              text: "Du ser dem nu: dussintals, i gamla kläder och inga kläder, med ansikten som rinner. Du slår mot den som håller i dig, och den är borta som rök. De andra drar sig undan. När ghoulen med lågan hittar dig står du ensam och väntar.",
              effects: [{ type: "legacy", key: "giovanni-2:drev-bort-andarna" }],
            },
            failure: {
              next: "gravkammaren",
              text: "Du ser dem, och slaget går igenom. De skrattar, om det är det det är. En ghoul i svart dyker upp med en låga i handen och de skingras för honom, inte för dig.",
              effects: [{ type: "legacy", key: "giovanni-2:flydde-andarna" }],
            },
          },
        },
        {
          id: "vanta",
          label: "Stå still och vänta.",
          intent: "Inte ge dem mer att leka med.",
          roll: { pool: ["virtues.courage"], difficulty: 7 },
          outcomes: {
            success: {
              next: "gravkammaren",
              text: "Du står kvar tills en låga syns i gången. En ghoul i svart bjuder dig att följa med tillbaka. Du följer med, utan brådska.",
            },
            failure: {
              next: "gravkammaren",
              text: "Du springer, slår i väggar och ben, och när en ghoul i svart dyker upp med en låga i handen följer du honom tacksamt. Han säger inget om det. Det gör ingen annan heller.",
              effects: [{ type: "legacy", key: "giovanni-2:flydde-andarna" }],
            },
          },
        },
      ],
    },
    gravkammaren: {
      id: "gravkammaren",
      present: GRUNDARNA,
      text: "Gången öppnar sig i en kammare med facklor i väggarna. Det är inte trä som brinner i dem utan lårben. Väggarna är fulla av gravnischer, och benen är sorterade i högar i hörnen, skallar för sig och ryggkotor för sig. Vid ett runt bord med skifferskiva sitter sju vampyrer. Du har aldrig sett dem, men du vet vilka de är. Grundarna av Camarillan. De ser trötta ut, som om drömmen de byggt blev något sämre än de tänkt sig. Josef von Bauren, krökt i en munkkåpa, talar först: din klans äldste har nämnt ditt namn. Han säger inte om det är en belöning eller ett straff.",
      variants: [
        {
          when: [ALLIERAD],
          text: "Gången öppnar sig i en kammare där facklorna är lårben som brinner. Vid ett runt bord med skifferskiva sitter sju vampyrer du har sett förut, i en borg ovanför ett pass, för två hundra tjugotvå år sedan. Mästarinnan Fanchon reser sig och hälsar dig. Hur trevligt att se dig igen, och hur väl tiden har visat att det var klokt att inte förinta dig efter förvandlingen. Hardestadt ger henne en svart blick som hon inte låtsas om. Hon berömmer det du gjorde i april 1444, länge. Sedan blir rösten sorgsen: det verkar som om de nätterna inte är riktigt avslutade. Hardestadt tar över. Han ber om ursäkt för sitt omdöme om dig ”under de där yra dagarna för så länge sedan”, och han låter nästan som om han menar det.",
        },
        {
          when: [FIENDE],
          text: "Gången öppnar sig i en kammare där facklorna är lårben som brinner. Vid ett runt bord med skifferskiva sitter sju vampyrer du har sett förut, i en borg ovanför ett pass. Adana de Sforza talar först. ”Två sekler. Se inte så förvånad ut. Trodde du att du kunde gräva ner dig så att vi inte skulle hitta dig?” Hon räknar upp var du har bott, och med vem. Hon har inte fel en enda gång. ”Dumheter”, säger Milov Petrenkov. ”Vi borde ha jagat dem för nöjes skull då, och jag säger det igen nu.” Hardestadt reser sig och går fram till dig, mycket nära. ”Era beskyddare sitter fastkedjade i ett slott i Frankrike sedan dess. Varje morgon kryper en rektangel av sol nedför väggen, några tum från deras handleder. För några år sedan slet Lady Jadviga sig loss och kastade sig mot ljuset. Det tog sju månader innan brännsåren läkt. Vill ni pröva deras nöjen? Jag tänkte väl det. Ni får en chans att tvätta tavlan ren. Ta den.”",
        },
        {
          when: [INGEN_SIDA],
          text: "Gången öppnar sig i en kammare där facklorna är lårben som brinner. Vid ett runt bord med skifferskiva sitter sju vampyrer du har sett förut, i en borg ovanför ett pass. Ingen av dem reser sig. ”Du valde ingen sida den gången”, säger Josef von Bauren till slut, ”och du har inte valt någon sedan. Det har gjort dig lätt att glömma, och svår att lita på.” Hardestadt ser på dig som på en häst han inte bestämt sig för om han ska köpa.",
        },
      ],
      choices: [
        {
          id: "lyssna",
          label: "Böj huvudet och lyssna.",
          intent: "Få höra vad de vill innan du säger något.",
          outcomes: { auto: { next: "uppdraget" } },
        },
        {
          id: "fraga",
          label: "Fråga rakt ut vad de vill med dig.",
          intent: "Inte låta dem bestämma takten.",
          outcomes: {
            auto: {
              next: "uppdraget",
              text: "Hardestadt ler, inte vänligt. ”Otåligheten har ni kvar, ser jag.” Men han svarar.",
              effects: [{ type: "legacy", key: "giovanni-2:otalig-infor-grundarna" }],
            },
          },
        },
      ],
    },
    uppdraget: {
      id: "uppdraget",
      present: GRUNDARNA,
      text: "En text har stulits ur Vatikanens bibliotek. Den är skriven på kaldeiska och kommer ur Cappadocius bibliotek, som Grundarna gömde där efter det Augustus Giovanni gjorde. Det var von Bauren som föreslog Vatikanen: tron hos dem som bor där skulle hålla vampyrtjuvar borta, och ännu en möglig skrift om metafysik skulle ingen lägga märke till. Nu har den försvunnit, och det är inte den enda. Magers bibliotek har länsats, kapellhus har plundrats, kloster har tömts på skrifter, och allt handlar om samma sak: en ritual som kallas Smörjelsen. Den sägs kunna förena nattvarden och Amaranten, så att den som utför den dricker Gud själv. ”Någon vill gå i Cappadocius fotspår”, säger Rafael de Corazón. ”Skillnaden”, säger von Bauren, ”är att Cappadocius var en pacifist. En mäktig dåre, men en stilla. Den som har stulit boken kommer att handla. Ingen av oss, inte alla vi tillsammans, skulle kunna stå emot det.”",
      choices: [
        {
          id: "ta",
          label: "Ta uppdraget, och begär fri passage till Vatikanens bibliotek i deras namn.",
          intent: "Få ett dokument som öppnar dörrar, och ett ansvar som alla kan se.",
          outcomes: {
            auto: {
              next: "blodsjakten",
              text: "Hardestadt skriver passet själv och förseglar det med sitt motto. Det öppnar dörrar i Rom. Det betyder också att alla i Rom kommer att veta vems ärende du går.",
              effects: [
                { type: "flag", key: "europa.mandat-grundarna", value: true },
                { type: "legacy", key: "giovanni-2:grundarnas-pass" },
              ],
            },
          },
        },
        {
          id: "giovanni",
          label: "Fråga om de tror att det är Giovanni.",
          intent: "Få veta vem du ska jaga.",
          outcomes: {
            auto: {
              next: "blodsjakten",
              text: "”Vi tror ingenting än”, säger Hardestadt. Men han ser nöjd ut med frågan.",
            },
          },
        },
        {
          id: "vagra",
          label: "Säg att du utreder stölden på eget namn, och att blodsjakten är deras sak.",
          intent: "Behålla fri hand, även om ingen backar dig när det blir farligt.",
          outcomes: {
            auto: {
              next: "blodsjakten",
              text: "Det blir tyst runt bordet. ”Ingen här har bett dig om något”, säger Hardestadt till slut. ”Du har redan rest från andra sidan Europa för att vi tänkte på dig. Tänk på det.” Tvånget i bröstet drar till, som för att visa att han har rätt.",
              effects: [
                { type: "flag", key: "europa.mandat-eget", value: true },
                { type: "legacy", key: "giovanni-2:trotsade-grundarna" },
              ],
            },
          },
        },
      ],
    },
    blodsjakten: {
      id: "blodsjakten",
      present: GRUNDARNA,
      text: "”Hitta eller förstör boken, det gör detsamma. Avslöja tjuven och förinta honom”, säger Hardestadt. ”Härmed utlyser jag blodsjakt på honom. Säger någon här emot min rätt?” Några nickar, inte glada, men ingen säger emot. ”Så får det bli. Och om det visar sig vara ett av Augustus barn, har vi äntligen skälet att utplåna den avkomman en gång för alla.” Adana de Sforza och Milov Petrenkov ser inte alls nöjda ut med tanken på krig mot Giovanni. Du ser det. Ingen annan låtsas se det.",
      choices: [
        {
          id: "vidare",
          label: "Res dig när de reser sig.",
          intent: "Gå härifrån med uppdraget.",
          outcomes: { auto: { next: "fanchon" } },
        },
      ],
    },
    fanchon: {
      id: "fanchon",
      present: GRUNDARNA,
      text: "Mästarinnan Fanchon har inte sagt något på länge. ”Inte förstörd”, mumlar hon, så tyst att bara du hör. Sedan hör du henne inne i huvudet, utan att hennes läppar rör sig: ”Ge boken till mig, och bara till mig. Då ska jag ge dig medlen att dricka en annan av vårt slag. Två gånger.” Ingen annan vid bordet ser ut att ha hört något.",
      choices: [
        {
          id: "ja",
          label: "Tänk ja, så att hon hör det.",
          intent: "Ha något att vinna som de andra inte vet om.",
          outcomes: {
            auto: {
              next: "camilla",
              text: "Hon ler inte. Hon har bara slutat se på dig, vilket du förstår är samma sak.",
              effects: [{ type: "legacy", key: "giovanni-2:lovade-fanchon" }],
            },
          },
        },
        {
          id: "nej",
          label: "Tänk nej, och håll tyst om det.",
          intent: "Inte binda dig till någon av dem.",
          outcomes: {
            auto: {
              next: "camilla",
              text: "”Då håller du tyst om det”, hör du henne säga, inne i huvudet. Det var inte en fråga. Hon vänder sig redan mot någon annan.",
              effects: [{ type: "legacy", key: "giovanni-2:nekade-fanchon" }],
            },
          },
        },
        {
          id: "saga",
          label: "Säg högt vad hon just bad dig om.",
          intent: "Låta de andra Grundarna veta vad hon gör bakom deras rygg.",
          roll: { pool: ["attributes.wits", "virtues.self_control"], difficulty: 8 },
          outcomes: {
            success: {
              next: "camilla",
              text: "Du får fram hennes namn och ordet ”diableri” innan hennes blick borrar sig in. Resten fastnar. Men Hardestadt har hört nog. Han ser på henne en lång stund. Hon ser tillbaka, lugn. Ingen säger något mer, och du har fått en fiende som är tålmodigare än de flesta.",
              effects: [{ type: "legacy", key: "giovanni-2:avslojade-fanchon" }],
            },
            failure: {
              next: "camilla",
              text: "Du öppnar munnen, och hennes ögon möter dina, och du har ingenting att säga. Du minns inte vad det var. Du minns bara att det var viktigt.",
              effects: [{ type: "legacy", key: "giovanni-2:dominerad-av-fanchon" }],
            },
          },
        },
        {
          id: "auspex",
          label: "Lyssna efter det hon inte säger, under det hon säger.",
          intent: "Veta vad Fanchon egentligen fruktar att texten ska göra.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "disciplines.auspex"], difficulty: 7 },
          outcomes: {
            success: {
              next: "camilla",
              text: "Hennes röst är jämn, men under den hör du hur hon räknar. Hon är inte rädd för Giovanni. Hon är rädd för att Hardestadt ska få texten först. Du sparar det.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:kallelsen-fanchon-auspex" },
              ],
            },
            failure: {
              next: "camilla",
              text: "Under hennes röst hör du alla de andras samtidigt, sju röster som gräver i dig, och någon av dem märker att du lyssnar. Adana de Sforza vänder huvudet och ser rakt på dig.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
      ],
    },
    camilla: {
      id: "camilla",
      present: GRUNDARNA,
      text: "Ghoulerna kommer tillbaka för att leda dig upp. När du är på väg ut brister Camilla, som har suttit tyst i sin vita särk hela kvällen, ut i ett gällt skratt. Också de andra Grundarna rycker till. ”Fem hundra år!” skriker hon. ”Ett halvt årtusende innan det döda helgonet får vila. Min stackars älskade Cappadocius, bara tre sekler till innan du får vila i ljuset.” Skrattet följer dig in i mörkret.",
      choices: [
        {
          id: "ga",
          label: "Gå upp i natten.",
          intent: "Börja jakten.",
          outcomes: {
            auto: {
              next: "END",
              text: "Uppe i huset bjuds du på något att dricka, och sedan visas du artigt ut. Järngrindarna slår igen bakom dig med ett ljud som en kyrkklocka. Långt borta genom dimman ringer Roms kyrktorn. Livet under Camarillan kunde aldrig bli en hundradel så trångt som livet under en vampyr som blivit Gud. Frågan är bara vad det finns för andra vägar.",
              effects: [
                { type: "flag", key: "europa.kallelsen", value: true },
                { type: "legacy", key: "giovanni-2:fick-uppdraget" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
