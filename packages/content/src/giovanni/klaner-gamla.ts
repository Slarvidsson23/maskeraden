/**
 * Klanerna i Giovannikrönikan: samma tre steg som i Vinterhamn, men skrivna för de gamla nätterna, utan Vinterhamns
 * hov och kvarter (feedbacken 13 december: "Under Klanerna säger spelet att jag är en del av en klan"). Egna
 * sammanfattningar, inga citat.
 *
 * En människa före förvandlingen ser inga klaner alls: hon vet inte att de finns. Efter förvandlingen gäller
 * clanStep som vanligt, men utan pilotens fyra klaner som "alla vet om".
 */
import type { ClanLore } from "../klaner.ts";

export const CLAN_LORE_GAMLA: readonly ClanLore[] = [
  {
    slug: "brujah",
    name: "Brujah",
    epithet: "De som brinner",
    steps: [
      "De säger att Brujah en gång var lärda, och att de fortfarande grälar som om varje fråga gällde liv och död. De slåss hellre än de väntar.",
      "Bakom ilskan finns en sorg. De talar om en stad de byggde med de levande, långt i söder och länge sedan, och om hur den föll. Blodet gör dem heta: det som tänder dem är svårt att släcka.",
      "Ni är oense med varandra före alla andra. Somliga vill ändra ordningen inifrån, andra vill riva den, och de flesta av er har velat båda. Ni lovar er själva att ingen ska råda över en annan bara för att den andra är äldre, och ni bryter löftet varje gång ni blir gamla.",
    ],
  },
  {
    slug: "gangrel",
    name: "Gangrel",
    epithet: "De som går ensamma",
    steps: [
      "Gangrel håller sig borta från städer och fester. De sover i jorden och vandrar längs vägar ingen annan tar, och djuren går undan för dem.",
      "Varje gång odjuret tar dem lämnar det ett märke: en pupill som smalnar, ett hår som inte faller av. De gamla bland dem ser mer ut som vargar än som människor, och de bryr sig inte om det.",
      "Ni lyder ingen som inte har gått vägen själv. Ni vet att de andra kallar er vilda, och ni vet att ni är de enda som minns hur natten var innan någon byggde murar i den.",
    ],
  },
  {
    slug: "malkavian",
    name: "Malkavian",
    epithet: "De som ser snett",
    steps: [
      "Varje Malkavian är galen på sitt eget sätt. Somliga skrattar på fel ställen, andra tiger i år. Det sägs att de ser saker innan de händer.",
      "Det de ser är inte alltid sant, men det är sällan fel. Den som lyssnar tålmodigt på en Malkavian hör ibland en varning; den som skrattar åt en hör den för sent.",
      "Ni vet att sprickan i er är en dörr, inte en skada. Genom den kommer det andra inte ser. Ni håller kontakt med varandra på sätt som inte kräver ord, och ni vet mer om varandra än ni borde.",
    ],
  },
  {
    slug: "nosferatu",
    name: "Nosferatu",
    epithet: "De dolda",
    steps: [
      "Nosferatu bär förbannelsen i ansiktet. Ingen av dem kan gå bland människor utan att dölja sig, och därför bor de under: i gravvalv, i kloaker, i grottor under borgarna.",
      "Den som lever i mörkret hör allt som sägs ovanför. Nosferatu säljer det de hört, och de glömmer aldrig vem som var skyldig dem vad.",
      "Ni håller ihop som ingen annan klan, för ingen annan vill ha er. Ni vet var de andras hemligheter ligger begravda, bokstavligen, och ni har lärt er att den som är ful sällan blir misstänkt för att vara farlig.",
    ],
  },
  {
    slug: "toreador",
    name: "Toreador",
    epithet: "De sköna",
    steps: [
      "Toreador älskar det vackra: en röst, en målning, ett ansikte. De samlar konstnärer omkring sig och håller fester där de levande inte vet vilka de dansar med.",
      "Skönheten kan fånga dem. En Toreador kan bli stående framför en målning en hel natt och glömma att gryningen kommer. Det de älskar vill de äga, och det de äger vill de förvandla.",
      "Ni vet att de andra kallar er ytliga, och ni låter dem göra det. Den som ingen tar på allvar ser allt, och det är ni som bestämmer vem som är någon när de odöda möts.",
    ],
  },
  {
    slug: "tremere",
    name: "Tremere",
    epithet: "Trollkarlarna",
    steps: [
      "Tremere var magiker innan de blev odöda, och de säger att de tog sin odödlighet med en ritual, inte med en kyss. De andra klanerna har inte förlåtit dem det.",
      "De lyder varandra i en sträng ordning, med lärlingar och mästare, och de binder sina egna med blod. Det sägs att de har tagit odödligheten från någon som inte ville ge den.",
      "Ni är unga bland klanerna och har inte råd att vara oense. Ni vet vad ni gjorde för att bli det ni är, och ni vet vilka som fortfarande jagar er för det.",
    ],
  },
  {
    slug: "ventrue",
    name: "Ventrue",
    epithet: "Kungarnas klan",
    steps: [
      "Ventrue anser att de är födda att styra. De umgås med furstar och biskopar, och de flesta av dem kan inte dricka vilket blod som helst.",
      "Deras ord är bindande för dem själva: en Ventrue som bryter ett löfte förlorar mer än ansiktet. Därför lovar de lite, och skriver ner det.",
      "Ni bär ansvaret för ordningen bland de odöda, och ni vet att ingen tackar er för det. Ni tål att bli hatade, men inte att bli förbisedda.",
    ],
  },
  {
    slug: "lasombra",
    name: "Lasombra",
    epithet: "Skuggornas herrar",
    steps: [
      "Lasombra syns inte i speglar, och deras skuggor rör sig när de själva står stilla. De har länge suttit nära kyrkan.",
      "De ser på de andra klanerna som tjänare som har glömt sin plats. Många av dem har tröttnat på de äldste och väntar på ett tillfälle att resa sig mot dem.",
      "Ni har aldrig böjt er för något annat än det ni själva har valt. Mörkret är inte något ni gömmer er i; det är något ni befaller.",
    ],
  },
  {
    slug: "tzimisce",
    name: "Tzimisce",
    epithet: "Formarna",
    steps: [
      "Tzimisce är gamla herrar i bergen österut. De är artiga värdar, och den som bryter mot gästrätten under deras tak förlåts aldrig.",
      "De kan forma kött och ben som lera, sitt eget och andras. Deras tjänare ser inte alltid ut som människor längre.",
      "Ni är bundna till jorden där ni föddes och sover på den. Ni vet att kroppen bara är ett första utkast, och ni ser ner på dem som inte vågar skriva om den.",
    ],
  },
  {
    slug: "assamite",
    name: "Assamiterna",
    epithet: "Domarna från bergen",
    steps: [
      "Assamiterna kommer från bergen i öster. Man säger att de tar betalt i blod för att döda åt andra odöda.",
      "De följer lagar som är äldre än de flesta klaner, och de dricker av andra vampyrer för att komma närmare sin första fader.",
      "Ni dömer, ni dödar inte. Det är skillnad, även om de andra inte ser den, och ni vet vad det kostar den som glömmer skillnaden.",
    ],
  },
  {
    slug: "followers_of_set",
    name: "Seths efterföljare",
    epithet: "Ormarna",
    steps: [
      "Seths efterföljare kommer från Egypten. De säljer det man inte borde köpa och vet vad den köpande skäms för.",
      "De dyrkar en mörk gud som de säger fortfarande lever, och de vill befria alla från de kedjor de själva valt.",
      "Ni vet att varje människa och varje vampyr har en lust hon inte vågar erkänna. Ni hjälper dem att erkänna den, och sedan äger ni dem.",
    ],
  },
  {
    slug: "ravnos",
    name: "Ravnos",
    epithet: "Vandrarna",
    steps: [
      "Ravnos reser och stannar aldrig länge. De är skickliga på att få en att se det som inte finns.",
      "Det sägs att de inte kan låta bli att lura, stjäla eller ta en risk som de kunde ha undvikit. De håller ändå sitt ord till sina egna.",
      "Ni vet att världen är ett spel av sken och att den som tror sig se klart är lättast att lura. Ni lever för att visa det.",
    ],
  },
  {
    slug: "cappadocian",
    name: "Cappadocierna",
    epithet: "Dödens lärde",
    steps: [
      "Cappadocierna studerar döden. De talar med de döda och bär sig åt som munkar, och de flesta andra klaner tycker att de är tråkiga och lite otäcka.",
      "Deras grundare har sovit i århundraden, och klanen är splittrad om vad han vill. En ung gren av klanen, köpmän från Venedig, har gjort sig rika och talar för mycket om honom.",
      "Ni vill förstå vad som finns på andra sidan. Det är inte en hobby: ni tror att den som förstår döden förstår varför ni själva inte kan dö.",
    ],
  },
  {
    slug: "giovanni",
    name: "Giovanni",
    epithet: "Familjen",
    steps: [
      "Giovanni är en familj av köpmän från Venedig. De förvandlar bara sina egna, och de talar med de döda som andra talar med tjänare.",
      "Pengarna är det man ser. Under pengarna finns en tro: att de döda är en resurs som andra slösar bort, och att familjen ska använda dem.",
      "Ni är blod av blodet, levande och döda i samma hus. Ni gifter er med varandra, ni ärver varandra, och ni vet att de andra klanerna aldrig har förstått vad en familj kan göra när den har evigheten på sig.",
    ],
  },
];

/** Klanernas tre steg i de gamla nätterna. En människa ser inga; en vampyr som vanligt, utan pilotens fyra. */
export function clanStepGammal(
  clan: ClanLore,
  ownClan: string | null,
  noted: number,
  knowsKey: boolean,
  mortal: boolean,
): 0 | 1 | 2 | 3 {
  if (mortal) return knowsKey ? 1 : 0;
  if (clan.slug === ownClan) return 3;
  if (noted >= 2 || knowsKey) return 2;
  if (noted >= 1) return 1;
  return 0;
}
