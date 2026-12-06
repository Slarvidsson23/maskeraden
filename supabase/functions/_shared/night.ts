// Natten: nattkostnaden vid nattens första aktivitet, och nattens arbete (rutiner och spårupptäckt) som körs
// vid nattbytet av arbetaren i functions/night, eller vid nattens första aktivitet om arbetaren inte hunnit.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import {
  cryptoRng,
  HUNT_METHODS,
  business,
  discoverTrace,
  HOUND_POOL,
  isKnowledge,
  watcherPool,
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
}

interface RoutineRow {
  id: string;
  kind: "hunt" | "train" | "business";
  params: Record<string, unknown>;
}

export const ROUTINE_HOURS = { hunt: 1, train: 2, business: 2 } as const;

const label = (key: string) => (TRAIT_LABEL as Record<string, string>)[key] ?? key;

/** Returnerar ett felsvar, eller null om allt gick bra. */
export async function touchNight(db: SupabaseClient, characterId: string): Promise<Response | null> {
  const { data, error } = await db.rpc("touch_night", { p_character: characterId });
  if (error) return dbError(error);
  const t = data as Touch;
  if (t.charged) {
    // Nattens arbete körs vid nattbytet. Om arbetaren inte hunnit med den här rollpersonen än görs det nu,
    // på samma sätt och utan dubbel verkan.
    try {
      await runPendingNightWork(db, characterId);
    } catch (e) {
      // Det får aldrig stoppa spelarens egen handling.
      console.error("night work", e);
    }
  }
  return null;
}

interface NightWork {
  character_id: string;
  night_id: string;
  hours: number;
}

/** Ta och gör väntande nattarbete, för en rollperson eller för alla. Returnerar antalet klara. */
export async function runPendingNightWork(db: SupabaseClient, characterId: string | null, limit = 20) {
  const { data, error } = await db.rpc("claim_night_work", { p_character: characterId, p_limit: limit });
  if (error) throw error;
  let done = 0;
  for (const w of (data ?? []) as NightWork[]) {
    try {
      await runTraceChecks(db, w.character_id);
      await runRoutines(db, w.character_id, w.night_id, w.hours);
      done++;
    } catch (e) {
      // Raden tas igen om fem minuter. Steg som redan är gjorda görs inte om.
      console.error("night work", w.character_id, e);
    }
  }
  return done;
}

const truthy = (v: unknown) => v === true || v === "true";

/** Deterministisk nyckel för en rutinjakt: samma natt och rutin ger alltid samma nyckel. */
export async function routineKey(nightId: string, routineId: string): Promise<string> {
  const hash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`routine:${nightId}:${routineId}`)),
  );
  hash[6] = (hash[6]! & 0x0f) | 0x50;
  hash[8] = (hash[8]! & 0x3f) | 0x80;
  const hex = [...hash.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

type Line = { kind: string; text: string };

/**
 * Kör rutinerna på en natts överblivna timmar. Varje steg verkställs högst en gång per natt: ett steg som redan
 * är gjort läses tillbaka, så att en avbruten körning kan tas om. Rapporten skickas en gång.
 */
export async function runRoutines(db: SupabaseClient, characterId: string, nightId: string, hours: number) {
  const { data: routines } = await db
    .from("routine")
    .select("id, kind, params")
    .eq("character_id", characterId)
    .eq("active", true)
    .order("created_at");
  const lines: Line[] = [];
  const pause: { id: string; reason: string }[] = [];
  let left = hours;

  for (const r of (routines ?? []) as RoutineRow[]) {
    const cost = ROUTINE_HOURS[r.kind];
    if (left < cost) {
      lines.push({ kind: r.kind, text: "Natten räckte inte till den här rutinen." });
      continue;
    }
    left -= cost;
    const { data: done } = await db.rpc("routine_step_get", {
      p_character: characterId,
      p_night: nightId,
      p_routine: r.id,
    });
    const step = (done ?? null) as { line: Line[]; pause: string | null } | null;
    const result = step ?? (await runStep(db, characterId, nightId, r));
    lines.push(...result.line);
    if (result.pause) pause.push({ id: r.id, reason: result.pause });
  }
  await db.rpc("finish_night_work", {
    p_character: characterId,
    p_night: nightId,
    p_lines: lines,
    p_pause: pause,
  });
}

async function runStep(
  db: SupabaseClient,
  characterId: string,
  nightId: string,
  r: RoutineRow,
): Promise<{ line: Line[]; pause: string | null }> {
  const save = async (line: Line[], pause: string | null) => {
    await db.rpc("routine_step_done", {
      p_character: characterId,
      p_night: nightId,
      p_routine: r.id,
      p_line: line,
      p_pause: pause,
    });
    return { line, pause };
  };

  if (r.kind === "hunt") {
    const method = (r.params.method as HuntMethodId) ?? "streetwise";
    if (!(method in HUNT_METHODS) || typeof r.params.areaId !== "string")
      return save([], "Rutinen saknar område eller sätt att jaga.");
    const out = await runHunt(db, characterId, {
      areaId: r.params.areaId,
      method,
      desired: 0,
      willpower: false,
      idempotencyKey: await routineKey(nightId, r.id),
      viaRoutine: true,
    });
    if ("response" in out) {
      const why = out.reason ?? "Jakten blev inte av.";
      return save([{ kind: "hunt", text: `Jakten blev inte av: ${why}` }], why);
    }
    const v = out.data.result;
    const line: Line[] = [
      {
        kind: "hunt",
        text:
          Number(v.blood) > 0
            ? `Du jagade i ${v.area} och fick ${v.blood} blod.`
            : `Du jagade i ${v.area} men fick inget blod.`,
      },
    ];
    let why: string | null = null;
    if (v.complication || truthy(v.lost_control) || truthy(v.humanity_check)) {
      why = truthy(v.lost_control)
        ? "Hungern tog över under jakten."
        : v.complication === "witness"
          ? "Någon såg dig."
          : v.complication === "camera"
            ? "En kamera kan ha fångat dig."
            : "Bytet gjorde motstånd.";
      line.push({ kind: "hunt", text: `${why} Rutinen är pausad tills du har sett över den.` });
    }
    return save(line, why);
  }

  const [{ data: c }, { data: s }] = await Promise.all([
    db
      .from("character")
      .select("id, kind, true_generation, temp_generation, domitor_character_id")
      .eq("id", characterId)
      .single(),
    db.from("character_sheet").select("*").eq("character_id", characterId).single(),
  ]);
  if (!c || !s) return { line: [], pause: null };
  const sheet = toSheet(c as CharacterRow, s as SheetRow);

  if (r.kind === "business") {
    const resources = Number((s.backgrounds as Record<string, number> | null)?.resources ?? 0);
    const out = business(
      sheet,
      resources,
      r.params.style === "manipulation" ? "manipulation" : "intelligence",
      cryptoRng(),
    );
    const line: Line[] = [
      {
        kind: "business",
        text: out.capital > 0 ? `Affärerna gav ${out.capital} K.` : "Affärerna gick inte ihop i natt.",
      },
    ];
    const why = out.roll.result === "botch" ? "En affär gick snett." : null;
    if (why) line.push({ kind: "business", text: "En affär gick snett. Rutinen är pausad." });
    const { error } = await db.rpc("routine_business", {
      p_character: characterId,
      p_night: nightId,
      p_routine: r.id,
      p_capital: out.capital * 100,
      p_line: line,
      p_pause: why,
    });
    if (error) throw error;
    return (await readStep(db, characterId, nightId, r.id)) ?? { line, pause: why };
  }

  const ability = String(r.params.ability ?? "");
  if (!ability) return save([], "Rutinen saknar förmåga att öva.");
  const { data: haven } = await db
    .from("haven")
    .select("rooms")
    .eq("character_id", characterId)
    .maybeSingle();
  const current = sheet.abilities[ability] ?? 0;
  const t = train(
    sheet,
    ability,
    { room: (haven?.rooms ?? []).includes(isKnowledge(ability) ? "library" : "training") },
    cryptoRng(),
  );
  const line: Line[] = [
    {
      kind: "train",
      text:
        t.gained > 0
          ? `Du övade ${label(ability)} och kom ${t.gained} steg närmare.`
          : `Du övade ${label(ability)} utan att komma framåt.`,
    },
  ];
  const why = t.roll.result === "botch" ? "Övningen gick illa." : null;
  if (why) line.push({ kind: "train", text: "Övningen gick illa. Rutinen är pausad." });
  const { error } = await db.rpc("routine_training", {
    p_character: characterId,
    p_night: nightId,
    p_routine: r.id,
    p_ability: ability,
    p_target: current + 1,
    p_threshold: trainingThreshold(current),
    p_gained: t.gained,
    p_roll: t.roll,
    p_line: line,
    p_pause: why,
  });
  if (error) throw error;
  return (await readStep(db, characterId, nightId, r.id)) ?? { line, pause: why };
}

/** Det steg som faktiskt sparades, om två körningar möttes. */
async function readStep(db: SupabaseClient, characterId: string, nightId: string, routineId: string) {
  const { data } = await db.rpc("routine_step_get", {
    p_character: characterId,
    p_night: nightId,
    p_routine: routineId,
  });
  return (data ?? null) as { line: Line[]; pause: string | null } | null;
}

/** Upptäckt av spår: domäninnehavarens vakter och sheriffens hundar, en gång per spår och natt. */
export async function runTraceChecks(db: SupabaseClient, characterId: string) {
  const { data } = await db.rpc("pending_trace_checks", { p_character: characterId });
  const rows = (data ?? []) as { trace_id: string; severity: number; hound: boolean }[];
  if (rows.length === 0) return;
  const [{ data: c }, { data: s }] = await Promise.all([
    db
      .from("character")
      .select("id, kind, true_generation, temp_generation, domitor_character_id")
      .eq("id", characterId)
      .single(),
    db.from("character_sheet").select("*").eq("character_id", characterId).single(),
  ]);
  if (!c || !s) return;
  const own = watcherPool(toSheet(c as CharacterRow, s as SheetRow));
  const rng = cryptoRng();
  for (const t of rows) {
    const r = discoverTrace({ pool: t.hound ? HOUND_POOL : own, hound: t.hound }, t.severity, rng);
    await db.rpc("record_trace_check", {
      p_character: characterId,
      p_trace: t.trace_id,
      p_found: r.result === "success",
      p_hound: t.hound,
    });
  }
}
