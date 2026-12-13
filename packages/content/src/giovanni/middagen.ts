/**
 * Giovannikrönikan, del I, akt I: Middagen (G4, den vertikala skivan). En låst berättelse från kvällen på
 * värdshuset Röda lammet till Grundarnas anfall på herresätet. Rollen kan inte gå därifrån; berättelsen äger tiden.
 *
 * Förloppet följer boken så nära det går, med texten skriven på nytt: värdshuset (Sigismund, Paul, broder Clement,
 * Synovea, Lothar), vagnen, välkomnandet, plågoscenen med konspiratören från rollens klan (vinjetter efter klan),
 * middagen, tappningen, Pauls prov och anfallet. Skivan har Brujah (Marchettus) och Ventrue (Jadviga); övriga klaner
 * får ersättningen tills G7 skriver deras vinjetter.
 *
 * Strykningar enligt specifikationens tabell: inget sexuellt inslag hos Jadviga eller bland värdarna, ingen nakenhet
 * när Marianna förs fram, tjänaren är vuxen. Det obehagliga kommer av valen, inte av smärta för sin egen skull.
 */
import { vignetteChoices, type Story, type VignetteSet } from "../../../rules-engine/src/index.ts";

const E = "middagen";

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
      id: "ovriga",
      when: [],
      node: "leopold",
      label: "Följ med den skallige mannen i sammetsrock som ler mot dig.",
      intent: "Vara artig mot sin värd.",
    },
  ],
};

export const MIDDAGEN: Story = {
  id: "middagen",
  version: 1,
  era: "1444",
  locked: true,
  title: "Middagen",
  teaser: "Inbjudan säger att ni hämtas i morgon eftermiddag. I kväll får ni vänta på Röda lammet.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  themes: ["violence", "torture", "compulsion"],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "flag", key: "karpaterna.anfallet", value: false }],
  entry: "vardshuset",
  nodes: {
    vardshuset: {
      id: "vardshuset",
      ensemble: E,
      text: "Elden i Röda lammets skänkrum är för stor för salen, och värden Sigismund bär in gryta och ber om ursäkt för den. ”Inget mot vad herren Giovanni bjuder på, era lyckostar, men den håller er till i morgon.” Tolv främlingar har samma förseglade brev i fickan som du. En haltande soldat letar efter någon som vill lyssna. En munk med vilt hår går från bord till bord och spottar på golvet. I hörnet längst från elden sitter en gammal kvinna med en tiggarskål och ser på er alla.",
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
      text: "Broder Clement lutar sig så nära att du känner lukten av hans kåpa. ”Lyssna nu, syster, broder. Något ont har kommit in i kristenheten från landen i söder, en vind från hedningarna. Vad vet du om din värd?” Vad du än svarar viftar han bort det. ”I morgon går ni in i ondskans boning. Vänd om! Han är djävulen själv!” Han spottar på golvet.",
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
      text: "Hon hämtar en tjänare, en vuxen man med böjd nacke, och befaller honom att knäböja. Sedan räcker hon dig en piska. ”Visa mig att du duger att befalla andra.” Tjänaren ser upp på dig. Han säger ingenting, men hans ögon ber.",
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
          label: "Res dig och gå mot dörren.",
          intent: "Komma härifrån innan det är för sent.",
          requires: [{ type: "condition", kind: "dominated", value: false }],
          showWhenUnavailable: true,
          outcomes: {
            auto: {
              next: "talet",
              text: "Du hinner två steg. Din värd säger ditt namn, mjukt, och dina ben går tillbaka till stolen av sig själva. Du sätter dig. Du kan inte låta bli.",
              effects: [{ type: "condition", kind: "dominated", by: "din värd" }],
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
      text: "Claudius talar om njutning och väntan, om att maten ska vara utvald, förberedd och mörad. ”Den som äter måste ha ett förhållande till sin mat. Håller våra gäster med?” Han ser på var och en av er. Sedan ledar två tjänare in ett får i ett silkeskoppel. ”Det har kurage”, säger han. ”Här är er middag.” Han tar en yxa från en tjänare och håller fram den. ”Vem av er vill ha äran?”",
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
      text: "”Nu ska ni få veta vår hemlighet”, säger Claudius. ”Ni är våra lamm. Ni är inte här för att bli serverade. Ni är här för att serveras.” Värdarna fnissar artigt. Han ser på flickan bredvid sig. ”Marianna. Kom upp på bordet.” Som i sömnen stiger hon upp på ett stort tomt fat vid bordets ände. Han spänner en metallkrage om hennes hals, med ett hål i, sticker in en juvelprydd dolk och sätter en tapp i hålet. När han vrider på tappen rinner hennes blod i hans bägare.",
      choices: [
        {
          id: "se-bort",
          label: "Se bort.",
          intent: "Inte se.",
          outcomes: { auto: { next: "paul-provet" } },
        },
        {
          id: "se-pa",
          label: "Se på Marianna, så att hon vet att någon ser henne.",
          intent: "Inte låta henne vara ensam.",
          outcomes: {
            auto: {
              next: "paul-provet",
              text: "Hennes ögon är tomma. Men när han dricker rör sig hennes fingrar, en gång, mot dig.",
              effects: [{ type: "legacy", key: "giovanni-1:sag-marianna" }],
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
      text: "Tjänarna sätter kragar och tappar på alla gästerna. Värdarna går från gäst till gäst, vrider på tapparna och provar, jämför, skrattar. Någon provar köpmannen Andras och säger att det är ett enkelt lantvin utan börd. Det är kallt i salen nu. Du blir yr. Din värd böjer sig över dig och vrider på tappen.",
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
              next: "END",
              text: "Tänder i halsen. Sedan något varmt och tjockt mot läpparna, och en röst som säger åt dig att dricka. Du dricker.",
              effects: [
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "fate", ensemble: E, member: "andras", fate: "dead" },
                { type: "condition", kind: "dominated", on: false },
                { type: "release" },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
              ],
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
              next: "END",
              text: "Du kommer tre steg innan din värd har dig igen. Men tre steg är mer än någon annan vid bordet fick. Han biter som ett djur, utan njutning. Sedan blod mot läpparna, och en röst som säger åt dig att dricka.",
              effects: [
                { type: "flag", key: "karpaterna.anfallet", value: true },
                { type: "legacy", key: "giovanni-1:forsokte-fly" },
                { type: "fate", ensemble: E, member: "andras", fate: "dead" },
                { type: "release" },
                { type: "legacy", key: "giovanni-1:overlevde-middagen" },
              ],
            },
          },
        },
      ],
    },
  },
};
