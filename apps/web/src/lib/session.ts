import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { Q } from "./queries.ts";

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
  /** Rollpersonens stad. I enspelarläget har varje rollperson en egen. */
  chronicle_id: string;
  kind: "vampire" | "ghoul" | "mortal_pc";
  status: string;
  true_clan: string | null;
  true_generation: number | null;
  /** Förvandlad i Giovannikrönikan, men ingen har förklarat disciplinerna än. */
  disciplines_locked?: boolean;
  /** Hovets syn på rollen: ny, gäst, erkänd eller nekad. */
  court_standing?: "newcomer" | "guest" | "recognized" | "denied";
  /** Hur hovet räknar rollens ålder; inte blodets. */
  age_tier?: "fledgling" | "neonate" | "ancilla" | "elder";
  /** Den färdiga rollpersonens begrepp, eller det spelaren skrev. */
  concept?: string | null;
  /** Det rollen vill, och människan hon inte vill förlora. Väljs en gång, första natten. */
  ambition?: string | null;
  tie_name?: string | null;
  tie_relation?: string | null;
  tie_state?: "tryggt" | "oroligt" | "hotat" | "forlorat" | null;
  /** När löftena från första natten gavs. Saknas: inte gjort än. */
  vows_chosen_at?: string | null;
  persona: { id: string; display_name: string; epithet: string | null; is_primary: boolean }[];
  /** Krönikans epok och namn: avgör vilket spel rollpersonen hör till (startsidan). */
  chronicle?: { era: string | null; name: string } | null;
  created_at?: string;
  character_sheet: {
    disciplines: Record<string, number>;
    blood_cur: number;
    willpower_cur: number;
    willpower_perm: number;
    humanity: number;
    xp_unspent?: number;
  } | null;
}

/** Spelarens egna rollpersoner. RLS ser till att inga andra kommer med. */
export function useMyCharacters(client: SupabaseClient | null, signedIn: boolean) {
  const [characters, setCharacters] = useState<MyCharacter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback((): Promise<void> => {
    if (!client || !signedIn) return Promise.resolve();
    return Promise.resolve(
      client
        .from("character")
        .select(Q.myCharacters)
        // En avslutad rollperson (Börja om) finns kvar i databasen men spelas inte längre.
        .neq("status", "retired")
        .order("created_at")
        .then(({ data, error: e }) => {
          if (e) {
            console.error(e);
            setError("Det gick inte att hämta dina rollpersoner.");
            setCharacters([]);
          } else setCharacters((data ?? []) as unknown as MyCharacter[]);
        }),
    );
  }, [client, signedIn]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { characters, error, reload };
}
