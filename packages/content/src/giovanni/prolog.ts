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

/** Klanerna som går att bli i den vertikala skivan. G7 öppnar alla sju Camarillaklanerna. */
export const KARPATERNA_OPEN_CLANS: readonly ClanId[] = ["brujah", "ventrue"];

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
        clans: { brujah: 2, gangrel: 1 },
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
        clans: { nosferatu: 2, brujah: 1 },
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
        clans: { brujah: 2, nosferatu: 1 },
      },
      {
        id: "utvald",
        label: "Den som blir utvald blir sällan tillfrågad två gånger.",
        clans: { toreador: 2, ventrue: 1 },
      },
      {
        id: "okant",
        label: "Det okända har alltid dragit mer än det kända skrämt.",
        clans: { malkavian: 2, gangrel: 1 },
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
        clans: { tremere: 2, malkavian: 1 },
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
};

/** Middagens ensemble: hur medlemmarna ser ut och vad de heter. Ödet och vem rollen har sett står i databasen. */
export const MIDDAGEN_CAST: Readonly<Record<string, { name: string; desc: string }>> = {
  marianna: { name: "Marianna", desc: "en ung kvinna med resdammet kvar i håret" },
  paul: { name: "Paul", desc: "en ung soldat som haltar" },
  clement: { name: "Broder Clement", desc: "en munk med vilt hår och grov kåpa" },
  synovea: { name: "Synovea", desc: "en gammal kvinna med en tiggarskål" },
  andras: { name: "Andras", desc: "en köpman från Brassó med fett på rockslaget" },
  dorottya: { name: "Dorottya", desc: "en änka i svart som ber för sig själv" },
};

export const ENSEMBLE_CAST: Readonly<
  Record<string, Readonly<Record<string, { name: string; desc: string }>>>
> = {
  middagen: MIDDAGEN_CAST,
};
