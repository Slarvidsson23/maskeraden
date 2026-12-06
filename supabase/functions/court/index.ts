// Hovet. Alla anrop görs som en rollperson (X-Character-Id).
//   POST /court/present  { text }                          Begär presentation. Ger gästpass i tre nätter.
//   POST /court/tip      { body, anonymous? }               Ett tips till sheriffen
//   POST /court/audience { text }                           Begär audiens hos fursten
//   POST /court/answer   { caseId, text }                   Svara på en kallelse
//   POST /court/decide   { caseId, decision, note }        Furste eller seneschal avgör ett ärende (presentation eller domän).
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { touchNight } from "../_shared/night.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";

const DECISIONS = ["recognized", "conditions", "denied"] as const;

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

  switch (subpath(req, "court")) {
    case "/present": {
      const text = typeof b.text === "string" ? b.text.trim() : "";
      if (text.length < 10 || text.length > 2000)
        return problem("BAD_REQUEST", "Berätta vem du är och varifrån du kommer, 10–2000 tecken.");
      const { data, error } = await db.rpc("request_presentation", {
        p_character: characterId,
        p_claim: { text },
      });
      if (error?.code === "23505") return problem("CONFLICT", "Din presentation väntar redan på hovet.");
      if (error) return dbError(error);
      return json({ caseId: data });
    }
    case "/tip": {
      const body = typeof b.body === "string" ? b.body.trim() : "";
      if (body.length < 5 || body.length > 2000) return problem("BAD_REQUEST", "Ett tips är 5–2000 tecken.");
      const { error } = await db.rpc("send_tip", {
        p_character: characterId,
        p_body: body,
        p_anonymous: b.anonymous === true,
      });
      if (error) return dbError(error);
      return json({ ok: true }, 201);
    }
    case "/audience": {
      const t = typeof b.text === "string" ? b.text.trim() : "";
      if (t.length < 10 || t.length > 2000)
        return problem("BAD_REQUEST", "Säg vad du vill tala om, 10–2000 tecken.");
      const { data, error } = await db.rpc("request_audience", { p_character: characterId, p_text: t });
      if (error?.code === "23505") return problem("CONFLICT", "Du väntar redan på audiens.");
      if (error) return dbError(error);
      return json({ caseId: data }, 201);
    }
    case "/answer": {
      const t = typeof b.text === "string" ? b.text.trim() : "";
      if (typeof b.caseId !== "string" || !UUID_RE.test(b.caseId) || t.length < 3)
        return problem("BAD_REQUEST", "Skriv ditt svar.");
      const { error } = await db.rpc("answer_summons", {
        p_character: characterId,
        p_case: b.caseId,
        p_text: t.slice(0, 2000),
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/decide": {
      if (typeof b.caseId !== "string" || !UUID_RE.test(b.caseId))
        return problem("BAD_REQUEST", "caseId saknas.");
      const decision = b.decision as (typeof DECISIONS)[number];
      if (!DECISIONS.includes(decision)) return problem("BAD_REQUEST", "Okänt beslut.");
      const note = typeof b.note === "string" ? b.note.trim().slice(0, 1000) : "";
      // Mandatet prövas på servern: ett ämbete i chatten räcker inte.
      const { data: m } = await db
        .from("mandate")
        .select("office:office_id (kind, name), persona:holder_persona_id (display_name)")
        .eq("holder_character_id", characterId)
        .is("revoked_at", null);
      const office = (m ?? [])
        .map(
          (x) =>
            x as unknown as { office: { kind: string; name: string }; persona: { display_name: string } },
        )
        .find((x) => x.office.kind === "prince" || x.office.kind === "seneschal");
      if (!office) return problem("DENIED", "Det kräver mandat som furste eller seneschal.");
      const { error } = await db.rpc("decide_case", {
        p_case: b.caseId,
        p_decision: decision,
        p_note: note,
        p_by_label: `${office.persona.display_name}, ${office.office.name}`,
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
  }
  return problem("NOT_FOUND", "Okänd väg.");
});
