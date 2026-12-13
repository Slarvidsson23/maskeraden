/**
 * De första tre stories i Vinterhamn. Varje story knyts till ett område och kostar nattens timmar.
 * Följderna (blod, spår, Exponering, lore, rykten) blir verkliga i staden.
 */
import { MANNISKAN_II } from "./manniskan-ii.ts";
import { KLANERNA_II } from "./klanerna-ii.ts";
import { VERKSAMHETSBAGAR } from "./verksamhetsbagar.ts";
import { GRANNEN, LUCIA, MAJAS_DORR, SNON_PA_KAJEN } from "./ogonblick.ts";
import { MANNISKAN } from "./manniskan.ts";
import { SAMTAL } from "./samtal.ts";
import type { Story } from "../../rules-engine/src/index.ts";
import { MORE_STORIES } from "./stories2.ts";
import { VAVEN } from "./vaven.ts";
import { withClans } from "./klan.ts";
import { withIntents } from "./avsikter.ts";
import { STADEN_UTAN_DIG } from "./intrig.ts";
import { BANDET } from "./bandet.ts";
import { NODVAGEN } from "./nodvagen.ts";
import { VAVEN_KRANEN } from "./vaven-kranen.ts";
import { EFTER_HAMNENS_HUND, FE_FARJAN_LIGGER_KVAR } from "./efter-hamnens-hund.ts";
import { LAGARNA_I_TRAPPHALLEN } from "./lagarna.ts";
import { HOVET_SAMMANTRADER } from "./hovet-sammantrader.ts";
import { KAJ4_KAPITLET } from "./kaj4-kapitlet.ts";
import { FORSTA_NATTEN } from "./forsta-natten.ts";
import { SIDOUPPDRAG_PLATSER } from "./sidouppdrag-platser.ts";
import { ATERBESOK } from "./aterbesok.ts";
import { DOMEN_OCH_EPILOGER } from "./domen-och-epiloger.ts";
import { INRE_LIVET } from "./inre-livet.ts";
import { SASONG_II } from "./sasong-ii.ts";
import { TIONDET_AKT } from "./tiondet.ts";
import { SANDEBUDET } from "./sandebudet.ts";
import { RUTH_OCH_ANNIKA } from "./ruth-och-annika.ts";
import { withFollowups } from "./foljder.ts";
import { UPPRATTELSER } from "./upprattelse.ts";
import { HARPYORNA } from "./harpyorna.ts";
import { VAVEN_BRODET } from "./vaven-brodet.ts";
import { INGANGAR } from "./ingangar.ts";
import { TRILOGI_S2_STORIES, TRILOGI_STORIES } from "./trilogi.ts";
import { KARPATERNA_STORIES } from "./giovanni/karpaterna.ts";
import { VIKTORIANSK_STORIES } from "./giovanni/viktoriansk.ts";
import { BOSTON_STORIES } from "./giovanni/boston.ts";
import { EUROPA_STORIES } from "./giovanni/europa.ts";

export const MANNEN_PA_POLLAREN: Story = {
  id: "mannen-pa-pollaren",
  version: 2,
  title: "Mannen på pollaren",
  teaser: "Kajerna, strax efter midnatt. Någon blöder, och någon annan är på väg.",
  type: "street",
  area: "kajerna",
  themes: ["violence"],
  hours: 1,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Kajerna, strax efter midnatt. Det blåser från hamninloppet. En ung man i truckförarjacka sitter på pollaren vid kaj 3 med huvudet bakåtlutat och en näsduk som redan är röd. Han sitter där för att han inte vågar gå hem förbi lagret. Två män i reflexvästar kommer ut därifrån och går mot honom utan brådska, som man går mot något som redan är bestämt. Du hör hans puls innan du hör deras steg.",
      choices: [
        {
          id: "step-in",
          label: "Kliv fram och fråga vad som pågår.",
          roll: { pool: ["attributes.charisma", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "thanks",
              text: "Männen stannar. Den ene säger att det här inte angår dig, och den andre tar honom i armen innan han hinner säga mer. De går tillbaka mot lagret, men den förste ser sig om två gånger.",
            },
            failure: { next: "brawl", text: "Den längre av dem skrattar och går rakt på dig." },
            botch: {
              next: "brawl",
              text: "Rösten bär för långt. En lampa tänds i ett fönster ovanför kajen.",
              effects: [{ type: "trace", kind: "witness", severity: 1 }],
            },
          },
        },
        {
          id: "watch",
          label: "Dra dig in i skuggorna och iaktta.",
          requires: [{ type: "trait", ref: "disciplines.obfuscate", min: 1 }],
          showWhenUnavailable: true,
          outcomes: { auto: { next: "watch" } },
        },
        {
          id: "hunger",
          label: "Blodet. Du måste ha det.",
          requires: [{ type: "hungry" }],
          roll: { pool: ["virtues.self_control"], difficulty: 6 },
          outcomes: {
            success: {
              next: "thanks",
              text: "Du biter ihop. Hungern viker undan för en stund, och när du ser upp har männen gått.",
            },
            failure: { next: "frenzy" },
          },
        },
        {
          id: "leave",
          label: "Gå därifrån. Det är inte ditt revir.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du vänder ryggen åt kajen. Bakom dig hörs ett kort skrik och sedan ingenting, och sedan vinden igen. Pollaren är tom när du ser dig om från bron.",
            },
          },
        },
      ],
    },
    thanks: {
      id: "thanks",
      text: "Den unge mannen torkar blodet med ärmen. Han heter Jonas och kör truck på nattskiftet. ”Ruth brukade säga att ingen rör oss på kaj 3”, säger han. ”Hon har inte varit här på länge.” Han spottar blod på stenen. ”De trodde att jag sett något i container sju. Det hade jag.”",
      choices: [
        {
          id: "ask",
          label: "Fråga vad han såg i container sju.",
          outcomes: {
            auto: {
              next: "END",
              text: "Jonas sänker rösten. Lådor utan märkning, och en man i dyr rock som betalade kontant. Han tackar dig och går hemåt längs vattnet.",
              effects: [
                { type: "flag", key: "kajerna.jonas", value: true },
                {
                  type: "affected",
                  person: "Jonas",
                  key: "jonas.hjalpt",
                  kind: "hjalp",
                  place: "kaj-4",
                  note: "Han gick hem längs vattnet med näsan full av blod och berättade för dig vad han hade sett.",
                },
                {
                  type: "rumor",
                  claim:
                    "Någon tar emot omärkta lådor i container sju på Kajerna efter midnatt, och betalar kontant.",
                  source: "Jonas, en truckförare på nattskiftet",
                  teller: "Jonas, en truckförare",
                },
              ],
            },
          },
        },
        {
          id: "drink",
          label: "Ta lite av hans blod medan han är tacksam.",
          // Korrigeringsplanen 12 dec: hjälpen och utnyttjandet är två händelser, och tröskeln gäller här också.
          sin: { level: 7, act: "Att ta blod från den du just hade hjälpt" },
          outcomes: {
            auto: {
              next: "END",
              text: "Han märker det knappt. När du släpper honom tror han att han svimmade av slaget. Du har fått ett ansikte du kan söka upp igen.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "flag", key: "kajerna.jonas", value: true },
                {
                  type: "affected",
                  person: "Jonas",
                  key: "jonas.drack",
                  kind: "skada",
                  place: "kaj-4",
                  note: "Han tror att han svimmade av slaget. Han minns att någon höll honom, och att det var kallt.",
                },
              ],
            },
          },
        },
      ],
    },
    brawl: {
      id: "brawl",
      text: "Den längre är stor och van, och han har gjort det här förut. Den andre ställer sig mellan dig och Jonas med händerna i fickorna.",
      choices: [
        {
          id: "fight",
          label: "Slå tillbaka.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 6 },
          outcomes: {
            success: {
              next: "thanks",
              text: "Ett slag räcker. Han hamnar på stenen, och den andre drar upp honom och därifrån utan att säga något. Ingen av dem kommer att berätta hur det gick till.",
            },
            failure: {
              next: "END",
              text: "Bråket drar uppmärksamhet. Någon ringer polisen och du drar dig undan innan blåljusen kommer.",
              effects: [
                { type: "exposure", amount: 1 },
                { type: "trace", kind: "witness", severity: 1 },
              ],
            },
          },
        },
        {
          id: "retreat",
          label: "Backa och låt dem vara.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du backar. Jonas ser på dig när du går, och han slutar inte se på dig förrän du har svängt runt lagret.",
            },
          },
        },
      ],
    },
    watch: {
      id: "watch",
      text: "Ingen ser dig. Männen tar en kartong ur Jonas jacka och slår honom en gång till, för säkerhets skull. Sedan går de mot lager nio, där en bil väntar med motorn igång.",
      choices: [
        {
          id: "follow",
          label: "Följ dem till bilen.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du kommer nära nog att se föraren: en kvinna med en ring av is på handen. Bilen kör mot Gamla stan.",
              effects: [
                {
                  type: "rumor",
                  claim:
                    "Bilen som hämtar lådorna från Kajerna kör mot Gamla stan. Föraren bär en ring av is.",
                  source: "något du såg själv",
                  teller: "din egen iakttagelse",
                },
              ],
            },
            failure: {
              next: "END",
              text: "En av männen vänder sig om. Han ser ingen, men han kommer att minnas att han kände sig iakttagen.",
              effects: [{ type: "trace", kind: "witness", severity: 1 }],
            },
          },
        },
        {
          id: "help",
          label: "Hjälp Jonas när de gått.",
          outcomes: { auto: { next: "thanks" } },
        },
      ],
    },
    frenzy: {
      id: "frenzy",
      text: "Du är över honom innan du hinner tänka. Männen springer. Jonas slutar kämpa.",
      choices: [
        {
          id: "after",
          label: "Släpp honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han andas, knappt. Du sitter på huk bredvid honom med hans blod på hakan och vet inte hur länge du har suttit där. Någon kommer att hitta honom på kajen och ringa en ambulans. Det kommer inte att vara du.",
              effects: [
                { type: "blood", amount: 5 },
                { type: "exposure", amount: 1 },
                { type: "trace", kind: "vessel_harmed", severity: 2 },
                { type: "humanity_check", reason: "Drack från Jonas i hunger tills han nästan dog." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const ATELJEN: Story = {
  id: "ateljen-pa-soderport",
  version: 2,
  title: "Ateljén på Söderport",
  teaser: "En målare som arbetar på natten har börjat måla ansikten hon inte borde ha sett.",
  type: "job",
  area: "soderport",
  themes: [],
  hours: 2,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Ljuset står på i ateljén ovanför tvättomaten, som varje natt. Genom fönstret ser du dukarna lutade mot väggen, en rad ansikten med samma blekhet. Det fjärde från vänster är ditt. Inte som du är nu. Som du var, med färg i kinderna och ögon som tål sol, och någon har målat det i går.",
      choices: [
        {
          id: "knock",
          label: "Knacka på och prata med henne.",
          outcomes: { auto: { next: "inside" } },
        },
        {
          id: "aura",
          label: "Lägg handen på en duk och känn vem som har rört vid den.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 3 }],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "inside",
              text: "Färgen på duken minns. Hon har inte målat ur minnet, utan ur drömmar som någon annan skickat till henne.",
              effects: [
                {
                  type: "lore",
                  id: "ateljen-drommar",
                  title: "Drömmar på duk",
                  text: "Målaren på Söderport målar ansikten som någon skickar till henne i drömmen. Det tyder på en Malkavian eller något äldre.",
                },
              ],
            },
            failure: { next: "inside", text: "Färgerna säger dig ingenting." },
          },
        },
        {
          id: "leave",
          label: "Det är inte ditt problem.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ljuset i ateljén brinner kvar när du går. Du ser inte efter om ditt ansikte står kvar i fönstret.",
            },
          },
        },
      ],
    },
    inside: {
      id: "inside",
      text: "Hon heter Hedvig Ros och har färg på underarmarna upp till armbågarna. Hon ser inte rädd ut, bara trött. Hon följer din blick till duken med ditt ansikte. ”Det är så du såg ut”, säger hon. ”Jag vet inte hur jag vet det. Ni kommer hit till slut, alla som jag målar, och ingen av er tycker om att se det.”",
      choices: [
        {
          id: "convince",
          label: "Övertala henne att sluta ställa ut.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon vänder dukarna mot väggen en efter en. Din sist. ”Jag ställer inte ut dem”, säger hon. ”Men jag slutar inte måla.” Ingen kommer att fråga, den här gången.",
              effects: [
                { type: "exposure", amount: -1 },
                { type: "flag", key: "soderport.sara", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "Hon skrattar och räcker dig ett vernissagekort. Om en vecka hänger ansiktena på Konsthallen, och ditt hänger i mitten.",
              effects: [
                { type: "exposure", amount: 1 },
                { type: "trace", kind: "recording", severity: 1 },
              ],
            },
          },
        },
        {
          id: "dominate",
          label: "Ta bort hennes minne av ansiktena.",
          themes: ["compulsion"],
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 3 }],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 5 },
          outcomes: {
            success: {
              next: "END",
              text: "Hennes blick blir tom. När hon ser upp igen målar hon ett hav, och hon undrar högt varför hon har så mycket hudfärg kvar på paletten.",
              effects: [
                { type: "exposure", amount: -1 },
                { type: "flag", key: "soderport.sara", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "Hon tittar bort precis när du talar, mot duken med ditt ansikte. Orden når henne inte. Ansiktet gör det.",
            },
          },
        },
        {
          id: "ask",
          label: "Fråga vem som visar henne ansiktena.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Han kommer i drömmen och berättar vilka som ska målas”, säger hon. ”Han säger att ni alla är skyldiga honom något.”",
              effects: [
                {
                  type: "rumor",
                  claim:
                    "Någon visar målaren på Söderport våra ansikten i drömmen och säger att vi alla står i skuld till honom.",
                  source: "Hedvig Ros, målaren ovanför tvättomaten",
                  teller: "Hedvig Ros, en målare",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KRYPTAN: Story = {
  id: "kryptan-under-domkyrkan",
  version: 2,
  title: "Kryptan under domkyrkan",
  teaser: "Under golvet i Gamla stan finns ett rum som inte står på några ritningar.",
  type: "lore",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Det första är ljudet: droppar, långsamma, som ingen har räknat på trehundra år. Du står i mörkret längst ner i trappan bakom altaret och låter ögonen hinna ikapp. Kylan här är äldre än stenen. Ur mörkret växer en vägg, och på väggen en inskription, halvt dold av frost, som någon har skrapat ren på ett ställe nyligen.",
      choices: [
        {
          id: "read",
          label: "Läs inskriptionen.",
          roll: { pool: ["attributes.intelligence", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "deeper",
              text: "Det är latin, och ett datum: vintern 1709. Någon har skrapat bort frosten just där datumet står.",
              effects: [
                {
                  type: "lore",
                  id: "isvintern-1709",
                  title: "Isvintern 1709",
                  text: "Vintern 1709 frös hamnen och skeppen låg fast i tre månader. Stadens dåvarande furste gick ut på isen en natt och kom aldrig tillbaka. Den som tog makten efter honom kallades Isdrottningen.",
                },
              ],
            },
            failure: {
              next: "deeper",
              text: "Bokstäverna glider undan i mörkret. Du känner bara igen ett årtal, 1709, och det är där någon har skrapat.",
            },
          },
        },
        {
          id: "touch",
          label: "Lägg handen på stenen och känn dess minne.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 3 }],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 8 },
          outcomes: {
            success: {
              next: "deeper",
              text: "Du ser en kvinna i svart, ensam på isen, som ser en man försvinna i en vak. Hon gråter inte.",
              effects: [
                {
                  type: "lore",
                  id: "vaken",
                  title: "Vaken",
                  text: "Isdrottningen stod på isen och såg den förre fursten försvinna i vaken. Hon försökte inte rädda honom.",
                },
              ],
            },
            failure: {
              next: "deeper",
              text: "Stenen är bara kall. Dropparna fortsätter, och du har tappat räkningen.",
            },
          },
        },
      ],
    },
    deeper: {
      id: "deeper",
      text: "Dropparna kommer från taket ovanför en kista av svart trä. De har gröpt ur en grop i locket, precis bredvid sigillet, som är en snöflinga i vax som inte har smält på trehundra år.",
      choices: [
        {
          id: "leave-it",
          label: "Lämna den orörd och gå upp igen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går uppför trappan baklänges, med ansiktet mot mörkret, tills dropparna inte hörs längre. Frosten täcker dina spår innan du är uppe.",
              effects: [{ type: "flag", key: "kryptan.kistan", value: true }],
            },
          },
        },
        {
          id: "break-seal",
          label: "Bryt sigillet.",
          roll: { pool: ["attributes.strength", "abilities.athletics"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Kistan är tom, sånär som på en bit is som inte smälter i din hand. Någon kommer att veta att sigillet är brutet.",
              effects: [
                { type: "trace", kind: "seal_broken", severity: 2 },
                {
                  type: "rumor",
                  claim: "Någon har brutit sigillet på kistan i kryptan under domkyrkan.",
                  source: "ingen vet",
                  teller: "en viskning i Gamla stan",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Sigillet håller. Det är kallare här nu än när du kom, och dropparna har slutat.",
            },
          },
        },
      ],
    },
  },
};

const ALL_STORIES: readonly Story[] = [
  ...MANNISKAN_II,
  ...KLANERNA_II,
  ...VERKSAMHETSBAGAR,
  GRANNEN,
  LUCIA,
  MAJAS_DORR,
  SNON_PA_KAJEN,
  MANNEN_PA_POLLAREN,
  ATELJEN,
  KRYPTAN,
  ...MORE_STORIES,
  ...FORSTA_NATTEN,
  ...INGANGAR,
  ...EFTER_HAMNENS_HUND,
  FE_FARJAN_LIGGER_KVAR,
  LAGARNA_I_TRAPPHALLEN,
  HOVET_SAMMANTRADER,
  ...KAJ4_KAPITLET,
  ...TRILOGI_STORIES,
  ...STADEN_UTAN_DIG,
  ...BANDET,
  ...NODVAGEN,
  ...TRILOGI_S2_STORIES,
  ...SAMTAL,
  ...MANNISKAN,
  ...withClans([...VAVEN, ...VAVEN_KRANEN, ...VAVEN_BRODET]),
  ...SIDOUPPDRAG_PLATSER,
  ...ATERBESOK,
  ...DOMEN_OCH_EPILOGER,
  ...INRE_LIVET,
  ...SASONG_II,
  ...TIONDET_AKT,
  ...SANDEBUDET,
  ...RUTH_OCH_ANNIKA,
  ...UPPRATTELSER,
  ...HARPYORNA,
];

/**
 * Platsen där en berättelse utspelar sig, för dem som hör till en av kartans namngivna platser. Platsvyn visar dem
 * när rollen står där (fjärde omtestet: på Varvet stod det att ingen var där, fast Natten på varvet väntade).
 */
export const STORY_PLACE: Readonly<Record<string, string>> = {
  "lagarna-i-trapphallen": "stadsmuseet",
  "fn-alva": "stadsmuseet",
  "in-magasinet": "stadsmuseet",
  "fn-nadja": "sista-skiftet",
  "sista-skiftet-dorren": "sista-skiftet",
  "fn-hamnens-hund": "kaj-4",
  "regnet-over-kajen": "kaj-4",
  "fn-nattkliniken": "nattkliniken",
  kylrummet: "nattkliniken",
  "inez-raknar": "nattkliniken",
  "sista-farjan": "farjeterminalen",
  stadsarkivet: "stadsarkivet",
  arkivet: "stadsarkivet",
  vantsalen: "vantsalen",
  "kvinnan-i-vantsalen": "vantsalen",
  varvet: "varvet",
  "ruth-pa-varvet": "varvet",
  "brodet-vid-dorrarna": "sodra-torget",
  "den-som-inte-kom": "vantsalen",
  nattjobbet: "varvet",
  "mona-bakar-for-en-till": "sodra-torget",
  "kaffe-at-nattvakten": "nattkliniken",
  "den-sista-gasten": "sista-skiftet",
  "kopian-i-salen": "stadsmuseet",
  "breven-han-inte-ser": "stadsarkivet",
  "taget-klockan-sex": "vantsalen",
  "ljusen-vid-kaj-4": "kaj-4",
  "klockan-pa-torget": "sodra-torget",
  "maten-fran-farjan": "farjeterminalen",
  "den-andra-muggen": "nattkliniken",
  "jonas-pa-nattskiftet": "kaj-4",
  "kenneth-vid-landgangen": "farjeterminalen",
  "upprattelse-hassan-svek": "nattkliniken",
  "upprattelse-jonas-drack": "kaj-4",
  "upprattelse-kenneth-kon": "nattkliniken",
  "upprattelse-brodet-granden": "sodra-torget",
  "upprattelse-viktor-utpekad": "kaj-4",
  "margits-dikt": "stadsmuseet",
};

/** Alla berättelser, med avsikten på varje val (scenmallen) och platsen där de utspelar sig. */
export const STORIES: readonly Story[] = [
  ...ALL_STORIES.map(withIntents)
    .map(withFollowups)
    .map((s) => (STORY_PLACE[s.id] ? { ...s, place: STORY_PLACE[s.id] } : s)),
  // Giovannikrönikan: berättelser i andra epoker, som bara erbjuds i sin egen krönika.
  ...KARPATERNA_STORIES,
  ...EUROPA_STORIES,
  ...VIKTORIANSK_STORIES,
  ...BOSTON_STORIES,
];

export function storyById(id: string): Story | undefined {
  return STORIES.find((s) => s.id === id);
}
