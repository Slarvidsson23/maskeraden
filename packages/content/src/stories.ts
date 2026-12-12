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
import { withFollowups } from "./foljder.ts";
import { UPPRATTELSER } from "./upprattelse.ts";
import { HARPYORNA } from "./harpyorna.ts";
import { VAVEN_BRODET } from "./vaven-brodet.ts";
import { INGANGAR } from "./ingangar.ts";
import { TRILOGI_S2_STORIES, TRILOGI_STORIES } from "./trilogi.ts";

export const MANNEN_PA_POLLAREN: Story = {
  id: "mannen-pa-pollaren",
  version: 1,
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
      text: "Kajerna, strax efter midnatt. En ung man sitter på en pollare och blöder ur näsan. Två män i reflexvästar går mot honom från lagret, utan brådska. Du känner lukten av blod innan du ser det.",
      choices: [
        {
          id: "step-in",
          label: "Kliv fram och fråga vad som pågår.",
          roll: { pool: ["attributes.charisma", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "thanks",
              text: "Männen stannar. Den ene säger något om att det inte angår dig, men de vänder tillbaka mot lagret.",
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
              text: "Du vänder ryggen åt kajen. Bakom dig hörs ett kort skrik, sedan ingenting.",
            },
          },
        },
      ],
    },
    thanks: {
      id: "thanks",
      text: "Den unge mannen torkar blodet med ärmen. Han heter Jonas och kör truck på nattskiftet. ”De trodde att jag sett något i container sju”, säger han. ”Det hade jag.”",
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
      text: "Han är stor och van. Den andre ställer sig mellan dig och Jonas.",
      choices: [
        {
          id: "fight",
          label: "Slå tillbaka.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 6 },
          outcomes: {
            success: {
              next: "thanks",
              text: "Ett slag räcker. Han hamnar på kajen och den andre drar honom därifrån.",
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
          outcomes: { auto: { next: "END", text: "Du lämnar Jonas åt hans öde. Det kommer att följa dig." } },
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
              text: "Han andas, knappt. Någon kommer att hitta honom på kajen och ringa en ambulans.",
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
  version: 1,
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
      text: "Ljuset står på i ateljén ovanför tvättomaten, som varje natt. Genom fönstret ser du dukarna: bleka ansikten med svarta ögon. Ett av dem känner du igen från Elysium.",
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
          outcomes: { auto: { next: "END", text: "Ljuset i ateljén brinner kvar när du går." } },
        },
      ],
    },
    inside: {
      id: "inside",
      text: "Hon heter Sara Lund. Hon ser inte rädd ut, bara trött. ”Ni kommer till slut”, säger hon. ”Alla ni som jag målar.”",
      choices: [
        {
          id: "convince",
          label: "Övertala henne att sluta ställa ut.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon lovar att hålla dukarna för sig själv. Ingen kommer att fråga, den här gången.",
              effects: [
                { type: "exposure", amount: -1 },
                { type: "flag", key: "soderport.sara", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "Hon skrattar och visar dig vernissagekortet. Om en vecka hänger ansiktena på Konsthallen.",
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
              text: "Hennes blick blir tom. När hon ser upp igen målar hon ett hav.",
              effects: [
                { type: "exposure", amount: -1 },
                { type: "flag", key: "soderport.sara", value: true },
              ],
            },
            failure: { next: "END", text: "Hon tittar bort precis när du talar. Orden når henne inte." },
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
                  source: "Sara Lund, målaren ovanför tvättomaten",
                  teller: "Sara Lund, en målare",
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
  version: 1,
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
      text: "Bakom altaret i domkyrkan finns en lucka som ingen kyrkvaktmästare har nyckel till. Trappan leder ned till ett valv där kylan är äldre än stenen. På väggen finns en inskription, halvt dold av frost.",
      choices: [
        {
          id: "read",
          label: "Läs inskriptionen.",
          roll: { pool: ["attributes.intelligence", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "deeper",
              text: "Det är latin, och ett datum: vintern 1709.",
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
              text: "Bokstäverna glider undan. Du känner bara igen ett årtal: 1709.",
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
            failure: { next: "deeper", text: "Stenen är bara kall." },
          },
        },
      ],
    },
    deeper: {
      id: "deeper",
      text: "Längre in i valvet står en kista av svart trä, förseglad med ett sigill i form av en snöflinga.",
      choices: [
        {
          id: "leave-it",
          label: "Lämna den orörd och gå upp igen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går upp i natten och låter frosten dölja dina spår.",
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
            failure: { next: "END", text: "Sigillet håller. Det är kallare här nu än när du kom." },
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
export const STORIES: readonly Story[] = ALL_STORIES.map(withIntents)
  .map(withFollowups)
  .map((s) => (STORY_PLACE[s.id] ? { ...s, place: STORY_PLACE[s.id] } : s));

export function storyById(id: string): Story | undefined {
  return STORIES.find((s) => s.id === id);
}
