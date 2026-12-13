/**
 * Giovannikrönikan, del I, akt II: I de dödas salar (G7). Två låsta berättelser.
 *
 * Borgen: kedjorna och den mörklagda vagnen, cellen och solstrålen, Hardestadts förhör, Grundarnas rådslag om
 * rollens öde, Durga Syns ägg och Roderigo som förklarar vad hon har blivit. Där låses disciplinerna upp.
 *
 * Lejonet: Hardestadts order, stråtrövarna på vägen, återseendet med konspiratörerna på Lejonets värdshus, planen mot
 * Japheth, broder Clements bakhåll och ankomsten till S:t Timoteus kloster.
 *
 * Texten är skriven på nytt nära boken. Strykningar: barnet på Lejonets värdshus finns inte med; Rafaels intresse för
 * en fånge är borta. Det mörka kommer av valen.
 */
import type { Story } from "../../../rules-engine/src/index.ts";

const GRUNDARNA = [
  "Hardestadt",
  "Mästarinnan Fanchon",
  "Josef von Bauren",
  "Rafael de Corazón",
  "Milov Petrenkov",
  "Camilla",
  "Adana de Sforza",
];

export const BORGEN: Story = {
  id: "borgen",
  version: 1,
  era: "1444",
  locked: true,
  title: "I de dödas salar",
  teaser: "Kedjor, en mörk vagn och en borg du inte känner.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  themes: ["violence", "torture"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "karpaterna.anfallet" },
    { type: "flag", key: "karpaterna.akt2-borgen", value: false },
  ],
  entry: "vagnen",
  nodes: {
    vagnen: {
      id: "vagnen",
      text: "Samma slags vagn som förde dig till herresätet, men nu är luckorna stängda och fastspikade. Det kommer inte in en strimma ljus. ”Jag ber om ursäkt för att den här resan inte blir lika bekväm som den förra”, säger Roderigo innan dörren slås igen. Med dig i mörkret sitter tre soldater med blicken långt borta och långa järnstänger med knivar i ändarna. De tappar dig på blod, lite i taget, och sparar det i krus med kork i.",
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-1:holl-dorren-for-paul" }],
          text: "En av soldaterna var i källartrappan. Han nickar kort åt dig när ingen ser. Han har inte sagt något om dörren, och han tänker inte göra det.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:visade-roderigo-vagen" }],
          text: "Du är inte ensam i mörkret. Några av de andra gästerna sitter med dig, i kedjor men vid liv, för att du visade Roderigo var de var.",
        },
      ],
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:gav-upp" }],
          text: "Samma slags vagn som förde dig till herresätet, men nu är luckorna stängda och fastspikade. ”Jag ber om ursäkt för att den här resan inte blir lika bekväm som den förra”, säger Roderigo. Med dig i mörkret sitter tre soldater med långa järnstänger med knivar i ändarna. De andra fångarna tappar de på blod, lite i taget. Dig rör de inte. Du gav dig, och det har någon sagt till dem.",
        },
      ],
      choices: [
        {
          id: "fraga",
          label: "Fråga soldaterna vem de tjänar.",
          intent: "Förstå vart du förs.",
          outcomes: {
            auto: {
              next: "cellen",
              text: "”Herren Hardestadt”, säger en av dem. När du frågar igen sticker han stången i dig, inte djupt, och du slutar fråga. Resan tar resten av natten och hela nästa dag.",
            },
          },
        },
        {
          id: "tiga",
          label: "Var tyst och lyssna på hjulen.",
          intent: "Spara krafterna.",
          outcomes: {
            auto: {
              next: "cellen",
              text: "Du räknar stenarna under hjulen tills du tappar räkningen. Resan tar resten av natten och hela nästa dag.",
            },
          },
        },
      ],
    },
    cellen: {
      id: "cellen",
      text: "Borgen klamrar sig fast vid en brant sluttning. Ett dussin vakter med flammande facklor för dig nedför en smal, vindlande trappa till ett stort, kvavt rum med ruttnande halm och kedjor i väggen. Högt upp i ytterväggen finns en smal glugg. När morgonen kommer faller en tunn stråle solljus genom den, långt ovanför ditt huvud. Den kryper nedåt längs väggen, mot dig.",
      choices: [
        {
          id: "se-pa",
          label: "Håll blicken på strålen.",
          intent: "Inte låta den komma utan att du ser den.",
          roll: { pool: ["virtues.courage"], difficulty: 7 },
          outcomes: {
            success: {
              next: "forhoret",
              text: "Den kommer närmare hela förmiddagen. En bit ovanför din axel bleknar den och försvinner. Du har inte skrikit.",
            },
            failure: {
              next: "forhoret",
              text: "Du drar i kedjorna tills handlederna blöder och skriker åt vakterna. ”Tyst, ditt helvetesyngel, eller vi tar elden till dig!” Strålen bleknar en bit ovanför din axel. Du skäms efteråt, men inte mycket.",
              effects: [{ type: "legacy", key: "giovanni-1:skrek-mot-solen" }],
            },
          },
        },
      ],
    },
    forhoret: {
      id: "forhoret",
      present: GRUNDARNA,
      text: "När månen har gått upp slås dörren upp. En lång, kraftig man med mörkt hår och intensiva ögon kliver in, följd av sex andra. ”Se här, de stora konspiratörerna”, säger Hardestadt och bugar spefullt. ”Straffet för ert brott mot Kains traditioner är en långsam död i solen. Men svarar ni sanningsenligt kan jag erbjuda en snabb och smärtfri. Ett beundransvärt erbjudande.” Hans handske är full av vassa piggar.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:piskade-tjanaren" }],
          text: "När månen har gått upp slås dörren upp. Hardestadt kliver in, följd av sex andra, och efter dem en man med bandage under skjortan. Du känner igen honom: tjänaren du piskade åt Lady Jadviga. ”Du slog en av mina spioner, din dåre”, säger Hardestadt. ”Är det den här hunden som skadade dig?” ”Ja”, säger mannen. Han ser på dig länge innan han säger något mer.",
        },
      ],
      choices: [
        {
          id: "sigillet",
          label: "Lägg Giovannis sigillstamp på golvet framför honom.",
          intent: "Visa vem som höll i middagen, med något han inte kan avfärda.",
          requires: [{ type: "item", key: "giovannis-sigill" }],
          outcomes: {
            auto: {
              next: "durga",
              text: "Han tystnar. Han tar upp stampen och vänder den i handen, och de sex bakom honom ser på den. Vaxet i skårorna är färskt. Hardestadt slår dig inte. Han frågar i stället, en gång, och lyssnar på svaret. Fanchon skriver. Sigillet behåller han.",
              effects: [
                { type: "item", key: "giovannis-sigill", drop: true },
                { type: "legacy", key: "giovanni-1:visade-sigillet" },
                { type: "legacy", key: "giovanni-1:berattade-for-grundarna" },
              ],
            },
          },
        },
        {
          id: "medfangarna",
          label: "Påminn honom om att du gav dig, och be att de andra fångarna behandlas som du.",
          intent: "Använda det enda du har vunnit till att skydda någon annan.",
          requires: [{ type: "legacy", key: "giovanni-1:gav-upp" }],
          outcomes: {
            auto: {
              next: "durga",
              text: "Hardestadt ser på dig som på en hund som har talat. Sedan ser han på Roderigo, som nickar en gång. Fångarna som gav sig får vatten och slipper järnstängerna. Hardestadt slår dig inte. Men han kommer att minnas att du har någon du vill skydda, och han kommer att använda det.",
              effects: [
                { type: "flag", key: "karpaterna.skyddade-medfangar", value: true },
                { type: "legacy", key: "giovanni-1:bad-for-medfangarna" },
              ],
            },
          },
        },
        {
          id: "kedjan",
          label: "Säg att du talar, när han har släppt kedjan på fången bredvid dig.",
          intent: "Köpa någon annans frihet med det du vet, och stå till svars för den personen.",
          roll: { pool: ["attributes.manipulation", "abilities.expression"], difficulty: 7 },
          outcomes: {
            success: {
              next: "durga",
              text: "Han tänker efter, och sedan ger han ett tecken. Kedjan på kvinnan bredvid dig faller. Hon heter Ilona, vävardottern med den snabba tungan, och hon ser på dig när de leder ut henne. Du talar. Du står till svars för henne nu.",
              effects: [
                { type: "flag", key: "karpaterna.ilona-fri", value: true },
                { type: "legacy", key: "giovanni-1:kopte-ilonas-kedja" },
                {
                  type: "affected",
                  person: "Ilona",
                  key: "karpaterna.ilona-kedjan",
                  kind: "hjalp",
                  place: "borgen",
                  note: "Ilona fick kedjan släppt i Hardestadts tortyrkammare, för att en medfånge köpte det med det hon visste.",
                },
              ],
            },
            failure: {
              next: "durga",
              text: "Han säger nej, öppet, så att alla hör. Men kvinnan bredvid dig, Ilona, har hört att du försökte. Hon säger ingenting. Hon ser på dig.",
              effects: [{ type: "legacy", key: "giovanni-1:forsokte-kopa-ilonas-kedja" }],
            },
          },
        },
        {
          id: "oskyldig",
          label: "Säg att du inte vet något om någon sammansvärjning.",
          intent: "Säga sanningen, fast han inte vill höra den.",
          outcomes: {
            auto: {
              next: "durga",
              text: "Han skrattar högt och slår dig över ansiktet med baksidan av handsken. ”Ni sammansvurna är så ömkligt roliga små lögnare!”",
            },
          },
        },
        {
          id: "beratta",
          label: "Berätta allt du såg på herresätet: vem som satt var, och vad de sa.",
          intent: "Köpa dig tid med det enda du har.",
          roll: { pool: ["attributes.intelligence", "abilities.alertness"], difficulty: 6 },
          outcomes: {
            success: {
              next: "durga",
              text: "Du minns mer än du trodde: namnen, skålarna, vem som sa vad om vem. Mästarinnan Fanchon skriver. Hardestadt lyssnar utan att avbryta, och slår dig inte.",
              effects: [{ type: "legacy", key: "giovanni-1:berattade-for-grundarna" }],
            },
            failure: {
              next: "durga",
              text: "Det du minns är blod och skrik. Han slår dig när du börjar om.",
            },
          },
        },
      ],
    },
    durga: {
      id: "durga",
      present: [...GRUNDARNA, "en gammal kvinna"],
      text: "Till sist kedjas alla fångar fast i tortyrkammaren. ”Gamla mor”, säger Hardestadt till en gammal kvinna i hörnet, ”vad säger du om det här packet?” Hon går från fånge till fånge och muttrar på ett språk du inte förstår. ”Vet den lilla något om en sammansvärjning mot kappadociern? Säg sanningen till gamla Durga Syn, min duva.” Hon rispar din kind med en nagel och smakar på blodet.",
      notices: [
        {
          when: [{ type: "flag", key: "karpaterna.skyddade-medfangar" }],
          text: "Durga Syn stannar längre framför dig än framför de andra. Hon har sett vem som bad för de andra fångarna, och hon nickar för sig själv.",
        },
        {
          when: [{ type: "flag", key: "karpaterna.ilona-fri" }],
          text: "Ilona står vid dörren, fri från kedjan, och ser på när Durga Syn går från fånge till fånge. När den gamla kvinnan kommer till dig säger Ilona något på ungerska, lågt, och Durga skrattar.",
        },
      ],
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.synoveas-blommor" }],
          text: "Till sist kedjas alla fångar fast i tortyrkammaren. ”Gamla mor”, säger Hardestadt till en gammal kvinna i hörnet. Du känner igen henne. Det är tiggerskan från Röda lammet, hon som gav dig vildblommor och sa att tretton är ett dåligt tal till bords. Här heter hon Durga Syn, och Grundarna låter henne tala. Hon rispar din kind med en nagel, smakar på blodet och blinkar åt dig, så kort att ingen annan ser det.",
        },
      ],
      choices: [
        {
          id: "vanta",
          label: "Vänta på vad hon säger.",
          intent: "Hon kanske är det enda som står mellan dig och solen.",
          outcomes: {
            auto: {
              next: "radslaget",
              text: "”Ingen av dina små kycklingar är en tupp, min unge jätte”, säger hon. ”De vet ingenting om vår värld. De förstår inte ens att de har kläckts på nytt.”",
            },
          },
        },
      ],
    },
    radslaget: {
      id: "radslaget",
      present: [...GRUNDARNA, "Durga Syn"],
      text: "”Upp på taket med dem, då”, säger Hardestadt, uttråkad. ”Solen går upp om några timmar.” Mästarinnan Fanchon vill hellre blodsbinda er och använda er. Josef von Bauren håller med henne: ni är starka, ni skulle bli goda slavar. Rafael säger att ni är okunniga och kan avslöja dem alla. Milov vill se er brinna. Adana de Sforza säger ingenting. Camilla byter sida två gånger medan de grälar, och skrattar varje gång. Ingen ser på er.",
      choices: [
        {
          id: "tala",
          label: "Säg att ni kan vara till nytta, och att ni inte valde det som gjordes med er.",
          intent: "Få dem att se er.",
          roll: { pool: ["attributes.manipulation", "abilities.expression"], difficulty: 8 },
          outcomes: {
            success: {
              next: "agget",
              text: "Det blir tyst en stund. Mästarinnan Fanchon ser på dig med något som liknar intresse. Sedan börjar de gräla igen, men nu om hur ni ska användas, inte om ni ska brinna.",
              effects: [{ type: "legacy", key: "giovanni-1:talade-infor-grundarna" }],
            },
            failure: {
              next: "agget",
              text: "Hardestadt ser inte ens åt ditt håll. Grälet fortsätter som om du inte hade sagt något.",
            },
          },
        },
        {
          id: "tyst",
          label: "Tig. De som bestämmer här lyssnar inte på kedjade.",
          intent: "Inte dra deras vrede till dig.",
          outcomes: { auto: { next: "agget" } },
        },
      ],
    },
    agget: {
      id: "agget",
      present: [...GRUNDARNA, "Durga Syn"],
      text: "Grälet stiger tills Durga Syn säger, lågt: ”Dårar allihop.” Rummet tystnar. ”Ni slösar bort det Gud har lagt framför er. Ser ni inte att de här är de perfekta spionerna?” Hon tar fram ett hönsägg, värpt i gryningen, och för det över varje fånges huvud och ber er kyssa det. Sedan knäcker hon det i en skål. Det som rinner ut är blod.",
      choices: [
        {
          id: "kyssa",
          label: "Kyss ägget när det kommer till dig.",
          intent: "Låta henne göra vad hon vill göra.",
          outcomes: {
            auto: {
              next: "anatema",
              text: "Till och med Hardestadt ser förvånad ut. ”Era spådomar har inte slagit fel än”, säger han till slut. ”Men jag litar inte på er. Så får det bli.”",
              effects: [{ type: "legacy", key: "giovanni-1:durga-syns-agg" }],
            },
          },
        },
      ],
    },
    anatema: {
      id: "anatema",
      present: [...GRUNDARNA, "Durga Syn"],
      text: "Hardestadt ser på er, en i taget. ”I kväll, den femte april 1444, förklarar jag Giovanni och hans medsammansvurna fredlösa. Aldrig mer ska Kains barn ge dem skydd. Och ni ska bli våra hundar. Ni ska jaga era fäder och mödrar, och förinta dem som gav er liv mot lagen. Gör ni det inte delar ni deras öde.” Han går, och de andra efter honom. Durga Syn stannar i dörren. ”Måtte ni rättfärdiga min tro på er. Kom tillbaka och berätta.”",
      choices: [
        {
          id: "roderigo",
          label: "Vänta i kedjorna.",
          intent: "Se vad som kommer härnäst.",
          outcomes: {
            auto: {
              next: "roderigo",
              text: "Det dröjer en stund. Sedan kommer Roderigo in med två tjänare och nycklar. ”Bra gjort, allihop. Jag är glad att han skonade er.”",
              effects: [
                { type: "condition", kind: "chained", on: false },
                { type: "blood", amount: 5 },
              ],
            },
          },
        },
      ],
    },
    roderigo: {
      id: "roderigo",
      present: ["Roderigo"],
      text: "Tjänarna bär in varmt vatten och rena kläder, sådana som hantverkare bär. Roderigo binder dina sår och leder dig genom katakomberna till ett rum med ett långt bord och stora fat med människoblod. Hungern är större än något du känt. ”Jag måste berätta vad du har blivit”, säger han medan du dricker. ”Du lever inte längre. Du hör till de fördömda nu, de vandrande döda. Du har krafter i blodet som du ännu inte vet om, och om ingen förgör dig fortsätter du för alltid.”",
      choices: [
        {
          id: "fraga-allt",
          label: "Fråga om allt: solen, elden, pålen, blodet och vad du kan.",
          intent: "Förstå vad du är.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han svarar på allt, tålmodigt, som en präst som förklarar katekesen. Om torpor, om pålar, om blodsband, om hur blodet kan göra dig snabbare, starkare, svårare att döda. Medan han talar känner du det röra sig i dig, något som har väntat på att få ett namn.",
              effects: [
                { type: "unlock_disciplines" },
                { type: "legacy", key: "giovanni-1:roderigo-forklarade" },
                { type: "flag", key: "karpaterna.akt2-borgen", value: true },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "tyst-vid-bordet",
          label: "Säg ingenting. Låt honom tala.",
          intent: "Hungern först, frågorna sedan.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han låter dig dricka tills hungern lägger sig. Sedan berättar han ändå, långsamt, och du lyssnar med blod på hakan. Någonstans i dig vaknar något som har väntat på att få ett namn.",
              effects: [
                { type: "unlock_disciplines" },
                { type: "flag", key: "karpaterna.akt2-borgen", value: true },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};

export const LEJONET: Story = {
  id: "lejonet",
  version: 1,
  era: "1444",
  locked: true,
  title: "Hundarna",
  teaser: "Hardestadt har ett uppdrag åt er, och ni kan inte säga nej.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  themes: ["violence", "compulsion"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "karpaterna.akt2-borgen" },
    { type: "flag", key: "karpaterna.akt2-klostret", value: false },
  ],
  entry: "ordern",
  nodes: {
    ordern: {
      id: "ordern",
      present: ["Hardestadt", "Rafael de Corazón", "Roderigo"],
      text: "Kartrummet är fullt av handelsvägar och gränser som inte står på någon människas karta. ”Du är liten, omogen och naiv, och de andra som lever efter natten i herresätet är inte bättre”, säger Hardestadt. ”Men du ska till Lejonets värdshus, där de fredlösa gömmer sig. Anfall inte. Be att de tar tillbaka dig. Säg att du rymde genom att ta Roderigo, och att han lyder dig. Låt dem inte döda honom. Ta reda på när de tänker slå mot Japheth, och berätta det för mig.” Rafael kliver fram och talar om Maskeraden med sin vackra röst: människorna får aldrig veta. Inte för er skull, utan för allas.",
      choices: [
        {
          id: "lyda",
          label: "Säg att ni gör som han säger.",
          intent: "Leva vidare.",
          outcomes: {
            auto: {
              next: "jadviga-hemligheten",
            },
          },
        },
        {
          id: "fraga-varfor",
          label: "Fråga varför Grundarna inte tar dem själva.",
          intent: "Förstå vad ni egentligen ska användas till.",
          outcomes: {
            auto: {
              next: "jadviga-hemligheten",
              text: "”Dårar! Tror ni inte att jag kunde ta dem om jag ville?” Han lugnar sig. ”Ibland är min spion inte särskilt väl underrättad. Det angår inte er.”",
              effects: [{ type: "legacy", key: "giovanni-1:hardestadt-har-en-spion" }],
            },
          },
        },
      ],
    },
    "jadviga-hemligheten": {
      id: "jadviga-hemligheten",
      present: ["Hardestadt"],
      text: "När tjänarna lägger reskappor över era axlar kommer Hardestadt fram igen, medan de andra Grundarna står och talar en bit bort. ”En sak till. Den första av dem ni förgör ska vara Lady Jadviga Almanov. Hon är farlig. Utan att hon är borta lyckas ni inte.” Han ser inte på dig när han säger det.",
      choices: [
        {
          id: "nicka",
          label: "Nicka.",
          intent: "Inte visa vad du tänker.",
          outcomes: {
            auto: {
              next: "stratrovarna",
              effects: [{ type: "legacy", key: "giovanni-1:fick-order-om-jadviga" }],
            },
          },
        },
      ],
    },
    stratrovarna: {
      id: "stratrovarna",
      present: ["Roderigo"],
      text: "Roderigo kör. En kvarts mil från värdshuset ligger ett fällt träd över vägen. Sex män med svärd kastar sig ut ur skogen. ”Stanna och lämna ut!” De har ingen aning om vad som sitter i vagnen.",
      choices: [
        {
          id: "kampa",
          label: "Kliv ut och möt dem.",
          intent: "Se vad ditt nya blod kan.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 6 },
          outcomes: {
            success: {
              next: "fangen",
              text: "Det är för lätt. Du är snabbare och starkare än du någonsin varit, och de är bara män. Två flyr. En ligger kvar och lever.",
            },
            failure: {
              next: "fangen",
              text: "Du är starkare än de, men du vet inte hur man använder det än. Roderigo får göra det mesta. En av dem ligger kvar och lever.",
            },
          },
        },
      ],
    },
    fangen: {
      id: "fangen",
      text: "Mannen säger att en främling betalade dem för att anfalla vagnen. De skulle bränna eller spetsa alla som reste i den, med de oljade facklorna som ligger i lägret. Främlingen var en adelsman med ett ärr längs högra sidan av ansiktet.",
      choices: [
        {
          id: "slappa",
          label: "Låt honom gå.",
          intent: "Han har sagt det han vet.",
          outcomes: {
            auto: {
              next: "lejonet",
              effects: [
                { type: "legacy", key: "giovanni-1:lothar-ville-brann-oss" },
                { type: "legacy", key: "giovanni-1:slappte-fangen" },
              ],
            },
          },
        },
        {
          id: "dricka",
          label: "Drick av honom.",
          intent: "Hungern talar.",
          sin: { level: 7, act: "Drack av en tillfångatagen stråtrövare." },
          outcomes: {
            auto: {
              next: "lejonet",
              text: "Han skriker inte länge. Du stannar innan han dör. Det var nära.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "legacy", key: "giovanni-1:lothar-ville-brann-oss" },
                {
                  type: "affected",
                  person: "Stråtrövaren",
                  key: "karpaterna.stratrovaren",
                  kind: "skada",
                  place: "lejonet",
                  note: "Han låg kvar vid det fällda trädet, blek och kall, men levande.",
                },
              ],
            },
          },
        },
      ],
    },
    lejonet: {
      id: "lejonet",
      text: "Lejonets värdshus är byggt av sten och liknar mer ett litet herresäte. Skylten säger att det grundades 1378. Inne i den stora salen brinner små eldar i två jättelika eldstäder. En gammal man vid en pulpet ser upp, kastar en blick mot ett tomt bord och återgår till sitt arbete utan att hälsa. Han heter Geppen, och han lyder någon annan än sig själv.",
      choices: [
        {
          id: "vanta",
          label: "Sätt dig vid det tomma bordet och vänta.",
          intent: "Låta dem komma till dig.",
          outcomes: {
            auto: {
              next: "konspiratorerna",
              effects: [{ type: "move", place: "lejonet", reason: "travel", note: "Roderigo körde er hit." }],
            },
          },
        },
      ],
    },
    konspiratorerna: {
      id: "konspiratorerna",
      present: ["Claudius Giovanni", "Lothar", "din skapare"],
      text: "De kommer ner från övervåningen en efter en, och den sista är din skapare. Claudius ser på dig som på en hund som har sprungit hem. ”Du rymde?” Lothar står bakom honom. Ärret i hans ansikte drar när han ser Roderigo.",
      choices: [
        {
          id: "ljuga",
          label: "Säg att du rymde och tog Roderigo, och att han nu lyder dig.",
          intent: "Göra som Hardestadt sa.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "planen",
              text: "Claudius skrattar och slår ut med armarna. ”Mina barn kommer hem!” Lothar säger ingenting.",
              effects: [{ type: "legacy", key: "giovanni-1:lurade-claudius" }],
            },
            failure: {
              next: "planen",
              text: "Claudius ser länge på dig. ”Vi får se”, säger han. Sedan ler han ändå. ”Ni kommer i rätt tid.”",
              effects: [{ type: "legacy", key: "giovanni-1:claudius-misstror" }],
            },
          },
        },
        {
          id: "lejd",
          label: "Säg att Grundarna skickade er, och begär fri lejd åt Roderigo.",
          intent: "Skydda Roderigo för stunden, och visa Claudius att Grundarna har en avhoppare.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "planen",
              text: "Claudius skrattar åt Hardestadts dumhet, och han lovar inför Lothar att kusken inte ska röras så länge han kör åt er. Lothar ser på Roderigo som på en hund han ska hämta senare. Men han har hört löftet.",
              effects: [
                { type: "flag", key: "karpaterna.roderigo-lejd", value: true },
                { type: "legacy", key: "giovanni-1:roderigo-fick-lejd" },
                { type: "legacy", key: "giovanni-1:sa-sanningen-till-claudius" },
              ],
            },
            failure: {
              next: "planen",
              text: "Claudius skrattar, men han lovar ingenting. Roderigo får stanna, säger han, så länge han är användbar. Roderigo ser på dig, och han vet att du försökte.",
              effects: [{ type: "legacy", key: "giovanni-1:sa-sanningen-till-claudius" }],
            },
          },
        },
        {
          id: "sanning",
          label: "Säg som det är: att Grundarna skickade er.",
          intent: "Inte vara någons hund.",
          outcomes: {
            auto: {
              next: "planen",
              text: "Det blir tyst. Sedan skrattar Claudius, högt. ”Hardestadt skickar mina egna barn att spionera på mig! Då ska ni få något att berätta för honom.”",
              effects: [{ type: "legacy", key: "giovanni-1:sa-sanningen-till-claudius" }],
            },
          },
        },
      ],
    },
    planen: {
      id: "planen",
      present: ["Claudius Giovanni", "Lothar", "din skapare"],
      text: "Om en vecka ska Claudius möta sin skapare, Japheth, och Cappadocius själv, i trädgården vid S:t Timoteus kloster. De tror att han kommer för att be om förlåtelse. ”Och ni”, säger Claudius, ”ska bära bud dit. Säg att jag kommer, och att jag kommer ensam.”",
      choices: [
        {
          id: "ta-budet",
          label: "Ta emot budet.",
          intent: "Komma nära Cappadocius.",
          outcomes: {
            auto: {
              next: "bakhallet",
              effects: [{ type: "legacy", key: "giovanni-1:bar-claudius-bud" }],
            },
          },
        },
        {
          id: "tappa",
          label: "Ta emot budet, och se till att det förseglade brevet går förlorat på vägen.",
          intent: "Varna klostret själv, och riskera hela täckhistorien.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "bakhallet",
              text: "Vid ett vadställe glider brevet ur din hand och flyter bort med strömmen, och Roderigo ser det hända. Han säger ingenting. Du har inget brev att visa nu, bara det du själv säger när du kommer fram.",
              effects: [
                { type: "flag", key: "karpaterna.klostret-varnat", value: true },
                { type: "legacy", key: "giovanni-1:tappade-claudius-brev" },
              ],
            },
            failure: {
              next: "bakhallet",
              text: "Du släpper brevet vid vadstället, men Roderigo fiskar upp det ur vattnet och ger dig det tillbaka, blött men helt. Han ser länge på dig. ”Ni tappade det här”, säger han. Han vet att du inte gjorde det.",
              effects: [{ type: "legacy", key: "giovanni-1:bar-claudius-bud" }],
            },
          },
        },
        {
          id: "villkor",
          label: "Ta emot budet, men be att få veta vad det betyder att han kommer ensam.",
          intent: "Få Claudius att säga mer än han ville, inför Lothar.",
          roll: { pool: ["attributes.wits", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "bakhallet",
              text: "Claudius blir glad över frågan, som en lärare åt en elev. Ensam betyder utan Augustus synliga, säger han. Augustus kommer att vara där. Japheth kommer att se honom först när det är för sent. Lothar ser i golvet. Han tycker inte att du borde ha fått veta det.",
              effects: [
                { type: "legacy", key: "giovanni-1:bar-claudius-bud" },
                { type: "legacy", key: "giovanni-1:visste-om-augustus" },
              ],
            },
            failure: {
              next: "bakhallet",
              text: "”Ensam betyder ensam”, säger Claudius, och slutar le. Du har frågat en gång för mycket.",
              effects: [
                { type: "legacy", key: "giovanni-1:bar-claudius-bud" },
                { type: "legacy", key: "giovanni-1:claudius-misstror" },
              ],
            },
          },
        },
      ],
    },
    bakhallet: {
      id: "bakhallet",
      present: ["Roderigo"],
      text: "En timme från klostret fastnar ett vagnshjul i en grop som någon har grävt i vägen. När vagnen stannar kommer brinnande pilar genom luckorna. Utanför står sex tempelriddare och en munk med vilt hår. ”Jag varnade er!” skriker broder Clement. ”Jag sa åt er att undvika de dödas länder! Nu har ni ätit av deras ondska!” Riddarna slungar stenar inlindade i trasor som droppar av vigvatten.",
      notices: [
        {
          when: [{ type: "flag", key: "karpaterna.roderigo-lejd" }],
          text: "Roderigo hoppar ner från kuskbocken och ställer sig vid din sida. Claudius lejd gäller så länge han kör åt dig, och han tänker se till att det är länge.",
        },
      ],
      choices: [
        {
          id: "elden",
          label: "Ta dig ut genom elden.",
          intent: "Elden är värre än riddarna.",
          roll: { pool: ["virtues.courage"], difficulty: 6 },
          outcomes: {
            success: {
              next: "klostret",
              text: "Du kommer ut. Riddarna slåss till sista man, och blodet i dem bränner som vigvatten den som försöker dricka. Broder Clement faller sist, fortfarande ropande.",
              effects: [
                { type: "fate", ensemble: "middagen", member: "clement", fate: "dead" },
                { type: "legacy", key: "giovanni-1:clement-dog" },
              ],
            },
            failure: {
              next: "klostret",
              text: "Elden tar dig, och sedan rädslan, och du springer in i skogen utan att veta varför. När du hittar tillbaka är striden slut och Roderigo binder sina sår. Broder Clement ligger stilla vid gropen.",
              effects: [
                { type: "fate", ensemble: "middagen", member: "clement", fate: "dead" },
                { type: "legacy", key: "giovanni-1:flydde-elden" },
              ],
            },
          },
        },
      ],
    },
    klostret: {
      id: "klostret",
      present: ["Japheth", "Cappadocius"],
      text: "S:t Timoteus kloster ligger i en trädgård som är frodig också om natten, med silvervita blommor i månskenet och doft av läkeörter. Ett dussin munkar mässar på gården. En ung munk leder er ner i katakomberna, förbi rader av kistor, till ett rum som lyser utan att någon låga syns. Vid den bortre väggen står tre stolar. I den mittersta sitter en man som ser ut som ett lik, och som ser på dig som om han redan visste att du skulle komma.",
      notices: [
        {
          when: [{ type: "flag", key: "karpaterna.klostret-varnat" }],
          text: "Du har inget brev. Du säger vad Claudius sa, och sedan säger du vad du tror att han menar. Japheth ser på munkarna på gården, och två av dem går ut genom porten innan du har talat klart.",
        },
      ],
      choices: [
        {
          id: "budet",
          label: "Framför Claudius bud.",
          intent: "Göra det ni kom för.",
          outcomes: {
            auto: {
              next: "END",
              text: "Cappadocius lyssnar. Japheth, bredvid honom, ser på dig med något som liknar sorg. ”Om sju nätter, i trädgården”, säger Cappadocius. ”Säg honom det.” Sedan ber han er stanna veckan ut.",
              effects: [
                {
                  type: "move",
                  place: "klostret",
                  reason: "travel",
                  note: "Ni kom till klostret med Claudius bud.",
                },
                { type: "flag", key: "karpaterna.akt2-klostret", value: true },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "varna",
          label: "Varna honom: Claudius kommer inte för att be om förlåtelse.",
          intent: "Inte låta en gammal man gå i en fälla.",
          outcomes: {
            auto: {
              next: "END",
              text: "Cappadocius ler, långsamt, som om du hade sagt något han väntat på i flera hundra år. ”Jag vet”, säger han. ”Stanna veckan ut.”",
              effects: [
                {
                  type: "move",
                  place: "klostret",
                  reason: "travel",
                  note: "Ni kom till klostret, och du varnade honom.",
                },
                { type: "legacy", key: "giovanni-1:varnade-cappadocius" },
                { type: "flag", key: "karpaterna.akt2-klostret", value: true },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
