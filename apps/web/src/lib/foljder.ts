/**
 * Följderna för människorna (Mänsklighet och korrigeringsplan, 12 dec): vad rollen själv såg hända med någon på en
 * plats. Raden visas på platsens kort, så att den som kommer tillbaka ser vad som har förändrats. Bara rollens egna
 * rader går att läsa (RLS); det personen själv tänker visas aldrig här.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

export type TraceKind = "hjalp" | "skada" | "lofte" | "mote";

export interface PersonTrace {
  person: string;
  place: string;
  kind: TraceKind;
  note: string;
  created_at: string;
}

/** Hur följden ska läsas, i ord och inte bara färg. */
export const TRACE_LABEL: Record<TraceKind, string> = {
  hjalp: "fick hjälp",
  skada: "drabbades",
  lofte: "väntar på ett löfte",
  mote: "minns mötet",
};

/** Den senaste raden per plats, nyast först. */
export function latestByPlace(rows: readonly PersonTrace[]): Record<string, PersonTrace> {
  const out: Record<string, PersonTrace> = {};
  const sorted = [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
  for (const r of sorted) if (!out[r.place]) out[r.place] = r;
  return out;
}

export function usePersonTraces(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [traces, setTraces] = useState<Record<string, PersonTrace>>({});
  useEffect(() => {
    if (!client || !characterId) return;
    client
      .from("person_trace")
      .select("person, place, kind, note, created_at")
      .eq("character_id", characterId)
      .order("created_at", { ascending: false })
      .limit(60)
      .then(({ data }) => setTraces(latestByPlace((data ?? []) as PersonTrace[])));
  }, [client, characterId, refresh]);
  return traces;
}

/** Alla rollens följder, nyast först, för listan över dem hon har påverkat. */
export function usePersonLedger(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [rows, setRows] = useState<PersonTrace[] | null>(null);
  useEffect(() => {
    if (!client || !characterId) return;
    client
      .from("person_trace")
      .select("person, place, kind, note, created_at")
      .eq("character_id", characterId)
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data }) => setRows((data ?? []) as PersonTrace[]));
  }, [client, characterId, refresh]);
  return rows;
}
