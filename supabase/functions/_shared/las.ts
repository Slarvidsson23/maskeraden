// Låsta scener (G4). Medan rollen är i en låst berättelse (middagen, cellen, katakomberna) kan hon inte gå därifrån,
// vila, jaga eller byta plats. Berättelsen äger tiden tills den är slut eller effekten release släpper låset.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import { problem } from "./http.ts";

/** null om rollen är fri, annars ett svar som förklarar varför hon inte kan. */
export async function storyLock(db: SupabaseClient, characterId: string): Promise<Response | null> {
  const { data } = await db.rpc("story_locked", { p_character: characterId });
  return data === true ? problem("DENIED", "Du kan inte gå härifrån. Inte än.", { reason: "LOCKED" }) : null;
}
