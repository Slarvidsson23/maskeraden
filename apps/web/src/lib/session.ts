import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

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
  persona: { display_name: string; epithet: string | null; is_primary: boolean }[];
}

/** Spelarens egna rollpersoner. RLS ser till att inga andra kommer med. */
export function useMyCharacters(client: SupabaseClient | null, signedIn: boolean) {
  const [characters, setCharacters] = useState<MyCharacter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!client || !signedIn) return;
    client
      .from("character")
      .select("id, kind, status, true_clan, persona (display_name, epithet, is_primary)")
      .order("created_at")
      .then(({ data, error: e }) => {
        if (e) setError("Det gick inte att hämta dina rollpersoner.");
        else setCharacters((data ?? []) as MyCharacter[]);
      });
  }, [client, signedIn]);
  return { characters, error };
}
