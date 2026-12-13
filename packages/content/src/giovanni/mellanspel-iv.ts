/**
 * Giovannikrönikan, mellanspelet mellan del III och IV. Det går fyrtiosju år, från Egypten 1882 till våren 1929.
 * Bok IV låter spelarna börja om som Giovannis tjänare och gör de gamla till motståndare; här följer spelet i
 * stället de äldste, som den redaktionella genomgången föreslog, och Giovannis unga i Boston är de som rollen möter,
 * köper, hotar och till sist behöver. Det korta mellanspelet ger få fripoäng: fyrtio år är inte mycket för en äldste.
 *
 * Frågorna läser hur del III slutade: vem som har tavlan med Anexhexeton, och vad Marianna blev. Svaren avgör hur
 * berättelserna i Boston börjar, och sekten avgör vem rollen kallar på när Sabbat och Camarillan kommer 1999.
 *
 * Den som börjar i del IV med en ny rollperson skapar en äldste ur någon av de tolv klaner som inte är Giovanni.
 */
import type { ClanId, Interlude, InterludeQuestion } from "../../../rules-engine/src/index.ts";

/** Sekten i del IV. Den som hade en sekt i del III får hålla fast vid den; alla kan stå utanför. */
const SEKTEN: InterludeQuestion = {
  id: "sekten",
  text: "Var står du nu, när seklet har vänt?",
  options: [
    {
      id: "camarilla",
      label: "I Camarillan, fortfarande.",
      requires: "giovanni-3:sekt-camarilla",
      text: "Du har sett Camarillan överleva ett krig och en kejsare. Prinsen i Boston är galen, säger man, men han är Camarillans prins, och han har bett om äldre råd än sina riddares.",
      legacy: ["giovanni-4:sekt-camarilla"],
    },
    {
      id: "sabbat",
      label: "I Sabbat, fortfarande.",
      requires: "giovanni-3:sekt-sabbat",
      text: "Flockarna har tagit sig över havet, till New York och längs kusten. En Gangrel från staden har skrivit till dig: Boston är svagt, och det finns en kyrka i North End som behöver en ny präst.",
      legacy: ["giovanni-4:sekt-sabbat"],
    },
    {
      id: "camarilla-ny",
      label: "I Camarillan. Du har valt de gamla salongerna.",
      unless: ["giovanni-3:sekt-camarilla"],
      text: "Det tog dig ett halvt sekel att bestämma dig, och sedan bestämde du dig för det som höll. Prinsen i Boston har bett om äldre råd.",
      legacy: ["giovanni-4:sekt-camarilla"],
    },
    {
      id: "oberoende",
      label: "Utanför båda. Du har sett nog av sekter.",
      text: "Du har lärt dig att den som inte står i någon sekt inte heller blir offrad för någon. Det gör dig ensam, och det gör dig fri.",
      legacy: ["giovanni-4:sekt-oberoende"],
    },
  ],
};

export const DEL_III_TILL_IV: Interlude = {
  id: "del-iii-till-iv",
  from: 3,
  to: 4,
  template: "boston-1929",
  era: "1929",
  years: 47,
  undeadYears: 485,
  freebies: 20,
  moveLimit: 2,
  arrival: "sjukhuset",
  title: "Fyrtiosju år",
  intro:
    "Det gick fortare än något annat halvsekel. Elektriska lampor, bilar, flygmaskiner, och ett krig i Europa där människor dog i diken i miljoner. De döda talade om en storm i sin värld efter det kriget. Sedan blev det tyst igen, och spriten blev förbjuden i Amerika, vilket bara gjorde den dyrare. Det är våren 1929. Du har varit vampyr i århundraden, och världen är yngre än den har varit någon gång.",
  recall: [
    {
      legacy: "giovanni-3:valerius-foll",
      text: "Valerius föll när Sabbat kom till London. Ingen har tagit hans plats på det sätt han hade den.",
    },
    {
      legacy: "giovanni-3:vann-edmund-fri",
      text: "Edmund, slaven du vann fri i Eldhovet, kan vara en gammal man nu, eller död.",
    },
    {
      legacy: "giovanni-3:lamnade-marianna-i-buren",
      text: "Du lämnade Marianna i en bur. Hon tog sig ut själv. Det har du aldrig kunnat glömma.",
    },
    {
      legacy: "giovanni-3:marianna-krossade-tavlan",
      text: "Du såg Marianna krossa tavlan i graven. Bitarna ligger kvar i dig.",
    },
    {
      legacy: "giovanni-3:rorde-vid-claudius",
      text: "Claudius föll till damm under din hand. Ibland vaknar du med dammet i munnen.",
    },
    {
      legacy: "giovanni-3:talade-med-marianna-i-buren",
      text: "Du talade med Marianna genom gallret i Eldhovet. Det var mer än de flesta fick.",
    },
    {
      legacy: "giovanni-2:delade-vaulderien",
      text: "Sabbats skål från Svarta klostret ligger fortfarande kvar på tungan, efter två hundra år.",
    },
    {
      legacy: "giovanni-1:stannade-hos-marianna",
      text: "I trädgården 1444 stod du bredvid Marianna. Du har gjort det på andra sätt sedan dess.",
    },
  ],
  questions: [
    {
      id: "aren",
      text: "Vad gjorde du av de fyrtiosju åren?",
      options: [
        {
          id: "sov",
          label: "Du sov. Egypten tog mer av dig än du ville erkänna.",
          text: "Du låg i jorden under en kyrka i en stad du inte kommer ihåg namnet på, och när du vaknade hade människorna lärt sig flyga. Du har läst ikapp, men du har inte lärt dig tycka om det.",
          legacy: ["giovanni-4:sov-i-jorden"],
          grants: [{ kind: "willpower", dots: 1 }],
        },
        {
          id: "amerika",
          label: "Du reste till Amerika före de andra.",
          text: "New York först, sedan Boston. Du har köpt hus genom män som tror att de arbetar för en bank, och du vet vilka poliser som tar emot kuvert.",
          legacy: ["giovanni-4:kom-till-amerika-tidigt"],
          grants: [{ kind: "background", key: "influence", dots: 1 }],
        },
        {
          id: "kriget",
          label: "Du var i Europa när kriget kom.",
          text: "Du gick genom skyttegravarna om natten och såg de döda resa sig ur leran, de som inte kunde sluta slåss. Du har inte sovit riktigt sedan dess.",
          legacy: ["giovanni-4:sag-kriget"],
          grants: [{ kind: "virtue", key: "courage", dots: 1 }],
        },
        {
          id: "giovanni",
          label: "Du följde Giovanni, och skrev ner allt.",
          text: "Venedig, Neapel, Chicago. Du vet vilka hus familjen äger, vilka präster den betalar och vilka bröder i familjen som har slutat åldras.",
          legacy: ["giovanni-4:folde-giovanni"],
          grants: [{ kind: "ability", key: "investigation", dots: 1 }],
        },
      ],
    },
    {
      id: "tavlan",
      text: "Tavlan från Lasarus grav, med Anexhexeton. Var är den nu?",
      options: [
        {
          id: "hos-dig",
          label: "Hos dig, i ett valv som ingen annan vet om.",
          requires: "giovanni-3:behollt-anexhexeton",
          text: "Du har inte läst den. Du har suttit med den i knät i nätter i rad och inte läst den. Förra året försvann en av dina tjänare, och sedan dess har du undrat om valvet är så hemligt som du trodde.",
          legacy: ["giovanni-4:tavlan-hos-dig"],
        },
        {
          id: "krossad",
          label: "Krossad i graven. Men någon skrev av den först.",
          requires: "giovanni-3:krossade-anexhexeton",
          text: "Stenen är grus. Men Rosaura Rossellini hade en kopist med sig, och Giovanni glömmer aldrig något som går att skriva ner. Ett rykte säger att avskriften har lämnat Europa.",
          legacy: ["giovanni-4:tavlan-krossad"],
        },
        {
          id: "marianna-krossade",
          label: "Marianna krossade den, och du lät henne.",
          requires: "giovanni-3:marianna-krossade-tavlan",
          unless: ["giovanni-3:krossade-anexhexeton", "giovanni-3:behollt-anexhexeton"],
          text: "Hon gjorde det utan att se på dig, och sedan grät hon, för första gången du sett. Men hon vet att det finns en avskrift, och hon har jagat den sedan dess. Hennes senaste brev kom från Boston.",
          legacy: ["giovanni-4:tavlan-krossad"],
        },
        {
          id: "setiterna",
          label: "Hos Setiterna, eller hos den de sålde den till.",
          requires: "giovanni-3:gav-alexei-anexhexeton",
          unless: ["giovanni-3:behollt-anexhexeton"],
          text: "Alexei höll sitt ord i trettio år. Sedan sålde hans präster den, och köparen betalade med ett skepp. Skeppet seglade till Amerika.",
          legacy: ["giovanni-4:tavlan-hos-setiterna"],
        },
        {
          id: "vet-inte",
          label: "Du vet inte. Det var andra som tog den ur graven.",
          unless: [
            "giovanni-3:behollt-anexhexeton",
            "giovanni-3:krossade-anexhexeton",
            "giovanni-3:marianna-krossade-tavlan",
            "giovanni-3:gav-alexei-anexhexeton",
          ],
          text: "Den som har den har inte sagt det. Men Giovanni har den inte, för då hade världen redan sett annorlunda ut, och Marianna har inte slutat leta.",
          legacy: ["giovanni-4:tavlan-borta"],
        },
      ],
    },
    {
      id: "marianna",
      text: "Marianna. Vad är hon för dig nu?",
      options: [
        {
          id: "allierad",
          label: "En bundsförvant. Du tog henne ur buren i Eldhovet.",
          requires: "giovanni-3:befriade-marianna",
          text: "Hon skriver varje jul, korta brev utan avsändare. I det senaste stod det bara: Boston. Kom när du kan. Jag är trött.",
          legacy: ["giovanni-4:marianna-van"],
        },
        {
          id: "skuld",
          label: "Någon du står i skuld till.",
          requires: "giovanni-3:marianna-allierad",
          unless: ["giovanni-3:befriade-marianna"],
          text: "Hon har räddat dig fler gånger än du har räddat henne, och ni vet det båda. Hennes brev kommer sällan, och det senaste var poststämplat i Boston.",
          legacy: ["giovanni-4:marianna-skuld"],
        },
        {
          id: "lamnad",
          label: "Någon du lämnade i en bur.",
          requires: "giovanni-3:lamnade-marianna-i-buren",
          unless: ["giovanni-3:befriade-marianna", "giovanni-3:marianna-allierad"],
          text: "Hon kom ut till slut, utan din hjälp. Du har hört att hon lever och att hon är i Amerika. Du har inte hört att hon har förlåtit dig.",
          legacy: ["giovanni-4:marianna-lamnad"],
        },
        {
          id: "ett-namn",
          label: "En kvinna du har hört om, och kanske sett.",
          unless: [
            "giovanni-3:befriade-marianna",
            "giovanni-3:marianna-allierad",
            "giovanni-3:lamnade-marianna-i-buren",
          ],
          text: "En Giovanni som jagar Giovanni. Hon har varit i Boston i ett år, säger man, och familjen har börjat bygga om sin kyrka.",
        },
      ],
    },
    SEKTEN,
  ],
  outro:
    "Ett telegram väntar på dig när du kliver av tåget på South Station. Det är från en nattsköterska på Massachusetts General: en kvinna som kom in i går natt har frågat efter dig. Hon har frågat efter dig med ett namn som ingen levande har använt. Det är april 1929, och du går dit.",
};

/** Klanerna som går att börja del IV i: alla utom Giovanni, som rollen ska möta. */
export const BOSTON_OPEN_CLANS: readonly ClanId[] = [
  "brujah",
  "gangrel",
  "malkavian",
  "nosferatu",
  "toreador",
  "tremere",
  "ventrue",
  "assamite",
  "followers_of_set",
  "lasombra",
  "ravnos",
  "tzimisce",
];

/** En mening om varje klan i Boston 1929, så som en äldste behöver veta när hon väljer. */
export const BOSTON_CLAN_HINT: Readonly<Record<string, string>> = {
  brujah: "Fackföreningarnas och hamnarbetarnas klan, och de som slåss om dem.",
  gangrel: "Har lämnat städerna, men en stadsgangrel vill ha Boston åt Sabbat.",
  malkavian: "Prinsen själv är en av dem, och hans sex riddare tror att han är kung Artur.",
  nosferatu: "Under staden finns Amerikas äldsta tunnelbana, och den är deras.",
  toreador: "Jazzklubbarnas och konsthallarnas klan, med Yankeefamiljernas pengar i ryggen.",
  tremere: "Ett kapellhus i Cambridge, och de som läser i Harvards bibliotek om natten.",
  ventrue: "Bankernas och rederiernas klan, och de som ser de nya irländska pengarna med skräck.",
  assamite: "Följer pengarna till den nya världen, och tar uppdrag från alla sidor.",
  followers_of_set: "Säljer det förbjudna i ett land där det mesta är förbjudet.",
  lasombra: "Sabbats prästerskap, med ögonen på en kyrka i North End.",
  ravnos: "Följer tågen och tivolina, och vet var alla vägar slutar.",
  tzimisce: "Sabbats andra pelare, och ovälkomna i varje stad med en prins.",
};

/** Namn att välja bland för en ny äldste i del IV. */
export const BOSTON_NAMES: Readonly<Record<"kvinna" | "man", readonly string[]>> = {
  kvinna: ["Prudence", "Margarethe", "Isadora", "Constance"],
  man: ["Josiah", "Leopold", "Cornelius", "Ambrose"],
};

export const NY_I_DEL_IV: Interlude = {
  id: "ny-i-del-iv",
  from: 0,
  to: 4,
  template: "boston-1929",
  era: "1929",
  years: 0,
  undeadYears: 300,
  freebies: 50,
  moveLimit: 0,
  arrival: "sjukhuset",
  title: "Nya äldste",
  intro:
    "Det är våren 1929. Du har varit vampyr i århundraden, men aldrig sett en Kappadocier, aldrig mött Grundarna och aldrig brytt dig om Giovanni. Du har hört talas om några äldste som har jagat familjen i fem hundra år, och tyckt att det lät som ett slöseri med evigheten. Det ändras i år.",
  questions: [
    {
      id: "fodd",
      text: "När förvandlades du?",
      options: [
        {
          id: "branden",
          label: "Före branden i London.",
          text: "Du såg staden brinna, och du såg en kvinna gå genom röken som om elden inte fanns. Du har aldrig glömt hennes ansikte.",
          legacy: ["giovanni-4:nya-aldste", "giovanni-4:sag-london-brinna"],
          languages: ["engelska"],
        },
        {
          id: "revolutionen",
          label: "När Paris tog sin kung.",
          text: "Du förvandlades medan giljotinen arbetade, och du har lärt dig att varje revolution äter sina egna.",
          legacy: ["giovanni-4:nya-aldste", "giovanni-4:fran-revolutionen"],
          languages: ["franska"],
        },
        {
          id: "nya-varlden",
          label: "I den nya världen, när den var ny.",
          text: "Du förvandlades i ett nybygge vid en flod som ingen europé hade namn på. Du har sett städerna växa upp ur skogen, och du vet vad de begravde under sig.",
          legacy: ["giovanni-4:nya-aldste", "giovanni-4:fran-nya-varlden"],
          languages: ["engelska"],
        },
      ],
    },
    SEKTEN,
  ],
  outro:
    "Ett telegram väntar på dig på hotellet. Det är från en nattsköterska på Massachusetts General: en kvinna som kom in i går natt har frågat efter dig, med ett namn som du inte har burit sedan du dog. Ingen levande ska kunna det namnet. Det är april 1929, och du går dit.",
};
