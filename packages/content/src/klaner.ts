/**
 * Klanerna, så som en rollperson lär känna dem. Tre steg: det alla vid hovet vet, det man hör när man har
 * kommit nära klanen, och det klanen vet om sig själv. Egna sammanfattningar, inga citat.
 *
 * Webben får bara stegen rollen har nått, genom characters/clans:
 *   - Steg 1: pilotens fyra klaner för alla (man säger sin klan när man presenterar sig), de andra när rollen har
 *     noterat att någon hör till dem.
 *   - Steg 2: den egna klanen, eller en klan där rollen har noterat minst två personer, eller fått kunskap om den.
 *   - Steg 3: den egna klanen.
 */

export interface ClanLore {
  slug: string;
  name: string;
  epithet: string;
  steps: readonly [string, string, string];
}

export const CLAN_LORE: readonly ClanLore[] = [
  {
    slug: "brujah",
    name: "Brujah",
    epithet: "Upprorets klan",
    steps: [
      "Brujah var en gång filosofer och krigare, och de har aldrig bestämt sig för vilket de helst är. De tror på något, högt och med knytnävarna. Hovet tolererar dem för att de slåss när staden behöver det, och fruktar dem för att de inte alltid vet när de ska sluta.",
      "Det de äldre talar tyst om: Brujahs vrede är inte bara humör. Blodet gör dem snabbare att brinna och svårare att lugna. Många av dem bär en gammal sorg över en stad som de säger att de en gång byggde och förlorade. I Vinterhamn håller de till där människor arbetar, i hamnen och i kvarteren runt den, och Sista Skiftet är fullt av dem.",
      "Det klanen vet om sig själv: ni är splittrade mellan de som vill förändra hovet inifrån och de som vill riva det, och de flesta av er har varit båda. Era äldre har ofta sålt det de en gång stod för, och de unga vet det. Det som håller ihop er är inte en tanke utan en känsla: att ingen ska få bestämma över en annan bara för att hen är äldre.",
    ],
  },
  {
    slug: "nosferatu",
    name: "Nosferatu",
    epithet: "De dolda",
    steps: [
      "Nosferatu bär sin förbannelse i ansiktet. Ingen av dem kan gå bland människor som de är, och därför lever de under staden, i tunnlar och avlopp. De vet saker. Den som behöver veta något går till dem, och betalar.",
      "Det man hör: de säljer bara det som är sant, utom när de vill förstöra köparen. De har ett nät som når varje kvarter, och de delar det med varandra som ingen annan klan delar något. De är också rädda för något i mörkret under staden som de inte gärna talar om. I Vinterhamn har de gångarna under Gamla stan och hamnmagasinen.",
      "Det klanen vet om sig själv: ni är de enda som inte kan låtsas vara människor, och därför är ni de som minns bäst hur det var. Informationen är inte er handelsvara, den är ert skydd. Den som förråder en av er förråder alla, och straffet kommer långsamt, men det kommer.",
    ],
  },
  {
    slug: "toreador",
    name: "Toreador",
    epithet: "De sköna",
    steps: [
      "Toreador älskar det vackra: konst, musik, människor. De är hovets värdar och dess smakdomare. Den som vill bli någon i Elysium behöver att en Toreador har lagt märke till en, helst med gillande.",
      "Det man hör: deras kärlek till skönhet kan hålla dem kvar nära människorna, men den kan också fastna. En Toreador kan bli stående framför något vackert tills natten är slut. De måste ha pengar för att hålla salonger, men får inte synas vilja ha dem. I Vinterhamn styr de över klubbarna, galleriet och det mesta av det som händer i trapphallen.",
      "Det klanen vet om sig själv: ni är splittrade mellan de som skapar och de som bara samlar, och det är en avgrund mellan dem som ingen utomstående ser. Ert inflytande är större än någon annan klans, men ni hatar varandra för mycket för att använda det tillsammans. Det andra fruktar mest är den natt ni skulle bestämma er för det.",
    ],
  },
  {
    slug: "ventrue",
    name: "Ventrue",
    epithet: "Kungarnas klan",
    steps: [
      "Ventrue anser att de är födda att styra, och oftast är det de som gör det. De bär Camarillan på sina axlar och låter alla veta det. Många furstar är Ventrue, och de som inte är det har en Ventrue som håller räkningen.",
      "Det man hör: deras blod är kräset. Var och en av dem kan bara dricka från en viss sorts människa, och de håller det hemligt, för den som vet vad en Ventrue äter vet var hen kan svältas. De mäter makt i pengar och ägande, och är bittra över att resten av hovet inte gör det. I Vinterhamn finns de i bankerna, i stadshuset och i Hamnbolagets styrelse.",
      "Det klanen vet om sig själv: ert ansvar är verkligt, och ni bär det också när ingen tackar er. Men en Ventrue som slutar ta hand om dem under sig är bara en tyrann, och tyranner faller. Den som förlorar sin ställning bland er förlorar allt; det finns ingen plats för en Ventrue som inte styr något.",
    ],
  },
  {
    slug: "gangrel",
    name: "Gangrel",
    epithet: "De vilda",
    steps: [
      "Gangrel håller sig utanför städerna och utanför hovens spel. De går där vägarna tar slut och är mer hemma bland djur än bland människor. När de kommer till hovet är det för att något har hänt.",
      "Det man hör: varje gång odjuret tar över lämnar det något kvar i dem, ett drag av djur som inte går bort. De är svåra att döda och svåra att hålla kvar. De har sina egna överenskommelser med det som lever i skogarna, och de håller dem.",
      "Det klanen vet om sig själv: hovet behöver er mer än ni behöver hovet, och det vet ni båda. Er frihet har ett pris: ingen kommer när ni ropar. Ni har lärt er att inte ropa.",
    ],
  },
  {
    slug: "malkavian",
    name: "Malkavian",
    epithet: "De galna",
    steps: [
      "Malkavianerna är galna. Var och en på sitt sätt, och ibland på sätt som ingen förstår förrän långt efteråt. Hovet behandlar dem som ett skämt, och ett hot.",
      "Det man hör: deras galenskap ser ibland saker som andra inte ser. De talar med varandra på sätt ingen annan kan lyssna till, och det som en av dem vet tycks ibland alla veta. Den som gör affärer med en Malkavian får vad hen förtjänar.",
      "Det klanen vet om sig själv: det andra kallar galenskap är en sanning som inte får plats i deras världsbild. Ni bär den åt dem. Det gör ont, och det är er sak.",
    ],
  },
  {
    slug: "tremere",
    name: "Tremere",
    epithet: "Trollkarlarna",
    steps: [
      "Tremere är trollkarlar som köpte evigt liv med blod. De har ett eget hierarkiskt system inom klanen, sina kapell och sina hemligheter. Hovet behöver deras magi och litar inte på den.",
      "Det man hör: varje Tremere har druckit av klanens äldre, och är bunden av det. De lyder uppåt, utan undantag. De har byggt saker åt furstar som ingen annan kan bygga, och de räknar med att få tillbaka det.",
      "Det klanen vet om sig själv: ni är yngst av klanerna, och alla andra minns hur ni blev till. Därför måste ni vara bäst. Lojaliteten mot kapellet går före allt annat, också före den egna viljan, och det är både ert vapen och er fälla.",
    ],
  },
];

export const PILOT_CLANS = ["brujah", "nosferatu", "toreador", "ventrue"] as const;

/** Hur långt en roll har kommit i att känna en klan. `noted` är antalet personer hon har noterat i klanen. */
export function clanStep(
  clan: ClanLore,
  ownClan: string | null,
  noted: number,
  knowsKey: boolean,
): 0 | 1 | 2 | 3 {
  if (clan.slug === ownClan) return 3;
  if (noted >= 2 || knowsKey) return 2;
  if (noted >= 1 || (PILOT_CLANS as readonly string[]).includes(clan.slug)) return 1;
  return 0;
}
