/**
 * Domen över kaj 4 och epilogerna (redaktörens förslag, Björns beslut 12 december).
 *
 * **Domen** är den scen där furstinnan säger vad hon har avgjort, inför hovet, efter förhandlingen. Den finns för de
 * tre utfall där hon avgör något; blev det aldrig avgjort finns ingen dom att höra.
 *
 * **Epilogerna** är fyra korta scener när frågan om kaj 4 är avgjord: hovet, den du bryr dig om, staden och spegeln.
 * Varje väg genom en epilog slutar med en flagga `fortsattning.<…>` som nästa säsong kan läsa. Inget i en epilog
 * stänger en dörr för gott: den säger var rollen står när vintern börjar om.
 */
import type { Effect, Story } from "../../rules-engine/src/index.ts";

const KAJ4 = "vittnet-fran-kaj-4";
const AVGJORD = { type: "scenario", scenario: KAJ4, status: ["epilogue", "archived"] } as const;

const fortsattning = (key: string, title: string, text: string): Effect[] => [
  { type: "flag", key: `fortsattning.${key}`, value: true },
  { type: "insight", key: `fortsattning.${key}`, title, text },
];

export const DOMEN: Story = {
  id: "domen-over-kaj-4",
  version: 1,
  title: "Domen över kaj 4",
  teaser: "Furstinnan har avgjort saken. Hon säger det en gång, inför alla, och sedan är det så.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  scenario: KAJ4,
  requires: [AVGJORD, { type: "scenario", scenario: KAJ4, outcome: ["revoke", "keep", "neutral"] }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Agnes Wrede, furste", "Carl Holm, seneschal", "Ruth", "Tove Svarte", "hovet"],
      text: "Trapphallen är full, och ingen sätter sig.",
      variants: [
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["revoke"] }],
          text: "Trapphallen är full, och ingen sätter sig. Agnes Wrede läser inte från något papper. ”Sheriffen visste och teg. En sheriff som tiger om det som hotar maskeraden är ingen sheriff.” Hon räcker fram handen. Ruth tar av sig stjärnan och lägger den i den, utan att se på någon. Carl Holm skriver. Det är tyst så länge att man hör pennan.",
        },
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["keep"] }],
          text: "Trapphallen är full, och ingen sätter sig. Agnes Wrede ser länge på Ruth. ”Sheriffen teg för att skydda ett vittne. Det är ett dåligt skäl, men det är ett skäl. Hon behåller sitt mandat. Hon behåller också min misstro.” Ruth böjer huvudet. Carl Holm lägger ned pennan en sekund för sent.",
        },
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["neutral"] }],
          text: "Trapphallen är full, och ingen sätter sig. ”Filmen lämnas till hovets förvaltare”, säger Agnes Wrede. ”Ingen äger den. Ingen ser den utan mitt ord.” Tove Svarte stänger sin bok med en smäll som får några att rycka till. Ruth står kvar vid trappan med stjärnan på och ser ut som någon som har fått vänta på ett svar som aldrig kom.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "kap.underlag.kopt" }],
          text: "Mannen i grå rock står vid dörren. Han lyssnar på domen som man lyssnar på ett väderbesked: något som gäller andra.",
        },
        {
          when: [{ type: "flag", key: "kap.forh.for-ruth" }],
          text: "Du talade för Ruth vid förhandlingen. Flera vänder sig mot dig när domen läses, för att se hur du tar den.",
        },
        {
          when: [{ type: "flag", key: "kap.forh.mot-ruth" }],
          text: "Du talade mot Ruth vid förhandlingen. Hon vet det. Hon ser inte åt ditt håll, och det är ett svar.",
        },
      ],
      choices: [
        {
          id: "bocka",
          label: "Böj huvudet med de andra.",
          intent: "Visa att furstinnans ord gäller, också för dig.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Du böjer huvudet. Det gör alla. Det är det som är poängen.",
              effects: [
                { type: "flag", key: "kap.domen", value: true },
                {
                  type: "standing",
                  positive: true,
                  label: "Respekterar hovet",
                  event: "Böjde huvudet när furstinnan läste domen över kaj 4.",
                },
              ],
            },
          },
        },
        {
          id: "ruth",
          label: "Gå fram till Ruth efteråt, inför alla.",
          intent: "Visa var du står, när det kostar.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går tvärs över golvet. Ruth ser på dig som om du var en dörr hon inte vet om den är låst. ”Inte här”, säger hon. Men hon säger det lågt, och hon går inte.",
              effects: [
                { type: "flag", key: "kap.domen", value: true },
                {
                  type: "npc",
                  npc: "ruth",
                  delta: 1,
                  note: "Gick fram till henne när domen var läst, inför alla.",
                },
                { type: "deed", deed: "stod-bakom" },
              ],
            },
          },
        },
        {
          id: "emot",
          label: "Säg högt att domen är fel.",
          intent: "Inte låta det här passera tyst.",
          risk: "Ingen säger emot furstinnan i hennes eget hov utan att det kostar.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Rösten bär längre än du trodde. Agnes Wrede vänder inte ens på huvudet. ”Seneschalen”, säger hon, ”skriv upp vem som talade.” Carl Holm skriver. Sedan är mötet slut.",
              effects: [
                { type: "flag", key: "kap.domen", value: true },
                {
                  type: "standing",
                  positive: false,
                  label: "Talade emot fursten",
                  event: "Sa högt att furstinnans dom över kaj 4 var fel.",
                },
                { type: "deed", deed: "trotsade" },
              ],
            },
          },
        },
        {
          id: "rocken",
          label: "Leta efter mannen i grå rock i folkmassan.",
          intent: "Se vem som vann på det här.",
          requires: [{ type: "flag", key: "kap.underlag.kopt" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han står kvar vid dörren när de andra går. När han ser dig lyfter han två fingrar mot hattbrättet. Han har ingen hatt. Sedan är han borta, och du vet att du kommer att se honom igen.",
              effects: [
                { type: "flag", key: "kap.domen", value: true },
                ...fortsattning(
                  "graa-rocken",
                  "Han är kvar i staden",
                  "Mannen i grå rock såg domen över kaj 4 och gick. Han har inte lämnat Vinterhamn.",
                ),
              ],
            },
          },
        },
      ],
    },
  },
};

export const EPILOG_HOVET: Story = {
  id: "epilog-hovet",
  version: 1,
  title: "Epilog: Hovet",
  teaser: "Vintern börjar om. Hovet har bestämt vad det tycker om dig, för den här gången.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [AVGJORD],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Carl Holm skriver in dig i hovets bok för den nya vintern. Han läser upp det han skriver, som han alltid gör.",
      variants: [
        {
          when: [{ type: "status", statuses: ["erkand"] }],
          text: "Carl Holm skriver in dig i hovets bok för den nya vintern, på samma sida som dem som har varit här länge. ”Erkänd”, läser han upp. ”Med en plats i trappan.” Han ser upp. ”Det är mer än de flesta får första året. Det är också mer att förlora.”",
        },
        {
          when: [{ type: "status", statuses: ["nekad"] }],
          text: "Carl Holm skriver in dig i hovets bok, längst bak, där han skriver dem som är här på andras nåd. ”Nekad”, läser han upp. ”Tills vidare.” Han betonar det sista ordet så lite att bara du hör det.",
        },
        {
          when: [{ type: "status", statuses: ["gast"] }],
          text: "Carl Holm skriver in dig i hovets bok för den nya vintern. ”Gäst”, läser han upp. ”Fortfarande.” Det låter inte som ett omdöme. Det låter som en fråga som ingen har svarat på.",
        },
      ],
      choices: [
        {
          id: "ambet",
          label: "Säg till Carl Holm att du vill ha ett ämbete innan nästa vinter.",
          intent: "Göra din plats till något som syns.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han skriver det i marginalen. ”Alla vill ha något”, säger han. ”Du är den första som har sagt det till mig i stället för till fursten. Det ska jag minnas.”",
              effects: fortsattning(
                "hovet.ambete",
                "Du vill ha ett ämbete",
                "Du har sagt till seneschalen att du vill ha ett ämbete innan nästa vinter. Han skrev det i marginalen.",
              ),
            },
          },
        },
        {
          id: "skugga",
          label: "Be honom skriva så lite om dig som möjligt.",
          intent: "Vara någon hovet glömmer bort att räkna med.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han ser på dig över pincenén och skriver en enda rad. ”Det här”, säger han, ”är det mest ovanliga någon har bett mig om.”",
              effects: fortsattning(
                "hovet.skugga",
                "En rad i boken",
                "Du bad seneschalen skriva så lite som möjligt om dig. Det står en rad i hovets bok, och den säger nästan ingenting.",
              ),
            },
          },
        },
        {
          id: "allians",
          label: "Fråga vem i hovet som har förlorat mest den här vintern.",
          intent: "Hitta den som behöver en vän och kommer att minnas vem det var.",
          outcomes: {
            auto: {
              next: "END",
              text: "Carl Holm ler, för första gången du har sett. ”Det är en bra fråga”, säger han. ”Jag tänker inte besvara den. Men titta på vem som sitter längst från fursten nästa gång.”",
              effects: fortsattning(
                "hovet.allians",
                "Den som förlorade mest",
                "Du letar efter den i hovet som förlorade mest den här vintern. Seneschalen sa åt dig att titta på vem som sitter längst från fursten.",
              ),
            },
          },
        },
      ],
    },
  },
};

export const EPILOG_BANDET: Story = {
  id: "epilog-bandet",
  version: 1,
  title: "Epilog: Den du bryr dig om",
  teaser: "Det har gått en vinter. {band} har inte slutat leva sitt liv för att du slutade leva ditt.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [AVGJORD, { type: "tie", states: ["tryggt", "oroligt", "hotat", "forlorat"], named: true }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Det lyser i fönstret hos {band}. Du står på andra sidan gatan, som du har gjort förut.",
      variants: [
        {
          when: [{ type: "tie", states: ["tryggt"] }],
          text: "Det lyser i fönstret hos {band}. Genom gardinen ser du hen duka för två. Den andra är inte du; det är någon som skrattar högt åt något hen säger. Du har aldrig hört hen få någon att skratta så. Det gör ont, och det är bra.",
        },
        {
          when: [{ type: "tie", states: ["oroligt", "hotat"] }],
          text: "Det lyser i fönstret hos {band}. Hen står vid det och ser ut på gatan, inte på dig, men nästan. Hen har gjort så varje kväll i en vecka. Någon har sagt något till hen, eller så har hen räknat ut det själv.",
        },
        {
          when: [{ type: "tie", states: ["forlorat"] }],
          text: "Det är mörkt i fönstret där {band} bodde. På dörren sitter ett annat namn. I trappan luktar det fortfarande likadant, och det är det värsta.",
        },
      ],
      choices: [
        {
          id: "knacka",
          label: "Gå över gatan och knacka på.",
          intent: "Låta hen se dig, så som du är nu, en gång.",
          requires: [{ type: "tie", states: ["tryggt", "oroligt", "hotat"] }],
          outcomes: {
            auto: {
              next: "END",
              text: "Hen öppnar. Hen säger ingenting. Sedan säger hen ditt namn, som en fråga, och du förstår att du inte vet svaret.",
              effects: fortsattning(
                "bandet.knackade",
                "Du knackade på",
                "Du stod i dörren hos {band} när vintern började om. Det ni sa till varandra är början på något, eller slutet.",
              ),
            },
          },
        },
        {
          id: "vakta",
          label: "Stanna där du står tills ljuset släcks.",
          intent: "Fortsätta vara den som vakar, inte den som syns.",
          requires: [{ type: "tie", states: ["tryggt", "oroligt", "hotat"] }],
          outcomes: {
            auto: {
              next: "END",
              text: "Ljuset släcks efter midnatt. Du står kvar en timme till. Ingen vet att du var där, och så ska det vara, säger du till dig själv.",
              effects: fortsattning(
                "bandet.vakar",
                "Du vakar",
                "Du har fortsatt att vaka utanför fönstret hos {band}. Hen vet inte att du finns kvar.",
              ),
            },
          },
        },
        {
          id: "leta",
          label: "Ta reda på vart hen har tagit vägen.",
          intent: "Inte låta det sluta så här.",
          requires: [{ type: "tie", states: ["forlorat"] }],
          outcomes: {
            auto: {
              next: "END",
              text: "Grannen vet bara att hen flyttade i september, och att hen lämnade en låda med saker i källaren. Din tröja ligger överst.",
              effects: fortsattning(
                "bandet.letar",
                "Du letar",
                "{band} flyttade, och lämnade en låda med dina saker. Du har börjat leta efter hen.",
              ),
            },
          },
        },
        {
          id: "ga",
          label: "Gå därifrån och kom inte tillbaka.",
          intent: "Låta hen få ett liv utan dig i det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går. Det är det svåraste du har gjort sedan den första natten, och du gör det långsamt, så att du hinner ångra dig. Du ångrar dig inte.",
              effects: fortsattning(
                "bandet.slappte",
                "Du släppte taget",
                "Du gick från fönstret hos {band} och har inte kommit tillbaka. Det är inte säkert att hen har släppt dig.",
              ),
            },
          },
        },
      ],
    },
  },
};

export const EPILOG_STADEN: Story = {
  id: "epilog-staden",
  version: 1,
  title: "Epilog: Staden",
  teaser: "Hamnens arrende ska säljas. Hela Vinterhamn har börjat räkna.",
  type: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [AVGJORD],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Från kranhytten vid kaj 4 ser man hela hamnen. Någon har satt upp ett anslag på grinden: hamnens arrende ska säljas till våren, och anbuden tas emot av furstinnan. Under anslaget har någon skrivit med tusch: ”Vem köper oss?”",
      choices: [
        {
          id: "kopa",
          label: "Bestäm dig för att vara med och bjuda.",
          intent: "Få en egen del av staden, på riktigt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du räknar på det hela natten. Du har inte råd. Inte än.",
              effects: fortsattning(
                "staden.bjuda",
                "Arrendet",
                "Hamnens arrende ska säljas till våren. Du har bestämt dig för att vara med och bjuda.",
              ),
            },
          },
        },
        {
          id: "manniskorna",
          label: "Ta reda på vilka som förlorar mest om hamnen säljs.",
          intent: "Stå på deras sida, innan någon annan köper dem.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bo Vik på facket har en lista. Den är längre än du trodde, och ditt eget namn från förr står på den.",
              effects: fortsattning(
                "staden.manniskorna",
                "Listan",
                "Facket har en lista över dem som förlorar mest om hamnen säljs. Du har börjat läsa den.",
              ),
            },
          },
        },
        {
          id: "titta",
          label: "Se vem som kommer för att läsa anslaget.",
          intent: "Veta vilka som är intresserade, innan de vet att du vet.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tre kommer under natten. En av dem har en grå rock. En har Ventruefamiljens ring. Den tredje är Nadja, som skrattar högt åt tuschtexten och skriver något under den.",
              effects: fortsattning(
                "staden.budgivarna",
                "Tre vid grinden",
                "Tre kom för att läsa anslaget om hamnens arrende: en i grå rock, en med Ventruefamiljens ring, och Nadja.",
              ),
            },
          },
        },
      ],
    },
  },
};

export const EPILOG_SPEGELN: Story = {
  id: "epilog-spegeln",
  version: 1,
  title: "Epilog: Spegeln",
  teaser: "En vinter har gått sedan du kom till hovet. Du ser inte i speglar längre, men du kan se tillbaka.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [AVGJORD],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "I fönstret till ett stängt kafé syns gatan bakom dig men inte du. Du står där ändå, som för att kontrollera.",
      variants: [
        {
          when: [{ type: "humanity", min: 7 }],
          text: "I fönstret till ett stängt kafé syns gatan bakom dig men inte du. En kvinna går förbi med en hund, och du tänker att hunden ser glad ut, och sedan att du fortfarande tänker så. Du är inte säker på hur länge till.",
        },
        {
          when: [{ type: "humanity", max: 4 }],
          text: "I fönstret till ett stängt kafé syns gatan bakom dig men inte du. Det finns människor där. Du räknar dem utan att ha bestämt dig för det, och du vet hur långt det är till närmaste port.",
        },
      ],
      inner: [
        {
          voice: "Minnet",
          tier: "minne",
          when: [{ type: "humanity", min: 5 }],
          text: "Du minns någon som brukade säga ditt namn som om det betydde något.",
        },
        {
          voice: "Odjuret",
          tier: "kontroll",
          when: [{ type: "humanity", max: 4 }],
          text: "Du har klarat en vinter. Du behöver inte dem för att klara nästa.",
        },
      ],
      choices: [
        {
          id: "behalla",
          label: "Bestäm dig för vad du ska hålla fast vid nästa vinter.",
          intent: "Välja en sak som inte får gå förlorad.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du väljer en sak. Du säger den högt, för att höra hur den låter. Den låter som något en människa skulle säga.",
              effects: fortsattning(
                "spegeln.halla-fast",
                "Det du håller fast vid",
                "När vintern började om bestämde du dig för vad som inte får gå förlorad.",
              ),
            },
          },
        },
        {
          id: "slappa",
          label: "Bestäm dig för vad du är beredd att släppa för att få mer.",
          intent: "Göra upp med att du inte kan behålla allt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det är lättare att bestämma än du trodde. Det är det som borde oroa dig.",
              effects: fortsattning(
                "spegeln.slappa",
                "Det du kan släppa",
                "När vintern började om bestämde du dig för vad du är beredd att släppa för att få mer.",
              ),
            },
          },
        },
        {
          id: "ga",
          label: "Gå vidare. Det finns ingen där att se på.",
          intent: "Inte stanna vid det som inte syns.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går vidare. Fönstret visar gatan precis som förut, utan dig.",
              effects: fortsattning(
                "spegeln.vidare",
                "Ingen i fönstret",
                "När vintern började om gick du förbi ett fönster där du inte syntes, och stannade inte.",
              ),
            },
          },
        },
      ],
    },
  },
};

/**
 * Våren (säsong II:s första sida): det epilogerna lämnade kommer tillbaka. Varje fortsättning har en rad här, så att
 * spelaren ser att det hon valde när vintern började om finns kvar. Säsong II:s berättelser läser samma flaggor.
 */
export const VAREN: Story = {
  id: "varen-i-vinterhamn",
  version: 1,
  title: "Våren i Vinterhamn",
  teaser:
    "Isen har gått upp i hamnen. Anbuden på arrendet ska öppnas, och det du lämnade i vintras finns kvar.",
  type: "lore",
  area: "kajerna",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [
    AVGJORD,
    {
      type: "any",
      of: [
        { type: "flag", key: "fortsattning.graa-rocken" },
        { type: "flag", key: "fortsattning.hovet.ambete" },
        { type: "flag", key: "fortsattning.hovet.skugga" },
        { type: "flag", key: "fortsattning.hovet.allians" },
        { type: "flag", key: "fortsattning.bandet.knackade" },
        { type: "flag", key: "fortsattning.bandet.vakar" },
        { type: "flag", key: "fortsattning.bandet.letar" },
        { type: "flag", key: "fortsattning.bandet.slappte" },
        { type: "flag", key: "fortsattning.staden.bjuda" },
        { type: "flag", key: "fortsattning.staden.manniskorna" },
        { type: "flag", key: "fortsattning.staden.budgivarna" },
        { type: "flag", key: "fortsattning.spegeln.halla-fast" },
        { type: "flag", key: "fortsattning.spegeln.slappa" },
        { type: "flag", key: "fortsattning.spegeln.vidare" },
      ],
    },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Isen har gått upp i hamnen. Färjorna går igen, och på grinden vid kaj 4 har anslaget om arrendet fått sällskap av tre nya, med datum för när anbuden ska öppnas. Natten är kortare nu. Det finns mindre tid och mer att göra.",
      notices: [
        {
          when: [{ type: "flag", key: "fortsattning.graa-rocken" }],
          text: "Ett av de nya anslagen på grinden är undertecknat med ett namn du inte känner, och en adress på Hamngatan. Du vet vem det är.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.hovet.ambete" }],
          text: "Carl Holm har strukit under en rad i marginalen i hovets bok. Det är din, om ämbetet.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.hovet.skugga" }],
          text: "Din rad i hovets bok är fortfarande bara en rad. Ingen av budgivarna har frågat efter dig. Än.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.hovet.allians" }],
          text: "Den som sitter längst från fursten i vår är Tove Svarte. Hon har sparat en plats bredvid sig.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.bandet.knackade" }],
          text: "{band} har skickat ett sms: ”Kom på söndag. Jag lagar mat, du behöver inte äta.”",
        },
        {
          when: [{ type: "flag", key: "fortsattning.bandet.vakar" }],
          text: "Ljuset i fönstret hos {band} släcks tidigare nu, som om hen visste att någon väntar på det.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.bandet.letar" }],
          text: "Någon har sett {band} i Söderport, på ett nytt jobb, med ett nytt namn på brickan.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.bandet.slappte" }],
          text: "Ett vykort ligger i din brevlåda utan avsändare. Handstilen är hens. Det står bara: ”Jag vet.”",
        },
        {
          when: [{ type: "flag", key: "fortsattning.staden.bjuda" }],
          text: "Ditt namn står på listan över dem som har hämtat anbudsunderlaget. Fler än du har sett det.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.staden.manniskorna" }],
          text: "Bo Vik har ringt två gånger. Facket vill veta vems sida du står på när anbuden öppnas.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.staden.budgivarna" }],
          text: "Mannen i grå rock, ringen och Nadja: alla tre har lagt anbud. Bara en av dem vet att du såg dem vid grinden.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.spegeln.halla-fast" }],
          text: "Du har det du bestämde dig för att hålla fast vid. Det har klarat sig genom vintern, än så länge.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.spegeln.slappa" }],
          text: "Det du var beredd att släppa är borta nu. Du saknar det mindre än du trodde.",
        },
        {
          when: [{ type: "flag", key: "fortsattning.spegeln.vidare" }],
          text: "Du har gått förbi fler fönster utan att stanna. Det märks inte längre att du inte syns.",
        },
      ],
      choices: [
        {
          id: "borja",
          label: "Gå till hovet och hör vad som sägs om anbuden.",
          intent: "Börja våren där makten är.",
          outcomes: {
            auto: {
              next: "END",
              text: "Trapphallen är full igen. Alla talar om samma sak, och ingen säger vad de tänker.",
            },
          },
        },
        {
          id: "hamnen",
          label: "Stanna vid kajen en stund till.",
          intent: "Se staden innan den börjar säljas.",
          outcomes: {
            auto: {
              next: "END",
              text: "Kranarna står stilla i gryningsljuset. Någon gång i vår kommer någon att äga dem.",
            },
          },
        },
      ],
    },
  },
};

export const DOMEN_OCH_EPILOGER: readonly Story[] = [
  DOMEN,
  EPILOG_HOVET,
  EPILOG_BANDET,
  EPILOG_STADEN,
  EPILOG_SPEGELN,
  VAREN,
];

/** Flaggorna som epilogerna lämnar till nästa säsong. */
export const FORTSATTNING_PREFIX = "fortsattning.";
