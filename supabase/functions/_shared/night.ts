// Nattens första aktivitet: nattkostnaden dras och rutinerna körs på förra nattens överblivna timmar.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import {
  cryptoRng,
  HUNT_METHODS,
  isKnowledge,
  TRAIT_LABEL,
  train,
  trainingThreshold,
  type HuntMethodId,
} from "../../../packages/rules-engine/src/index.ts";
import { runHunt } from "./hunting.ts";
import { toSheet, type CharacterRow, type SheetRow } from "./sheet.ts";
import { dbError } from "./supabase.ts";

interface Touch {
  charged: boolean;
  night_id: string;
  prev_night_id: string | null;
  prev_hours_left: number | null;
}

interface RoutineRow {
  id: string;
  kind: "hunt" | "train";
  params: Record<string, unknown>;
}

export const ROUTINE_HOURS = { hunt: 1, train: 2 } as const;

const label = (key: string) => (TRAIT_LABEL as Record<string, string>)[key] ?? key;

/** Returnerar ett felsvar, eller null om allt gick bra. */
export async function touchNight(db: SupabaseClient, characterId: string): Promise<Response | null> {
  const { data, error } = await db.rpc("touch_night", { p_character: characterId });
  if (error) return dbError(error);
  const t = data as Touch;
  if (t.charged && t.prev_night_id && (t.prev_hours_left ?? 0) > 0) {
    try {
      await runRoutines(db, characterId, t.night_id, t.prev_hours_left ?? 0);
    } catch (e) {
      // En rutin som går fel får aldrig stoppa spelarens egen handling.
      console.error("routines", e);
    }
  }
  return null;
}

export async function runRoutines(db: SupabaseClient, characterId: string, nightId: string, hours: number) {
  const { data: routines } = await db
    .from("routine")
    .select("id, kind, params")
    .eq("character_id", characterId)
    .eq("active", true)
    .order("created_at");
  if (!routines?.length) return;
  const lines: { kind: string; text: string }[] = [];
  const pause: { id: string; reason: string }[] = [];
  let left = hours;

  for (const r of routines as RoutineRow[]) {
    const cost = ROUTINE_HOURS[r.kind];
    if (left < cost) {
      lines.push({ kind: r.kind, text: "Natten räckte inte till den här rutinen." });
      continue;
    }
    left -= cost;
    if (r.kind === "hunt") {
      const method = (r.params.method as HuntMethodId) ?? "streetwise";
      if (!(method in HUNT_METHODS) || typeof r.params.areaId !== "string") {
        pause.push({ id: r.id, reason: "Rutinen saknar område eller sätt att jaga." });
        continue;
      }
      const out = await runHunt(db, characterId, {
        areaId: r.params.areaId,
        method,
        desired: 0,
        willpower: false,
        idempotencyKey: crypto.randomUUID(),
        viaRoutine: true,
      });
      if ("response" in out) {
        lines.push({
          kind: "hunt",
          text: `Jakten blev inte av: ${out.reason ?? "området gick inte att jaga i."}`,
        });
        pause.push({ id: r.id, reason: out.reason ?? "Jakten blev inte av." });
        continue;
      }
      const o = out.outcome;
      lines.push({
        kind: "hunt",
        text:
          o.blood > 0
            ? `Du jagade i ${out.areaName} och fick ${o.blood} blod.`
            : `Du jagade i ${out.areaName} men fick inget blod.`,
      });
      if (o.complication || o.hunger.lostControl || o.humanityCheck) {
        const why = o.hunger.lostControl
          ? "Hungern tog över under jakten."
          : o.complication === "witness"
            ? "Någon såg dig."
            : o.complication === "camera"
              ? "En kamera kan ha fångat dig."
              : "Bytet gjorde motstånd.";
        pause.push({ id: r.id, reason: why });
        lines.push({ kind: "hunt", text: `${why} Rutinen är pausad tills du har sett över den.` });
      }
    } else {
      const ability = String(r.params.ability ?? "");
      const [{ data: c }, { data: s }, { data: haven }] = await Promise.all([
        db
          .from("character")
          .select("id, kind, true_generation, temp_generation, domitor_character_id")
          .eq("id", characterId)
          .single(),
        db.from("character_sheet").select("*").eq("character_id", characterId).single(),
        db.from("haven").select("rooms").eq("character_id", characterId).maybeSingle(),
      ]);
      if (!c || !s || !ability) continue;
      const sheet = toSheet(c as CharacterRow, s as SheetRow);
      const current = sheet.abilities[ability] ?? 0;
      const t = train(
        sheet,
        ability,
        { room: (haven?.rooms ?? []).includes(isKnowledge(ability) ? "library" : "training") },
        cryptoRng(),
      );
      await db.rpc("record_training", {
        p_character: characterId,
        p_ability: ability,
        p_target: current + 1,
        p_threshold: trainingThreshold(current),
        p_gained: t.gained,
        p_hours: t.hours,
        p_via_routine: true,
        p_roll: t.roll,
      });
      lines.push({
        kind: "train",
        text:
          t.gained > 0
            ? `Du övade ${label(ability)} och kom ${t.gained} steg närmare.`
            : `Du övade ${label(ability)} utan att komma framåt.`,
      });
      if (t.roll.result === "botch") {
        pause.push({ id: r.id, reason: "Övningen gick illa." });
        lines.push({ kind: "train", text: "Övningen gick illa. Rutinen är pausad." });
      }
    }
  }
  await db.rpc("finish_routines", {
    p_character: characterId,
    p_night: nightId,
    p_lines: lines,
    p_pause: pause,
  });
}
