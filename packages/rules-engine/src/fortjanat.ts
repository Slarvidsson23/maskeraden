/**
 * Egenskaper som man förtjänar (steg 19, efter Förvaltningen). Rollen får dem av det hon gör, inte av att välja dem,
 * och var och en har en fördel och en baksida. De sparas som insikter med nyckeln `egenskap.<nyckel>`, så att de syns
 * på rollbladet och följer med in i berättelserna.
 */
import type { StoryContext, TraitRef } from "./story.ts";

export type EarnedTraitKey = "kand-i-elysium" | "hungrig-blick" | "fragar-runt" | "odjurets-rost";

export interface EarnedTrait {
  key: EarnedTraitKey;
  title: string;
  /** Hur rollen fick den, i spelets ord. */
  earnedBy: string;
  advantage: string;
  drawback: string;
}

export const EARNED_TRAITS: Readonly<Record<EarnedTraitKey, EarnedTrait>> = {
  "kand-i-elysium": {
    key: "kand-i-elysium",
    title: "Känd i Elysium",
    earnedBy: "Du har stått inför hovet mer än en gång, och hovet minns ditt ansikte.",
    advantage: "En tärning extra på slag vid hovet.",
    drawback: "Det du försöker göra enskilt vid hovet blir svårare: alla ser vem du talar med.",
  },
  "hungrig-blick": {
    key: "hungrig-blick",
    title: "Hungrig blick",
    earnedBy: "Odjuret har prövat dig flera gånger. Det syns i hur du ser på folk.",
    advantage: "En tärning extra när du skrämmer någon.",
    drawback: "Hungern kommer tidigare: du räknas som hungrig med ett blod mer i kroppen.",
  },
  "fragar-runt": {
    key: "fragar-runt",
    title: "Den som frågar runt",
    earnedBy: "Du har tagit reda på saker om människor i staden, och det har märkts.",
    advantage: "En tärning extra när du undersöker någon.",
    drawback: "Den du pressar vet att du har frågat runt och är förberedd: en tärning mindre.",
  },
  "odjurets-rost": {
    key: "odjurets-rost",
    title: "Odjurets röst",
    earnedBy: "Odjuret har talat åt dig, eller så har du gett det mer plats än du borde.",
    advantage: "En tärning extra när du pressar någon och när du skrämmer.",
    drawback: "När Odjuret vill ta över har du en tärning mindre att hålla emot med.",
  },
};

export const TRAIT_PREFIX = "egenskap.";
export const traitInsightKey = (k: EarnedTraitKey) => `${TRAIT_PREFIX}${k}`;

/** Det spelservern räknar fram om rollen. */
export interface TraitStats {
  /** Möten vid hovet som rollen har gått igenom till slut. */
  courtDone: number;
  /** Gånger Odjuret har tagit över en replik. */
  beastTook: number;
  /** Gånger rollen höll Odjuret tillbaka. */
  beastHeld: number;
  /** Saker rollen har tagit reda på om bifigurer. */
  dossierFacts: number;
  humanity: number;
}

/** Egenskaperna som läget ger, i katalogens ordning. */
export function earnedTraits(s: TraitStats): EarnedTraitKey[] {
  const out: EarnedTraitKey[] = [];
  if (s.courtDone >= 2) out.push("kand-i-elysium");
  if (s.beastTook + s.beastHeld >= 2) out.push("hungrig-blick");
  if (s.dossierFacts >= 4) out.push("fragar-runt");
  if (s.beastTook >= 2 || s.humanity <= 5) out.push("odjurets-rost");
  return out;
}

/** Insikten som bär egenskapen: titeln, och fördelen och baksidan i texten. */
export function traitInsight(k: EarnedTraitKey): {
  type: "insight";
  key: string;
  title: string;
  text: string;
} {
  const t = EARNED_TRAITS[k];
  return {
    type: "insight",
    key: traitInsightKey(k),
    title: t.title,
    text: `${t.earnedBy} Fördel: ${t.advantage} Baksida: ${t.drawback}`,
  };
}

export function hasTrait(ctx: Pick<StoryContext, "insights">, k: EarnedTraitKey): boolean {
  return (ctx.insights ?? []).includes(traitInsightKey(k));
}

const SCARE: readonly string[] = ["abilities.intimidation"];
const SOCIAL: readonly string[] = [
  "attributes.charisma",
  "attributes.manipulation",
  "attributes.appearance",
  "abilities.etiquette",
  "abilities.leadership",
  "abilities.politics",
  "abilities.expression",
  "abilities.empathy",
  "abilities.streetwise",
];
const HIDE: readonly string[] = ["abilities.stealth", "abilities.subterfuge"];

/**
 * Tärningar egenskaperna lägger till eller drar ifrån ett slag i en berättelse. `register` och `audience` säger var
 * repliken sägs.
 */
export function traitDice(
  ctx: Pick<StoryContext, "insights" | "statuses">,
  pool: readonly TraitRef[],
  register?: string,
  audience?: string | null,
): { dice: number; difficulty: number } {
  let dice = 0;
  let difficulty = 0;
  if (register === "court" && hasTrait(ctx, "kand-i-elysium")) {
    dice += 1;
    if (audience === "private") difficulty += 1;
  }
  if (pool.some((r) => SCARE.includes(r))) {
    if (hasTrait(ctx, "hungrig-blick")) dice += 1;
    if (hasTrait(ctx, "odjurets-rost")) dice += 1;
  }
  // Statusarna ändrar hur andra tar emot rollen (Björn, 12 december; webbregel). Vid hovet: den i onåd eller utfryst
  // får svårare att bli hörd, favoriten får en tärning till. På gatan: den utfrysta får svårare. Den som är i ropet
  // känns igen, och den misstänkta blir iakttagen: att smyga eller ljuga blir svårare.
  const st = ctx.statuses ?? [];
  const social = pool.some((r) => SOCIAL.includes(r));
  if (social && register === "court") {
    if (st.includes("i-onad") || st.includes("utfryst:hovet")) difficulty += 1;
    if (st.some((x) => x.startsWith("favorit"))) dice += 1;
  }
  if (social && register === "street" && st.includes("utfryst:gatan")) difficulty += 1;
  if (pool.some((r) => HIDE.includes(r)) && (st.includes("i-ropet") || st.includes("misstankt")))
    difficulty += 1;
  return { dice, difficulty };
}

/** Bonus för att undersöka och pressa en bifigur (personakterna). */
export function dossierTraitBonus(
  ctx: Pick<StoryContext, "insights">,
  what: "investigate" | "press",
): number {
  if (what === "investigate") return hasTrait(ctx, "fragar-runt") ? 1 : 0;
  return (hasTrait(ctx, "odjurets-rost") ? 1 : 0) - (hasTrait(ctx, "fragar-runt") ? 1 : 0);
}
