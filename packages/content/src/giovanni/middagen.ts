/**
 * Giovannikrönikan, del I, akt I: Middagen (G4, den vertikala skivan). En låst berättelse från kvällen på
 * värdshuset Röda lammet till Grundarnas anfall på herresätet. Rollen kan inte gå därifrån; berättelsen äger tiden.
 *
 * Förloppet följer boken så nära det går, med texten skriven på nytt: värdshuset (Sigismund, Paul, broder Clement,
 * Synovea, Lothar), vagnen, välkomnandet, plågoscenen med konspiratören från rollens klan (vinjetter efter klan),
 * middagen, tappningen, Pauls prov och anfallet. Skivan har Brujah (Marchettus) och Ventrue (Jadviga); övriga klaner
 * får ersättningen tills G7 skriver deras vinjetter.
 *
 * Tonen följer boken (spelarens beslut 13 december): värdarnas lekar är grymma och ibland sexuella, Marianna visas
 * upp som en vara, och tjänaren under piskan är en vuxen man med gamla ärr. Inget skildras för sin egen skull;
 * det obehagliga ska bära scenen och valen.
 */
import {
  type Choice,
  type Effect,
  type Outcome,
  type StoryNode,
  vignetteChoices,
  type Story,
  type VignetteSet,
} from "../../../rules-engine/src/index.ts";
import { GUESTS, MIDDAGEN_CAST } from "./prolog.ts";

const E = "middagen";

/** Gästernas öden efter anfallet: Marianna är borta; de andra dör, eller tas till fånga om rollen ber för dem. */
const guestFates = (spared: boolean): Effect[] =>
  GUESTS.map((g) => ({
    type: "fate" as const,
    ensemble: E,
    member: g,
    fate:
      g === "marianna"
        ? ("missing" as const)
        : spared && g !== "andras"
          ? ("alive" as const)
          : ("dead" as const),
  }));

/** Rollens skapare per klan: konspiratören som valde henne vid middagen. Alla är sjätte generationen. */
export const SIRES: Readonly<Record<string, string>> = {
  brujah: "Marchettus den djärve",
  gangrel: "Lady Dimitra",
  malkavian: "Lady Theophana",
  nosferatu: "Matrona Violetta",
  toreador: "Sir Wenceslas",
  tremere: "Lord Casmir",
  ventrue: "Lady Jadviga Almanov",
};

/** Förvandlingen: värden från rollens klan ger henne sitt blod (exklusiv nod, ett val per klan). */
const embraceChoices = [
  ...Object.entries(SIRES).map(([clan, sire]) => ({
    id: `skapare-${clan}`,
    label: "Svälj.",
    intent: "Det finns inget annat sätt att leva.",
    requires: [{ type: "clan" as const, clans: [clan] }],
    outcomes: {
      auto: {
        next: "paul-i-striden",
        text: `Det är ${sire}. Blodet är tjockt och bränner, och sedan blir allt kallt. Ditt hjärta slår en gång till, och inte mer. ”Slåss mot inkräktarna till döden”, säger ${sire}, och är borta.`,
        effects: [
          { type: "embrace" as const, generation: 7, sire },
          { type: "legacy" as const, key: `giovanni-1:skapare:${clan}` },
        ],
      },
    },
  })),
  {
    id: "skapare-vard",
    label: "Svälj.",
    intent: "Det finns inget annat sätt att leva.",
    outcomes: {
      auto: {
        next: "paul-i-striden",
        text: "Din värd ger dig sitt blod. Det bränner, och sedan blir allt kallt. ”Slåss mot inkräktarna till döden”, säger han, och är borta.",
        effects: [{ type: "embrace" as const, generation: 7, sire: "Lord Leopold Valdemar" }],
      },
    },
  },
];

/** Hur gästerna presenterades på värdshuset, en rad var. */
const PRESENTATION = GUESTS.map((g) => MIDDAGEN_CAST[g]!.name);

/** Värdarna väljer sina favoriter: konspiratören från rollens klan väljer henne. */
export const HARROWING: VignetteSet = {
  id: "plagoscenen",
  vignettes: [
    {
      id: "brujah",
      when: [{ type: "clan", clans: ["brujah"] }],
      node: "marchettus",
      label: "Låt den rödskäggige mannen i läderrustning ta dig under armen.",
      intent: "Höra vad han vill dig.",
    },
    {
      id: "ventrue",
      when: [{ type: "clan", clans: ["ventrue"] }],
      node: "jadviga",
      label: "Ta emot glaset som den storväxta damen i svart räcker dig.",
      intent: "Inte stöta sig med någon som är van att bli åtlydd.",
    },
    {
      id: "gangrel",
      when: [{ type: "clan", clans: ["gangrel"] }],
      node: "dimitra",
      label: "Låt den långa kvinnan i reskappa och herrbyxor dra dig mot fönstret.",
      intent: "Se vad hon vill visa dig.",
    },
    {
      id: "malkavian",
      when: [{ type: "clan", clans: ["malkavian"] }],
      node: "theophana",
      label: "Följ med den bleka kvinnan med vissnade blommor i håret.",
      intent: "Ta reda på varför hon stirrar.",
    },
    {
      id: "nosferatu",
      when: [{ type: "clan", clans: ["nosferatu"] }],
      node: "violetta",
      label: "Gå med den beslöjade gestalten i den grå kappan.",
      intent: "Inte vända ryggen åt någon som alla andra undviker.",
      themes: ["body_horror"],
    },
    {
      id: "toreador",
      when: [{ type: "clan", clans: ["toreador"] }],
      node: "wenceslas",
      label: "Låt den gamle mannen i purpur och juveler visa dig sina tavlor.",
      intent: "Tala om det vackra med någon som förstår det.",
    },
    {
      id: "tremere",
      when: [{ type: "clan", clans: ["tremere"] }],
      node: "casmir",
      label: "Möt blicken från den korpulente mannen med det vita skägget.",
      intent: "Höra vad han viskar om.",
    },
    {
      id: "ovriga",
      when: [],
      node: "leopold",
      label: "Följ med den skallige mannen i sammetsrock som ler mot dig.",
      intent: "Vara artig mot sin värd.",
    },
  ],
};

const MIDDAGEN_GRUND: Story = {
  id: "middagen",
  version: 1,
  era: "1444",
  locked: true,
  title: "Middagen",
  teaser: "Inbjudan säger att ni hämtas i morgon eftermiddag. I kväll får ni vänta på Röda lammet.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  themes: ["violence", "torture", "compulsion", "harassment", "sexual"],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "flag", key: "karpaterna.anfallet", value: false }],
  entry: "vardshuset",
  nodes: {
    vardshuset: {
      id: "vardshuset",
      ensemble: E,
      text: "Elden i Röda lammets skänkrum är för stor för salen, och värden Sigismund bär in gryta och ber om ursäkt för den. ”Inget mot vad herren Giovanni bjuder på, era lyckostar, men den håller er till i morgon.” Tolv främlingar har samma förseglade brev i fickan som du. En haltande soldat letar efter någon som vill lyssna. En munk med vilt hår går från bord till bord och spottar på golvet. I hörnet längst från elden sitter en gammal kvinna med en tiggarskål och ser på er alla.",
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-1:dorottya:hjalpte" }],
          text: "Dorottya sitter närmast dörren med ett blåmärke över kindbenet. När du kommer in nickar hon, och hon flyttar på sin sjal så att du kan sitta bredvid henne.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:dorottya:angav" }],
          text: "Dorottya sitter närmast dörren. Hon ser inte på dig, inte en enda gång, hela kvällen. Det är så du vet att hon ser dig hela tiden.",
        },
      ],
      choices: [
        {
          id: "soldaten",
          label: "Sätt dig hos soldaten.",
          intent: "Höra vad han vill.",
          outcomes: {
            auto: {
              next: "paul",
              effects: [
                { type: "meet", ensemble: E, member: "paul", name: true },
                { type: "meet", ensemble: E, member: "marianna" },
                { type: "meet", ensemble: E, member: "andras" },
              ],
            },
          },
        },
        {
          id: "munken",
          label: "Låt munken komma fram till dig.",
          intent: "Höra varför han spottar.",
          outcomes: {
            auto: {
              next: "clement",
              effects: [
                { type: "meet", ensemble: E, member: "clement", name: true },
                { type: "meet", ensemble: E, member: "marianna" },
                { type: "meet", ensemble: E, member: "andras" },
              ],
            },
          },
        },
        {
          id: "gasterna",
          label: "Lyssna när Sigismund ropar upp gästerna en efter en.",
          intent: "Veta vilka du ska sitta till bords med.",
          outcomes: {
            auto: {
              next: "gasterna",
              effects: GUESTS.map((g) => ({ type: "meet" as const, ensemble: E, member: g, name: true })),
            },
          },
        },
        {
          id: "kvinnan",
          label: "Gå till den gamla kvinnan och lägg ett mynt i hennes skål.",
          intent: "Göra något gott, eller se vad hon ser.",
          outcomes: {
            auto: {
              next: "synovea",
              effects: [
                { type: "meet", ensemble: E, member: "synovea", name: true },
                { type: "meet", ensemble: E, member: "marianna" },
                { type: "meet", ensemble: E, member: "andras" },
              ],
            },
          },
        },
      ],
    },
    gasterna: {
      id: "gasterna",
      ensemble: E,
      text: `Sigismund ropar upp er som vid ett bröllop, och var och en säger något om sig själv. Marianna reser med sin farbror, som blev sjuk i Brassó. Köpmannen Andras tror att herren vill köpa hans vin. Änkan Dorottya säger bara att hon har bett om ett tecken. Fader Benedek har ingen aning om varför en bypräst blir bjuden till en herre. Guldsmeden Jakob Grün har fått ett beställningsbrev han inte kan läsa ut. Vävardottern Ilona skrattar och säger att hon kom för maten. Hästhandlaren Mircea har sålt hästar till Giovanni förut och fått bra betalt. Riddaren Bolesław säger att han har tjänat kungar, och ingen tror honom. Barnmorskan Ottilie har förlöst en av Lothars pigor. Glasmålaren Lorenzo vill se om herrens kapell behöver fönster. Herden Sebestyén har aldrig sovit i en säng och vet inte vad han ska göra med händerna. Färgerskan Hedvig håller sina blå händer i knät. Ni är ${PRESENTATION.length + 1} med dig.`,
      choices: [
        {
          id: "vidare",
          label: "Säg vem du är.",
          intent: "Bli en av dem.",
          outcomes: { auto: { next: "lothar" } },
        },
      ],
    },
    paul: {
      id: "paul",
      ensemble: E,
      text: "Han heter Paul. Han stred under Hunyadi mot turkarna tills ett spjut tog honom i låret, och nu hör han att herren Giovanni anställer soldater till sitt hus. Vakttjänst klarar man med ett dåligt ben. ”Jag kan inget annat. Jag har ingen jord och inget hantverk. Om ni talar med herren, säg ett gott ord om mig. Annars vet jag inte vart jag ska ta vägen.”",
      choices: [
        {
          id: "lova",
          label: "Lova att tala för honom.",
          intent: "Ge honom en chans.",
          outcomes: {
            auto: {
              next: "lothar",
              text: "Han tar din hand i båda sina och säger att han ska be för dig.",
              effects: [{ type: "flag", key: "karpaterna.paul-lofte", value: true }],
            },
          },
        },
        {
          id: "neka",
          label: "Säg att du inte känner herren och inte kan lova något.",
          intent: "Inte binda dig vid en främling.",
          outcomes: {
            auto: {
              next: "lothar",
              text: "Han nickar som om han väntat sig det, och går vidare till nästa bord.",
            },
          },
        },
      ],
    },
    clement: {
      id: "clement",
      ensemble: E,
      text: "Broder Clement lutar sig så nära att du känner lukten av hans kåpa. ”Lyssna nu, mitt barn. Något ont har kommit in i kristenheten från landen i söder, en vind från hedningarna. Vad vet du om din värd?” Vad du än svarar viftar han bort det. ”I morgon går ni in i ondskans boning. Vänd om! Han är djävulen själv!” Han spottar på golvet.",
      choices: [
        {
          id: "lyssna",
          label: "Fråga vad han menar med ondskans boning.",
          intent: "Ta varningen på allvar.",
          outcomes: {
            auto: {
              next: "lothar",
              text: "Han talar om en nattvard med djävulen vid bordet och om offer i källaren. Det mesta låter som feberyra. Ordet nattvard stannar kvar.",
              effects: [{ type: "flag", key: "karpaterna.clements-varning", value: true }],
            },
          },
        },
        {
          id: "avfarda",
          label: "Säg åt honom att låta dig äta i fred.",
          intent: "Inte låta en galning förstöra kvällen.",
          outcomes: { auto: { next: "lothar", text: "Han ser på dig med något som liknar sorg och går." } },
        },
      ],
    },
    synovea: {
      id: "synovea",
      ensemble: E,
      text: "Hon tackar och ger dig en bukett vildblommor, nyplockade fast det är kväll. Hon heter Synovea. Hennes by brändes när kristna och turkar slogs om den, och Sigismund ger henne soppa och en plats att sova, men aldrig vid elden. Han är noga med det. Hon ser länge på dig, som om hon räknade något.",
      choices: [
        {
          id: "fraga",
          label: "Fråga vad hon ser.",
          intent: "Förstå varför hon tittar.",
          outcomes: {
            auto: {
              next: "lothar",
              text: "”Tretton”, säger hon. ”Det är ett dåligt tal att sitta till bords.” Mer säger hon inte.",
              effects: [{ type: "flag", key: "karpaterna.synoveas-blommor", value: true }],
            },
          },
        },
      ],
    },
    lothar: {
      id: "lothar",
      ensemble: E,
      text: "Dörren slås upp. En smal, välklädd man med ett ärr från hårfästet till hakan stiger in, följd av en lång, rödbrusig kusk med ett träkors om halsen och två soldater med herrens vapen på bröstet. ”Jag är riddar Lothar, herren Giovannis förvaltare. Det är jag som har valt ut er tretton. Detta är Roderigo, som kör er till herren i morgon.” Broder Clement börjar ropa om djävulen. Lothar lyfter två fingrar, och soldaterna griper munken och släpar honom sparkande och bitande mot dörren.",
      choices: [
        {
          id: "forsvara",
          label: "Ställ dig mellan soldaterna och munken.",
          intent: "Inte låta dem släpa ut en gudsman.",
          outcomes: {
            auto: {
              next: "utan-inbjudan",
              text: "Lothar ser på dig som på något han hittat i sin sko. ”Den som försvarar en sådan är inte längre bjuden. Ni skickas hem i morgon bitti.”",
              effects: [{ type: "fate", ensemble: E, member: "clement", fate: "missing" }],
            },
          },
        },
        {
          id: "tala-for-paul",
          label: "Tala för Paul medan Lothar är här.",
          intent: "Hålla det du lovade.",
          requires: [{ type: "flag", key: "karpaterna.paul-lofte" }],
          outcomes: {
            auto: {
              next: "skalen",
              text: "Lothar mäter soldaten med blicken, och sedan dig. ”Herren behöver män som lyder. Han kan börja i morgon.” Paul ser ut som om han fått sitt liv tillbaka.",
              effects: [
                { type: "flag", key: "karpaterna.paul-anstalld", value: true },
                { type: "fate", ensemble: E, member: "clement", fate: "missing" },
              ],
            },
          },
        },
        {
          id: "tiga",
          label: "Sitt kvar och se på.",
          intent: "Inte dra blickarna till dig.",
          outcomes: {
            auto: {
              next: "skalen",
              text: "Munken binds och läggs i ladan. Sigismund ber förvaltaren om ursäkt så många gånger att det blir pinsamt.",
              effects: [{ type: "fate", ensemble: E, member: "clement", fate: "missing" }],
            },
          },
        },
      ],
    },
    skalen: {
      id: "skalen",
      ensemble: E,
      text: "Lothar höjer sitt glas. ”Jag dricker för er alla, några av de finaste exemplar jag haft nöjet att hitta. För er goda hälsa.” Han tömmer glaset. ”Var redo för vagnen i morgon eftermiddag.” Sedan är han borta, och Röda lammet blir tyst på ett sätt som det inte var förut.",
      choices: [
        {
          id: "sova",
          label: "Gå upp och lägg dig.",
          intent: "Vara utvilad i morgon.",
          outcomes: { auto: { next: "vagnen" } },
        },
        {
          id: "smyga",
          label: "Smyg ut i natten och se efter vad som finns på andra sidan skogen.",
          intent: "Veta vart ni ska innan ni förs dit.",
          outcomes: {
            auto: {
              next: "vaknar-vid-bordet",
              text: "Du hinner till skogsbrynet. Lothar står där, som om han väntat på dig. Han ser inte arg ut, bara besviken. Sedan blir det mörkt.",
              effects: [
                { type: "condition", kind: "unconscious", by: "Lothar" },
                {
                  type: "move",
                  place: "herresatet",
                  reason: "kidnapped",
                  note: "Du minns skogsbrynet och Lothars ansikte. Sedan ingenting.",
                },
              ],
            },
          },
        },
      ],
    },
    "utan-inbjudan": {
      id: "utan-inbjudan",
      text: "Du sover dåligt. Någon gång efter midnatt öppnas dörren till din kammare utan att någon knackar.",
      choices: [
        {
          id: "vakna",
          label: "Försök resa dig.",
          intent: "Se vem det är.",
          outcomes: {
            auto: {
              next: "vaknar-vid-bordet",
              text: "En hand över munnen, en annan om nacken. Lothars röst, alldeles vid ditt öra: ”Ni är bjuden ändå.”",
              effects: [
                { type: "condition", kind: "unconscious", by: "Lothar" },
                {
                  type: "move",
                  place: "herresatet",
                  reason: "kidnapped",
                  note: "Lothar hämtade dig på natten. Du minns hans röst, inte resan.",
                },
              ],
            },
          },
        },
      ],
    },
    vagnen: {
      id: "vagnen",
      ensemble: E,
      text: "Två vagnar med förgylld list hämtar er på eftermiddagen, men fönstren är täckta av tunga luckor. ”Mot stråtrövare”, säger Roderigo, och bänder upp dem så att ljuset kommer in. Han kör varsamt och saktar in över varje grop. Skogen glider förbi i tre timmar.",
      choices: [
        {
          id: "titta",
          label: "Håll blicken på skogen.",
          intent: "Se vad som finns där ute.",
          roll: { pool: ["attributes.wits", "abilities.awareness"], difficulty: 7 },
          outcomes: {
            success: {
              next: "ankomsten",
              text: "Mellan granarna står tre kors, och på dem hänger tre människor. Roderigo märker att du har sett. ”Herren Giovanni är en sträng husbonde”, säger han. ”De sammansvor sig mot honom. Ville väl slippa betala sitt arrende.”",
              effects: [{ type: "flag", key: "karpaterna.sag-korsen", value: true }],
            },
            failure: {
              next: "ankomsten",
              text: "Du ser bara skog. Det är först efteråt du undrar vad du missade.",
            },
          },
        },
        {
          id: "prata",
          label: "Prata med de andra gästerna.",
          intent: "Lära känna dem man ska dela bord med.",
          outcomes: {
            auto: {
              next: "ankomsten",
              text: "Den unga kvinnan heter Marianna och reser med sin farbror, som blev sjuk i Brassó. Köpmannen Andras skrattar för högt och berättar vad han tror att herren vill köpa av honom. Änkan i svart heter Dorottya och svarar bara när man talar till henne.",
              effects: [
                { type: "meet", ensemble: E, member: "marianna", name: true },
                { type: "meet", ensemble: E, member: "andras", name: true },
                { type: "meet", ensemble: E, member: "dorottya", name: true },
              ],
            },
          },
        },
      ],
    },
    ankomsten: {
      id: "ankomsten",
      ensemble: E,
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.sag-korsen" }],
          text: "Herresätet reser sig ur skymningen precis när det sista ljuset går ut: ett tungt stenhus med en förvildad trädgård på ena sidan och en kyrkogård på den andra. Du tänker på de tre korsen i skogen och räknar vakterna på muren. De är fyra, och de vinkar. Roderigo leder er in i en lång, smal hall där ljusen sitter i järnburar. Bakom er slår soldaten igen dörren.",
        },
      ],
      text: "Herresätet reser sig ur skymningen precis när det sista ljuset går ut: ett tungt stenhus med en förvildad trädgård på ena sidan och en kyrkogård på den andra, en enda dörr och smala fönster. Vakterna på muren vinkar. Roderigo leder er in i en lång, smal hall där ljusen sitter i järnburar och kastar långa skuggor. Bakom er slår soldaten igen dörren.",
      choices: [
        {
          id: "in",
          label: "Gå in.",
          intent: "Det finns ingen annan väg.",
          outcomes: {
            auto: {
              next: "valkomnandet",
              effects: [
                {
                  type: "move",
                  place: "herresatet",
                  reason: "travel",
                  note: "Ni kom med vagnen i skymningen.",
                },
              ],
            },
          },
        },
      ],
    },
    "vaknar-vid-bordet": {
      id: "vaknar-vid-bordet",
      ensemble: E,
      text: "Du vaknar med kinden mot en duk som luktar vin och vax. Någon har satt dig på en stol vid ett långt bord. Runt omkring dig sitter de andra gästerna, och mellan dem sitter främlingar i dräkter du aldrig sett maken till. Ingen verkar förvånad över att du är här.",
      choices: [
        {
          id: "res-dig",
          label: "Lyft huvudet från bordet.",
          intent: "Förstå var du är.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Det bultar bakom ögonen. En av främlingarna nickar mot dig, vänligt, som mot en sen gäst.",
              effects: [{ type: "condition", kind: "unconscious", on: false }],
            },
          },
        },
      ],
    },
    valkomnandet: {
      id: "valkomnandet",
      ensemble: E,
      exclusive: true,
      text: "I salen väntar tolv adelsmän och adelsdamer och en kort, satt man med en dödskalle i guld om halsen: herren Claudius Giovanni. Han höjer sitt glas. ”Vi vill lära känna er. Ett samtal är som ett gott vin, det skärper aptiten. Låt oss tala medan vi väntar på maten.” Värdarna reser sig och kommer mot er. De rör sig långsamt, som män och kvinnor som har gott om tid. En efter en väljer de en gäst.",
      choices: vignetteChoices(HARROWING),
    },
    marchettus: {
      id: "marchettus",
      ensemble: E,
      text: "Han kallar sig Marchettus den djärve. Hans rustning är sliten men välsmord, och skägget är rött som rost. ”Alla kungar borde få äta upp sina rådgivare och sedan få hjärtat utskuret”, säger han. ”De är varbölder på världens bak. Tycker du inte?” Han säger det högt, mitt i en sal full av adel. Att ens tänka det är kätteri.",
      choices: [
        {
          id: "hall-med",
          label: "Säg att du har tänkt detsamma.",
          intent: "Visa att du inte är rädd för orden.",
          outcomes: {
            auto: {
              next: "skadegorelse",
              text: "Hans ögon lyser. Han talar om uppror och om hur man river det som står fast, och han lyssnar när du svarar.",
              effects: [{ type: "flag", key: "karpaterna.marchettus-samtal", value: true }],
            },
          },
        },
        {
          id: "invanda",
          label: "Säg emot honom.",
          intent: "Inte låta en främling bestämma vad du tycker.",
          outcomes: {
            auto: {
              next: "skadegorelse",
              text: "Han skrattar och håller en lång utläggning om kungar som löss på folkets kropp. Han verkar inte bry sig om att du inte håller med; han verkar mer intresserad av hur du säger emot.",
            },
          },
        },
      ],
    },
    skadegorelse: {
      id: "skadegorelse",
      ensemble: E,
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.marchettus-samtal" }],
          text: "”Du förstår”, säger han, nöjd. ”Se på dem, alla dessa falska sprättar. Låt oss ställa till lite skada på det förgyllda skräpet, du och jag.” Han leder dig ut genom en sidodörr till rum där vaserna är finare än allt du ägt, och tar ner den första från sin hylla.",
        },
      ],
      text: "Han ser sig om i salen och rynkar på näsan. ”Se på dem, alla dessa falska sprättar. Låt oss ställa till lite skada på det förgyllda skräpet.” Han leder dig ut genom en sidodörr till rum där vaserna är finare än allt du ägt, och tar ner den första från sin hylla.",
      choices: [
        {
          id: "krossa",
          label: "Ta nästa vas och släpp den mot stengolvet.",
          intent: "Följa honom, och inte bli ertappad.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "middagen",
              text: "Ni lämnar en väg av skärvor och inristade svordomar genom tre rum, och ingen vakt hör er. Marchettus slår dig på axeln. Han respekterar dig nu. Det får honom inte att vilja ditt blod mindre.",
              effects: [{ type: "flag", key: "karpaterna.marchettus-respekt", value: true }],
            },
            failure: {
              next: "anklagad",
              text: "En vakt hör skärvorna. När han kommer står Marchettus redan i dörren och pekar på dig.",
            },
          },
        },
        {
          id: "vagra",
          label: "Vägra. Det är inte ditt hus att förstöra.",
          intent: "Inte låta honom göra dig till sitt verktyg.",
          outcomes: {
            auto: {
              next: "anklagad",
              text: "”Kujon”, säger han. ”Avskyr du inte de där svinen?” När du inte rör dig går han ensam. Snart hörs det krasa från rummet intill.",
            },
          },
        },
      ],
    },
    anklagad: {
      id: "anklagad",
      ensemble: E,
      text: "Soldater för dig till herren Giovanni. Marchettus står bredvid och skakar på huvudet. ”Jag försökte hejda tokstollen, men det gick inte att rubba.” Giovanni låtsas tro honom. ”Varför skulle jag inte slita hjärtat ur dig där du står och dricka ditt liv?”",
      choices: [
        {
          id: "be",
          label: "Be för ditt liv.",
          intent: "Överleva kvällen.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Han lyssnar på hela din bön och ser uttråkad ut. ”Jag väntar med att bestämma tills efter middagen”, säger han kallt.",
              effects: [{ type: "flag", key: "karpaterna.anklagad", value: true }],
            },
          },
        },
        {
          id: "sanningen",
          label: "Säg som det var, och se Marchettus i ögonen.",
          intent: "Inte bära skulden för någon annan.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Marchettus ler brett. Giovanni ler ännu bredare. ”Modigt. Jag väntar med att bestämma tills efter middagen.”",
              effects: [
                { type: "flag", key: "karpaterna.anklagad", value: true },
                { type: "flag", key: "karpaterna.marchettus-respekt", value: true },
              ],
            },
          },
        },
      ],
    },
    jadviga: {
      id: "jadviga",
      ensemble: E,
      text: "Lady Jadviga Almanov bär svart från hals till fot. Hon räcker dig ett glas konjak från Orienten. ”Ledare förtjänar det bästa. Du ser ut som en som leder andra. Är du av god börd?” Hon lyssnar på svaret och nickar långsamt. ”Börd är inte allt. Viljan att befalla är viktigare. Jag har mött odugliga adelsmän och goda ledare av ringa härkomst. Vilken är du?”",
      choices: [
        {
          id: "hevda",
          label: "Hävda att du är född att befalla.",
          intent: "Vinna hennes aktning.",
          roll: { pool: ["attributes.manipulation", "abilities.leadership"], difficulty: 7 },
          outcomes: {
            success: {
              next: "piskan",
              text: "Hon ler för första gången. ”Det får vi se.”",
              effects: [{ type: "legacy", key: "giovanni-1:jadvigas-aktning" }],
            },
            failure: { next: "piskan", text: "”Ord”, säger hon. ”Det får vi se.”" },
          },
        },
        {
          id: "odmjuk",
          label: "Säg att du inte vet.",
          intent: "Inte lova något du inte kan hålla.",
          outcomes: { auto: { next: "piskan", text: "”Då ska vi ta reda på det”, säger hon." } },
        },
      ],
    },
    piskan: {
      id: "piskan",
      ensemble: E,
      text: "Hon knäpper med fingrarna, och en tjänare kommer fram: en vuxen man med böjd nacke och händer som har burit ved hela livet. Hon befaller honom att dra av sig skjortan och knäböja. Hans rygg är redan full av ärr, vita och upphöjda, i rader som någon har lagt med omsorg. Sedan räcker hon dig piskan. Den är av flätat läder med knutar i ändarna, och skaftet är varmt av hennes hand. ”Visa mig att du duger att befalla andra.” Tjänaren ser upp på dig över axeln. Han säger ingenting. Han har gjort det här förut, och han vet hur det brukar sluta för den som säger nej.",
      choices: [
        {
          id: "sla",
          label: "Slå.",
          intent: "Göra det hon kräver, och överleva.",
          sin: { level: 4, act: "Piskade en tjänare blodig för att behaga Lady Jadviga." },
          outcomes: {
            auto: {
              next: "brodet",
              text: "Hon ropar ”Mer!” vid varje slag. Blodet tränger igenom hans skjorta. Till sist ligger han alldeles stilla, och du vet inte om han andas.",
              effects: [
                { type: "legacy", key: "giovanni-1:piskade-tjanaren" },
                {
                  type: "affected",
                  person: "Jadvigas tjänare",
                  key: "karpaterna.tjanaren",
                  kind: "skada",
                  place: "herresatet",
                  note: "Han låg kvar på mattan när ni gick till bords. Ingen tog upp honom.",
                },
              ],
            },
          },
        },
        {
          id: "vagra",
          label: "Släpp piskan.",
          intent: "Inte göra det, vad det än kostar.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "”Då är du ett av fåren och inget lejon.” Hon ser dig i ögonen, och något i hennes blick tar tag i din vilja och lägger den åt sidan. Du knäböjer själv på mattan bredvid tjänaren. Det är han som får piskan. Han gråter medan han slår, och han slutar inte förrän hon säger till.",
              effects: [
                { type: "condition", kind: "dominated", by: "Lady Jadviga" },
                { type: "legacy", key: "giovanni-1:slapp-piskan" },
                {
                  type: "insight",
                  key: "karpaterna.slapp-piskan",
                  title: "Du släppte piskan",
                  text: "Lady Jadviga bad dig visa att du duger att befalla. Du lät hellre en annan slå dig.",
                },
              ],
            },
          },
        },
      ],
    },
    brodet: {
      id: "brodet",
      ensemble: E,
      text: "Lady Jadviga räcker dig en bit bröd. ”Doppa det i blodet och smaka. Den som befaller män får inte frukta att spilla blod.”",
      choices: [
        {
          id: "smaka",
          label: "Doppa brödet.",
          intent: "Gå hela vägen.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Det smakar järn och salt. Hon ser på dig med något som liknar ömhet, och det är det värsta av allt.",
              effects: [{ type: "legacy", key: "giovanni-1:jadvigas-brod" }],
            },
          },
        },
        {
          id: "lagg-ner",
          label: "Lägg ner brödet.",
          intent: "Hit men inte längre.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "”I den här jämmerdalen piskar man eller blir piskad”, säger hon. ”Medkänsla är en svaghet som ska drivas ut.” Hon låter dig gå, men hon har inte glömt.",
            },
          },
        },
      ],
    },
    dimitra: {
      id: "dimitra",
      ensemble: E,
      text: "Lady Dimitra luktar häst och tallkåda. ”Inget älskar jag mer än att galoppera genom en skog efter ett byte. Tycker du om jakten? Om att springa ikapp och fälla?” Hon pratar om spår i snö och om hur en hjort ser ut när den vet. Halvvägs genom en mening tystnar hon och ser upp i taket. ”De här trånga väggarna. Vad säger du om att vi klättrar upp på taket och ylar åt månen?”",
      choices: [
        {
          id: "folj",
          label: "Följ henne ut genom fönstret.",
          intent: "Hellre taket än salen.",
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 7 },
          outcomes: {
            success: {
              next: "middagen",
              text: "Hon jagar dig över de sluttande taken, morrande och skrattande, och du springer som du aldrig sprungit. När en tjänare sticker ut huvudet genom ett fönster och säger att maten är serverad flämtar hon och ser på dig med något som liknar respekt. ”Du springer som ett djur. Bra.”",
              effects: [{ type: "legacy", key: "giovanni-1:dimitras-respekt" }],
            },
            failure: {
              next: "middagen",
              text: "Du halkar på ett tegel och hänger i takrännan. Hon tar dig i nackskinnet, som en katt tar sin unge, och sätter dig på rätt sida om kanten igen. ”Inte än”, säger hon. Hennes klor har lämnat märken i din axel.",
            },
          },
        },
        {
          id: "vagra",
          label: "Säg att du stannar inne.",
          intent: "Inte låta en främling bestämma var du ska vara.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Hon lägger handen över din mun och lyfter dig som en säck. Uppe på taket släpper hon dig och slår till dig, inte hårt, tills du springer. Ju mer du flyr, desto gladare blir hon, och desto mindre gör det ont. Du förstår det först efteråt.",
            },
          },
        },
      ],
    },
    theophana: {
      id: "theophana",
      ensemble: E,
      text: "Lady Theophana är lång och smal, med håret ner till midjan och vissnade blommor instuckna i det. Hennes klänning var vacker en gång. Hon drar dig åt sidan och ser in i dina ögon på så nära håll att du ser hennes pupiller vidga sig. ”Du är en bedragare, eller hur, min vän? En falsk, svarthjärtad skurk. Jag ser hur du låtsas vara äkta. Men mig lurar du inte.”",
      choices: [
        {
          id: "sanning",
          label: "Säg att hon har rätt. Alla bär en mask.",
          intent: "Möta henne där hon står.",
          outcomes: {
            auto: {
              next: "theophana-dromen",
              text: "Hon skrattar, högt och länge, och det låter som glas som går sönder. ”Ja”, viskar hon. ”Ja. Då ska du få se vad som finns under.”",
            },
          },
        },
        {
          id: "neka",
          label: "Säg att hon misstar sig.",
          intent: "Inte låta henne gå in i dig.",
          roll: { pool: ["attributes.wits", "abilities.subterfuge"], difficulty: 8 },
          outcomes: {
            success: {
              next: "middagen",
              text: "Hon blinkar, som om du hade sagt något i fel språk. Sedan tappar hon intresset och går bort mot fönstret och nynnar. När maten serveras sitter hon redan vid bordet och viskar till sin tallrik.",
              effects: [{ type: "legacy", key: "giovanni-1:holl-theophana-ute" }],
            },
            failure: {
              next: "theophana-dromen",
              text: "Hennes blick tränger igenom dina ord som om de vore spindelväv.",
            },
          },
        },
      ],
    },
    "theophana-dromen": {
      id: "theophana-dromen",
      ensemble: E,
      text: "Rummet försvinner. Du drömmer om blod, om döden och om ett liv efter den som aldrig tar slut och aldrig slutar göra ont. Någon skakar dig. En tjänare står över dig och säger att maten är serverad, och Lady Theophana skrattar fortfarande någonstans bakom dig.",
      choices: [
        {
          id: "samla",
          label: "Samla dig innan du går till bordet.",
          intent: "Inte låta dem se vad hon gjorde.",
          roll: { pool: ["virtues.self_control"], difficulty: 7 },
          outcomes: {
            success: {
              next: "middagen",
              text: "Du får tillbaka andningen. Dina händer slutar skaka innan du sätter dig.",
            },
            failure: {
              next: "middagen",
              text: "Du sätter dig till bords med drömmen kvar i ögonen. Ibland, när ingen talar, hör du den igen.",
              effects: [{ type: "legacy", key: "giovanni-1:theophanas-drom" }],
            },
          },
        },
      ],
    },
    violetta: {
      id: "violetta",
      ensemble: E,
      text: "Matrona Violetta bär en tjock grå spetälskekappa och en mask av läder med trasiga hål för ögonen. Runt ögonhålen syns sårskorpor. ”Alla dessa vackra människor med sina vackra parfymer och vackra kläder”, säger hon. ”Deras skönhet är vidrig i mina ögon. De är förklädda, varenda en. Ingen av dem vågar visa sig som de är. Håller du inte med?”",
      choices: [
        {
          id: "halla-med",
          label: "Säg att du har tänkt detsamma.",
          intent: "Hitta något gemensamt med henne.",
          outcomes: {
            auto: {
              next: "violetta-spegeln",
              text: "Hon tar din arm och leder dig bort från folket, till ett tomt rum.",
            },
          },
        },
        {
          id: "invanda",
          label: "Säg att du inte ser något vidrigt i ett vackert ansikte.",
          intent: "Inte låtsas tycka som hon.",
          outcomes: {
            auto: {
              next: "violetta-spegeln",
              text: "Hon ser på dig genom hålen i masken, och dina fötter följer efter henne till ett tomt rum innan du har bestämt dig för att gå.",
            },
          },
        },
      ],
    },
    "violetta-spegeln": {
      id: "violetta-spegeln",
      ensemble: E,
      text: "”Skönhet är en mask”, säger hon. ”En dödlig mask. Din själ kokar av fula sår. Varför gömma dem?” Hon tar ditt ansikte i sina händer. Där hon drar med handflatan smälter huden som vax och stelnar i nya, fel former. Sedan håller hon upp en spegel.",
      choices: [
        {
          id: "stanna",
          label: "Stå kvar och se dig själv.",
          intent: "Inte ge henne nöjet att se dig fly.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Hon gör dig vacker, vackrare än du någonsin varit, och sedan vidrig igen, om och om, och ler varje gång. När tjänaren kommer drar hon handen över ditt ansikte en sista gång och ger dig ditt eget tillbaka. ”Nu förstår du hur flyktig skönheten är. Och hur värdelös.” Hon tar din arm och går med dig till bordet.",
              effects: [{ type: "legacy", key: "giovanni-1:stod-kvar-hos-violetta" }],
            },
          },
        },
        {
          id: "fly",
          label: "Slit dig loss och spring.",
          intent: "Komma bort från spegeln.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Hon låter dig springa. Du sitter vid bordet med det ansikte hon gav dig, och gästerna ser bort. Ingen säger något.",
              effects: [{ type: "legacy", key: "giovanni-1:flydde-violetta" }],
            },
          },
        },
      ],
    },
    wenceslas: {
      id: "wenceslas",
      ensemble: E,
      text: "Sir Wenceslas bär kunglig purpur, fjäderprydd mössa och så många juveler att han klirrar när han rör sig. Han pratar om konst som om han hade köpt den. ”Du har något”, säger han och tar ditt ansikte mellan händerna. Tummarna glider ner över din hals och stannar där, och han ser dig i ögonen som om han väntade på att du skulle säga nej och tycker om att du inte gör det. ”Något som kallar på mig. Är du konstnär? Visa mig. Bländ mig! Sjung för maten!” En tjänare bär redan fram en luta, pensel och duk, och mejsel och sten. Ingen vid bordet ser på er. Det är det de har lärt sig här.",
      choices: [
        {
          id: "visa",
          label: "Visa honom vad du kan.",
          intent: "Göra något vackert, här, nu.",
          roll: { pool: ["attributes.charisma", "abilities.performance"], difficulty: 7 },
          outcomes: {
            success: {
              next: "wenceslas-glaset",
              text: "Han tystnar en stund. Sedan: ”Inte illa. Men inte stort.”",
            },
            failure: {
              next: "wenceslas-glaset",
              text: "”Kallar du det där konst? Du har ingen rätt att kalla dig konstnär. Du är en skam inför muserna!”",
            },
          },
        },
        {
          id: "vagra",
          label: "Säg att du inte är någon konstnär.",
          intent: "Inte uppträda för honom.",
          outcomes: {
            auto: {
              next: "wenceslas-glaset",
              text: "Han ler, och plötsligt vill du inget hellre än att visa honom. Du tar lutan innan du vet om det.",
            },
          },
        },
        {
          id: "trappan",
          themes: ["compulsion", "sexual"],
          label: "Han viskar att det finns ett rum en trappa upp. Säg nej, och mena det.",
          intent: "Hålla kvar din kropp och din vilja när en av dem har bestämt sig för att ta båda.",
          roll: { pool: ["virtues.self_control", "attributes.wits"], difficulty: 8 },
          outcomes: {
            success: {
              next: "wenceslas-glaset",
              text: "Du säger nej, högt nog för att det hörs vid bordet. Hans fingrar stelnar mot din hals. Något i hans blick trycker mot din vilja, och du trycker tillbaka, och det håller. Han släpper dig med ett skratt som är för högt och säger att det var ett skämt. Du vet att det inte var det, och han vet att du vet.",
              effects: [{ type: "legacy", key: "giovanni-1:sa-nej-till-wenceslas" }],
            },
            failure: {
              next: "wenceslas-glaset",
              text: "Du säger nej, och han hör det inte. Hans ögon blir stora och nära, och nejet blir litet och långt borta. Du går uppför trappan bredvid honom utan att ha bestämt dig för det. Det som händer i rummet minns du i bitar: hans händer som tar av dig, hans mun mot din hals, ljuset som fladdrar. När du kommer ner igen sitter din krage snett och någon har knäppt den åt dig. Ingen vid bordet ser upp. Du förstår att det är för att de har sett det förut.",
              effects: [
                { type: "condition", kind: "dominated", by: "Sir Wenceslas" },
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-1:wenceslas-tog-dig" },
              ],
            },
          },
        },
      ],
    },
    "wenceslas-glaset": {
      id: "wenceslas-glaset",
      ensemble: E,
      text: "”Men jag kunde göra dig STOR”, viskar han. ”Börja om.” Medan du arbetar krossar han sitt vinglas i handen och strör skärvorna där du står, i handflatorna där du håller. ”Mer! Hängivelse och smärta! Det är det som gör konst! Jag kunde göra dig stor, men först måste jag göra ditt lidande ännu större!”",
      choices: [
        {
          id: "fortsatt",
          label: "Fortsätt, med blodet i händerna.",
          intent: "Inte ge upp verket för smärtans skull.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Han ser på dig med ny respekt. När tjänarna kallar till bords lindar de dina händer utan att se på dem. Du är blek resten av kvällen.",
              effects: [{ type: "legacy", key: "giovanni-1:wenceslas-respekt" }],
            },
          },
        },
        {
          id: "sluta",
          label: "Lägg ifrån dig verket.",
          intent: "Det finns en gräns.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Han ler, och dina händer tar upp verket igen av sig själva. Det blir inte bättre av att du inte vill. När tjänarna kallar till bords lindar de dina händer utan att se på dem.",
              effects: [{ type: "condition", kind: "dominated", by: "Sir Wenceslas" }],
            },
          },
        },
      ],
    },
    casmir: {
      id: "casmir",
      ensemble: E,
      text: "Lord Casmir har ett stort vitt skägg och en svart dräkt med silver, och han stirrar in i dina ögon. ”Är du vetande? Är du vis i den andra världens vägar? Följer du den vänstra handens väg?” Han förklarar, långsamt, som för ett barn. ”Känner du till magin? Söker du kunskap om de förbjudna konsterna? Jag kan visa dig vägen …”",
      choices: [
        {
          id: "ja",
          label: "Säg att du söker kunskapen.",
          intent: "Ta chansen att lära.",
          outcomes: {
            auto: {
              next: "casmir-avsatsen",
              text: "”De svarta konsterna är förvrängda och fördärvande. Jag ska visa dig. Gå över rummet och sväng vänster.” Du svänger höger. Det var inte du som valde. Sedan håller han fram en skål med vatten. ”Doppa inte huvudet i den här.” Du doppar huvudet, och håller det under tills det svartnar, och han drar upp dig i sista stund.",
            },
          },
        },
        {
          id: "nej",
          label: "Säg att du inte vet något om sådant.",
          intent: "Hålla dig borta från det han erbjuder.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Han lägger en hand på din höft, och dina ben slutar lyda. Du faller. ”Det är priset för din okunnighet, din jämmerliga, snörvlande okunnighet. Vältra dig i den som ett svin!” Han står kvar och ser på dig tills det är dags att äta, och tjänarna får bära dig till bordet.",
              effects: [{ type: "legacy", key: "giovanni-1:casmir-lamslog" }],
            },
          },
        },
      ],
    },
    "casmir-avsatsen": {
      id: "casmir-avsatsen",
      ensemble: E,
      text: "Han leder dig uppför trapporna till ett av de övre fönstren, öppnar det och sätter dig på den smala avsatsen utanför. Under dig är det långt ner. ”Vill du känna mysterierna måste du lita på mig!”",
      choices: [
        {
          id: "lita",
          label: "Sitt kvar och se ner.",
          intent: "Visa att du litar på honom.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "”Jag kunde tvinga dig att hoppa när som helst. Ditt liv är en fladdrande låga i mina händer.” Han börjar säga åt dig att hoppa, och en tjänare dyker upp bakom honom och säger att maten är serverad. Lord Casmir ler. ”Du kanske får hoppa efter middagen.”",
              effects: [{ type: "legacy", key: "giovanni-1:litade-pa-casmir" }],
            },
          },
        },
        {
          id: "klattra-in",
          label: "Klättra in igen.",
          intent: "Inte lägga livet i hans händer.",
          outcomes: {
            auto: {
              next: "middagen",
              text: "Du hinner få ett ben över karmen innan dina ben slutar lyda. Han ser på dig från andra sidan rummet tills tjänaren kallar till bords, och de får bära dig dit.",
            },
          },
        },
      ],
    },
    leopold: {
      id: "leopold",
      ensemble: E,
      text: "Den skallige mannen klär sig som en välmående köpman i brokad och sammet, och han vill veta allt om dig: var du växte upp, vad du äter, vad du drömmer. Han frågar som en vinhandlare provar ett nytt fat. När en tjänare ropar att maten är serverad har han inte berättat något om sig själv.",
      choices: [
        {
          id: "folj",
          label: "Följ med till bordet.",
          intent: "Det finns inget annat att göra.",
          outcomes: { auto: { next: "middagen" } },
        },
      ],
    },
    middagen: {
      id: "middagen",
      ensemble: E,
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.synoveas-blommor" }],
          text: "Bordet är dukat för en furste. Musikerna spelar när herren Giovanni kommer in, och de tolv värdarna hurrar. Han sätter sig vid bordets ände, bredvid Marianna. Ni gäster är tretton, och värdarna med honom lika många. Synoveas ord kommer tillbaka: ett dåligt tal att sitta till bords. Tjänare rullar in stekt anka, spädgris och lammlår. Lady Jadviga reser sig och utbringar en skål för Claudius, ”som var listig nog att angripa sin egen släkt för vår skull”.",
        },
      ],
      text: "Bordet är dukat för en furste. Musikerna spelar när herren Giovanni kommer in, och de tolv värdarna hurrar. Han sätter sig vid bordets ände, bredvid Marianna. Varje värd sätter sig bredvid sin gäst. Tjänare rullar in vagnar med stekt anka, spädgris och lammlår, och doften fyller salen. Lady Jadviga reser sig och utbringar en skål för Claudius, ”som var listig nog att angripa sin egen släkt för vår skull”.",
      choices: [
        {
          id: "sitt",
          label: "Sitt kvar och lyssna.",
          intent: "Vänta på ett tillfälle.",
          outcomes: { auto: { next: "talet" } },
        },
        {
          id: "dorren",
          label: "Gå mot dörren medan de fortfarande skålar.",
          intent: "Lämna en väg öppen, åt dig eller åt någon annan, innan din värd märker det.",
          risk: "Misslyckas du tar din värd din vilja.",
          requires: [{ type: "condition", kind: "dominated", value: false }],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "talet",
              text: "Medan bägarna lyfts för Claudius är du vid dörren. Du hinner lyfta bommen ur sina hakar och lägga den i skuggan bakom en kista, innan din värd säger ditt namn, mjukt, och dina ben går tillbaka till stolen. Ingen har sett bommen. Dörren är olåst.",
              effects: [
                { type: "flag", key: "karpaterna.dorren-olast", value: true },
                { type: "legacy", key: "giovanni-1:lyfte-bommen" },
                { type: "condition", kind: "dominated", by: "din värd" },
              ],
            },
            failure: {
              next: "talet",
              text: "Du hinner två steg. Din värd säger ditt namn, mjukt, och dina ben går tillbaka till stolen av sig själva. Du sätter dig. Du kan inte låta bli.",
              effects: [{ type: "condition", kind: "dominated", by: "din värd" }],
            },
          },
        },
        {
          id: "tecken",
          label: "Låt din värd se dig lyda. Ge Paul ert tecken under bordet.",
          intent: "Dölja det du tänker göra, och låta Paul veta att du minns löftet.",
          requires: [{ type: "flag", key: "karpaterna.paul-lofte" }],
          roll: { pool: ["attributes.wits", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "talet",
              text: "Du sänker blicken och lyfter din bägare när de andra gör det, som ett får i ledet. Under bordet knackar du tre gånger med knogen mot benet, som ni kom överens om i Röda lammet. Längst ner vid väggen ser Paul upp.",
              effects: [
                { type: "flag", key: "karpaterna.paul-tecken", value: true },
                { type: "legacy", key: "giovanni-1:gav-paul-tecknet" },
              ],
            },
            failure: {
              next: "talet",
              text: "Din värd ser din hand röra sig under bordet och ler. Han säger inget. Men Paul har sett det också, och han har förstått vad det betydde, även om din värd inte förstår vad du tänker göra.",
              effects: [{ type: "flag", key: "karpaterna.paul-tecken", value: true }],
            },
          },
        },
        {
          id: "avsloja",
          label: "Säg högt, inför alla, att din värd håller din vilja.",
          intent: "Förlora utrymme inför värden, men låta någon vid bordet veta varför du inte kan ge dig.",
          outcomes: {
            auto: {
              next: "talet",
              text: "Det blir tyst runt ditt bord. Din värd skrattar, som åt ett barns påhitt, och säger ditt namn så att du tystnar mitt i ordet. Men längst ner i salen har kusken Roderigo stannat med en karaff i handen. Han har hört det. Han kommer att minnas varför du inte kunde ge dig.",
              effects: [
                { type: "legacy", key: "giovanni-1:avslojade-vardens-grepp" },
                { type: "condition", kind: "dominated", by: "din värd" },
              ],
            },
          },
        },
      ],
    },
    talet: {
      id: "talet",
      ensemble: E,
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.clements-varning" }],
          text: "Claudius talar om njutning och väntan, om att maten ska vara utvald, förberedd och mörad. Du hör munkens röst i huvudet: en nattvard, med djävulen vid bordets ände. ”Den som äter måste ha ett förhållande till sin mat. Håller våra gäster med?” Två tjänare leder in ett får i ett silkeskoppel. ”Det har kurage”, säger han. ”Här är er middag.” Han tar en yxa från en tjänare och håller fram den. ”Vem av er vill ha äran?”",
        },
      ],
      text: "Claudius talar om njutning och väntan, om att maten ska vara utvald, förberedd och mörad. ”Den som äter måste ha ett förhållande till sin mat. Håller våra gäster med?” Han ser på var och en av er. Sedan leder två tjänare in ett får i ett silkeskoppel. ”Det har kurage”, säger han. ”Här är er middag.” Han tar en yxa från en tjänare och håller fram den. ”Vem av er vill ha äran?”",
      choices: [
        {
          id: "yxan",
          label: "Ta yxan.",
          intent: "Göra det själv, hellre än att se på.",
          roll: { pool: ["attributes.strength", "abilities.melee"], difficulty: 6 },
          outcomes: {
            success: {
              next: "bagaren",
              text: "Ett hugg. Fåret faller utan ett ljud. Claudius fyller en bägare under den sprutande halsen och räcker den till dig. ”Smaka ditt byte!”",
            },
            failure: {
              next: "bagaren",
              text: "Fåret skriker när det inte dör. Det tar tre hugg. Claudius fyller en bägare och räcker den till dig. ”Smaka ditt byte!”",
            },
          },
        },
        {
          id: "nej",
          label: "Rör dig inte.",
          intent: "Inte ta del i det här.",
          outcomes: {
            auto: {
              next: "uppenbarelsen",
              text: "Ingen av gästerna rör sig. Claudius lyfter yxan och hugger huvudet av fåret i ett slag, så att blodet stänker över duken och över er. ”Om ingen av er vill skapa vår middag”, säger han, ”så får ni bli den.”",
            },
          },
        },
      ],
    },
    bagaren: {
      id: "bagaren",
      ensemble: E,
      choices: [
        {
          id: "drick",
          label: "Drick ur bägaren.",
          intent: "Spela med.",
          outcomes: {
            auto: {
              next: "uppenbarelsen",
              text: "Han ler som en djävul. ”Nu är du ett med ditt byte!”",
              effects: [{ type: "legacy", key: "giovanni-1:drack-farets-blod" }],
            },
          },
        },
        {
          id: "stall-ner",
          label: "Ställ ner bägaren.",
          intent: "Inte längre än så här.",
          outcomes: {
            auto: {
              next: "uppenbarelsen",
              text: "Han tömmer den över ditt huvud. ”Otacksamma kräk! Vill du inte äta min middag så får du bli den!”",
            },
          },
        },
      ],
      text: "Blodet i bägaren är varmt. Hela bordet ser på dig.",
    },
    uppenbarelsen: {
      id: "uppenbarelsen",
      ensemble: E,
      text: "”Nu ska ni få veta vår hemlighet”, säger Claudius. ”Ni är våra lamm. Ni är inte här för att bli serverade. Ni är här för att serveras.” Värdarna fnissar artigt. Han ser på flickan bredvid sig. ”Marianna. Kom upp på bordet.” Som i sömnen stiger hon upp på ett stort tomt fat vid bordets ände. Två tjänare lossar hennes klänning och låter den falla till fatet, och hon står i bara särken i ljusets sken medan värdarna ser på henne som man ser på ett djur som ska säljas: höfter, hals, hud. Ingen säger något fult. Det behövs inte. Claudius spänner en metallkrage om hennes hals, med ett hål i, sticker in en juvelprydd dolk och sätter en tapp i hålet. Hon står så stilla att någon längre bort börjar äta igen. När han prövar kragen med tummen märker du att hon väntar på att få höra sitt eget namn. Längre bort står Paul med ryggen mot dörren, i en ny rock, men med sin egen gamla stövel på det dåliga benet.",
      // Banketten (redaktionella genomgången 13 december): tre separata följder, vem rollen såg, varningen till
      // Paul och vilken utväg hon hittade. Inget om räddning förrän det har avgjorts.
      choices: [
        {
          id: "se-pa",
          label: "Säg Mariannas namn.",
          intent: "Låta henne höra att någon vet vem hon är.",
          outcomes: {
            auto: {
              next: "paul-provet",
              text: "Du säger det lågt, och ändå hör hon det. Hennes ögon är tomma. Men hennes hand vilar mot duken precis där din bägare står, och när han dricker rör sig fingrarna, en gång, mot dig. Senare, när Paul kommer fram till bordet, säger hon ditt namn. Bara han hör henne.",
              effects: [
                { type: "legacy", key: "giovanni-1:sag-marianna" },
                { type: "legacy", key: "giovanni-1:sa-mariannas-namn" },
              ],
            },
          },
        },
        {
          id: "lofte",
          label: "Fånga Pauls blick och säg till honom att du håller ditt löfte.",
          intent: "Ge honom något att stå emot med, och dig själv tid.",
          requires: [{ type: "flag", key: "karpaterna.paul-lofte" }],
          lockedText: "Du lovade honom ingenting på värdshuset.",
          showWhenUnavailable: true,
          outcomes: {
            auto: {
              next: "paul-provet",
              text: "Han ser dig. Han säger ingenting, men han står kvar vid dörren lite för länge när de kallar på honom. Medan alla ser på honom hinner du luta dig mot fader Benedek och viska vad du har förstått. Prästen knäpper händerna under bordet. Paul kommer att få betala för att han tvekade.",
              effects: [
                { type: "flag", key: "karpaterna.paul-varnad", value: true },
                { type: "legacy", key: "giovanni-1:holl-loftet-till-paul" },
                { type: "legacy", key: "giovanni-1:varnade-en-gast" },
              ],
            },
          },
        },
        {
          id: "se-bort",
          label: "Se bort, och leta efter en väg ut.",
          intent: "Hitta något som går att använda senare, när det inte går att göra något nu.",
          outcomes: {
            auto: {
              next: "paul-provet",
              text: "Bakom väggbonaden i hörnet ser du gångjärnen till en liten dörr, på en höjd där ingen gäst skulle lägga märke till dem. En tjänare med ett fat ser vart du tittar. Han säger ingenting. Marianna såg inte dig se bort, men hon vet att ingen såg på henne.",
              effects: [
                { type: "flag", key: "karpaterna.sag-dorren", value: true },
                { type: "legacy", key: "giovanni-1:sag-dorren-bakom-bonaden" },
              ],
            },
          },
        },
      ],
    },
    "paul-provet": {
      id: "paul-provet",
      ensemble: E,
      text: "”Vänta!” ropar Claudius. ”Först ska vår nyaste soldat visa sin trohet.” Två vakter för in Paul, haltande, i Giovannis livré. Claudius räcker honom dolken och pekar på dig. ”Genomborra vårt offerlamm.” Paul blir vit i ansiktet.",
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.paul-tecken" }],
          text: "”Vänta!” ropar Claudius. ”Först ska vår nyaste soldat visa sin trohet.” Två vakter för in Paul, haltande, i Giovannis livré. Claudius räcker honom dolken och pekar på dig. ”Genomborra vårt offerlamm.” Paul tar dolken. Han knackar tre gånger med knogen mot skaftet, och han ser på dig. Sedan sänker han den.",
        },
        {
          when: [{ type: "flag", key: "karpaterna.paul-varnad" }],
          text: "”Vänta!” ropar Claudius. ”Först ska vår nyaste soldat visa sin trohet.” Två vakter för in Paul, haltande, i Giovannis livré. Claudius räcker honom dolken och pekar på dig. ”Genomborra vårt offerlamm.” Paul står med kragen i händerna så länge att en tjänare till slut måste rycka den ur dem. Han ser på dig hela tiden. Claudius ser på honom.",
        },
        {
          when: [{ type: "flag", key: "karpaterna.paul-anstalld" }],
          text: "”Vänta!” ropar Claudius. ”Först ska vår nyaste soldat visa sin trohet.” Två vakter för in Paul, haltande, i Giovannis livré, den tjänst du skaffade honom. Claudius räcker honom dolken och pekar på dig. ”Genomborra vårt offerlamm.” Paul ser på dig och blir vit i ansiktet.",
        },
      ],
      choices: [
        {
          id: "vanta",
          label: "Se på honom och vänta.",
          intent: "Se vad han gör.",
          outcomes: {
            auto: {
              next: "tappningen",
              text: "Han nickar till slut. Han spänner kragen om din hals och sätter in dolken och tappen. ”Välkommen bland oss, haltande soldat”, säger Claudius. ”Du har en herre och ett hem för resten av livet.”",
            },
          },
        },
        {
          id: "paminn",
          label: "Säg hans namn, lågt, som en påminnelse.",
          intent: "Låta honom välja själv.",
          requires: [{ type: "flag", key: "karpaterna.paul-anstalld" }],
          outcomes: {
            auto: {
              next: "tappningen",
              text: "”Herre, jag kan inte”, säger Paul tyst. ”Det är emot Gud.” Värdarna skrattar. Claudius gör det inte. Marchettus reser sig, går fram till soldaten och slår honom tills ansiktet är blod. Paul faller. Ingen tar upp honom. En tjänare spänner kragen om din hals i hans ställe.",
              effects: [
                { type: "legacy", key: "giovanni-1:paul-vagrade" },
                { type: "fate", ensemble: E, member: "paul", fate: "missing" },
              ],
            },
          },
        },
      ],
    },
    tappningen: {
      id: "tappningen",
      ensemble: E,
      text: "Tjänarna kommer bakifrån med läderkragar och mässingstappar. Det går fort, som när man slaktar höns: ett grepp om håret, en krage om halsen, ett stick, och tappen sitter. Värdarna reser sig och går längs bordet som gäster på en vinmarknad. De vrider på tapparna, låter det rinna i glasen, smakar, spottar ut, skrattar. Någon provar köpmannen Andras och säger högt att det är ett enkelt lantvin utan börd, och de andra värdarna skrattar så att de måste hålla sig i bordet. Barnmorskan Ottilie kräks i sitt knä. Det är kallt i salen nu, kallare för varje glas. Du blir yr, och golvet lutar. Din värd böjer sig över dig, så nära att du känner hans andedräkt mot örat, och vrider på tappen långsamt, som en man som drar ut på något han tycker om.",
      choices: [
        {
          id: "uthard",
          label: "Uthärda. Spara krafterna.",
          intent: "Leva tills något händer.",
          outcomes: {
            auto: {
              next: "anfallet",
              effects: [{ type: "legacy", key: "giovanni-1:underkastade-sig" }],
            },
          },
        },
        {
          id: "slit",
          label: "Slit i kragen.",
          intent: "Göra motstånd så länge du kan.",
          requires: [{ type: "condition", kind: "dominated", value: false }],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.strength", "abilities.athletics"], difficulty: 8 },
          outcomes: {
            success: {
              next: "anfallet",
              text: "Kragen sitter, men du får in en hand mellan metallen och halsen. Din värd ser på dig med förtjusning. ”Du har kurage.”",
              effects: [{ type: "legacy", key: "giovanni-1:slet-i-kragen" }],
            },
            failure: {
              next: "anfallet",
              text: "Din värd säger ditt namn, och dina händer lägger sig i knät.",
              effects: [{ type: "condition", kind: "dominated", by: "din värd" }],
            },
          },
        },
      ],
    },
    anfallet: {
      id: "anfallet",
      ensemble: E,
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.anklagad" }],
          text: "Ett brak skakar hela huset. Värdarna stelnar mitt i festen, med blod på läpparna. En vakt störtar in: ”Herre! Vi är anfallna! Hardestadts trupper!” Alla skriker på en gång. Claudius vrålar åt dem att tiga, och hans blick faller på dig. ”Efter middagen, sa jag. Nu är det efter middagen.” Han ser ut över bordet. ”Ta era lamm. De är tömda och förvandlas fort. Det ger oss tid.” Din värd vänder sig mot dig.",
        },
        {
          when: [{ type: "flag", key: "karpaterna.marchettus-respekt" }],
          text: "Ett brak skakar hela huset. Värdarna stelnar mitt i festen, med blod på läpparna. En vakt störtar in: ”Herre! Vi är anfallna! Hardestadts trupper!” ”Ingenstans att ta vägen!” ryter Marchettus. ”Låt oss slåss!” Claudius vrålar åt dem att följa honom genom kryptorna. ”Ta era lamm. De är tömda och förvandlas fort.” Marchettus vänder sig mot dig och flinar. ”Du har kurage. Det ska du få behålla.”",
        },
      ],
      text: "Ett brak skakar hela huset. Värdarna stelnar mitt i festen, med blod på läpparna. Larmklockor, rop, springande fötter. En vakt störtar in: ”Herre! Vi är anfallna! Hardestadts trupper, hundra man!” Alla skriker på en gång. Någon har förrått dem. Claudius vrålar åt dem att tiga. ”Genom kryptorna! Men de kommer att följa oss. Vi måste hejda dem.” Han ser ut över bordet, över er. ”Ta era lamm. De är tömda och förvandlas fort. Det ger oss tid.” Din värd vänder sig mot dig.",
      choices: [
        {
          id: "livet",
          label: "Håll fast vid livet.",
          intent: "Vad som än händer nu.",
          outcomes: {
            auto: {
              next: "forvandlingen",
              text: "Tänder i halsen. Sedan något varmt och tjockt mot läpparna, och en röst som säger åt dig att dricka.",
            },
          },
        },
        {
          id: "fly",
          label: "Kasta dig undan medan alla skriker.",
          intent: "Ta chansen som ingen dominerad har.",
          requires: [{ type: "condition", kind: "dominated", value: false }],
          showWhenUnavailable: true,
          outcomes: {
            auto: {
              next: "forvandlingen",
              text: "Du kommer tre steg innan din värd har dig igen. Men tre steg är mer än någon annan vid bordet fick. Tänder i halsen, utan njutning, och sedan blod mot läpparna.",
              effects: [{ type: "legacy", key: "giovanni-1:forsokte-fly" }],
            },
          },
        },
      ],
    },
    forvandlingen: {
      id: "forvandlingen",
      ensemble: E,
      exclusive: true,
      text: "Världen drar sig undan. Du hör ditt eget hjärta, långsamt, långt borta. Någon håller din nacke och för en öppen handled mot din mun.",
      choices: embraceChoices,
    },
    "paul-i-striden": {
      id: "paul-i-striden",
      ensemble: E,
      exclusive: true,
      text: "Värdarna är borta. En tjänare stänger en dörr någonstans under er, och du känner lukten av olja och rök. Ljudet av strid kommer närmare. Du har två droppar blod i ådrorna och ingen aning om vad du är.",
      choices: [
        {
          id: "paul-lever",
          label: "Se dig om efter Paul.",
          intent: "Veta hur det gick för honom.",
          requires: [{ type: "flag", key: "karpaterna.paul-anstalld" }],
          outcomes: {
            auto: {
              next: "striden",
              text: "Han ligger mot väggen i Giovannis livré, slagen men vid liv. Han ser på dig och korsar sig.",
              effects: [{ type: "fate", ensemble: E, member: "paul", fate: "alive" }],
            },
          },
        },
        {
          id: "paul-dor",
          label: "Se dig om efter Paul.",
          intent: "Veta hur det gick för honom.",
          outcomes: {
            auto: {
              next: "striden",
              text: "Han står i dörren med ett svärd han har hittat, och försöker hålla den. Hans dåliga ben ger vika när den förste kommer in, och han hinner inte skydda sig. Du ser honom falla.",
              effects: [{ type: "fate", ensemble: E, member: "paul", fate: "dead" }],
            },
          },
        },
      ],
    },
    striden: {
      id: "striden",
      ensemble: E,
      text: "Dörren splittras. Beväpnade män väller in under ett baner med en enda röd ros, och många av dem har huggtänder. Deras ledare är en jätte med blänkande tänder. Den näst högste känner du igen: det är Roderigo, kusken. ”Förstör dem, men lämna minst en vid liv till förhör!” ryter jätten. ”Ge er, era förrädiska hundar!” ropar Roderigo. ”Herren Hardestadt skonar den som ger sig nu!” Runt omkring dig dör de andra gästerna, nyss förvandlade, en efter en.",
      notices: [
        {
          when: [{ type: "flag", key: "karpaterna.dorren-olast" }],
          text: "De första kom inte genom den splittrade dörren utan genom den du lämnade olåst; bommen ligger kvar bakom kistan där du lade den. Roderigo ser på den, och sedan på dig.",
        },
      ],
      choices: [
        {
          id: "sla",
          label: "Slåss.",
          intent: "Göra det din skapare befallde, eller det din kropp vill.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du slår ner en man i ringbrynja med en kraft du inte visste att du hade. Sedan tre till över dig, och en sköldkant mot tinningen, och mörker.",
              effects: [
                ...guestFates(false),
                { type: "legacy", key: "giovanni-1:slogs-mot-grundarna" },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "dominated", on: false },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "unconscious",
                  note: "Du minns striden i salen, och en sköldkant. Sedan kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Du hinner inte ens lyfta händerna. En sköldkant mot tinningen, och mörker.",
              effects: [
                ...guestFates(false),
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "dominated", on: false },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "unconscious",
                  note: "Du minns striden i salen, och en sköldkant. Sedan kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "ge-upp",
          label: "Lägg ner händerna och be Roderigo om nåd.",
          intent: "Leva, och tala hellre än slåss.",
          requires: [{ type: "condition", kind: "dominated", value: false }],
          showWhenUnavailable: true,
          outcomes: { auto: { next: "vadjan" } },
        },
        {
          id: "dorren",
          label: "Gå till den lilla dörren bakom väggbonaden.",
          intent: "Använda det du såg när alla andra såg på bordet.",
          requires: [
            { type: "flag", key: "karpaterna.sag-dorren" },
            { type: "condition", kind: "dominated", value: false },
          ],
          outcomes: {
            auto: {
              next: "kallardorren",
              text: "Väggbonaden har slitits ner i striden. Dörren är där du såg den, och bakom den går en smal trappa ner. Tjänaren med fatet står redan i trappan. Han förstod vad du såg.",
              effects: [{ type: "legacy", key: "giovanni-1:anvande-dorren" }],
            },
          },
        },
        {
          id: "fly-kallaren",
          label: "Spring mot källartrappan.",
          intent: "Komma ut innan de har dig, eller få ut någon annan.",
          requires: [{ type: "condition", kind: "dominated", value: false }],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 7 },
          outcomes: {
            // Källardörren (redaktionella genomgången 13 december): ett lyckat slag ger ett verkligt val vid
            // dörren, inte ett skenslag som alltid slutar i fångenskap.
            success: {
              next: "kallardorren",
              text: "Du tar dig genom röken och förbi två som slåss, och ner i trappan innan någon ser vart du tog vägen.",
            },
            failure: {
              next: "END",
              text: "Det står män i varje gång. Du hinner se rök välla ut under en dörr i källaren innan de har dig.",
              effects: [
                ...guestFates(false),
                { type: "legacy", key: "giovanni-1:sag-rok-i-kallaren" },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "unconscious",
                  note: "Du minns röken i källaren. Sedan kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
    kallardorren: {
      id: "kallardorren",
      ensemble: E,
      text: "Längst ner i trappan står en dörr på glänt. Du får upp den så långt att du ser en vägg på andra sidan och känner nattluft. Uppifrån salen hör du Roderigo ropa att herren skonar den som ger sig. Han låter nära. Vid väggen står en sigillstamp i mässing som någon har tappat i rusningen, med Giovannis vapen. Du har tid till en sak.",
      variants: [
        {
          when: [{ type: "fate", ensemble: E, member: "paul", fates: ["alive"] }],
          text: "Längst ner i trappan står en dörr på glänt. Du får upp den så långt att du ser en vägg på andra sidan och känner nattluft. Paul kommer fram till den på ett ben, med ett svärd han inte kan hålla. ”Om vi går nu”, säger han, ”hinner ingen förstå att vi lämnade den öppen.” Uppifrån trappan hör du Roderigo ropa att herren skonar den som ger sig. Vid väggen ligger en sigillstamp i mässing med Giovannis vapen, tappad i rusningen. Paul står med handen om dörren. Han väntar på att få veta åt vilket håll du tänker gå. Du har tid till en sak.",
        },
      ],
      choices: [
        {
          id: "paul",
          label: "Håll dörren tills Paul har kommit ut.",
          intent: "Få ut honom, även om det kostar dig din egen väg.",
          requires: [{ type: "fate", ensemble: E, member: "paul", fates: ["alive"] }],
          roll: { pool: ["attributes.strength", "abilities.athletics"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du håller dörren mot dem som kommer nerför trappan, och Paul försvinner ut i mörkret på sitt dåliga ben. Det sista han gör är att se sig om. Sedan har de dig, men de som tar dig har sett vad du gjorde, och ingen av dem slår dig.",
              effects: [
                ...guestFates(false),
                { type: "fate", ensemble: E, member: "paul", fate: "fled" },
                { type: "legacy", key: "giovanni-1:holl-dorren-for-paul" },
                {
                  type: "affected",
                  person: "Paul",
                  key: "karpaterna.paul-dorren",
                  kind: "hjalp",
                  place: "herresatet",
                  note: "Paul kom ut genom källardörren medan någon höll den mot Hardestadts män.",
                },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "summoned",
                  note: "Du höll dörren för Paul, och de förde dig hit i kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Dörren glider ur dina händer, och männen är redan i trappan. Det finns bara ett sätt att ge honom tid: du går upp mot dem med händerna i luften och ropar på Roderigo. De stannar för att ta emot dig. När de ser sig om är dörren tom.",
              effects: [
                ...guestFates(false),
                { type: "fate", ensemble: E, member: "paul", fate: "fled" },
                { type: "legacy", key: "giovanni-1:gav-upp" },
                { type: "legacy", key: "giovanni-1:gav-upp-for-paul" },
                {
                  type: "affected",
                  person: "Paul",
                  key: "karpaterna.paul-dorren",
                  kind: "hjalp",
                  place: "herresatet",
                  note: "Paul kom ut genom källardörren för att någon gav sig i trappan för hans skull.",
                },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "summoned",
                  note: "Du gav dig i trappan så att Paul hann ut, och de förde dig hit i kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "roderigo",
          label: "Ropa på Roderigo och visa honom var de andra kan ge sig.",
          intent: "Få kusken att skona fler än dig.",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Han kommer ner i trappan med svärdet sänkt. Du visar honom källargången, där några av gästerna har sökt skydd, och han hör att ingen av dem vill slåss. Han går upp och talar med jätten. Striden mot gästerna upphör. De som lever förs ut i kedjor, och du med dem. Roderigo kommer att minnas vem som visade honom vägen.",
              effects: [
                ...guestFates(true),
                { type: "legacy", key: "giovanni-1:visade-roderigo-vagen" },
                { type: "legacy", key: "giovanni-1:gav-upp" },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "summoned",
                  note: "Du visade Roderigo var de andra kunde ge sig, och de förde er hit i kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Han hör dig. Men det är någon annan som kommer först, en av jättens män, och han hör inte på någon. När Roderigo når trappan är det över för de flesta. Han tar dig själv och för ut dig.",
              effects: [
                ...guestFates(false),
                { type: "legacy", key: "giovanni-1:gav-upp" },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "summoned",
                  note: "Roderigo tog dig själv i trappan, och de förde dig hit i kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "sigillet",
          label: "Ta sigillstampen och göm den på dig.",
          intent: "Bära ut ett bevis som gör att Hardestadt måste lyssna.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du har den innanför kläderna när de första kommer ner i trappan. De tar dig, men de letar inte där de borde. Giovannis vapen i mässing, med vaxet ännu kvar i skårorna. Det var de som höll i den här middagen, och det kan du bevisa.",
              effects: [
                ...guestFates(false),
                {
                  type: "item",
                  key: "giovannis-sigill",
                  name: "Giovannis sigillstamp",
                  description:
                    "En sigillstamp i mässing med Giovannis vapen, tappad i källaren under middagen.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-1:tog-sigillet" },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "unconscious",
                  note: "Du minns trappan och sigillet i handen. Sedan kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Du hinner ta den, men inte gömma den. Den förste som kommer ner ser den i din hand och slår den ur den. Den rullar in i mörkret under trappan, och han har dig.",
              effects: [
                ...guestFates(false),
                { type: "legacy", key: "giovanni-1:sag-sigillet" },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "unconscious",
                  note: "Du minns sigillet som rullade bort i mörkret. Sedan kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
    vadjan: {
      id: "vadjan",
      ensemble: E,
      text: "Roderigo ser på dig länge. Sedan sänker han svärdet och går genom striden till jätten och talar till honom, lågt, med blicken på dig. Jätten nickar till slut. ”Vi talar mer när vi kommer till min borg.” De lägger kedjor om dina handleder.",
      choices: [
        {
          id: "be-for-gasterna",
          label: "Be att de andra gästerna skonas också.",
          intent: "Inte rädda bara dig själv.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hardestadt ser på dig som på en hund som talat. Sedan höjer han handen, och striden mot gästerna upphör. De som lever förs ut i kedjor, som du.",
              effects: [
                ...guestFates(true),
                { type: "legacy", key: "giovanni-1:bad-for-gasterna" },
                { type: "legacy", key: "giovanni-1:gav-upp" },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "summoned",
                  note: "Du gav dig, och de förde dig hit i kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "tyst",
          label: "Säg ingenting mer.",
          intent: "Inte fresta lyckan.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du hör de andra dö bakom dig medan de för ut dig.",
              effects: [
                ...guestFates(false),
                { type: "legacy", key: "giovanni-1:gav-upp" },
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "condition", kind: "chained", by: "Hardestadts män" },
                {
                  type: "move",
                  place: "borgen",
                  reason: "summoned",
                  note: "Du gav dig, och de förde dig hit i kedjor.",
                },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};

/**
 * Genom väggen (en modigare krönika, 14 december). Efter sin egen plåga ser rollen en annan gästs, i ett rum där
 * en av de klaner som aldrig kan bli hennes egen har sin värd: Tzimisce, Följeslagarna, Assamiterna, Ravnos och
 * Lasombra. Gästerna i de andra plågorna lever vidare till bordet, vad rollen än gör; det som ändras är vad hon bär
 * med sig, och vem som minns henne.
 */
const GENOM_VAGGEN: StoryNode = {
  id: "genom-vaggen",
  text: "På vägen tillbaka till salen går du förbi en dörr som står på glänt. Bakom den sitter Bajazet Al-Nasir, turken i siden, med ett timglas på bordet framför sig och hästhandlaren Mircea på knä framför sig. ”Femton minuter”, säger Al-Nasir på sin mjuka latin. ”Du jagar mig. Sedan fem minuter då jag jagar dig. Det är en lek. Jag har aldrig förlorat den.” Mircea gråter. Sanden har redan börjat rinna.",
  variants: [
    {
      when: [{ type: "clan", clans: ["brujah", "toreador"] }],
      text: "På vägen tillbaka till salen går trappan förbi källaren, och dörren står på glänt. Därnere står Lord Mieczyslav, den unge stilige i munkkåpa, vid en man som hänger naken i kedjor från taket. Det är inte en av gästerna; det är någon annan, med ett ärr av en ros på bröstet. Mieczyslav håller en kniv som ett anteckningsstift. ”Fienden ska förstås innan han förgörs”, säger han till guldsmeden Jakob Grün, som står bredvid honom med kniven i handen och kräks. ”Sätt den här. Under revbenet. Han kommer inte att dö av det, och du kommer att lära dig något om dig själv.”",
    },
    {
      when: [{ type: "clan", clans: ["ventrue", "tremere"] }],
      text: "På vägen tillbaka till salen går du förbi trädgårdsdörren, och ute i mörkret står Lady Amisa med sin huvudbonad av guld och ser på medan två tjänare skottar jord över en grop. I gropen ligger en tredje tjänare, en ung kvinna i Giovannis livré, med händerna knäppta. Hon lever. Färgerskan Hedvig står bredvid Amisa med en spade i händerna. ”Vad är gott?” frågar Amisa henne vänligt. ”Att hon får leva, eller att du får det du har drömt om? Skotta, så har du ett hertigdöme i Österrike.”",
    },
    {
      when: [{ type: "clan", clans: ["malkavian"] }],
      text: "På vägen tillbaka till salen går du förbi biblioteket, och Gabrin sitter där i sina guldsmycken med vävardottern Ilona i knät. Han har skurit sig i läppen och kysst henne, och nu ser hon något som inte finns: hon slår efter luften, efter något med många ben som kryper upp för hennes armar och in i hennes mun. Gabrin skrattar och klappar henne på kinden. ”Det är bara en dröm”, säger han. ”Men du kommer att ha den i månader.”",
    },
    {
      when: [{ type: "clan", clans: ["nosferatu"] }],
      text: "På vägen tillbaka till salen går du förbi kapellet, och Lord Valdemar står i det, skallig och leende i sin sammetsrock, med fader Benedek framför sig. Runt prästens fötter har skuggorna börjat röra sig. De klättrar uppför hans ben som svart vatten. ”Var är din Gud nu?” frågar Valdemar, som om det var en fråga i ett lärt samtal. ”Var i det här mörkret?” Prästen ber. Skuggorna når hans midja.",
    },
  ],
  choices: [
    {
      id: "ingripa",
      label: "Gå in och ställ dig emellan.",
      intent: "Inte låta det hända medan du ser på.",
      outcomes: {
        auto: {
          next: "middagen",
          text: "Värden ser på dig med verkligt intresse, som på ett djur som har gjort något oväntat. Det kostar dig. Det gör ont på ett sätt som du inte kommer att kunna beskriva för någon. Men det som pågick slutar, för i kväll, och gästen ser dig. Vid bordet senare söker hen din blick.",
          effects: [
            { type: "willpower", amount: -1 },
            { type: "legacy", key: "giovanni-1:genom-vaggen:ingrep" },
            {
              type: "xp",
              reason: "stand",
              source: "middagen/genom-vaggen",
              part: 1,
              note: "Gick emellan när en annan gäst pinades.",
            },
          ],
        },
      },
    },
    {
      id: "se",
      label: "Stanna i dörren och se det till slut.",
      intent: "Förstå vad de är, allihop, så att du vet vad som väntar.",
      outcomes: {
        auto: {
          next: "middagen",
          text: "Du ser det till slut. Det tar inte så lång tid som det borde. Efteråt vet du något om dem som de andra gästerna inte vet, och du kommer att använda det. Du kommer också att drömma om det.",
          effects: [
            { type: "legacy", key: "giovanni-1:genom-vaggen:sag" },
            {
              type: "xp",
              reason: "insight",
              source: "middagen/genom-vaggen",
              part: 1,
              note: "Såg vad de tretton är beredda att göra.",
            },
          ],
        },
      },
    },
    {
      id: "ga",
      label: "Gå förbi. Du har nog med din egen natt.",
      intent: "Inte bära någon annans plåga också.",
      outcomes: {
        auto: {
          next: "middagen",
          text: "Ljuden följer dig genom korridoren. Ingen har sett att du gick förbi. Det är det värsta med det.",
          effects: [{ type: "legacy", key: "giovanni-1:genom-vaggen:gick-forbi" }],
        },
      },
    },
  ],
};

/** Alla noder i plågorna: från vinjetterna fram till salen. Där de går till middagen går de nu förbi dörren först. */
function medGenomVaggen(base: Story): Story {
  const plaga = new Set<string>();
  const ko = HARROWING.vignettes.map((v) => v.node);
  while (ko.length) {
    const id = ko.shift()!;
    if (plaga.has(id) || id === "middagen" || id === "END" || !base.nodes[id]) continue;
    plaga.add(id);
    for (const c of base.nodes[id]!.choices)
      for (const o of Object.values(c.outcomes)) if (o) ko.push(o.next);
  }
  const om = (o: Outcome | undefined) => (o && o.next === "middagen" ? { ...o, next: "genom-vaggen" } : o);
  return {
    ...base,
    nodes: {
      ...Object.fromEntries(
        Object.entries(base.nodes).map(([id, n]) => [
          id,
          plaga.has(id)
            ? {
                ...n,
                choices: n.choices.map((c) => ({
                  ...c,
                  outcomes: Object.fromEntries(
                    Object.entries(c.outcomes).map(([k, o]) => [k, om(o)]),
                  ) as Choice["outcomes"],
                })),
              }
            : n,
        ]),
      ),
      "genom-vaggen": GENOM_VAGGEN,
    },
  };
}

export const MIDDAGEN: Story = medGenomVaggen(MIDDAGEN_GRUND);
