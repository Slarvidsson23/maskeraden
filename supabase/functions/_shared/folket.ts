// Människorna i tillgångarna (12 december): föreståndaren på varje rörelse har ett lynne, en lojalitet, en rädsla,
// en tillit och en aning om vem som äger stället. Folk-biblioteket i regelmotorn räknar; här läses och sparas måtten.
import { businessBySlug, staffOf, temperamentOf } from "../../../packages/content/src/index.ts";
import {
  applyOwnerAct,
  chapterReaction,
  fearFrom,
  OWNER_ACTS,
  ownerLine,
  reactionNotice,
  stanceOf,
  staffLeaves,
  staffLeftNotice,
  type ExtractionLevel,
  type Knows,
  type OwnerAct,
  type PersonState,
} from "../../../packages/rules-engine/src/index.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";

export interface KeeperRow {
  slug: string;
  name: string;
  extraction: ExtractionLevel;
  keeper_loyalty: number;
  keeper_trust: number;
  keeper_threat: number;
  keeper_knows: Knows;
}

export const isOwnerAct = (x: unknown): x is OwnerAct => typeof x === "string" && x in OWNER_ACTS;

/** Föreståndaren som person: rädslan är uttagets plus hoten. */
export function keeperOf(row: KeeperRow): PersonState {
  return {
    kind: "forestandare",
    temperament: temperamentOf(row.slug),
    loyalty: row.keeper_loyalty,
    fear: Math.min(5, fearFrom(row.extraction, 0) + row.keeper_threat),
    trust: row.keeper_trust,
    knows: row.keeper_knows,
  };
}

/** Det spelaren ser om föreståndaren: vad hen säger om ägaren och var hen står. */
export function keeperView(row: KeeperRow) {
  const name = businessBySlug(row.slug)?.keeper.name ?? "Föreståndaren";
  const p = keeperOf(row);
  return { name, stance: stanceOf(p), line: ownerLine(name, p), knows: p.knows, trust: p.trust };
}

const COLUMNS = "slug, name, extraction, keeper_loyalty, keeper_trust, keeper_threat, keeper_knows";
const REACT_COLUMNS = `${COLUMNS}, staff_turnover`;

/** Rollen gör något med föreståndaren. Svarar med föreståndarens nya läge, eller varför hen sa nej. */
export async function keeperAct(db: SupabaseClient, characterId: string, slug: string, act: OwnerAct) {
  const { data: row, error } = await db
    .from("business")
    .select(COLUMNS)
    .eq("slug", slug)
    .eq("owner_character_id", characterId)
    .maybeSingle();
  if (error) return { error };
  if (!row) return { refused: "Den rörelsen är inte din." };
  const r = row as KeeperRow;
  const before = keeperOf(r);
  const { person, refused } = applyOwnerAct(before, act);
  if (refused) return { refused, keeper: keeperView(r) };
  const base = fearFrom(r.extraction, 0);
  const next: KeeperRow = {
    ...r,
    keeper_loyalty: person.loyalty,
    keeper_trust: person.trust,
    keeper_threat: Math.max(0, Math.min(5, person.fear - base)),
    keeper_knows: person.knows,
  };
  const { error: e2 } = await db.rpc("business_keeper_act", {
    p_character: characterId,
    p_slug: slug,
    p_act: act,
    p_loyalty: next.keeper_loyalty,
    p_trust: next.keeper_trust,
    p_threat: next.keeper_threat,
    p_knows: next.keeper_knows,
    p_deed: OWNER_ACTS[act].deed ?? null,
  });
  if (e2) return { error: e2 };
  return { keeper: keeperView(next) };
}

/** Kapitelskiftet: varje föreståndare gör det hens läge säger, en gång per kapitel. */
export async function keepersReact(db: SupabaseClient, characterId: string): Promise<void> {
  const { data } = await db.from("business").select(REACT_COLUMNS).eq("owner_character_id", characterId);
  for (const row of (data ?? []) as (KeeperRow & { staff_turnover: number })[]) {
    const p = keeperOf(row);
    const r = chapterReaction(p);
    const name = businessBySlug(row.slug)?.keeper.name ?? "Föreståndaren";
    await db.rpc("business_keeper_react", {
      p_character: characterId,
      p_slug: row.slug,
      p_kind: r.kind,
      p_text: reactionNotice(name, row.name, r.kind) ?? "",
      p_deed: r.deed ?? null,
    });
    // Personalen: går med föreståndaren, eller går när uttaget är hårt och föreståndaren inte håller.
    const now = staffOf(row.slug, row.staff_turnover);
    const next = staffOf(row.slug, row.staff_turnover + 1);
    if (!now || !next) continue;
    const left = staffLeaves(p, row.extraction, r.kind === "slutar");
    await db.rpc("business_staff_react", {
      p_character: characterId,
      p_slug: row.slug,
      p_left: left,
      p_text: left ? staffLeftNotice(now.name, next.name, row.name) : "",
    });
  }
}
