/**
 * Giovannikrönikan, del II: nätterna mellan huvudscenerna (en modigare krönika, 14 december). Rom, Alperna och
 * London 1666.
 *
 * Det modiga här är 1600-talets egen grymhet: kedjor och solstrimmor, pestens massgravar, munkar med en tro som
 * bränner. Vampyrerna är inte värre än människorna omkring dem, och rollen får välja vilken av dem hon är.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { nightStory } from "./natter.ts";

const R = (key: string) => ({ type: "flag" as const, key: `europa.rykte.${key}`, value: true });

export const FANGARNA: Story = nightStory("rom", {
  id: "fangarna",
  version: 1,
  era: "1666",
  title: "Fångarna",
  teaser:
    "Två av konspiratörerna från middagen sitter kedjade under Casa Hardestadt. De har suttit så i två hundra år.",
  type: "personal",
  register: "private",
  area: "rom",
  place: "casa-hardestadt",
  themes: ["violence", "torture"],
  hours: 0,
  cooldown: "once",
  entry: "cellen",
  nodes: {
    cellen: {
      id: "cellen",
      present: ["Marchettus", "Lady Theophana"],
      text: "Grundarna flyttade dem hit från fästningen i Frankrike förra månaden, för att ha dem nära när tjuven hittas. Cellen ligger under sepulkrets ben, och i taket finns ett schakt som släpper ner en strimma dagsljus varje middag. Strimman har bränt ett spår i stengolvet, två fingrar djupt, precis framför deras fötter. Marchettus den djärve är bara skägg och senor nu, rött skägg som har blivit brunt av smuts. Lady Theophana sitter bredvid honom med vissna blommor i det långa håret; någon har gett henne nya varje vecka i två sekler, och hon har låtit dem vissna allihop. Hon ser upp när du kommer in. ”Där är du”, säger hon. ”Du har vuxit.”",
      choices: [
        {
          id: "fraga",
          label: "Fråga Theophana vad hon vet om tjuven.",
          intent: "Få det Hardestadt skickade dig efter.",
          outcomes: { auto: { next: "profetian" } },
        },
        {
          id: "pina",
          label: "Dra Marchettus kedja så att handleden når strimman nästa middag, om han inte talar.",
          intent: "Få svar med det enda de fortfarande fruktar.",
          sin: { level: 5, act: "Pinade en fastkedjad fånge med solen." },
          outcomes: {
            auto: {
              next: "profetian",
              text: "Han skrattar åt dig, som han skrattade vid bordet. Sedan, när du spänner kedjan, slutar han skratta. Han talar inte. Men Theophana gör det, fort, för hans skull.",
              effects: [
                { type: "legacy", key: "giovanni-2:pinade-marchettus" },
                {
                  type: "affected",
                  person: "Marchettus",
                  key: "europa.marchettus",
                  kind: "skada",
                  place: "casa-hardestadt",
                  note: "Marchettus fick kedjan spänd mot solstrimman av någon som en gång satt vid hans bord.",
                },
              ],
            },
          },
        },
      ],
    },
    profetian: {
      id: "profetian",
      present: ["Lady Theophana"],
      text: "”Den unge mörke mannen med de vackra händerna”, säger Theophana, och gungar fram och tillbaka. ”Han läser när han inte borde. Han ska till en stad som brinner, och han tar en kvinna i svart med sig utan att veta det. Rödhårig under svartfärgen. Du känner henne. Hon låg på fatet.” Hon slutar gunga. ”Och om tvåhundra år sitter du och jag vid ett annat bord. Jag minns inte vilket. Jag minns att du betalade.” Marchettus har lagt huvudet mot väggen och blundar. ”Låt oss gå”, säger han utan att öppna ögonen. ”Eller låt oss dö. Det ena eller det andra. Jag bryr mig inte längre om vilket.”",
      choices: [
        {
          id: "nad",
          label: "Ge Marchettus det han ber om. Lossa kedjan och för honom upp till taket före gryningen.",
          intent: "Ge honom slutet han har bett om i två hundra år.",
          sin: { level: 4, act: "Gav en fånge den slutliga döden på hans egen begäran." },
          outcomes: {
            auto: {
              next: "END",
              text: "Han går själv, stödd mot din axel, uppför trappan och ut på taket där Roms kupoler ligger i blått ljus. Han sätter sig med benen över kanten. ”Du var den enda av dem som tittade på mig som om jag var något annat än en hund”, säger han. Sedan går solen upp, och du hinner precis in. Hardestadt kommer att vara rasande. Theophana sjunger en vaggvisa hela den dagen.",
              effects: [
                { type: "legacy", key: "giovanni-2:gav-marchettus-solen" },
                {
                  type: "affected",
                  person: "Marchettus",
                  key: "europa.marchettus",
                  kind: "hjalp",
                  place: "casa-hardestadt",
                  note: "Marchettus fick se solen gå upp över Rom efter två hundra år i kedjor, och det var det sista han såg.",
                },
              ],
            },
          },
        },
        {
          id: "losa",
          label: "Lös Theophanas kedja och lämna dörren olåst efter dig.",
          intent: "Släppa en av dem fri, och låta Grundarna tro att det var hon själv.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon reser sig, sträcker på sig som en katt, och kysser dig på pannan. Sedan är hon borta i katakomberna, med de vissna blommorna kvar på golvet. Ingen kan bevisa något. Om hundrafemtio år kommer hon att sitta vid ett annat bord.",
              effects: [
                { type: "legacy", key: "giovanni-2:slappte-theophana" },
                R("theophana"),
                {
                  type: "affected",
                  person: "Lady Theophana",
                  key: "europa.theophana",
                  kind: "hjalp",
                  place: "casa-hardestadt",
                  note: "Lady Theophana försvann ur cellen under Casa Hardestadt, med en kyss på någons panna.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Låset är tyskt och nytt, och det håller. När du går hör du Theophana skratta åt något, och Marchettus säga åt henne att vara tyst.",
            },
          },
        },
        {
          id: "ga",
          label: "Gå upp och lämna din rapport till Hardestadt.",
          intent: "Göra ditt uppdrag och inget mer.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hardestadt lyssnar och nickar. ”Hon är galen”, säger han om Theophana. ”Hon har haft rätt elva gånger av tolv.” Han skickar två ryttare norrut samma natt.",
              effects: [{ type: "legacy", key: "giovanni-2:theophanas-profetia" }],
            },
          },
        },
      ],
    },
  },
});

export const DEN_GAMLE_KUSKEN: Story = nightStory("rom", {
  id: "den-gamle-kusken",
  version: 1,
  era: "1666",
  title: "Den gamle kusken",
  teaser: "Mannen som borstar hästar vid Casa Hardestadt i regnet är Roderigo. Han håller på att dö.",
  type: "personal",
  register: "private",
  area: "rom",
  place: "casa-hardestadt",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "legacy", key: "giovanni-1:roderigo:van" }],
  entry: "stallet",
  nodes: {
    stallet: {
      id: "stallet",
      present: ["Roderigo"],
      text: "Han är gammal nu, på riktigt. Hardestadt slutade ge honom av sitt blod för trettio år sedan, när han inte längre kunde köra fort nog, och åren har kommit ikapp honom på en gång, som en flod genom en bruten damm. Han är tvåhundraåttiosju år och ser ut som nittio. Händerna darrar när han borstar stoet, som är en ättling i femtonde led till Bella. ”Jag visste att ni skulle komma”, säger han. ”Jag har väntat med att dö.”",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:lovade-roderigo" }],
          text: "Han är gammal nu, på riktigt. Hardestadt slutade ge honom av sitt blod för trettio år sedan, och åren har kommit ikapp honom på en gång. Han ser ut som nittio. Händerna darrar när han borstar stoet, en ättling i femtonde led till Bella. ”Ni lovade mig en sak i ett stall en gång”, säger han. ”Jag har tänkt på det varje dag. Jag tänkte att ni kanske hade glömt. Jag ville se er ansikte när jag frågar om ni minns.”",
        },
      ],
      choices: [
        {
          id: "blod",
          label: "Ge honom av ditt blod, så att han får några år till.",
          intent: "Inte förlora honom än.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han dricker, för han är för svag för att säga nej, och för att en del av honom vill. Händerna slutar darra. Han tackar dig, och han menar det, och han ser på dig med samma blick som Paul gjorde en gång, och han hatar sig själv lite för det. Han kör din vagn ut ur Rom när det är dags.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "legacy", key: "giovanni-2:roderigo-lever" },
                {
                  type: "affected",
                  person: "Roderigo",
                  key: "europa.roderigo",
                  kind: "hjalp",
                  place: "casa-hardestadt",
                  note: "Roderigo fick blod av en gammal bekant i stallet i Rom, och några år till.",
                },
              ],
            },
          },
        },
        {
          id: "lata",
          label: "Sätt dig hos honom i halmen och låt honom dö som en människa.",
          intent: "Hålla det du lovade, eller det du borde ha lovat.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det tar resten av natten. Han berättar om Venedig, om hästar han har haft, om en flicka i Padua som han aldrig vågade tala med. Strax före gryningen ber han dig gå. ”Jag vill inte att ni ska se solen ta mig”, säger han. ”Det är det enda jag har som ni inte har.” Du går. När du kommer tillbaka nästa natt har de redan begravt honom, utanför murarna, utan kors. Du sätter ett.",
              effects: [
                { type: "willpower", amount: 1 },
                { type: "legacy", key: "giovanni-2:roderigo-dog-som-manniska" },
                {
                  type: "affected",
                  person: "Roderigo",
                  key: "europa.roderigo",
                  kind: "lofte",
                  place: "casa-hardestadt",
                  note: "Roderigo dog som en människa i stallet i Rom, med någon bredvid sig.",
                },
              ],
            },
          },
        },
        {
          id: "forvandla",
          label: "Ge honom din död i stället för hans egen. Han kommer att förlåta dig, en dag.",
          intent: "Behålla honom för evigt, vad han än har bett om.",
          sin: { level: 6, act: "Förvandlade en man som hade bett att slippa." },
          outcomes: {
            auto: {
              next: "END",
              text: "Han förstår vad du gör när det är för sent att säga nej, och han säger nej ändå, med munnen full av ditt blod. Han vaknar nästa natt med samma darrande händer och en ny hunger, och han ser inte på dig. Han kommer att leva i fyrahundra år till, och han kommer aldrig att be igen.",
              effects: [
                { type: "blood", amount: -3 },
                { type: "legacy", key: "giovanni-2:forvandlade-roderigo" },
                {
                  type: "affected",
                  person: "Roderigo",
                  key: "europa.roderigo",
                  kind: "skada",
                  place: "casa-hardestadt",
                  note: "Roderigo blev det han hade bett Gud att slippa, av någon han litat på.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const BOKBINDAREN: Story = nightStory("rom", {
  id: "bokbindaren",
  version: 1,
  era: "1666",
  title: "Bokbindaren i Trastevere",
  teaser: "En bokbindare har bundit om en bok på ett språk han inte kunde läsa. Han behöll ett blad.",
  type: "lore",
  register: "street",
  area: "rom",
  place: "via-frattina",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "verkstaden",
  nodes: {
    verkstaden: {
      id: "verkstaden",
      present: ["Giacomo Pinti"],
      text: "Giacomo Pinti har sin verkstad i en källare i Trastevere, bland limgrytor och pressar och kalvskinn som hänger på tork. Han är femtio, nästan blind av nattarbete, och han säljer helst till präster. För tre veckor sedan kom en ung mörk man med en silverring och bad honom binda om en hög gamla ark i nytt skinn, utan att fråga vad det var. Pinti frågade inte. Men ett av arken var för trasigt för att sy in, så han lade det åt sidan. Det ligger i en låda under bänken. Han vet att det är värt något, för i förrgår kom en kvinna i svart och frågade efter det, och han sa nej, för han tyckte inte om hennes ögon.",
      choices: [
        {
          id: "kopa",
          label: "Köp bladet för vad han än begär.",
          intent: "Få bladet utan att skada honom.",
          outcomes: {
            auto: {
              next: "bladet",
              text: "Han begär mer än han tjänar på ett år och ser förvånad ut när du betalar.",
              effects: [
                { type: "capital", amount: -2, note: "Ett blad ur den kaldeiska texten." },
                {
                  type: "affected",
                  person: "Giacomo Pinti",
                  key: "europa.pinti",
                  kind: "hjalp",
                  place: "via-frattina",
                  note: "Bokbindaren Giacomo Pinti sålde ett trasigt blad för ett års förtjänst.",
                },
              ],
            },
          },
        },
        {
          id: "stjala",
          label: "Vänta tills han går upp för att äta, och ta det ur lådan.",
          intent: "Få bladet utan att någon vet att du har det.",
          sin: { level: 7, act: "Stal ett blad ur en bokbindares låda." },
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "bladet",
              sin: { level: 7, act: "Stal ett blad ur en bokbindares låda." },
              effects: [
                {
                  type: "affected",
                  person: "Giacomo Pinti",
                  key: "europa.pinti",
                  kind: "skada",
                  place: "via-frattina",
                  note: "Bokbindaren Giacomo Pinti fann lådan tom och trodde att kvinnan i svart hade tagit bladet.",
                },
              ],
            },
            failure: {
              next: "END",
              sin: null,
              text: "Trappan knarrar. Han är tillbaka innan du har öppnat lådan, och han ser på dig med sina skumma ögon och säger att du ska gå. Nästa natt är verkstaden tom. Han har flyttat, och bladet med honom.",
              effects: [R("pinti")],
            },
          },
        },
      ],
    },
    bladet: {
      id: "bladet",
      text: "Bladet är kalvskinn, mörkt av ålder, med en skrift som rör sig när du inte tittar rakt på den. Kaldeiska, mitt i en mening. Du kan inte läsa den. Men längst ner i marginalen har någon, för länge sedan, ritat en liten bild: en kvinna med vingar och fågelfötter, som står på två lejon. Och under den, med en annan hand, på latin: Hon som sade nej.",
      choices: [
        {
          id: "behalla",
          label: "Lägg bladet i innerfickan och ta det med dig.",
          intent: "Ha det med dig när du hittar resten.",
          outcomes: {
            auto: {
              next: "END",
              effects: [
                {
                  type: "item",
                  key: "kaldeiska-bladet",
                  name: "Det kaldeiska bladet",
                  description:
                    "Ett trasigt blad ur manuskriptet, med en bild av en kvinna med vingar i marginalen och orden: Hon som sade nej.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-2:kaldeiska-bladet" },
              ],
            },
          },
        },
      ],
    },
  },
});

export const HOSPITSET: Story = nightStory("alperna", {
  id: "hospitset",
  version: 1,
  era: "1666",
  title: "Hospitset på S:t Bernhard",
  teaser: "Snöstorm i passet. Det enda tak inom en natts färd tillhör munkar vars tro bränns.",
  type: "street",
  register: "street",
  area: "jura",
  place: "basel",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "porten",
  nodes: {
    porten: {
      id: "porten",
      present: ["Broder Anselm"],
      text: "Stormen kom från ingenstans vid middagstid, och nu är passet ett vitt raseri där vägen inte går att se. Hospitset ligger som en sten i snön med ett enda fönster tänt. Augustinerbröderna har stora hundar som hittar de förfrusna, och hundarna skäller som galna när du närmar dig porten. Broder Anselm öppnar med en lykta. Han är ung, med frost i ögonfransarna, och han ser på dig, och han ser på hundarna, och han gör korstecknet utan att veta varför. Luften från porten är varm och trycker mot dig som en hand mot bröstet.",
      choices: [
        {
          id: "husrum",
          label: "Be om husrum, och låtsas vara en resenär som alla andra.",
          intent: "Överleva natten under tak.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Han släpper in dig. Hela natten sitter du i det kallaste hörnet med ryggen mot kapellet, och varje gång bröderna sjunger känns det som om någon skrapar på dina ben. Vid gryningen ger Anselm dig ett bröd för vägen. Du tar det. Du ger det till hundarna.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-2:sov-i-hospitset" },
              ],
            },
            failure: {
              next: "stormen",
              text: "Han ser på dig länge, och sedan säger han, mycket vänligt, att det finns ett stall på baksidan.",
            },
          },
        },
        {
          id: "storm",
          label: "Tacka och vänd om, ut i stormen.",
          intent: "Inte gå in där det inte är menat för dig.",
          outcomes: { auto: { next: "stormen" } },
        },
        {
          id: "ta",
          label: "Hungern efter tre nätters ritt är för stor. Ta Anselm i porten innan han hinner ropa.",
          intent: "Mätta odjuret och få komma in.",
          sin: { level: 7, act: "Drack av en munk i porten till hans eget hospits." },
          outcomes: {
            auto: {
              next: "END",
              text: "Hans blod smakar som att svälja ljus. Det gör ont, i munnen, i strupen, ända ned. Han släpper lyktan, och den slocknar i snön, och han ber hela tiden du dricker, och bönen bränner. När de andra bröderna kommer ut med facklor är du redan borta i stormen med blåsor på läpparna som inte läker på en vecka. De vet nu vad som går i passet.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "legacy", key: "giovanni-2:drack-av-anselm" },
                R("hospitset"),
                {
                  type: "affected",
                  person: "Broder Anselm",
                  key: "europa.anselm",
                  kind: "skada",
                  place: "basel",
                  note: "Broder Anselm överfölls i hospitsets port en stormnatt, och bad hela tiden.",
                },
              ],
            },
          },
        },
      ],
    },
    stormen: {
      id: "stormen",
      text: "Stallet är inget stall utan en stenbod där getterna står. Du gräver ner dig i halmen bland dem och lyssnar på stormen. Mot morgonen kommer en av hundarna in, stor som en kalv, och lägger sig tvärs över dörren. Den morrar inte. Den ligger bara där, mellan dig och dagsljuset, tills solen har gått upp och ned igen. Du förstår aldrig varför.",
      choices: [
        {
          id: "ga",
          label: "Klappa hunden när du går, en gång.",
          intent: "Tacka den som vaktade dig.",
          outcomes: {
            auto: {
              next: "END",
              effects: [{ type: "legacy", key: "giovanni-2:hunden-pa-s-t-bernhard" }],
            },
          },
        },
      ],
    },
  },
});

export const PESTGROPARNA: Story = nightStory("london66", {
  id: "pestgroparna",
  version: 1,
  era: "1666",
  title: "Pestgroparna",
  teaser:
    "London har förlorat var sjätte människa till pesten. Några av husen med röda kors på dörren lever fortfarande.",
  type: "street",
  register: "street",
  area: "london",
  place: "strand",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "gropen",
  nodes: {
    gropen: {
      id: "gropen",
      text: "Gropen vid Finsbury är fyrtio fot djup och halvfull. De lägger kalk mellan lagren. Kärrorna kommer fortfarande, inte varje natt som förra året men ofta nog, och männen som kör dem har näsdukar indränkta i ättika för munnen. På andra sidan gatan står ett hus med ett rött kors målat på dörren och orden Herre förbarma dig över oss, och en vakt på en pall utanför som ska se till att ingen går ut. Inifrån hör du en kvinna hosta, och en man som ber henne att inte göra det, som om det hjälpte.",
      choices: [
        {
          id: "dorren",
          label: "Gå förbi vakten och in i huset.",
          intent: "Se vem som är där inne.",
          outcomes: { auto: { next: "huset" } },
        },
        {
          id: "gropen",
          label:
            "Gå ner i gropen bland de döda, där ingen ser dig, och lyssna efter någon som fortfarande andas.",
          intent: "Mata dig där det inte kostar någon något.",
          sin: { level: 8, act: "Drack av de döende i pestgropen." },
          outcomes: {
            auto: {
              next: "END",
              text: "Det finns alltid någon. En gammal man, kastad i för tidigt. Hans blod är tunt och smakar av feber och något ruttet under, och efteråt är du sjuk i tre nätter på ett sätt du inte har varit sedan du levde. Pestens blod är inte gift för dig. Men det är inte mat heller.",
              effects: [
                { type: "blood", amount: 1 },
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-2:drack-i-pestgropen" },
                {
                  type: "affected",
                  person: "De döende vid Finsbury",
                  key: "europa.pestgropen",
                  kind: "skada",
                  place: "strand",
                  note: "En gammal man som kastats levande i pestgropen vid Finsbury tömdes på det sista han hade.",
                },
              ],
            },
          },
        },
      ],
    },
    huset: {
      id: "huset",
      present: ["Sarah Gaunt", "John Gaunt"],
      text: "Vakten sover; det är inte svårt att se till att han fortsätter med det. Inne i huset luktar det svett och ättika och den söta lukten av svullnader som har brustit. Sarah Gaunt ligger i sängen med feber och böldar i armhålorna. Hennes man John sitter bredvid henne. Han är frisk. Han har varit instängd med henne i tjugotvå dagar, för det är lagen, och han kommer att dö av det, för det är också lagen. Han ser upp när du kommer in. Han är för trött för att bli rädd. ”Är ni läkare?” frågar han.",
      choices: [
        {
          id: "ut",
          label: "Ta ut John genom bakgården innan vakten vaknar. Sarah är för sjuk att flytta.",
          intent: "Rädda den som går att rädda.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han vill inte gå. Han går ändå, när Sarah ber honom med det sista hon har. Du ger honom pengar och sätter honom på en pråm uppför floden. Sarah dör innan gryningen, ensam, med fönstret öppet för att hon bad om det. Han kommer att leva till 1702 och aldrig förlåta sig.",
              effects: [
                { type: "capital", amount: -1, note: "John Gaunts pråm uppför floden." },
                { type: "legacy", key: "giovanni-2:raddade-john-gaunt" },
                R("gaunt"),
                {
                  type: "affected",
                  person: "John Gaunt",
                  key: "europa.gaunt",
                  kind: "hjalp",
                  place: "strand",
                  note: "John Gaunt kom ut ur ett pesthus levande, och fick leva med att han lämnade sin fru.",
                },
              ],
            },
          },
        },
        {
          id: "slut",
          label: "Sarah ber dig med blicken. Ge henne ett snabbt slut, medan John håller hennes hand.",
          intent: "Låta henne slippa de sista dagarna.",
          sin: { level: 5, act: "Dödade en döende kvinna på hennes egen begäran." },
          outcomes: {
            auto: {
              next: "END",
              text: "John förstår, och han nickar, och han håller hennes hand. Det går fort, och det gör inte ont för henne. Efteråt sitter han kvar och ser på dig, och han säger tack, och det är det värsta någon har sagt till dig i hela ditt liv.",
              effects: [
                { type: "legacy", key: "giovanni-2:gav-sarah-slutet" },
                {
                  type: "affected",
                  person: "John Gaunt",
                  key: "europa.gaunt",
                  kind: "mote",
                  place: "strand",
                  note: "John Gaunt höll sin frus hand när en främling gav henne ett snabbt slut.",
                },
              ],
            },
          },
        },
        {
          id: "sitta",
          label: "Sätt dig hos dem till gryningen, och säg att du är läkare.",
          intent: "Ge dem sällskap, som är allt du har.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du byter hennes kompresser och lyssnar på honom berätta om deras bröllop. Det är mer än någon har gjort för dem på tjugotvå dagar. När du går andas hon fortfarande. Du får aldrig veta hur det gick.",
              effects: [
                { type: "willpower", amount: 1 },
                { type: "legacy", key: "giovanni-2:satt-hos-gaunts" },
              ],
            },
          },
        },
      ],
    },
  },
});

export const LARARNA_I_ROM: Story = nightStory("rom", {
  id: "lararna-i-rom",
  version: 1,
  era: "1666",
  title: "Lärarna i Rom",
  teaser: "Rom har lärare för allt. Alla tar betalt, och alla i olika valuta.",
  type: "lore",
  register: "private",
  area: "rom",
  place: "casa-hardestadt",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "lararna",
  nodes: {
    lararna: {
      id: "lararna",
      text: "Två hundra år har lärt dig att det man inte har lärt sig av någon har man inte lärt sig alls. I Rom finns det tre som kan lära dig något nytt. Mistress Fanchon av Tremere, i Casa Hardestadt, som ville binda dig redan 1444. Adonijah ben Reuven i judiska kvarteret, som räknar på namn och vet saker om det dolda som ingen kyrka erkänner. Och Ugo, en Nosferatu i katakomberna under Trastevere, som har gömt sig för påvens gardister i hundra år.",
      choices: [
        {
          id: "fanchon",
          label: "Gå till Mistress Fanchon och be om hennes konst.",
          intent: "Lära dig Thaumaturgy, som Tremere aldrig ger bort.",
          outcomes: { auto: { next: "fanchon" } },
        },
        {
          id: "adonijah",
          label: "Gå till Adonijah i judiska kvarteret efter utgångsförbudet.",
          intent: "Lära dig det dolda och det lärda, Occult och Academics.",
          outcomes: { auto: { next: "adonijah" } },
        },
        {
          id: "ugo",
          label: "Gå ner i katakomberna under Trastevere och leta upp Ugo.",
          intent: "Lära dig Obfuscate, att inte synas.",
          outcomes: { auto: { next: "ugo" } },
        },
        {
          id: "ingen",
          label: "Ingen av dem. Du lär dig själv, eller inte alls.",
          intent: "Inte stå i skuld till någon.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går ensam genom Rom med det du kan. Det räcker. För tillfället.",
              effects: [{ type: "legacy", key: "giovanni-2:larde-sig-sjalv" }],
            },
          },
        },
      ],
    },
    fanchon: {
      id: "fanchon",
      present: ["Mistress Fanchon"],
      text: "Hon tar emot dig i ett rum utan fönster, med flätorna uppsatta och händerna i knät. ”Klanen ger inte bort sin konst”, säger hon. ”Men jag är inte klanen i kväll. Jag är en kvinna som har väntat i två hundra år på att du skulle komma tillbaka.” Hon häller blod i en skål. Hennes eget. ”Tre klunkar. En i kväll. Två senare, när du behöver mer. Du vet vad det betyder.”",
      choices: [
        {
          id: "dricka",
          label: "Drick den första klunken.",
          intent: "Betala med det första steget mot att bli hennes.",
          themes: ["compulsion"],
          outcomes: {
            auto: {
              next: "END",
              text: "Det smakar av järn och av något bittert, som ett läkemedel. Hon ler för första gången. Sedan börjar hon undervisa, och hon är en lysande lärare, tålmodig, exakt. När du går hem den natten tänker du på henne, och du vet att det är blodet som tänker.",
              effects: [
                { type: "legacy", key: "giovanni-2:larare:disciplines.thaumaturgy" },
                { type: "legacy", key: "giovanni-2:larare:fanchon" },
                { type: "legacy", key: "giovanni-2:fanchons-forsta-klunk" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Säg nej. Du minns varför du sa nej 1444.",
          intent: "Inte bli hennes.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon häller tillbaka blodet i flaskan med stadiga händer. ”Jag har tid”, säger hon. Det är det mest skrämmande hon kunde ha sagt.",
              effects: [{ type: "legacy", key: "giovanni-2:larare:avstod-fanchon" }],
            },
          },
        },
      ],
    },
    adonijah: {
      id: "adonijah",
      present: ["Adonijah ben Reuven"],
      text: "Han öppnar innan du har knackat och ser på dig med de där ögonen som räknar. ”Du vill lära dig”, säger han. ”Bra. Det vill de flesta av er inte. Ni vill bara veta.” Han har lera under naglarna. ”Mitt pris är enkelt. Om det någon gång kommer folk med facklor till den här grinden, och du är i Rom, så står du vid den. Inte på dess utsida.”",
      choices: [
        {
          id: "lova",
          label: "Lova honom det.",
          intent: "Betala med ett löfte om att skydda kvarteret.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han nickar och drar fram en stol. Sedan börjar han, och han slutar inte förrän gryningen: om namnens siffror, om bokstäverna som skapade världen, om leran och om ordet man skriver i den. Du kommer aldrig att se en bok på samma sätt igen.",
              effects: [
                { type: "legacy", key: "giovanni-2:larare:abilities.occult" },
                { type: "legacy", key: "giovanni-2:larare:abilities.academics" },
                { type: "legacy", key: "giovanni-2:larare:adonijah" },
                { type: "legacy", key: "giovanni-2:lofte-till-ghettot" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Säg att du inte kan lova något som kanske aldrig går att hålla.",
          intent: "Inte lova för mycket.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han ser nästan lättad ut. ”Ärligt”, säger han. ”Då lär jag dig ingenting. Men du får gärna komma och prata.”",
              effects: [{ type: "legacy", key: "giovanni-2:larare:avstod-adonijah" }],
            },
          },
        },
      ],
    },
    ugo: {
      id: "ugo",
      present: ["Ugo"],
      text: "Han hittar dig, inte tvärtom. Plötsligt står han bredvid dig i gången, en varelse som ser ut som någon har format en människa av vax och sedan glömt honom framför elden. ”Du vill försvinna”, säger han. ”Alla vill det, förr eller senare. Jag lär dig. Men jag vill ha ett namn. Någon i påvens garde som vet för mycket om mig. Du tar hand om honom.”",
      choices: [
        {
          id: "ja",
          label: "Säg ja, och ta hand om gardisten.",
          intent: "Betala med en annan människas tystnad.",
          sin: { level: 6, act: "Tystade en gardist åt en Nosferatu för att få lära sig." },
          outcomes: {
            auto: {
              next: "END",
              text: "Gardisten heter Matteo och har tre barn. Det spelar ingen roll. Ugo lär dig att gå genom en full piazza utan att någon ser dig, och första gången du gör det står du bredvid Matteos änka på hans begravning.",
              effects: [
                { type: "legacy", key: "giovanni-2:larare:disciplines.obfuscate" },
                { type: "legacy", key: "giovanni-2:larare:ugo" },
                {
                  type: "affected",
                  person: "Gardisten Matteo",
                  key: "europa.matteo",
                  kind: "skada",
                  place: "via-frattina",
                  note: "Gardisten Matteo tystades för att en Nosferatu i katakomberna skulle få lära ut sin konst.",
                },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Säg att du inte tar liv på beställning.",
          intent: "Inte betala med någon annans liv.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han skrattar, ett ljud som vatten i ett avlopp. ”Då får du synas”, säger han, och försvinner mitt framför dig, som för att visa vad du går miste om.",
              effects: [{ type: "legacy", key: "giovanni-2:larare:avstod-ugo" }],
            },
          },
        },
      ],
    },
  },
});

export const GRINDEN: Story = nightStory("rom", {
  id: "grinden",
  version: 1,
  era: "1666",
  title: "Grinden efter utgångsförbudet",
  teaser: "Ghettots grindar stängs vid solnedgång. Den som är på fel sida får ta sitt straff av gardet.",
  type: "street",
  register: "street",
  area: "rom",
  place: "judiska-kvarteret",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "grinden",
  nodes: {
    grinden: {
      id: "grinden",
      present: ["Samuel Corcos"],
      text: "Grinden till ghettot är stängd och låst sedan solnedgången, som varje natt, som påven har bestämt. På fel sida om den ligger en man i den gula hatt som lagen kräver, och tre av stadens gardister sparkar honom i tur och ordning, inte hårt nog att döda, bara nog. Han heter Samuel Corcos, får du veta senare, och han kom för sent från en förlossning i Trastevere, där han var den enda läkaren som kom. Bakom grinden står folk och ser på, tysta, med lyktor. Ingen av dem kan öppna. Gardisterna skrattar. En av dem har börjat lossa på byxorna.",
      choices: [
        {
          id: "ingripa",
          label: "Gå fram och säg åt gardisterna att sluta.",
          intent: "Stoppa det, inför alla som ser på.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du behöver inte höja rösten. Något i hur du står får den äldste av dem att ta ett steg tillbaka, och sedan ett till. De går. Du hjälper Samuel upp och bankar på grinden tills någon öppnar, påvens lag eller inte. Bakom de andra står en gammal man med lera under naglarna och ser på dig. Han nickar.",
              effects: [
                { type: "legacy", key: "giovanni-2:grinden:stoppade-gardet" },
                {
                  type: "xp",
                  reason: "stand",
                  source: "grinden",
                  part: 2,
                  note: "Stod mellan gardet och en man på fel sida om grinden.",
                },
                {
                  type: "affected",
                  person: "Samuel Corcos",
                  key: "europa.corcos",
                  kind: "hjalp",
                  place: "judiska-kvarteret",
                  note: "Läkaren Samuel Corcos slapp gardets straff utanför grinden, och kom hem.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "De vänder sig mot dig i stället. Det är tre av dem, och du är tvungen att välja mellan att visa vad du är och att ta det. Du tar det. När de är klara med dig är de för trötta för att fortsätta med honom. Gamle Adonijah hjälper er båda in, och han säger ingenting om att dina sår redan har slutat blöda.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-2:grinden:tog-slagen" },
                {
                  type: "xp",
                  reason: "stand",
                  source: "grinden",
                  part: 2,
                  note: "Tog gardets slag i en annans ställe.",
                },
                {
                  type: "affected",
                  person: "Samuel Corcos",
                  key: "europa.corcos",
                  kind: "hjalp",
                  place: "judiska-kvarteret",
                  note: "Läkaren Samuel Corcos klarade sig, för att en främling tog slagen.",
                },
              ],
            },
          },
        },
        {
          id: "gardisten",
          label: "Vänta tills de går, och följ efter den som lossade på byxorna.",
          intent: "Straffa honom på ditt sätt, där ingen ser.",
          sin: { level: 6, act: "Drack en gardist till medvetslöshet som straff." },
          outcomes: {
            auto: {
              next: "END",
              text: "Han kissar mot en vägg vid Tibern när du tar honom. Du låter honom leva, men bara precis, och du ser till att han vet varför. Samuel Corcos ligger kvar utanför grinden till gryningen, och ingen hjälper honom förrän den öppnas.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "legacy", key: "giovanni-2:grinden:straffade" },
                {
                  type: "affected",
                  person: "Gardisten vid grinden",
                  key: "europa.gardisten",
                  kind: "skada",
                  place: "judiska-kvarteret",
                  note: "En gardist som misshandlade en man vid ghettots grind blev tömd på blod vid Tibern samma natt.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Gå förbi. Det här är människornas sak.",
          intent: "Inte bryta Maskeraden för en främling.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bakom dig hör du skrattet, och sedan ingenting. Lyktorna bakom grinden släcks en efter en. När du går förbi nästa natt har någon skrivit ett namn med krita på stenen bredvid grinden. Du kan inte läsa hebreiska.",
              effects: [{ type: "legacy", key: "giovanni-2:grinden:gick-forbi" }],
            },
          },
        },
      ],
    },
  },
});

export const JOCALOS_ERBJUDANDE: Story = nightStory("london66", {
  id: "jocalos-erbjudande",
  version: 1,
  era: "1666",
  title: "Logen på Drury Lane",
  teaser: "En biljett till Molière, i en loge du inte har bokat. Avsändaren bär en mask av elfenben.",
  type: "personal",
  register: "court",
  area: "london",
  place: "strand",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "logen",
  nodes: {
    logen: {
      id: "logen",
      present: ["Greve Jocalo"],
      text: "På scenen spelas Den inbillade sjuke, på engelska, dåligt. I logen bredvid din sitter en man i lång svart kappa med vinröda fransar och en slät mask av elfenben, och han skrattar på alla fel ställen. I pausen lutar han sig över räcket. ”Greve Jocalo”, säger han, fast du inte har frågat. ”Följeslagare till en gud som var gammal när er Kain var ung. Jag har ett förslag. Ni vill ha manuskriptet. Jag vill ha något mindre: ett löfte. En tjänst, när jag ber om den, om tvåhundra år eller så. I gengäld ser jag till att ni står närmast när det brinner.”",
      choices: [
        {
          id: "lova",
          label: "Ta hans hand och ge honom löftet.",
          intent: "Få ett försprång, och betala senare.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hans hand är torr och sval som en orms buk. ”Tvåhundra år”, säger han. ”Ungefär. Jag hör av mig.” Sedan är han borta, och logen bredvid är tom, och det har den varit hela kvällen enligt vaktmästaren. Den natten drömmer du om öken.",
              effects: [{ type: "legacy", key: "giovanni-2:lovade-jocalo" }],
            },
          },
        },
        {
          id: "vagra",
          label: "Säg att du inte säljer framtida tjänster till masker.",
          intent: "Inte stå i skuld till Följeslagarna.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han lutar huvudet åt sidan, och för ett ögonblick syns ögonen bakom slitsarna: gula, med lodräta pupiller. ”Så klokt”, säger han. ”Och så ensamt.” Molière fortsätter. Han ser resten av pjäsen med dig, i tystnad, och skrattar inte en enda gång till.",
              effects: [{ type: "legacy", key: "giovanni-2:vagrade-jocalo" }],
            },
          },
        },
        {
          id: "ange",
          label: "Lova, och gå sedan direkt till prinsen och berätta att Följeslagarna är i staden.",
          intent: "Använda honom och förråda honom samma natt.",
          sin: { level: 9, act: "Gav ett löfte hon tänkte bryta." },
          outcomes: {
            auto: {
              next: "END",
              text: "Prins Mithras lyssnar och skickar två riddare till teatern. Logen är tom. Men någon har lämnat en liten gyllene skarabé på din kudde nästa natt, och du har inte sovit i samma säng sedan dess.",
              effects: [
                { type: "legacy", key: "giovanni-2:lovade-jocalo" },
                { type: "legacy", key: "giovanni-2:forradde-jocalo" },
                {
                  type: "affected",
                  person: "Greve Jocalo",
                  key: "europa.jocalo",
                  kind: "skada",
                  place: "strand",
                  note: "Greve Jocalo fick ett löfte som bröts samma natt, och prinsens riddare i sin loge.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

/** Nätterna i del II, i fönstrens ordning. */
export const EUROPA_NATTER: readonly Story[] = [
  JOCALOS_ERBJUDANDE,
  GRINDEN,
  LARARNA_I_ROM,
  FANGARNA,
  DEN_GAMLE_KUSKEN,
  BOKBINDAREN,
  HOSPITSET,
  PESTGROPARNA,
];
