// Jakt: används både av spelarens jakt och av rutinerna.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import {
  cryptoRng,
  DEFAULT_PROFILE,
  ENGINE_VERSION,
  generationLimits,
  hunt,
  isDenied,
  huntConsequences,
  huntPreview,
  type HuntMethodId,
  type HuntPreview,
  type HuntRights,
} from "../../../packages/rules-engine/src/index.ts";
import { problem } from "./http.ts";
import { toSheet, type CharacterRow, type SheetRow } from "./sheet.ts";
import { dbError } from "./supabase.ts";

export interface HuntRequest {
  areaId: string;
  method: HuntMethodId;
  /** Önskat antal blodpunkter. 0 eller mindre betyder "så mycket som ryms". */
  desired: number;
  willpower: boolean;
  idempotencyKey: string;
  /** En rutin använder förra nattens timmar och skickar ingen egen notis. */
  viaRoutine?: boolean;
}

/** Det spelaren ser av en jakt. Samma form för en ny jakt och för en som redan var sparad under nyckeln. */
export interface HuntView {
  area: string;
  blood: number;
  result: string;
  complication: string | null;
  lost_control: boolean | string | null;
  humanity_check: boolean | string | null;
}

export type HuntResult =
  | { data: { result: HuntView; replayed?: boolean; conscience?: string | null } }
  | { response: Response; reason?: string };

export async function runHunt(db: SupabaseClient, characterId: string, r: HuntRequest): Promise<HuntResult> {
  // Ett omsänt anrop efter ett tappat svar: samma utfall, inga nya tärningar och ingen ny timme.
  const { data: replay, error: replayError } = await db.rpc("hunt_replay", {
    p_character: characterId,
    p_key: r.idempotencyKey,
  });
  if (replayError) return { response: dbError(replayError) };
  if (replay) return { data: replay as { result: HuntView; replayed: boolean } };
  const [{ data: c }, { data: s }, { data: area }, { data: persona }] = await Promise.all([
    db
      .from("character")
      .select("id, kind, chronicle_id, true_clan, true_generation, temp_generation, domitor_character_id")
      .eq("id", characterId)
      .single(),
    db.from("character_sheet").select("*").eq("character_id", characterId).single(),
    db
      .from("area")
      .select(
        "id, name, status, hunt_difficulty, capacity_left, exposure, district:district_id (chronicle_id)",
      )
      .eq("id", r.areaId)
      .maybeSingle(),
    db.from("persona").select("id").eq("character_id", characterId).eq("is_primary", true).single(),
  ]);
  if (!c || !s || !persona) return { response: problem("NOT_FOUND", "Rollpersonen finns inte.") };
  const district = area?.district as unknown as { chronicle_id: string } | null;
  if (!area || district?.chronicle_id !== c.chronicle_id)
    return { response: problem("NOT_FOUND", "Området finns inte.") };
  if (c.kind !== "vampire") return { response: problem("DENIED", "Bara vampyrer jagar blod.") };
  const { data: grounds } = await db.rpc("hunting_grounds", { p_character: characterId });
  const ground = (
    grounds as { area_id: string; rights: HuntRights; failures_tonight: number }[] | null
  )?.find((g) => g.area_id === area.id);
  // Jakträtten beräknas på ett enda ställe, hunt_rights() i databasen, som kartan och jaktmarkerna också använder.
  const rights: HuntRights = ground?.rights ?? "none";
  // Rutiner jagar bara på allmänningar och i egen domän.
  if (r.viaRoutine && rights !== "commons" && rights !== "domain") {
    const reason = "En rutin jagar bara på en allmänning eller i din egen domän.";
    return { response: problem("DENIED", reason), reason };
  }
  const sheet = toSheet(c as CharacterRow, s as SheetRow);
  const generation = c.temp_generation ?? c.true_generation ?? 13;
  const bloodMax = generationLimits(generation).maxBlood;
  const desired =
    Number.isInteger(r.desired) && r.desired > 0 ? r.desired : Math.max(0, bloodMax - sheet.bloodCur);
  const bg = (s.backgrounds ?? {}) as Record<string, number>;
  const out = hunt(
    {
      sheet,
      clan: c.true_clan ?? "",
      bloodMax,
      selfControl: Number((s.virtues as Record<string, number>)?.self_control ?? 1),
      area: {
        huntDifficulty: area.hunt_difficulty,
        capacityLeft: area.capacity_left,
        exposure: area.exposure,
      },
      rights,
      method: r.method,
      desired,
      failuresTonight: ground?.failures_tonight ?? 0,
      willpower: r.willpower,
      backgrounds: { fame: bg.fame ?? 0, domain: bg.domain ?? 0, herd: bg.herd ?? 0 },
    },
    cryptoRng(),
  );
  if (isDenied(out))
    return { response: problem("DENIED", out.reason, { reason: out.code }), reason: out.reason };
  const { data, error } = await db.rpc("record_hunt", {
    p: {
      idempotency_key: r.idempotencyKey,
      character_id: characterId,
      persona_id: persona.id,
      area_id: area.id,
      method: r.method,
      desired,
      willpower: r.willpower,
      blood_max: bloodMax,
      profile_version: DEFAULT_PROFILE.version,
      engine_version: ENGINE_VERSION,
      rng_ref: "webcrypto",
      via_routine: r.viaRoutine === true,
      outcome: out,
    },
  });
  if (error) return { response: dbError(error) };
  const saved = data as { result: HuntView; replayed?: boolean };
  // Tjuvjakt får en följd som syns direkt (fjärde omtestet): sheriffen hör om det, och nästa gång minns hon.
  if (!saved.replayed && rights === "none")
    await poached(db, characterId, area.id as string, area.name as string, r.idempotencyKey);
  // Det som faktiskt hände med människan bedöms som i en berättelse: samma gärning, samma följd (M2).
  if (!saved.replayed && (out.vessel === "dead" || out.vessel === "hospital")) {
    const [{ data: vows }, { data: tie }] = await Promise.all([
      db.from("vow").select("key").eq("character_id", characterId).is("broken_at", null),
      db.from("character").select("tie_name").eq("id", characterId).single(),
    ]);
    const moral = huntConsequences(
      out.vessel,
      {
        humanity: sheet.humanity,
        conscience: Number((s.virtues as Record<string, number> | null)?.conscience ?? 1),
        vows: (vows ?? []).map((v) => v.key as string),
        tieName: (tie?.tie_name as string | null) ?? null,
      },
      cryptoRng(),
    );
    if (moral.effects.length)
      await db.rpc("apply_story_effects", {
        p_character: characterId,
        p_effects: moral.effects,
        p_area_slug: null,
        p_blood_max: bloodMax,
        p_title: "Jakten",
        p_source: "jakt",
      });
    return { data: { ...saved, conscience: moral.conscience?.result ?? null } };
  }
  return { data: saved };
}

/** Förutsättningarna före en jakt: pott, svårighet och skälen. Inga tärningar, ingen tid. */
export async function previewHunt(
  db: SupabaseClient,
  characterId: string,
  areaId: string,
  method: HuntMethodId,
): Promise<{ data: HuntPreview } | { response: Response }> {
  const [{ data: c }, { data: s }, { data: area }, { data: grounds }] = await Promise.all([
    db.from("character").select("*").eq("id", characterId).single(),
    db.from("character_sheet").select("*").eq("character_id", characterId).single(),
    db
      .from("area")
      .select("id, hunt_difficulty, capacity_left, exposure, district:district_id (chronicle_id)")
      .eq("id", areaId)
      .maybeSingle(),
    db.rpc("hunting_grounds", { p_character: characterId }),
  ]);
  if (!c || !s) return { response: problem("NOT_FOUND", "Rollpersonen finns inte.") };
  const district = area?.district as unknown as { chronicle_id: string } | null;
  if (!area || district?.chronicle_id !== c.chronicle_id)
    return { response: problem("NOT_FOUND", "Området finns inte.") };
  const ground = (
    grounds as { area_id: string; rights: HuntRights; failures_tonight: number }[] | null
  )?.find((g) => g.area_id === area.id);
  const sheet = toSheet(c as CharacterRow, s as SheetRow);
  const bg = (s.backgrounds ?? {}) as Record<string, number>;
  const out = huntPreview({
    sheet,
    clan: c.true_clan ?? "",
    bloodMax: generationLimits(c.temp_generation ?? c.true_generation ?? 13).maxBlood,
    selfControl: Number((s.virtues as Record<string, number>)?.self_control ?? 1),
    area: { huntDifficulty: area.hunt_difficulty, capacityLeft: area.capacity_left, exposure: area.exposure },
    rights: ground?.rights ?? "none",
    method,
    failuresTonight: ground?.failures_tonight ?? 0,
    backgrounds: { fame: bg.fame ?? 0, domain: bg.domain ?? 0, herd: bg.herd ?? 0 },
  });
  if (isDenied(out)) return { response: problem("DENIED", out.reason, { reason: out.code }) };
  return { data: out };
}

/**
 * Rollen jagade där ingen har gett henne rätt. Första gången i ett område får hon en varning från sheriffen;
 * varje gång sjunker sheriffens inställning ett steg. Beskedet står i nattloggen.
 */
async function poached(
  db: SupabaseClient,
  characterId: string,
  areaId: string,
  areaName: string,
  key: string,
): Promise<void> {
  const effects = [{ type: "npc", npc: "ruth", delta: -1, note: `Jagade i ${areaName} utan rätt.` }];
  const first = await db.rpc("npc_move", {
    p_character: characterId,
    p_key: `tjuvjakt:${areaId}`,
    p_npc: "ruth",
    p_text: `Ruth har fått höra att du jagade i ${areaName}. Ingen har gett dig rätt att jaga där. ”En gång är okunskap”, låter hon hälsa. ”Nästa gång är det ett ärende vid hovet.”`,
    p_sms: null,
    p_effects: effects,
    p_blood_max: 10,
  });
  if (!first.error) return;
  await db.rpc("npc_move", {
    p_character: characterId,
    p_key: `tjuvjakt:${areaId}:${key}`,
    p_npc: "ruth",
    p_text: `Du jagade i ${areaName} igen, utan rätt. Ruth har skrivit upp det. Hon har inte sagt något, och det är värre.`,
    p_sms: null,
    p_effects: effects,
    p_blood_max: 10,
  });
}
