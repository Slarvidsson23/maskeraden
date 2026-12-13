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
    grundarna: {
      id: "grundarna",
      present: ["Hardestadt", "Mästarinnan Fanchon"],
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
      text: "Japheth är blek och tunn av fasta, och talar långsamt. Han vet vem Claudius är. Han tänker möta honom ändå. ”Min fader har bett mig förlåta. Det gör jag.” När du frågar om Maelströmmen ser han länge på dig. ”En mäktig Maelström kommer till de dödas land, så stark att den känns också här. Bara den vars själ är skyddad står emot andevindarna. Bara den vars fötter är skyddade kan gå där.”",
      choices: [
        {
          id: "vill-att-du-lever",
          label: "Säg att du vill att han ska leva.",
          intent: "Göra något för den som inte tänker försvara sig.",
          outcomes: {
            auto: {
              next: "veckan",
              text: "”Jag kan inte gå emot min faders vilja och slåss. Men jag kan alltid hjälpa den som behöver.” Han öppnar en enkel träask och tar fram svepningar och slitna tygskor. ”Kanske hjälper de dig i Maelströmmen, som de hjälpte Noa.”",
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
      choices: [
        {
          id: "vanta",
          label: "Stå kvar och se på.",
          intent: "Inte avslöja var du står förrän du måste.",
          outcomes: { auto: { next: "kyssen" } },
        },
      ],
    },
    kyssen: {
      id: "kyssen",
      present: ["Japheth", "Claudius Giovanni", "Augustus Giovanni"],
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
              next: "END",
              text: "Del I är slut. Det du gjorde följer med.",
              effects: endOfPart([]),
            },
          },
        },
        {
          id: "stanna",
          label: "Stanna hos Marianna.",
          intent: "Inte vara ensam med det här.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ni står bredvid varandra tills gryningen tvingar er ner i katakomberna. Ingen av er säger något. Del I är slut. Det du gjorde följer med.",
              effects: endOfPart([{ type: "legacy", key: "giovanni-1:stannade-hos-marianna" }]),
            },
          },
        },
      ],
    },
  },
};
