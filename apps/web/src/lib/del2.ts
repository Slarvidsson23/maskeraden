/** Läsningar för Pilot A, del 2: kartan, sheriffen, nyheter, olästa och inställningar. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { rpc } from "./rpc.ts";

export interface MapArea {
  id: string;
  district_id: string;
  name: string;
  description: string;
  status: string;
  x: number | null;
  y: number | null;
  holder: string | null;
  mine: boolean;
  /** Jakträtten, beräknad på samma sätt som för jaktmarkerna och jakten. */
  rights?: "commons" | "domain" | "none" | "forbidden";
}

export interface CityMapData {
  districts: { id: string; name: string; description: string }[];
  areas: MapArea[];
}

export function useCityMap(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [map, setMap] = useState<CityMapData | null>(null);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "city_map", { p_character: characterId }).then(({ data }) =>
      setMap(data as CityMapData | null),
    );
  }, [client, characterId, refresh]);
  return map;
}

export interface SheriffDesk {
  tips: { id: string; body: string; at: string; from: string | null }[];
  hounds: { district_id: string; district: string }[];
  summons: {
    id: string;
    who: string;
    reason: string;
    status: string;
    answer: string | null;
    deadline: string;
  }[];
}

export interface Evidence {
  id: string;
  summary: string;
  points_to: string | null;
  source: string;
  created_at: string;
}

export interface Wanted {
  id: string;
  label: string;
  level: number;
  reason: string;
  issued_by: string;
  created_at: string;
}

export interface Summons {
  case_id: string;
  by_label: string;
  reason: string;
  deadline: string;
}

export function useSheriff(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [desk, setDesk] = useState<SheriffDesk | null>(null);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [wanted, setWanted] = useState<Wanted[]>([]);
  const [summons, setSummons] = useState<Summons[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    const c = { p_character: characterId };
    rpc(client, "sheriff_desk", c).then(({ data }) => setDesk(data as SheriffDesk | null));
    rpc(client, "my_evidence", c).then(({ data }) => setEvidence((data ?? []) as Evidence[]));
    rpc(client, "wanted_list", c).then(({ data }) => setWanted((data ?? []) as Wanted[]));
    rpc(client, "my_summons", c).then(({ data }) => setSummons((data ?? []) as Summons[]));
  }, [client, characterId, refresh]);
  return { desk, evidence, wanted, summons };
}

export interface NewsItem {
  medium: string;
  headline: string;
  body: string;
  area: string | null;
  created_at: string;
}

export function useNews(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [news, setNews] = useState<NewsItem[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "news_feed", { p_character: characterId }).then(({ data }) =>
      setNews((data ?? []) as NewsItem[]),
    );
  }, [client, characterId, refresh]);
  return news;
}

export function useUnread(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [unread, setUnread] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "unread_counts", { p_character: characterId }).then(({ data }) =>
      setUnread((data ?? {}) as Record<string, number>),
    );
  }, [client, characterId, refresh]);
  return unread;
}

export interface Settings {
  consequence_level: number;
  consequence_pending: number | null;
  consequence_from: string | null;
  blocked: { persona_id: string; label: string }[];
  story: { official: string; true_story: string } | null;
}

export function useSettings(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [settings, setSettings] = useState<Settings | null>(null);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "my_settings", { p_character: characterId }).then(({ data }) =>
      setSettings(data as Settings | null),
    );
  }, [client, characterId, refresh]);
  return settings;
}
