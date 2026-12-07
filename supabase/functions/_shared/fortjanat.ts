// Egenskaper som rollen förtjänar av det hon gör. Spelservern räknar fram läget och sparar nya egenskaper som insikter.
import { STORIES } from "../../../packages/content/src/index.ts";
import {
  EARNED_TRAITS,
  earnedTraits,
  TRAIT_PREFIX,
  traitInsight,
  type EarnedTraitKey,
} from "../../../packages/rules-engine/src/index.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";

const COURT = STORIES.filter((s) => s.register === "court").map((s) => s.id);

/** Ger rollen de egenskaper hon har förtjänat och inte redan har. Svarar med raderna att visa. */
export async function earnTraits(db: SupabaseClient, characterId: string): Promise<string[]> {
  const [{ data: insights }, { data: runs }, { count: facts }, { data: sheet }] = await Promise.all([
    db.from("insight").select("key").eq("character_id", characterId),
    db
      .from("story_run")
      .select("story_id")
      .eq("character_id", characterId)
      .eq("status", "done")
      .in("story_id", COURT),
    db
      .from("npc_dossier_fact")
      .select("npc_id", { count: "exact", head: true })
      .eq("character_id", characterId),
    db.from("character_sheet").select("humanity").eq("character_id", characterId).single(),
  ]);
  const keys = (insights ?? []).map((i) => i.key as string);
  const earned = earnedTraits({
    courtDone: (runs ?? []).length,
    beastTook: keys.filter((k) => k.startsWith("odjuret.")).length,
    beastHeld: keys.filter((k) => k.startsWith("odjuret-holl.")).length,
    dossierFacts: facts ?? 0,
    humanity: Number(sheet?.humanity ?? 7),
  }).filter((k) => !keys.includes(`${TRAIT_PREFIX}${k}`));
  if (earned.length === 0) return [];
  const { error } = await db.rpc("apply_story_effects", {
    p_character: characterId,
    p_effects: earned.map((k) => traitInsight(k)),
    p_area_slug: null,
    p_blood_max: 10,
    p_title: "Egenskaper",
    p_source: "egenskap",
  });
  if (error) return [];
  return earned.map((k: EarnedTraitKey) => {
    const t = EARNED_TRAITS[k];
    return `Ny egenskap: ${t.title}. Fördel: ${t.advantage} Baksida: ${t.drawback}`;
  });
}

/** Rollens insikter, där egenskaperna finns. */
export async function insightKeys(db: SupabaseClient, characterId: string): Promise<string[]> {
  const { data } = await db.from("insight").select("key").eq("character_id", characterId);
  return (data ?? []).map((i) => i.key as string);
}
