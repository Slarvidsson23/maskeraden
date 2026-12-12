/**
 * Uppdragsväven, del tre: Brödet. Nattbagaren vid Södra torget delar ut det som blir över till dem som sover ute.
 * Två av dem som brukar komma har slutat komma. Spåret går genom Väntsalen till varvet, där någon betalar kontant
 * för nattarbete och tappar arbetarna på blod. Väven handlar om människorna det gäller, inte om vem som tjänar på
 * dem. Köparen är den som säljer blod ur Nattklinikens kylrum, och vem det är avgör stadens lottade intrig: listan på
 * varvet ger ett belägg mot just den, och sheriffen prövar det i sista scenen.
 */
import { followsLead, lead, type Story } from "../../rules-engine/src/index.ts";

const BRODET = { id: "brodet", title: "Brödet" } as const;

const TILL_VANTSALEN = lead(
  "den-som-inte-kom",
  "Bilen vid Väntsalen",
  "Jari och Lisen, som brukade hämta bröd vid Södra torget, tog ett nattjobb. En bil hämtar folk vid Väntsalen strax före midnatt.",
);
const TILL_VARVET = lead(
  "nattjobbet",
  "Nattjobbet på varvet",
  "Bilen från Väntsalen kör folk till varvet. De får fyrahundra kronor natten, kontant, och kommer tillbaka blekare.",
);
const TILL_MONA = lead(
  "mona-bakar-for-en-till",
  "Mona bakar för en till",
  "Det du såg på varvet hör hemma hos någon som kan göra något åt det. Mona Ek vid Södra torget väntar på att höra vad som hände med Jari och Lisen.",
);

export const BRODET_VID_DORRARNA: Story = {
  id: "brodet-vid-dorrarna",
  version: 1,
  title: "Brödet vid dörrarna",
  teaser: "Nattbageriet vid Södra torget delar ut det som blir över. Två som alltid kommer har slutat komma.",
  type: "street",
  register: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: BRODET,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Klockan tre öppnar nattbageriet vid Södra torget bakdörren och ställer ut en back med gårdagens bröd. Mona Ek, mjölig upp till armbågarna, räknar dem som kommer som en lärare räknar elever efter rasten. ”Jari och Lisen”, säger hon till ingen särskild. ”Tre nätter nu. De har kommit varje natt i två år.” Hon ser på dig, sedan på kön. ”Du ser inte ut att vara här för brödet.”",
      choices: [
        {
          id: "dela",
          label: "Hjälp henne dela ut brödet och fråga dem som kommer.",
          intent: "Få höra det de inte säger till en främling.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ingen pratar med den som frågar. Men den som räcker fram bröd får svar. En man med två par vantar på sig säger det till slut, mot vägen: ”De tog nattjobbet. Bilen vid Väntsalen, strax före tolv. Fyrahundra spänn. Jag sa nej.” Han ser på brödet. ”Jari hade inte råd att säga nej.”",
              effects: [TILL_VANTSALEN],
            },
          },
        },
        {
          id: "mona",
          label: "Fråga Mona varför hon bryr sig om två hon knappt känner.",
          intent: "Förstå vad hon riskerar.",
          outcomes: { auto: { next: "mona" } },
        },
        {
          id: "granden",
          label: "Låt en av dem i kön följa med dig ut i gränden.",
          intent: "Mätta dig där ingen saknar någon.",
          sin: { level: 7, act: "Att jaga bland dem som står i brödkön" },
          outcomes: {
            auto: {
              next: "END",
              text: "Han följer med för att du frågar snällt, och det är det värsta. Efteråt sitter han mot muren och blinkar. Innan du går säger han, sömnigt: ”Du är inte från bilen, va? De från bilen tar också. Men de betalar.”",
              effects: [
                { type: "blood", amount: 3 },
                TILL_VANTSALEN,
                {
                  type: "affected",
                  person: "Mannen med två par vantar",
                  key: "brodet.granden",
                  kind: "skada",
                  place: "sodra-torget",
                  note: "Han satt kvar mot muren när kön var slut. Mona såg att han inte tog något bröd.",
                },
              ],
            },
          },
        },
      ],
    },
    mona: {
      id: "mona",
      text: "Mona torkar händerna på förklädet tills det inte finns något mer att torka. ”Min bror tog ett nattjobb en gång. Det var välbetalt. Han kom hem blek, och sedan kom han inte hem.” Hon ställer ut en back till. ”Jag bakar för många. Jag vill veta vart de tar vägen.”",
      choices: [
        {
          id: "lova",
          label: "Lova att ta reda på var Jari och Lisen är.",
          intent: "Ge henne något att hålla i.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon nickar, som om löften är något man räknar som bröd. ”Fråga vid Väntsalen. Där samlas de som har slutat komma hit.” Hon ger dig en limpa. Du kan inte äta den. Du tar den ändå.",
              effects: [TILL_VANTSALEN],
            },
          },
        },
        {
          id: "staden",
          label: "Säg att städer slukar folk, och att hon inte kan rädda alla.",
          intent: "Inte lova något du kanske inte håller.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Nej”, säger Mona. ”Men jag kan räkna dem.” Hon vänder sig mot ugnen. Bakom dig säger en i kön, lågt: ”Bilen vid Väntsalen. Fråga där, om du inte vågar lova.”",
              effects: [TILL_VANTSALEN],
            },
          },
        },
      ],
    },
  },
};

export const DEN_SOM_INTE_KOM: Story = {
  id: "den-som-inte-kom",
  version: 1,
  title: "Bilen vid Väntsalen",
  teaser:
    "Strax före midnatt stannar en skåpbil utanför Väntsalen. Den som vill tjäna fyrahundra kronor kliver in.",
  type: "street",
  register: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: BRODET,
  requires: [followsLead("den-som-inte-kom")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "I Väntsalen sitter Tomas på samma bänk som han har sovit på sedan i höstas. Han har kammat sig. ”Jag ska jobba i natt”, säger han, som om han ber om lov. ”Jari gjorde det. Lisen också. Man får betalt direkt.” Han tittar mot glasdörrarna. Klockan är tio i tolv.",
      choices: [
        {
          id: "vanta",
          label: "Vänta i skuggan vid dörrarna och se vem som kör bilen.",
          intent: "Veta vem som hämtar dem.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Skåpbilen stannar med motorn igång. Föraren kliver inte ur, men du ser hans ansikte i ljuset från instrumentbrädan: blek och mycket stilla. Det är förmannen från varvet. I baksätet sitter tre som redan har varit med en gång. De sover med öppen mun.",
              effects: [TILL_VARVET],
            },
            failure: {
              next: "END",
              text: "Bilen är borta innan du hinner se föraren. Men på bakdörren sitter en gammal dekal som ingen har brytt sig om att skrapa bort: Vinterhamns varv.",
              effects: [TILL_VARVET],
            },
          },
        },
        {
          id: "pengar",
          label: "Ge Tomas fyrahundra kronor så att han slipper åka.",
          intent: "Skydda den som är kvar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tomas ser på sedlarna länge. ”Varför?” Du har inget svar som han skulle tro på. Han stoppar pengarna i innerfickan och sätter sig igen. ”De kör till varvet”, säger han när bilen har gått. ”De säger att det är skrot. Lisen sa att man får lägga sig en stund i en container. Att det gör lite ont i armen.”",
              effects: [
                { type: "willpower", amount: 1 },
                // Korrigeringsplanen 12 dec: pengarna kommer ur rollens kapital, och de köper en natt, inte fler.
                { type: "capital", amount: -40, note: "Fyrahundra kronor till Tomas" },
                {
                  type: "insight",
                  key: "brodet.tomas",
                  title: "Fyrahundra kronor",
                  text: "Jag köpte en natt åt Tomas. Det köper honom inte nästa.",
                },
                {
                  type: "affected",
                  person: "Tomas",
                  key: "brodet.tomas-stannade",
                  kind: "hjalp",
                  place: "vantsalen",
                  note: "Han slapp åka i natt. Pengarna räcker till en natt, inte till nästa.",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "Tomas sitter på samma bänk i Väntsalen. ”De kommer igen i kväll”, säger han till den som frågar. ”Jag har fyrahundra kvar. Det är inte samma sak som ett jobb.”",
                  effects: [],
                },
                TILL_VARVET,
              ],
            },
          },
        },
      ],
    },
  },
};

export const NATTJOBBET: Story = {
  id: "nattjobbet",
  version: 1,
  title: "Nattjobbet",
  teaser:
    "På varvet flyttar ett nattskift skrot som ingen ska ha. En i taget går de in i en container och kommer ut blekare.",
  type: "street",
  register: "street",
  area: "kajerna",
  themes: [],
  hours: 2,
  cooldown: "once",
  web: BRODET,
  requires: [followsLead("nattjobbet")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Längst in på varvet, där strålkastarna inte når, bär åtta människor skrot från en hög till en annan och tillbaka igen. Ingen kontrollerar vad de bär. Var tjugonde minut ropar någon ett namn, och den som ropas går in i en blå container. Den som kommer ut håller en bomullstuss mot armvecket och sätter sig en stund innan hen bär igen.",
      choices: [
        {
          id: "containern",
          label: "Gå in i containern när ingen ser.",
          intent: "Se vad som händer där inne.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: { next: "containern" },
            failure: {
              next: "containern",
              text: "Dörren gnisslar. Någon ute på varvet vänder sig om, men ingen säger något. Här vet alla att man inte frågar.",
              effects: [{ type: "trace", kind: "witness", severity: 1 }],
            },
          },
        },
        {
          id: "kon",
          label: "Ställ dig bland arbetarna och vänta på att bli uppropad.",
          intent: "Se hur det går till inifrån.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du bär skrot i en timme. När ditt namn inte ropas frågar du kvinnan bredvid varför. ”Man ska ha sovit ute i minst en månad”, säger hon. ”Annars saknar någon en.” Hon har en bomullstuss i varje armveck. Hon heter Lisen. Hon vill inte följa med dig, men hon säger var Mona kan hitta henne.",
              effects: [
                {
                  type: "knowledge",
                  key: "brodet.lisen",
                  title: "Lisen på varvet",
                  text: "Lisen är kvar på nattjobbet. Hon har blivit tappad två gånger samma natt. De som väljs ut har sovit ute i minst en månad, så att ingen saknar dem.",
                  certainty: "säker",
                },
                TILL_MONA,
              ],
            },
          },
        },
        {
          id: "pasarna",
          label: "Ta två påsar ur kylen åt dig själv.",
          intent: "Hungern först.",
          sin: { level: 7, act: "Att stjäla blod som människor har sålt för att överleva" },
          outcomes: {
            auto: {
              next: "END",
              text: "Påsarna är märkta med förnamn och datum. Den ena heter Jari. Blodet är varmt nog. Det smakar ingenting särskilt, och du vet inte vad du hade väntat dig. På väg ut ser du honom: han sitter med ryggen mot containern och sover, eller nästan.",
              effects: [{ type: "blood", amount: 2 }, TILL_MONA],
            },
          },
        },
      ],
    },
    containern: {
      id: "containern",
      text: "Containern är en mottagning: en brits, en droppställning, en kylväska med påsar märkta med förnamn och datum. På britsen ligger en ung man med grått ansikte och slutna ögon. Det är Jari. Ingen är där med honom. På en spik vid dörren hänger en lista: namn, datum, kronor. Ingen avsändare.",
      choices: [
        {
          id: "bar",
          label: "Bär ut Jari innan nästa namn ropas.",
          intent: "Få ut honom innan han tappas igen.",
          roll: { pool: ["attributes.strength", "abilities.athletics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Han väger ingenting. Du bär honom genom hålet i staketet och lägger honom på en bänk vid busshållplatsen, med en filt från skåpbilen. Han vaknar när du går. ”Mona”, säger han. ”Säg till Mona.”",
              effects: [{ type: "willpower", amount: 1 }, TILL_MONA],
            },
            failure: {
              next: "END",
              text: "Du kommer halvvägs till dörren innan förmannen står i den. Han ser på dig, sedan på Jari. ”Lägg ner honom”, säger han. ”Han har betalt för sin natt.” Du lägger ner honom. Listan har du fortfarande i fickan.",
              effects: [{ type: "exposure", amount: 1 }, TILL_MONA],
            },
          },
        },
        {
          id: "listan",
          label: "Ta listan från spiken.",
          intent: "Ha något som visar vad som pågår här.",
          outcomes: {
            auto: {
              next: "END",
              text: "Listan har fyrtio namn. Jari står på den sju gånger, Lisen fem. Längst ner står summan och en rad med blyerts: ”Leverans torsdag, kylrummet.” Påsarna från varvet går in genom Nattklinikens lastport och blandas med det som redan finns där. Den som säljer ur kylrummet säljer också Jari. Under listan sitter en sak till fast på spiken, och den säger vem.",
              effects: [
                {
                  type: "knowledge",
                  key: "brodet.listan",
                  title: "Listan från containern",
                  text: "En lista från containern på varvet: fyrtio namn, datum och kronor. Människor som sover ute tappas på blod mot kontant betalning. Leveransen går på torsdagar till Nattklinikens kylrum, och den som säljer därifrån säljer också det här.",
                  certainty: "säker",
                },
                { type: "intrigue_clue", role: "seller", kind: "culprit" },
                TILL_MONA,
              ],
            },
          },
        },
      ],
    },
  },
};

export const MONA_BAKAR_FOR_EN_TILL: Story = {
  id: "mona-bakar-for-en-till",
  version: 1,
  title: "Mona bakar för en till",
  teaser: "Nattbageriet vid Södra torget. Mona väntar på att få veta vad som hände med Jari och Lisen.",
  type: "street",
  register: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: { ...BRODET, final: true },
  requires: [followsLead("mona-bakar-for-en-till")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      variants: [
        {
          when: [{ type: "flag", key: "brodet.granden" }],
          text: "Mona har ställt ut två backar i natt. Mannen med två par vantar står inte i kön. ”Han satt mot muren hela förra natten”, säger hon innan du hunnit börja. ”Han tog inget bröd. Han sa att han var trött, bara trött.” Hon ser på dig lite för länge. Sedan lyssnar hon utan att avbryta, med händerna i degen. När du är klar slutar hon knåda. ”Så någon köper dem i bitar”, säger hon. ”Och någon säljer. Vet du vem?” Hon ser på dig. ”Vad gör man med det, där du kommer ifrån?”",
        },
      ],
      text: "Mona har ställt ut två backar i natt, fast kön är lika lång som förut. Hon lyssnar utan att avbryta, med händerna i degen. När du är klar slutar hon knåda. ”Så någon köper dem i bitar”, säger hon. ”Och någon säljer. Vet du vem?” Hon ser på dig. ”Vad gör man med det, där du kommer ifrån?”",
      choices: [
        {
          id: "ruth",
          label: "Ta det till sheriffen. Ruth stänger sådant som syns.",
          intent: "Låta den som har mandatet stänga containern.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth lyssnar på kajen med armarna i kors. ”Det här är min hamn”, säger hon bara. Natten efter står den blå containern öppen och tom, och skåpbilen kör inte mer. Förmannen syns på varvet igen veckan efter, som om ingenting har hänt. Om du hade ett namn med dig har hon prövat det mot sina egna. Vad hon kom fram till säger hon bara till dig.",
              effects: [
                { type: "relation", npc: "ruth", trust: 1, note: "Gav henne containern på varvet." },
                { type: "intrigue_clue", role: "seller", kind: "verify" },
              ],
            },
          },
        },
        {
          id: "lea",
          label: "Ge det till Lea Nordin på tidningen, utan oss i det.",
          intent: "Låta människorna få veta, så att fler slutar ta jobbet.",
          risk: "Det som står i tidningen kan läsas av fel ögon.",
          outcomes: {
            auto: {
              next: "END",
              text: "Lea skriver om olaglig blodgivning på varvet, betald kontant, utan läkare. Det blir en notis på sidan sju och en debatt om fattigdom. Ingen skriver om vem som drack blodet. Kön vid Södra torget blir längre i en vecka, sedan kortare igen. Några tar jobbet ändå. Fyrahundra kronor är fyrahundra kronor.",
              effects: [
                { type: "exposure", amount: 1 },
                {
                  type: "news",
                  medium: "Vinterhamns Tidning",
                  headline: "Olaglig blodgivning på varvet",
                  body: "Hemlösa har betalats kontant för att lämna blod utan läkare. Polisen säger att ingen anmälan har kommit in.",
                },
              ],
            },
          },
        },
        {
          id: "mona",
          label: "Hjälp Mona att baka för fler, så att färre behöver jobbet.",
          intent: "Ta hand om dem det gäller, inte om dem som tjänar på det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det är inte svaret på frågan om vem som köper. Men du bär säckar i tre nätter, och Mona hittar ett kyrkkök som tar emot dem som kommer för sent. Jari står i kön en natt veckan efter. Han är fortfarande grå, men han äter. Mona räknar honom två gånger.",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "insight",
                  key: "brodet.mona",
                  title: "Brödet",
                  text: "Jag kunde inte stänga det som köper människor i bitar. Jag kunde bära mjöl. Det räckte inte, och det var ändå något.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const VAVEN_BRODET: readonly Story[] = [
  BRODET_VID_DORRARNA,
  DEN_SOM_INTE_KOM,
  NATTJOBBET,
  MONA_BAKAR_FOR_EN_TILL,
];
