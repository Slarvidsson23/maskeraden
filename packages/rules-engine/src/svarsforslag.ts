/**
 * Svarsförslag: det en rollperson kan göra i ett samtal, format av hennes färdigheter och dygder.
 *
 * Mot en bifigur är förslaget en handling med ett slag (V20: grundegenskap + förmåga mot en svårighet),
 * och utfallet ändrar vad bifiguren säger och minns. Mot en annan spelare är förslaget ett utkast till en
 * replik som spelaren kan skriva om: ingen slår för en annan spelares rollperson.
 *
 * Färdigheten avgör tre saker: om förslaget finns alls, hur repliken låter (nivån hörs) och hur stor
 * chansen är. Platsen spelar in: i Elysium sänker Etikett svårigheten för allt socialt, och den som saknar
 * Etikett där har svårare. Dygderna lägger till egna förslag och färgar tonen.
 */
import { chance, chanceLabel, roll } from "./dice.ts";
import type { Rng } from "./rng.ts";
import type { Attribute, Sheet } from "./sheet.ts";
import { TRAIT_LABEL } from "./catalog.ts";
import type { NpcProfile, NpcSituation } from "./bifigur.ts";

export type ApproachTag = "Ord" | "List" | "Kunskap" | "Hovet" | "Våld" | "Mänsklighet" | "Maskeraden";

export interface ApproachContext {
  sheet: Sheet;
  virtues: Readonly<Record<string, number>>;
  /** Scenen är i Elysium. */
  elysium: boolean;
  /** Vem förslaget riktar sig till. */
  target: { kind: "npc" | "player"; name: string; mortal?: boolean };
  /** Rollens läge just nu. Hunger och stress färgar förslagen och gör det sociala svårare. */
  state?: {
    /** Blod som andel av det rollen kan bära, 0–1. */
    blood: number;
    willpowerCur: number;
    /** Arketypen för Natur: vad rollen innerst inne är ute efter. */
    nature?: string | null;
    /** Kunskapsnycklar rollen har: det hon vet och därför kan fråga om. */
    knows?: readonly string[];
  };
  /** Bifigurens ämnen, när målet är en bifigur. */
  topics?: readonly { mark?: string; ask?: { label: string; line: string; needs?: string } }[];
  /**
   * Det bifiguren redan minns av rollen: förslag som prövats i natt (förslag:id@datum) och ämnen som tagits
   * upp. Det som redan är gjort föreslås inte igen, och en fråga som bygger på ett tidigare svar dyker upp.
   */
  memory?: { marks: readonly string[]; gameDate: string };
  /** Ett frö som varierar ordningen, så att det rimligaste inte alltid står först. */
  seed?: number;
}

export interface ApproachView {
  id: string;
  /** Vad spelaren väljer, som en handling. */
  label: string;
  /** Det rollen säger eller gör, i hennes röst. Nivån på färdigheten hörs. */
  line: string;
  mode: "say" | "emote";
  /** Varför förslaget finns och vad färdigheten gör, till exempel "Etikett 3: du kan sederna. Lättare i Elysium." */
  why: string;
  /** Slaget mot en bifigur. Saknas mot en spelare. */
  roll?: { pool: number; poolLabel: string; difficulty: number; chance: "Små" | "Rimliga" | "Goda" };
  risk?: string;
  tags: readonly ApproachTag[];
}

interface ApproachDef {
  id: string;
  /** Förmåga eller dygd som krävs, och från vilken nivå. */
  needs: { kind: "ability" | "virtue"; key: string; min: number; max?: number };
  attribute: Attribute;
  /** Den andra delen av potten: förmågan, eller dygden för dygdeförslag. */
  second: { kind: "ability" | "virtue"; key: string };
  difficulty: number;
  /** Svårigheten i Elysium, om den skiljer sig. */
  elysiumDifficulty?: number;
  social: boolean;
  label: string;
  mode: "say" | "emote";
  /** Repliken per nivå: index 0 för nivå 1–2, 1 för nivå 3, 2 för nivå 4–5. {namn} är målet. */
  lines: readonly [string, string, string];
  why: string;
  risk?: string;
  elysiumRisk?: string;
  /** Bara mot dödliga, eller bara utanför Elysium. */
  onlyMortal?: boolean;
  notInElysium?: boolean;
  onlyElysium?: boolean;
  /** Bara när rollen är hungrig. */
  needsHunger?: boolean;
  /** Bara för den vars Natur är en av de här arketyperna. */
  natures?: readonly string[];
  tags: readonly ApproachTag[];
  /** Hur bifiguren tar emot det. */
  onSuccess: ApproachEffect;
  onFailure: ApproachEffect;
}

export interface ApproachEffect {
  situation: NpcSituation;
  delta?: number;
  /** Rollen ser något om bifiguren: ett tillfälligt drag, ett mål eller ett ämne hon kan något om. */
  reveal?: "trait" | "goal" | "topic";
  /** Bifiguren svarar på sitt första ämne även om hon annars inte skulle. */
  opensTopic?: boolean;
}

const A: readonly ApproachDef[] = [
  {
    id: "etiquette.greet",
    needs: { kind: "ability", key: "etiquette", min: 1 },
    attribute: "charisma",
    second: { kind: "ability", key: "etiquette" },
    difficulty: 6,
    elysiumDifficulty: 5,
    social: true,
    label: "Hälsa enligt sed",
    mode: "emote",
    lines: [
      "nickar artigt mot {namn} och presenterar sig, lite stelt",
      "bugar mot {namn}, precis så djupt som ställningen kräver, och väntar på att bli tilltalad",
      "hälsar {namn} med en gest som säger att man känner både sederna och deras undantag",
    ],
    why: "Etikett: du vet hur man hälsar. I Elysium är det lättare och väger tyngre.",
    tags: ["Hovet", "Ord"],
    onSuccess: { situation: "warm", delta: 1 },
    onFailure: { situation: "addressed" },
  },
  {
    id: "empathy.read",
    needs: { kind: "ability", key: "empathy", min: 1 },
    attribute: "perception",
    second: { kind: "ability", key: "empathy" },
    difficulty: 6,
    social: true,
    label: "Läs av hen",
    mode: "emote",
    lines: [
      "ser på {namn} en stund längre än vad som är artigt",
      "lyssnar mer på hur {namn} säger saker än på vad",
      "läser {namn} som en öppen bok, utan att hen märker att någon bläddrar",
    ],
    why: "Empati: du ser vad hen känner och vill, inte bara vad hen säger.",
    tags: ["Kunskap"],
    onSuccess: { situation: "addressed", reveal: "trait" },
    onFailure: { situation: "cold" },
  },
  {
    id: "investigation.question",
    needs: { kind: "ability", key: "investigation", min: 1 },
    attribute: "wits",
    second: { kind: "ability", key: "investigation" },
    difficulty: 7,
    social: true,
    label: "Fråga ut hen",
    mode: "say",
    lines: [
      "”Jag undrar bara … vad vet du egentligen?”",
      "”Var var du när det hände, och vem mer var där?”",
      "”Du sa tidigare något du inte borde ha vetat. Börja där.”",
    ],
    why: "Utredning: rätt fråga i rätt ordning. Ger ett svar hen annars bara ger den hen litar på.",
    tags: ["Kunskap"],
    onSuccess: { situation: "question", opensTopic: true, reveal: "topic" },
    onFailure: { situation: "cold", delta: 0 },
  },
  {
    id: "intimidation.press",
    needs: { kind: "ability", key: "intimidation", min: 1 },
    attribute: "charisma",
    second: { kind: "ability", key: "intimidation" },
    difficulty: 6,
    social: true,
    label: "Pressa hen",
    mode: "say",
    lines: [
      "”Du ska nog svara mig nu.”",
      "”Jag frågar en gång till. Sedan slutar jag fråga.”",
      "säger ingenting alls, bara ser på {namn} tills tystnaden blir ett hot",
    ],
    why: "Skrämsel: får fram svaret, men hen tycker sämre om dig efteråt.",
    risk: "Hen minns att du hotade.",
    elysiumRisk: "Hot i Elysium bryter mot freden om väktaren ser det.",
    tags: ["Våld"],
    onSuccess: { situation: "afraid", opensTopic: true, delta: -1, reveal: "topic" },
    onFailure: { situation: "cold", delta: -1 },
  },
  {
    id: "subterfuge.mask",
    needs: { kind: "ability", key: "subterfuge", min: 1 },
    attribute: "manipulation",
    second: { kind: "ability", key: "subterfuge" },
    difficulty: 7,
    social: true,
    label: "Dölj vad du är ute efter",
    mode: "say",
    lines: [
      "”Jag är bara här för musiken.” Det låter nästan sant.",
      "pratar om vädret, om stan, om ingenting, och låter frågan glida in på slutet",
      "får {namn} att tro att det var hens egen idé att berätta",
    ],
    why: "Förställning: hen svarar utan att förstå varför du frågar.",
    risk: "Märker hen det litar hen mindre på dig.",
    tags: ["List"],
    onSuccess: { situation: "addressed", opensTopic: true, reveal: "topic" },
    onFailure: { situation: "cold", delta: -1 },
  },
  {
    id: "streetwise.talk",
    needs: { kind: "ability", key: "streetwise", min: 1 },
    attribute: "wits",
    second: { kind: "ability", key: "streetwise" },
    difficulty: 6,
    social: true,
    notInElysium: true,
    label: "Prata gatans språk",
    mode: "say",
    lines: [
      "”Lugnt här i natt, va?”",
      "”Vem är det som bestämmer här nuförtiden? Man vill ju inte trampa någon på tårna.”",
      "nämner två namn och ett ställe, och ser på {namn} som om ni redan vore överens",
    ],
    why: "Gatuvett: du låter som någon som hör hemma här. Fungerar inte i finrummet.",
    tags: ["Ord"],
    onSuccess: { situation: "warm", delta: 1 },
    onFailure: { situation: "addressed" },
  },
  {
    id: "leadership.order",
    needs: { kind: "ability", key: "leadership", min: 1 },
    attribute: "charisma",
    second: { kind: "ability", key: "leadership" },
    difficulty: 6,
    social: true,
    onlyMortal: true,
    label: "Ta befälet",
    mode: "say",
    lines: [
      "”Kan du … göra som jag säger, är du snäll?”",
      "”Gör så här. Nu.”",
      "säger vad som ska hända, och det låter som om det redan är bestämt",
    ],
    why: "Ledarskap: dödliga följer den som låter som om hen vet vad hen gör.",
    tags: ["Ord"],
    onSuccess: { situation: "obeys", delta: 0 },
    onFailure: { situation: "cold" },
  },
  {
    id: "expression.story",
    needs: { kind: "ability", key: "expression", min: 1 },
    attribute: "charisma",
    second: { kind: "ability", key: "expression" },
    difficulty: 6,
    social: true,
    label: "Berätta något som fastnar",
    mode: "emote",
    lines: [
      "berättar en historia om natten hon kom till staden. Den tar lite för lång tid.",
      "berättar en historia om hamnen, och {namn} skrattar på rätt ställe",
      "berättar något så att {namn} kommer att återberätta det i morgon som sitt eget",
    ],
    why: "Uttryck: det du säger stannar kvar. Hen tycker bättre om dig.",
    tags: ["Ord"],
    onSuccess: { situation: "awed", delta: 1 },
    onFailure: { situation: "addressed" },
  },
  {
    id: "politics.court",
    needs: { kind: "ability", key: "politics", min: 1 },
    attribute: "intelligence",
    second: { kind: "ability", key: "politics" },
    difficulty: 7,
    elysiumDifficulty: 6,
    social: true,
    label: "Tala om maktens läge",
    mode: "say",
    lines: [
      "”Det sägs att det har blivit oroligt vid hovet?”",
      "”Seneschalen och sheriffen drar åt olika håll. Vem tjänar på det?”",
      "lägger fram hovets läge som ett schackparti och frågar {namn} vilket drag som kommer härnäst",
    ],
    why: "Politik: du vet vem som står var. Den som också vet det tar dig på allvar.",
    tags: ["Hovet", "Kunskap"],
    onSuccess: { situation: "addressed", delta: 1, reveal: "goal" },
    onFailure: { situation: "addressed" },
  },
  // Läget: hungern
  {
    id: "hunger.show",
    needs: { kind: "ability", key: "intimidation", min: 0 },
    attribute: "charisma",
    second: { kind: "ability", key: "intimidation" },
    difficulty: 6,
    social: true,
    needsHunger: true,
    notInElysium: true,
    label: "Låt hungern synas",
    mode: "emote",
    lines: [
      "ser på halsen hos {namn} lite för länge",
      "ser på halsen hos {namn} lite för länge, och låter hen se att du ser",
      "drar in luften genom näsan, långsamt, och {namn} förstår precis vad du är",
    ],
    why: "Hungern: du är under hälften blod, och det syns. Den som ser det blir rädd.",
    risk: "Hen kan förstå vad du är. Det är ett brott mot Maskeraden om fel person ser.",
    tags: ["Våld", "Maskeraden"],
    onSuccess: { situation: "terrified", opensTopic: true, reveal: "topic" },
    onFailure: { situation: "cold", delta: -1 },
  },
  // Natur: det rollen innerst inne är ute efter
  {
    id: "nature.help",
    needs: { kind: "ability", key: "empathy", min: 0 },
    attribute: "charisma",
    second: { kind: "ability", key: "empathy" },
    difficulty: 6,
    social: true,
    natures: ["Caregiver", "Penitent", "Martyr", "Child"],
    label: "Erbjud din hjälp",
    mode: "say",
    lines: [
      "”Finns det något jag kan göra?”",
      "”Säg vad du behöver. Jag menar det.”",
      "erbjuder exakt den hjälp {namn} inte visste att hen behövde",
    ],
    why: "Din Natur: du vill ta hand om andra. Det märks, och det öppnar dörrar.",
    tags: ["Mänsklighet"],
    onSuccess: { situation: "warm", delta: 1, reveal: "goal" },
    onFailure: { situation: "addressed" },
  },
  {
    id: "nature.treat",
    needs: { kind: "ability", key: "etiquette", min: 0 },
    attribute: "charisma",
    second: { kind: "ability", key: "etiquette" },
    difficulty: 6,
    social: true,
    natures: ["Bon Vivant", "Gallant", "Celebrant", "Thrill-Seeker"],
    label: "Bjud på något",
    mode: "emote",
    lines: [
      "beställer in något åt {namn} och skjuter fram det",
      "beställer in det bästa huset har och skålar med {namn}",
      "gör natten till en liten fest, och {namn} är hedersgästen",
    ],
    why: "Din Natur: du lever för stunden, och andra vill vara med.",
    tags: ["Ord"],
    onSuccess: { situation: "warm", delta: 1 },
    onFailure: { situation: "addressed" },
  },
  {
    id: "nature.trade",
    needs: { kind: "ability", key: "subterfuge", min: 0 },
    attribute: "manipulation",
    second: { kind: "ability", key: "subterfuge" },
    difficulty: 7,
    social: true,
    natures: ["Conniver", "Trickster", "Rogue", "Survivor"],
    label: "Byt en hemlighet mot en annan",
    mode: "say",
    lines: [
      "”Jag vet något du inte vet. Vad vet du som jag inte vet?”",
      "”Ett byte. Min hemlighet mot din, och ingen behöver veta.”",
      "lägger fram en halv hemlighet och låter {namn} själv vilja ha resten",
    ],
    why: "Din Natur: du får andra att göra jobbet. Ett byte får dem att tala.",
    tags: ["List"],
    onSuccess: { situation: "addressed", opensTopic: true, reveal: "topic" },
    onFailure: { situation: "cold" },
  },
  {
    id: "nature.judge",
    needs: { kind: "ability", key: "empathy", min: 0 },
    attribute: "perception",
    second: { kind: "ability", key: "empathy" },
    difficulty: 6,
    social: true,
    natures: ["Judge", "Pedagogue", "Traditionalist", "Architect", "Director"],
    label: "Väg det hen säger",
    mode: "emote",
    lines: [
      "lyssnar, och frågar sedan en sak till",
      "lyssnar utan att avbryta, och upprepar sedan det viktigaste tillbaka",
      "lägger orden från {namn} bredvid varandra tills motsägelsen syns för er båda",
    ],
    why: "Din Natur: du söker sanningen och ordningen. Du hör vad som inte stämmer.",
    tags: ["Kunskap"],
    onSuccess: { situation: "addressed", reveal: "goal" },
    onFailure: { situation: "addressed" },
  },
  {
    id: "nature.challenge",
    needs: { kind: "ability", key: "intimidation", min: 0 },
    attribute: "charisma",
    second: { kind: "ability", key: "intimidation" },
    difficulty: 7,
    social: true,
    natures: ["Rebel", "Deviant", "Bravo", "Curmudgeon", "Competitor", "Autocrat"],
    label: "Utmana hen",
    mode: "say",
    lines: [
      "”Och du tror att du bestämmer här?”",
      "”Säg det igen, och se mig i ögonen när du gör det.”",
      "skrattar åt {namn}, inte elakt, men så att alla i rummet hör",
    ],
    why: "Din Natur: du står emot den som bestämmer. Det respekteras eller straffas.",
    risk: "Hen kan ta illa upp.",
    tags: ["Ord"],
    onSuccess: { situation: "addressed", delta: 1, opensTopic: true },
    onFailure: { situation: "cold", delta: -1 },
  },
  // Dygder
  {
    id: "conscience.kind",
    needs: { kind: "virtue", key: "conscience", min: 4 },
    attribute: "charisma",
    second: { kind: "virtue", key: "conscience" },
    difficulty: 6,
    social: true,
    label: "Visa medkänsla",
    mode: "say",
    lines: [
      "”Du ser trött ut. Hur är det egentligen?”",
      "”Du behöver inte säga något. Jag stannar en stund ändå.”",
      "säger det ingen annan har sagt till {namn} på länge: att hen inte är ensam om det",
    ],
    why: "Samvete: människan i dig når människan i hen. Bara den med starkt samvete får det här förslaget.",
    tags: ["Mänsklighet"],
    onSuccess: { situation: "warm", delta: 1, reveal: "goal" },
    onFailure: { situation: "addressed" },
  },
  {
    id: "courage.stand",
    needs: { kind: "virtue", key: "courage", min: 4 },
    attribute: "wits",
    second: { kind: "virtue", key: "courage" },
    difficulty: 6,
    social: true,
    label: "Stå på dig",
    mode: "say",
    lines: [
      "”Nej. Jag går inte härifrån förrän jag har fått svar.”",
      "”Säg det rakt ut. Jag tål det.”",
      "står kvar, lugnt, medan alla andra i rummet flyttar blicken",
    ],
    why: "Mod: du backar inte, och det respekteras. Bara den med stort mod får det här förslaget.",
    tags: ["Ord"],
    onSuccess: { situation: "addressed", delta: 1, opensTopic: true },
    onFailure: { situation: "cold" },
  },
  {
    id: "self_control.anger",
    needs: { kind: "virtue", key: "self_control", min: 1, max: 2 },
    attribute: "strength",
    second: { kind: "virtue", key: "courage" },
    difficulty: 6,
    social: true,
    notInElysium: true,
    label: "Låt vreden synas",
    mode: "emote",
    lines: [
      "slår handflatan i bordet så att glasen hoppar",
      "slår handflatan i bordet så att glasen hoppar",
      "slår handflatan i bordet så att glasen hoppar",
    ],
    why: "Svag självbehärskning: odjuret ligger nära ytan, och det syns. Det skrämmer, men kostar.",
    risk: "Hen blir rädd för dig.",
    tags: ["Våld"],
    onSuccess: { situation: "terrified", opensTopic: true, reveal: "topic" },
    onFailure: { situation: "cold", delta: -1 },
  },
];

const level = (ctx: ApproachContext, n: { kind: "ability" | "virtue"; key: string }) =>
  n.kind === "ability" ? (ctx.sheet.abilities[n.key] ?? 0) : (ctx.virtues[n.key] ?? 0);

const hungry = (ctx: ApproachContext) => (ctx.state ? ctx.state.blood < 0.5 : false);
const stressed = (ctx: ApproachContext) => (ctx.state ? ctx.state.willpowerCur <= 1 : false);

const fill = (s: string, name: string) => s.split("{namn}").join(name);

function difficultyOf(d: ApproachDef, ctx: ApproachContext): number {
  let diff = ctx.elysium && d.elysiumDifficulty !== undefined ? d.elysiumDifficulty : d.difficulty;
  // I Elysium märks det om man inte kan sederna.
  if (ctx.elysium && d.social && (ctx.sheet.abilities.etiquette ?? 0) === 0) diff += 1;
  // Hungern syns, och den som är slut på Vilja har svårt att hålla masken.
  if (d.social && hungry(ctx) && !d.id.startsWith("hunger.")) diff += 1;
  if (d.social && stressed(ctx)) diff += 1;
  return diff;
}

function available(d: ApproachDef, ctx: ApproachContext): boolean {
  const v = level(ctx, d.needs);
  if (v < d.needs.min || (d.needs.max !== undefined && v > d.needs.max)) return false;
  if (d.notInElysium && ctx.elysium) return false;
  if (d.onlyElysium && !ctx.elysium) return false;
  if (d.onlyMortal && ctx.target.kind === "npc" && !ctx.target.mortal) return false;
  if (d.needsHunger && !hungry(ctx)) return false;
  if (d.natures && !(ctx.state?.nature && d.natures.includes(ctx.state.nature))) return false;
  if (d.id === "courage.stand" && stressed(ctx)) return false;
  return true;
}

/** Ett förslag som alltid finns, så att den som saknar färdigheter ändå kan göra något. */
const PLAIN: ApproachDef = {
  id: "plain.talk",
  needs: { kind: "ability", key: "_", min: 0 },
  attribute: "charisma",
  second: { kind: "ability", key: "_" },
  difficulty: 7,
  social: true,
  label: "Säg som det är",
  mode: "say",
  lines: [
    "”Jag är ny här. Kan du hjälpa mig?”",
    "”Jag är ny här. Kan du hjälpa mig?”",
    "”Jag är ny här. Kan du hjälpa mig?”",
  ],
  why: "Utan någon särskild färdighet: bara du och vad du har att säga.",
  tags: ["Ord"],
  onSuccess: { situation: "addressed", delta: 1 },
  onFailure: { situation: "addressed" },
};

function view(d: ApproachDef, ctx: ApproachContext): ApproachView {
  const v = d === PLAIN ? 1 : level(ctx, d.needs);
  const lineIx = v >= 4 ? 2 : v >= 3 ? 1 : 0;
  const secondName = d.second.key === "_" ? "" : (TRAIT_LABEL[d.second.key] ?? d.second.key);
  const secondValue = d.second.key === "_" ? 0 : level(ctx, d.second);
  const attrValue = ctx.sheet.attributes[d.attribute] ?? 1;
  const pool = attrValue + secondValue;
  const difficulty = difficultyOf(d, ctx);
  const why =
    d.why +
    (d.social && hungry(ctx) && !d.id.startsWith("hunger.") ? " Hungern syns på dig: svårare." : "") +
    (d.social && stressed(ctx) ? " Du har ingen Vilja kvar att hålla masken med: svårare." : "") +
    (ctx.elysium && d.social && (ctx.sheet.abilities.etiquette ?? 0) === 0
      ? " Utan Etikett är det svårare i Elysium."
      : ctx.elysium && d.elysiumDifficulty !== undefined
        ? " Lättare i Elysium."
        : "");
  return {
    id: d.id,
    label: d.label,
    line: fill(d.lines[lineIx]!, ctx.target.name),
    mode: d.mode,
    why,
    roll:
      ctx.target.kind === "npc"
        ? {
            pool,
            poolLabel: `${TRAIT_LABEL[d.attribute] ?? d.attribute} ${attrValue}${secondName ? ` + ${secondName} ${secondValue}` : ""}`,
            difficulty,
            chance: chanceLabel(chance({ pool, difficulty }).success),
          }
        : undefined,
    risk: ctx.elysium && d.elysiumRisk ? d.elysiumRisk : d.risk,
    tags: d.tags,
  };
}

/** Har rollen redan prövat förslaget mot bifiguren i natt? */
function triedTonight(ctx: ApproachContext, id: string): boolean {
  const m = ctx.memory;
  return !!m && m.marks.includes(`förslag:${id}@${m.gameDate}`);
}

/** En ordning som beror på fröet men inte på slumpen: samma läge ger samma lista. */
function vary<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let x = seed >>> 0 || 1;
  for (let i = out.length - 1; i > 0; i--) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    const j = x % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * Förslagen för rollen i den här situationen. Det rollen redan har prövat mot bifiguren i natt försvinner,
 * frågor som bygger på ett tidigare svar kommer fram, och ordningen varierar så att det rimligaste inte
 * alltid står först. Att säga som det är finns alltid kvar, sist.
 */
export function approachesFor(ctx: ApproachContext): ApproachView[] {
  const fresh = (d: ApproachDef) => available(d, ctx) && !triedTonight(ctx, d.id);
  // Läget och Naturen först: det rollen är ute efter just nu. Sedan det hon är bäst på.
  const situational = A.filter((d) => fresh(d) && (d.needsHunger || d.natures)).map((d) => view(d, ctx));
  const skills = A.filter((d) => fresh(d) && !d.needsHunger && !d.natures)
    .map((d) => ({ d, v: level(ctx, d.needs) }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 5 - Math.min(2, situational.length))
    .map(({ d }) => view(d, ctx));
  const list = [...asks(ctx), ...situational.slice(0, 2), ...skills];
  return [...(ctx.seed === undefined ? list : vary(list, ctx.seed)), view(PLAIN, ctx)];
}

/**
 * Frågor om det bifiguren kan något om. En fråga med `needs` föreslås bara för den som vet något om
 * saken, eller som redan har fått ett svar hen bygger vidare på (en markering som "frågade om porten"). Det
 * rollen redan har frågat om föreslås inte igen. Frågorna är utkast utan slag: repliken hamnar i
 * skrivfältet, och bifiguren svarar på ämnet när den skickas.
 */
function asks(ctx: ApproachContext): ApproachView[] {
  if (ctx.target.kind !== "npc" || !ctx.topics) return [];
  const known = new Set(ctx.state?.knows ?? []);
  const marks = new Set(ctx.memory?.marks ?? []);
  return ctx.topics
    .filter((t) => t.ask && (!t.ask.needs || known.has(t.ask.needs) || marks.has(t.ask.needs)))
    .filter((t) => !t.mark || !marks.has(t.mark))
    .slice(0, 3)
    .map((t, i) => ({
      id: `ask.${i}`,
      label: t.ask!.label,
      line: t.ask!.line,
      mode: "say" as const,
      why: t.ask!.needs
        ? marks.has(t.ask!.needs)
          ? "Det hen sa sist: du kan fråga vidare."
          : "Det du vet: du har en anledning att fråga om just det här."
        : "Något hen kan något om. Frågan hamnar i skrivfältet, så att du kan skriva om den.",
      tags: ["Kunskap" as ApproachTag],
    }));
}

/** Vilka förslag en förmåga eller dygd ger, för förklaringen i rollbladet. */
export function approachesUsing(key: string): { label: string; elysium: "lättare" | "går inte" | null }[] {
  return A.filter((d) => !d.natures && !d.needsHunger && (d.needs.key === key || d.second.key === key)).map(
    (d) => ({
      label: d.label,
      elysium: d.notInElysium ? "går inte" : d.elysiumDifficulty !== undefined ? "lättare" : null,
    }),
  );
}

export interface ApproachResult {
  view: ApproachView;
  success: boolean;
  dice: number[];
  effect: ApproachEffect;
  /** Det rollen fick se om bifiguren, om något. */
  insight?: string;
}

/** Slå för ett förslag mot en bifigur. Null om förslaget inte finns för rollen. */
export function resolveApproach(
  id: string,
  ctx: ApproachContext,
  profile: NpcProfile | undefined,
  rng: Rng,
): ApproachResult | null {
  const d = id === PLAIN.id ? PLAIN : A.find((x) => x.id === id);
  if (!d || (d !== PLAIN && !available(d, ctx))) return null;
  const v = view(d, ctx);
  const r = roll({ pool: v.roll?.pool ?? 1, difficulty: v.roll?.difficulty ?? 6 }, rng);
  const success = r.result === "success";
  const effect = success ? d.onSuccess : d.onFailure;
  let insight: string | undefined;
  if (success && profile && effect.reveal) {
    const seed = r.dice.reduce((a, b) => a + b, 0);
    if (effect.reveal === "trait") {
      const temp = profile.traits.filter((t) => t.duration === "tillfällig");
      const pool = temp.length > 0 ? temp : profile.traits;
      const t = pool[seed % pool.length];
      if (t) insight = `Du ser det på hen: ${t.text.toLowerCase()}.`;
    } else if (effect.reveal === "goal") {
      const g = profile.goals[seed % Math.max(1, profile.goals.length)];
      if (g) insight = `Du förstår vad hen vill: ${g.charAt(0).toLowerCase()}${g.slice(1)}`;
    }
  }
  return { view: v, success, dice: r.dice, effect, insight };
}
