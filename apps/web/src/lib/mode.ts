/**
 * Spelläget. Maskeraden spelas som ett berättelsespel för en spelare (Björn, 7 december). Det som är byggt för flera
 * spelare finns kvar men visas bara när krönikan står på "multi".
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import { rpc } from "./rpc.ts";

export type GameMode = "solo" | "multi";

export const ModeContext = createContext<GameMode>("solo");

/** Läser läget en gång. Tills svaret kommer gäller enspelarläget. */
export function useGameModeLoader(client: SupabaseClient | null, characterId: string | null): GameMode {
  const [mode, setMode] = useState<GameMode>("solo");
  useEffect(() => {
    if (!client) return;
    void rpc(client, "game_mode", characterId ? { p_character: characterId } : {}).then(({ data }) =>
      setMode(data === "multi" ? "multi" : "solo"),
    );
  }, [client, characterId]);
  return mode;
}

/** Är flera spelare på? */
export function useMultiplayer(): boolean {
  return useContext(ModeContext) === "multi";
}
