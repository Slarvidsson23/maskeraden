import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";

export type SessionState =
  { status: "loading" } | { status: "signed_out" } | { status: "signed_in"; session: Session };

export function useSession(client: SupabaseClient | null): SessionState {
  const [state, setState] = useState<SessionState>(client ? { status: "loading" } : { status: "signed_out" });
  useEffect(() => {
    if (!client) return;
    let active = true;
    client.auth.getSession().then(({ data }) => {
      if (active)
        setState(data.session ? { status: "signed_in", session: data.session } : { status: "signed_out" });
    });
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setState(session ? { status: "signed_in", session } : { status: "signed_out" });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [client]);
  return state;
}

export interface MyCharacter {
  id: string;
  kind: "vampire" | "ghoul" | "mortal_pc";
  status: string;
  true_clan: string | null;
  true_generation: number | null;
  persona: { id: string; display_name: string; epithet: string | null; is_primary: boolean }[];
  character_sheet: {
    disciplines: Record<string, number>;
    blood_cur: number;
    willpower_cur: number;
    willpower_perm: number;
    humanity: number;
  } | null;
}

/** Spelarens egna rollpersoner. RLS ser till att inga andra kommer med. */
export function useMyCharacters(client: SupabaseClient | null, signedIn: boolean) {
  const [characters, setCharacters] = useState<MyCharacter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(() => {
    if (!client || !signedIn) return;
    client
      .from("character")
      .select(
        // persona har flera vägar till character (direkt, och via recognition och scene_participant),
        // så relationen måste namnges.
        "id, kind, status, true_clan, true_generation, " +
          "persona!persona_character_id_fkey (id, display_name, epithet, is_primary), " +
          "character_sheet (disciplines, blood_cur, willpower_cur, willpower_perm, humanity)",
      )
      .order("created_at")
      .then(({ data, error: e }) => {
        if (e) {
          console.error(e);
          setError("Det gick inte att hämta dina rollpersoner.");
          setCharacters([]);
        } else setCharacters((data ?? []) as unknown as MyCharacter[]);
      });
  }, [client, signedIn]);
  useEffect(reload, [reload]);
  return { characters, error, reload };
}
