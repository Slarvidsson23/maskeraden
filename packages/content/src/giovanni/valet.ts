/**
 * Giovannikrönikan, del I, akt III: Valet (G7). En låst berättelse: veckan på klostret, trädgården, Maelströmmen och
 * slutet på del I.
 *
 * Veckan är ett nav: rollen besöker Grundarna, Claudius, Durga Syn, Japheth och Marianna, och bestämmer vad hon gör
 * med Hardestadts order om Jadviga. Japheth kan ge henne svepningen och skorna, som låter henne gå in i Maelströmmen.
 * I trädgården dör Cappadocius hur det än går (ett fast slut som inte syns): det rollen påverkar är vem som lever,
 * om Cappadocius själ fångas, och vilken sida hon står på. Arvet förseglas när delen är slut.
 *
 * Texten är skriven på nytt nära boken. Bibelcitaten i bokens repliker är omskrivna.
 */
import type { Effect, Story } from "../../../rules-engine/src/index.ts";

/** Slutet på del I: arvet förseglas, låset släpps. */
const endOfPart = (extra: readonly Effect[]): Effect[] => [
  ...extra,
  { type: "flag", key: "karpaterna.del1-slut", value: true },
  { type: "legacy", key: "giovanni-1:del-i-slut" },
  { type: "legacy_seal", part: 1 },
  { type: "release" },
];

export const VALET: Story = {
  id: "valet",
  version: 1,
  era: "1444",
  locked: true,
  title: "Valet",
  teaser: "Sju nätter till mötet i trädgården.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "karpaterna.akt2-klostret" },
    { type: "flag", key: "karpaterna.del1-slut", value: false },
  ],
  entry: "veckan",
  nodes: {
    veckan: {
      id: "veckan",
      text: "Sju nätter. Klostret är tyst om dagarna, och munkarna frågar inget om vart du går om nätterna. Alla vill något av dig nu: Grundarna, konspiratörerna, den gamla kvinnan och mannen i klostrets källare. Vem du lyssnar på avgör var du står när det är dags.",
      notices: [
        {
          when: [{ type: "count", prefix: "karpaterna.natt.veckan.", min: 1 }],
          text: "Några av veckans nätter har du redan lagt på annat. Det som återstår är nätterna med dem som vill något av dig, och trädgården.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:visste-om-duvan" }],
          text: "Du vet vad duvan är. Du vet att ett kärl för en själ lyder det blod som väter det.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:inkvisitionen:jagar" }],
          text: "Dominikanernas ryttare har setts vid vadstället två nätter i rad. Munkarna har börjat stänga grinden tidigare.",
        },
      ],
      choices: [
        {
          id: "grundarna",
          label: "Rid till borgen och tala med Grundarna.",
          intent: "Ta reda på vad de egentligen vill.",
          requires: [{ type: "flag", key: "karpaterna.v-grundarna", value: false }],
          outcomes: {
            auto: {
              next: "grundarna",
              effects: [{ type: "flag", key: "karpaterna.v-grundarna", value: true }],
            },
          },
        },
        {
          id: "grinden",
          label: "Gå till klostrets grind, där munken har stoppat någon.",
          intent: "Se vem som har kommit hit efter dig.",
          requires: [
            { type: "legacy", key: "giovanni-1:slappte-fangen" },
            { type: "flag", key: "karpaterna.v-grinden", value: false },
          ],
          outcomes: {
            auto: { next: "grinden", effects: [{ type: "flag", key: "karpaterna.v-grinden", value: true }] },
          },
        },
        {
          id: "claudius",
          label: "Rid till Lejonets värdshus med budet att Cappadocius tar emot honom.",
          intent: "Behålla Claudius förtroende.",
          requires: [{ type: "flag", key: "karpaterna.v-claudius", value: false }],
          outcomes: {
            auto: {
              next: "claudius",
              effects: [{ type: "flag", key: "karpaterna.v-claudius", value: true }],
            },
          },
        },
        {
          id: "durga",
          label: "Leta upp Durga Syn.",
          intent: "Hon bad dig komma tillbaka och berätta.",
          requires: [{ type: "flag", key: "karpaterna.v-durga", value: false }],
          outcomes: {
            auto: { next: "durga", effects: [{ type: "flag", key: "karpaterna.v-durga", value: true }] },
          },
        },
        {
          id: "japheth",
          label: "Gå ner i katakomberna till Japheth.",
          intent: "Tala med den som ska möta Claudius.",
          requires: [{ type: "flag", key: "karpaterna.v-japheth", value: false }],
          outcomes: {
            auto: { next: "japheth", effects: [{ type: "flag", key: "karpaterna.v-japheth", value: true }] },
          },
        },
        {
          id: "marianna",
          label: "Sök upp den nya novisen som fastar i cellen längst bort.",
          intent: "Se om det är den du tror.",
          requires: [{ type: "flag", key: "karpaterna.v-marianna", value: false }],
          outcomes: {
            auto: {
              next: "marianna",
              effects: [{ type: "flag", key: "karpaterna.v-marianna", value: true }],
            },
          },
        },
        {
          id: "tradgarden",
          label: "Den sjunde natten: gå till trädgården.",
          intent: "Det är dags.",
          outcomes: { auto: { next: "tradgarden" } },
        },
      ],
    },
    grinden: {
      id: "grinden",
      present: ["Stråtrövaren"],
      text: "Munken vid grinden har följt samma regel hela natten: ingen kommer in utan att säga vem som skickat dem. Mannen framför honom har ett förband om armen där du såg såret vid vägen. Det är stråtrövaren du lät gå. När du kommer närmare säger han namnet på den som betalade dem att bränna vagnen: en adelsman med ett ärr längs högra sidan av ansiktet. Lothar. Munken svarar att det är ett påstående, och att det måste ha en avsändare innan han kan skriva upp det.",
      // Ett vittne vid grinden (redaktionella genomgången 13 december): den som lät fången gå får ett levande vittne.
      choices: [
        {
          id: "skriv",
          label: "Skriv ditt namn under vittnesmålet.",
          intent: "Ge påståendet en avsändare, och ta risken med det.",
          binding: {
            confirm: "Skriv under",
            witnesses:
              "Munken vid grinden ser din namnteckning. Den går till Japheth, och sedan till den som frågar.",
          },
          outcomes: {
            auto: {
              next: "veckan",
              text: "Munken skriver långsamt, och du skriver ditt namn under. Japheth får läsa det samma natt, och han flyttar en av munkarna från trädgården till grinden. Hardestadt kommer att få veta att det finns en handling, och vem som skrev under den.",
              effects: [
                { type: "flag", key: "karpaterna.vittnesmal", value: true },
                { type: "legacy", key: "giovanni-1:skrev-under-vittnesmalet" },
              ],
            },
          },
        },
        {
          id: "skydd",
          label: "Låt honom tala själv, och be klostret ge honom skydd.",
          intent: "Låta vittnet vara sitt eget, och hålla honom vid liv.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "veckan",
              text: "Han talar, med sitt eget namn, och munken skriver. Klostret tar emot honom. Han får en säng i en cell och en skål soppa, och han ser på dig som om han inte vet vad han ska göra med det.",
              effects: [
                { type: "flag", key: "karpaterna.vittnet-skyddat", value: true },
                { type: "legacy", key: "giovanni-1:skyddade-vittnet" },
                {
                  type: "affected",
                  person: "Stråtrövaren",
                  key: "karpaterna.vittnet",
                  kind: "hjalp",
                  place: "klostret",
                  note: "Stråtrövaren som fick gå vid vägen fick skydd i klostret, och vittnade med eget namn.",
                },
              ],
            },
            failure: {
              next: "veckan",
              text: "Han vågar inte säga sitt namn. Han får en plats att vila ändå, i stallet, men det finns ingen handling, och du kan inte använda det han sa inför någon i natt.",
              effects: [{ type: "flag", key: "karpaterna.vittnet-skyddat", value: true }],
            },
          },
        },
        {
          id: "jadviga",
          label: "Ta det han vet till Lady Jadviga, före rådslaget.",
          intent: "Använda vittnet i din egen sak, utanför Hardestadts plan.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "veckan",
              text: "Jadviga lyssnar med pennan i handen. Lothar, säger hon, och sedan ingenting mer på länge. Hon vet nu något som Hardestadt inte vet att hon vet. Vittnet ber dig om en sak när du går: att du håller det du lovade, att han inte ska hängas för det här.",
              effects: [
                { type: "flag", key: "karpaterna.jadviga-varnad", value: true },
                { type: "legacy", key: "giovanni-1:gav-jadviga-vittnet" },
              ],
            },
            failure: {
              next: "veckan",
              text: "Jadviga lyssnar, och hon tror dig inte. Hon tror att Hardestadt har skickat dig. Hon säger tack, kallt, och du förstår att hon nu vet att det finns ett vittne, men inte vad det säger.",
              effects: [{ type: "flag", key: "karpaterna.jadviga-varnad", value: true }],
            },
          },
        },
      ],
    },
    grundarna: {
      id: "grundarna",
      present: ["Hardestadt", "Mästarinnan Fanchon"],
      notices: [
        {
          when: [{ type: "flag", key: "karpaterna.vittnesmal" }],
          text: "Hardestadt har en avskrift av vittnesmålet från grinden framför sig. Han ser på din namnteckning, och sedan på dig.",
        },
      ],
      text: "Hardestadt är misstänksam, men den som frågar länge nog får svar. Först talar Grundarna om att ena klanerna mot människorna, som är fler än någonsin trots pesten och korstågen. Sedan, med kallare ögon, om att straffa sina fiender och utplåna hela släktled. Till sist säger ingen det högt, men alla vet det: de vill härska. ”Ni bär budet till Claudius”, säger Hardestadt. ”Sedan ligger vi i bakhåll i trädgården.”",
      choices: [
        {
          id: "sta-med",
          label: "Säg att du står med dem.",
          intent: "Ställa dig på den sida som vinner.",
          outcomes: {
            auto: {
              next: "jadviga",
              effects: [{ type: "legacy", key: "giovanni-1:lovade-grundarna" }],
            },
          },
        },
        {
          id: "villkor",
          label: "Ge Hardestadt vägen in i trädgården, om han inför Fanchon lovar att skona munkarna.",
          intent: "Köpa munkarnas liv med det Grundarna vill ha, och ha ett löfte att åberopa.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "jadviga",
              text: "Hardestadt ser på Fanchon, och Fanchon ser tillbaka. Sedan lovar han, med de orden du ger honom: ingen munk ska skadas av Grundarnas hand. Fanchon har hört det. Det är inte mycket, men det går att åberopa.",
              effects: [
                { type: "flag", key: "karpaterna.hardestadt-lofte", value: true },
                { type: "legacy", key: "giovanni-1:hardestadt-lovade-skona-munkarna" },
                { type: "legacy", key: "giovanni-1:lovade-grundarna" },
              ],
            },
            failure: {
              next: "jadviga",
              text: "Hardestadt lyssnar på vägen in och lovar ingenting. Han har fått det han ville ha, och du har fått att veta vad han tycker om villkor.",
              effects: [{ type: "legacy", key: "giovanni-1:gav-hardestadt-vagen" }],
            },
          },
        },
        {
          id: "lyssna",
          label: "Lyssna, och lova ingenting.",
          intent: "Inte binda dig.",
          outcomes: { auto: { next: "jadviga" } },
        },
      ],
    },
    jadviga: {
      id: "jadviga",
      present: ["Lady Jadviga Almanov"],
      notices: [
        {
          when: [{ type: "flag", key: "karpaterna.jadviga-varnad" }],
          text: "Hon har väntat på dig. Hon vet om vittnet vid grinden, och hon har redan bestämt vad hon tror om dig.",
        },
      ],
      text: "Hardestadts order ligger kvar: Lady Jadviga först. Du hittar henne ensam i ett rum på Lejonets värdshus, där hon skriver ett brev hon täcker med handen när du kommer in. Det är hon som har läckt till Grundarna. Och nu vill hennes egen klansbroder att hon ska dö, för att han ska få äran.",
      choices: [
        {
          id: "varna",
          label: "Berätta för henne vad Hardestadt bad dig göra.",
          intent: "Inte bli någons kniv i ryggen.",
          outcomes: {
            auto: {
              next: "veckan",
              text: "Hon blir mycket stilla. Sedan skrattar hon, lågt. ”Så han vill ha äran för sig själv. Tack, lilla lamm. Det här ska jag minnas.”",
              effects: [
                { type: "legacy", key: "giovanni-1:varnade-jadviga" },
                { type: "legacy", key: "giovanni-1:jadviga-lever" },
              ],
            },
          },
        },
        {
          id: "doda",
          label: "Gör som Hardestadt sa.",
          intent: "Lyda den som håller ditt liv i sin hand.",
          sin: { level: 2, act: "Förintade Lady Jadviga på Hardestadts order." },
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 8 },
          outcomes: {
            success: {
              next: "veckan",
              text: "Hon hinner vända sig om, och hennes blick hinner ta tag i din vilja, men inte hålla den. När det är över är rummet fullt av aska och ett halvskrivet brev.",
              sin: { level: 2, act: "Förintade Lady Jadviga på Hardestadts order." },
              effects: [
                { type: "legacy", key: "giovanni-1:forintade-jadviga" },
                {
                  type: "affected",
                  person: "Lady Jadviga Almanov",
                  key: "karpaterna.jadviga",
                  kind: "skada",
                  place: "lejonet",
                  note: "Aska på golvet i ett rum på Lejonets värdshus, och ett halvskrivet brev till Hardestadt.",
                },
              ],
            },
            failure: {
              next: "veckan",
              sin: { level: 3, act: "Försökte förinta Lady Jadviga på Hardestadts order." },
              text: "Hon ser dig komma långt innan du är framme. ”Hardestadt”, säger hon, inte frågande. Du vaknar i stallet med huvudet fullt av en befallning du inte minns. Hon lever, och hon vet.",
              effects: [
                { type: "legacy", key: "giovanni-1:forsokte-doda-jadviga" },
                { type: "legacy", key: "giovanni-1:jadviga-lever" },
              ],
            },
          },
        },
        {
          id: "lamna",
          label: "Gå därifrån utan att göra något.",
          intent: "Inte välja än.",
          outcomes: {
            auto: { next: "veckan", effects: [{ type: "legacy", key: "giovanni-1:jadviga-lever" }] },
          },
        },
      ],
    },
    claudius: {
      id: "claudius",
      present: ["Claudius Giovanni", "Lothar"],
      text: "Claudius tar emot budet som om det vore en present. ”Han tar emot mig! Den gamle är ett helgon, Gud bevare honom.” Han frågar vad du har sett i klostret, vilka munkar som vakar om nätterna och var de sover. Lothar står bakom honom och ser på dig hela tiden.",
      choices: [
        {
          id: "beratta",
          label: "Berätta det han vill veta.",
          intent: "Behålla hans förtroende, och komma in i trädgården vid hans sida.",
          outcomes: {
            auto: {
              next: "veckan",
              text: "”Mitt barn”, säger han och kysser dig på pannan. ”Du går med mig den sjunde natten.”",
              effects: [{ type: "legacy", key: "giovanni-1:claudius-litar" }],
            },
          },
        },
        {
          id: "ljuga",
          label: "Ge honom fel vaktschema.",
          intent: "Tjäna Japheth i hemlighet.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 8 },
          outcomes: {
            success: {
              next: "veckan",
              text: "Han tror dig. Lothar gör det inte, men han säger ingenting.",
              effects: [
                { type: "legacy", key: "giovanni-1:claudius-litar" },
                { type: "legacy", key: "giovanni-1:lurade-claudius-om-klostret" },
              ],
            },
            failure: {
              next: "veckan",
              text: "Claudius ler och klappar dig på kinden. ”Du ljuger dåligt, mitt barn. Gå hem till dina munkar.” Du är inte välkommen tillbaka.",
              effects: [{ type: "legacy", key: "giovanni-1:claudius-genomskadade" }],
            },
          },
        },
      ],
    },
    durga: {
      id: "durga",
      present: ["Durga Syn"],
      text: "Hon sitter vid en eld i skogen som om hon väntat på dig. Du berättar vad du har sett. Hon nickar, och frågar efter detaljer som inte verkar viktiga: vilka blommor som växer i klostrets trädgård, vem som sitter till höger om den gamle. ”En Maelström kommer”, säger hon. ”En flodvåg av själar från de dödas land, när en mäktig själ går dit. I den håller bara den sig upprätt som har skydd för sin själ och för sina fötter. Fråga Japheth. Han har något från Noas dagar.”",
      choices: [
        {
          id: "tacka",
          label: "Tacka henne och gå.",
          intent: "Göra som hon säger.",
          outcomes: {
            auto: {
              next: "veckan",
              effects: [{ type: "legacy", key: "giovanni-1:durga-varnade-for-maelstrommen" }],
            },
          },
        },
      ],
    },
    japheth: {
      id: "japheth",
      present: ["Japheth"],
      text: "Japheth är blek och tunn av fasta, och talar långsamt. Han vet vem Claudius är. Han tänker möta honom ändå. ”Min fader har bett mig förlåta. Det gör jag.” När du frågar om Maelströmmen ser han länge på dig. ”Bara den vars själ är skyddad står emot andevindarna. Bara den vars fötter är skyddade kan gå där.” Han hämtar en tygsko från hyllan och ställer den bredvid din fot. Den är lagad på ett sätt du känner igen, så som en människa lagar en sko när hon har gått långt med för lite läder. ”Om jag går härifrån nu”, säger han, ”kommer min bror att höra att jag förlät honom bara så länge han höll sig borta. Vad tänker du göra när vi båda är där?”",
      // Japheth förlåter (redaktionella genomgången 13 december): skyddet, Japheths liv och löftet till munkarna
      // får varsin följd, och de behöver inte falla åt samma håll.
      choices: [
        {
          id: "vill-att-du-lever",
          label: "Säg att du tänker dra honom därifrån, även om han ber dig låta bli.",
          intent: "Göra något för den som inte tänker försvara sig, mot hans vilja.",
          outcomes: {
            auto: {
              next: "veckan",
              text: "Han ler, nästan. Då blir det ditt val, säger han, inte hans. Han öppnar en enkel träask och tar fram svepningar och slitna tygskor. ”Ge dem vidare, om någon annan behöver dem mer än du.”",
              effects: [
                {
                  type: "item",
                  key: "svepningen",
                  name: "Svepningen",
                  description: "Gulnat linne från Japheths träask. Den lät Noa se själarnas strömmar.",
                  state: "dormant",
                },
                {
                  type: "item",
                  key: "skorna",
                  name: "Tygskorna",
                  description: "Slitna skor av tyg. Med dem går man där andevindarna blåser.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-1:svepningen" },
                { type: "flag", key: "karpaterna.japheth-dra", value: true },
                { type: "legacy", key: "giovanni-1:lovade-dra-ut-japheth" },
              ],
            },
          },
        },
        {
          id: "marianna",
          label: "Säg att du vill att Marianna ska bära skyddet.",
          intent: "Låta den som har förlorat mest få stå upprätt i vinden.",
          requires: [{ type: "flag", key: "karpaterna.v-marianna" }],
          lockedText: "Du har inte talat med Marianna än.",
          showWhenUnavailable: true,
          outcomes: {
            auto: {
              next: "veckan",
              text: "Han frågar om du har frågat henne. Du har. Han lägger svepningen och skorna i dina händer, och du bär dem till hennes cell. Hon tar emot dem utan ett ord. Det du inte har kan inte stå i vinden med dig.",
              effects: [
                { type: "flag", key: "karpaterna.marianna-bar-skyddet", value: true },
                { type: "legacy", key: "giovanni-1:gav-skyddet-till-marianna" },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "karpaterna.marianna-skyddet",
                  kind: "hjalp",
                  place: "klostret",
                  note: "Marianna fick Japheths svepning och skor, för att någon ville att hon skulle stå upprätt i Maelströmmen.",
                },
              ],
            },
          },
        },
        {
          id: "munkarna",
          label: "Lova att han ska få tala klart. Sedan avgör han själv. Och munkarna ska ut.",
          intent: "Respektera hans val, och skydda dem som inte har valt något.",
          outcomes: {
            auto: {
              next: "veckan",
              text: "Han tackar dig och ber om en enda försäkran: att munkarna kommer ut ur trädgården, vad som än händer. Du ger den. Han ger dig svepningen och skorna. ”Du kommer att ha mindre tid för mig då”, säger han. ”Det är rätt.”",
              effects: [
                {
                  type: "item",
                  key: "svepningen",
                  name: "Svepningen",
                  description: "Gulnat linne från Japheths träask. Den lät Noa se själarnas strömmar.",
                  state: "dormant",
                },
                {
                  type: "item",
                  key: "skorna",
                  name: "Tygskorna",
                  description: "Slitna skor av tyg. Med dem går man där andevindarna blåser.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-1:svepningen" },
                { type: "flag", key: "karpaterna.munkarna", value: true },
                { type: "legacy", key: "giovanni-1:lovade-japheth-munkarna" },
                {
                  type: "affected",
                  person: "Japheth",
                  key: "karpaterna.japheth-munkarna",
                  kind: "lofte",
                  place: "klostret",
                  note: "Japheth fick löftet att munkarna skulle komma ut ur trädgården, vad som än hände.",
                },
              ],
            },
          },
        },
        {
          id: "fraga-varfor",
          label: "Fråga varför han inte flyr.",
          intent: "Förstå honom.",
          outcomes: {
            auto: {
              next: "veckan",
              text: "”Vart skulle jag fly från min broder? Han finns i mig, som jag i honom.” Han välsignar dig och ber dig gå.",
            },
          },
        },
      ],
    },
    marianna: {
      id: "marianna",
      present: ["Marianna"],
      text: "Det är hon. Marianna, i munkkåpa, blek och nästan genomskinlig av fasta. Hon dricker bara djurblod nu, säger hon, och hon minns tappen i halsen. Hon har inte mycket att säga till någon som var vid samma bord.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:sag-marianna" }],
          text: "Det är hon. Marianna, i munkkåpa, blek av fasta. Hon ser på dig länge. ”Det var du som såg på mig”, säger hon. ”När de andra såg bort.” Hon tar din hand ett ögonblick, och släpper den.",
        },
      ],
      choices: [
        {
          id: "vanlig",
          label: "Säg att du är glad att hon lever.",
          intent: "Ge henne något att hålla i.",
          outcomes: {
            auto: {
              next: "veckan",
              effects: [{ type: "legacy", key: "giovanni-1:marianna-vanlig" }],
            },
          },
        },
        {
          id: "fraga-om-claudius",
          label: "Fråga vad Claudius gav henne.",
          intent: "Förstå vad hon är nu.",
          outcomes: {
            auto: {
              next: "veckan",
              text: "Hon drar kåpan tätare om sig. ”Hans blod. För att jag skulle slåss för honom. Jag slogs inte.” Mer säger hon inte.",
              effects: [{ type: "legacy", key: "giovanni-1:marianna-misstror" }],
            },
          },
        },
      ],
    },
    tradgarden: {
      id: "tradgarden",
      present: ["Japheth", "Augustus Giovanni", "Marianna", "munkarna"],
      text: "Trädgården ligger skyddad mellan klostrets murar och tre klippor som munkarna kallar Treenigheten. Rosor och taggiga växter överallt, för att påminna om smärtan före fullkomligheten. I den största grottan väntar Japheth på en stenstol till höger om den tomma mittstolen. På stolen till vänster sitter en hårdhänt gammal vampyr med förvriden högerarm: Augustus Giovanni, Claudius skapare. Claudius kommer och knäböjer. ”Förlåt mig, broder.” ”Det har du redan fått”, säger Japheth. ”Gå och synda inte mer.” ”Ingen fridskyss åt din bror?”",
      notices: [
        {
          when: [{ type: "flag", key: "karpaterna.hardestadt-lofte" }],
          text: "Bland klipporna ser du Grundarnas män komma in den väg du visade dem. De går runt munkarna, inte igenom dem. Hardestadt håller sitt ord, så länge Fanchon ser på.",
        },
      ],
      choices: [
        {
          id: "munkarna",
          label: "Led ut munkarna medan Claudius knäböjer, som du lovade Japheth.",
          intent: "Hålla löftet, även om det tar tiden du kunde ha haft vid Japheths sida.",
          requires: [{ type: "flag", key: "karpaterna.munkarna" }],
          outcomes: {
            auto: {
              next: "kyssen",
              text: "Du tar den äldste av dem i armen och går. De andra följer efter, som får efter en herde. När du kommer tillbaka till grottan har det redan börjat. Men tolv munkar står utanför murarna och ber, och de har sett allt som hände innan de gick.",
              effects: [
                { type: "flag", key: "karpaterna.munkarna-ute", value: true },
                { type: "legacy", key: "giovanni-1:ledde-ut-munkarna" },
                {
                  type: "affected",
                  person: "munkarna",
                  key: "karpaterna.munkarna-ute",
                  kind: "hjalp",
                  place: "klostret",
                  note: "Munkarna fördes ut ur trädgården innan blodet flöt, som Japheth hade bett om.",
                },
              ],
            },
          },
        },
        {
          id: "vanta",
          label: "Stå kvar och se på.",
          intent: "Inte avslöja var du står förrän du måste.",
          outcomes: { auto: { next: "kyssen" } },
        },
        {
          id: "varna",
          label: "Ropa en varning till Japheth innan Claudius reser sig.",
          intent: "Ge Japheth ett ögonblick att se det komma, och visa alla i grottan var du står.",
          outcomes: {
            auto: {
              next: "kyssen",
              text: "Ditt rop ekar i grottan. Japheth vänder huvudet mot dig, och han förstår, och han ler som en man som redan har förlåtit. Claudius ser också på dig. Nu vet han vad du är.",
              effects: [
                { type: "legacy", key: "giovanni-1:varnade-japheth" },
                { type: "flag", key: "karpaterna.ropade-varning", value: true },
              ],
            },
          },
        },
        {
          id: "presence",
          label: "Låt munkarna se dig, som du nu är, och be dem gå.",
          intent: "Få dem ut ur trädgården på några ögonblick, med det du inte förstår i blodet.",
          requires: [{ type: "trait", ref: "disciplines.presence", min: 1 }],
          roll: { pool: ["attributes.charisma", "disciplines.presence"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kyssen",
              text: "Du säger det lågt. Ingen av dem tvekar; de vänder sig om som en flock och går, och den siste stänger grinden efter sig. Japheth ser på dig och säger ingenting. Han vet vad du gjorde, och han vet att du inte visste hur.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:valet-tradgarden-presence" },
              ],
            },
            failure: {
              next: "kyssen",
              text: "Du säger det, och de stannar alla tolv och ser på dig med ett slags hunger, som om du vore helgonet de har väntat på. Ingen går. Augustus skrattar till. Nu ser alla i trädgården var du står.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    kyssen: {
      id: "kyssen",
      present: ["Japheth", "Claudius Giovanni", "Augustus Giovanni"],
      notices: [
        {
          when: [{ type: "flag", key: "karpaterna.ropade-varning" }],
          text: "Japheth hörde din varning. Han reser sig inte, och han flyr inte. Men han lägger handen på Claudius axel innan kyssen, som för att säga att han vet, och Claudius tvekar ett andetag för länge.",
        },
        {
          when: [{ type: "flag", key: "karpaterna.japheth-dra" }],
          text: "Du sa till honom att du skulle dra honom därifrån. Han ser på dig nu, och han ber dig inte låta bli.",
        },
        {
          when: [{ type: "flag", key: "karpaterna.vittnet-skyddat" }],
          text: "Stråtrövaren som fick skydd står bland munkarna vid muren. Han kommer att kunna berätta vad han såg.",
        },
        {
          when: [{ type: "flag", key: "karpaterna.munkarna-ute" }],
          text: "Grottan är tom på munkar. Du har mindre tid än du hade haft. Men ingen av dem dör här i natt.",
        },
      ],
      text: "Claudius drar Japheth intill sig och sätter tänderna i hans bröst. Duvan Japheth höll faller med bruten hals. Japheth slår inte tillbaka; han biter sig själv i läppen så att blodet rinner. Munkarna sjunker ner och ber. Grundarna stormar ut ur grottorna: ”Död åt förrädarna!” Konspiratörerna ställer sig i ring runt Claudius. En kall vind tar fart, och ylar.",
      choices: [
        {
          id: "radda",
          label: "Kasta dig mellan Claudius och Japheth.",
          intent: "Rädda den som inte tänker rädda sig själv.",
          roll: { pool: ["attributes.strength", "abilities.athletics"], difficulty: 8 },
          outcomes: {
            success: {
              next: "cappadocius",
              text: "Du får Claudius bort från honom. Japheth skjuter dig åt sidan, mjukt. ”Det här ska inte ske.” Men han lever.",
              effects: [{ type: "legacy", key: "giovanni-1:japheth-lever" }],
            },
            failure: {
              next: "cappadocius",
              text: "Konspiratörerna kastar dig tillbaka. När du reser dig är Claudius uppblåst av blod och makt, och Japheth finns inte mer.",
              effects: [{ type: "legacy", key: "giovanni-1:japheth-dog" }],
            },
          },
        },
        {
          id: "grundarna",
          label: "Slåss på Grundarnas sida.",
          intent: "Göra det du lovade Hardestadt.",
          outcomes: {
            auto: {
              next: "cappadocius",
              text: "Du slåss mot konspiratörerna, kanske mot din skapare. Hardestadt når inte fram till Japheth. Claudius dricker tills det är över.",
              effects: [
                { type: "legacy", key: "giovanni-1:sida:grundarna" },
                { type: "legacy", key: "giovanni-1:japheth-dog" },
              ],
            },
          },
        },
        {
          id: "konspiratorerna",
          label: "Ställ dig i ringen runt Claudius.",
          intent: "Stå med dem som gjorde dig.",
          sin: { level: 3, act: "Höll Grundarna borta medan Claudius drack Japheths själ." },
          outcomes: {
            auto: {
              next: "cappadocius",
              text: "Du håller dem borta. När Claudius släpper Japheth är han uppblåst av blod och makt, och Japheth finns inte mer.",
              effects: [
                {
                  type: "affected",
                  person: "Japheth",
                  key: "karpaterna.japheth",
                  kind: "skada",
                  place: "klostret",
                  note: "En sönderriven munkkåpa i grottan, och en duva med bruten hals.",
                },
                { type: "legacy", key: "giovanni-1:sida:konspiratorerna" },
                { type: "legacy", key: "giovanni-1:japheth-dog" },
              ],
            },
          },
        },
        {
          id: "titta",
          label: "Rör dig inte.",
          intent: "Det här är inte din strid.",
          outcomes: {
            auto: {
              next: "cappadocius",
              effects: [
                { type: "legacy", key: "giovanni-1:sida:ingen" },
                { type: "legacy", key: "giovanni-1:japheth-dog" },
              ],
            },
          },
        },
      ],
    },
    cappadocius: {
      id: "cappadocius",
      present: ["Cappadocius", "Augustus Giovanni", "Claudius Giovanni"],
      notices: [
        {
          when: [{ type: "flag", key: "karpaterna.marianna-bar-skyddet" }],
          text: "Mitt i vinden står Marianna upprätt, med Japheths svepning om axlarna och hans skor på fötterna. Hon går in i virvlarna, där du inte kan följa henne utan att ta det med våld.",
        },
      ],
      text: "Blixten slår ner. Framför mittstolen står Cappadocius, lysande, och vreden i honom driver alla bakåt. ”Claudius Giovanni, vad har du gjort?” ”Det jag bad honom om”, säger Augustus. ”Han har tagit din sons plats. Som jag ska ta din.” ”Mitt blod är inte mitt att ge. Det tillhör Gud.” Augustus kastar sig fram och dricker ur den genomskinliga bröstkorgen, och Cappadocius sluter ögonen och håller honom intill sig. Vinden blir till ett skrik. Ingen kan gå in i virvlarna kring dem.",
      choices: [
        {
          id: "svepningen",
          label: "Svep svepningen om dig och gå in i vinden.",
          intent: "Se vad som händer med hans själ.",
          requires: [{ type: "item", key: "svepningen" }],
          showWhenUnavailable: true,
          lockedText: "Du har inget som skyddar din själ.",
          outcomes: {
            auto: {
              next: "maelstrommen",
              text: "Vindarna blir synliga: själar, tusentals, som jämrar sig när de rusar förbi. Med skorna kan du gå mellan strömmarna.",
              effects: [
                { type: "item", key: "svepningen", state: "active", wear: 3 },
                { type: "item", key: "skorna", state: "active", wear: 3 },
              ],
            },
          },
        },
        {
          id: "tvinga",
          label: "Tvinga dig fram genom vinden med ren styrka.",
          intent: "Hinna fram innan det är för sent.",
          roll: { pool: ["attributes.strength", "abilities.athletics"], difficulty: 9 },
          outcomes: {
            success: {
              next: "maelstrommen",
              text: "Det river i huden som glas. Men du kommer fram.",
              effects: [{ type: "legacy", key: "giovanni-1:trangde-in-i-maelstrommen" }],
            },
            failure: {
              next: "slutet",
              text: "Vinden kastar dig mot klippan. När du ser upp igen är det över.",
            },
          },
        },
        {
          id: "stanna",
          label: "Stanna där du är.",
          intent: "Det här är större än du.",
          outcomes: { auto: { next: "slutet" } },
        },
      ],
    },
    maelstrommen: {
      id: "maelstrommen",
      present: ["Cappadocius", "Augustus Giovanni"],
      text: "Inne i virvlarna är det stilla. Cappadocius kropp löses upp. Kvar finns en liten gnista, och strömmen av själar drar den mot Augustus. Han sträcker ut händerna efter den.",
      choices: [
        {
          id: "duvan",
          label: "Ropa till Marianna: hennes blod är Claudius blod. Duvan ska ha det.",
          intent: "Vända kärlet mot dem som gjorde det, som Lothar och Marianna har berättat.",
          requires: [{ type: "legacy", key: "giovanni-1:visste-om-duvan" }],
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 6 },
          outcomes: {
            success: {
              next: "slutet",
              text: "Hon hör dig genom stormen. Hon drar kniven över handflatan och trycker den mot den krossade duvan i gräset, och blodet som Claudius gav henne vid bordet rinner in i benet och glaset. Gnistan stannar, vänder, som en fågel som har sett fällan, och stiger mot himlen. Augustus ser efter den. Sedan ser han på Marianna, och på dig. Han kommer att minnas er båda.",
              effects: [
                { type: "legacy", key: "giovanni-1:cappadocius-sjal-fri" },
                { type: "legacy", key: "giovanni-1:marianna-blodde-pa-duvan" },
                { type: "legacy", key: "giovanni-1:augustus-minns-dig" },
              ],
            },
            failure: {
              next: "slutet",
              text: "Stormen tar orden. Marianna ser dig, men hon förstår inte förrän det är för sent. Augustus sluter handen om gnistan.",
              effects: [{ type: "legacy", key: "giovanni-1:cappadocius-sjal-fangad" }],
            },
          },
        },
        {
          id: "slappa-fri",
          label: "Ställ dig mellan Augustus och gnistan.",
          intent: "Låta den gamles själ gå dit den vill.",
          roll: { pool: ["attributes.wits", "abilities.survival"], difficulty: 8 },
          outcomes: {
            success: {
              next: "slutet",
              text: "Gnistan stiger, mot strömmen, upp och bort i natten. Augustus skriker.",
              effects: [{ type: "legacy", key: "giovanni-1:cappadocius-sjal-fri" }],
            },
            failure: {
              next: "slutet",
              text: "Du är för långsam. Augustus sluter handen om gnistan, och skrattar.",
              effects: [{ type: "legacy", key: "giovanni-1:cappadocius-sjal-fangad" }],
            },
          },
        },
        {
          id: "dricka-sjalv",
          label: "Grip efter en flisa av den gamle medan det finns något kvar.",
          intent: "Ta en bit av det som Augustus vill ha allt av.",
          risk: "Det som tas här kommer aldrig tillbaka till honom. Och någon i strömmen ser vem som tog.",
          sin: { level: 1, act: "Drack av Cappadocius i Maelströmmen." },
          roll: { pool: ["virtues.self_control"], difficulty: 8 },
          // Ingen garanterad förlust längre (redaktionella genomgången 13 december): ett lyckat slag ger en flisa
          // med en skuld, ett misslyckat ger det gamla utfallet.
          outcomes: {
            success: {
              next: "slutet",
              sin: { level: 1, act: "Drack av Cappadocius i Maelströmmen." },
              text: "Du sluter handen om en flisa av gnistan, inte mer än en droppe, och den bränner sig in i handflatan. Augustus ser det. Han ser dig. Det du har tagit sitter kvar i dig som en andra puls, och någon i strömmen av själar har lagt märke till dig. En av de döda kommer att vilja ha något tillbaka.",
              effects: [
                {
                  type: "affected",
                  person: "Cappadocius",
                  key: "karpaterna.cappadocius",
                  kind: "skada",
                  place: "klostret",
                  note: "Det du tog av honom kommer aldrig tillbaka till honom, var han än är.",
                },
                { type: "legacy", key: "giovanni-1:flisa-av-cappadocius" },
                { type: "legacy", key: "giovanni-1:skuld-till-de-doda" },
                { type: "legacy", key: "giovanni-1:cappadocius-sjal-fangad" },
              ],
            },
            failure: {
              next: "slutet",
              sin: { level: 1, act: "Drack av Cappadocius i Maelströmmen." },
              text: "Blodet bränner som Augustus sa. Du får i dig en klunk, kanske två, innan det tar dig och kastar ut dig ur vinden. Något av honom finns kvar i dig. Du vet inte vad.",
              effects: [
                {
                  type: "affected",
                  person: "Cappadocius",
                  key: "karpaterna.cappadocius",
                  kind: "skada",
                  place: "klostret",
                  note: "Det du tog av honom kommer aldrig tillbaka till honom, var han än är.",
                },
                { type: "legacy", key: "giovanni-1:drack-av-cappadocius" },
                { type: "legacy", key: "giovanni-1:cappadocius-sjal-fangad" },
              ],
            },
          },
        },
        {
          id: "dra-ut",
          label: "Släpp gnistan, och dra Marianna ur strömmen innan den tar henne med.",
          intent: "Rädda den som går att rädda, i stället för den som inte går.",
          roll: { pool: ["attributes.strength", "virtues.courage"], difficulty: 7 },
          outcomes: {
            success: {
              next: "slutet",
              text: "Hon har redan börjat lösas upp i kanterna, som de andra själarna. Du tar henne i handlederna och drar, och strömmen släpper henne med ett ljud som en våg. Bakom er sluter Augustus handen om gnistan. Marianna ser på dig. Hon vet vad du lät bli för hennes skull.",
              effects: [
                { type: "legacy", key: "giovanni-1:drog-marianna-ur-stromen" },
                { type: "legacy", key: "giovanni-1:cappadocius-sjal-fangad" },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "karpaterna.marianna-stromen",
                  kind: "hjalp",
                  place: "klostret",
                  note: "Marianna drogs ur strömmen av själar i Maelströmmen, av någon som släppte gnistan för hennes skull.",
                },
              ],
            },
            failure: {
              next: "slutet",
              text: "Du får tag i hennes ärm, och den rinner mellan fingrarna som rök. Men hon ser dig försöka. Strömmen kastar ut er båda åt varsitt håll, och Augustus sluter handen om gnistan.",
              effects: [
                { type: "legacy", key: "giovanni-1:forsokte-dra-ut-marianna" },
                { type: "legacy", key: "giovanni-1:cappadocius-sjal-fangad" },
              ],
            },
          },
        },
      ],
    },
    slutet: {
      id: "slutet",
      present: ["Marianna"],
      text: "Vinden lägger sig. Cappadocius finns inte mer. Där han stod ligger bara en stenstol, tom. En munk står fortfarande upprätt mitt i trädgården, med en svepning om axlarna: Marianna. Andarna seglar bort i natten. Maelströmmen är borta, och det som var början på något som ska vara i fem hundra år är slut.",
      choices: [
        {
          id: "ga",
          label: "Gå ut ur trädgården innan någon frågar var du stod.",
          intent: "Överleva det som kommer efter.",
          outcomes: {
            auto: {
              next: "motet",
              text: "Du går ut genom klosterporten medan munkarna fortfarande ber för den som inte längre finns. Ingen frågar var du stod. Någon kommer att fråga, om hundra år eller två, men inte i natt.",
            },
          },
        },
        {
          id: "stanna",
          label: "Stanna hos Marianna.",
          intent: "Inte vara ensam med det här.",
          outcomes: {
            auto: {
              next: "motet",
              text: "Ni står bredvid varandra tills gryningen tvingar er ner i katakomberna. Ingen av er säger något. Hon håller din hand som om den vore det enda i trädgården som fortfarande är varmt, fast ingen av er är det längre.",
              effects: [{ type: "legacy", key: "giovanni-1:stannade-hos-marianna" }],
            },
          },
        },
      ],
    },
    motet: {
      id: "motet",
      present: ["Hardestadt", "Mistress Fanchon", "Rafael de Corazón", "Claudius Giovanni"],
      text: "Natten efter står Claudius i kedjor mitt i Hardestadts kartrum, med dödskallen i guld fortfarande om halsen. Grundarna sitter runt bordet, alla sju, och för första gången sitter också andra med dem: sändebud från klanerna som inte var där i trädgården. Det är det första riktiga mötet av något som ännu inte har ett namn. ”De äger blodslinjen nu”, säger Mistress Fanchon och ser på Claudius med något som liknar beundran. ”Han drack sin far och sin farfar. Det finns ingen över honom längre.” Familjen Giovanni har redan skickat bud: de vill ha honom tillbaka, och de erbjuder sitt stöd för förbundet i gengäld. Hardestadt vänder sig mot dig. ”Du var där. Säg vad du tycker. Jag lovar inte att lyssna.”",
      choices: [
        {
          id: "kedjorna",
          label: "Säg att han ska sitta i kedjor tills solen har lärt honom ånger.",
          intent: "Låta straffet vara lika långt som det han tog.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hardestadt nickar långsamt. ”Ett torn i Frankrike”, säger han. ”Med ett fönster mot söder.” Claudius ser på dig, och han ler, och han säger ingenting. Han kommer att sitta där i fyrahundra år. Han kommer att minnas vem som föreslog fönstret.",
              effects: endOfPart([
                { type: "legacy", key: "giovanni-1:motet:kedjorna" },
                { type: "legacy", key: "giovanni-1:claudius-minns-fonstret" },
              ]),
            },
          },
        },
        {
          id: "familjen",
          label: "Säg att familjen ska få honom. Ett förbund behöver vänner, också sådana.",
          intent: "Köpa Giovannis stöd åt det som håller på att födas.",
          outcomes: {
            auto: {
              next: "END",
              text: "Rafael de Corazón applåderar, tre gånger, långsamt. ”Hon förstår”, säger han. Giovanni förlorade slaget i trädgården och vann kriget i kartrummet, och du var den som höll i pennan. Claudius blir hämtad i en svart vagn tre nätter senare. Han kör förbi dig i porten och lyfter på hatten.",
              effects: endOfPart([{ type: "legacy", key: "giovanni-1:motet:familjen" }]),
            },
          },
        },
        {
          id: "nad",
          label: "Be om nåd för de andra konspiratörerna. De var tolv. Bara en av dem drack.",
          intent: "Skilja den skyldige från dem som bara satt vid samma bord.",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Det blir tyst runt bordet. Adana de Sforza, som aldrig kan bestämma sig, bestämmer sig och ställer sig bakom dig. Det räcker. De andra konspiratörerna döms till fångenskap, inte till solen. Hardestadt ser på dig länge efteråt och säger: ”Du kommer att bli besvärlig.” Han menar det som en komplimang, nästan.",
              effects: endOfPart([
                { type: "legacy", key: "giovanni-1:motet:nad" },
                {
                  type: "xp",
                  reason: "mercy",
                  source: "valet/motet",
                  part: 1,
                  note: "Bad om nåd för konspiratörerna inför Grundarna.",
                },
              ]),
            },
            failure: {
              next: "END",
              text: "Hardestadt skrattar. ”Nåd”, säger han, ”är vad man ger dem som inte kan skada en igen.” Men han minns att du bad, och Adana de Sforza minns det också.",
              effects: endOfPart([
                { type: "legacy", key: "giovanni-1:motet:bad-om-nad" },
                {
                  type: "xp",
                  reason: "mercy",
                  source: "valet/motet",
                  part: 1,
                  note: "Bad om nåd för konspiratörerna inför Grundarna.",
                },
              ]),
            },
          },
        },
      ],
    },
  },
};
