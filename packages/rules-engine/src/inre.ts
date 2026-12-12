/**
 * Det inre livet (Björns underlag 12 december): hungern som en skala från mättnad till kris, de inre rösterna i en
 * ordning i stället för en lott, och efterreaktionen när rollen har skadat någon, också när samvetet inte prövas.
 *
 * Rösterna väljs i underlagets ordning: först en akut risk att förlora kontrollen, sedan ett löfte, relationen till
 * människan i scenen, ett minne som återkommer, rollens natur och bakgrund, hennes förmågor, klanen och sist en allmän
 * kommentar. En scen kan skriva egna rader i varje lager (`inner` på noden); de går före spelets egna i samma lager.
 * Inget här lagras som tal: allt räknas fram ur rollens läge.
 */
import { generationLimits } from "./generation.ts";
import { innerVoice as generalVoice } from "./roster.ts";
import { personalize } from "./manniskan.ts";
import { CONVICTIONS } from "./overtygelser.ts";
import { isHungry, meets, type Condition, type StoryContext } from "./story.ts";

/* ---------------------------------------------------------------------------------------------------------------
 * Hungern
 * ------------------------------------------------------------------------------------------------------------- */

export interface HungerStage {
  /** 10 är mätt, 0 är kris. */
  level: number;
  name: string;
  /** Vad hungern gör med upplevelsen, för den som vill läsa mer. */
  does: string;
  /** Hungerns röst på den här nivån. */
  lines: readonly string[];
}

export const HUNGER_STAGES: readonly HungerStage[] = [
  {
    level: 0,
    name: "kris",
    does: "Överlevnaden tar över. Varje människa nära dig är en risk.",
    lines: ["Det finns inget annat nu. Bara det som slår under huden.", "Någon. Vem som helst. Nu."],
  },
  {
    level: 1,
    name: "svält",
    does: "Du kämpar om kontrollen så fort någon kommer nära.",
    lines: [
      "Du har slutat höra vad folk säger. Du hör bara var de är.",
      "Det gör ont att vänta. Det gör ont att inte.",
    ],
  },
  {
    level: 2,
    name: "desperation",
    does: "Människorna börjar försvinna bakom behovet.",
    lines: [
      "Du minns inte vad människan framför dig heter. Du vet var pulsen slår.",
      "Ingen skulle sakna lite. Ingen skulle märka.",
    ],
  },
  {
    level: 3,
    name: "stark hunger",
    does: "Odjurets förslag blir konkreta, och vissa ögonblick kräver självbehärskning.",
    lines: ["Du hör pulsen innan du hör orden.", "Allt luktar järn i kväll."],
  },
  {
    level: 4,
    name: "rastlöshet",
    does: "Tålamodet är kortare och frestelserna närmare.",
    lines: [
      "Du har sett på klockan tre gånger. Det är inte tiden du väntar på.",
      "Allt tar för lång tid i kväll.",
    ],
  },
  {
    level: 5,
    name: "påträngande hunger",
    does: "Kroppen märker värme, närhet och rädsla.",
    lines: [
      "Någon står för nära. Du märker det innan du ser vem.",
      "Det är varmt här inne. Varmt på fel sätt.",
    ],
  },
  {
    level: 6,
    name: "längtan",
    does: "Det är svårare att hålla uppmärksamheten i ett samtal.",
    lines: ["Du tappar tråden mitt i en mening och får leta efter den.", "Du har läst samma rad två gånger."],
  },
  {
    level: 7,
    name: "medveten hunger",
    does: "Du börjar, utan att vilja, värdera människor som möjliga byten.",
    lines: [
      "Du sorterar rummet utan att ha bett om det: vem är ensam, vem går hem sent.",
      "Någon här sover dåligt. Du vet inte hur du vet det.",
    ],
  },
  {
    level: 8,
    name: "antydan",
    does: "En doft, en hals eller en puls fångar uppmärksamheten.",
    lines: ["En hals i ögonvrån. Du ser bort.", "Det luktar regn och, under det, något annat."],
  },
  {
    level: 9,
    name: "eftersmak",
    does: "Minnet av den senaste måltiden dröjer kvar.",
    lines: [
      "Du har fortfarande smaken kvar, och du vet vems den är.",
      "Det är tyst i dig. Det brukar inte vara det.",
    ],
  },
  {
    level: 10,
    name: "mättnad",
    does: "Världen blir större igen, för en stund.",
    lines: [
      "Du märker ljuset i fönstren igen. Du hade glömt att det fanns.",
      "För en stund är du nästan lugn.",
    ],
  },
];

/** Hungerns nivå 0–10: en andel av blodpoolen, så att den gäller för alla generationer. */
export function hungerLevel(blood: number, bloodMax: number): number {
  if (bloodMax <= 0) return 0;
  return Math.max(0, Math.min(10, Math.round((blood / bloodMax) * 10)));
}

export function hungerStage(blood: number, bloodMax: number): HungerStage {
  return HUNGER_STAGES[hungerLevel(blood, bloodMax)]!;
}

/** Blodpoolens storlek för rollen. */
export function bloodMaxOf(ctx: StoryContext): number {
  return generationLimits(ctx.sheet.tempGeneration ?? ctx.sheet.generation ?? 13).maxBlood;
}

/** Hungern för rollen just nu. */
export function hungerOf(ctx: StoryContext): HungerStage {
  return hungerStage(ctx.sheet.bloodCur, bloodMaxOf(ctx));
}

/* ---------------------------------------------------------------------------------------------------------------
 * Rösterna
 * ------------------------------------------------------------------------------------------------------------- */

/** Lagren i underlagets ordning. Det första som har något att säga tar ordet. */
export const INNER_TIERS = [
  "kontroll",
  "lofte",
  "relation",
  "minne",
  "person",
  "formaga",
  "klan",
  "allmant",
] as const;
export type InnerTier = (typeof INNER_TIERS)[number];

/** En rad som en scen skriver för en viss roll. `{band}` blir bandets namn. */
export interface InnerLine {
  /** Röstens namn som det står i scenen: Hungern, Minnet, Medicin, Samvetet … */
  voice: string;
  tier: InnerTier;
  when?: readonly Condition[];
  text: string;
}

export interface InnerVoiceLine {
  id: string;
  name: string;
  line: string;
  tier: InnerTier;
}

/** Rösterna som drar mot blodet. Står en av dem först kan en röst från andra sidan svara. */
const HUNGER_SIDE = new Set(["Hungern", "Odjuret"]);

/** Naturen: vad som ger mening, och hur Odjuret förvränger det. Nyckeln är V20-namnet. */
export const NATURE_INNER: Readonly<Record<string, { meaning: string; beast: string }>> = {
  Caregiver: {
    meaning: "Någon här behöver hjälp. Du ser det innan de själva gör det.",
    beast: "Om de behövde dig lite mer skulle de aldrig gå.",
  },
  Martyr: {
    meaning: "Du kan bära det här också. Det är det du är bra på.",
    beast: "Du har gett så mycket. Nu är det din tur att ta.",
  },
  Perfectionist: {
    meaning: "Det finns ett rätt sätt att göra det här. Du ser det tydligt.",
    beast: "Ta bort allt som kan gå fel. Börja med dem.",
  },
  Survivor: {
    meaning: "Du har klarat värre. Du vet var dörrarna är.",
    beast: "Det är du eller de. Det har alltid varit så.",
  },
  Visionary: {
    meaning: "Det här kunde bli något annat. Du ser hur.",
    beast: "Det som kommer sedan gör det här värt det.",
  },
  Judge: {
    meaning: "Någon har gjort fel här. Du vill veta vem.",
    beast: "Du är den enda som ser klart. Döm, då.",
  },
  Gallant: {
    meaning: "De ser på dig. Det har de alltid gjort.",
    beast: "Om de älskar dig spelar det ingen roll varför.",
  },
  Autocrat: {
    meaning: "Någon måste ta ansvar. Det har alltid varit du.",
    beast: "De behöver någon som bestämmer åt dem.",
  },
  Rebel: {
    meaning: "Ingen har frågat om lov. Varför skulle du?",
    beast: "Riv det. Också det som fungerar.",
  },
  Director: {
    meaning: "Rummet behöver ordning. Du vet var var och en ska stå.",
    beast: "Den som inte lyder står i vägen.",
  },
  Loner: {
    meaning: "Du klarar dig. Du har alltid klarat dig.",
    beast: "Du behövde dem aldrig. Du behöver dem ännu mindre nu.",
  },
  Penitent: {
    meaning: "Det finns något att sona. Det finns alltid något.",
    beast: "Du är redan förlorad. Då kan du lika gärna.",
  },
  Conniver: {
    meaning: "Alla vill något. Ta reda på vad, så har du dem.",
    beast: "Människor är verktyg som pratar.",
  },
  Traditionalist: {
    meaning: "Det finns ett sätt man gör saker på. Det har hållit länge.",
    beast: "Det gamla sättet tog vad det behövde. Varför inte du?",
  },
  "Bon Vivant": {
    meaning: "Natten är lång och full av saker att smaka.",
    beast: "Varför nöja sig med lite? Det finns mer.",
  },
  Bravo: {
    meaning: "De ser upp när du kommer in. Det är som det ska vara.",
    beast: "Låt dem aldrig skratta åt dig igen.",
  },
};

/** Det liv som fanns innan, efter konceptet. Minnet talar med dem, lugnt eller hungrigt. */
export const CONCEPT_MEMORY: Readonly<Record<string, { calm: string; hungry: string }>> = {
  hamnarbetaren: {
    calm: "Du minns hytten i kranen klockan fyra, termosen och hur hamnen såg ut uppifrån.",
    hungry: "Du minns hur tunga kropparna var när någon föll på kajen. Hur varma.",
  },
  konststaderskan: {
    calm: "Du minns salarna efter stängning, när tavlorna bara var dina.",
    hungry: "Det fanns en målning med en hals som du alltid städade lite längre vid. Nu vet du varför.",
  },
  lakarstudenten: {
    calm: "Du brukade väcka patienterna innan du rörde vid dem.",
    hungry:
      "Du vet precis hur mycket blod en människa kan förlora. Det är därför du vet att du kan ta lite till.",
  },
  polisen: {
    calm: "Du minns när du trodde att reglerna fanns för att skydda någon.",
    hungry:
      "Du vet hur man får någon att följa med utan att någon annan märker det. Du lärde dig det på jobbet.",
  },
  influencern: {
    calm: "Du minns hur det kändes när någon skrev att de saknade dig.",
    hungry: "Tvåhundratusen människor som vill komma nära. Du kunde välja vem som helst.",
  },
  arvtagaren: {
    calm: "Du minns middagarna i huset vid vattnet, där ingen fick säga det som alla visste.",
    hungry: "Familjen har alltid tagit det den behövde. Du är bara ärligare om det.",
  },
  sjukskoterskan: {
    calm: "Du minns hur man håller en hand i en korridor klockan fyra, utan att säga något.",
    hungry: "Du har tagit prover på hundratals armar. Du hittar venen utan att leta.",
  },
  journalisten: {
    calm: "Du minns lukten av tryckeriet och första gången någon ringde och sa: det där var sant.",
    hungry: "Alla har en hemlighet och en adress. Du brukade bara vilja ha hemligheten.",
  },
};

/** Förmågorna som ändrar vad hungern lägger märke till. Var och en kräver två prickar. */
export const SKILL_INNER: Readonly<Record<string, { name: string; hungry: string; calm: string }>> = {
  medicine: {
    name: "Medicin",
    hungry: "Du ser blodkärlen på handleden och vet vad de rymmer.",
    calm: "Andningen, färgen kring ögonen: du skulle ha skrivit det i journalen.",
  },
  empathy: {
    name: "Empati",
    hungry: "Du märker att någon här är rädd. Rädsla gör det lättare. Du vet det.",
    calm: "Någon här säger att det går bra. Händerna säger något annat.",
  },
  streetwise: {
    name: "Gatuvett",
    hungry: "Du ser vem som är ensam, vem som inte kommer att anmäla något, vem ingen letar efter.",
    calm: "Du ser vem som behöver ett ställe att sova i natt.",
  },
  etiquette: {
    name: "Etikett",
    hungry: "Hovet ler. Du vet vad varje leende kostar, och vem som betalar.",
    calm: "Ett ord för mycket och en hälsning för lite. Någon har just blivit förödmjukad.",
  },
  finance: {
    name: "Finans",
    hungry: "Du ser vem som är skyldig vem, och vem som inte har råd att säga nej.",
    calm: "Bakom varje siffra står någon som går hem sent.",
  },
  alertness: {
    name: "Vaksamhet",
    hungry: "Du hör tre hjärtan i rummet. Ett slår fortare än de andra.",
    calm: "Någon har flyttat sig sedan du kom in. Du vet inte varför än.",
  },
  investigation: {
    name: "Utredning",
    hungry: "Du märker var din egen berättelse om i natt inte går ihop.",
    calm: "Något här stämmer inte. Du ser det innan du kan säga vad.",
  },
  occult: {
    name: "Ockultism",
    hungry: "Det du känner nu har ett namn i de gamla böckerna. Det står inte vad man gör åt det.",
    calm: "Blodet minns. Du vet inte längre om det är en bild.",
  },
};

const CLAN_INNER: Readonly<Record<string, { hungry: string; calm: string }>> = {
  brujah: { hungry: "Du kan få slut på det här nu.", calm: "Vreden är ärlig. Frågan är vad du gör med den." },
  ventrue: {
    hungry: "De behöver någon som bestämmer åt dem.",
    calm: "Ordning är en form av omsorg. Det tror du fortfarande.",
  },
  toreador: {
    hungry: "Behåll det som det är. För alltid.",
    calm: "Det finns något vackert här, om du ser efter.",
  },
  nosferatu: {
    hungry: "Du kan se hela deras liv utan att de behöver se dig.",
    calm: "Den som vet mest behöver aldrig synas.",
  },
  tremere: {
    hungry: "Du behöver bara förstå hur det fungerar.",
    calm: "Varje tjänst är ett band. Räkna dem.",
  },
  gangrel: {
    hungry: "Du klarade dig bättre innan du behövde dem.",
    calm: "Staden är en bur. Kom ihåg vägen ut.",
  },
  malkavian: {
    hungry: "De berättar aldrig hela sanningen för dig.",
    calm: "Det finns ett mönster här. Du ser det, ingen annan.",
  },
};

/** En beskrivning skrivs med liten bokstav mitt i en mening, ett namn inte. */
function lowerName(s: string): string {
  const [first, second] = s.split(" ");
  return second && second[0] === second[0]!.toLowerCase() ? first![0]!.toLowerCase() + s.slice(1) : s;
}

/**
 * Odjuret lär känna rollen (underlaget, avsnitt 4): det föreslår mer av det hon brukar göra, och med tiden låter det
 * som hon själv. Tre steg efter hur många gånger: något inom dig, du själv, och till sist ditt eget förnuft.
 */
const BEAST_HABITS: readonly { deeds: readonly string[]; lines: readonly [string, string, string] }[] = [
  {
    deeds: ["pressade"],
    lines: [
      "Du vill inte pressa honom. Något inom dig vill.",
      "Du behöver få honom att förstå vad som händer om han vägrar.",
      "Det hade varit oansvarigt att inte använda det du vet.",
    ],
  },
  {
    deeds: ["jagade-bland-utsatta"],
    lines: [
      "Den som ingen letar efter är lättast. Du vet att det inte är rätt. Något inom dig vet att det är sant.",
      "Ingen kommer att sakna lite. Ingen saknade det förra gången.",
      "De har det redan svårt. Det du tar märks mindre hos dem.",
    ],
  },
  {
    deeds: ["skadade-manniska", "sog-ut"],
    lines: [
      "Du vill inte göra någon illa. Något inom dig vill.",
      "Det går över. Det gick över förra gången.",
      "Det hade varit oansvarigt att låta hungern växa till något värre.",
    ],
  },
  {
    deeds: ["offrade-tjanare", "lade-skulden"],
    lines: [
      "Någon annan kan bära det. Något inom dig har redan valt vem.",
      "Det är vad de är till för. Du har sett det fungera.",
      "Det hade varit oansvarigt att ta skulden själv när någon annan kan.",
    ],
  },
  {
    deeds: ["betalade-tjanst"],
    lines: [
      "Allt har ett pris. Något inom dig har redan börjat räkna.",
      "Han har ett pris. Ta reda på det.",
      "Det är rättvist. Du betalar, han gör.",
    ],
  },
  {
    deeds: ["uteblev"],
    lines: [
      "Du kan gå nu. Något inom dig har redan gått.",
      "Det är klokt att gå innan det blir värre.",
      "Det hade varit oansvarigt att stanna och göra det värre för alla.",
    ],
  },
];

export function learnedBeast(ctx: Pick<StoryContext, "deedCounts">): string | null {
  const counts = ctx.deedCounts ?? {};
  let best: { n: number; lines: readonly [string, string, string] } | null = null;
  for (const h of BEAST_HABITS) {
    const n = h.deeds.reduce((sum, d) => sum + (counts[d] ?? 0), 0);
    if (n >= 2 && (!best || n > best.n)) best = { n, lines: h.lines };
  }
  if (!best) return null;
  return best.lines[best.n >= 7 ? 2 : best.n >= 4 ? 1 : 0];
}

/** Svaren på frågan Vad är det som dröjer sig kvar? (reflektionen), och hur självbilden ekar när det händer igen. */
export const REFLECTION_KEYS = ["blicken", "kontroll", "kanslan", "kunde-varit-varre", "ingenting"] as const;
const REFLECTION_ECHO: Readonly<Record<string, string>> = {
  blicken: "Du sa att det var blicken som dröjde kvar. Du ser den igen nu.",
  kontroll: "Du sa att du måste lära dig kontrollera det här. Det var inte länge sedan.",
  kanslan: "Du sa att det var hur bra det kändes som du inte stod ut med. Det kändes bra nu också.",
  "kunde-varit-varre": "Du sa att det kunde ha gått värre. Du säger det igen.",
  ingenting: "Du sa att det inte dröjde kvar något. Du märker att du säger det oftare.",
};

/** En liten, stabil hash, så att samma scen ger samma röst. */
function hash(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

interface Candidate {
  id: string;
  name: string;
  line: string;
  tier: InnerTier;
  authored: boolean;
}

/** Allt som har något att säga, i alla lager. */
export function innerCandidates(
  ctx: StoryContext,
  node?: { inner?: readonly InnerLine[] } | null,
  opts?: { place?: string | null },
): Candidate[] {
  const out: Candidate[] = [];
  const level = hungerOf(ctx).level;
  const hungry = isHungry(ctx);
  const human = ctx.sheet.humanity;
  // Scenens egna rader går före spelets egna i samma lager.
  for (const l of node?.inner ?? [])
    if ((l.when ?? []).every((w) => meets(ctx, w)))
      out.push({
        id: `scen:${l.voice}`,
        name: l.voice,
        line: personalize(l.text, ctx.tie),
        tier: l.tier,
        authored: true,
      });
  // 1. Kontrollen: vid desperation och nedåt talar hungern först.
  if (level <= 2) {
    const s = HUNGER_STAGES[level]!;
    for (const line of s.lines)
      out.push({ id: "hungern", name: "Hungern", line, tier: "kontroll", authored: false });
  }
  // 2. Det rollen tror på: en övertygelse som sviktar talar före allt utom kontrollen.
  for (const c of ctx.convictions ?? []) {
    const info = CONVICTIONS[c.key];
    if (!info || c.state !== "sviktar") continue;
    out.push({
      id: `overtygelse:${c.key}`,
      name: "Samvetet",
      line: `Du sa en gång: ”${personalize(info.text, ctx.tie)}” Säger du det fortfarande?`,
      tier: "lofte",
      authored: false,
    });
  }
  // 4. Det som kommer tillbaka: den rollen skadade de senaste nätterna, starkast på samma plats.
  const harm = (ctx.traces ?? []).find((t) => t.kind === "skada" && t.nightsAgo <= 3);
  if (harm) {
    const here = opts?.place && harm.place === opts.place;
    out.push({
      id: "minnet:skada",
      name: "Minnet",
      line: here
        ? `Du var här förut. Det var här det hände med ${lowerName(harm.person)}.`
        : harm.nightsAgo === 0
          ? `Du tänker fortfarande på ${lowerName(harm.person)}.`
          : `Det är ${harm.nightsAgo === 1 ? "en natt" : `${harm.nightsAgo} nätter`} sedan ${lowerName(harm.person)}. Det känns kortare.`,
      tier: here ? "relation" : "minne",
      authored: false,
    });
  }
  // Självbilden mot det rollen gör: den som sa att hon måste lära sig kontrollera det och fortsätter.
  const reflected = REFLECTION_KEYS.find((k) => (ctx.insights ?? []).includes(`reflektion.${k}`));
  if (reflected && harm && REFLECTION_ECHO[reflected])
    out.push({
      id: "samvetet:sjalvbild",
      name: "Samvetet",
      line: REFLECTION_ECHO[reflected]!,
      tier: "lofte",
      authored: false,
    });
  // 3. Bandet, när det är hotat eller oroligt.
  if (ctx.tie && (ctx.tie.state === "hotat" || ctx.tie.state === "oroligt"))
    out.push({
      id: "oron",
      name: "Oron",
      line:
        ctx.tie.state === "hotat"
          ? `Vet de var ${ctx.tie.name} bor?`
          : `${ctx.tie.name} har inte hört av sig. Det brukar hen göra.`,
      tier: "relation",
      authored: false,
    });
  // 5. Odjuret lär sig av det rollen brukar göra, och talar till slut med hennes egen röst.
  const beastLine = learnedBeast(ctx);
  if (beastLine && (hungry || human <= 6))
    out.push({ id: "odjuret:vana", name: "Odjuret", line: beastLine, tier: "person", authored: false });
  // 5. Naturen och livet innan.
  const nature = ctx.nature ? NATURE_INNER[ctx.nature] : undefined;
  if (nature) {
    const beast = hungry || human <= 5;
    out.push({
      id: beast ? "odjuret" : "naturen",
      name: beast ? "Odjuret" : "Du",
      line: beast ? nature.beast : nature.meaning,
      tier: "person",
      authored: false,
    });
  }
  const memory = ctx.concept ? CONCEPT_MEMORY[ctx.concept] : undefined;
  if (memory && human >= 4)
    out.push({
      id: "minnet",
      name: "Minnet",
      line: hungry ? memory.hungry : memory.calm,
      tier: "person",
      authored: false,
    });
  // 6. Förmågorna: vad hungern, eller blicken, lägger märke till.
  for (const [key, s] of Object.entries(SKILL_INNER))
    if ((ctx.sheet.abilities[key] ?? 0) >= 2) {
      const line =
        key === "empathy" && !hungry && human <= 4
          ? "Människan framför dig är rädd för att göra dig besviken. Det förenklar saken."
          : hungry
            ? s.hungry
            : s.calm;
      out.push({ id: `formaga:${key}`, name: s.name, line, tier: "formaga", authored: false });
    }
  // 7. Klanen.
  const clan = CLAN_INNER[ctx.clan];
  if (clan)
    out.push({
      id: "klanen",
      name: "Klanen",
      line: hungry ? clan.hungry : clan.calm,
      tier: "klan",
      authored: false,
    });
  // 8. Det allmänna: hungern på sin nivå, eller en av de gamla rösterna.
  if (level <= 7)
    for (const line of HUNGER_STAGES[level]!.lines)
      out.push({ id: "hungern", name: "Hungern", line, tier: "allmant", authored: false });
  return out;
}

const rank = (t: InnerTier) => INNER_TIERS.indexOf(t);

/** Talar bakgrunden i det här steget? Ungefär var tredje gång. */
export const backgroundSpeaks = (seed: string) => hash(`bakgrund:${seed}`) % 3 === 0;

/** Rader som följer rollen själv och inte scenen. */
const BACKGROUND_IDS = (id: string) =>
  id === "naturen" || id === "minnet" || id === "klanen" || id.startsWith("formaga:");

/**
 * Rösterna som tar ordet i en scen: oftast en, ibland två som står mot varandra. Samma frö ger samma röster.
 * `recent` är rader spelaren nyss har läst; de tas bara om inget annat finns att säga.
 */
export function innerVoices(
  ctx: StoryContext,
  opts: {
    node?: { inner?: readonly InnerLine[] } | null;
    seed: string;
    recent?: readonly string[];
    /** Platsen eller området scenen utspelar sig på, så att ett minne kan höra till den. */
    place?: string | null;
  },
): InnerVoiceLine[] {
  // Bakgrundens rader (naturen, minnet från livet innan, förmågorna, klanen) är desamma i varje scen. De talar
  // ungefär var tredje gång, annars upprepas samma mening i nästan varje scen (Björns speltest 12 december).
  // Antingen talar bakgrunden eller inte, så att dess inbördes ordning står kvar.
  const background = backgroundSpeaks(opts.seed);
  const all = innerCandidates(ctx, opts.node, { place: opts.place }).filter(
    (c) => c.authored || background || !BACKGROUND_IDS(c.id),
  );
  const recent = new Set(opts.recent ?? []);
  const fresh = all.filter((c) => !recent.has(c.line));
  const pool = fresh.length > 0 ? fresh : all;
  if (pool.length === 0) {
    const g = generalVoice(ctx, opts.seed);
    return g ? [{ ...g, tier: "allmant" }] : [];
  }
  const best = Math.min(...pool.map((c) => rank(c.tier)));
  // I det allmänna lagret får de gamla rösterna också tala, så att Samvetet och Strategen finns kvar.
  if (INNER_TIERS[best] === "allmant") {
    const g = generalVoice(ctx, opts.seed);
    if (g && g.id !== "hungern" && !recent.has(g.line)) return [{ ...g, tier: "allmant" }];
  }
  const top = pool.filter((c) => rank(c.tier) === best);
  // Scenens egna rader går först inom lagret.
  const preferred = top.some((c) => c.authored) ? top.filter((c) => c.authored) : top;
  const first = preferred[hash(opts.seed) % preferred.length]!;
  const out: InnerVoiceLine[] = [{ id: first.id, name: first.name, line: first.line, tier: first.tier }];
  // Två röster mot varandra: när hungern eller Odjuret talar och något mänskligt har något att svara.
  const hungerFirst = HUNGER_SIDE.has(first.name);
  const answer = pool
    .filter((c) => c !== first && HUNGER_SIDE.has(c.name) !== hungerFirst && rank(c.tier) <= rank("person"))
    .filter((c) => c.authored || first.authored || first.tier === "kontroll")
    .sort((a, b) => rank(a.tier) - rank(b.tier) || Number(b.authored) - Number(a.authored))[0];
  if (answer) out.push({ id: answer.id, name: answer.name, line: answer.line, tier: answer.tier });
  return out;
}

/* ---------------------------------------------------------------------------------------------------------------
 * Efteråt
 * ------------------------------------------------------------------------------------------------------------- */

export type AftermathKind = "starkt" | "forsvagat" | "nastan-borta" | "doende";

/** Hur samvetet tar det rollen gjorde, också när det inte prövades. */
export function aftermathKind(ctx: StoryContext, conscienceHeld = false): AftermathKind {
  const c = ctx.virtues?.conscience ?? 1;
  const h = ctx.sheet.humanity;
  if (h <= 3) return "doende";
  if (conscienceHeld || (c >= 3 && h >= 6)) return "starkt";
  if (c >= 2 && h >= 5) return "forsvagat";
  return "nastan-borta";
}

/** En beskrivning ("Mannen på bussen") skrivs med liten bokstav mitt i en mening; ett namn ("Janne Lund") inte. */
const lower = (s: string) => {
  const [first, second] = s.split(" ");
  return second && second[0] === second[0]!.toLowerCase() ? first![0]!.toLowerCase() + s.slice(1) : s;
};

/**
 * Raden efteråt, när rollen har skadat någon. Den sista sorten säger det genom det som saknas: spelaren ska ibland
 * upptäcka att hon har förlorat något genom att det inte kommer.
 */
export function aftermathLine(ctx: StoryContext, person: string, conscienceHeld = false): InnerVoiceLine {
  const who = lower(personalize(person, ctx.tie));
  const kind = aftermathKind(ctx, conscienceHeld);
  const caring =
    ctx.nature === "Caregiver" ||
    ctx.nature === "Martyr" ||
    ctx.concept === "lakarstudenten" ||
    ctx.concept === "sjukskoterskan";
  const line =
    kind === "starkt"
      ? caring
        ? `Du försöker minnas något om ${who}: ett namn på en jacka, en ring, vad som helst. Någon kommer att undra var hen är.`
        : `Du tänker på ${who} hela vägen härifrån. Du vet inte vad du skulle säga om ni möttes igen.`
      : kind === "forsvagat"
        ? `Det verkade inte så farligt när du gick. Det är åtminstone så du minns det.`
        : kind === "nastan-borta"
          ? "Du räknar efter hur länge blodet kommer att räcka."
          : "Du väntar på att det ska börja göra ont. Det brukar komma nu. Efter en stund går du vidare.";
  return { id: `efterat:${kind}`, name: "Efteråt", line, tier: "minne" };
}
