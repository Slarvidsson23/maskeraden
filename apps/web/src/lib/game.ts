import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Observation } from "./templates.ts";

export interface Account {
  id: string;
  signum: string | null;
  adult_confirmed_at: string | null;
  conduct_accepted_at: string | null;
}

export function useAccount(client: SupabaseClient | null, signedIn: boolean) {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const reload = useCallback(() => {
    if (!client || !signedIn) return;
    client
      .from("account")
      .select("id, signum, adult_confirmed_at, conduct_accepted_at")
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error(error);
        setAccount((data as Account | null) ?? null);
      });
  }, [client, signedIn]);
  useEffect(reload, [reload]);
  return { account, reload };
}

export interface Place {
  id: string;
  slug: string;
  name: string;
  kind: string;
  is_elysium: boolean;
  mood: string;
  rules: Record<string, unknown>;
}

export function usePlaces(client: SupabaseClient | null) {
  const [places, setPlaces] = useState<Place[]>([]);
  useEffect(() => {
    client
      ?.from("place")
      .select("id, slug, name, kind, is_elysium, mood, rules")
      .order("name")
      .then(({ data }) => setPlaces((data ?? []) as Place[]));
  }, [client]);
  return places;
}

export interface SceneParticipant {
  persona_id: string;
  label: string;
  level: number;
  is_me: boolean;
}

export interface SceneInfo {
  scene_id: string;
  pace: "live" | "short_async" | "async";
  place: { id: string; name: string; mood: string; is_elysium: boolean; rules: Record<string, unknown> };
  participants: SceneParticipant[];
}

export interface ResponseWindow {
  id: string;
  view: { power: string; from: string; text: string | null };
  choices: string[];
  default_choice: string;
  deadline: string;
}

/**
 * Rollpersonens scen: vad hon uppfattar, observationerna i scenen och öppna svarsfönster.
 * Nya observationer kommer i realtid på den privata kanalen char:<id>.
 */
export function useScene(client: SupabaseClient | null, characterId: string | null) {
  const [scene, setScene] = useState<SceneInfo | null | undefined>(undefined);
  const [feed, setFeed] = useState<Observation[]>([]);
  const [windows, setWindows] = useState<ResponseWindow[]>([]);
  const seen = useRef(new Set<string>());

  const loadScene = useCallback(async () => {
    if (!client || !characterId) return;
    const { data } = await client.rpc("my_scene", { p_character: characterId });
    const s = (data as SceneInfo | null) ?? null;
    setScene(s);
    if (s) {
      const { data: obs } = await client
        .from("observation")
        .select("id, scene_id, template, params, channel, observed_at, shown_persona_ids")
        .eq("recipient_character_id", characterId)
        .eq("scene_id", s.scene_id)
        .order("id", { ascending: true })
        .limit(300);
      seen.current = new Set((obs ?? []).map((o) => o.id as string));
      setFeed((obs ?? []) as Observation[]);
    } else {
      setFeed([]);
    }
    const { data: w } = await client
      .from("response_window")
      .select("id, view, choices, default_choice, deadline")
      .eq("character_id", characterId)
      .eq("status", "open")
      .order("deadline");
    setWindows((w ?? []) as ResponseWindow[]);
  }, [client, characterId]);

  useEffect(() => {
    void loadScene();
  }, [loadScene]);

  useEffect(() => {
    if (!client || !characterId) return;
    let channel: ReturnType<SupabaseClient["channel"]> | null = null;
    let active = true;
    (async () => {
      const { data } = await client.auth.getSession();
      if (data.session) await client.realtime.setAuth(data.session.access_token);
      if (!active) return;
      channel = client
        .channel(`char:${characterId}`, { config: { private: true } })
        .on("broadcast", { event: "observation" }, ({ payload }) => {
          const o = payload as Observation;
          if (seen.current.has(o.id)) return;
          seen.current.add(o.id);
          // Scenbyten, nya deltagare och svarsfönster: läs om scenen. Annars: lägg till raden.
          if (o.template.startsWith("scene.") || o.params.window_id || o.template.startsWith("response."))
            void loadScene();
          else setFeed((f) => [...f, o]);
        })
        .subscribe();
    })();
    return () => {
      active = false;
      if (channel) void client.removeChannel(channel);
    };
  }, [client, characterId, loadScene]);

  return { scene, feed, windows, reload: loadScene };
}
