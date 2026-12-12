/**
 * De fyra färdiga rollpersonerna (Björn, 7 december) och vad klanen betyder i motorerna.
 *
 * Berättelsen är densamma i grunden, men klanen avgör vem som redan känner rollen, vad hon vet från början, hur lätt
 * hon tar reda på mer och hur bifigurerna möter henne. Det gäller också den som skapar en egen rollperson: klanen
 * läses på samma sätt, men den färdiga får ett försprång (som den färdiga karaktären i Förvaltningen).
 */
import type { ClanId } from "./catalog.ts";
import { quickstart, type CreationDraft } from "./creation.ts";

export type Gender = "kvinna" | "man";

export interface Premade {
  clan: ClanId;
  concept: string;
  /** Rubriken på kortet. */
  title: string;
  /** Vem rollpersonen var, i en mening. */
  who: string;
  name: Record<Gender, string>;
  shortDesc: Record<Gender, string>;
  appearance: Record<Gender, string>;
  /** Det som är lätt och det som är svårt, som på korten i Förvaltningen. */
  plus: string;
  minus: string;
  /**
   * När förvandlingen skedde och vad rollen minns av den, skilt från hennes liv i Vinterhamn och från hur hovet
   * behandlar henne (Perspektiv och vampyrålder, 12 dec).
   */
  time: { embraced: string; city: string };
  /** Människan som redan arbetar för rollen när hon börjar: en nyckel bland rekryterna (startresurs). */
  retainer: string;
}

export const PREMADE: readonly Premade[] = [
  {
    clan: "ventrue",
    concept: "arvtagaren",
    title: "Arvtagaren",
    who: "Du ärvde ett rederi och en plats i styrelserummet. Sedan ärvde någon dig.",
    name: { kvinna: "Viktoria Lilliehöök", man: "Wilhelm Lilliehöök" },
    shortDesc: {
      kvinna: "en kvinna i mörk kamelhårsrock som ser ut att äga rummet",
      man: "en man i mörk kamelhårsrock som ser ut att äga rummet",
    },
    appearance: {
      kvinna:
        "Handskar av tunt skinn, en ring med en sten som inte är billig, och en hållning som har lärts ut.",
      man: "Handskar av tunt skinn, en ring med en sten som inte är billig, och en hållning som har lärts ut.",
    },
    plus: "Hovet tar dig på allvar. Du har papper, pengar och en väg in till fursten.",
    minus: "Du dricker bara av en sorts människor, och gatan litar inte på dig.",
    retainer: "ingrid",
    time: {
      embraced:
        "I slutet av oktober. Du minns en middag i styrelserummet och en bil som inte körde dig hem. Sedan ingenting förrän du vaknade.",
      city: "Du har levt hela ditt liv i Vinterhamn, i rederiets värld. Som vampyr är du några veckor gammal.",
    },
  },
  {
    clan: "brujah",
    concept: "hamnarbetaren",
    title: "Hamnarbetaren",
    who: "Du stod på kaj 4 i elva år. Facket, nattskiften och kollegorna var ditt liv.",
    name: { kvinna: "Sanna Brink", man: "Sami Brink" },
    shortDesc: {
      kvinna: "en kvinna i arbetsjacka med uppkavlade ärmar och en blick som inte viker",
      man: "en man i arbetsjacka med uppkavlade ärmar och en blick som inte viker",
    },
    appearance: {
      kvinna: "Hårda händer, ett ärr över ögonbrynet och en fackföreningsnål på kragen.",
      man: "Hårda händer, ett ärr över ögonbrynet och en fackföreningsnål på kragen.",
    },
    plus: "Hamnen och gatan känner dig. Ruth och Nadja vet vem du är.",
    minus: "Hovet ser en bråkstake. Ilskan sitter nära ytan.",
    retainer: "dan",
    time: {
      embraced:
        "I höstas. Du gick ett nattskift på kaj 4 och vaknade någon annanstans. Natten däremellan saknas.",
      city: "Du har bott i Söderport hela livet och stått på kajerna i elva år. Som vampyr är du ny här.",
    },
  },
  {
    clan: "toreador",
    concept: "konststaderskan",
    title: "Konststäderskan",
    who: "Du städade på Stadsmuseet om nätterna och tittade på målningarna när ingen såg.",
    name: { kvinna: "Mira Lind", man: "Elias Lind" },
    shortDesc: {
      kvinna: "en kvinna i grå kappa som ser på allt lite för länge",
      man: "en man i grå kappa som ser på allt lite för länge",
    },
    appearance: {
      kvinna:
        "Färgfläckar under naglarna som aldrig går bort, och ett ansikte som folk tror att de har sett förut.",
      man: "Färgfläckar under naglarna som aldrig går bort, och ett ansikte som folk tror att de har sett förut.",
    },
    plus: "Elysium är ditt hem. Du läser rummet och människorna i det.",
    minus: "Skönhet kan fånga dig mitt i ett beslut, och avund följer dig.",
    retainer: "mona",
    time: {
      embraced:
        "Någon gång i november. Du minns en sal på museet med släckt ljus och en röst som sa att du såg rätt. Resten saknas.",
      city: "Du har städat Stadsmuseets salar i åtta år. Som vampyr har du ännu inte setts där.",
    },
  },
  {
    clan: "nosferatu",
    concept: "lakarstudenten",
    title: "Läkarstudenten",
    who: "Du läste medicin och jobbade natt på Nattkliniken. Förvandlingen tog ditt ansikte.",
    name: { kvinna: "Ingrid Saar", man: "Isak Saar" },
    shortDesc: {
      kvinna: "en kvinna i huva med ansiktet i skugga och en röst som är för mjuk",
      man: "en man i huva med ansiktet i skugga och en röst som är för mjuk",
    },
    appearance: {
      kvinna: "Det du ser är det hon låter dig se. Under huvan är huden som vax som har runnit.",
      man: "Det du ser är det han låter dig se. Under huvan är huden som vax som har runnit.",
    },
    plus: "Du hör allt och tar reda på det mesta. Kulvertarna och arkiven är dina.",
    minus: "Människor flyr ditt ansikte. Ett misstag med Maskeraden kostar mer för dig.",
    retainer: "sara",
    time: {
      embraced:
        "I september, efter ett pass på Nattkliniken. Du minns smärtan och spegeln efteråt, inte vem som gjorde det.",
      city: "Du har läst medicin här och gått nattpass på kliniken. Som vampyr har du levt i kulvertarna sedan dess.",
    },
  },
];

export function premadeFor(clan: string): Premade | undefined {
  return PREMADE.find((p) => p.clan === clan);
}

/**
 * Utkastet för en färdig rollperson. Samma snabbstart som skaparen använder, så att reglerna är desamma: den färdiga
 * har inget som en egen rollperson inte kan få. Försprånget ligger i startrelationerna och det hon vet (`clanStart`).
 */
export function premadeDraft(p: Premade): CreationDraft {
  return quickstart(p.concept, p.clan);
}

/** Det klanen ger från början: vem som känner rollen, vad hon vet, och hur hon tar reda på mer. */
export interface ClanStart {
  /** Ett råd i en mening, som i Förvaltningen. */
  advice: string;
  /** Bifigurer som redan känner rollen, med inställning och förtroende. */
  knows: readonly { npc: string; attitude: number; trust: number; belief?: string; note: string }[];
  /** Det rollen vet från början, som kunskap. */
  facts: readonly { key: string; title: string; text: string }[];
  /** Extra tärningar när rollen frågar runt, skuggar eller pressar. */
  dice: { ask: number; shadow: number; press: number };
  /** Rader i bifigurernas akter som rollen redan känner till: bifigurens nyckel och fältet. */
  dossier: readonly { npc: string; field: "home" | "routine" | "income" | "hunts" }[];
}

export const CLAN_START: Readonly<Record<string, ClanStart>> = {
  ventrue: {
    advice:
      "Hovet tar dig på allvar från första kvällen. Gå ut på gatan tidigt, annars ser du bara det fursten vill.",
    knows: [
      {
        npc: "tove-svarte",
        attitude: 1,
        trust: 1,
        belief: "av god familj",
        note: "Känner igen dig från klanens bord.",
      },
      { npc: "agnes-wrede", attitude: 1, trust: 0, note: "Vet vem din sire var." },
    ],
    facts: [
      {
        key: "klan.ventrue.holm",
        title: "Holm & Söner",
        text: "I rederiets böcker finns ett lån till Hamnbolaget från ett bolag som heter Holm & Söner. Ingen i din familj vet vem som äger det.",
      },
    ],
    dice: { ask: 0, shadow: 0, press: 1 },
    dossier: [{ npc: "carl-holm", field: "income" }],
  },
  brujah: {
    advice:
      "Gatan och hamnen litar på dig. Hovet gör det inte än. Visa att du kan hålla ett löfte innan du höjer rösten.",
    knows: [
      { npc: "ruth", attitude: 1, trust: 1, belief: "rak", note: "Har sett dig på kajerna." },
      { npc: "nadja", attitude: 2, trust: 1, belief: "en av oss", note: "Har hällt upp åt dig förut." },
      { npc: "bo-vik", attitude: 1, trust: 1, note: "Jobbade skift med dig på kaj 4." },
    ],
    facts: [
      {
        key: "klan.brujah.skiftet",
        title: "Skiftet som inte fick lön",
        text: "Tre skift vid reservporten har inte fått lön sedan kajen stängdes. Någon på kontoret vet varför.",
      },
    ],
    dice: { ask: 1, shadow: 0, press: 0 },
    dossier: [{ npc: "bo-vik", field: "routine" }],
  },
  toreador: {
    advice:
      "Elysium är ditt hem och du ser vad folk vill. Akta dig för att stanna i det vackra när något fult behöver göras.",
    knows: [
      { npc: "alva-hed", attitude: 1, trust: 0, belief: "konkurrent", note: "Har sett dig i museets salar." },
      { npc: "carl-holm", attitude: 1, trust: 1, note: "Klanens seneschal har skrivit ditt namn i sin bok." },
    ],
    facts: [
      {
        key: "klan.toreador.bladet",
        title: "Ett blad som saknas",
        text: "Ur den svarta boken som Tove Svarte bär saknas ett blad. Du såg det när du städade, långt innan någon annan märkte det.",
      },
    ],
    dice: { ask: 1, shadow: 0, press: 0 },
    dossier: [{ npc: "tove-svarte", field: "routine" }],
  },
  nosferatu: {
    advice:
      "Du hör det andra inte hör. Använd det, men tänk på att människor som ser ditt ansikte inte glömmer det.",
    knows: [
      {
        npc: "inez-sand",
        attitude: 0,
        trust: 1,
        belief: "från kliniken",
        note: "Ni arbetade samma nätter en gång.",
      },
      { npc: "viktor", attitude: 0, trust: 0, note: "Har hört din röst i telefon, aldrig sett dig." },
    ],
    facts: [
      {
        key: "klan.nosferatu.kulvert",
        title: "Kulverten under Färjeläget",
        text: "En gammal kulvert går från Nattkliniken till Färjeterminalen. Den som känner till den kan röra sig osedd mellan dem.",
      },
      {
        key: "klan.nosferatu.skap41",
        title: "Någon frågade efter skåp 41",
        text: "En man med handskar har frågat i terminalen efter bagageskåp 41. Det hörde du från väggen bakom.",
      },
    ],
    dice: { ask: 2, shadow: 1, press: 0 },
    dossier: [
      { npc: "inez-sand", field: "routine" },
      { npc: "viktor", field: "home" },
    ],
  },
};

/** Det klanen ger, också för andra klaner än de fyra: ingen start, inga extra tärningar. */
export function clanStart(clan: string | null | undefined): ClanStart {
  return (
    CLAN_START[clan ?? ""] ?? {
      advice: "",
      knows: [],
      facts: [],
      dice: { ask: 0, shadow: 0, press: 0 },
      dossier: [],
    }
  );
}
