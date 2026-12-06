/** Läsningar för berättelser i staden: öppningar, kunskap, bevis och bifigurer man har mött. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { rpc } from "./rpc.ts";

export interface Opening {
  id: string;
  from_label: string;
  title: string;
  body: string;
  place: string | null;
  cost_hours: number;
  deadline: string;
}

export interface Fact {
  id: string;
  title: string;
  body: string;
  certainty: "säker" | "trolig" | "hörsägen";
  source: string;
  created_at: string;
}

export interface HeldEvidence {
  id: string;
  summary: string;
  body: string | null;
  points_to: string | null;
  source: string;
  created_at: string;
}

export interface KnownNpc {
  name: string;
  short_desc: string;
  attitude: number;
  word: string;
  history: { at: string; note: string }[];
  updated_at: string;
}

export function useOpenings(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [openings, setOpenings] = useState<Opening[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "my_openings", { p_character: characterId }).then(({ data }) =>
      setOpenings((data ?? []) as Opening[]),
    );
  }, [client, characterId, refresh]);
  return openings;
}

/** Det rollen vet, de bevis hon har och de bifigurer hon har mött. */
export function useCityKnowledge(
  client: SupabaseClient | null,
  characterId: string | null,
  refresh: unknown,
) {
  const [facts, setFacts] = useState<Fact[]>([]);
  const [evidence, setEvidence] = useState<HeldEvidence[]>([]);
  const [npcs, setNpcs] = useState<KnownNpc[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    const c = { p_character: characterId };
    rpc(client, "known_facts", c).then(({ data }) => setFacts((data ?? []) as Fact[]));
    rpc(client, "my_evidence", c).then(({ data }) => setEvidence((data ?? []) as HeldEvidence[]));
    rpc(client, "my_npcs", c).then(({ data }) => setNpcs((data ?? []) as KnownNpc[]));
  }, [client, characterId, refresh]);
  return { facts, evidence, npcs };
}

export interface Season {
  number: number;
  title: string;
  summary: string;
  chapter: number;
}

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
export const roman = (n: number) => ROMAN[n] ?? String(n);

/** Säsongen som pågår, med kapitlet i säsongen. Null om ingen säsong pågår. */
export function useSeason(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [season, setSeason] = useState<Season | null>(null);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "current_season", { p_character: characterId }).then(({ data }) =>
      setSeason(((data ?? [])[0] as Season | undefined) ?? null),
    );
  }, [client, characterId, refresh]);
  return season;
}
