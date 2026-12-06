// Nattens arbete: rutiner och spårupptäckt för nätter som är över.
//   POST /night   Väcks av databasens cron (kick_night_worker) när det finns köat arbete.
// Anropet tar ingen indata och gör bara det som redan är köat, så det spelar ingen roll vem som väcker det.
// Svaret säger ingenting om spelare eller rollpersoner.
import { corsHeaders, json, problem } from "../_shared/http.ts";
import { runPendingNightWork } from "../_shared/night.ts";
import { serviceClient } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const db = serviceClient();
  const started = Date.now();
  // Några omgångar, men aldrig nära funktionens tidsgräns.
  while (Date.now() - started < 60_000) {
    const done = await runPendingNightWork(db, null, 10).catch((e) => {
      console.error("night", e);
      return 0;
    });
    if (done === 0) break;
  }
  return json({ ok: true });
});
