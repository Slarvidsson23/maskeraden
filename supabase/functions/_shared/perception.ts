// Upptäcktsprov för dolda deltagare. Körs av spelservern när någon går in i en scen eller gömmer sig.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import { cryptoRng, detect } from "../../../packages/rules-engine/src/index.ts";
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
