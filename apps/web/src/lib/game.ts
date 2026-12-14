import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { Q } from "./queries.ts";
import type { Observation } from "./templates.ts";
import { rpc } from "./rpc.ts";

export interface Account {
  id: string;
  signum: string | null;
  adult_confirmed_at: string | null;
  conduct_accepted_at: string | null;
  /** Ett gästkonto från gästläget: en färdig rollperson, ingen e-post. */
  is_guest?: boolean;
}

export function useAccount(client: SupabaseClient | null, signedIn: boolean) {
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const reload = useCallback(() => {
    if (!client || !signedIn) return;
    client
      .from("account")
      .select(Q.account)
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
  /** Vad platsen är, för den som inte har varit där. */
  description?: string;
  rules: Record<string, unknown>;
  area_id?: string | null;
  map_x?: number | null;
  map_y?: number | null;
}

/** Platserna i rollpersonens stad. Varje spelare har sin egen stad i enspelarläget. */
export function usePlaces(client: SupabaseClient | null, chronicleId: string | null) {
  const [places, setPlaces] = useState<Place[]>([]);
  useEffect(() => {
    if (!client || !chronicleId) return setPlaces([]);
    void client
      .from("place")
      .select(Q.places)
      .eq("chronicle_id", chronicleId)
      .order("name")
      .then(({ data }) => setPlaces((data ?? []) as Place[]));
  }, [client, chronicleId]);
  return places;
}

export interface SceneParticipant {
  persona_id: string;
  label: string;
  level: number;
  is_me: boolean;
  /** Dold för andra, men du ser igenom (Auspex). */
  seen_through?: boolean;
}

export interface SceneInfo {
  scene_id: string;
  hidden?: boolean;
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
/** Så många rader i scenloggen hämtas åt gången. */
export const SCENE_PAGE = 100;

export function useScene(client: SupabaseClient | null, characterId: string | null) {
  const [scene, setScene] = useState<SceneInfo | null | undefined>(undefined);
  const [feed, setFeed] = useState<Observation[]>([]);
  const [hasOlder, setHasOlder] = useState(false);
  const sceneId = useRef<string | null>(null);
  const feedRef = useRef<Observation[]>([]);
  feedRef.current = feed;
  const [windows, setWindows] = useState<ResponseWindow[]>([]);
  /** Det senaste utanför scenen: jakt, natten, kapitlet, XP och notiser. */
  const [news, setNews] = useState<Observation[]>([]);
  const [night, setNight] = useState<{ hours_left: number; hours_max: number } | null>(null);
  const seen = useRef(new Set<string>());
  const connectedOnce = useRef(false);
  const catchUpRef = useRef<() => Promise<void>>(async () => {});

  const loadNews = useCallback(async () => {
    if (!client || !characterId) return;
    const { data } = await client
      .from("observation")
      .select(Q.observation)
      .eq("recipient_character_id", characterId)
      .in("channel", ["feed", "notice"])
      .order("id", { ascending: false })
      .limit(10);
    setNews((data ?? []) as Observation[]);
    const { data: n } = await client
      .from("character_night")
      .select(Q.characterNight)
      .eq("character_id", characterId)
      .order("first_active_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const open = n && !(n.night as unknown as { closed_at: string | null } | null)?.closed_at;
    setNight(open ? { hours_left: n.hours_left as number, hours_max: Number(n.hours_max ?? 6) } : null);
  }, [client, characterId]);

  useEffect(() => {
    void loadNews();
  }, [loadNews]);

  const loadScene = useCallback(async () => {
    if (!client || !characterId) return;
    const { data } = await rpc(client, "my_scene", { p_character: characterId });
    const s = (data as SceneInfo | null) ?? null;
    setScene(s);
    sceneId.current = s?.scene_id ?? null;
    if (s) {
      // Den senaste sidan först. Äldre rader hämtas när spelaren ber om dem.
      const { data: obs } = await client
        .from("observation")
        .select(Q.observation)
        .eq("recipient_character_id", characterId)
        .eq("scene_id", s.scene_id)
        .order("id", { ascending: false })
        .limit(SCENE_PAGE);
      const rows = ((obs ?? []) as Observation[]).reverse();
      seen.current = new Set(rows.map((o) => o.id));
      setFeed(rows);
      setHasOlder(rows.length === SCENE_PAGE);
    } else {
      setFeed([]);
      setHasOlder(false);
    }
    const { data: w } = await client
      .from("response_window")
      .select(Q.responseWindow)
      .eq("character_id", characterId)
      .eq("status", "open")
      .order("deadline");
    setWindows((w ?? []) as ResponseWindow[]);
  }, [client, characterId]);

  useEffect(() => {
    void loadScene();
  }, [loadScene]);

  /** Äldre rader i scenen, en sida i taget. */
  const loadOlder = useCallback(async () => {
    const oldest = feedRef.current[0];
    if (!client || !characterId || !sceneId.current || !oldest) return;
    const { data } = await client
      .from("observation")
      .select(Q.observation)
      .eq("recipient_character_id", characterId)
      .eq("scene_id", sceneId.current)
      .lt("id", oldest.id)
      .order("id", { ascending: false })
      .limit(SCENE_PAGE);
    const rows = ((data ?? []) as Observation[]).reverse().filter((o) => !seen.current.has(o.id));
    rows.forEach((o) => seen.current.add(o.id));
    setFeed((f) => [...rows, ...f]);
    setHasOlder((data ?? []).length === SCENE_PAGE);
  }, [client, characterId]);

  /**
   * Efter ett avbrott: hämta det som kommit sedan den senaste raden spelaren har. Blir det mer än en sida
   * läses scenen om från den senaste sidan, så att spelaren alltid ser det senaste.
   */
  const catchUp = useCallback(async () => {
    if (!client || !characterId) return;
    const newest = feedRef.current[feedRef.current.length - 1];
    if (!sceneId.current || !newest) return void loadScene();
    const { data } = await client
      .from("observation")
      .select(Q.observation)
      .eq("recipient_character_id", characterId)
      .eq("scene_id", sceneId.current)
      .gt("id", newest.id)
      .order("id", { ascending: true })
      .limit(SCENE_PAGE);
    if ((data ?? []).length === SCENE_PAGE) return void loadScene();
    const rows = ((data ?? []) as Observation[]).filter((o) => !seen.current.has(o.id));
    rows.forEach((o) => seen.current.add(o.id));
    if (rows.length > 0) setFeed((f) => [...f, ...rows]);
    // Scenen kan ha bytts eller fått nya deltagare medan spelaren var borta.
    const { data: info } = await rpc(client, "my_scene", { p_character: characterId });
    const s = (info as SceneInfo | null) ?? null;
    if ((s?.scene_id ?? null) !== sceneId.current) return void loadScene();
    setScene(s);
    void loadNews();
  }, [client, characterId, loadScene, loadNews]);

  catchUpRef.current = catchUp;

  // Webbläsaren kommer tillbaka: nätet åter, eller fliken syns igen.
  useEffect(() => {
    const onOnline = () => void catchUp();
    const onVisible = () => {
      if (document.visibilityState === "visible") void catchUp();
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [catchUp]);

  useEffect(() => {
    if (!client || !characterId) return;
    let channel: ReturnType<SupabaseClient["channel"]> | null = null;
    connectedOnce.current = false;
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
          if (!o.scene_id) {
            void loadNews();
            return;
          }
          // Scenbyten, nya deltagare, någon som presenterar sig och svarsfönster: läs om scenen, så att
          // namnen i listan över de närvarande stämmer. Annars: lägg till raden.
          if (
            o.template.startsWith("scene.") ||
            o.template === "post.introduce" ||
            o.params.window_id ||
            o.template.startsWith("response.")
          )
            void loadScene();
          else setFeed((f) => [...f, o]);
        })
        .subscribe((status) => {
          // Första anslutningen behöver inget. Efter ett avbrott: hämta det som missats.
          if (status === "SUBSCRIBED") {
            if (connectedOnce.current) void catchUpRef.current();
            connectedOnce.current = true;
          }
        });
    })();
    return () => {
      active = false;
      if (channel) void client.removeChannel(channel);
    };
  }, [client, characterId, loadScene, loadNews]);

  return {
    scene,
    feed,
    hasOlder,
    loadOlder,
    catchUp,
    windows,
    news,
    night,
    reload: loadScene,
    reloadNews: loadNews,
  };
}

export interface HuntingGround {
  area_id: string;
  name: string;
  district: string;
  description: string;
  rights: "commons" | "domain" | "none" | "forbidden";
  plenty: "gott" | "knappt" | "uttömt";
  calm: "lugnt" | "frågor" | "utredning" | "kris";
  failures_tonight: number;
}

export function useHuntingGrounds(
  client: SupabaseClient | null,
  characterId: string | null,
  refresh: unknown,
) {
  const [grounds, setGrounds] = useState<HuntingGround[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "hunting_grounds", { p_character: characterId }).then(({ data }) =>
      setGrounds((data ?? []) as HuntingGround[]),
    );
  }, [client, characterId, refresh]);
  return grounds;
}

export interface Contact {
  persona_id: string;
  display_name: string | null;
  epithet: string | null;
  short_desc: string;
  level: number;
  name_known: boolean;
  nickname: string | null;
  note: string | null;
  last_seen_at: string | null;
}

/** Kontaktboken. `refresh` läser om den, till exempel när spelaren byter vy efter att ha lärt sig ett namn. */
export function useContacts(client: SupabaseClient | null, characterId: string | null, refresh: unknown = 0) {
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const reload = useCallback(() => {
    if (!client || !characterId) return;
    rpc(client, "my_contacts", { p_character_id: characterId }).then(({ data }) =>
      setContacts((data ?? []) as Contact[]),
    );
  }, [client, characterId]);
  useEffect(reload, [reload, refresh]);
  return { contacts, reload };
}

export interface FullSheet {
  attributes: Record<string, number>;
  abilities: Record<string, number>;
  disciplines: Record<string, number>;
  backgrounds: Record<string, number>;
  virtues: Record<string, number>;
  humanity: number;
  willpower_perm: number;
  willpower_cur: number;
  blood_cur: number;
  nature: string | null;
  demeanor: string | null;
  xp_unspent: number;
  /** Skada som rollpersonen bär, per typ. Läks med blod. */
  health_bashing?: number;
  health_lethal?: number;
  health_agg?: number;
}

export function useSheet(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [sheet, setSheet] = useState<FullSheet | null>(null);
  const [ledger, setLedger] = useState<{ type: string; amount: number; note: string; created_at: string }[]>(
    [],
  );
  useEffect(() => {
    if (!client || !characterId) return;
    client
      .from("character_sheet")
      .select(Q.sheet)
      .eq("character_id", characterId)
      .maybeSingle()
      .then(({ data }) => setSheet(data as FullSheet | null));
    client
      .from("xp_ledger")
      .select(Q.xpLedger)
      .eq("character_id", characterId)
      .order("created_at", { ascending: false })
      .limit(10)
      .then(({ data }) => setLedger((data ?? []) as typeof ledger));
  }, [client, characterId, refresh]);
  return { sheet, ledger };
}

export interface CourtSeat {
  office_id: string;
  kind: string;
  name: string;
  piece: string;
  scope_clan: string | null;
  holder_persona_id: string | null;
  holder_name: string | null;
  holder_epithet: string | null;
}

export interface Edict {
  id: string;
  issuer_label: string;
  title: string;
  body: string;
  effective_from: string;
}

export interface MyCourt {
  standing: "newcomer" | "guest" | "recognized" | "denied";
  guest_until: string | null;
  offices: string[];
  case: {
    id: string;
    status: string;
    decision: string | null;
    decided_by: string | null;
    created_at: string;
  } | null;
}

export interface CourtCase {
  case_id: string;
  kind?: "presentation" | "domain";
  persona_id: string;
  name: string;
  short_desc: string;
  claim: { text?: string; area?: string };
  created_at: string;
}

export function useCourt(
  client: SupabaseClient | null,
  characterId: string | null,
  refresh: unknown,
  chronicleId: string | null = null,
) {
  const [board, setBoard] = useState<CourtSeat[]>([]);
  const [edicts, setEdicts] = useState<Edict[]>([]);
  const [mine, setMine] = useState<MyCourt | null>(null);
  const [inbox, setInbox] = useState<CourtCase[]>([]);
  useEffect(() => {
    if (!client || !characterId || !chronicleId) return;
    rpc(client, "court_board", { p_character: characterId }).then(({ data }) =>
      setBoard((data ?? []) as CourtSeat[]),
    );
    client
      .from("edict")
      .select(Q.edicts)
      // Bara rollens egen stad: kontot kan ha haft rollpersoner i andra städer.
      .eq("chronicle_id", chronicleId)
      .order("effective_from", { ascending: false })
      .then(({ data }) => setEdicts((data ?? []) as Edict[]));
    rpc(client, "my_court", { p_character: characterId }).then(({ data }) => setMine(data as MyCourt | null));
    rpc(client, "court_inbox", { p_character: characterId }).then(({ data }) =>
      setInbox((data ?? []) as CourtCase[]),
    );
  }, [client, characterId, chronicleId, refresh]);
  return { board, edicts, mine, inbox };
}

/** Plattformsroller för spelledning. Personaldelen visas bara för den som har en. */
export function useStaffRoles(client: SupabaseClient | null, signedIn: boolean) {
  return useStaffRolesState(client, signedIn) ?? [];
}

/** Rollerna i spelledningen, eller null tills svaret har kommit (spelledningens egen ingång väntar på det). */
export function useStaffRolesState(client: SupabaseClient | null, signedIn: boolean): string[] | null {
  const [roles, setRoles] = useState<string[] | null>(null);
  useEffect(() => {
    if (!client || !signedIn) return;
    client
      .from("platform_role")
      .select("role")
      .then(({ data }) =>
        setRoles(
          (data ?? [])
            .map((r) => r.role as string)
            .filter((r) => ["storyteller", "head_storyteller", "moderator", "admin"].includes(r)),
        ),
      );
  }, [client, signedIn]);
  return roles;
}
