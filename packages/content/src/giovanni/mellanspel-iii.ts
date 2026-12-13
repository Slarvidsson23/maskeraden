/**
 * Giovannikrönikan, mellanspelet mellan del II och III (G10). Det går 182 år, från branden 1666 till hösten 1848.
 * Rollen har varit vampyr i över fyrahundra år och är en äldste nu. Boken ger 45 fripoäng för två sekler. Den
 * viktigaste frågan är var hon står mellan Camarillan och Sabbat: svaret avgör vilken av del III:s två berättelser
 * hon spelar i London, och var hon vaknar. Camarillans väg börjar i Paris hos Justitiarien Violetta, Sabbats i Lady
 * Astors hus vid S:t Katharine's Dock.
 *
 * Den som börjar i del III med en ny rollperson skapar en äldste: tretton klaner, 50 fripoäng utöver skaparens
 * femton, och arvet "nya äldste". Hon väljer sekt på samma sätt.
 */
import type { ClanId, Interlude, InterludeQuestion } from "../../../rules-engine/src/index.ts";

/** Sektvalet, som båda vägarna in i del III har. */
const SEKTEN: InterludeQuestion = {
  id: "sekten",
  text: "Var står du nu, mellan sekterna?",
  options: [
    {
      id: "camarilla",
      label: "I Camarillan. Du har tjänat Grundarna, eller åtminstone inte svikit dem.",
      text: "Du har suttit i Elysier i tre länder och lärt dig att en äldste aldrig höjer rösten. När Paris brann i juni var du där och hjälpte till att släcka den sortens eld som inte syns. Justitiarien Violetta har skickat bud efter dig.",
      legacy: ["giovanni-3:sekt-camarilla"],
      arrival: "elysiet-vid-seine",
    },
    {
      id: "camarilla-trogen",
      label: "I Camarillan, som du lovade prinsen av London för länge sedan.",
      requires: "giovanni-2:lovade-mithras-lojalitet",
      text: "Mithras har varit borta i femtio år, och ingen vet var han är. Löftet gäller ändå. Justitiarien Violetta vet om det, och hon har skickat bud efter dig.",
      legacy: ["giovanni-3:sekt-camarilla", "giovanni-3:mithras-lofte"],
      arrival: "elysiet-vid-seine",
    },
    {
      id: "sabbat",
      label: "I Sabbat. Du har valt friheten från de gamla.",
      text: "Du lämnade Camarillans salonger en natt och kom aldrig tillbaka. I Sabbat har du lärt dig att en flock är en familj och att en äldste där också är ett mål. Lady Astor i London har bett dig komma.",
      legacy: ["giovanni-3:sekt-sabbat"],
      arrival: "st-katharine",
    },
    {
      id: "sabbat-klostret",
      label: "I Sabbat, sedan natten i Svarta klostret.",
      requires: "giovanni-2:gick-over-till-sabbat",
      text: "Det du lovade på klippan i Jura har du hållit. Lord Alexandre minns dig, och det gör flockarna också. Lady Astor i London har bett dig komma.",
      legacy: ["giovanni-3:sekt-sabbat", "giovanni-3:klostrets-lofte"],
      arrival: "st-katharine",
    },
  ],
};

export const DEL_II_TILL_III: Interlude = {
  id: "del-ii-till-iii",
  from: 2,
  to: 3,
  template: "viktoriansk-1848",
  era: "1848",
  years: 182,
  undeadYears: 404,
  freebies: 45,
  moveLimit: 4,
  arrival: "elysiet-vid-seine",
  title: "Ett hundra åttiotvå år",
  intro:
    "London byggdes upp igen i sten, och sedan blev det större än något du sett. En revolution i Amerika, en i Frankrike och en kejsare som gick till Moskva och tillbaka. Ångmaskiner, järnvägar och gaslyktor. Människorna som du kände har varit döda i sex generationer. Det är hösten 1848, och du är en av de gamla nu. De unga ser på dig så som du en gång såg på Grundarna.",
  questions: [
    {
      id: "aren",
      text: "Vad har du byggt under de två seklen?",
      options: [
        {
          id: "formogenhet",
          label: "En förmögenhet: banker, rederier och mark.",
          text: "Du lät räntan arbeta medan du sov. Det finns män i tre städer som förvaltar dina pengar utan att veta vem du är.",
          legacy: ["giovanni-3:byggde-formogenhet"],
          grants: [{ kind: "background", key: "resources", dots: 1 }],
        },
        {
          id: "barn",
          label: "En släkt: avkommor och deras avkommor.",
          text: "Du har gett blodet vidare, med eftertanke och utan. Några av dem tackar dig. Några väntar på att du ska bli svag.",
          legacy: ["giovanni-3:byggde-slakt"],
          grants: [{ kind: "background", key: "herd", dots: 1 }],
        },
        {
          id: "kunskap",
          label: "Kunskap: om de döda, och om Giovanni.",
          text: "Du har läst allt som skrivits om nekromantiker, och en del som inte skulle ha skrivits. Du vet mer om klanen i Venedig än de flesta av dess egna.",
          legacy: ["giovanni-3:studerade-giovanni"],
          grants: [{ kind: "ability", key: "occult", dots: 1 }],
        },
        {
          id: "inflytande",
          label: "Inflytande: hos ministrar, präster och polis.",
          text: "Du har lärt dig att det inte är kungen man ska äga, utan mannen som skriver kungens brev.",
          legacy: ["giovanni-3:byggde-inflytande"],
          grants: [{ kind: "background", key: "influence", dots: 1 }],
        },
      ],
    },
    {
      id: "andarna",
      text: "Svepningen och skorna från Japheth. Har du dem kvar?",
      options: [
        {
          id: "bar",
          label: "Du bär dem fortfarande, de nätter du vill se de döda.",
          requires: "giovanni-2:bar-svepningen",
          text: "Tyget är tunt som spindelväv nu. När du har dem på dig ser du skuggor i gatorna som ingen annan ser, och de ser dig.",
          legacy: ["giovanni-3:bar-svepningen"],
        },
        {
          id: "vaknade",
          label: "De vaknade i London 1666, och har aldrig somnat igen.",
          requires: "giovanni-2:svepningen-vaknade",
          text: "Sedan branden ser du de döda vare sig du vill eller inte. Du har lärt dig att leva med det, ungefär som man lär sig leva med en granne som aldrig sover.",
          legacy: ["giovanni-3:bar-svepningen"],
        },
        {
          id: "inget",
          label: "Nej. Du har lärt dig se de döda på andra sätt, eller inte alls.",
          text: "De döda har sina egna affärer. Du har haft nog med de levande, och med dem som är som du.",
        },
      ],
    },
    {
      id: "marianna",
      text: "Marianna. Vad var hon för dig, när London brann?",
      options: [
        {
          id: "allierad",
          label: "En bundsförvant. Hon gick genom elden med dig.",
          requires: "giovanni-2:marianna-allierad",
          text: "Du har inte sett henne sedan dess. Ibland kommer ett brev utan avsändare, med en enda rad. Det senaste kom för tio år sedan.",
          legacy: ["giovanni-3:mariannas-van"],
        },
        {
          id: "fiende",
          label: "En fiende. Ni skildes i vrede.",
          requires: "giovanni-2:marianna-fiende",
          text: "Du vet inte om hon lever. Du vet inte om du hoppas det.",
          legacy: ["giovanni-3:mariannas-fiende"],
        },
        {
          id: "ett-namn",
          label: "Ett namn, och ett ansikte du nästan glömt.",
          text: "En kvinna som Giovanni jagade i århundraden. Om hon lever är hon fortfarande jagad.",
        },
      ],
    },
    SEKTEN,
  ],
  outro:
    "I december 1847 skrev en kvinna ett brev i sitt eget blod, i en källare i Barcelona. Det har tagit ett år för brevet att hitta dig. Det är Marianna. Hon vet mer om Sargonfragmentet, skriver hon, och hon väntar i London. Det är hösten 1848, och du reser.",
};

/** Klanerna som går att börja del III i: alla tretton. */
export const VIKTORIANSK_OPEN_CLANS: readonly ClanId[] = [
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

/** En mening om varje klan 1848, så som en äldste behöver veta när hon väljer. */
export const VIKTORIANSK_CLAN_HINT: Readonly<Record<string, string>> = {
  brujah: "Revolutionernas klan: barrikaderna i Paris i juni var deras, på båda sidor.",
  gangrel: "Har lämnat både Camarillan och städerna i stora skaror, men några gamla stannar.",
  malkavian: "Läser framtiden i ångan och kolröken, och har fler profeter än någon annan klan.",
  nosferatu: "Kloakerna under London är deras, och de har fler att sälja än någon tror.",
  toreador: "Salongernas klan, med en Justitiarie i Paris och en ny konst som skrämmer de gamla.",
  tremere: "Ovälkomna i London, där Ventrue styr och deras kapellhus står ensamt.",
  ventrue: "Camarillans ryggrad, och Londons herrar i prinsens frånvaro.",
  assamite: "Följer imperierna, och har lärt sig att Europas äldste betalar bra.",
  followers_of_set: "Äger Egypten om natten, och lockar de västerländska äldste dit med gåtor.",
  giovanni: "Har legat stilla i två sekler och vuxit som en röta under ytan.",
  lasombra: "Sabbats ledare, i inbördeskrig om vad sekten ska vara.",
  ravnos: "Följer järnvägarna nu i stället för vägarna, och har aldrig varit fler.",
  tzimisce: "Sabbats andra pelare, med en skulptörs händer och en präst i varje flock.",
};

/** Namn att välja bland för en gäst i del III. */
export const VIKTORIANSK_NAMES: Readonly<Record<"kvinna" | "man", readonly string[]>> = {
  kvinna: ["Eleanor", "Clothilde", "Ottilie", "Harriet"],
  man: ["Edmund", "Augustin", "Reinhold", "Bartholomew"],
};

export const NY_I_DEL_III: Interlude = {
  id: "ny-i-del-iii",
  from: 0,
  to: 3,
  template: "viktoriansk-1848",
  era: "1848",
  years: 0,
  undeadYears: 400,
  freebies: 50,
  moveLimit: 0,
  arrival: "elysiet-vid-seine",
  title: "Nya äldste",
  intro:
    "Det är hösten 1848. Du har varit vampyr i århundraden. Du har aldrig mött Grundarna av Camarillan, aldrig sett en Kappadocier och aldrig haft skäl att bry dig om Giovanni. Det ändras i år.",
  questions: [
    {
      id: "fodd",
      text: "När förvandlades du?",
      options: [
        {
          id: "korstagen",
          label: "På korstågens tid.",
          text: "Du såg Konstantinopel innan det föll första gången. Det var länge sedan du blev förvånad över något.",
          legacy: ["giovanni-3:nya-aldste", "giovanni-3:fran-korstagen"],
          languages: ["grekiska"],
        },
        {
          id: "renassansen",
          label: "När Florens var världens mitt.",
          text: "Du förvandlades medan Medici ännu styrde, och du minns när Giovanni var en köpmanssläkt som andra.",
          legacy: ["giovanni-3:nya-aldste", "giovanni-3:fran-renassansen"],
          languages: ["italienska"],
        },
        {
          id: "reformationen",
          label: "När kyrkan sprack i två.",
          text: "Du förvandlades mitt i trosstriderna, och du har aldrig förlåtit någon av sidorna.",
          legacy: ["giovanni-3:nya-aldste", "giovanni-3:fran-reformationen"],
          languages: ["tyska"],
        },
      ],
    },
    SEKTEN,
  ],
  outro:
    "Ett brev skrivet i blod har letat efter några andra än dig i ett år. Det kom till dig av misstag, eller för att någon ville det. En kvinna som heter Marianna vet något om Sargonfragmentet och väntar i London. Det är hösten 1848, och du reser.",
};
