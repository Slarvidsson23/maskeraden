/**
 * Återbesöken (Mänsklighet och korrigeringsplan, 12 december): den som drabbades eller fick hjälp finns kvar
 * nästa gång rollen kommer tillbaka, och märker skillnaden själv. Varje scen öppnas av en följd (effekten
 * `affected`) och läser samma flaggor som kvittot skrev, så att Hassan, Jonas och Kenneth minns det som hände,
 * också när samvetet aldrig prövades.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const DEN_ANDRA_MUGGEN: Story = {
  id: "den-andra-muggen",
  version: 1,
  title: "Den andra muggen",
  teaser: "Hassan sitter vid lastporten igen. Någon har märkt att du var här förra gången.",
  type: "street",
  register: "street",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [
    {
      type: "any",
      of: [
        { type: "flag", key: "hassan.kaffet" },
        { type: "flag", key: "hassan.svek" },
      ],
    },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Två muggar står på asfalten bredvid Hassans pall, den ena redan fylld. Han ser dig komma långt innan du är framme. ”Där är du”, säger han, som om ni hade bestämt tid. ”Jag sa ju att jag har en till.” Radion spelar samma station som förra gången. Han har skrivit något på pärmens baksida och vänder den inte mot dig.",
      variants: [
        {
          when: [{ type: "flag", key: "hassan.svek" }],
          text: "En enda mugg står bredvid Hassans pall. Vid lastbryggan står en kollega i samma jacka och röker, fast han inte har något pass här. Hassan reser sig när du kommer, vilket han aldrig har gjort förut. ”Såg du någon vid porten förra natten?” frågar han. ”Jag somnade. Jag somnar aldrig. Jag vaknade med ett märke på halsen som doktorn säger är ett insektsbett. I december.” Han håller pärmen mot bröstet.",
        },
      ],
      choices: [
        {
          id: "mar",
          label: "Fråga hur han mår.",
          intent: "Låta honom tala om sig själv, inte om porten.",
          requires: [{ type: "flag", key: "hassan.svek", value: false }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han berättar om dottern, som har ringt för första gången sedan i somras, och om en ny chef som räknar timmar i stället för påsar. När du går skjuter han den andra muggen mot dig med foten. ”Den står här i morgon också.”",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "affected",
                  person: "Hassan",
                  key: "hassan.atervande",
                  kind: "hjalp",
                  place: "nattkliniken",
                  note: "Du kom tillbaka. Han har börjat säga hej till folk som går förbi porten.",
                },
              ],
            },
          },
        },
        {
          id: "mar-efter",
          label: "Fråga hur han mår.",
          intent: "Låta honom tala om sig själv, inte om porten.",
          requires: [{ type: "flag", key: "hassan.svek" }],
          outcomes: {
            auto: {
              next: "END",
              text: "”Dåligt”, säger han, och verkar förvånad över att få säga det. Han sover med lampan tänd. Han har bett kollegan stå här till fyra. Han berättar inte för dig vad han har skrivit på baksidan av pärmen, men han slutar hålla den mot bröstet. Den andra muggen tar han inte fram.",
              effects: [
                {
                  type: "affected",
                  person: "Hassan",
                  key: "hassan.atervande",
                  kind: "mote",
                  place: "nattkliniken",
                  note: "Han sover med lampan tänd, och en kollega står med honom till fyra.",
                },
              ],
            },
          },
        },
        {
          id: "erkann",
          label: "Säg att det var du.",
          intent: "Låta honom veta, utan att säga vad du är.",
          requires: [{ type: "flag", key: "hassan.svek" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han ser länge på dig. Sedan räcker han pärmen till kollegan, som tar den utan att fråga. ”Jag vill inte veta mer”, säger Hassan. ”Kom inte hit när jag sover.” Det är ingen förlåtelse. Det är en regel, och han tänker hålla den. När du går hör du honom skratta åt något kollegan säger, för högt.",
              effects: [
                {
                  type: "affected",
                  person: "Hassan",
                  key: "hassan.erkant",
                  kind: "mote",
                  place: "nattkliniken",
                  note: "Han vet att det var du. Pärmen ligger hos en kollega nu, och han sover aldrig på passet.",
                },
              ],
            },
          },
        },
        {
          id: "kylbilen",
          label: "Fråga om kylbilen som hämtar efter fyra.",
          intent: "Använda det han vet, medan han fortfarande pratar med dig.",
          requires: [{ type: "flag", key: "hassan.svek", value: false }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han tvekar, och sedan berättar han ändå: samma bil, samma signatur, ett nytt nummer på skylten sedan i måndags. Han berättar det för att du frågar. Det är så han är.",
              effects: [
                {
                  type: "knowledge",
                  key: "plats.kylbilen",
                  title: "Kylbilen vid lastporten",
                  text: "En kylbil utan namn hämtar något vid Nattklinikens lastport efter klockan fyra. Inez Sand skriver under. Skylten har bytts sedan i måndags.",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
        {
          id: "kylbilen-efter",
          label: "Fråga om kylbilen som hämtar efter fyra.",
          intent: "Använda det han vet, medan han fortfarande pratar med dig.",
          requires: [{ type: "flag", key: "hassan.svek" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han svarar, för att han inte vet hur man låter bli. Samma bil, samma signatur, ett nytt nummer på skylten. Du tar det han ger dig. Han lägger det på ett ställe i dig där du inte vill titta.",
              effects: [
                {
                  type: "knowledge",
                  key: "plats.kylbilen",
                  title: "Kylbilen vid lastporten",
                  text: "En kylbil utan namn hämtar något vid Nattklinikens lastport efter klockan fyra. Inez Sand skriver under. Skylten har bytts sedan i måndags.",
                  certainty: "trolig",
                },
                {
                  type: "affected",
                  person: "Hassan",
                  key: "hassan.anvand",
                  kind: "skada",
                  place: "nattkliniken",
                  note: "Han berättade om bilen för den som redan hade tagit av honom.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Nicka åt honom och gå vidare.",
          intent: "Låta honom ha natten för sig själv.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du nickar och går. Han ropar inget efter dig. När du ser dig om vid hörnet sitter han kvar med pärmen i knät och ser ut över kajen, som han har gjort i nio år.",
            },
          },
        },
      ],
    },
  },
};

export const JONAS_PA_NATTSKIFTET: Story = {
  id: "jonas-pa-nattskiftet",
  version: 1,
  title: "Jonas på nattskiftet",
  teaser: "Trucken går fram och tillbaka vid Kaj 4. Föraren har ett plåster över näsan.",
  type: "street",
  register: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [
    {
      type: "any",
      of: [
        { type: "flag", key: "jonas.hjalpt" },
        { type: "flag", key: "jonas.drack" },
      ],
    },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Trucken stannar mitt i ett lyft. Jonas klättrar ner med plåstret fortfarande över näsan och torkar händerna på byxorna innan han räcker fram den ena. ”Du”, säger han. ”Jag har letat efter dig. De har inte varit här sedan dess.” Han ser sig om. ”Jag har inte sagt något till någon. Men jag har skrivit ner det. Om något händer mig.”",
      variants: [
        {
          when: [{ type: "flag", key: "jonas.drack" }],
          text: "Trucken stannar mitt i ett lyft. Jonas klättrar ner och ser på dig som man ser på någon man borde känna igen. ”Var det du som satt med mig?” frågar han. ”Efter slaget. Jag minns att någon höll mig, och att det var kallt. Läkaren sa att jag hade förlorat mer blod än en näsa ger.” Han skrattar till, utan att det låter roligt. ”Jag har inte sovit ordentligt sedan dess.”",
        },
      ],
      choices: [
        {
          id: "skriv",
          label: "Säg åt honom att lämna det han skrev till någon han litar på.",
          intent: "Göra hans försäkring verklig, utan att ta den själv.",
          requires: [{ type: "flag", key: "jonas.drack", value: false }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han nickar långsamt. ”Min syster”, säger han. ”Hon är advokat. Hon tycker att jag är dum som jobbar här.” Han klättrar upp i trucken igen. Det sista du ser är att han tar fram telefonen.",
              effects: [
                {
                  type: "affected",
                  person: "Jonas",
                  key: "jonas.systern",
                  kind: "hjalp",
                  place: "kaj-4",
                  note: "Det han såg i container sju ligger hos hans syster nu, inte i hans jackficka.",
                },
              ],
            },
          },
        },
        {
          id: "ta",
          label: "Be att få läsa det han skrev.",
          intent: "Få veta allt han såg i container sju.",
          requires: [{ type: "flag", key: "jonas.drack", value: false }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han tar fram ett vikt kollegieblock ur innerfickan och ger dig det. Datum, tider, en registreringsskylt, ett namn på ett fraktbolag. Du ger tillbaka det. Han stoppar det i fickan igen och ser lättad ut, som om någon annan nu bär det också.",
              effects: [
                {
                  type: "knowledge",
                  key: "kajerna.container-sju",
                  title: "Container sju",
                  text: "Jonas har skrivit ner datum, tider och en registreringsskylt för leveranserna till container sju. Anteckningarna ligger i hans innerficka.",
                  certainty: "säker",
                },
                {
                  type: "affected",
                  person: "Jonas",
                  key: "jonas.blocket",
                  kind: "mote",
                  place: "kaj-4",
                  note: "Han har visat dig sitt block. Han tror att det gör honom säkrare.",
                },
              ],
            },
          },
        },
        {
          id: "lakaren",
          label: "Fråga vad läkaren sa mer.",
          intent: "Ta reda på vad natten kostade honom.",
          requires: [{ type: "flag", key: "jonas.drack" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Järntabletter, säger han, och vila. Han har tagit två extra pass för att ingen ska fråga varför han är blek. Han säger det som ett skämt. Sedan frågar han, utan att se på dig: ”Kommer det att hända igen?” Du svarar inte, och han nickar som om det var ett svar.",
              effects: [
                {
                  type: "affected",
                  person: "Jonas",
                  key: "jonas.fragan",
                  kind: "mote",
                  place: "kaj-4",
                  note: "Han frågade om det kommer att hända igen. Du svarade inte. Han tar extra pass för att ingen ska fråga varför han är blek.",
                },
              ],
            },
          },
        },
        {
          id: "glom",
          label: "Säg att han har tagit fel på person.",
          intent: "Låta honom glömma natten, och dig.",
          requires: [{ type: "flag", key: "jonas.drack" }],
          outcomes: {
            auto: {
              next: "END",
              text: "”Kanske”, säger han. Han tror dig inte, men han vill det. Han klättrar upp i trucken. Du ser honom köra ett varv till innan han stannar igen och sitter stilla med händerna på ratten.",
              effects: [
                {
                  type: "affected",
                  person: "Jonas",
                  key: "jonas.forneka",
                  kind: "skada",
                  place: "kaj-4",
                  note: "Du sa att han tog fel. Han sitter stilla i trucken mellan lyften nu.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Låt honom köra vidare.",
          intent: "Inte ta mer av hans natt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du backar ett steg, och han förstår. Trucken går igång. Han lyfter en pall till, och en till, och skiftet fortsätter som om ingen av er hade sagt något.",
            },
          },
        },
      ],
    },
  },
};

export const KENNETH_VID_LANDGANGEN: Story = {
  id: "kenneth-vid-landgangen",
  version: 1,
  title: "Kenneth vid landgången",
  teaser: "Nattfärjan har lagt till igen. Kön i avgångshallen ser inte ut som förra gången.",
  type: "street",
  register: "street",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [
    {
      type: "any",
      of: [
        { type: "flag", key: "kenneth.tullen" },
        { type: "flag", key: "kenneth.ladorna" },
        { type: "flag", key: "kenneth.kon" },
      ],
    },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Kön i avgångshallen är längre i natt. Någon har ställt fram ett bord, och kvinnan med två plastpåsar delar ut gafflar som om det vore hennes jobb. Kenneth ser dig från landgången och lyfter en kastrull. Tulltjänstemannen står kvar vid sitt kontor med armarna i kors, men hon har vänt sig mot fönstret.",
      variants: [
        {
          when: [{ type: "flag", key: "kenneth.kon" }],
          text: "Kön i avgångshallen är kortare i natt. Mannen som stod sist förra gången är inte där. Kenneth lägger upp mat utan att se upp, och när han ser dig ställer han ner slevar och lock och går fram till tulltjänstemannen. De pratar lågt. Sedan tittar båda på dig. Kenneth går tillbaka till vagnen och lägger upp en portion till, men han räcker den inte till dig.",
        },
      ],
      choices: [
        {
          id: "hjalp",
          label: "Ställ dig bredvid kvinnan med gafflarna och hjälp till.",
          intent: "Låta det som började förra gången fortsätta utan dig i mitten.",
          requires: [{ type: "flag", key: "kenneth.kon", value: false }],
          outcomes: {
            auto: {
              next: "END",
              text: "Hon visar dig hur hon gör: en gaffel per portion, inga frågor. Ni står där tills lådorna är tomma. Hon heter Gun och har sorterat post i trettio år. ”Någon måste”, säger hon. ”Annars blir det bara ett gäng som står och väntar.”",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "affected",
                  person: "Kenneth",
                  key: "kenneth.utdelningen",
                  kind: "hjalp",
                  place: "farjeterminalen",
                  note: "Utdelningen har ett bord och en som håller ordning. Den klarar sig utan dig nu.",
                },
              ],
            },
          },
        },
        {
          id: "hjalp-efter",
          label: "Ställ dig bredvid kvinnan med gafflarna och hjälp till.",
          intent: "Låta det som började förra gången fortsätta utan dig i mitten.",
          requires: [{ type: "flag", key: "kenneth.kon" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Du ställer dig vid vagnen. Kenneth flyttar den en halvmeter bort från dig, utan ett ord. Kvinnan med plastpåsarna ser det. Hon ställer sig mellan er och fortsätter dela ut, och du förstår att det är du hon skyddar dem från.",
              effects: [
                {
                  type: "affected",
                  person: "Kenneth",
                  key: "kenneth.avstand",
                  kind: "mote",
                  place: "farjeterminalen",
                  note: "Han låter dig inte stå vid vagnen. Någon i kön ställer sig emellan.",
                },
              ],
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga Kenneth om mannen som stod sist i kön.",
          intent: "Ta reda på vad som blev av honom.",
          requires: [{ type: "flag", key: "kenneth.kon" }],
          outcomes: {
            auto: {
              next: "END",
              text: "”Han heter Leif”, säger Kenneth. ”Han ligger på Nattkliniken. Blodbrist, säger de. Han har ätit här i två år och aldrig varit sjuk.” Kenneth ser på dig utan att blinka. ”Jag vet inte vad du är. Men du står inte i min kö.”",
              effects: [
                {
                  type: "affected",
                  person: "Leif",
                  key: "kenneth.leif",
                  kind: "skada",
                  place: "nattkliniken",
                  note: "Han ligger på Nattkliniken med blodbrist. Kenneth vet att det hände efter att han gick ut med dig.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Gå förbi utan att stanna.",
          intent: "Låta kön vara deras.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går genom hallen mot kajen. Bakom dig skrattar någon åt något Kenneth säger. Det är ett ljud som inte har med dig att göra, och det är bra.",
            },
          },
        },
      ],
    },
  },
};

/**
 * Två nätter efter nattbussen (underlaget om det inre livet, 12 december): föraren känner igen rollen, och mannen
 * som blev dålig har frågat efter någon som vet. En liten scen som ger det som hände betydelse resten av kapitlet.
 */
export const OPERAN_PA_LINJE_9: Story = {
  id: "operan-pa-linje-9",
  version: 1,
  title: "Operan på linje 9",
  teaser: "Du hör operasången innan du ser bussen. Föraren känner igen dig.",
  type: "street",
  register: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "flag", key: "nattbussen.aron-fragar" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Du hör operasången innan du ser bussen. Aron känner igen dig när du kliver på. ”Du var väl med häromnatten? Han som blev dålig har hört av sig till bolaget. Han undrade om någon visste vad som hände.” Föraren väntar på att du ska svara. Bakom honom sitter en kvinna och sover med huvudet mot rutan.",
      variants: [
        {
          when: [{ type: "insight", key: "nattbussen.stannade-kvar" }],
          text: "Du hör operasången innan du ser bussen. Aron känner igen dig när du kliver på och sänker radion. ”Det var du som stannade med honom. Han har hört av sig till bolaget. Han ville tacka den som följde honom hem, och fråga vad det var som hände.” Föraren väntar på att du ska svara.",
        },
      ],
      inner: [
        {
          voice: "Minnet",
          tier: "minne",
          text: "Du minns ljudet han gjorde när han vaknade.",
        },
        {
          voice: "Hungern",
          tier: "kontroll",
          when: [{ type: "hunger", max: 3 }],
          text: "Kvinnan bakom honom sover. Precis som han gjorde.",
        },
      ],
      choices: [
        {
          id: "sorry",
          label: "Be Aron hälsa att du är ledsen för det som hände, och lämna ditt nummer.",
          intent: "Låta honom veta att någon brydde sig, utan att säga vad du är.",
          risk: "Ett nummer går att ringa.",
          outcomes: {
            auto: {
              next: "END",
              text: "Aron skriver numret på baksidan av en färdbiljett och stoppar den i bröstfickan. ”Jag säger det”, säger han, och sedan sjunger han samma rad igen, den han aldrig kommer förbi. Den här gången sjunger han den till slut.",
              effects: [
                {
                  type: "affected",
                  person: "Mannen på nattbussen",
                  key: "nattbussen.ursakt",
                  kind: "hjalp",
                  place: "sodra-torget",
                  note: "Han fick veta att någon brydde sig om hur det gick. Det var mer än han väntade sig.",
                },
                {
                  type: "insight",
                  key: "nattbussen.ursakt",
                  title: "Någon frågade",
                  text: "Han frågade efter den som visste. Du svarade så gott du kunde.",
                },
              ],
            },
          },
        },
        {
          id: "lie",
          label: "Säg att han svimmade, och att du bara råkade sitta närmast.",
          intent: "Hålla fast vid det han redan tror.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "”Det trodde jag också”, säger Aron. ”Han jobbar för mycket.” Han ser på dig en sekund för länge, och sedan på vägen igen.",
            },
            failure: {
              next: "END",
              text: "”Svimmade”, säger Aron. ”Ja.” Han säger inget mer på hela vägen, och han sjunger inte heller.",
              effects: [{ type: "trace", kind: "witness", severity: 1 }],
            },
          },
        },
        {
          id: "notme",
          label: "Säg att du inte var med.",
          intent: "Göra det till någon annans fråga.",
          outcomes: {
            auto: {
              next: "END",
              text: "Aron nickar långsamt. ”Då är det någon som är lik dig.” Du kliver av vid nästa hållplats, fast det inte är din.",
            },
          },
        },
      ],
    },
  },
};

export const ATERBESOK: readonly Story[] = [
  DEN_ANDRA_MUGGEN,
  JONAS_PA_NATTSKIFTET,
  KENNETH_VID_LANDGANGEN,
  OPERAN_PA_LINJE_9,
];
