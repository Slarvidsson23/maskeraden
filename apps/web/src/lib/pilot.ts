/** Läsningar för Pilot A: scenarier, ställning, tjänsteskulder, domäner, meddelanden, kunskap och personas. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import type { Place } from "./game.ts";
import { Q } from "./queries.ts";
import { rpc } from "./rpc.ts";

export interface PublicScenario {
  id: string;
  title: string;
  summary: string;
  question: string;
  status: string;
  clocks: { label: string; value: number; steps: number }[];
}

export interface Clue {
  title: string;
  body: string;
  scenario: string;
  place: string;
  found_at: string;
}

export interface Marker {
  label: string;
  positive: boolean;
  event: string;
  issuer: string;
  circle?: string;
  status?: string;
  at?: string;
}

export interface Standing {
  status: number;
  prestige: number;
  offices: string[];
  markers: Marker[];
}

export interface Boon {
  id: string;
  my_role: "creditor" | "debtor";
  other_persona_id: string;
  other_label: string;
  level: "trivial" | "minor" | "major" | "life";
  terms: string;
  trigger_text: string;
  limits: string;
  transferable: boolean;
  secret: boolean;
  proposed_by: "creditor" | "debtor";
  witness_label: string | null;
  witness_status: string | null;
  status: string;
  request: string | null;
  response: string | null;
  deadline: string | null;
  updated_at: string;
}

export interface HarpyLedger {
  boons: {
    id: string;
    creditor: string;
    debtor: string;
    level: string;
    terms: string;
    status: string;
    witness_status: string;
  }[];
  markers: (Marker & { id: string; subject: string; mine: boolean })[];
}

export interface ClanMember {
  persona_id: string;
  label: string;
  prestige: number;
}

export interface DomainRow {
  area_id: string;
  area: string;
  district: string;
  status: string;
  holder: string | null;
  mine: boolean;
  assets: { kind: string; level: number; name: string }[];
}

export interface Purse {
  capital: number;
  influence: Record<string, number>;
  intel: number;
  home_sphere: string;
  upkeep_warned: boolean;
}

export interface LedgerRow {
  kind: string;
  capital: number;
  influence: number;
  sphere: string | null;
  intel: number;
  note: string;
  created_at: string;
}

export function useScenarios(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [scenarios, setScenarios] = useState<PublicScenario[]>([]);
  const [clues, setClues] = useState<Clue[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "scenarios_public", { p_character: characterId }).then(({ data }) =>
      setScenarios((data ?? []) as PublicScenario[]),
    );
    rpc(client, "my_clues", { p_character: characterId }).then(({ data }) =>
      setClues((data ?? []) as Clue[]),
    );
  }, [client, characterId, refresh]);
  return { scenarios, clues };
}

export function useStanding(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [standing, setStanding] = useState<Standing | null>(null);
  const [boons, setBoons] = useState<Boon[]>([]);
  const [ledger, setLedger] = useState<HarpyLedger | null>(null);
  const [clan, setClan] = useState<ClanMember[]>([]);
  const [domains, setDomains] = useState<DomainRow[]>([]);
  const [purse, setPurse] = useState<Purse | null>(null);
  const [economy, setEconomy] = useState<LedgerRow[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    const c = { p_character: characterId };
    rpc(client, "my_standing", c).then(({ data }) => setStanding(data as Standing | null));
    rpc(client, "my_boons", c).then(({ data }) => setBoons((data ?? []) as Boon[]));
    rpc(client, "harpy_ledger", c).then(({ data }) => setLedger(data as HarpyLedger | null));
    rpc(client, "clan_members", c).then(({ data }) => setClan((data ?? []) as ClanMember[]));
    rpc(client, "domain_register", c).then(({ data }) => setDomains((data ?? []) as DomainRow[]));
    client
      .from("purse")
      .select(Q.purse)
      .eq("character_id", characterId)
      .maybeSingle()
      .then(({ data }) => setPurse(data as Purse | null));
    client
      .from("economy_ledger")
      .select(Q.economyLedger)
      .eq("character_id", characterId)
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => setEconomy((data ?? []) as LedgerRow[]));
  }, [client, characterId, refresh]);
  return { standing, boons, ledger, clan, domains, purse, economy };
}

export interface Thread {
  id: string;
  kind: "coterie" | "clan";
  name: string;
  role: "owner" | "member" | "invited";
  muted: boolean;
  last_post_at: string | null;
  invited_by: string | null;
}

export interface ThreadPost {
  id: string;
  author: string;
  mine: boolean;
  body: string;
  created_at: string;
}

export interface OocPost {
  id: string;
  signum: string;
  mine: boolean;
  body: string;
  created_at: string;
}

export interface RecentScene {
  scene_id: string;
  place: string;
  left_at: string;
}

export function useMessages(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [recent, setRecent] = useState<RecentScene[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "my_threads", { p_character: characterId }).then(({ data }) =>
      setThreads((data ?? []) as Thread[]),
    );
    rpc(client, "recent_scenes", { p_character: characterId }).then(({ data }) =>
      setRecent((data ?? []) as RecentScene[]),
    );
  }, [client, characterId, refresh]);
  return { threads, recent };
}

export function useThreadPosts(
  client: SupabaseClient,
  characterId: string,
  threadId: string | null,
  refresh: unknown,
) {
  const [posts, setPosts] = useState<ThreadPost[]>([]);
  useEffect(() => {
    if (!threadId) return setPosts([]);
    rpc(client, "thread_posts", { p_character: characterId, p_thread: threadId }).then(({ data }) =>
      setPosts((data ?? []) as ThreadPost[]),
    );
  }, [client, characterId, threadId, refresh]);
  return posts;
}

export function useOoc(client: SupabaseClient, channel: string, refresh: unknown) {
  const [posts, setPosts] = useState<OocPost[]>([]);
  useEffect(() => {
    rpc(client, "ooc_feed", { p_channel: channel }).then(({ data }) => setPosts((data ?? []) as OocPost[]));
  }, [client, channel, refresh]);
  return posts;
}

export function useBoard(
  client: SupabaseClient,
  characterId: string,
  placeId: string | null,
  refresh: unknown,
) {
  const [posts, setPosts] = useState<ThreadPost[]>([]);
  useEffect(() => {
    if (!placeId) return;
    rpc(client, "board", { p_character: characterId, p_place: placeId }).then(({ data }) =>
      setPosts((data ?? []) as ThreadPost[]),
    );
  }, [client, characterId, placeId, refresh]);
  return posts;
}

export function usePlaceHints(
  client: SupabaseClient,
  characterId: string,
  placeId: string | null,
  refresh: unknown,
) {
  const [hints, setHints] = useState<string[]>([]);
  useEffect(() => {
    if (!placeId) return;
    rpc(client, "place_hints", { p_character: characterId, p_place: placeId }).then(({ data }) =>
      setHints(((data ?? []) as { hint: string }[]).map((h) => h.hint)),
    );
  }, [client, characterId, placeId, refresh]);
  return hints;
}

export interface KnowledgeEntry {
  id?: string;
  persona_id: string;
  field: string;
  value: string;
  source: string;
  certainty: "confirmed" | "claimed" | "suspicion";
  learned_at: string;
}

export interface Link {
  a: string;
  b: string;
  a_label: string;
  b_label: string;
  certainty: "suspicion" | "confirmed";
  source: string;
}

export function useKnowledge(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "my_knowledge", { p_character: characterId }).then(({ data }) => {
      const d = (data ?? {}) as { entries?: KnowledgeEntry[]; links?: Link[] };
      setEntries(d.entries ?? []);
      setLinks(d.links ?? []);
    });
  }, [client, characterId, refresh]);
  return { entries, links };
}

export interface MyPersona {
  id: string;
  display_name: string;
  short_desc: string;
  kind: "base" | "mundane_disguise" | "obfuscate_mask";
  strength: number;
  is_primary: boolean;
  active: boolean;
}

export function usePersonas(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [personas, setPersonas] = useState<MyPersona[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "my_personas", { p_character: characterId }).then(({ data }) =>
      setPersonas((data ?? []) as MyPersona[]),
    );
  }, [client, characterId, refresh]);
  return personas;
}

/** Offentliga platser och de privata mötesplatser rollpersonen är bjuden till. */
export function usePrivatePlaces(
  client: SupabaseClient | null,
  characterId: string | null,
  refresh: unknown,
) {
  const [places, setPlaces] = useState<Place[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "my_private_places", { p_character: characterId }).then(({ data }) =>
      setPlaces(((data ?? []) as Place[]).map((p) => ({ ...p, kind: "temporary" }))),
    );
  }, [client, characterId, refresh]);
  return places;
}

export interface Sanction {
  kind: "warning" | "suspension" | "ban";
  reason: string;
  until: string | null;
  created_at: string;
}

export function useSanctions(client: SupabaseClient | null, signedIn: boolean) {
  const [sanctions, setSanctions] = useState<Sanction[]>([]);
  const reload = useCallback(() => {
    if (!client || !signedIn) return;
    rpc(client, "my_sanctions").then(({ data }) => setSanctions((data ?? []) as Sanction[]));
  }, [client, signedIn]);
  useEffect(reload, [reload]);
  return sanctions;
}

export interface SearchHit {
  kind: string;
  title: string;
  snippet: string | null;
  at: string;
}
