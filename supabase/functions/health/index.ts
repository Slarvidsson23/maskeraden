// Enkel hälsokontroll för drift och CI. Kräver ingen inloggning och läser ingen data.
import { ENGINE_VERSION, DEFAULT_PROFILE } from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json } from "../_shared/http.ts";

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  return json({ ok: true, engine: ENGINE_VERSION, profile: DEFAULT_PROFILE.version });
});
