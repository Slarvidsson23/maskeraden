// Två klienter: en som agerar som spelaren (RLS gäller) och en serverklient för källdata.
// Serverklienten används bara efter att spelarens behörighet är kontrollerad.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";

const url = () => Deno.env.get("SUPABASE_URL")!;

export function userClient(req: Request): SupabaseClient {
  return createClient(url(), Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false },
  });
}

export function serviceClient(): SupabaseClient {
  return createClient(url(), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
}

/**
 * Kontrollerar att rollpersonen i X-Character-Id tillhör den inloggade.
 * Läsningen görs med spelarens egen klient, så RLS avgör.
 */
export async function requireOwnCharacter(req: Request): Promise<string | null> {
  const id = req.headers.get("X-Character-Id");
  if (!id) return null;
  const { data, error } = await userClient(req).from("character").select("id").eq("id", id).maybeSingle();
  if (error || !data) return null;
  return data.id as string;
}
