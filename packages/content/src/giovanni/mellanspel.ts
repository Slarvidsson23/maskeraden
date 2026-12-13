/**
 * Giovannikrönikan, mellanspelen (G8). Mellan del I och II går det 222 år. Rollen som spelade del I till slut
 * berättar med några frågor vad åren gjorde med henne, får 30 fripoäng (bokens siffra) och får flytta tre punkter
 * mellan förmågor och mellan bakgrunder. Den som börjar i del II med en ny rollperson väljer bland alla tretton
 * klaner, berättar vem hon var och får 25 fripoäng utöver skaparens femton, och arvet "nya bönder".
 *
 * Frågorna är byggda som Säsong noll: var hon levde, vem hon förlorade, vad hon lärde sig. Svaren ger arvsnycklar
 * med prefixet giovanni-2:, språk och några punkter som åren gav utan kostnad.
 */
import type { ClanId, Interlude } from "../../../rules-engine/src/index.ts";
import {
  DEL_II_TILL_III,
  NY_I_DEL_III,
  VIKTORIANSK_CLAN_HINT,
  VIKTORIANSK_NAMES,
  VIKTORIANSK_OPEN_CLANS,
} from "./mellanspel-iii.ts";
import {
  BOSTON_CLAN_HINT,
  BOSTON_NAMES,
  BOSTON_OPEN_CLANS,
  DEL_III_TILL_IV,
  NY_I_DEL_IV,
} from "./mellanspel-iv.ts";

export {
  BOSTON_CLAN_HINT,
  BOSTON_NAMES,
  BOSTON_OPEN_CLANS,
  DEL_III_TILL_IV,
  NY_I_DEL_IV,
} from "./mellanspel-iv.ts";

export {
  DEL_II_TILL_III,
  NY_I_DEL_III,
  VIKTORIANSK_CLAN_HINT,
  VIKTORIANSK_NAMES,
  VIKTORIANSK_OPEN_CLANS,
} from "./mellanspel-iii.ts";

export const DEL_I_TILL_II: Interlude = {
  id: "del-i-till-ii",
  from: 1,
  to: 2,
  template: "europa-1666",
  era: "1666",
  years: 222,
  freebies: 30,
  moveLimit: 3,
  arrival: "casa-hardestadt",
  title: "Två hundra tjugotvå år",
  intro:
    "Klostret i dalen brann aldrig ner. Det glömdes bort, vilket är värre. Du lämnade det en natt utan att se dig om, och sedan gick åren. Turkarna tog Konstantinopel. Någon tryckte en bibel med lösa typer. Ett skepp kom tillbaka från andra sidan havet med guld och sjukdomar. Det är februari 1666 nu, och du har inte varit den du var på länge.",
  recall: [
    {
      legacy: "giovanni-1:bad-for-gasterna",
      text: "Du minns att du bad för de andra gästerna i Hardestadts källare, och att det inte räckte för alla.",
    },
    {
      legacy: "giovanni-1:raddade-clement",
      text: "Någonstans finns en munk som heter Clement och som lever för att du ropade hans namn.",
    },
    {
      legacy: "giovanni-1:clement-dog",
      text: "Du ser fortfarande Clement vid gropen i vägen, med munnen öppen som om han inte var färdig.",
    },
    {
      legacy: "giovanni-1:forintade-jadviga",
      text: "Lady Jadviga var den första du förintade. Hennes aska smakade ingenting.",
    },
    {
      legacy: "giovanni-1:viskade-ett-namn-i-agget",
      text: "Du viskade ett namn mot ett ägg, och du vet inte om du har fått tillbaka det.",
    },
    {
      legacy: "giovanni-1:stannade-hos-marianna",
      text: "Du stod bredvid Marianna i trädgården tills gryningen. Ni har inte talats vid sedan dess.",
    },
    {
      legacy: "giovanni-1:skrek-mot-solen",
      text: "Du skrek när solstrålen kom krypande i cellen. Du har aldrig berättat det för någon.",
    },
    {
      legacy: "giovanni-1:fick-order-om-jadviga",
      text: "Hardestadts order ligger kvar i dig som en sten i en sko.",
    },
  ],
  questions: [
    {
      id: "var",
      text: "Var levde du, de flesta av de åren?",
      options: [
        {
          id: "italien",
          label: "I Italiens städer: Venedig, Florens, Neapel.",
          text: "Du lärde dig hur köpmän tänker och var en ny vampyr kan gömma sig i en stad som är äldre än alla vampyrer du känner.",
          legacy: ["giovanni-2:levde-i-italien"],
          grants: [{ kind: "ability", key: "finance", dots: 1 }],
        },
        {
          id: "paris",
          label: "I Paris, i salongernas skugga.",
          text: "Du har sett tre kungar och ännu fler älskarinnor. Du talar franska som om du vore född där, och du vet vilken gaffel man tar.",
          legacy: ["giovanni-2:levde-i-paris"],
          languages: ["franska"],
          grants: [{ kind: "ability", key: "etiquette", dots: 1 }],
        },
        {
          id: "london",
          label: "I London och de engelska grevskapen.",
          text: "Du såg en kung halshuggas och en annan komma tillbaka. Du kan gränderna innanför muren bättre än de flesta som är födda där.",
          legacy: ["giovanni-2:levde-i-london"],
          languages: ["engelska"],
          grants: [{ kind: "ability", key: "streetwise", dots: 1 }],
        },
        {
          id: "oster",
          label: "I öster, bland Karpaternas och Böhmens borgar.",
          text: "Du stannade nära bergen där allt började. Krigen kom och gick över dig. Du talar tyska nu, och du vet när det är dags att resa före snön.",
          legacy: ["giovanni-2:levde-i-oster"],
          languages: ["tyska"],
          grants: [{ kind: "ability", key: "survival", dots: 1 }],
        },
        {
          id: "jorden",
          label: "Under jorden. Du sov.",
          text: "Du grävde ner dig en vinter och vaknade när någon byggde ett hus över dig. Hur länge du sov vet du inte säkert. Världen du vaknade i hade glömt dig, och det var skönt.",
          legacy: ["giovanni-2:sov-i-jorden"],
          grants: [{ kind: "willpower", dots: 1 }],
        },
      ],
    },
    {
      id: "vem",
      text: "Vem förlorade du?",
      options: [
        {
          id: "manniska",
          label: "En människa du älskade och lät åldras.",
          text: "Du lät bli att göra din människa till något annat. Du satt vid sängen när det var slut, och sedan gick du innan prästen kom.",
          legacy: ["giovanni-2:forlorade-en-manniska"],
          grants: [{ kind: "virtue", key: "conscience", dots: 1 }],
        },
        {
          id: "marianna",
          label: "Marianna. Hon försvann en natt och sa inte vart.",
          requires: "giovanni-1:sag-marianna",
          text: "Ni delade något som ingen annan förstod. En natt var hennes säng tom och munkarna visste ingenting. Du har sett hennes ansikte i folkmassor sedan dess, och det har aldrig varit hon.",
          legacy: ["giovanni-2:saknade-marianna"],
        },
        {
          id: "skaparen",
          label: "Din skapare. Du vet inte om skaparen lever.",
          text: "Grundarna tog konspiratörerna. Ryktena säger ett slott i Frankrike, ett annat rykte säger solen. Du har slutat fråga, men inte slutat undra.",
          legacy: ["giovanni-2:saknar-skaparen"],
        },
        {
          id: "ingen",
          label: "Ingen. Du lät ingen komma så nära.",
          text: "Det var inte svårt. Det är det som skrämmer dig, de nätter du tänker på det.",
          legacy: ["giovanni-2:lat-ingen-komma-nara"],
          grants: [{ kind: "virtue", key: "self_control", dots: 1 }],
        },
      ],
    },
    {
      id: "vad",
      text: "Vad lärde du dig?",
      options: [
        {
          id: "vapen",
          label: "Värjan och pistolen.",
          text: "Svärden blev smalare och pistolerna fler. Du lärde dig båda, för att någon alltid vill pröva den som är ny.",
          grants: [
            { kind: "ability", key: "melee", dots: 1 },
            { kind: "ability", key: "firearms", dots: 1 },
          ],
        },
        {
          id: "bocker",
          label: "Böckerna: latin, filosofi, de gamla skrifterna.",
          text: "Du läste allt det klostret inte hann lära dig, och lite till. Latinet sitter nu.",
          languages: ["latin"],
          grants: [{ kind: "ability", key: "academics", dots: 1 }],
        },
        {
          id: "salongerna",
          label: "Salongerna: vem som sitter var, och varför.",
          text: "Du lärde dig att ett leende kan vara ett hot och att en inbjudan sällan är en artighet.",
          languages: ["franska"],
          grants: [{ kind: "ability", key: "etiquette", dots: 1 }],
        },
        {
          id: "morkret",
          label: "Mörkret: de dödas tecken och vad man inte ska läsa högt.",
          text: "Det du såg i trädgården släppte dig aldrig. Du sökte upp dem som visste mer, och några av dem lever fortfarande.",
          grants: [{ kind: "ability", key: "occult", dots: 1 }],
        },
      ],
    },
    {
      id: "svepningen",
      text: "Svepningen och skorna Japheth gav dig. Vad gjorde du med dem?",
      requires: "giovanni-1:svepningen",
      options: [
        {
          id: "bar",
          label: "Du bar dem, åtminstone ibland.",
          requires: "giovanni-1:svepningen",
          text: "De har aldrig gjort något märkligt sedan den natten. De har bara blivit äldre, som allt annat. Tråden lossnar i sömmarna.",
          legacy: ["giovanni-2:bar-svepningen"],
        },
        {
          id: "gomde",
          label: "Du lade undan dem och rörde dem inte.",
          requires: "giovanni-1:svepningen",
          text: "De ligger i en kista som följt dig från stad till stad. Du vet inte riktigt varför du inte har kastat dem.",
          legacy: ["giovanni-2:gomde-svepningen"],
        },
      ],
    },
  ],
  outro:
    "En natt i februari vaknar du med en tanke som inte är din: Rom. Den finns där nästa natt också, starkare. När du försöker låta bli att resa sover du inte. Du förstår vem som kallar. Du förstod det redan första natten.",
};

/** Klanerna som går att börja del II i: alla tretton. Kappadocierna finns inte längre. */
export const EUROPA_OPEN_CLANS: readonly ClanId[] = [
  "brujah",
  "gangrel",
  "malkavian",
  "nosferatu",
  "toreador",
  "tremere",
  "ventrue",
  "assamite",
  "followers_of_set",
  "giovanni",
  "lasombra",
  "ravnos",
  "tzimisce",
];

/** En mening om varje klan i del II: var den står 1666, så som spelaren behöver veta när hon väljer. */
export const EUROPA_CLAN_HINT: Readonly<Record<string, string>> = {
  brujah:
    "Universitetens och salongernas klan, oense om allt: kungen, parlamentet och om sekterna alls behövs.",
  gangrel: "På reträtt från städerna och skogarna som huggs ner. Många har lämnat Europa.",
  malkavian: "Dårhusen är nya och klanen tycker de är ett roligt ställe att hitta nya bröder.",
  nosferatu: "Fler än de andra klanerna tror, i slummen och under gatorna. Några har blivit hämndlystna.",
  toreador: "Frankrikes klan, i sin storhetstid. Solkungen är deras älskling.",
  tremere: "Camarillans magiker, legitima nu. Prinsen av London tycker inte om dem.",
  ventrue: "Camarillans ryggrad. Grundarnas ledare Hardestadt är en av dem.",
  assamite: "Följer turkarna västerut. De har funnit en väg runt förbannelsen och jagar igen.",
  followers_of_set: "Lever av allt det nya: tryckpressen, lyxen från öst och slavhandeln.",
  giovanni: "Nekromantiker i Venedig, slutna och misstrodda. Minnet av vad de gjorde är färskt.",
  lasombra: "Sabbats ledare. Spanien faller med dem.",
  ravnos: "Följer vägarna som de alltid har gjort, med teatersällskap och kringresande folk.",
  tzimisce: "Hemlandet är ett slagfält mellan turkar och Habsburgare. Många har flytt till studierna.",
};

/** Namn att välja bland för en gäst i del II. */
export const EUROPA_NAMES: Readonly<Record<"kvinna" | "man", readonly string[]>> = {
  kvinna: ["Isabella", "Margarethe", "Hélène", "Anne"],
  man: ["Lorenzo", "Johann", "Étienne", "Thomas"],
};

export const NY_I_DEL_II: Interlude = {
  id: "ny-i-del-ii",
  from: 0,
  to: 2,
  template: "europa-1666",
  era: "1666",
  years: 0,
  freebies: 25,
  moveLimit: 0,
  arrival: "casa-hardestadt",
  title: "Nya bönder",
  intro:
    "Det är februari 1666. Du har varit vampyr några år, kanske några decennier. Du har aldrig träffat Grundarna av Camarillan, och du har aldrig haft skäl att tro att de vet vem du är.",
  questions: [
    {
      id: "var",
      text: "Var förvandlades du?",
      options: [
        {
          id: "italien",
          label: "I Italien.",
          text: "Du förvandlades i en stad där kyrkan äger hälften och resten är till salu.",
          legacy: ["giovanni-2:levde-i-italien"],
        },
        {
          id: "paris",
          label: "I Paris.",
          text: "Du förvandlades i en stad som tror att den är världens mitt, och som nästan har rätt.",
          legacy: ["giovanni-2:levde-i-paris"],
          languages: ["franska"],
        },
        {
          id: "london",
          label: "I London.",
          text: "Du förvandlades året före pesten. Du såg staden tömmas och fyllas igen.",
          legacy: ["giovanni-2:levde-i-london"],
          languages: ["engelska"],
        },
        {
          id: "oster",
          label: "I de tyska länderna.",
          text: "Du förvandlades i ett land som ännu inte har slutat räkna sina döda efter trettio års krig.",
          legacy: ["giovanni-2:levde-i-oster"],
          languages: ["tyska"],
        },
      ],
    },
    {
      id: "varfor",
      text: "Din klans äldste har nämnt ditt namn för Grundarna. Varför?",
      options: [
        {
          id: "belonad",
          label: "Du har gjort din klan en tjänst som ingen glömt.",
          text: "Kallelsen kan vara en belöning. Du har lärt dig att inte lita på det.",
          legacy: ["giovanni-2:nya-bonder", "giovanni-2:belonad"],
        },
        {
          id: "straffad",
          label: "Någon vill bli av med dig, och har hittat ett brott att anklaga dig för.",
          text: "Det spelar ingen roll om brottet är sant. Den som har Grundarnas öra bestämmer vad som är sant.",
          legacy: ["giovanni-2:nya-bonder", "giovanni-2:straffad"],
        },
      ],
    },
  ],
  outro:
    "En natt i februari vaknar du med en tanke som inte är din: Rom. Den finns där nästa natt också, starkare. Den som kallar på dig har aldrig behövt fråga.",
};

/** Mellanspelet som leder till en del, för den som har spelat förra delen till slut. */
export const INTERLUDES: Readonly<Record<number, Interlude>> = {
  2: DEL_I_TILL_II,
  3: DEL_II_TILL_III,
  4: DEL_III_TILL_IV,
};

/** Delen som följer efter en epok, för den som har spelat den till slut. */
export const NEXT_PART: Readonly<Record<string, number>> = { "1444": 2, "1666": 3, "1848": 4 };

/** Delen en epok hör till. */
export const PART_OF_ERA: Readonly<Record<string, number>> = { "1444": 1, "1666": 2, "1848": 3, "1929": 4 };

/** Att börja en senare del med en ny rollperson: mellanspelet, klanerna, en mening om varje och gästernas namn. */
export interface NewInPart {
  part: number;
  interlude: Interlude;
  clans: readonly ClanId[];
  hints: Readonly<Record<string, string>>;
  names: Readonly<Record<"kvinna" | "man", readonly string[]>>;
  /** Modersmålet för den som inte väljer något annat. */
  language: string;
}

export const NEW_IN_PART: Readonly<Record<number, NewInPart>> = {
  2: {
    part: 2,
    interlude: NY_I_DEL_II,
    clans: EUROPA_OPEN_CLANS,
    hints: EUROPA_CLAN_HINT,
    names: EUROPA_NAMES,
    language: "italienska",
  },
  3: {
    part: 3,
    interlude: NY_I_DEL_III,
    clans: VIKTORIANSK_OPEN_CLANS,
    hints: VIKTORIANSK_CLAN_HINT,
    names: VIKTORIANSK_NAMES,
    language: "engelska",
  },
  4: {
    part: 4,
    interlude: NY_I_DEL_IV,
    clans: BOSTON_OPEN_CLANS,
    hints: BOSTON_CLAN_HINT,
    names: BOSTON_NAMES,
    language: "engelska",
  },
};

/** Romerska siffror för delarna, som i arvsnycklarna (del-ii-slut). */
export const PART_ROMAN: Readonly<Record<number, string>> = { 1: "i", 2: "ii", 3: "iii", 4: "iv" };
