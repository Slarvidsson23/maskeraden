/**
 * Redaktörens andra utgåva (Björns beslut 12 december):
 *
 * **Ruth och Annika.** En flernattsväv om vad de var för varandra. De var tillsammans när Ruth levde. Det var Annika
 * som hittade henne på kaj 3 natten hon dog, och Annika som såg henne gå genom reservporten igen natten kaj 4 började.
 * Annikas saknade underskrift i pärmen är inget slarv: hon ville inte godkänna det hon såg.
 *
 * **Det sista draget.** Agnes och Gustav Wrede: schackpartiet som har stått still sedan 1911 får sitt sista drag, när
 * furstinnan har fått veta att hennes sire lever.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const FRU_SALO: Story = {
  id: "ruth-annika-fru-salo",
  version: 1,
  title: "Fru Salo",
  teaser:
    "Det lyser på hamninspektionen klockan tre. Annika Salo sitter med ett fotografi hon inte borde ha framme.",
  type: "personal",
  register: "private",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [
    {
      type: "any",
      of: [
        { type: "knows", key: "hovet.ruth-och-annika" },
        { type: "knows", key: "kaj4.osignerat-protokoll" },
      ],
    },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Annika Salo"],
      text: "Hamninspektionens kontor är en barack med lysrör och en elkamin. Annika Salo sitter med kappan på och ett fotografi framför sig: två unga kvinnor på pollaren vid kaj 3, sommar, den ena skrattar med huvudet bakåt. Den andra är Ruth. Annika lägger handen över bilden när du kommer in, och sedan tar hon bort den igen, som om det inte spelar någon roll längre.",
      notices: [
        {
          when: [{ type: "knows", key: "kaj4.osignerat-protokoll" }],
          text: "Pärmen från natten då reservporten öppnades står på hyllan bakom henne. Du vet att hennes underskrift saknas i den.",
        },
      ],
      choices: [
        {
          id: "bilden",
          label: "Fråga vem den andra kvinnan på bilden är.",
          intent: "Låta henne säga det själv.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Det var 1999”, säger Annika. ”Vi var tillsammans i fem år. Hon jobbade på kajen, och jag skrev rapporter om det hon gjorde.” Hon skrattar lite. ”Sedan dog hon. Jag var den som hittade henne, vid den här pollaren. Och sedan kom hon inte på begravningen, för det fanns ingen kropp att begrava.” Hon ser på dig. ”Hon kallade mig fru Salo inför dem. Hon har aldrig kallat mig något annat än Annika.”",
              effects: [
                {
                  type: "knowledge",
                  key: "ruth-annika.bilden",
                  title: "Ruth och Annika 1999",
                  text: "Annika Salo och Ruth var tillsammans i fem år innan Ruth dog. Annika hittade henne vid pollaren på kaj 3, och det fanns ingen kropp att begrava.",
                  certainty: "säker",
                },
                { type: "npc", npc: "annika-salo", delta: 1, note: "Lät henne berätta om bilden." },
              ],
            },
          },
        },
        {
          id: "underskriften",
          label: "Fråga varför hon inte skrev under containern från natten med reservporten.",
          intent: "Få veta vad hon såg den natten.",
          requires: [{ type: "knows", key: "kaj4.osignerat-protokoll" }],
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon är tyst länge. ”Jag såg henne gå in genom reservporten”, säger hon. ”Tjugo år efter att hon dog. Hon hade samma jacka. Jag kunde inte skriva under på att det var en vanlig natt.” Hon viker ihop fotografiet. ”Säg inte till henne att jag såg. Hon har gjort så mycket för att jag inte ska behöva veta.”",
              effects: [
                {
                  type: "knowledge",
                  key: "ruth-annika.bilden",
                  title: "Ruth och Annika 1999",
                  text: "Annika Salo och Ruth var tillsammans innan Ruth dog. Annika såg Ruth gå in genom reservporten natten kaj 4 började, och kunde därför inte skriva under.",
                  certainty: "säker",
                },
                { type: "npc", npc: "annika-salo", delta: 1, note: "Fick veta varför hon inte skrev under." },
              ],
            },
            failure: {
              next: "END",
              text: "”Det är en inspektionsfråga”, säger hon, och lägger fotografiet i lådan. ”Den har ingen annan med att göra.”",
            },
          },
        },
        {
          id: "ga",
          label: "Låtsas att du inte såg bilden, och fråga om något annat.",
          intent: "Låta henne behålla det som är hennes.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du frågar om lasten på kaj 4, och hon svarar som en inspektör. När du går ser du genom fönstret att hon har tagit fram fotografiet igen.",
              effects: [{ type: "npc", npc: "annika-salo", delta: 1, note: "Låtsades inte se bilden." }],
            },
          },
        },
      ],
    },
  },
};

export const RUTH_VID_KAJ_3: Story = {
  id: "ruth-annika-kaj-3",
  version: 1,
  title: "Ruth vid kaj 3",
  teaser: "Ruth sitter på pollaren vid kaj 3. Hon brukar inte sitta någonstans.",
  type: "personal",
  register: "private",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "knows", key: "ruth-annika.bilden" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Ruth"],
      text: "Ruth sitter på pollaren vid kaj 3, med stjärnan i fickan i stället för på jackan. Hon ser ut över vattnet mot hamninspektionens barack, där det lyser. ”Du har pratat med henne”, säger hon utan att vända sig om. ”Hon luktar elkamin. Du också, nu.”",
      choices: [
        {
          id: "sant",
          label: "Säg att Annika har kvar fotografiet från 1999.",
          intent: "Låta Ruth veta att hon inte är bortglömd.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth säger ingenting på länge. Sedan: ”Jag dog här. Hon hittade mig. Jag vaknade i en kulvert tre nätter senare och förstod att jag aldrig skulle kunna gå hem.” Hon sparkar en sten i vattnet. ”Jag har vaktat den här kajen i tjugo år för att hon jobbar på den. Det är hela min karriär. Säg det till fursten, om du vill. Det är därför jag teg om filmen. Den visar henne också.”",
              effects: [
                {
                  type: "knowledge",
                  key: "ruth-annika.natten",
                  title: "Varför Ruth teg",
                  text: "Ruth har vaktat kaj 3 i tjugo år för att Annika Salo arbetar där. Filmen från kaj 4 visar också Annika; det är ett skäl till att Ruth teg om den.",
                  certainty: "säker",
                },
                { type: "npc", npc: "ruth", delta: 1, note: "Berättade att Annika har kvar fotografiet." },
              ],
            },
          },
        },
        {
          id: "tiga",
          label: "Säg att det inte är din sak, och sätt dig bredvid henne.",
          intent: "Inte ta något ifrån henne som hon inte ger själv.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ni sitter tills lyset i baracken släcks. Ruth reser sig först. ”Tack”, säger hon, och du förstår inte för vad förrän hon har gått: för att du inte frågade.",
              effects: [
                { type: "relation", npc: "ruth", trust: 1, note: "Satt bredvid henne utan att fråga." },
                {
                  type: "knowledge",
                  key: "ruth-annika.natten",
                  title: "Ruth vid kaj 3",
                  text: "Ruth sitter på pollaren vid kaj 3 när det lyser på hamninspektionen. Hon har vaktat den kajen länge, och inte för stadens skull.",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
        {
          id: "anvanda",
          label: "Säg att det här är något hovet skulle vilja veta.",
          intent: "Se vad det är värt för henne att du inte säger något.",
          risk: "Ruth glömmer inte den som pressar henne.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth vänder sig om, långsamt. ”Ja”, säger hon. ”Det skulle de.” Hon reser sig och går, och du märker först när hon har gått att hon inte blinkade en enda gång.",
              effects: [
                { type: "npc", npc: "ruth", delta: -2, note: "Pressade henne om Annika." },
                { type: "deed", deed: "pressade" },
                {
                  type: "knowledge",
                  key: "ruth-annika.natten",
                  title: "Ruth och Annika",
                  text: "Ruth och Annika Salo var tillsammans innan Ruth dog. Ruth vill inte att hovet ska veta det, och hon vet nu att du vet.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const DET_ANNIKA_SKREV: Story = {
  id: "ruth-annika-brevet",
  version: 1,
  title: "Det Annika skrev",
  teaser: "Det ligger ett kuvert på pollaren vid kaj 3, under en sten. Det står inget namn på det.",
  type: "personal",
  register: "private",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "knows", key: "ruth-annika.natten" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Kuvertet under stenen på pollaren är fuktigt i kanterna. Det står inget namn på det, men handstilen är densamma som i hamninspektionens pärmar. Det är inte igenklistrat.",
      choices: [
        {
          id: "lamna",
          label: "Lägg tillbaka det under stenen. Det är inte till dig.",
          intent: "Låta dem ha något som bara är deras.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du lägger stenen tillbaka. Nästa natt är kuvertet borta, och Ruth har stjärnan på jackan igen. Hon nickar åt dig från andra sidan kajen, och det är allt.",
              effects: [
                {
                  type: "insight",
                  key: "ruth-annika.lamnade",
                  title: "Kuvertet under stenen",
                  text: "Du lät Annikas brev ligga kvar under stenen på kaj 3, och någon hämtade det.",
                },
                { type: "relation", npc: "ruth", trust: 1, note: "Lät Annikas brev ligga." },
              ],
            },
          },
        },
        {
          id: "lamna-over",
          label: "Ta det till Ruth och ge det till henne, oöppnat.",
          intent: "Se till att det kommer fram.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth tar kuvertet och håller det länge utan att öppna det. ”Hon vet”, säger hon. Det är inte en fråga. Hon stoppar det innanför jackan, där stjärnan brukar sitta, och går mot baracken. Lyset är tänt.",
              effects: [
                {
                  type: "insight",
                  key: "ruth-annika.overlamnat",
                  title: "Brevet kom fram",
                  text: "Du gav Ruth brevet från Annika, oöppnat. Ruth gick mot hamninspektionen med det.",
                },
                { type: "npc", npc: "ruth", delta: 1, note: "Gav henne Annikas brev oöppnat." },
                {
                  type: "affected",
                  person: "Annika Salo",
                  key: "annika.brevet",
                  kind: "hjalp",
                  place: "kaj-4",
                  note: "Brevet hon lade under stenen kom fram. Det lyser i baracken längre än vanligt.",
                },
              ],
            },
          },
        },
        {
          id: "las",
          label: "Läs det.",
          intent: "Veta vad som står på spel.",
          risk: "Det som är läst går inte att göra oläst.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det är kort. ”Jag såg dig gå in genom reservporten. Jag har inte berättat för någon, och jag tänker inte göra det. Jag vill bara att du ska veta att jag vet, så att du kan sluta vakta mig och börja prata med mig. A.” Du lägger tillbaka det under stenen. Det är fuktigare nu, och du vet inte om det syns att någon har läst det.",
              effects: [
                {
                  type: "insight",
                  key: "ruth-annika.last",
                  title: "Du läste Annikas brev",
                  text: "Annika vet vad Ruth är, och vill att hon ska sluta vakta henne och börja prata. Du vet det också nu, och ingen av dem vet att du vet.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const DET_SISTA_DRAGET: Story = {
  id: "det-sista-draget",
  version: 1,
  title: "Det sista draget",
  teaser:
    "Furstinnan har en gäst under eget beskydd. Hon har bett dig komma, och hon har ställt fram ett schackbräde.",
  type: "lore",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "npc", npc: "agnes-wrede", believes: "diskret" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Agnes Wrede", "Gustav Wrede"],
      text: "Furstinnans våning ovanför Elysium har ett rum som ingen i hovet har sett. Där står ett schackbräde mellan två stolar, och i den ena sitter Gustav Wrede, äldre än i färjans salong, i en kostym som har legat i en garderob sedan 1911. Agnes Wrede står vid fönstret. ”Partiet har stått still i hundratretton år”, säger hon. ”Han säger att det är mitt drag. Jag säger att det är hans. Du var den som berättade. Du får avgöra vems tur det är.”",
      choices: [
        {
          id: "hennes",
          label: "Säg att det är hennes drag.",
          intent: "Låta henne bestämma vad som händer med honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Agnes sätter sig. Hon ser på brädet länge. Sedan flyttar hon sin kung ett steg, ut ur skydd, rakt mot hans pjäser. Gustav ser på draget och skrattar, för första gången. ”Du ger upp”, säger han. ”Nej”, säger hon. ”Jag kommer hem.” Han bor kvar i rummet ovanför Elysium. Hovet får aldrig veta vem han är, och Carl Holm frågar aldrig.",
              effects: [
                {
                  type: "insight",
                  key: "kranen.sista-draget",
                  title: "Det sista draget",
                  text: "Agnes Wrede lät sin sire bo kvar, i hemlighet, ovanför Elysium. Hon flyttade sin kung ut ur skydd.",
                },
                { type: "relation", npc: "agnes-wrede", trust: 1, note: "Var där när partiet avslutades." },
              ],
            },
          },
        },
        {
          id: "hans",
          label: "Säg att det är hans drag.",
          intent: "Låta den som lämnade henne bestämma om han stannar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Gustav ser på dig, och sedan på henne. Han flyttar en bonde, det minsta draget som finns. ”Jag reser på torsdag”, säger han. ”Men jag kommer tillbaka varje vinter, när isen ligger, och då spelar vi ett drag till.” Agnes svarar inte. När du går ser du att hon har satt sig i stolen mitt emot honom.",
              effects: [
                {
                  type: "insight",
                  key: "kranen.sista-draget",
                  title: "Ett drag varje vinter",
                  text: "Gustav Wrede reser, men kommer tillbaka varje vinter när isen ligger för att spela ett drag till mot sin dotter och childe.",
                },
              ],
            },
          },
        },
        {
          id: "ingen",
          label: "Säg att partiet är slut, och att ingen av dem vann.",
          intent: "Låta det gamla vara gammalt.",
          risk: "Furstinnan har inte bett om en dom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Agnes vänder sig från fönstret. Hon går fram till brädet och lägger ner sin kung, och sedan hans. ”Du har rätt”, säger hon. ”Och du ska aldrig säga det till någon igen.” Gustav tar färjan samma natt. Furstinnan tackar dig i protokollet för en tjänst som inte nämns.",
              effects: [
                {
                  type: "insight",
                  key: "kranen.sista-draget",
                  title: "Partiet är slut",
                  text: "Du sa till Agnes och Gustav Wrede att partiet var slut. Hon lade ner båda kungarna, och han reste.",
                },
                { type: "relation", npc: "agnes-wrede", respect: 1, note: "Sa det ingen annan vågade." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const VYKORTET_FRAN_KIEL: Story = {
  id: "vykortet-fran-kiel",
  version: 1,
  title: "Vykortet från Kiel",
  teaser: "Det ligger ett vykort i din brevlåda. Bilden är en färja i is.",
  type: "personal",
  area: "farjelaget",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "knows", key: "kranen.gustav-reste" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Vykortet har en färja i is på framsidan och en schackruta ritad med blyerts på baksidan, med en enda pjäs: en svart kung. Under den står: ”Jag har flyttat. Hon får aldrig veta vart. Om du någon gång vill ge henne ett drag från mig, flytta en svart bonde på brädet i Väntsalen. Hon spelar där ibland, när ingen ser. G.”",
      choices: [
        {
          id: "bonde",
          label: "Gå till Väntsalen och flytta en svart bonde.",
          intent: "Ge dem ett drag, utan att någon av dem behöver veta hur.",
          outcomes: {
            auto: {
              next: "END",
              text: "Brädet står i ett hörn bakom kiosken, med ett parti som ingen rör. Du flyttar en svart bonde. Nästa natt har en vit pjäs flyttats. Ingen har sett vem.",
              effects: [
                {
                  type: "insight",
                  key: "kranen.bonden",
                  title: "En svart bonde i Väntsalen",
                  text: "Du flyttade en svart bonde åt Gustav Wrede på brädet i Väntsalen. Nästa natt hade någon svarat.",
                },
              ],
            },
          },
        },
        {
          id: "spara",
          label: "Spara vykortet, och låt brädet vara.",
          intent: "Inte bära någon annans parti.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du lägger vykortet i en låda. Det är det enda brev du har fått som vampyr.",
            },
          },
        },
      ],
    },
  },
};

export const RUTH_OCH_ANNIKA: readonly Story[] = [
  FRU_SALO,
  RUTH_VID_KAJ_3,
  DET_ANNIKA_SKREV,
  DET_SISTA_DRAGET,
  VYKORTET_FRAN_KIEL,
];
