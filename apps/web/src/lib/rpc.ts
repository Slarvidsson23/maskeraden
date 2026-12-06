import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.ts";

type Functions = Database["public"]["Functions"];
export type RpcName = keyof Functions;
export type RpcArgs<N extends RpcName> = Functions[N] extends { Args: infer A } ? A : never;

/**
 * Läsning via en databasfunktion, med namn och argument kontrollerade mot de genererade databastyperna.
 * Ett felstavat funktionsnamn eller argument, eller en migration som byter signatur, ger ett typfel i stället
 * för ett tyst fel i webbläsaren.
 */
export function rpc<N extends RpcName>(
  client: SupabaseClient,
  name: N,
  ...args: RpcArgs<N> extends Record<PropertyKey, never> ? [] : [RpcArgs<N>]
) {
  return client.rpc(name as string, (args[0] ?? {}) as Record<string, unknown>);
}
