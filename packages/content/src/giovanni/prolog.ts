/**
 * Giovannikrönikan, del I: förberättelsen och gästerna (G4).
 *
 * Förberättelsen kalibrerar rollens klan (beslut 13 december): fyra frågor om livet innan inbjudan. Klanen med flest
 * poäng bland de öppna föreslås, och spelaren bekräftar eller byter. Konspiratören från den klanen blir hennes
 * plågoande vid middagen och, när Grundarna anfaller, hennes skapare. Svaren sätter också hennes stånd.
 *
 * Ensemblen är middagens gäster och folket på värdshuset. Alla tolv gäster ska bli fullt skrivna (beslut 13 december);
 * den vertikala skivan har tre av dem, Paul, munken och den gamla kvinnan.
 */
import type { CalibrationQuestion, ClanId } from "../../../rules-engine/src/index.ts";

/** Klanerna som går att bli i del I: de sju Camarillaklanerna (G7), som boken säger. */
export const KARPATERNA_OPEN_CLANS: readonly ClanId[] = [
  "brujah",
  "gangrel",
  "malkavian",
  "nosferatu",
  "toreador",
  "tremere",
  "ventrue",
];

export const KARPATERNA_PROLOGUE: readonly CalibrationQuestion[] = [
  {
    id: "standet",
    text: "Våren 1444. Innan budet med inbjudan kom, vem var du?",
    options: [
      {
        id: "adel",
        label: "Andra dottern eller sonen till en herre med mer namn än jord.",
        clans: { ventrue: 2, toreador: 1 },
        estate: "adel",
      },
      {
        id: "borgare",
        label: "En köpmans barn från Brassó, van att räkna och att bli räknad med.",
        clans: { ventrue: 1, tremere: 1 },
        estate: "borgare",
      },
      {
        id: "prast",
        label: "En lärd i klosterskolan, med bläck under naglarna och frågor ingen ville höra.",
        clans: { tremere: 2, malkavian: 1 },
        estate: "prast",
      },
      {
        id: "bonde",
        label: "En som har burit vapen åt andra och fått mindre tillbaka än hon gav.",
        clans: { brujah: 2, gangrel: 2 },
        estate: "bonde",
      },
    ],
  },
  {
    id: "torget",
    text: "På torget i Brassó slår en herres man en dräng med käppen för att han spillt säd. Folk tittar bort. Vad gör du?",
    options: [
      {
        id: "ingriper",
        label: "Tar käppen ur hans hand. Det får kosta vad det kostar.",
        clans: { brujah: 3 },
      },
      {
        id: "ordning",
        label: "Ingenting. En herre som inte håller ordning på sina män håller inte ordning på något.",
        clans: { ventrue: 3 },
      },
      {
        id: "minns",
        label: "Lägger hans ansikte på minnet. Det kommer en annan dag.",
        clans: { nosferatu: 3 },
      },
      { id: "betalar", label: "Ger drängen ett mynt när ingen ser.", clans: { toreador: 1, ventrue: 1 } },
    ],
  },
  {
    id: "inbjudan",
    text: "Inbjudan var förseglad med ett sigill du inte kände igen. Herren Giovanni ville ha dig vid sitt bord. Varför tog du emot den?",
    options: [
      {
        id: "makt",
        label: "Den som bjuder sådana middagar har makt, och makt går att lära sig.",
        clans: { ventrue: 2, tremere: 1 },
      },
      {
        id: "se",
        label: "Jag ville se hur de lever, de som aldrig behöver fråga vad något kostar.",
        clans: { nosferatu: 2, brujah: 1 },
      },
      {
        id: "utvald",
        label: "Den som blir utvald blir sällan tillfrågad två gånger.",
        clans: { toreador: 2, ventrue: 1 },
      },
      {
        id: "okant",
        label: "Det okända har alltid dragit mer än det kända skrämt.",
        clans: { malkavian: 2, gangrel: 2 },
      },
    ],
  },
  {
    id: "aldrig",
    text: "Det finns något du aldrig skulle ge upp, vad det än kostade. Vad?",
    options: [
      { id: "frihet", label: "Rätten att säga nej till vem som helst.", clans: { brujah: 2, gangrel: 2 } },
      { id: "namnet", label: "Mitt namn och det jag är skyldig det.", clans: { ventrue: 3 } },
      { id: "skonhet", label: "Det vackra, det enda som inte går att köpa.", clans: { toreador: 3 } },
      {
        id: "kunskap",
        label: "Det jag vet. Ingen kan ta det ifrån mig.",
        clans: { tremere: 2, nosferatu: 1, malkavian: 1 },
      },
    ],
  },
];

/** Vad klanen betyder för spelaren innan hon vet något om den, i bekräftelsen efter förberättelsen. */
export const KARPATERNA_CLAN_HINT: Partial<Record<ClanId, string>> = {
  brujah:
    "Du är någon som inte böjer sig. Vid bordet kommer någon att vilja veta om det håller när det är på riktigt.",
  ventrue:
    "Du är någon som vet att någon måste bestämma. Vid bordet kommer någon att vilja se om du är den som håller i piskan eller den som får känna den.",
  gangrel:
    "Du är någon som andas bättre under öppen himmel. Vid bordet kommer någon att vilja se hur fort du springer.",
  malkavian:
    "Du är någon som ser det andra går förbi. Vid bordet kommer någon att vilja se vad som finns bakom dina ögon.",
  nosferatu:
    "Du är någon som vet hur lite ett vackert ansikte är värt. Vid bordet kommer någon att vilja visa dig ditt eget.",
  toreador:
    "Du är någon som inte kan leva utan det vackra. Vid bordet kommer någon att vilja se vad du är beredd att betala för det.",
  tremere:
    "Du är någon som vill veta det som inte får vetas. Vid bordet kommer någon att erbjuda dig att lära, till ett pris.",
};

/** Middagens ensemble: hur medlemmarna ser ut och vad de heter. Ödet och vem rollen har sett står i databasen. */
/**
 * Middagens ensemble. De tolv andra gästerna (G7, beslut 13 december: alla fullt skrivna), och folket på värdshuset.
 * Varje gäst har ett eget skäl att ha tackat ja; det står i presentationen på värdshuset.
 */
export const MIDDAGEN_CAST: Readonly<Record<string, { name: string; desc: string }>> = {
  marianna: { name: "Marianna", desc: "en ung kvinna med resdammet kvar i håret" },
  andras: { name: "Andras", desc: "en köpman från Brassó med fett på rockslaget" },
  dorottya: { name: "Dorottya", desc: "en änka i svart som ber för sig själv" },
  benedek: { name: "Fader Benedek", desc: "en bypräst med lagade skor" },
  jakob: { name: "Jakob Grün", desc: "en saxisk guldsmed med förstoringsglas i en snodd" },
  ilona: { name: "Ilona", desc: "en vävardotter med snabb tunga" },
  mircea: { name: "Mircea", desc: "en hästhandlare från Valakiet som luktar stall" },
  boleslaw: { name: "Bolesław", desc: "en polsk riddare som har sett bättre dagar" },
  ottilie: { name: "Ottilie", desc: "en barnmorska med örter i förklädet" },
  lorenzo: { name: "Lorenzo", desc: "en glasmålare från Venedig med färg under naglarna" },
  sebestyen: { name: "Sebestyén", desc: "en ung herde, nyss vuxen, i lånade kläder" },
  hedvig: { name: "Hedvig", desc: "en färgerska med blå händer" },
  paul: { name: "Paul", desc: "en ung soldat som haltar" },
  clement: { name: "Broder Clement", desc: "en munk med vilt hår och grov kåpa" },
  synovea: { name: "Synovea", desc: "en gammal kvinna med en tiggarskål" },
};

/** De tolv andra gästerna, i den ordning Lothar läste upp dem. */
export const GUESTS: readonly string[] = [
  "marianna",
  "andras",
  "dorottya",
  "benedek",
  "jakob",
  "ilona",
  "mircea",
  "boleslaw",
  "ottilie",
  "lorenzo",
  "sebestyen",
  "hedvig",
];

export const ENSEMBLE_CAST: Readonly<
  Record<string, Readonly<Record<string, { name: string; desc: string }>>>
> = {
  middagen: MIDDAGEN_CAST,
};

/**
 * Namn att välja bland för en gäst, som inte skriver egna namn (samma regel som för Vinterhamns färdiga
 * rollpersoner). Namn som passar Karpaterna och grannländerna 1444, och som ingen av gästerna vid bordet har.
 */
export const KARPATERNA_NAMES: Readonly<Record<"kvinna" | "man", readonly string[]>> = {
  kvinna: ["Elisabeta", "Katalin", "Agnieszka", "Zsófia"],
  man: ["Matthias", "Ladislav", "Tomasz", "Gergely"],
};
