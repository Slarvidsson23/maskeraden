/**
 * Förklaringar för spelaren: vad en egenskap betyder, vad varje nivå i en disciplin låter dig göra och vad
 * värdena för Vilja och Mänsklighet säger. Ren data. Visas vid muspekaren i rollbladet, i rollskapandet och
 * där en egenskap nämns.
 *
 * "I spelet" säger vad egenskapen gör i Maskeraden just nu. Det som ännu bara finns i V20 står utan.
 */
import type { Discipline } from "./sheet.ts";

export interface TraitHelp {
  /** En mening om vad egenskapen är. */
  text: string;
  /** Vad den gör i spelet nu, om något. */
  inGame?: string;
}

export const TRAIT_HELP: Record<string, TraitHelp> = {
  // Grundegenskaper
  strength: { text: "Kroppslig kraft: lyfta, slå, bryta upp.", inGame: "Slagsmål och närstrid." },
  dexterity: { text: "Smidighet och precision: fingrar, balans, reflexer." },
  stamina: { text: "Uthållighet: tåla smärta, skada och långa nätter." },
  charisma: {
    text: "Att dra till sig människor och få dem att vilja lyssna.",
    inGame: "Presence och jakt bland folk.",
  },
  manipulation: { text: "Att få andra att göra det du vill utan att de märker hur." },
  appearance: { text: "Hur du ser ut och vad det gör med andra vid första ögonkastet." },
  perception: {
    text: "Att lägga märke till det som inte syns direkt.",
    inGame: "Iaktta, upptäcka dolda, Auspex.",
  },
  intelligence: { text: "Minne, logik och förmågan att lära.", inGame: "Studier och kunskaper." },
  wits: {
    text: "Att tänka snabbt när något händer.",
    inGame: "Mål för Dominate och Presence slår emot den.",
  },

  // Talanger
  alertness: { text: "Vaksamhet: att märka fara, ljud och rörelser i tid." },
  athletics: { text: "Springa, klättra, hoppa, simma." },
  awareness: { text: "En känsla för det övernaturliga: att något inte stämmer." },
  brawl: { text: "Slagsmål med händer, tänder och knän." },
  empathy: { text: "Att läsa av vad andra känner.", inGame: "Aurasyn och samtal med bifigurer." },
  expression: { text: "Att uttrycka sig i ord, bild eller skrift så att det fastnar." },
  intimidation: { text: "Att skrämma, öppet eller i det tysta.", inGame: "Skräckblicken." },
  leadership: { text: "Att få människor att följa dig." },
  streetwise: {
    text: "Gatans kunskap: vem som säljer, vem som vet, vart man inte går.",
    inGame: "Jakt på gatan.",
  },
  subterfuge: { text: "Att ljuga, dölja och spela en roll.", inGame: "Att hålla Maskeraden." },

  // Färdigheter
  animal_ken: { text: "Att förstå och hantera djur." },
  crafts: { text: "Att tillverka och laga saker med händerna." },
  drive: { text: "Att köra bil, båt eller annat fordon under press." },
  etiquette: {
    text: "Att veta hur man beter sig, i hovet och i finrummet.",
    inGame: "I Elysium blir allt socialt lättare med Etikett, och svårare utan.",
  },
  firearms: { text: "Skjutvapen: att träffa och att sköta dem." },
  larceny: { text: "Lås, fickor och det som inte är ditt." },
  melee: { text: "Strid med kniv, påk eller annat i handen." },
  performance: { text: "Att uppträda: musik, sång, teater.", inGame: "Vördnad (Presence)." },
  stealth: { text: "Att röra sig utan att synas eller höras." },
  survival: { text: "Att klara sig utanför staden." },

  // Kunskaper
  academics: { text: "Bildning: historia, språk, konst och litteratur." },
  computer: { text: "Datorer och nätverk." },
  finance: { text: "Pengar, bolag och hur de flyttas.", inGame: "Affärer i rutinerna." },
  investigation: {
    text: "Att hitta spår och dra slutsatser.",
    inGame: "Undersöka platser och följa ledtrådar.",
  },
  law: { text: "Lagar, polis och rättsväsende." },
  medicine: { text: "Kroppen, sjukdomar och hur man lagar den." },
  occult: { text: "Det ockulta: myter, ritualer och vad som är sant i dem." },
  politics: { text: "Makt och hur den fördelas, bland dödliga och i hovet." },
  science: { text: "Naturvetenskap." },
  technology: { text: "Elektronik, larm och maskiner." },

  // Bakgrunder
  allies: { text: "Dödliga som hjälper dig när du ber om det." },
  alternate_identity: { text: "En andra identitet med papper och historia." },
  contacts: {
    text: "Människor som vet saker och säger dem till dig.",
    inGame: "Ger kontaktpoäng varje månad, som köper upplysningar.",
  },
  domain: {
    text: "Ett område som är ditt att jaga i.",
    inGame: "Sänker svårigheten när du jagar i din egen domän.",
  },
  fame: {
    text: "Du är känd bland dödliga.",
    inGame: "Sänker svårigheten när du jagar. Fler känner igen dig.",
  },
  generation: {
    text: "Hur nära Kain ditt blod står. Varje punkt är en generation närmare.",
    inGame: "Mer blod, högre egenskaper och skydd mot Dominate från dem med svagare blod.",
  },
  herd: { text: "Dödliga du kan dricka av utan att jaga.", inGame: "Ger extra tärningar när du jagar." },
  influence: {
    text: "Makt bland dödliga: politik, polis, press eller handel.",
    inGame: "Ger inflytandepoäng varje månad i din sfär.",
  },
  mentor: { text: "En äldre som råder och skyddar dig, och som vill något tillbaka." },
  resources: {
    text: "Pengar och egendom.",
    inGame: "Bestämmer startkapital och månadsinkomst. Betalar tillhåll och domäner.",
  },
  retainers: { text: "Tjänare som är bundna till dig." },
  status: {
    text: "Din ställning i hovet.",
    inGame: "Ges och tas av hovet. Avgör vem du kan tala med och vad du får be om.",
  },

  // Dygder
  conscience: {
    text: "Samvetet: att veta vad som är rätt och känna skulden när du gör fel.",
    inGame:
      "Slås när du sviker din Mänsklighet. Avgör din start-Mänsklighet tillsammans med Självbehärskning.",
  },
  self_control: {
    text: "Självbehärskning: att hålla odjuret tillbaka när hungern eller vreden kommer.",
    inGame: "Slås för att stå emot frenzy.",
  },
  courage: {
    text: "Mod: att stå kvar inför eld, solljus och skräck.",
    inGame: "Skydd mot Skräckblicken. Avgör startvärdet för Vilja.",
  },
};

export interface DisciplineLevel {
  name: string;
  text: string;
  /** Kraften går att använda i spelet nu. */
  live?: boolean;
}

export interface DisciplineHelp {
  /** Vad disciplinen är, i en mening. */
  text: string;
  levels: [DisciplineLevel, DisciplineLevel, DisciplineLevel, DisciplineLevel, DisciplineLevel];
}

export const DISCIPLINE_HELP: Record<Discipline, DisciplineHelp> = {
  animalism: {
    text: "Makt över djuren och odjuret, både i dem och i andra.",
    levels: [
      { name: "Viska till djur", text: "Tala med ett djur genom blicken." },
      { name: "Locka", text: "Kalla på djur av ett slag i närheten." },
      { name: "Tämja odjuret", text: "Lugna eller väcka vreden i någon annan." },
      { name: "Djurets ande", text: "Låta ditt sinne gå in i ett djur." },
      { name: "Släppa odjuret", text: "Lämna ditt eget odjur till någon annan." },
    ],
  },
  auspex: {
    text: "Skärpta sinnen och synen bortom det synliga.",
    levels: [
      {
        name: "Skärpta sinnen",
        text: "Se, höra och känna mer än andra. Du ser igenom Fördunkling som är svagare än din Auspex.",
        live: true,
      },
      { name: "Aurasyn", text: "Se känslorna kring en person och ana vad hen är.", live: true },
      { name: "Andens beröring", text: "Läsa vad ett föremål har varit med om." },
      { name: "Telepati", text: "Höra någons tankar och tala i dem." },
      { name: "Själens färd", text: "Lämna kroppen och färdas som ande." },
    ],
  },
  celerity: {
    text: "Övernaturlig snabbhet. En extra tärning per punkt på Smidighet. I strid kan du betala 1 blod för en tur: då blir punkterna lika många extra handlingar i stället.",
    levels: [
      { name: "Snabbhet 1", text: "En extra tärning på Smidighet.", live: true },
      { name: "Snabbhet 2", text: "Två extra tärningar på Smidighet.", live: true },
      { name: "Snabbhet 3", text: "Tre extra tärningar på Smidighet.", live: true },
      { name: "Snabbhet 4", text: "Fyra extra tärningar på Smidighet.", live: true },
      { name: "Snabbhet 5", text: "Fem extra tärningar på Smidighet.", live: true },
    ],
  },
  dementation: {
    text: "Att sprida vansinnet till andra.",
    levels: [
      { name: "Passion", text: "Förstärka eller dämpa någons känslor." },
      { name: "Spöket i maskinen", text: "Låta det overkliga synas i skärmar och ljud." },
      { name: "Förvirring", text: "Få någon att tvivla på sina sinnen." },
      { name: "Månens röst", text: "Få någon att se det du ser." },
      { name: "Total galenskap", text: "Bryta någons förstånd för en tid." },
    ],
  },
  dominate: {
    text: "Viljan som befaller. Kräver ögonkontakt och fungerar inte på den med starkare blod.",
    levels: [
      { name: "Befallning", text: "Ett ord, högst tre, som målet lyder genast.", live: true },
      { name: "Hypnos", text: "En order med en utlösare, som målet följer senare.", live: true },
      { name: "Glömskans sinne", text: "Ta bort eller ändra ett minne." },
      { name: "Villkorning", text: "Göra någon mottaglig för dig över tid." },
      { name: "Besättelse", text: "Ta över en dödligs kropp." },
    ],
  },
  fortitude: {
    text: "Övernaturlig seghet. En extra tärning per punkt för att stå emot skada, även aggraverad. Kostar inget blod.",
    levels: [
      {
        name: "Seghet 1",
        text: "En extra tärning för att stå emot skada, även från eld och sol.",
        live: true,
      },
      { name: "Seghet 2", text: "Två extra tärningar mot skada.", live: true },
      { name: "Seghet 3", text: "Tre extra tärningar mot skada.", live: true },
      { name: "Seghet 4", text: "Fyra extra tärningar mot skada.", live: true },
      { name: "Seghet 5", text: "Fem extra tärningar mot skada.", live: true },
    ],
  },
  obfuscate: {
    text: "Att inte synas, eller synas som någon annan.",
    levels: [
      { name: "Skuggans mantel", text: "Försvinna ur blicken så länge du står still." },
      {
        name: "Osynlig närvaro",
        text: "Röra dig dold. Du kan gå in på en plats osedd och gömma dig i en scen.",
        live: true,
      },
      { name: "Tusen ansikten", text: "Synas som någon annan." },
      { name: "Försvinnandet", text: "Försvinna mitt framför någon." },
      { name: "Skymningen", text: "Dölja andra tillsammans med dig." },
    ],
  },
  potence: {
    text: "Övernaturlig styrka. En extra tärning per punkt på Styrka, även skadan i närstrid. I strid kan du betala 1 blod för en tur: då blir tärningarna säkra framgångar.",
    levels: [
      { name: "Kraft 1", text: "En extra tärning på Styrka.", live: true },
      { name: "Kraft 2", text: "Två extra tärningar på Styrka.", live: true },
      { name: "Kraft 3", text: "Tre extra tärningar på Styrka.", live: true },
      { name: "Kraft 4", text: "Fyra extra tärningar på Styrka.", live: true },
      { name: "Kraft 5", text: "Fem extra tärningar på Styrka.", live: true },
    ],
  },
  presence: {
    text: "Att dra till sig, skrämma och förhäxa.",
    levels: [
      { name: "Vördnad", text: "Alla i rummet som ser dig dras till dig.", live: true },
      { name: "Skräckblicken", text: "Visa odjuret i blicken så att någon backar eller flyr.", live: true },
      { name: "Förtrollning", text: "Få någon att vilja göra dig till lags." },
      { name: "Kallelse", text: "Kalla till dig någon du har träffat." },
      { name: "Majestät", text: "Ingen vågar höja handen mot dig." },
    ],
  },
  protean: {
    text: "Att ändra kroppen efter djuret.",
    levels: [
      { name: "Odjurets ögon", text: "Se i mörkret." },
      { name: "Klor", text: "Låta klorna växa ut." },
      { name: "Jordens famn", text: "Sjunka ner i jorden och vila där." },
      { name: "Djurets form", text: "Bli varg eller fladdermus." },
      { name: "Dimmans form", text: "Bli dimma." },
    ],
  },
  thaumaturgy: {
    text: "Blodsmagi, lärd i Tremeres chantry.",
    levels: [
      { name: "Blodets smak", text: "Läsa blodet: vem, vilken generation, hur nyss." },
      { name: "Blodets vrede", text: "Tvinga någons blod att brinna av." },
      { name: "Kraftens kärl", text: "Lagra blod i ett föremål." },
      { name: "Stjäla vitae", text: "Dra blodet ur någon på avstånd." },
      { name: "Kokande blod", text: "Koka blodet i någons ådror." },
    ],
  },
  obtenebration: {
    text: "Makt över skuggorna och mörkret självt. Lasombras disciplin.",
    levels: [
      { name: "Skuggspel", text: "Få skuggor att röra sig och växa." },
      { name: "Nattens slöja", text: "Fylla ett rum med ett mörker som släcker ljud och ljus." },
      { name: "Avgrundens armar", text: "Låta skuggorna gripa tag." },
      { name: "Svart metamorfos", text: "Bli halvt av skugga, kall och svår att träffa." },
      { name: "Skuggkropp", text: "Bli en skugga bland skuggor." },
    ],
  },
  vicissitude: {
    text: "Att forma kött och ben som lera. Tzimisces disciplin.",
    levels: [
      { name: "Föränderligt anlete", text: "Ändra sitt eget ansikte och sin röst." },
      { name: "Kött som lera", text: "Forma andras kött med händerna." },
      { name: "Ben som lera", text: "Forma ben, också till vapen." },
      { name: "Den fruktansvärda formen", text: "Bli en krigsform av ben och senor." },
      { name: "Blodets form", text: "Bli blod, och tillbaka igen." },
    ],
  },
  serpentis: {
    text: "Ormens gåvor: blicken, tungan och huden. Sets efterföljares disciplin.",
    levels: [
      { name: "Ormens öga", text: "En blick som håller den den möter stilla." },
      { name: "Ormens tunga", text: "En kluven tunga som slår som en huggorm." },
      { name: "Mumiens hud", text: "En seg, torr hud som tål det mesta." },
      { name: "Ormens form", text: "Bli en stor orm." },
      { name: "Hjärtat av mörker", text: "Ta ut sitt hjärta och gömma det." },
    ],
  },
  quietus: {
    text: "Tystnad, gift och död. Assamiternas disciplin.",
    levels: [
      { name: "Tystnaden", text: "Ingen hör det som sker nära dig." },
      { name: "Svagheten", text: "En beröring som tar kraften ur en kropp." },
      { name: "Sjukdomen", text: "En beröring som lämnar sjukdom efter sig." },
      { name: "Bagdads kyss", text: "Blod som blir gift på ett vapen." },
      { name: "Blodets gift", text: "Ditt blod bränner den som dricker det." },
    ],
  },
  chimerstry: {
    text: "Illusioner som lurar alla sinnen. Ravnos disciplin.",
    levels: [
      { name: "Irrbloss", text: "Ett litet synintryck eller ljud som inte finns." },
      { name: "Hägring", text: "En stillastående bild som verkar verklig." },
      { name: "Uppenbarelse", text: "En bild som rör sig och talar." },
      { name: "Beständighet", text: "En illusion som stannar kvar." },
      { name: "Fruktansvärd verklighet", text: "En illusion som kan skada." },
    ],
  },
  necromancy: {
    text: "Makt över de dödas andar. Giovannis disciplin, med vägar och ritualer.",
    levels: [
      { name: "De dödas röst", text: "Höra och tala med andar." },
      { name: "Kallelse", text: "Kalla en ande till sig." },
      { name: "Tvång", text: "Tvinga en ande att lyda." },
      { name: "Andens fängelse", text: "Binda en ande i ett föremål eller en kropp." },
      { name: "Uppståndelsen", text: "Låta en ande ta en kropp i besittning." },
    ],
  },
  mortis: {
    text: "Dödens och förruttnelsens gåvor. Kappadociernas disciplin.",
    levels: [
      { name: "Gravens färg", text: "Se ut som en död, eller få en död att se levande ut." },
      { name: "Dödsstelhet", text: "En beröring som stelnar en kropp." },
      { name: "Förruttnelsens beröring", text: "Låta det levande förfalla." },
      { name: "Skenbar död", text: "Ligga som död, utan att vara det." },
      { name: "Liket reser sig", text: "Låta en död kropp resa sig och lyda." },
    ],
  },
};

/** Vad nivån betyder för den som har disciplinen på `level`. */
export function disciplineLevelText(d: Discipline, level: number): string {
  const h = DISCIPLINE_HELP[d];
  if (!h || level < 1) return "";
  return h.levels
    .slice(0, Math.min(5, level))
    .map((l, i) => `${i + 1}. ${l.name}: ${l.text}${l.live ? "" : " (inte i spelet än)"}`)
    .join("\n");
}

export const WILLPOWER_HELP =
  "Vilja är din förmåga att tvinga dig själv. Spendera en punkt för en säker framgång på ett slag, eller för att stå emot det du annars inte klarar. Den fylls på en punkt per natt.";

/** Vad värdet för Vilja säger, 1–10. */
export function willpowerWord(v: number): string {
  if (v <= 2) return "Lätt att bryta. Du ger efter för det mesta.";
  if (v <= 4) return "Osäker. Du håller emot ibland.";
  if (v <= 6) return "Stadig. Du vet vad du vill.";
  if (v <= 8) return "Järnvilja. Få kan rubba dig.";
  return "Obeveklig. Nästan ingenting rubbar dig.";
}

export const HUMANITY_HELP =
  "Mänsklighet är hur mycket av människan som finns kvar i dig. Den sjunker när du gör något som din nivå fortfarande räknar som en synd, om samvetet inte håller emot. Den går aldrig att köpa tillbaka. Den som har låg Mänsklighet jagar sämre och står närmare odjuret.";

/** Vad värdet för Mänsklighet säger, och vad som skulle sänka det. V20:s syndaskala. */
export function humanityWord(v: number): { word: string; sin: string } {
  const table: Record<number, [string, string]> = {
    10: ["Helgonlik", "Själviska tankar."],
    9: ["Medkännande", "Små själviska handlingar."],
    8: ["Omtänksam", "Att skada någon, även utan avsikt."],
    7: ["Normal", "Stöld och inbrott."],
    6: ["Distanserad", "Att förstöra med avsikt."],
    5: ["Avtrubbad", "Våld i affekt."],
    4: ["Kall", "Övervägt våld."],
    3: ["Grym", "Att njuta av andras lidande."],
    2: ["Odjur", "Överlagt mord."],
    1: ["Monster", "De mest avskyvärda handlingarna."],
  };
  const [word, sin] = table[Math.max(1, Math.min(10, Math.round(v)))] ?? ["", ""];
  return { word, sin };
}

export const BLOOD_HELP =
  "Blodet i dig. Det driver discipliner, läker skador och väcker dig om kvällen. Generationen avgör hur mycket du kan bära och hur mycket du kan använda på en gång.";

/**
 * Igenkänningsögat: prickarna vid en person i scenen och i kontaktboken. Nivån stiger av möten och
 * presentationer och sjunker om ni inte ses på länge.
 */
export const RECOGNITION_HELP =
  "Prickarna visar hur väl du känner igen personen, från ett ansikte i mängden till någon du känner väl. Fler prickar ger lättare att känna igen hen i en förklädnad, och från tre prickar fler tärningar för det.";

export const RECOGNITION_LEVELS: readonly { name: string; text: string }[] = [
  { name: "Okänd", text: "Du har aldrig sett hen förut." },
  { name: "Sedd", text: "Ett ansikte du har sett. Du vet inte vad hen heter." },
  {
    name: "Sedd igen",
    text: "Ni har setts mer än en gång, eller hen har presenterat sig. Har hen gjort det vet du namnet.",
  },
  { name: "Pratat", text: "Ni har talat med varandra flera nätter. Du känner igen hen lättare." },
  { name: "Interagerat", text: "Ni har haft ett mellanhavande: en tjänst, ett avtal eller en strid." },
  { name: "Känd", text: "Du känner hen väl. Svår att lura med en förklädnad." },
];
