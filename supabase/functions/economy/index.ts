// Ekonomi och domäner. Alla anrop görs som en rollperson (X-Character-Id).
//   POST /economy/domain   { areaId, text }            Sök hovets erkännande för ett ledigt område
//   POST /economy/sphere   { sphere }                  Vilken sfär Influence-inkomsten går till
//   POST /economy/give     { personaId, amount, note }  Ge kapital till en persona du känner
import { SPHERES } from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { touchNight } from "../_shared/night.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";

const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const b = await readJson(req);
  if (!b) return problem("BAD_REQUEST", "Ogiltig JSON.");
  const db = serviceClient();
  const tn = await touchNight(db, characterId);
  if (tn) return tn;

  switch (subpath(req, "economy")) {
    case "/domain": {
      const words = typeof b.text === "string" ? b.text.trim().slice(0, 1000) : "";
      if (!isId(b.areaId)) return problem("BAD_REQUEST", "Välj ett område.");
      const { data, error } = await db.rpc("request_domain", {
        p_character: characterId,
        p_area: b.areaId,
        p_text: words,
      });
      if (error?.code === "23505") return problem("CONFLICT", "Du har redan ett ärende hos hovet.");
      if (error) return dbError(error);
      return json({ caseId: data }, 201);
    }
    case "/sphere": {
      if (!(SPHERES as readonly string[]).includes(String(b.sphere)))
        return problem("BAD_REQUEST", "Okänd sfär.");
      const { error } = await db.rpc("set_home_sphere", { p_character: characterId, p_sphere: b.sphere });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/give": {
      const amount = Number(b.amount);
      if (!isId(b.personaId) || !Number.isInteger(amount) || amount < 1 || amount > 1000)
        return problem("BAD_REQUEST", "Ange mottagare och ett helt belopp.");
      const { error } = await db.rpc("give_capital", {
        p_character: characterId,
        p_to_persona: b.personaId,
        p_amount: amount,
        p_note: typeof b.note === "string" ? b.note.trim().slice(0, 200) : "",
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
  }
  return problem("NOT_FOUND", "Okänd väg.");
});
