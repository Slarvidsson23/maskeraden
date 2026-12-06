/**
 * Efter Hamnens hund: uppföljningen av Första natten i Vinterhamn. Det spelaren valde hos Ruth, hos Viktor och
 * i trapphallen ger var sitt nästa drag in i Vittnet från kaj 4. Två spelare som valt olika når samma stadskris
 * med olika minnen och olika ingångar.
 *
 * Tre steg (fe.1 … fe.3): först det Ruth satte igång, sedan Viktors läge, sist Alvas eller Toves väg till hovet.
 * Varje steg har flera versioner; villkoren gör att rollen får den som hör till hennes egen historia. Stegen
 * erbjuds bara medan kaj 4 pågår. Är frågan redan avgjord när rollen kommer dit får hon epilogen i stället.
 */
import type { Story } from "../../rules-engine/src/index.ts";

const THREAD = { id: "efter-hamnens-hund", title: "Efter Hamnens hund" };
const KAJ4 = "vittnet-fran-kaj-4";
const VITTNESMAL = "kaj4.viktors-vittnesmal";

// ---------------------------------------------------------------------------------------------------------------
// Steg 1: det Ruth satte igång
// ---------------------------------------------------------------------------------------------------------------

export const FE_GRA_ROCKEN: Story = {
  id: "fe-gra-rocken",
  version: 1,
  title: "Mannen i grå rock",
  teaser: "En kioskbiträde vid Centralstationen minns en lång man som köpte en färjebiljett med kontanter.",
  type: "personal",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "flag", key: "fn.hjalper-ruth" },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation:
      "Du lovade Ruth att hålla ögonen öppna. Vid Centralstationen har någon sett en lång man i grå rock.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Pressbyrån i Centralstationens hall har öppet hela natten. Biträdet är en man i sextioårsåldern som läser korsord mellan kunderna. När du nämner en grå rock lägger han ner pennan. ”Lång. Betalade en färjebiljett med en femhundring och väntade inte på växeln. Han hade handskar fast det inte var kallt.” Han knackar på glasdisken. ”Klockan var tio över tre. Det står på kvittorullen.”",
      choices: [
        {
          id: "roll",
          label: "Be att få se kvittorullen.",
          intent: "Ett säkert klockslag och en destination.",
          roll: { pool: ["attributes.charisma", "abilities.streetwise"], difficulty: 6 },
          outcomes: {
            success: {
              next: "found",
              text: "Han river av en bit av kontrollremsan åt dig. 03.10, enkel biljett, Färjeläget till Visby, avgång 05.15.",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.gra-rocken-biljetten",
                  title: "Mannen i grå rock köpte en färjebiljett",
                  text: "Natten efter kaj 4, kl. 03.10, köpte en lång man i grå rock och handskar en enkel färjebiljett till Visby, avgång 05.15, med kontanter vid Pressbyrån i Centralstationen.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "found",
              text: "”Det är inte din kvittorulle”, säger han och tar upp pennan igen. Men han säger ändå: ”Färjan. Den tidiga.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.gra-rocken-biljetten",
                  title: "Mannen i grå rock köpte en färjebiljett",
                  text: "Natten efter kaj 4 köpte en lång man i grå rock en biljett till den tidiga färjan, vid Pressbyrån i Centralstationen.",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
        {
          id: "ask",
          label: "Fråga om han kom ensam.",
          outcomes: {
            auto: {
              next: "found",
              text: "”Ensam. Men någon ringde honom medan han stod här. Han sa bara ett ord: ’Klart.’ Sedan gick han.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.gra-rocken-samtalet",
                  title: "Någon ringde mannen i grå rock",
                  text: "Medan mannen i grå rock köpte sin färjebiljett ringde någon honom. Han svarade ett ord: ”Klart.”",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
      ],
    },
    found: {
      id: "found",
      text: "Du står ute i hallen med det du vet. Ruth sa att du skulle komma till henne först. Hovet sammanträder i natt på Stadsmuseet, och där finns många som skulle betala för ett spår.",
      choices: [
        {
          id: "ruth",
          label: "Gå till Ruth först, som du lovade.",
          intent: "Hålla ditt löfte till sheriffen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth lyssnar utan att avbryta. Sedan säger hon: ”Visby. Då kommer han inte tillbaka. Då har någon här betalat honom.” Hon ser på dig. ”Du kom hit först. Det glömmer jag inte.”",
              effects: [
                {
                  type: "npc",
                  npc: "ruth",
                  delta: 1,
                  mark: "hollt-lofte",
                  note: "Kom till henne först med spåret efter mannen i grå rock.",
                },
                { type: "clock", scenario: KAJ4, key: "sheriffen", by: 1 },
                {
                  type: "contribution",
                  scenario: KAJ4,
                  note: "Gav sheriffen spåret efter mannen i grå rock.",
                },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
        {
          id: "court",
          label: "Gå till hovet med det. Löftet till Ruth får vänta.",
          risk: "Ruth kommer att få veta att du gick förbi henne.",
          outcomes: {
            auto: {
              next: "END",
              text: "Seneschalens sekreterare skriver ner allt och tackar dig med en nick som inte lovar något. När du går ut står Ruths bil parkerad på andra sidan torget.",
              effects: [
                {
                  type: "npc",
                  npc: "ruth",
                  delta: -2,
                  mark: "bröt-lofte",
                  note: "Gick till hovet med spåret i stället för till henne.",
                },
                {
                  type: "npc",
                  npc: "carl-holm",
                  delta: 1,
                  note: "Lämnade spåret efter mannen i grå rock till hovet.",
                },
                { type: "clock", scenario: KAJ4, key: "sheriffen", by: -1 },
                {
                  type: "contribution",
                  scenario: KAJ4,
                  note: "Lämnade spåret efter mannen i grå rock till hovet.",
                },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
        {
          id: "keep",
          label: "Behåll det för dig själv tills du vet vem som betalade honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du stoppar kvittoremsan i fickan. En sak vet du som ingen annan vet. Det är ett slags makt, och ett slags fara.",
              effects: [{ type: "flag", key: "fe.1", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const FE_HOVETS_VAG: Story = {
  id: "fe-hovets-vag",
  version: 1,
  title: "Hovets väg",
  teaser: "Du sa till sheriffen att hovet borde få veta. Elysiums väktare kan berätta hur det går till.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "flag", key: "fn.mot-ruth" },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation:
      "Du sa till Ruth att hovet borde få veta. Tove Svarte på Stadsmuseet vet hur en granskning går till.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Tove Svarte står vid dörren till trapphallen, som alltid. ”Du vill att fursten prövar sheriffens mandat”, säger hon innan du hunnit fråga. ”Då ber du om audiens. Du lägger fram det du vet. Fursten avgör. Inte du, inte jag och inte Ruth.” Hon väntar en stund. ”Ruth har redan frågat efter dig på Sista Skiftet.”",
      choices: [
        {
          id: "how",
          label: "Fråga vad som räknas när fursten prövar ett mandat.",
          outcomes: {
            auto: {
              next: "decide",
              text: "”Det du själv har sett väger tyngst. Ett föremål väger nästan lika mycket. Det någon annan har sagt till dig väger lite, och det någon har sagt till någon som sagt det till dig väger ingenting.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.granskning",
                  title: "Hur hovet prövar ett mandat",
                  text: "Den som vill att fursten prövar ett mandat ber om audiens på Stadsmuseet och lägger fram det hon vet. Egen iakttagelse väger tyngst, sedan föremål. Andrahandsuppgifter väger lite. Fursten avgör.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "ruth",
          label: "Fråga vad Ruth ville.",
          outcomes: {
            auto: {
              next: "decide",
              text: "”Hon frågade om du hade sagt något till någon än. Inget annat.” Tove ser på dig. ”Hon frågade lugnt. Det är så hon frågar när hon är rädd.”",
            },
          },
        },
      ],
    },
    decide: {
      id: "decide",
      text: "Trapphallen är tom. Någonstans ovanför er stänger någon en dörr. Du kan begära audiens nu, eller gå härifrån med det du vet.",
      choices: [
        {
          id: "audience",
          label: "Säg att du vill begära audiens om sheriffens mandat.",
          intent: "Lägga saken hos den som har makt att avgöra den.",
          risk: "Ruth kommer att veta att det var du.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tove skriver ditt namn i en svart bok och stänger den. ”Hovet tar emot. Gå till Hov och lägg fram det du har.” Det är inte längre en tanke. Det är ett ärende.",
              effects: [
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  note: "Begärde audiens om sheriffens mandat den rätta vägen.",
                },
                { type: "npc", npc: "ruth", delta: -1, note: "Begärde audiens om hennes mandat." },
                { type: "clock", scenario: KAJ4, key: "sheriffen", by: -1 },
                { type: "contribution", scenario: KAJ4, note: "Begärde audiens om sheriffens mandat." },
                { type: "flag", key: "fe.begarde-audiens", value: true },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
        {
          id: "wait",
          label: "Säg att du behöver tänka.",
          outcomes: {
            auto: {
              next: "END",
              text: "”De flesta behöver det”, säger Tove. ”De som inte gör det brukar ångra sig.”",
              effects: [{ type: "flag", key: "fe.1", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const FE_NADJAS_FORSLAG: Story = {
  id: "fe-nadjas-forslag",
  version: 1,
  title: "Nadjas förslag",
  teaser: "Du ville inte lova Ruth något. Nadja har en tredje väg.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "flag", key: "fn.hjalper-ruth", value: false },
    { type: "flag", key: "fn.mot-ruth", value: false },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation: "Du ville inte välja sida hos Ruth. Nadja på Sista Skiftet har ett förslag.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Nadja ställer fram ett glas vatten som ingen av er dricker. Sedan ställer hon ett till bredvid. ”Ruth vill ha filmen borta. Seneschalen vill ha den i sin byrålåda. Fursten vill inte veta att den finns.” Hon flyttar det ena glaset mot mitten av disken. ”Det finns en förvaltare. Tove Svarte förvarar saker som ingen får äga. Om tillräckligt många ber henne, gör hon det med filmen också.”",
      variants: [
        {
          when: [{ type: "npc", npc: "nadja", mark: "stal" }],
          text: "Nadja ställer fram ett glas vatten. Bredvid det ställer hon fem blodpåsar i en rad. ”Sex när du gick. Fem när du kom. Vem ska jag säga det till?” Hon låter dem stå kvar medan hon pratar. ”Ruth vill ha filmen borta. Seneschalen vill ha den i sin byrålåda. Det finns en förvaltare. Tove Svarte förvarar saker som ingen får äga. Om tillräckligt många ber henne, gör hon det med filmen också.”",
        },
      ],
      choices: [
        {
          id: "support",
          label: "Säg att du står bakom en neutral förvaltare.",
          intent: "Ett tredje svar på frågan om sheriffens mandat.",
          outcomes: {
            auto: {
              next: "END",
              text: "Nadja nickar och skriver något på baksidan av en ölbricka. ”En till. Tove räknar huvuden, inte röster.”",
              effects: [
                {
                  type: "npc",
                  npc: "nadja",
                  delta: 1,
                  note: "Ställde sig bakom en neutral förvaltare för filmen.",
                },
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  note: "Nadja sa att hen står bakom en neutral förvaltare.",
                },
                { type: "clock", scenario: KAJ4, key: "maskeradkris", by: -1 },
                {
                  type: "contribution",
                  scenario: KAJ4,
                  note: "Ställde sig bakom en neutral förvaltare för filmen.",
                },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
        {
          id: "owe",
          label: "Fråga vad det kostar dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Ingenting nu.” Nadja torkar bort en ring efter glaset. ”Men när Tove frågar vem som bad henne, säger jag ditt namn.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.forvaltaren",
                  title: "En neutral förvaltare",
                  text: "Tove Svarte, Elysiums väktare, kan ta hand om filmen från kaj 4 om tillräckligt många ber henne. Nadja samlar namn.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Steg 2: Viktors läge
// ---------------------------------------------------------------------------------------------------------------

export const FE_SJALV_FORST: Story = {
  id: "fe-sjalv-forst",
  version: 1,
  title: "Han vill säga det själv",
  teaser: "Viktor har sovit två nätter i Nadjas förråd. Nu vill han hem.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.1" },
    { type: "flag", key: "fn.viktor-hos-nadja" },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 2,
    invitation: "Viktor har sovit i Nadjas förråd i två nätter. Nu vill han gå hem.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Viktor sitter på en ölback i förrådet bakom Sista Skiftet, med jackan på. ”Du får vänta här”, säger han när du kommer in. ”Jag vill säga det till henne själv först. Annika. Hon tror att jag har gått ifrån henne.” Han ser på dig. ”Jag vet att ni tycker att jag ska hålla mig undan. Men hon har inte sovit heller.”",
      choices: [
        {
          id: "walk",
          label: "Följ honom hem och vänta utanför.",
          intent: "Låta honom göra det på sitt sätt, men inte ensam.",
          outcomes: {
            auto: {
              next: "home",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "foljde-hem",
                  note: "Följde honom hem och väntade utanför.",
                },
              ],
            },
          },
        },
        {
          id: "stay",
          label: "Säg att han måste stanna en natt till.",
          risk: "Han kanske går ändå, och då utan dig.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han sätter sig igen. ”En natt”, säger han. ”Sedan går jag, med eller utan er.” Nadja ställer in en kopp kaffe åt honom. Han dricker den.",
              effects: [
                { type: "npc", npc: "viktor", note: "Bad honom stanna en natt till. Han stannade." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "”Nej.” Han reser sig. ”Det här är inte ert liv.” När du kommer ut på gatan är han redan borta runt hörnet.",
              effects: [
                { type: "npc", npc: "viktor", delta: -1, note: "Försökte hålla kvar honom hos Nadja." },
                { type: "exposure", amount: 1 },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
      ],
    },
    home: {
      id: "home",
      text: "Du står i trappuppgången utanför deras lägenhet i Ytterstaden. Genom dörren hör du Viktors röst, låg, och sedan Annikas, först arg och sedan inte. Efter en halvtimme öppnar hon dörren. Hon har inspektörsuniformen på sig, som om hon var på väg till jobbet. ”Är det du som har haft honom?”",
      choices: [
        {
          id: "truth",
          label: "Säg att han behövde en plats där ingen letade.",
          outcomes: {
            auto: {
              next: "END",
              text: "Annika ser på dig länge. ”Då vet du vad han såg.” Det är inte en fråga. ”Jag godkänner lasten vid kaj 4 varje vecka. Om någon där har betalat för hans tystnad vill jag veta vem.”",
              effects: [
                {
                  type: "npc",
                  npc: "annika-salo",
                  delta: 1,
                  mark: "visste",
                  note: "Följde Viktor hem och var ärlig om varför.",
                },
                {
                  type: "knowledge",
                  key: "fe.annika",
                  title: "Annika Salo vill veta vem som betalade",
                  text: "Viktors sambo Annika Salo är hamninspektör och godkänner lasten vid kaj 4. Hon vill veta vem som betalade för Viktors tystnad.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "say-nothing",
          label: "Säg att du bara är en vän och gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "”En vän.” Annika stänger dörren lugnt. Du hör henne vrida om låset två gånger.",
              effects: [
                { type: "npc", npc: "annika-salo", note: "Sa att hen bara var en vän." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FE_FARJAN: Story = {
  id: "fe-farjan",
  version: 1,
  title: "Färjan klockan fem",
  teaser: "Viktor tar den tidiga färjan till sin syster. Han har bett dig komma.",
  type: "personal",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.1" },
    { type: "flag", key: "fn.viktor-reser" },
    { type: "flag", key: "fn.viktor-hos-nadja", value: false },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 2,
    invitation: "Viktor tar färjan till sin syster i morgon bitti. Han har bett dig komma till Färjeläget.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Färjeläget är upplyst som en operationssal. Viktor står vid gaten med en sportbag och två biljetter i handen, den ena hans egen och den andra till Annika, som inte har kommit. ”Hon sa att hon skulle tänka på det.” Han ser på klockan. ”Det finns en sak till jag inte har berättat. Telefonen som ringde i mannens ficka. Den spelade en melodi. Jag känner igen den.”",
      variants: [
        {
          when: [{ type: "knows", key: "fe.gra-rocken-biljetten" }],
          text: "Färjeläget är upplyst som en operationssal. Viktor står vid gaten med en sportbag. Längre bort, vid en annan gate, står en lång man med handskar och läser en tidning. Du vet vilken färja han har biljett till. Viktor har inte sett honom. ”Det finns en sak till jag inte har berättat”, säger Viktor. ”Telefonen i mannens ficka spelade en melodi. Jag känner igen den.”",
        },
      ],
      choices: [
        {
          id: "melody",
          label: "Be honom nynna den.",
          outcomes: {
            auto: {
              next: "gate",
              text: "Han nynnar fyra toner, sedan två till. Det är hovets fanfar, den som spelas när fursten tar emot. Någon har den som ringsignal.",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.ringsignalen",
                  title: "Ringsignalen",
                  text: "Telefonen som ringde i den grå rockens ficka spelade hovets fanfar som ringsignal. Den som ringde har haft anledning att välja den.",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Säg åt honom att inte tänka på det mer.",
          outcomes: { auto: { next: "gate" } },
        },
      ],
    },
    gate: {
      id: "gate",
      text: "Högtalarna ropar ut ombordstigningen. Viktor tar sin bag. Annikas biljett håller han fortfarande i handen.",
      choices: [
        {
          id: "bye",
          label: "Säg hej då och se honom gå ombord.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han vinkar en gång från relingen. Sedan går han in. Annikas biljett ligger kvar på bänken där han satt.",
              effects: [
                { type: "npc", npc: "viktor", delta: 1, mark: "reste", note: "Följde honom till färjan." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "ticket",
          label: "Ta Annikas biljett och lova att ge den till henne.",
          intent: "Ett löfte till Viktor, och en anledning att knacka på hos Annika.",
          outcomes: {
            auto: {
              next: "END",
              text: "Viktor ser på dig, sedan ger han dig biljetten. ”Säg att jag väntar. Säg inte var.”",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "biljetten",
                  note: "Lovade att ge Annika biljetten.",
                },
                {
                  type: "knowledge",
                  key: "fe.annikas-biljett",
                  title: "Annikas färjebiljett",
                  text: "Du har lovat Viktor Ed att ge hans sambo Annika Salo en färjebiljett och säga att han väntar, utan att säga var.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FE_BANKEN_IGEN: Story = {
  id: "fe-banken-igen",
  version: 1,
  title: "Bänken igen",
  teaser: "Bänken vid reservporten står kvar. Frågan är vem som sitter där nu.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.1" },
    { type: "knows", key: VITTNESMAL },
    { type: "flag", key: "fn.viktor-hos-nadja", value: false },
    { type: "flag", key: "fn.viktor-reser", value: false },
  ],
  entry: "start",
  thread: { ...THREAD, step: 2, invitation: "Bänken vid reservporten står kvar. Någon sitter där i natt." },
  nodes: {
    start: {
      id: "start",
      text: "Viktor sitter på bänken, med en enda kaffekopp den här gången. Han ser upp när du kommer. ”Har du sagt det till någon?” frågar han. Han ser ut att ha väntat på att få fråga.",
      variants: [
        {
          when: [{ type: "flag", key: "fn.viktor-glomde" }],
          text: "Viktor sitter inte på bänken. Det gör en kvinna i hamninspektörens uniform. ”Han sover på nätterna nu”, säger hon utan att du har frågat. ”Det har han inte gjort på en vecka. Och han minns inte varför.” Hon ser på dig. ”Han sa att en främling satt här med honom. Var det du?”",
        },
        {
          when: [{ type: "npc", npc: "viktor", mark: "hotad" }],
          text: "Viktor sitter på bänken. När han ser dig reser han sig, ställer sig med ryggen mot grinden och håller kaffekoppen mellan er som en sköld. ”Jag har inte sagt något till någon”, säger han. ”Inte efter förra gången.”",
        },
      ],
      choices: [
        {
          id: "honest",
          label: "Säg som det är: vem du har berättat det för, och varför.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han lyssnar och nickar. ”Okej.” Det låter inte som förlåtelse, men inte som det motsatta heller.",
              effects: [
                { type: "npc", npc: "viktor", delta: 1, note: "Var ärlig om vem hen hade berättat för." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "annika",
          label: "Fråga vem kvinnan i uniformen är.",
          requires: [{ type: "flag", key: "fn.viktor-glomde" }],
          outcomes: {
            auto: {
              next: "END",
              text: "”Annika Salo. Jag är hans sambo, och jag är hamninspektör.” Hon reser sig. ”Om du har gjort något med honom får du svara för det. Om du har hjälpt honom vill jag veta vad du hjälpte honom med.”",
              effects: [
                {
                  type: "npc",
                  npc: "annika-salo",
                  delta: -1,
                  mark: "misstanke",
                  note: "Satt med Viktor natten innan han glömde.",
                },
                {
                  type: "knowledge",
                  key: "fe.annika",
                  title: "Annika Salo vill veta vad som hände",
                  text: "Viktors sambo Annika Salo är hamninspektör. Hon märker att han har glömt något och vill veta vad.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Säg ingenting och gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bakom dig hör du hur någon häller ut kaffe på asfalten.",
              effects: [{ type: "flag", key: "fe.2", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const FE_LEIF: Story = {
  id: "fe-leif",
  version: 1,
  title: "Någon annan såg",
  teaser: "Viktor ville inte berätta. Men han var inte den enda som var vaken vid kaj 4.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.1" },
    { type: "knows", key: VITTNESMAL, value: false },
    { type: "flag", key: "fn.viktor-reser", value: false },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 2,
    invitation: "Viktor berättade aldrig vad han såg. Nattväktaren vid kaj 4 har gått sitt pass i tjugo år.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Nattväktaren vid kaj 4 heter Leif och röker vid grinden med ryggen mot vinden. ”Du var den som satt med Viktor”, säger han. ”Han berättade inget för dig. Det märktes på honom efteråt.” Han fimpar. ”Jag har inte samma anledning att vara rädd som han.”",
      variants: [
        {
          when: [{ type: "npc", npc: "viktor", mark: "bett" }],
          text: "Nattväktaren vid kaj 4 heter Leif och röker vid grinden. Han ser på dig länge innan han säger något. ”Viktor kom hem med ett märke på halsen. Hans sambo ringde kliniken.” Han fimpar. ”Jag vet inte vad du är. Men jag vet vad jag såg den natten, och jag är inte rädd för dig.”",
        },
      ],
      choices: [
        {
          id: "listen",
          label: "Be honom berätta vad han såg.",
          outcomes: {
            auto: {
              next: "END",
              text: "”En lång man i grå rock. Han sköt kvinnan som jagade någon mellan containrarna. Hon låg stilla en minut. Sedan reste hon sig och gick. Mannen gick åt andra hållet, mot Gamla stan.” Leif ser ut över vattnet. ”Mer än så såg jag inte. Viktor stod närmare.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.leifs-vittnesmal",
                  title: "Vad Leif såg vid kaj 4",
                  text: "Nattväktaren Leif såg en lång man i grå rock skjuta en kvinna vid kaj 4. Hon låg stilla en minut och reste sig. Mannen gick mot Gamla stan. Viktor Ed stod närmare.",
                  certainty: "säker",
                },
                { type: "contribution", scenario: KAJ4, note: "Fick nattväktarens vittnesmål om kaj 4." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "viktor",
          label: "Fråga hur Viktor mår.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Han sitter inte på bänken längre. Det är väl ett svar.” Leif tänder en ny cigarett. ”Om du vill honom väl, låt honom vara.”",
              effects: [{ type: "flag", key: "fe.2", value: true }],
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Steg 3: vägen till hovet
// ---------------------------------------------------------------------------------------------------------------

export const FE_ALVA_TAR_BETALT: Story = {
  id: "fe-alva-tar-betalt",
  version: 1,
  title: "Alva tar betalt",
  teaser: "Alva Hed lovade att presentera dig. Nu vill hon ha det hon blev lovad.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.2" },
    { type: "flag", key: "fn.alva-presenterar" },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 3,
    invitation: "Alva Hed väntar på Stadsmuseet. Hon lovade att presentera dig, och nu vill hon ha betalt.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Alva står under valskelettet med samma anteckningsbok som förra gången. ”Du gav mig en tjänst”, säger hon och läser innantill: ”’Du blir skyldig mig något, som jag bestämmer när jag vill ha.’ Nu vill jag ha det.” Hon stänger boken. ”Ta ett brev till seneschalen. Lämna det i hans egen hand. Läs det inte.”",
      variants: [
        {
          when: [{ type: "flag", key: "fn.gav-viktor" }],
          text: "Alva står under valskelettet med samma anteckningsbok som förra gången. ”Nattarbetaren”, säger hon och läser innantill: ”’Viktor Ed, Nattkliniken, natten mot onsdag.’ Det var ditt pris för en presentation.” Hon stänger boken. ”Nu vill jag säga det högt. Vid nästa audiens berättar jag för hela trapphallen att sheriffens vittne ligger på en klinik och skakar. Jag vill att du står bredvid mig och nickar.”",
        },
      ],
      choices: [
        {
          id: "pay-viktor",
          label: "Stå bredvid henne och nicka när hon berättar om Viktor.",
          requires: [{ type: "flag", key: "fn.gav-viktor" }],
          risk: "Det du gör för Alva gör du inför hela hovet, och Viktor får veta det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Alva ler. ”Bra. Då presenterar jag dig nästa gång fursten tar emot. Erkännandet är furstens att ge, inte mitt. Men ingen kommer att fråga varför du står där.” Gå till Hov och be om att bli presenterad.",
              effects: [
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: 1,
                  mark: "betalade",
                  note: "Lovade att stå bredvid henne inför hovet.",
                },
                { type: "npc", npc: "viktor", delta: -1, note: "Hans namn sägs högt i trapphallen." },
                { type: "clock", scenario: KAJ4, key: "maskeradkris", by: 1 },
                { type: "flag", key: "fe.betalade-alva", value: true },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
        {
          id: "pay-letter",
          label: "Ta brevet till seneschalen, oläst.",
          requires: [{ type: "flag", key: "fn.gav-viktor", value: false }],
          risk: "Du vet inte vad du bär, och seneschalen vet att du bar det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Carl Holm tar emot brevet utan att öppna det, och tackar dig med ditt namn, fast du aldrig sagt det till honom. När du kommer tillbaka stryker Alva en rad i sin bok. ”Då presenterar jag dig nästa gång fursten tar emot. Erkännandet är furstens att ge, inte mitt.” Gå till Hov och be om att bli presenterad.",
              effects: [
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: 1,
                  mark: "betalade",
                  note: "Bar hennes brev till seneschalen.",
                },
                { type: "npc", npc: "carl-holm", note: "Bar ett brev till honom från Alva Hed." },
                {
                  type: "knowledge",
                  key: "fe.alvas-brev",
                  title: "Alvas brev till seneschalen",
                  text: "Du bar ett förseglat brev från Alva Hed till seneschalen Carl Holm. Han visste ditt namn innan du sa det.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.betalade-alva", value: true },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
        {
          id: "refuse",
          label: "Säg nej. Det här var inte vad du gick med på.",
          risk: "Alva glömmer inte en bruten överenskommelse.",
          outcomes: {
            auto: {
              next: "END",
              text: "Alva skriver något i boken. Sedan ser hon upp. ”Det var precis vad du gick med på. Du läste bara inte det finstilta.” Hon går. Nästa natt hör du att någon har kallat dig opålitlig i trapphallen.",
              effects: [
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: -2,
                  mark: "svek",
                  note: "Vägrade betala det hen var skyldig.",
                },
                {
                  type: "rumor",
                  claim: "Den nya från Söderport håller inte sina överenskommelser. Fråga Alva Hed.",
                  source: "",
                  teller: "en röst i trapphallen",
                },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FE_VAR_MAN_STAR: Story = {
  id: "fe-var-man-star",
  version: 1,
  title: "Var man står",
  teaser: "Tove Svarte visar dig var de nya ställer sig när fursten tar emot.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.2" },
    { type: "flag", key: "fn.alva-presenterar", value: false },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 3,
    invitation: "Tove Svarte kan visa dig var de nya står när fursten tar emot.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Tove Svarte leder dig till en kalksten i golvet nedanför trappan, slitet blankt av alla som stått där. ”Här. Du säger ditt namn, din klan och vem som gjorde dig. Sedan väntar du. Fursten kan låta dig vänta i tre nätter.” Hon ser upp mot balustraden. ”Alva Hed brukar stå där uppe och räkna vilka som kommer utan henne.”",
      variants: [
        {
          when: [{ type: "knows", key: "fn.elysium" }],
          text: "Tove Svarte känner igen dig. ”Du som frågade mig i stället för att köpa.” Hon leder dig till en kalksten i golvet nedanför trappan, slitet blankt av alla som stått där. ”Här. Det är samma sten för alla. Det är hela poängen.” Hon ser upp mot balustraden, där Alva Hed står och räknar.",
        },
      ],
      choices: [
        {
          id: "stand",
          label: "Ställ dig på stenen och vänta.",
          intent: "Bli presenterad utan att vara skyldig någon.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du står kvar tills ljusen i trapphallen släcks. Ingen säger något till dig. Det är meningen. Nästa gång fursten tar emot står ditt namn på Toves lista. Gå till Hov och be om att bli presenterad.",
              effects: [
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  mark: "stod",
                  note: "Ställde sig på stenen och väntade.",
                },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
        {
          id: "alva",
          label: "Gå upp till Alva och fråga vad hon räknar.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Skulder”, säger Alva utan att ta blicken från trapphallen. ”Och vilka som inte har några. Du har inga hos mig. Det är ovanligt.” Hon ler. ”Det kan ändras.”",
              effects: [
                { type: "npc", npc: "alva-hed", note: "Kom upp och frågade vad hon räknade." },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Epilog: om staden redan har avgjort kaj 4
// ---------------------------------------------------------------------------------------------------------------

export const FE_EFTER_AVGORANDET: Story = {
  id: "fe-efter-avgorandet",
  version: 1,
  title: "Efter avgörandet",
  teaser: "Frågan om kaj 4 är avgjord. Ruth sitter på samma pollare som förra gången.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "scenario", scenario: KAJ4, status: ["epilogue", "archived"] },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 4,
    invitation: "Frågan om kaj 4 är avgjord. Ruth väntar vid kajen, som förra gången.",
  },
  nodes: {
    start: {
      id: "start",
      // Det som faktiskt hände, i den ordning utfallen kan inträffa. Grundtexten gäller när spelledningen avgjorde
      // frågan med egna ord. Ett ledigt eller förlorat ämbete går före allt annat, eftersom det syns på jackan.
      text: "Ruth sitter på samma pollare. Hon har stjärnan på jackan. ”Det är över”, säger hon. ”Inte som jag ville, och inte som de ville. Det brukar vara ett tecken på att det blev rätt.” Hon ser ut över vattnet.",
      variants: [
        {
          when: [{ type: "office", office: "sheriff", holder: ["vacant", "player"] }],
          text: "Ruth sitter på samma pollare. Stjärnan är borta från jackan, och det är ett ljusare märke i läderet där den satt. ”Fursten tog den”, säger hon. ”Det var inte filmen som gjorde det. Det var att jag inte sa något.” Hon ser ut över vattnet. ”Den som har den nu ärver Viktor. Hoppas de vet det.”",
        },
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["keep"] }],
          text: "Ruth sitter på samma pollare. Hon har fortfarande stjärnan på jackan. ”Fursten lät mig behålla den”, säger hon. ”Någon gick i borgen för mig. Jag vet inte om det var du.” Hon ser ut över vattnet. ”Det spelar ingen roll. Nu är jag skyldig någon, och den som är skyldig någon är aldrig riktigt sheriff.”",
        },
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["neutral"] }],
          text: "Ruth sitter på samma pollare. Stjärnan sitter kvar. ”Filmen ligger hos hovets förvaltare nu”, säger hon. ”Ingen av oss fick den. Så vann ingen, och så förlorade ingen heller.” Hon ser ut över vattnet. ”Viktor ringer mig ibland. Han frågar om det är över. Jag säger ja.”",
        },
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["nobody"] }],
          text: "Ruth sitter på samma pollare. Stjärnan sitter kvar, men hon rör vid den som om den vore lånad. ”Viktor åkte”, säger hon. ”Till systern, säger de. Ingen gick i borgen för någon, och ingen bad honom stanna.” Hon ser ut över vattnet. ”Det finns en tom koj på kaj 4 nu. Folk ställer inte sina saker där.”",
        },
      ],
      choices: [
        {
          id: "sit",
          label: "Sätt dig bredvid henne en stund.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ni säger ingenting. Ett fartyg går ut. När du reser dig säger Ruth: ”Mannen i grå rock kommer tillbaka. Sådana gör det.”",
              effects: [
                { type: "npc", npc: "ruth", delta: 1, note: "Satt med henne vid kajen efter avgörandet." },
                { type: "flag", key: "fe.4", value: true },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Lämna henne ifred.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du ser dig om sitter hon kvar. Hon ser ut som någon som väntar på ett skott till.",
              effects: [{ type: "flag", key: "fe.4", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const EFTER_HAMNENS_HUND: readonly Story[] = [
  FE_GRA_ROCKEN,
  FE_HOVETS_VAG,
  FE_NADJAS_FORSLAG,
  FE_SJALV_FORST,
  FE_FARJAN,
  FE_BANKEN_IGEN,
  FE_LEIF,
  FE_ALVA_TAR_BETALT,
  FE_VAR_MAN_STAR,
  FE_EFTER_AVGORANDET,
];
