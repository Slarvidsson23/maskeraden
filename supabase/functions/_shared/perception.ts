// Upptäcktsprov för dolda deltagare. Körs av spelservern när någon går in i en scen eller gömmer sig.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import { cryptoRng, detect, recognize } from "../../../packages/rules-engine/src/index.ts";
import { toSheet, type CharacterRow, type SheetRow } from "./sheet.ts";

export async function runDetections(db: SupabaseClient, sceneId: string): Promise<void> {
  const { data: pairs } = await db.rpc("pending_detections", { p_scene: sceneId });
  if (!pairs || pairs.length === 0) return;
  const ids = [
    ...new Set(
      (pairs as { observer_character_id: string; hidden_character_id: string }[]).flatMap((p) => [
        p.observer_character_id,
        p.hidden_character_id,
      ]),
    ),
  ];
  const [{ data: chars }, { data: sheets }] = await Promise.all([
    db
      .from("character")
      .select("id, kind, true_generation, temp_generation, domitor_character_id")
      .in("id", ids),
    db.from("character_sheet").select("*").in("character_id", ids),
  ]);
  const sheetOf = (id: string) => {
    const c = chars?.find((x) => x.id === id) as CharacterRow | undefined;
    const s = sheets?.find((x) => x.character_id === id) as SheetRow | undefined;
    return c && s ? toSheet(c, s) : null;
  };
  const rng = cryptoRng();
  for (const p of pairs as { observer_character_id: string; hidden_character_id: string }[]) {
    const o = sheetOf(p.observer_character_id);
    const h = sheetOf(p.hidden_character_id);
    if (!o || !h) continue;
    const d = detect(o, h, rng);
    await db.rpc("record_detection", {
      p_scene: sceneId,
      p_observer: p.observer_character_id,
      p_hidden: p.hidden_character_id,
      p_success: d.success,
      p_roll: { tested: d.tested, observer: d.observerRoll ?? null, hidden: d.hiddenRoll ?? null },
    });
  }
}

interface RecognitionPair {
  observer_character_id: string;
  persona_id: string;
  linked_persona_id: string;
  level: number;
  cover: "none" | "disguise" | "mask";
  strength: number;
  same_face: boolean;
  bearer_character_id: string;
}

/** Igenkänning vid möte: känner någon igen ansiktet under ett annat namn? Ger en misstanke, aldrig mer. */
export async function runRecognitions(db: SupabaseClient, sceneId: string): Promise<void> {
  const { data } = await db.rpc("pending_recognitions", { p_scene: sceneId });
  const pairs = (data ?? []) as RecognitionPair[];
  if (pairs.length === 0) return;
  const ids = [...new Set(pairs.flatMap((p) => [p.observer_character_id, p.bearer_character_id]))];
  const [{ data: chars }, { data: sheets }] = await Promise.all([
    db
      .from("character")
      .select("id, kind, true_generation, temp_generation, domitor_character_id")
      .in("id", ids),
    db.from("character_sheet").select("*").in("character_id", ids),
  ]);
  const sheetOf = (id: string) => {
    const c = chars?.find((x) => x.id === id) as CharacterRow | undefined;
    const s = sheets?.find((x) => x.character_id === id) as SheetRow | undefined;
    return c && s ? toSheet(c, s) : null;
  };
  const rng = cryptoRng();
  for (const p of pairs) {
    const o = sheetOf(p.observer_character_id);
    const bearer = sheetOf(p.bearer_character_id);
    if (!o || !bearer) continue;
    const r = recognize(
      o,
      p.level,
      { sameAppearance: p.same_face, cover: p.cover, strength: p.strength },
      rng,
      bearer,
    );
    await db.rpc("record_recognition", {
      p_scene: sceneId,
      p_observer: p.observer_character_id,
      p_persona: p.persona_id,
      p_linked: p.linked_persona_id,
      p_recognized: r.recognized,
      p_through_mask: r.sawThroughMask === true,
    });
  }
}
