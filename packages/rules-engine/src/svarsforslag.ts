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

export type ApproachTag = "Ord" | "List" | "Kunskap" | "Hovet" | "Våld" | "Mänsklighet";

export interface ApproachContext {
  sheet: Sheet;
  virtues: Readonly<Record<string, number>>;
  /** Scenen är i Elysium. */
  elysium: boolean;
  /** Vem förslaget riktar sig till. */
  target: { kind: "npc" | "player"; name: string; mortal?: boolean };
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

const fill = (s: string, name: string) => s.split("{namn}").join(name);

function difficultyOf(d: ApproachDef, ctx: ApproachContext): number {
  let diff = ctx.elysium && d.elysiumDifficulty !== undefined ? d.elysiumDifficulty : d.difficulty;
  // I Elysium märks det om man inte kan sederna.
  if (ctx.elysium && d.social && (ctx.sheet.abilities.etiquette ?? 0) === 0) diff += 1;
  return diff;
}

function available(d: ApproachDef, ctx: ApproachContext): boolean {
  const v = level(ctx, d.needs);
  if (v < d.needs.min || (d.needs.max !== undefined && v > d.needs.max)) return false;
  if (d.notInElysium && ctx.elysium) return false;
  if (d.onlyElysium && !ctx.elysium) return false;
  if (d.onlyMortal && ctx.target.kind === "npc" && !ctx.target.mortal) return false;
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

/** Förslagen för rollen i den här situationen, de starkaste först. Alltid minst ett. */
export function approachesFor(ctx: ApproachContext): ApproachView[] {
  const list = A.filter((d) => available(d, ctx))
    .map((d) => ({ d, v: level(ctx, d.needs) }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 5)
    .map(({ d }) => view(d, ctx));
  return [...list, view(PLAIN, ctx)];
}

/** Vilka förslag en förmåga eller dygd ger, för förklaringen i rollbladet. */
export function approachesUsing(key: string): { label: string; elysium: "lättare" | "går inte" | null }[] {
  return A.filter((d) => d.needs.key === key || d.second.key === key).map((d) => ({
    label: d.label,
    elysium: d.notInElysium ? "går inte" : d.elysiumDifficulty !== undefined ? "lättare" : null,
  }));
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
