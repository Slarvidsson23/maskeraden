/**
 * Det som kräver svar av rollen: kallelser, tjänster, vittnesuppdrag, svarsfönster och inbjudningar.
 * Samma urval ger navigationens siffror och listan i I natt. Det som bara är oläst räknas för sig.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { rpc } from "./rpc.ts";
import type { ViewId } from "../shell/AppShell.tsx";

export interface AttentionItem {
  key: string;
  kind:
    | "summons"
    | "boon_proposed"
    | "boon_invoked"
    | "boon_witness"
    | "window"
    | "event"
    | "offer"
    | "request"
    | "salon";
  title: string;
  detail: string;
  due_at: string | null;
  view: ViewId;
  tab: string | null;
  ref: string;
}

export function useAttention(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [items, setItems] = useState<AttentionItem[]>([]);
  useEffect(() => {
    if (!client || !characterId) {
      setItems([]);
      return;
    }
    let live = true;
    rpc(client, "my_attention", { p_character: characterId }).then(({ data }) => {
      if (live) setItems((data ?? []) as AttentionItem[]);
    });
    return () => {
      live = false;
    };
  }, [client, characterId, refresh]);
  return items;
}

/** Hur många saker som kräver svar i varje vy. */
export function attentionBadges(items: readonly AttentionItem[]): Partial<Record<ViewId, number>> {
  const out: Partial<Record<ViewId, number>> = {};
  for (const i of items) out[i.view] = (out[i.view] ?? 0) + 1;
  return out;
}
