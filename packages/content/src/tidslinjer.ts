/**
 * Hovets vampyrer i tiden (Perspektiv och vampyrålder, 12 december). Två saker, hållna isär:
 *
 * - Hur hovet räknar dem (`COURT_AGE`). Det är stadens offentliga ordning, samma som i startdatan, och vet alla som
 *   har varit vid hovet. Det säger ingenting om blodets ålder eller släktled.
 * - Belägg för deras tid (`TIME_SOURCES`): vilken kunskap eller vilket arkivfynd som säger något om när de levde, när
 *   de förvandlades och när de kom till Vinterhamn. Spelservern visar ett belägg först när rollen har det, med
 *   källa och säkerhet. Kartan finns bara här, i spelserverns innehåll, och når aldrig klienten.
 */
import {
  AGE_TIER_LABEL,
  AGE_TIER_MEANING,
  timeline,
  type AgeTier,
  type TimeClaim,
  type TimeEntry,
  type TimeSlot,
} from "../../rules-engine/src/index.ts";

export const COURT_AGE: Readonly<Record<string, AgeTier>> = {
  "agnes-wrede": "elder",
  "carl-holm": "ancilla",
  ruth: "ancilla",
  nadja: "ancilla",
  "tove-svarte": "ancilla",
  "alva-hed": "neonate",
  "henrietta-lowe": "ancilla",
  "felix-ahlgren": "ancilla",
  "oscar-rehn": "neonate",
  "margit-sjoo": "ancilla",
};

export interface TimeSource {
  npc: string;
  slot: TimeSlot;
  /** Kunskapens nyckel, eller arkivfyndets id. */
  knowledge?: string;
  lore?: string;
  /** Vad belägget säger om just detta, när fyndet självt handlar om något annat. Annars används fyndets text. */
  says?: string;
  /** Säkerheten för ett arkivfynd, som saknar egen. */
  certainty?: "säker" | "trolig" | "hörsägen";
}

export const TIME_SOURCES: readonly TimeSource[] = [
  {
    npc: "agnes-wrede",
    slot: "forvandling",
    knowledge: "kranen.agnes",
    says: "Hon gick ut på isen i februari 1911, tjugoåtta år gammal, och kom tillbaka förvandlad.",
  },
  {
    npc: "agnes-wrede",
    slot: "ankomst",
    lore: "arkivet-1911",
    says: "Ett brev från 1911 är undertecknat A. W. och begär rätten till hamnens nätter, samma år som isen. Att det är hon säger brevet inget om.",
    certainty: "hörsägen",
  },
  {
    npc: "agnes-wrede",
    slot: "epok",
    knowledge: "kranen.agnes",
    says: "Född 1883, dotter till redaren Gustav Wrede.",
  },
];

/** Det rollen har: kunskaper och arkivfynd, som spelservern läser ur hennes egna rader. */
export interface TimeEvidence {
  knowledge: readonly { key: string; certainty: string | null; source_label: string | null }[];
  lore: readonly { lore_id: string; title: string }[];
}

/** En vampyrs ålder i staden och tidslinje, av det rollen har belägg för. Människor och ghouler har ingen. */
export function npcTime(
  slug: string,
  have: TimeEvidence,
): { tier: { tier: AgeTier; label: string; meaning: string } | null; entries: TimeEntry[] } | null {
  const tier = COURT_AGE[slug];
  if (!tier) return null;
  const claims: Partial<Record<TimeSlot, TimeClaim[]>> = {};
  for (const s of TIME_SOURCES.filter((x) => x.npc === slug)) {
    const k = s.knowledge ? have.knowledge.find((x) => x.key === s.knowledge) : undefined;
    const l = s.lore ? have.lore.find((x) => x.lore_id === s.lore) : undefined;
    if (!k && !l) continue;
    const certainty = (k?.certainty ?? s.certainty ?? "trolig") as TimeClaim["certainty"];
    const source = k?.source_label ?? l?.title ?? "okänd källa";
    (claims[s.slot] ??= []).push({ text: s.says ?? "", certainty, source });
  }
  return {
    tier: { tier, label: AGE_TIER_LABEL[tier], meaning: AGE_TIER_MEANING[tier] },
    entries: timeline(claims),
  };
}
