// Konflikt mellan spelare: spelservern läser rollbladen, låter regelmotorn räkna turen och sparar
// resultatet. Databasen avgör när en tur är redo och ser till att varje tur avgörs en gång.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import {
  conflictLimit,
  cryptoRng,
  DEFAULT_DECLARATION,
  initState,
  resolveConflictTurn,
  WEAPONS,
  weaponsFor,
  type Sheet,
  type ConflictGoal,
  type Declaration,
  type FighterState,
} from "../../../packages/rules-engine/src/index.ts";
import { json, problem } from "./http.ts";
import { dbError } from "./supabase.ts";
import { toSheet, type CharacterRow, type SheetRow } from "./sheet.ts";

export const weaponKey = (v: unknown): string => (typeof v === "string" && v in WEAPONS ? v : "hand");

async function sheets(db: SupabaseClient, ids: string[]) {
  const [{ data: chars }, { data: rows }] = await Promise.all([
    db
      .from("character")
      .select("id, kind, true_generation, temp_generation, domitor_character_id, consequence_level")
      .in("id", ids),
    db.from("character_sheet").select("*").in("character_id", ids),
  ]);
  return (id: string) => {
    const c = chars?.find((x) => x.id === id);
    const s = rows?.find((x) => x.character_id === id);
    if (!c || !s) return null;
    return {
      sheet: toSheet(c as CharacterRow, s as SheetRow),
      consequence: (c.consequence_level as number) ?? 2,
      carried: {
        agg: (s.health_agg as number) ?? 0,
        lethal: (s.health_lethal as number) ?? 0,
        bashing: (s.health_bashing as number) ?? 0,
      },
    };
  };
}

/** Starta en konflikt mot någon i scenen. Den som anfaller deklarerar sin första tur direkt. */
export async function startConflict(
  db: SupabaseClient,
  me: string,
  args: { sceneId: string; personaId: string; goal: ConflictGoal; weapon: string; declaration: Declaration },
): Promise<Response> {
  const { data: target } = await db
    .from("scene_participant")
    .select("character_id")
    .eq("scene_id", args.sceneId)
    .eq("persona_id", args.personaId)
    .is("left_at", null)
    .maybeSingle();
  if (!target) return problem("DENIED", "Hen är inte här.");
  const of = await sheets(db, [me, target.character_id as string]);
  const a = of(me);
  const b = of(target.character_id as string);
  if (!a || !b) return problem("DENIED", "Hen är inte här.");
  const { data, error } = await db.rpc("start_conflict", {
    p_character: me,
    p_scene: args.sceneId,
    p_target_persona: args.personaId,
    p_goal: args.goal,
    p_limit: conflictLimit(args.goal, b.consequence),
    p_a_state: initState(
      { name: "a", sheet: a.sheet, weapon: WEAPONS.hand!, tactic: "anfall", useBlood: true },
      a.carried,
    ),
    p_b_state: initState(
      { name: "b", sheet: b.sheet, weapon: WEAPONS.hand!, tactic: "anfall", useBlood: true },
      b.carried,
    ),
    p_weapon: args.weapon,
    p_declaration: { ...args.declaration, weapon: args.weapon },
  });
  if (error) return dbError(error);
  return json({ conflictId: data }, 201);
}

interface ReadySide {
  character: string;
  weapon: string;
  state: FighterState;
  declaration: (Declaration & { weapon?: string }) | null;
}

/**
 * Lämna ett val (eller null för att be om att en tur vars tid har gått ut avgörs) och räkna turen om den
 * är redo. Har någon annan redan avgjort turen är det inget fel: den är avgjord.
 */
export async function advanceConflict(
  db: SupabaseClient,
  me: string,
  conflictId: string,
  turn: number,
  declaration: (Declaration & { weapon?: string }) | null,
): Promise<Response> {
  const { data, error } = await db.rpc("declare_in_conflict", {
    p_character: me,
    p_conflict: conflictId,
    p_turn: turn,
    p_declaration: declaration,
  });
  if (error) return dbError(error);
  const r = data as { ready: boolean; turn: number; limit: number; a: ReadySide; b: ReadySide };
  if (!r.ready) return json({ resolved: false }, 202);

  const of = await sheets(db, [r.a.character, r.b.character]);
  const sa = of(r.a.character);
  const sb = of(r.b.character);
  if (!sa || !sb) return problem("INTERNAL", "Rollbladet saknas.");
  const da = r.a.declaration ?? DEFAULT_DECLARATION;
  const dbb = r.b.declaration ?? DEFAULT_DECLARATION;
  // Ett vapen som kräver en Discipline (klor) blir nävarna för den som inte har den.
  const allowed = (k: string, sheet: Sheet) => (weaponsFor(sheet).includes(k) ? k : "hand");
  const wa = allowed(weaponKey(r.a.declaration?.weapon ?? r.a.weapon), sa.sheet);
  const wb = allowed(weaponKey(r.b.declaration?.weapon ?? r.b.weapon), sb.sheet);
  const A = { sheet: sa.sheet, weapon: WEAPONS[wa]!, state: r.a.state };
  const B = { sheet: sb.sheet, weapon: WEAPONS[wb]!, state: r.b.state };
  const out = resolveConflictTurn(A, B, da, dbb, r.turn, r.limit, cryptoRng());
  const { error: e2 } = await db.rpc("resolve_conflict_turn", {
    p_conflict: conflictId,
    p_turn: r.turn,
    p_a_state: A.state,
    p_b_state: B.state,
    p_a_weapon: wa,
    p_b_weapon: wb,
    p_lines: out.log.map((l) => l.text),
    p_winner: out.end?.winner ?? null,
    p_reason: out.end?.reason ?? null,
  });
  if (e2) {
    if ((e2.message ?? "").includes("CONFLICT_STALE")) return json({ resolved: true });
    return dbError(e2);
  }
  return json({ resolved: true, ended: out.end });
}
