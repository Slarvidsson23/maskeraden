/**
 * Giovannikrönikan, del II, akt II: Svarta klostret (G9). Sabbats äldste har samlats i ett före detta
 * augustinerkloster i Jurabergen för att hitta vägar för sitt slag att leva med Besten utan Camarillans kedjor.
 * Innan de säger något om Giovanni måste rollen bidra till deras arbete. Varje äldste prövar den gäst som passar dem
 * bäst (en vinjettuppsättning per klan, med Lord Alexandre som ersättning). Under veckan finns biblioteket och Lord
 * Mendel, källarna där Intisar har en hemlighet, mörka gångar där något viskar, Master Fraziers svek, och en ung
 * kvinna med rött hår som också söker skrifterna. Akten slutar när rollen vet vem i London som kan läsa kaldeiska.
 *
 * Texten är skriven på nytt nära boken. Melisandes rum är sinnligt och grymt, och Intisars straff skildras så som
 * Sabbat utför det. Melisandes ängel är en vuxen sångare: inga barn som offer.
 */
import type { Condition, Story } from "../../../rules-engine/src/index.ts";
import { FOES } from "../../../rules-engine/src/index.ts";

const AELDSTE = [
  "Lady Meridie de Chancie",
  "Lord Alexandre",
  "Master Frazier",
  "Lady Melisande",
  "Intisar",
  "Veradis",
  "Theron",
  "Julian Sanders",
  "Vadislava",
  "Haakon",
];

const klan = (...clans: string[]): Condition => ({ type: "clan", clans });
const ej = (key: string): Condition => ({ type: "flag", key: `europa.k-${key}`, value: false });
const gjort = (key: string) => ({ type: "flag" as const, key: `europa.k-${key}`, value: true });
const prov = { type: "flag" as const, key: "europa.provad", value: true };
const tillbaka = "veckan";

export const KLOSTRET: Story = {
  id: "svarta-klostret",
  version: 1,
  era: "1666",
  locked: true,
  title: "Svarta klostret",
  teaser: "Sabbats äldste vill att du bidrar innan de säger ett ord om Giovanni.",
  type: "personal",
  register: "private",
  area: "jura",
  themes: ["violence", "torture", "sexual", "body_horror"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "europa.akt2-ankomst" },
    { type: "flag", key: "europa.akt2-slut", value: false },
  ],
  entry: "salen",
  nodes: {
    salen: {
      id: "salen",
      present: AELDSTE,
      text: "En ghoul tar din kappa och Meridie leder in dig i stora salen. Elden i den öppna spisen ger det mesta av ljuset, och mellan ljuspölarna är skuggorna djupa. Slitna men praktfulla gobelänger visar Ester och Ahasveros. Möblerna kommer från tre sekler. Lady Melisande slår upp sin solfjäder och betraktar dig över kanten. Master Frazier, en väldig man med grått lockigt skägg, stoppar ett finger i boken han läser. Intisar reser sig långsamt från kuddarna. Ur skuggorna bakom henne glider Veradis fram, med ett ansikte som inte röjer något. Theron rusar in som en storm, kastar sig baklänges på en stol och stirrar på dig med utstående ögon: ”Vem är den här dåren?” Från gården hörs hovar och en snuskig visa, och jaktsällskapet kommer in: Lord Alexandre i nattblått, Julian Sanders som genast kysser handen på närmaste dam, Vadislava som stannar i dörröppningen med ögon som flinta, och Haakon i bondkläder. Meridie vänder sig till dig. ”Som jag sa: den som är av vårt slag på den här vägen har bara ett mål. Välkommen till Svarta klostret.”",
      choices: [
        {
          id: "lyssna",
          label: "Låt dem tala.",
          intent: "Förstå vilka de är innan du säger vem du är.",
          outcomes: { auto: { next: "bytet" } },
        },
        {
          id: "soka",
          label: "Kräv att få leta igenom huset efter Ambrogino Giovanni.",
          intent: "Inte slösa tid på värdar som inte bett dig komma.",
          outcomes: {
            auto: {
              next: "bytet",
              text: "”Säg vem?” Förvirringen runt bordet ser äkta ut. Alexandre ser roat på dig. ”Och vad för slags dåre tar ni mig för? Tror ni verkligen att jag låter er storma in i mitt hus som stråtrövare, med ursäkt till Master Sanders, leta igenom det och sedan gå, utan att någonsin förstå vilken skatt ni gick förbi?”",
              effects: [{ type: "legacy", key: "giovanni-2:kravde-att-soka" }],
            },
          },
        },
        {
          id: "obfuscate",
          label: "Låt blicken glida förbi dig, och se rummet innan rummet ser dig.",
          intent: "Veta vem som ser på vem i salen, innan Meridie presenterar dig.",
          requires: [{ type: "trait", ref: "disciplines.obfuscate", min: 1 }],
          roll: { pool: ["attributes.wits", "disciplines.obfuscate"], difficulty: 7 },
          outcomes: {
            success: {
              next: "bytet",
              text: "Du står kvar i dörren och ingen ser dig. Du ser Melisande se på Julian, Frazier se på boken, och Vadislava se på det tomma stället där du står, som om hon känner lukten av något hon inte kan se. När Meridie vänder sig om står du plötsligt bredvid henne.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:klostret-salen-obfuscate" },
              ],
            },
            failure: {
              next: "bytet",
              text: "Det fungerar i tre andetag. Sedan säger Theron högt: Det luktar nyfiken. Hela salen ser på dig, och nu vet de att du är en som gömmer sig.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    bytet: {
      id: "bytet",
      present: AELDSTE,
      text: "Det är Lord Alexandre som förklarar, med hjälp av Meridie. De flesta här är äldste i Sabbat; bara Meridie, Frazier och Intisar är det inte. Sabbats krig är över, men sekten behöver hjälp. När de kastade av sig både Camarillan och Maskeraden upptäckte de hur lätt det är att falla för Besten. Därför gick ett bud ut efter några med vilja och talang att hitta nya vägar för Sabbat att undgå Bestens vansinne utan att böja sig under Camarillans kedjor. Ni har något de vill ha, säger Alexandre: nya röster, nya tankar. De har något ni vill ha: det de vet om Giovanni. Bidra till deras arbete, så bidrar de till er kunskap. ”Det är mitt första, sista och enda erbjudande.”",
      choices: [
        {
          id: "ja",
          label: "Ta emot bytet.",
          intent: "Få det du kom för, till deras pris.",
          outcomes: { auto: { next: "reglerna" } },
        },
        {
          id: "vagra",
          label: "Vägra, och se vad de gör.",
          intent: "Inte bli någons försöksdjur.",
          outcomes: {
            auto: {
              next: "reglerna",
              text: "Julian, Veradis, Vadislava, Alexandre och Haakon rör sig inte. De behöver inte. Det blir tyst länge, och sedan förstår du att du antingen går ut bland vargarna i skogen eller stannar på deras villkor. Du stannar.",
              effects: [{ type: "legacy", key: "giovanni-2:vagrade-bytet" }],
            },
          },
        },
      ],
    },
    reglerna: {
      id: "reglerna",
      present: AELDSTE,
      text: "Alexandre räknar upp husets regler. Ingen rör någon annans ghoul utan lov av herren. Inget diableri: att dela är tillåtet, att äta inte. Tvister löses fredligt mellan parterna, eller med honom och Meridie som medlare. Dueller hålls på gården. Saken beseglas med en bön: Vadislava ber Kain att vittna om deras strävan, så att alla finner vad de söker, ”också de som ännu inte vet att de söker det”. Sedan går en skål runt bland Sabbats äldste, och var och en droppar sitt blod i den. Vaulderien. Alexandre håller skålen mellan er. Meridie ställer ner ett tomt glas bredvid, åt den som inte vill dricka. I dörren står tjänsteflickan som bar upp krusen. Hon öppnar munnen som om någon har bett henne säga något, men det är fortfarande Alexandre som har ordet.",
      // Räck fram skålen (redaktionella genomgången 13 december): blodet, en överenskommelse i ord och vem som fick
      // hjälp är fristående följder. Vid sektvalet kan Alexandre eller Meridie citera vad rollen gick med på.
      choices: [
        {
          id: "dela",
          label: "Droppa ditt blod i skålen och drick. Fråga vad de får kräva av dig i gengäld.",
          intent: "Vara en av dem, och veta priset innan du betalar det.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Blodet sticker på tungan, fullt av kryddor du inte känner igen: tio vampyrer på en gång. Något i dig sträcker sig mot dem som har druckit av samma skål. Det är inte ett band. Det är början på ett. Alexandre svarar på din fråga: hjälp, när en av dem kallar. Vilken som helst av dem. När som helst.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "flag", key: "europa.vaulderie-skuld", value: true },
                { type: "legacy", key: "giovanni-2:delade-vaulderien" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Låt skålen gå förbi, och be om ett avtal i ord i stället.",
          intent: "Inte binda dig med blod, men ändå ge och få något.",
          audience: "public",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Alexandre nickar, utan förvåning. ”Frihet är att få säga nej”, säger han. ”Också till oss.” Sedan säger han vad avtalet är, inför alla, ord för ord: din tanke om Besten mot deras kunskap om Giovanni. Han ger dig den första delen genast. Det finns en lärd i London som kan kaldeiska, Mallotte. Han kommer att minnas vad du lovade, ord för ord, och han kommer att citera det.",
              effects: [
                { type: "flag", key: "europa.mallotte", value: true },
                { type: "flag", key: "europa.avtal-alexandre", value: true },
                { type: "legacy", key: "giovanni-2:avtal-i-ord-med-alexandre" },
              ],
            },
          },
        },
        {
          id: "flickan",
          label: "Fråga tjänsteflickan om hon får gå, och erbjud dig att bära ner glasen i hennes ställe.",
          intent: "Låta henne gå ur rummet, fast det utmanar husets ordning.",
          risk: "Värdarna ser det som att du har lagt dig i hur huset sköts.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon ser på Meridie, och Meridie nickar efter ett ögonblick. Du bär ner krusen i källaren medan skålen går vidare utan dig. På trappan viskar flickan att hon serverade Master Frazier och en gäst med italiensk brytning, och att rummet de satt i ligger längst bort i östra gången. Uppe i salen har Vadislava och Frazier sett vad du gjorde, och ingen av dem tycker om det.",
              effects: [
                { type: "flag", key: "europa.spar-frazier", value: true },
                { type: "legacy", key: "giovanni-2:bar-glasen-for-flickan" },
                {
                  type: "affected",
                  person: "Tjänsteflickan",
                  key: "europa.flickan-glasen",
                  kind: "hjalp",
                  place: "svarta-klostret",
                  note: "Tjänsteflickan fick gå ur salen under Vaulderien, för att en gäst bar ner glasen i hennes ställe.",
                },
              ],
            },
          },
        },
      ],
    },

    veckan: {
      id: "veckan",
      text: "Klostret är byggt för att klara vintrar och belägringar. Stallet har dyra hästar och ett par packmulor. Kapellet är enkelt, med trasiga bänkar och en altarduk med gamla fläckar, och under det ligger benhuset med munkarnas ben i krukor och en pyramid av polerade dödskallar i ett hörn. I källarna finns gamla viner och nya lerkrus med blod där en ört flyter. Skogen runt omkring är vargarnas, och Basel är för långt bort för att gå fram och tillbaka. Nätterna går. De äldste väntar på att du ska ge något.",
      choices: [
        {
          id: "provningen",
          label: "Låt en av de äldste ta dig avsides.",
          intent: "Ge dem det de bad om.",
          requires: [ej("provning")],
          outcomes: { auto: { next: "provningen", effects: [gjort("provning")] } },
        },
        {
          id: "tradgarden",
          label: "Ta emot Meridies inbjudan till trädgården.",
          intent: "Förstå vad det här huset försöker göra.",
          requires: [ej("tradgard")],
          outcomes: { auto: { next: "tradgarden", effects: [gjort("tradgard")] } },
        },
        {
          id: "biblioteket",
          label: "Leta upp biblioteket.",
          intent: "Söka i böckerna det de inte vill berätta.",
          requires: [ej("bibliotek")],
          outcomes: { auto: { next: "biblioteket", effects: [gjort("bibliotek")] } },
        },
        {
          id: "gangarna",
          label: "Gå ut i de mörka, oanvända delarna av klostret.",
          intent: "Hitta spår av Ambrogino själv.",
          requires: [ej("gangar")],
          outcomes: { auto: { next: "gangarna", effects: [gjort("gangar")] } },
        },
        {
          id: "kallaren",
          label: "Gå ner i källarna.",
          intent: "Se vad som pågår där nere.",
          requires: [ej("kallare")],
          outcomes: { auto: { next: "kallaren", effects: [gjort("kallare")] } },
        },
        {
          id: "anklaga",
          label: "Berätta för en av de äldste vad du såg genom nyckelhålet.",
          intent: "Låta dem som äger huset göra något åt det.",
          requires: [{ type: "flag", key: "europa.intisar-sedd" }, ej("dom")],
          outcomes: { auto: { next: "domen", effects: [gjort("dom")] } },
        },
        {
          id: "frazier",
          label: "Ta reda på vem som var Master Fraziers gäst.",
          intent: "Följa spåret som pekar på att Ambrogino var här.",
          requires: [{ type: "flag", key: "europa.spar-frazier" }, ej("frazier")],
          outcomes: { auto: { next: "stallet", effects: [gjort("frazier")] } },
        },
        {
          id: "mateusz",
          label: "Köpslå med Nosferatun Mateusz om det han vet.",
          intent: "Byta det du vet mot det han vet.",
          requires: [ej("mateusz")],
          outcomes: { auto: { next: "mateusz", effects: [gjort("mateusz")] } },
        },
        {
          id: "stanna",
          label: "Svara på frågan de alla har ställt: om du vill stanna.",
          intent: "Bestämma vem du är, nu när någon har frågat.",
          requires: [prov, ej("svar")],
          outcomes: { auto: { next: "stanna", effects: [gjort("svar")] } },
        },
        {
          id: "london",
          label: "Res mot London.",
          intent: "Följa skrifterna dit någon kan läsa dem.",
          requires: [{ type: "flag", key: "europa.mallotte" }],
          outcomes: { auto: { next: "avfarden" } },
        },
        {
          id: "fraga",
          label: "Fråga Meridie rakt ut vad hon vet om kaldeiska, och res sedan.",
          intent: "Komma vidare nu, även om det kostar dig deras respekt och det du kunde ha lärt här.",
          risk: "Huset ser det som att du tog utan att ge. Veckan är slut när du har frågat.",
          outcomes: {
            auto: {
              // Frågan ställs en gång och avslutar vistelsen (redaktionella genomgången: den gick att ställa om
              // och om igen och gav samma svar).
              next: "avfarden",
              text: "Hon rynkar på näsan. Det finns en lärd i London som heter Mallotte, säger hon till slut, som kan sådant. Hon har haft skäl att fråga efter böcker i hans bod. Mer vill hon inte säga om honom, och hon säger inte varför. ”Ni har inte gett oss mycket”, tillägger hon. ”Men ni har frågat artigt.” Det är tydligt att samtalet är slut, och att vistelsen är det också.",
              effects: [
                { type: "flag", key: "europa.mallotte", value: true },
                { type: "legacy", key: "giovanni-2:meridie-gav-namnet" },
              ],
            },
          },
        },
      ],
    },

    provningen: {
      id: "provningen",
      exclusive: true,
      text: "Det är inte du som väljer vem. En av de äldste har sett på dig sedan första natten och vet redan vad som ska prövas.",
      choices: [
        {
          id: "frazier",
          label: "Master Frazier bjuder dig på falkjakt.",
          intent: "Låta honom visa vad han är för en.",
          requires: [klan("ventrue")],
          outcomes: { auto: { next: "frazier-falkarna" } },
        },
        {
          id: "melisande",
          label: "Lady Melisande bjuder in dig till sina rum.",
          intent: "Låta henne visa vad hon menar med skönhet.",
          requires: [klan("toreador")],
          outcomes: { auto: { next: "melisande" } },
        },
        {
          id: "mendel",
          label: "Lord Mendel ber dig gå en sväng med honom.",
          intent: "Höra varför han lämnade sin klan.",
          requires: [klan("tremere")],
          outcomes: { auto: { next: "korpen" } },
        },
        {
          id: "julian",
          label: "Julian Sanders knackar dig på axeln och viskar att du ser lika uttråkad ut som han.",
          intent: "Låta honom visa vad han kallar spänning.",
          requires: [klan("brujah", "ravnos")],
          outcomes: { auto: { next: "julian" } },
        },
        {
          id: "intisar",
          label: "Intisar frågar dig om vad du tror på.",
          intent: "Höra vad hon tror.",
          requires: [klan("followers_of_set")],
          outcomes: { auto: { next: "intisar-samtal" } },
        },
        {
          id: "theron",
          label: "Theron sätter sig mittemot dig och ler.",
          intent: "Se vad han vill.",
          requires: [klan("malkavian")],
          outcomes: { auto: { next: "theron" } },
        },
        {
          id: "haakon",
          label: "Haakon klappar dig på axeln. ”Kom. Vi lämnar det fina pratet åt de svaga.”",
          intent: "Följa med ut.",
          requires: [klan("gangrel")],
          outcomes: { auto: { next: "haakon" } },
        },
        {
          id: "veradis",
          label: "Någon står bakom dig.",
          intent: "Inte bli tagen på sängen.",
          requires: [klan("assamite")],
          outcomes: { auto: { next: "veradis" } },
        },
        {
          id: "vadislava",
          label: "Du hittar Vadislava i benhuset, bland munkarnas skallar.",
          intent: "Sitta ner bredvid henne.",
          requires: [klan("tzimisce", "giovanni")],
          outcomes: { auto: { next: "vadislava" } },
        },
        {
          id: "mateusz",
          label: "Mateusz tar på sig ett lånat ansikte och hälsar dig som en broder.",
          intent: "Se vad han vill byta.",
          requires: [klan("nosferatu")],
          outcomes: { auto: { next: "mateusz-provning" } },
        },
        {
          id: "alexandre",
          label: "Lord Alexandre föreslår ett parti schack.",
          intent: "Låta honom visa vad han vill.",
          outcomes: { auto: { next: "alexandre" } },
        },
      ],
    },

    alexandre: {
      id: "alexandre",
      present: ["Lord Alexandre"],
      text: "Han väljer ett rum där ni får vara ifred länge. Ni spelar schack och talar om Europas politik, och det går bra. Sedan börjar han tala om klostret. Vid en konstig punkt i samtalet sträcker han fram handen. ”Er hand, om jag får?” Han kysser handryggen, handflatan, handleden, och biter så fort att du inte hinner dra undan. Han dricker en klunk.",
      choices: [
        {
          id: "lata",
          label: "Låt det ske, och se vad han gör.",
          intent: "Inte visa rädsla för en äldre.",
          outcomes: { auto: { next: "alexandre-handleden" } },
        },
        {
          id: "dra",
          label: "Dra undan handen.",
          intent: "Inte låta någon ta av dig utan att fråga.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han sluter såret och ber om ursäkt, och kan inte riktigt dölja att han är besviken. ”Tänk på vad jag har sagt”, säger han ändå, och går.",
              effects: [prov, { type: "legacy", key: "giovanni-2:drog-undan-fran-alexandre" }],
            },
          },
        },
      ],
    },
    "alexandre-handleden": {
      id: "alexandre-handleden",
      present: ["Lord Alexandre"],
      text: "Han håller din blödande handled och ser blodet pärla sig som rubiner. ”Förlåt min framfusighet. Ni verkar så hemma att jag glömmer att ni inte är en av oss.” Han sluter såret och erbjuder sin egen handled. ”Om ni vill.”",
      choices: [
        {
          id: "smaka",
          label: "Drick en klunk av honom.",
          intent: "Förstå vad han erbjuder.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Det sticker på tungan, med smaker som av olika kryddor. Han drar efter andan och sluter ögonen. ”Det är Vaulderiens smak. Mina bröders och systrars blod rinner i mig, som mitt rinner i dem. Bundna som en familj, utan slumpens eller blodsbandets slaveri. Inget barn väljer sina föräldrar, men vi är familj både genom blod och genom val. Ingen herre, ingen träl. Skulle ni vilja det?” När klockan slår minns han tiden. ”Tänk på det jag sagt.”",
              effects: [
                prov,
                { type: "blood", amount: 1 },
                { type: "legacy", key: "giovanni-2:smakade-alexandre" },
              ],
            },
          },
        },
        {
          id: "neka",
          label: "Tacka nej.",
          intent: "Inte ta något du inte vet priset på.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "”Som ni vill.” Han frågar varför, och lyssnar på svaret utan att säga emot. Sedan slår en klocka och han ber om ursäkt; det finns saker han måste se till före gryningen.",
              effects: [prov, { type: "legacy", key: "giovanni-2:nekade-alexandre" }],
            },
          },
        },
      ],
    },

    "frazier-falkarna": {
      id: "frazier-falkarna",
      present: ["Master Frazier"],
      text: "Han har en vit duvhök på handsken, och en ghoul bär en pilgrimsfalk efter honom. Han talar om Europas tillstånd, om handeln och om dina egna affärer, och skämtar ofta. Senare, i hans kammare med gobelänger på varje vägg, häller han upp. ”Man måste svara när plikten kallar, min vän. Sabbat hade ett behov, och jag erbjöd mig att fylla det. Jag har gått på båda sidor om staketet och funnit att jag trivs bättre på den här, med ett öga på att hoppa tillbaka om det behövs.” Han ogillar Julian Sanders, ”den scharlakansröda pumpernickeln”, och Alexandre ännu mer: en blåblodig hycklare som tror att världen är hans schackbräde.",
      choices: [
        {
          id: "fraga",
          label: "Fråga honom om du borde gå över.",
          intent: "Höra vad en av dina egna tycker.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han är försiktig. Som det ser ut nu talar inte mycket för det. ”Men jag har inget emot ett genomtänkt beslut av så personligt slag, och även om resten av klanen skulle kalla det hädelse, skulle jag stödja dig helhjärtat.”",
              effects: [prov, { type: "legacy", key: "giovanni-2:vag-hedervard" }],
            },
          },
        },
        {
          id: "aran",
          label: "Tala med honom om heder: vad man är skyldig dem man gjort affärer med.",
          intent: "Pröva honom på hans eget område.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han lyser upp. Det finns en förfärande brist på heder i diskussionerna här, säger han. Han skålar med dig. Det är först senare du tänker på att han aldrig sa vem han själv gjort affärer med i veckan.",
              effects: [prov, { type: "legacy", key: "giovanni-2:vag-hedervard" }],
            },
          },
        },
      ],
    },

    melisande: {
      id: "melisande",
      present: ["Lady Melisande"],
      text: "Hennes rum är klädda i burgunderröd sammet, och luften är tung av rökelse och av något sötare under den. Hon häller blod i två glas och skålar för kärlek och skönhet, och hon talar om hoven i Paris och London som om hon hade legat i varenda säng där. Sedan blir rösten lägre. Var går gränsen mellan njutning och lust, frågar hon, och svarar själv att det inte finns någon; det är bara de rädda som drar gränser. Hon erbjuder musik, poesi och två ghouler som står nakna vid väggen och väntar på en blick. Sedan kommer Vadislava in med en ung sångare från Basel. Hans händer är bundna och han har gråtit. Hon ger honom till Melisande som man ger en flaska vin. Melisande stryker honom över kinden, länge, och ber honom sjunga. Han är rädd, men han sjunger, och rösten är vacker. ”Vad tror du änglarna sjunger?” frågar hon dig, utan att släppa honom med blicken.",
      choices: [
        {
          id: "stoppa",
          label: "Ta sångaren ifrån henne.",
          intent: "Inte låta henne döda en människa för skönhetens skull.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Du har honom i armarna och ute genom dörren innan ghoulerna hinner in. Melisande skriker efter dig: ”Han är min ängel! Skaffa dig en egen, ditt avundsjuka kräk!” Sångaren skickas ner till Basel före gryningen. Han kommer aldrig att sjunga igen utan att tänka på det här rummet, men han kommer att sjunga.",
              effects: [
                prov,
                { type: "legacy", key: "giovanni-2:raddade-sangaren" },
                {
                  type: "affected",
                  person: "Sångaren från Basel",
                  key: "europa.sangaren",
                  kind: "hjalp",
                  place: "svarta-klostret",
                  note: "En sångare som skickades ner till Basel levande, före gryningen.",
                },
              ],
            },
            failure: {
              next: tillbaka,
              text: "Ghoulerna kastar ut dig i korridoren. Genom dörren hör du sången fortsätta, och sedan sluta.",
              effects: [prov, { type: "legacy", key: "giovanni-2:forsokte-radda-sangaren" }],
            },
          },
        },
        {
          id: "se",
          label: "Svara henne, och se vad hon gör.",
          intent: "Förstå henne, hela vägen.",
          sin: { level: 5, act: "Såg på när Lady Melisande drack en sångare till döds." },
          outcomes: {
            auto: {
              next: tillbaka,
              sin: { level: 5, act: "Såg på när Lady Melisande drack en sångare till döds." },
              text: "Hon frågar honom om han vill bli en ängel. Han förstår inte frågan. Hon dricker medan han sjunger, och vaggar honom, och viskar ”flyg nu” när det sista blodet lämnar honom. Hon ser upp på dig och ler. ”Alla borde skapa något att ge världen. Jag skapar änglar.”",
              effects: [
                prov,
                { type: "legacy", key: "giovanni-2:sag-melisandes-angel" },
                {
                  type: "affected",
                  person: "Sångaren från Basel",
                  key: "europa.sangaren",
                  kind: "skada",
                  place: "svarta-klostret",
                  note: "En sångare från Basel som aldrig kom hem, och en familj som aldrig får veta varför.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Res dig och gå.",
          intent: "Inte vara med på det här.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon låter dig gå med ett litet, besviket ljud. Ingen hindrar dig. Du hör sången genom väggarna hela vägen till din kammare.",
              effects: [prov, { type: "legacy", key: "giovanni-2:gick-fran-melisande" }],
            },
          },
        },
      ],
    },

    korpen: {
      id: "korpen",
      present: ["Lord Mendel"],
      text: "Mendel är pratsam när han har någon värd att prata med. Ni går längs muren. Om sitt svek mot Tremere suckar han bara. ”Vad hade du gjort? Jag var en tum från den sista klunken som skulle ha gjort mig till Rådets slav för evigt. Sabbat gav mig ett val, för första gången. Till och med min förvandling valdes åt mig.” Han talar om ritualer han lärt sig här, sådana som är förbjudna i Wien. ”Det finns saker de förbjuder er att lära. Kan du gissa varför? För att hålla er svaga, beroende av deras guldregn av kunskap.” Han frågar vad du ogillar mest i din klan, och lyssnar, och vrider om kniven. ”Så görs det inte hos oss.”",
      choices: [
        {
          id: "invanda",
          label: "Säg att lydnaden har ett värde han inte ser.",
          intent: "Försvara det du kommer ifrån.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han lyssnar, och pekar på varje hål i ditt resonemang. ”Skulle du förinta dig själv om de bad dig? Det är det de vill, min vän.” En korp landar på muren och putsar sina våta fjädrar. Mendel ser på den och ler. ”Dödens förebud, sägs det. Eller kanske nytt liv?” Han går.",
              effects: [prov, { type: "legacy", key: "giovanni-2:forsvarade-klanen-for-mendel" }],
            },
          },
        },
        {
          id: "lyssna",
          label: "Berätta vad du ogillar, ärligt.",
          intent: "Se om han har rätt.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han nickar som om du bekräftat något han länge vetat. En korp landar på muren. ”Dödens förebud, sägs det. Eller kanske nytt liv?”",
              effects: [prov, { type: "legacy", key: "giovanni-2:lyssnade-pa-mendel" }],
            },
          },
        },
      ],
    },

    julian: {
      id: "julian",
      present: ["Julian Sanders"],
      text: "”Vill du ha lite riktig spänning? Då sticker vi härifrån!” Han har jaktkläder, ett par pistoler i bältet, en väska som klirrar av metallspikar och ett galtspjut. Ni går ut till fots. Gissa vad vi ska jaga, säger han. Människa? Snälla. Galt? Bara vildhet. Björn? Bra, men bättre än så. Varg. Och inte vilken varg som helst, för den som jagar ska jaga något som jagar tillbaka. Det är först när du förstår vilken sorts varg han menar som du märker att spikarna är av silver.",
      choices: [
        {
          id: "folja",
          label: "Ta ett silverspjut och följ med på jakten.",
          intent: "Se vad han ser i det här.",
          // En Lupin (regelmotorn, FOES): svårighet 7, river aggraverat; silvret är vad som gör det möjligt.
          roll: { pool: ["attributes.dexterity", "abilities.melee"], difficulty: FOES.lupin.difficulty },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Ni hittar en. Det är ingen ära i hur det går till, bara blod och silver och en tystnad efteråt som är större än skogen. Julian skrattar hela vägen hem. ”Tänk om vi kunde göra så här varje natt”, säger han. ”Det finns de som pratar om vägar och filosofi. Du och jag vet att det inte behövs något sådant för att bevisa vad något är värt.”",
              effects: [prov, { type: "legacy", key: "giovanni-2:jagade-lupin-med-julian" }],
            },
            failure: {
              next: tillbaka,
              text: "Det går fel fort. Vargen är större än någon av er, och Julian får dra dig därifrån med en ränna i axeln som tar tre nätter att läka. Han tycker att det var den bästa natten på länge.",
              effects: [
                prov,
                { type: "blood", amount: -3 },
                { type: "legacy", key: "giovanni-2:jagade-lupin-med-julian" },
              ],
            },
          },
        },
        {
          id: "invanda",
          label: "Säg att det är dumdristigt att reta vargarna.",
          intent: "Inte dö för en uttråkad stråtrövares nöje.",
          outcomes: { auto: { next: "julian-tjutet" } },
        },
      ],
    },
    "julian-tjutet": {
      id: "julian-tjutet",
      present: ["Julian Sanders"],
      text: "”Du har hjärna men ingen ryggrad. Är det det din fina Camarilla har gjort med dig? En feg som är rädd för sin egen styrka?” Han kastar huvudet bakåt och ger ifrån sig ett nästan perfekt vargtjut. Efter en stund svarar tre. Han lutar sig nära med ett hajleende. ”Reglerna är dessa: vargarna vet att någon är här. Är du kvar när de kommer, är du inte kvar länge sedan. Jag ledde dig ut hit, märkte du det? Och eftersom du är en så dålig förlorare vill jag gärna se vad du är gjord av. Om jag vore du skulle jag börja springa nu.” Han är borta med en hastighet som inte är mänsklig.",
      choices: [
        {
          id: "springa",
          label: "Spring tillbaka mot klostret.",
          intent: "Hinna fram före vargarna.",
          roll: { pool: ["attributes.stamina", "abilities.athletics"], difficulty: 7 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Du når murarna före gryningen och före vargarna. Julian sitter på gården och ser lite besviken ut. Han har ingen respekt för dig. Han hälsar ändå nästa natt.",
              effects: [prov, { type: "legacy", key: "giovanni-2:sprang-fran-julian" }],
            },
            failure: {
              next: tillbaka,
              text: "De hinner ikapp i en ravin. Du minns inte hela natten. Du minns att du kröp de sista hundra stegen och att någon bar in dig.",
              effects: [
                prov,
                { type: "blood", amount: -4 },
                { type: "legacy", key: "giovanni-2:tagen-av-vargarna" },
              ],
            },
          },
        },
        {
          id: "jaga",
          label: "Vänd på det och jaga Julian i stället.",
          intent: "Visa honom vem som är bytet.",
          roll: { pool: ["attributes.perception", "abilities.survival"], difficulty: 8 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Han är slug men för säker på sig själv: ett band från håret på en gren, några droppar blod. Du hittar honom på en klippa och han tar det med gott humör. ”Tack för en härlig jakt. Tänk om vi kunde göra så här varje natt? Å, jag glömde, du är ju en av dem. Strunt i det.”",
              effects: [prov, { type: "legacy", key: "giovanni-2:fangade-julian" }],
            },
            failure: {
              next: tillbaka,
              text: "Spåren leder runt i cirklar tills tjuten är för nära. Du hinner till murarna med vargarna i hälarna.",
              effects: [
                prov,
                { type: "blood", amount: -2 },
                { type: "legacy", key: "giovanni-2:sprang-fran-julian" },
              ],
            },
          },
        },
      ],
    },

    "intisar-samtal": {
      id: "intisar-samtal",
      present: ["Intisar"],
      text: "Hon frågar vad du tror om fördärv och om Set, och när du svarar som en Setit svarar ser hon nästan besviken ut. Varför hon är här? ”De behövde mig för ett perspektiv på ondskan, eftersom de inte har något eget.” Hon talar om Setiterna som om hon inte var en av dem. Om sig själv säger hon ingenting.",
      choices: [
        {
          id: "folja",
          label: "Se efter vart hon går när hon lämnar dig.",
          intent: "Förstå varför hon talar om sina egna som främlingar.",
          outcomes: {
            auto: {
              next: "kallaren",
              text: "Hon går fort, nedåt, mot de lägsta källarna.",
              effects: [prov, gjort("kallare")],
            },
          },
        },
        {
          id: "lata",
          label: "Låt henne gå.",
          intent: "Inte röra en äldres hemligheter i hennes eget hus.",
          outcomes: { auto: { next: tillbaka, effects: [prov] } },
        },
      ],
    },

    theron: {
      id: "theron",
      present: ["Theron"],
      text: "Han byter kläder och sätt som andra byter blick. Han vet redan vilken rubbning du bär; han tittade efter den första natten. Nu gör han allt för att väcka den: rekvisita, viskningar, ett ord på fel ställe. När du står emot hånar han dig: feg, uppfostrad att vara snäll av etablissemanget. Galenskapen vill vara fri! Sedan lugnet. ”Vad gör du när natten kommer? Och den kommer. Var är din Camarilla då? Vill du förstå? Följ med mig.”",
      choices: [
        {
          id: "folja",
          label: "Följ med honom ut i natten.",
          intent: "Få veta vad han vet.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Ni har kommit till porten när Meridie står där. Vart ska ni? ”Vi tar bara en promenad, min nya vän och jag.” Hon påminner honom om att Sabbat handlar om frihet, och att du måste välja fritt. Sedan ser hon på dig. Du är omtöcknad och vet inte riktigt vart du var på väg. Kyrkogården nedanför berget, förstår du senare. Skapelseriterna.",
              effects: [prov, { type: "legacy", key: "giovanni-2:nara-skapelseriterna" }],
            },
          },
        },
        {
          id: "vanda",
          label: "Vänd hans ord mot honom.",
          intent: "Inte vara den som blir lekt med.",
          roll: { pool: ["attributes.wits", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Han får ryckningar, pratar fort och lågt om Gehenna och de äldsta, citerar hemlighetens krönika. Sedan stillnar han och ser på dig, mycket klar. ”Du förstår inte”, säger han. Men han ser ut som om han hoppas att du en dag ska göra det.",
              effects: [prov, { type: "legacy", key: "giovanni-2:stod-emot-theron" }],
            },
            failure: {
              next: tillbaka,
              text: "Han skrattar och lämnar dig med din rubbning vaken och hungrig. Det tar två nätter innan den lägger sig.",
              effects: [
                prov,
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-2:stod-emot-theron" },
              ],
            },
          },
        },
      ],
    },

    haakon: {
      id: "haakon",
      present: ["Haakon"],
      text: "Utanför murarna andas han djupt. ”Det där är parfym, min broder. Jord och tall och djur. Jag tycker synd om dem som aldrig känt det, för de går verkligen bland de döda.” Sedan springer han, och han saktar inte ner för din skull. Djupt inne i skogen sätter han sig under ett träd. Han tror att han fortfarande är människa på många sätt. Anden känns densamma; bara kroppen har förändrats, och det är också naturligt. Människor äter boskap. Men att leva rättfärdigar inte meningslöst dödande. ”Vargen är en klok jägare. Han dödar inte för nöjes skull.” Camarillan är inte ond, säger han, bara förvirrad. Sedan frågar han vad du tycker, och lyssnar tills du är klar.",
      choices: [
        {
          id: "sport",
          label: "Föreslå att ni spårar en räv, bara för att hitta den.",
          intent: "Visa att du förstår vad han menar.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han ler stort. Han spårar på alla fyra, med näsan mot marken, och ni hittar en räv och låter den gå. På vägen tillbaka säger han, enkelt: ”Jag skulle gärna ha ditt sällskap om du stannade. Du vore en värdig syster.”",
              effects: [prov, { type: "legacy", key: "giovanni-2:vag-harmoni" }],
            },
          },
        },
        {
          id: "jaga",
          label: "Säg att du är hungrig, och jaga.",
          intent: "Vara ärlig om vad du är.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han följer med, och han säger inget. Men han frågar inte om något mer, och på vägen hem är han tyst.",
              effects: [
                prov,
                { type: "blood", amount: 2 },
                { type: "legacy", key: "giovanni-2:jagade-med-haakon" },
              ],
            },
          },
        },
      ],
    },

    veradis: {
      id: "veradis",
      present: ["Veradis"],
      text: "En kniv ligger mot din strupe.",
      choices: [
        {
          id: "marka",
          label: "Du hörde henne komma.",
          intent: "Visa att du är vaken.",
          roll: { pool: ["attributes.wits", "abilities.alertness"], difficulty: 8 },
          outcomes: {
            success: {
              next: "veradis-larare",
              text: "Hon nickar, nöjd. ”Bra. Du har lärt dig.”",
            },
            failure: {
              next: "veradis-larare",
              text: "Hon trycker in kniven en aning. ”Idiot! Du borde ha hört mig på en mils håll.” Hon släpper dig.",
            },
          },
        },
      ],
    },
    "veradis-larare": {
      id: "veradis-larare",
      present: ["Veradis"],
      text: "Resten av natten överfaller hon dig igen och igen. Sedan drar hon in dig i ett uthus och föreläser. Hon var med i anarkernas uppror och satt vid förhandlingsbordet med de där poserande dårarna, en av de första som bröt med Alamut. ”De har gjort dig till ett ryggradslöst får som följer blint. Till och med dina ledare, en gång våra ledare, har glömt vad vi stod för.” Hon talar om Kains väg. Den mäktige Fadern längtar efter att samla oss igen, men bara de värdiga. ”Det är det sanna heliga kriget. Är du värdig? Jag undrar.” Hon slår dig, inte hårt, för att se vad du gör.",
      choices: [
        {
          id: "sla",
          label: "Slå tillbaka.",
          intent: "Visa att du har ryggrad.",
          roll: { pool: ["attributes.dexterity", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "Du rispar henne. Hon blir glad, och slåss hårdare, och tar ner dig till slut. ”Du slösar din tid och dina gåvor hos dem. Jag skulle kunna hitta många användningar för en sådan som du.” Hon hjälper dig upp. ”Så, när tänker du ansluta dig?”",
              effects: [prov, { type: "legacy", key: "giovanni-2:vag-kain" }],
            },
            failure: {
              next: tillbaka,
              text: "Hon tar ner dig på ett ögonblick, utan att döda dig, och säger åt dig att öva. Hon kommer att fråga igen.",
              effects: [prov, { type: "legacy", key: "giovanni-2:slogs-med-veradis" }],
            },
          },
        },
        {
          id: "svara",
          label: "Svara henne med ord i stället.",
          intent: "Försvara den du är utan att bli hennes elev.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon lyssnar till slutet, med armarna i kors. ”Du talar som en av dem”, säger hon. ”Men du talar.” Hon lämnar dig i uthuset.",
              effects: [prov, { type: "legacy", key: "giovanni-2:svarade-veradis" }],
            },
          },
        },
      ],
    },

    vadislava: {
      id: "vadislava",
      present: ["Vadislava"],
      text: "Du sätter dig tyst bredvid henne. Efter länge säger hon: ”Vackra, eller hur? Vilka förberedelser de levande gör, för sig själva och för de döda. Tror du att det spelar någon roll för dem?” Hon menar de döda. Varför skulle anden bry sig om vad som händer med köttet när den inte längre är bunden till det? Hon frågar dig om själen, om spöken, om man föds igen. Om du har varit fånge. Hur du höll dig vid förstånd. Om du har ärr. Hon drar av sig handskarna. Hennes händer är täckta av svarta tatueringar, fina som henna. Från fångenskapen hos turkarna, på 1400-talet, berättar hon motvilligt. Två av de andra gisslan var Vlad Dracula och hans bror. ”Jag kunde ta bort dina ärr, om du vill.”",
      choices: [
        {
          id: "behalla",
          label: "Säg att du vill behålla dem: de påminner dig om att det hände.",
          intent: "Inte låta någon annan forma dig, ens för ditt eget bästa.",
          outcomes: {
            auto: {
              next: "vadislava-skallen",
              text: "Hon nickar. ”Som du vill. Du är modigare än många jag känner.” Hon ser länge på dig. ”Du har varit så nära hela tiden. Det enda som återstår är det sista steget: att komma hem, dit du verkligen hör. För länge har du levt utan ditt arv.”",
              effects: [prov, { type: "legacy", key: "giovanni-2:vadislavas-respekt" }],
            },
          },
        },
        {
          id: "ja",
          label: "Låt henne ta bort dem.",
          intent: "Bli av med det du burit.",
          outcomes: {
            auto: {
              next: "vadislava-skallen",
              text: "Hennes fingrar är förvånansvärt varsamma. Det gör ont på ett sätt du inte har ord för. Efteråt är huden slät, och du saknar dem, vilket du inte väntat dig.",
              effects: [prov, { type: "legacy", key: "giovanni-2:formad-av-vadislava" }],
            },
          },
        },
      ],
    },
    "vadislava-skallen": {
      id: "vadislava-skallen",
      text: "När hon har gått sitter du kvar bland skallarna. En av dem ligger lite fel, som om någon nyss har hållit den.",
      choices: [
        {
          id: "rora",
          label: "Lägg handen på den och se vem som höll den.",
          intent: "Se det som de levande inte ser.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 2 }],
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Bilder: en man som håller skallen framför sig och spelar Hamlets monolog, med hån i varje ord. Ung till utseendet, mörk, i rika kläder. Nyligen. Ambrogino har varit här, i det här huset, och han hade roligt.",
              effects: [
                { type: "flag", key: "europa.spar-frazier", value: true },
                { type: "legacy", key: "giovanni-2:sag-ambrogino-i-benhuset" },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Gå därifrån.",
          intent: "Låta de döda vara.",
          outcomes: { auto: { next: tillbaka } },
        },
      ],
    },

    "mateusz-provning": {
      id: "mateusz-provning",
      present: ["Mateusz Gryzbowsky"],
      text: "Han bär ett lånat ansikte, en medelålders man med helskägg, för att du bär ett. ”Hälsningar, broder. Förlåt att jag inte var här när ni kom.” Han ger dig ingenting gratis. ”Om jag sa det skulle du ju gå härifrån utan att lära dig våra små hemligheter. Vet du ens vad vårt uppdrag är? Kanske borde du bry dig.” Han berömmer sitt eget arbete med Kains väg och kallar Veradis halvfärdig. Och han blir mycket intresserad när du nämner kaldeiska skrifter.",
      choices: [
        {
          id: "byta",
          label: "Byt det du vet om skrifterna mot det han vet om Giovanni.",
          intent: "Göra affärer som en av hans egna.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "marianna",
              text: "Ni köpslår länge, och båda vet att ingen av er får allt. Till slut ger han dig något extra för att få priset uppåt: du är inte den enda som är intresserad av Giovanni. Någon annan har nyss kommit till klostret och frågat efter samma sak. För rätt pris ordnar han ett möte, samma natt.",
              effects: [prov, gjort("mateusz")],
            },
            failure: {
              next: "marianna",
              text: "Han får mer av dig än du av honom, och han vet det. Men som en gest, säger han, ska han låta dig träffa någon annan som har frågat efter samma sak.",
              effects: [prov, gjort("mateusz")],
            },
          },
        },
      ],
    },
    mateusz: {
      id: "mateusz",
      present: ["Mateusz Gryzbowsky"],
      text: "Nosferatun Mateusz bär ett lånat ansikte, en medelålders man med helskägg. Han säljer ingenting billigt. Men när kaldeiska skrifter kommer på tal blir han mycket intresserad, och för att driva upp priset nämner han att du inte är den enda som frågat efter Giovanni. Någon annan har nyss kommit hit med samma frågor.",
      choices: [
        {
          id: "betala",
          label: "Betala för ett möte med den andra.",
          intent: "Få veta vem mer som jagar Ambrogino.",
          outcomes: { auto: { next: "marianna" } },
        },
        {
          id: "neka",
          label: "Säg att du inte betalar för skvaller.",
          intent: "Inte bli lurad av en handlare.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han bugar ironiskt. ”Vad du än söker, söker någon annan det av dig.” Han är borta innan du hinner fråga vad han menade.",
            },
          },
        },
      ],
    },
    marianna: {
      id: "marianna",
      present: ["Marianna", "Mateusz Gryzbowsky"],
      text: "En halvtimme senare i biblioteket. Mateusz knackar och går in först. ”Min fru, enligt överenskommelsen.” Han kliver åt sidan. Vid bordet sitter en smal ung kvinna i en enkel svart Tudorklänning, med långt rött hår uppsatt från ansiktet. Hon tittar upp, orolig. Hon presenterar sig som Marianna och frågar vad du vill henne. När du nämner Giovanni knyter hon händerna så hårt att det blöder.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:drog-marianna-ur-stromen" }],
          text: "En halvtimme senare i biblioteket. Mateusz knackar och går in först. ”Min fru, enligt överenskommelsen.” Han kliver åt sidan. Vid bordet sitter en smal ung kvinna i en enkel svart Tudorklänning, med långt rött hår uppsatt från ansiktet. Det är Marianna. Hon reser sig långsamt när hon ser dig. Hon har inte glömt vem som drog henne ur strömmen i trädgården och släppte det andra för hennes skull. Hon frågar ingenting om Giovanni. Hon frågar vad du behöver.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:sa-mariannas-namn" }],
          text: "En halvtimme senare i biblioteket. Mateusz knackar och går in först. ”Min fru, enligt överenskommelsen.” Han kliver åt sidan. Vid bordet sitter en smal ung kvinna i en enkel svart Tudorklänning, med långt rött hår uppsatt från ansiktet. Det är Marianna. Hon rycker tillbaka när hon ser dig. Sedan säger hon ditt namn, lågt, så som du sa hennes en gång vid ett bord i Karpaterna, med en krage om halsen. ”Du sa det högt”, säger hon. ”Står du för det fortfarande?”",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:sag-marianna" }],
          text: "En halvtimme senare i biblioteket. Mateusz knackar och går in först. ”Min fru, enligt överenskommelsen.” Han kliver åt sidan. Vid bordet sitter en smal ung kvinna i en enkel svart Tudorklänning, med långt rött hår uppsatt från ansiktet. Det är Marianna. Hon känner igen dig i samma ögonblick och rycker tillbaka. ”Du?!” Hon tror att du har kommit för att dra henne tillbaka till Giovanni.",
        },
      ],
      choices: [
        {
          id: "overtyga",
          label: "Berätta din historia, hela, och övertyga henne om att du inte tjänar Giovanni.",
          intent: "Vinna hennes förtroende med sanningen.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: { next: "marianna-historia" },
            failure: {
              next: tillbaka,
              text: "Hon lyssnar men tror dig inte, inte än. ”Vi har samma fiende”, säger hon till slut. ”Låt oss inte stå i vägen för varandra.” Det är allt du får.",
              effects: [
                { type: "legacy", key: "giovanni-2:marianna-pakt" },
                { type: "legacy", key: "giovanni-2:motte-marianna" },
              ],
            },
          },
        },
        {
          id: "grundarna",
          label: "Säg att du är här på Grundarnas uppdrag.",
          intent: "Vara ärlig om vem du tjänar.",
          outcomes: {
            auto: {
              next: "marianna-historia",
              text: "Hon ser tvekande ut. Grundarna är inte Giovanni. De är inte heller hennes vänner. Men hon fortsätter tala.",
            },
          },
        },
        {
          id: "lojal",
          label: "Säg att Giovanni har betalat dig väl, och att skrifterna är deras.",
          intent: "Få henne att visa vad hon vet genom att trycka på.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hennes ansikte stängs som en dörr. Mateusz ställer sig mellan er: mötet ordnades i god tro. När du kommer ut ur biblioteket är hon borta, och du förstår att hon kommer att göra allt hon kan för att stå i vägen för dig.",
              effects: [
                { type: "legacy", key: "giovanni-2:marianna-fiende" },
                { type: "legacy", key: "giovanni-2:motte-marianna" },
              ],
            },
          },
        },
      ],
    },
    "marianna-historia": {
      id: "marianna-historia",
      present: ["Marianna"],
      text: "Hon stannade hos kappadocierna en kort tid efter Maelströmmen, berättar hon, länge nog för att lära sig grunderna i det hon blivit. Japheth erbjöd henne att stanna hur länge hon ville, men hon var rädd för vad Giovanni gör med dem som svikit dem. En natt lämnade hon klostret i hemlighet och reste österut, till de gamla kappadociernas land, för att hitta ett sätt att besegra dem som skapat henne. Där hörde hon först om de kaldeiska skrifterna. När hon hittade dem hade Ambrogino redan tagit dem. Sedan dess har hon följt efter er, eftersom ni verkade veta vart ni skulle. Mateusz känner hon från Kraków. När hon säger Cappadocius namn rinner blodiga tårar nerför hennes kinder.",
      choices: [
        {
          id: "tillsammans",
          label: "Föreslå att ni följer spåret tillsammans.",
          intent: "Ha henne vid din sida mot Giovanni.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon tvekar, och säger ja, på ett villkor: skrifterna får inte hamna hos Giovanni, vem som än håller dem sedan. Hon har hört en sak till av en kontakt: i London finns en lärd som heter Mallotte och som kan kaldeiska.",
              effects: [
                { type: "legacy", key: "giovanni-2:marianna-allierad" },
                { type: "legacy", key: "giovanni-2:motte-marianna" },
                { type: "flag", key: "europa.mallotte", value: true },
              ],
            },
          },
        },
        {
          id: "var-for-sig",
          label: "Säg att ni gör det bäst var för sig.",
          intent: "Inte binda dig vid någon du inte känner.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon nickar. Det passar henne. Ingen av er ska stå i vägen för den andra. ”Om du kommer till London”, säger hon när hon går, ”fråga efter en lärd som heter Mallotte.”",
              effects: [
                { type: "legacy", key: "giovanni-2:marianna-pakt" },
                { type: "legacy", key: "giovanni-2:motte-marianna" },
                { type: "flag", key: "europa.mallotte", value: true },
              ],
            },
          },
        },
      ],
    },

    tradgarden: {
      id: "tradgarden",
      present: ["Lady Meridie de Chancie"],
      text: "Trädgården är gammal och förvildad, men ett hörn har nyss klippts och räddats: en rosenbuske med några blommor kvar. Meridie häller blod ur en lerkanna i bägare. Det smakar inte unket, bara svagt av en ört. ”För vår framgång.” Sedan: hur mycket visste du om oss innan du kom? Camarillan vill så gärna behålla sin dyrbara mänsklighet att den omfamnar mänsklighetens fel också. Människan fruktar det hon inte förstår. ”Vi vill inte boja Besten, bara sätta den i rätt koppel, så att vi inte förlorar förståndet, lidelsen och oss själva till djuriska drifter. Om Camarillan har något att frukta från oss, så är det att vi har rätt.” Haakon tror att friden finns i Bestens släktskap med djuren; Alexandre att makt och hårdhet är en munkorg för den skränande själen. Hon frågar vad du tänker om Besten, om Gud, om gott och ont, och svarar på varje svar med en fråga. Sedan, när du minst väntar det: ”Skulle du stanna, om du fick chansen?”",
      choices: [
        {
          id: "ja",
          label: "Ja.",
          intent: "Säga det du inte visste att du tänkte.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon nickar. ”Då kanske du borde lära dig lite mer. Gå till biblioteket och be om Röda boken från Westmarch. Den kanske klarar upp några av dina frågor.”",
              effects: [prov, { type: "legacy", key: "giovanni-2:ville-stanna" }],
            },
          },
        },
        {
          id: "kanske",
          label: "Säg att du har ett uppdrag att slutföra.",
          intent: "Vara ärlig om var du står, i natt.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "”Tänk på det. Sabbat håller friheten högt, och friheten att välja är något vi alla värdesätter, vilken sekt vi än tillhör. Vi skulle förstå om du kände att du måste slutföra ditt uppdrag.”",
              effects: [prov, { type: "legacy", key: "giovanni-2:vag-harmoni" }],
            },
          },
        },
        {
          id: "nej",
          label: "Nej.",
          intent: "Inte låta henne tro något annat.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon frågar varför, och pekar på det som inte går ihop i ditt svar. ”Är det vår lidelse som skrämmer dig, eller din egen?” Sedan ser hon upp på stjärnorna och ser att det är dags för ett möte med Intisar, och lämnar dig.",
              effects: [prov, { type: "legacy", key: "giovanni-2:sa-nej-till-meridie" }],
            },
          },
        },
      ],
    },

    biblioteket: {
      id: "biblioteket",
      present: ["Lord Mendel"],
      text: "Det tar tid att hitta i den här labyrinten av gångar och omärkta dörrar. Till slut står du framför en dubbeldörr där det står Illuminatus Veritas Domine på båda halvorna. Innanför ligger stora illuminerade böcker, foliotryck, rullar och anteckningar huller om buller. Hyllorna är mest tomma utom i ögon- och midjehöjd. I ett hörn sitter en äldre man i pälskantade dräkter bakom en pulpet, med ljus som svävar runt honom som eldflugor: Lord Mendel. ”Vem släppte in dig?” Om Giovanni och skrifter vet han inget, men han minns att böckerna låg omflyttade en natt när han kom in en stund efter solnedgången.",
      choices: [
        {
          id: "respekt",
          label: "Tala med honom som med en lärd äldre, om böcker.",
          intent: "Vinna honom med det han bryr sig om.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Han värmer upp. Han har två böcker om kaldeiska: en på latin om de kaldeiska astrologerna och en historia på persiska, båda nästan oläsbara. Och han har en ny bok om kappadocierna, där bläcket ännu är färskt, med en berättelse om Maelströmmen i Karpaterna. Hans källa var en vacker ung kvinna han träffade i Nürnberg. Han föreslår läsning: Shakespeare, Donne, en ny vampyrpoet som heter Gemma Vachon. Och sedan, som tack för sällskapet: ”Det fanns en lärd i sådana saker i London, en av vårt slag som heter Mallotte. Det var säkert hans namn Giovanni slet sönder mitt bibliotek för, må kråkorna äta hans ben för det.”",
              effects: [
                { type: "flag", key: "europa.mallotte", value: true },
                { type: "legacy", key: "giovanni-2:mendels-van" },
              ],
            },
          },
        },
        {
          id: "hota",
          label: "Påminn honom om vad Tremere i Wien skulle säga om honom.",
          intent: "Pressa fram det han vet.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Ljusen samlas i en klunga runt honom och han mumlar något. Du känner hetta vid fållarna, sedan på huden, och du ser ditt eget tyg glöda utan låga. ”Det, valp, är varför du inte går till de äldre. Jag kunde förbränna dig om jag ville. Ska jag fundera på saken?” När du ber om ursäkt klappar han i händerna och hettan är borta. ”Synd. Du hade anlag.” Han ser inte på dig mer.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-2:hotade-mendel" },
              ],
            },
          },
        },
      ],
    },

    gangarna: {
      id: "gangarna",
      text: "I de gamla, mörka delarna av klostret snuddar något vid din arm, som tyg. När du lyser dit finns ingenting. Du känner dig betraktad hela tiden. Plötsligt en viskning i örat: ”Åh, vart går du, var har du varit?” Något stryker dig över kinden, alltid precis utom räckhåll.",
      choices: [
        {
          id: "fortsatta",
          label: "Gå vidare.",
          intent: "Inte låta dig skrämmas.",
          outcomes: {
            auto: {
              next: "veradis-skuggan",
            },
          },
        },
        {
          id: "vinkallaren",
          label: "Gå i stället ner mot vinkällaren, dit ingen verkar gå.",
          intent: "Leta där de andra inte letar.",
          outcomes: { auto: { next: "tjansteflickan" } },
        },
      ],
    },
    "veradis-skuggan": {
      id: "veradis-skuggan",
      present: ["Veradis"],
      text: "Veradis kliver ut ur skuggorna in i ljuset från ditt ljus. Hon ler som ett rovdjur och balanserar en kastkniv på fingrarna. ”Oklokt, min älskade.”",
      choices: [
        {
          id: "utmana",
          label: "Säg att hon inte äger de här gångarna.",
          intent: "Inte backa.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Du vaknar på din säng i gästsalen med en kniv lagd tvärs över bröstet.",
              effects: [{ type: "legacy", key: "giovanni-2:utmanade-veradis" }],
            },
          },
        },
        {
          id: "backa",
          label: "Vänd om.",
          intent: "Välja en annan natt.",
          outcomes: {
            auto: {
              next: "tjansteflickan",
              text: "”Jag säger inget om du inte gör det.” Hon smälter tillbaka in i skuggorna. På vägen tillbaka tar du en annan trappa, ner mot vinkällaren.",
            },
          },
        },
      ],
    },
    tjansteflickan: {
      id: "tjansteflickan",
      text: "Du är nära att springa omkull en tjänsteflicka i blå klänning och vit mössa med en bricka med två tomma bägare. Det sitter blod i dem. Hon bleknar, stammar en ursäkt och väntar på att få gå. Hon har varit hos en herre någonstans, säger hon. Sedan säger hon herrar. Hon blir räddare när du märker det. Hon tillhör Lady Meridie, säger hon, och ingen får röra en annans ghoul utan lov.",
      choices: [
        {
          id: "lov",
          label: "Be Meridie om lov att fråga ut henne ordentligt.",
          intent: "Följa husets regler och ändå få veta.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Meridie ger lov och ber någon som är bra på det att leta i flickans minne. Hon serverade Master Frazier och en gäst med konstig brytning. Flickan kan härma den ganska bra. Italienska. Hon kan visa dig rummet, men det är länge sedan tomt.",
              effects: [
                { type: "flag", key: "europa.spar-frazier", value: true },
                { type: "legacy", key: "giovanni-2:fragade-meridie-om-lov" },
              ],
            },
          },
        },
        {
          id: "dominera",
          label: "Se henne i ögonen och ta minnet själv.",
          intent: "Inte vänta på någons lov.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 3 }],
          themes: ["compulsion"],
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Master Frazier, och en gäst som talade med italiensk brytning. Du täcker spåren efter dig så gott du kan. Hon minns ingenting, tror du.",
              effects: [
                { type: "flag", key: "europa.spar-frazier", value: true },
                { type: "legacy", key: "giovanni-2:rorde-meridies-ghoul" },
              ],
            },
          },
        },
        {
          id: "lata",
          label: "Låt henne gå.",
          intent: "Inte bryta mot husets regel för en aning.",
          outcomes: { auto: { next: tillbaka } },
        },
      ],
    },

    kallaren: {
      id: "kallaren",
      text: "De nedre kamrarna är kall sten och fulla av konstiga ljud. I den första, med dörren på glänt, arbetar Vadislava: hon tatuerar en ghoul som är nästan helt täckt, och han håller i en stång och biter i en pinne tills den nästan går av. Hon nynnar. Den andra är Lord Mendels ritualkammare, med cirklar och tecken över hela golvet och brända fläckar. Vid den tredje hör du viskningar och ett och annat lågt rop. Ljuset under dörren är starkt. Den är bommad inifrån, men den har ett stort gammalt nyckelhål.",
      choices: [
        {
          id: "titta",
          label: "Titta genom nyckelhålet.",
          intent: "Se vad som är så hemligt att det bommas inifrån.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 7 },
          outcomes: {
            success: {
              next: "intisar-hemlighet",
              text: "Intisar ritar mönster på golvet och sjunger på ett språk du inte känner, med en stav av guld krönt av en skiva mellan två horn. På ett litet altare står en egyptisk kvinna, och bredvid henne en smal grön gestalt med hopfällda taggiga vingar och en hög vit krona. Ljuset dämpas. En röst som för tankarna till damm och mörker sipprar mellan stenarna. ”Trogna, vad säger du?” Du känner, säkert, ren ondska.",
            },
            failure: {
              next: "intisar-hemlighet",
              text: "Intisar ritar mönster på golvet och sjunger på ett språk du inte känner. Det finns ett altare. Sedan dämpas ljuset, och en röst som låter som damm och mörker frågar: ”Trogna, vad säger du?”",
            },
          },
        },
        {
          id: "ga",
          label: "Gå därifrån.",
          intent: "Inte stöta dig med någon i deras eget hus.",
          outcomes: { auto: { next: tillbaka } },
        },
      ],
    },
    "intisar-hemlighet": {
      id: "intisar-hemlighet",
      text: "”Mycket nytt, upphöjde”, svarar Intisar med blicken nere. Hon berättar om veckan, och föreslår att de nyanlända kanske vore något för honom att utforska som värdar. Hon nämner den som lyssnar vid dörren särskilt. Rösten viskar sitt gillande: snart ska Falken äta Ormen, tack vare hans trogna. Han behöver bara en passande kropp att fylla.",
      choices: [
        {
          id: "smyga",
          label: "Smyg därifrån, ljudlöst.",
          intent: "Komma undan med det du vet.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: tillbaka,
              text: "En nervpirrande, ren reträtt. Ingen hörde dig. Du vet något nu som ingen annan i huset vet.",
              effects: [{ type: "flag", key: "europa.intisar-sedd", value: true }],
            },
            failure: {
              next: "intisar-strid",
              text: "En sten rör sig under foten. Rösten tystnar. Det kommer en känsla av samlad vrede. ”Akta dig för öron som hör för mycket!” Bommen dras ifrån.",
            },
          },
        },
        {
          id: "vadislava",
          label: "Gå till Vadislava i den första kammaren och berätta.",
          intent: "Inte vara ensam med det här.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon är inte imponerad, förrän du beskriver altaret. Då följer hon med och tittar själv genom nyckelhålet. Hon vänder sig om och går tyst nedför gången, med ögon som glöder av vrede.",
              effects: [
                { type: "flag", key: "europa.intisar-sedd", value: true },
                { type: "legacy", key: "giovanni-2:berattade-for-vadislava" },
              ],
            },
          },
        },
      ],
    },
    "intisar-strid": {
      id: "intisar-strid",
      present: ["Intisar"],
      text: "Hon slåss med en dolk och en tunga som skjuter ut som en orms och bränner där den träffar. Bullret drar dit Vadislava, som bryter upp striden och kräver din historia, fort. Intisar har inte hunnit plocka undan sina saker.",
      choices: [
        {
          id: "beratta",
          label: "Berätta vad du såg och hörde.",
          intent: "Låta dem som äger huset döma.",
          outcomes: {
            auto: {
              next: "domen",
              text: "Vadislava ser altaret. Hon föreslår, på ett sätt som inte är ett förslag, att ni alla går och hälsar på Lord Alexandre och Lady Meridie.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "flag", key: "europa.intisar-sedd", value: true },
                gjort("dom"),
              ],
            },
          },
        },
      ],
    },
    domen: {
      id: "domen",
      present: ["Lord Alexandre", "Lady Meridie de Chancie", "Vadislava", "Intisar", "Master Frazier"],
      text: "När de äldste ser kammaren anklagar de Intisar. Sabbat kräver rätten att förhöra och straffa henne, och Frazier och Meridie ger den utan mycket diskussion. Du får vara med. De binder henne vid altaret hon själv byggde. Vadislava lägger händerna på henne som en krukmakare lägger dem på lera, och köttet under fingrarna ger efter och flyter: en kind som drar sig ut över ett öga, fingrar som växer ihop. Alexandre ställer frågorna lågt och artigt, och han väntar tålmodigt mellan skriken. Ingen av dem har bråttom. Den som tror på sin mänsklighet ser det inte ostraffat, och du märker att du har slutat titta på Intisar och börjat titta på deras händer. Till slut berättar hon varför, med en mun som inte längre sitter där den ska. Hon var en prästinna hos Isis och förvandlades av sina egna fiender. Hon sökte helvetets hjälp för att fördärva Setiterna inifrån, som hämnd. Det förklarar. Det ursäktar inte. De äldste diskuterar straffet.",
      choices: [
        {
          id: "nad",
          label: "Tala för en snabb död.",
          intent: "Inte låta dem göra en fest av det.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Det beslutas att hon ska se soluppgången från en bergstopp i närheten. Några av Sabbats äldste ser besvikna ut över att det inte blir en blodfest. Efteråt kommer Meridie fram till dig: som tack, det finns en lärd i London som heter Mallotte som kan läsa kaldeiska. Hon rynkar på näsan när hon säger namnet.",
              effects: [
                { type: "legacy", key: "giovanni-2:avslojade-intisar" },
                { type: "legacy", key: "giovanni-2:talade-for-intisar" },
                { type: "flag", key: "europa.mallotte", value: true },
              ],
            },
          },
        },
        {
          id: "tiga",
          label: "Säg ingenting. Det är deras hus och deras sak.",
          intent: "Låta dem döma sina egna.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Hon ska se soluppgången från en bergstopp. Ingen frågar dig. Efteråt ger Meridie dig ett namn som tack: Mallotte, en lärd i London som kan kaldeiska.",
              effects: [
                { type: "legacy", key: "giovanni-2:avslojade-intisar" },
                { type: "flag", key: "europa.mallotte", value: true },
              ],
            },
          },
        },
      ],
    },

    stallet: {
      id: "stallet",
      present: ["Lord Alexandre", "Master Frazier"],
      text: "Andra natten hörs hovslag på gården. Frazier står och ser en ryttare försvinna. ”Min ghoul, till Nürnberg i affärer.” Någon frågar vem som red strax innan ni kom, om han skickade sin ghoul till Milano. ”Jag har affärer i mer än en stad, mer än en ghoul, och resten angår er inte.” Stalldrängen hör till Lord Alexandre. Han svarar på allmänna frågor men blir nervös när de blir för precisa: han måste ha sin herres lov. Den häst som red i går var en av Master Fraziers bästa, med en av de bästa sadlarna, inte sådana man ger en ghoul. Nu är han förvirrad. Var den det, eller inte?",
      choices: [
        {
          id: "alexandre",
          label: "Gå till Lord Alexandre och be om lov att fråga ut hans dräng.",
          intent: "Göra det rätt, och få honom på din sida.",
          outcomes: {
            auto: {
              next: "frazier-bekannelse",
              text: "Alexandre blir nyfiken och letar själv i drängens minne. Där finns det: Frazier kom ut och lät sadla en av sina bästa hästar, och en man i mörk kappa kom ut med honom och talade med tjock, utländsk röst om ”deras överenskommelse”. När mannen satt upp föll huvan lite. Han ser ut som Ambrogino. Sedan dominerade Frazier drängen. Alexandre rasar. Det är hans ghoul. Han går till Meridie, och det visar sig att hennes tjänsteflicka också har blivit rörd. De skickar efter Frazier.",
              effects: [{ type: "legacy", key: "giovanni-2:fick-alexandres-lov" }],
            },
          },
        },
        {
          id: "sjalv",
          label: "Leta i drängens minne själv.",
          intent: "Inte vänta på någons lov.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 3 }],
          themes: ["compulsion"],
          outcomes: {
            auto: {
              next: "frazier-bekannelse",
              text: "Du hittar det: Frazier, en häst, en man i mörk kappa som talar om ”deras överenskommelse”, en huva som faller. Ambrogino. Men drängen minns att någon var i hans huvud, och han går till sin herre. Alexandre får veta allt, både om Frazier och om dig. Han ser på dig som om du vore en slavdrivare. Men han går till Meridie, och de skickar efter Frazier.",
              effects: [{ type: "legacy", key: "giovanni-2:rorde-alexandres-ghoul" }],
            },
          },
        },
      ],
    },
    "frazier-bekannelse": {
      id: "frazier-bekannelse",
      present: ["Master Frazier", "Lord Alexandre", "Lady Meridie de Chancie"],
      text: "Frazier hittas i sin kammare. Han får välja: berätta själv, eller bli tvingad. Han spelar oskyldig med högfärd och är nära att provocera fram en duell med Alexandre, tills ni berättar att ni vet att Ambrogino var här och hur ni fick veta det. Då bugar han ironiskt. ”Väl spelat, mina vänner. Jag får visst söka annan sysselsättning.” Ambrogino kom en natt före dig, för att fråga Lord Mendel; Milanos Nosferatu hade sålt hans namn för vissa priser. Han fick också ”inbjudan” att stanna, och blev kolerisk. Frazier erbjöd honom sina tjänster mot fördelar för sitt eget handelshus. Ambrogino bar skrifter på kaldeiska, och Frazier släppte in honom i biblioteket medan de andra var vid Vaulderien. Sedan kom du, och Frazier fick en liten bonus för att hålla dig sysselsatt. ”Han vet att ni förföljer honom, och ni kom mycket närmare än han tyckte om. Vart han for vet jag inte.”",
      choices: [
        {
          id: "duell",
          label: "Utmana honom för det han kostade dig.",
          intent: "Få upprättelse.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Alexandre lägger en hand på din arm. Dueller hålls på gården, och den här tillhör honom. Han går ut med Frazier före gryningen. Frazier kommer inte in igen, men det kommer ingen aska heller; han rider sin väg, på sin bästa häst, och skulle hellre dö än be om ursäkt.",
              effects: [{ type: "legacy", key: "giovanni-2:avslojade-frazier" }],
            },
          },
        },
        {
          id: "lat",
          label: "Låt de äldste döma honom.",
          intent: "Låta huset sköta sitt.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "De låter honom gå, utan häst. Det är straff nog, säger Meridie, för en man som han.",
              effects: [{ type: "legacy", key: "giovanni-2:avslojade-frazier" }],
            },
          },
        },
      ],
    },

    stanna: {
      id: "stanna",
      text: "Alla har frågat på sitt sätt. Meridie i trädgården, Alexandre med en kyss på handleden, Haakon under trädet, Veradis med kniven. Sabbat vill inte ha någon som inte väljer själv. Men när valet väl är gjort, finns det ingen väg tillbaka.",
      notices: [
        {
          when: [{ type: "flag", key: "europa.vaulderie-skuld" }],
          text: "Alexandre påminner dig, vänligt, om skålen. Du har redan druckit med dem. Det är inte ett band. Men det är inte heller ingenting.",
        },
        {
          when: [{ type: "flag", key: "europa.avtal-alexandre" }],
          text: "Alexandre citerar dig, ord för ord, från första natten. Han vill veta om det du lovade fortfarande gäller, om du går.",
        },
      ],
      choices: [
        {
          id: "sabbat",
          label: "Stanna. Ta skapelseriterna och gå över till Sabbat.",
          intent: "Välja de som frågade, i stället för de som befallde.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Det sker på kyrkogården nedanför berget, och det du minns av det är jord och blod och att du inte var ensam. När du kommer tillbaka delar du Vaulderien med dem som är din flock nu, och något i dig binds till dem. Du har fortfarande ett uppdrag i London. Men det är inte längre Grundarnas.",
              effects: [
                { type: "legacy", key: "giovanni-2:gick-over-till-sabbat" },
                { type: "legacy", key: "giovanni-2:delade-vaulderien" },
              ],
            },
          },
        },
        {
          id: "nej",
          label: "Tacka nej. Du är den du är.",
          intent: "Behålla det du har, med öppna ögon.",
          outcomes: {
            auto: {
              next: tillbaka,
              text: "Ingen försöker övertala dig. Det är den sortens frihet de talar om. Meridie säger bara att dörren inte är stängd för alltid.",
              effects: [{ type: "legacy", key: "giovanni-2:stod-kvar-utanfor-sabbat" }],
            },
          },
        },
      ],
    },

    avfarden: {
      id: "avfarden",
      text: "Den kortaste vägen från Schweiz till London går genom Frankrike till hamnstaden Calais. Kusken har fått ny väg. Klostret blir mindre bakom dig, och vinden från bergen ylar som vargarna.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-2:gick-over-till-sabbat" }],
          text: "Den kortaste vägen från Schweiz till London går genom Frankrike till hamnstaden Calais. Din nya flock ser dig gå, och du längtar redan tillbaka. Det kommer att märkas, bland dem som inte vet vad du gjorde här.",
        },
      ],
      choices: [
        {
          id: "res",
          label: "Res mot Calais.",
          intent: "Följa skrifterna dit någon kan läsa dem.",
          outcomes: {
            auto: {
              next: "END",
              text: "Meridie låter packa två lerkrus åt dig inför resan. Vid porten ser du dig om en sista gång. Sedan går vägen nedför berget, mot Frankrike och havet.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "flag", key: "europa.akt2-slut", value: true },
                { type: "legacy", key: "giovanni-2:lamnade-klostret" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
