/**
 * Kataloger för rollskapandet (V20 s. 78–124), enligt regelmotorspecifikationen avsnitt Egenskaper
 * och speldesigndokumentet avsnitt Klaner. Nycklar är engelska i gemener med understreck.
 */
import type { Attribute, Discipline } from "./sheet.ts";

export const ATTRIBUTE_GROUPS = {
  physical: ["strength", "dexterity", "stamina"],
  social: ["charisma", "manipulation", "appearance"],
  mental: ["perception", "intelligence", "wits"],
} as const satisfies Record<string, readonly Attribute[]>;
export type AttributeGroup = keyof typeof ATTRIBUTE_GROUPS;

export const ABILITY_GROUPS = {
  talents: [
    "alertness",
    "athletics",
    "awareness",
    "brawl",
    "empathy",
    "expression",
    "intimidation",
    "leadership",
    "streetwise",
    "subterfuge",
  ],
  skills: [
    "animal_ken",
    "crafts",
    "drive",
    "etiquette",
    "firearms",
    "larceny",
    "melee",
    "performance",
    "stealth",
    "survival",
  ],
  knowledges: [
    "academics",
    "computer",
    "finance",
    "investigation",
    "law",
    "medicine",
    "occult",
    "politics",
    "science",
    "technology",
  ],
} as const;
export type AbilityGroup = keyof typeof ABILITY_GROUPS;
export type Ability = (typeof ABILITY_GROUPS)[AbilityGroup][number];
export const ABILITIES: readonly Ability[] = Object.values(ABILITY_GROUPS).flat();

export const BACKGROUNDS = [
  "allies",
  "alternate_identity",
  "contacts",
  "domain",
  "fame",
  "generation",
  "herd",
  "influence",
  "mentor",
  "resources",
  "retainers",
  "status",
] as const;
export type Background = (typeof BACKGROUNDS)[number];

export const VIRTUES = ["conscience", "self_control", "courage"] as const;
export type Virtue = (typeof VIRTUES)[number];

export type ClanId =
  | "brujah"
  | "nosferatu"
  | "toreador"
  | "ventrue"
  | "malkavian"
  | "tremere"
  | "gangrel"
  // Giovannikrönikan (G5): alla tretton klaner, och kappadocierna som bifigursklan.
  | "assamite"
  | "followers_of_set"
  | "giovanni"
  | "lasombra"
  | "ravnos"
  | "tzimisce"
  | "cappadocian";

export interface ClanInfo {
  id: ClanId;
  name: string;
  disciplines: readonly Discipline[];
  /** Fas då klanen blir spelbar. Piloten är fas 1. Fas 9: bara bifigurer, tills en del öppnar klanen. */
  phase: 1 | 2 | 3 | 9;
  /** Svagheten i spelets egna ord. */
  weakness: string;
  /** Hur klanen kommer in i Vinterhamn. */
  entry: string;
  /** Nosferatu: Appearance är 0 och kan inte höjas. */
  appearanceZero?: boolean;
}

export const CLANS: Record<ClanId, ClanInfo> = {
  brujah: {
    id: "brujah",
    name: "Brujah",
    disciplines: ["celerity", "potence", "presence"],
    phase: 1,
    weakness: "Svårare att hålla emot vreden. Vilja kan inte användas för att undvika frenzy.",
    entry: "Hovets opposition, nattklubben, mötesfriheten",
  },
  nosferatu: {
    id: "nosferatu",
    name: "Nosferatu",
    disciplines: ["animalism", "obfuscate", "potence"],
    phase: 1,
    weakness: "Monstruöst utseende. Utseende är 0 och kan aldrig höjas.",
    entry: "Kontaktkedjor, hemliga platser, verifiering av rykten",
    appearanceZero: true,
  },
  toreador: {
    id: "toreador",
    name: "Toreador",
    disciplines: ["auspex", "celerity", "presence"],
    phase: 1,
    weakness: "Kan fastna i skönhet och förlora handlingar.",
    entry: "Elysiums offentlighet, Harpyornas kretsar, kulturlivet",
  },
  ventrue: {
    id: "ventrue",
    name: "Ventrue",
    disciplines: ["dominate", "fortitude", "presence"],
    phase: 1,
    weakness: "Kan bara dricka från en snäv sorts dödliga.",
    entry: "Fursten, domänavtalen, handel med beskydd",
  },
  malkavian: {
    id: "malkavian",
    name: "Malkavian",
    disciplines: ["auspex", "dementation", "obfuscate"],
    phase: 2,
    weakness: "En bestående störning som inte kan botas.",
    entry: "Motsägelsefulla vittnesmål, information som kräver tolkning",
  },
  tremere: {
    id: "tremere",
    name: "Tremere",
    disciplines: ["auspex", "dominate", "thaumaturgy"],
    phase: 2,
    weakness: "Blodsband bildas snabbare.",
    entry: "En lokal chantry, intern befälskedja, ritualer",
  },
  gangrel: {
    id: "gangrel",
    name: "Gangrel",
    disciplines: ["animalism", "fortitude", "protean"],
    phase: 2,
    weakness: "Får djurdrag efter frenzy.",
    entry: "Gränsmarker, rörlighet, jakt utanför hovet",
  },
  assamite: {
    id: "assamite",
    name: "Assamiter",
    disciplines: ["celerity", "obfuscate", "quietus"],
    phase: 9,
    weakness: "Blod från andra vampyrer skadar dem i stället för att ge näring.",
    entry: "Lönnmördare från Alamut, som tar betalt i blod",
  },
  followers_of_set: {
    id: "followers_of_set",
    name: "Sets efterföljare",
    disciplines: ["obfuscate", "presence", "serpentis"],
    phase: 9,
    weakness: "Starkt ljus bränner dem mer än andra.",
    entry: "Templen i Egypten, last och beroende",
  },
  giovanni: {
    id: "giovanni",
    name: "Giovanni",
    disciplines: ["dominate", "necromancy", "potence"],
    phase: 9,
    weakness: "Deras kyss smärtar i stället för att bedöva.",
    entry: "Familjen, handelshuset i Venedig, de döda",
  },
  lasombra: {
    id: "lasombra",
    name: "Lasombra",
    disciplines: ["dominate", "obtenebration", "potence"],
    phase: 9,
    weakness: "Syns inte i speglar och kastar ingen spegelbild.",
    entry: "Kyrkan, havet och Sabbats biskopar",
  },
  ravnos: {
    id: "ravnos",
    name: "Ravnos",
    disciplines: ["animalism", "chimerstry", "fortitude"],
    phase: 9,
    weakness: "Var och en har en last de inte kan låta bli.",
    entry: "Vägarna, lägren och lögner som ser sanna ut",
  },
  tzimisce: {
    id: "tzimisce",
    name: "Tzimisce",
    disciplines: ["animalism", "auspex", "vicissitude"],
    phase: 9,
    weakness: "Måste vila med jord från sitt hemland.",
    entry: "Slott i Karpaterna, kött som formas",
  },
  cappadocian: {
    id: "cappadocian",
    name: "Kappadocier",
    disciplines: ["auspex", "fortitude", "mortis"],
    phase: 9,
    weakness: "Ser ut som lik, bleka och kalla också för vampyrer.",
    entry: "Klostren, gravarna och frågan om vad döden är",
  },
};

export function playableClans(phase: number): ClanInfo[] {
  return Object.values(CLANS).filter((c) => c.phase <= phase);
}

/** V20:s arketyper för Nature och Demeanor, med en kort förklaring på svenska. */
export const ARCHETYPES: Record<string, string> = {
  Architect: "Bygger något som ska överleva en själv.",
  Autocrat: "Vill ha kontrollen och tar den.",
  "Bon Vivant": "Lever för njutningen, nu.",
  Bravo: "Får respekt genom rädsla.",
  Caregiver: "Tar hand om andra, även när det kostar.",
  Celebrant: "Brinner för en sak eller en konst.",
  Child: "Söker trygghet och någon som bryr sig.",
  Competitor: "Allt är en tävling som ska vinnas.",
  Conformist: "Följer den som leder och trivs i ledet.",
  Conniver: "Får andra att göra jobbet.",
  Curmudgeon: "Ser felen i allt och säger det.",
  Deviant: "Bryter mot normerna för att de finns.",
  Director: "Skapar ordning i kaos.",
  Fanatic: "Lever för en enda sak.",
  Gallant: "Vill synas och bli beundrad.",
  Judge: "Väger, avgör och söker sanningen.",
  Loner: "Klarar sig bäst ensam.",
  Martyr: "Lider för andras skull, och vill att det syns.",
  Masochist: "Prövar sina gränser genom smärta.",
  Monster: "Har accepterat odjuret.",
  Pedagogue: "Vet bäst och vill lära andra.",
  Penitent: "Försöker sona något.",
  Perfectionist: "Inget är bra nog förrän det är felfritt.",
  Rebel: "Står emot den som bestämmer.",
  Rogue: "Ser efter sig själv först.",
  Survivor: "Överlever, vad som än krävs.",
  "Thrill-Seeker": "Jagar suset.",
  Traditionalist: "Det gamla sättet är det rätta.",
  Trickster: "Skämtar bort smärtan och lurar världen.",
  Visionary: "Ser det som kunde vara.",
};

/** Svenska namn på arketyperna. Nyckeln är V20-namnet, som sparas i rollbladet. */
export const ARCHETYPE_LABEL: Record<string, string> = {
  Architect: "Byggaren",
  Autocrat: "Enväldingen",
  "Bon Vivant": "Livsnjutaren",
  Bravo: "Översittaren",
  Caregiver: "Vårdaren",
  Celebrant: "Den hängivne",
  Child: "Barnet",
  Competitor: "Tävlingsmänniskan",
  Conformist: "Medlöparen",
  Conniver: "Fixaren",
  Curmudgeon: "Surpuppan",
  Deviant: "Avvikaren",
  Director: "Regissören",
  Fanatic: "Fanatikern",
  Gallant: "Charmören",
  Judge: "Domaren",
  Loner: "Ensamvargen",
  Martyr: "Martyren",
  Masochist: "Masochisten",
  Monster: "Monstret",
  Pedagogue: "Läraren",
  Penitent: "Botgöraren",
  Perfectionist: "Perfektionisten",
  Rebel: "Rebellen",
  Rogue: "Skojaren",
  Survivor: "Överlevaren",
  "Thrill-Seeker": "Spänningssökaren",
  Traditionalist: "Traditionalisten",
  Trickster: "Skämtaren",
  Visionary: "Visionären",
};

/**
 * Svenska namn på egenskaperna. V20:s engelska namn står i förklaringen vid muspekaren för den som känner
 * igen dem från regelboken (TRAIT_V20).
 */
export const TRAIT_LABEL: Record<string, string> = {
  strength: "Styrka",
  dexterity: "Smidighet",
  stamina: "Uthållighet",
  charisma: "Karisma",
  manipulation: "Manipulation",
  appearance: "Utseende",
  perception: "Uppfattning",
  intelligence: "Intelligens",
  wits: "Slagfärdighet",
  alertness: "Vaksamhet",
  athletics: "Atletik",
  awareness: "Förnimmelse",
  brawl: "Slagsmål",
  empathy: "Empati",
  expression: "Uttryck",
  intimidation: "Skrämsel",
  leadership: "Ledarskap",
  streetwise: "Gatuvett",
  subterfuge: "Förställning",
  animal_ken: "Djurkännedom",
  crafts: "Hantverk",
  drive: "Körning",
  etiquette: "Etikett",
  firearms: "Skjutvapen",
  larceny: "Stöld",
  melee: "Närstrid",
  performance: "Framträdande",
  stealth: "Smygande",
  survival: "Överlevnad",
  academics: "Bildning",
  computer: "Datorer",
  finance: "Finans",
  investigation: "Utredning",
  law: "Juridik",
  medicine: "Medicin",
  occult: "Ockultism",
  politics: "Politik",
  science: "Vetenskap",
  technology: "Teknik",
  // Förmågor som bara finns i äldre epoker (epok.ts).
  ride: "Ridning",
  archery: "Bågskytte",
  theology: "Teologi",
  linguistics: "Språk",
  allies: "Allierade",
  alternate_identity: "Falsk identitet",
  contacts: "Kontakter",
  domain: "Domän",
  fame: "Berömmelse",
  generation: "Generation",
  herd: "Hjord",
  influence: "Inflytande",
  mentor: "Mentor",
  resources: "Tillgångar",
  retainers: "Tjänare",
  status: "Status",
  conscience: "Samvete",
  self_control: "Självbehärskning",
  courage: "Mod",
  animalism: "Animalism",
  auspex: "Auspex",
  celerity: "Celerity",
  dementation: "Dementation",
  dominate: "Dominate",
  fortitude: "Fortitude",
  obfuscate: "Obfuscate",
  potence: "Potence",
  presence: "Presence",
  protean: "Protean",
  thaumaturgy: "Thaumaturgy",
  obtenebration: "Obtenebration",
  vicissitude: "Vicissitude",
  serpentis: "Serpentis",
  quietus: "Quietus",
  chimerstry: "Chimerstry",
  necromancy: "Nekromanti",
  mortis: "Mortis",
  humanity: "Mänsklighet",
  willpower: "Vilja",
  blood: "Blod",
};

/** V20:s engelska namn, för den som spelar med regelboken bredvid. */
export const TRAIT_V20: Record<string, string> = {
  strength: "Strength",
  dexterity: "Dexterity",
  stamina: "Stamina",
  charisma: "Charisma",
  manipulation: "Manipulation",
  appearance: "Appearance",
  perception: "Perception",
  intelligence: "Intelligence",
  wits: "Wits",
  alertness: "Alertness",
  athletics: "Athletics",
  awareness: "Awareness",
  brawl: "Brawl",
  empathy: "Empathy",
  expression: "Expression",
  intimidation: "Intimidation",
  leadership: "Leadership",
  streetwise: "Streetwise",
  subterfuge: "Subterfuge",
  animal_ken: "Animal Ken",
  crafts: "Crafts",
  drive: "Drive",
  etiquette: "Etiquette",
  firearms: "Firearms",
  larceny: "Larceny",
  melee: "Melee",
  performance: "Performance",
  stealth: "Stealth",
  survival: "Survival",
  academics: "Academics",
  computer: "Computer",
  finance: "Finance",
  investigation: "Investigation",
  law: "Law",
  medicine: "Medicine",
  occult: "Occult",
  politics: "Politics",
  science: "Science",
  technology: "Technology",
  ride: "Ride",
  archery: "Archery",
  theology: "Theology",
  linguistics: "Linguistics",
  allies: "Allies",
  alternate_identity: "Alternate Identity",
  contacts: "Contacts",
  domain: "Domain",
  fame: "Fame",
  generation: "Generation",
  herd: "Herd",
  influence: "Influence",
  mentor: "Mentor",
  resources: "Resources",
  retainers: "Retainers",
  status: "Status",
  conscience: "Conscience",
  self_control: "Self-Control",
  courage: "Courage",
  humanity: "Humanity",
  willpower: "Willpower",
  blood: "Blood Pool",
};
