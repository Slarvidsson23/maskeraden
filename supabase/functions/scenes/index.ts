// Scener. Alla anrop görs som en rollperson (X-Character-Id).
//   POST /scenes/join   { placeId }
//   POST /scenes/post   { sceneId, mode: "say"|"emote"|"whisper"|"introduce", body, toPersonaId? }
//   POST /scenes/leave  { sceneId }
//   POST /scenes/hide   { sceneId }   Göm dig med Obfuscate (bara när ingen ser dig)
//   POST /scenes/reveal { sceneId }   Träd fram
//   POST /scenes/invite { sceneId, personaId }  Bjud in någon man känner hit
//   POST /scenes/summary { sceneId, body }      Skriv ett referat till dem som var med
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { runDetections, runRecognitions } from "../_shared/perception.ts";
import { touchNight } from "../_shared/night.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";

const MODES = ["say", "emote", "whisper", "introduce"] as const;
const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const b = await readJson(req);
  if (!b) return problem("BAD_REQUEST", "Ogiltig JSON.");
  const db = serviceClient();
  // Första aktiviteten under natten kostar 1 blod.
  if (!["/leave", "/summary"].includes(subpath(req, "scenes"))) {
    const e = await touchNight(db, characterId);
    if (e) return e;
  }

  switch (subpath(req, "scenes")) {
    case "/join": {
      if (!isId(b.placeId)) return problem("BAD_REQUEST", "placeId saknas.");
      const { data, error } = await db.rpc("join_scene", {
        p_character: characterId,
        p_place: b.placeId,
        p_hidden: b.hidden === true,
      });
      if (error) return dbError(error);
      await runDetections(db, data as string);
      await runRecognitions(db, data as string);
      return json({ sceneId: data });
    }
    case "/post": {
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      const mode = b.mode as (typeof MODES)[number];
      if (!MODES.includes(mode)) return problem("BAD_REQUEST", "Okänt läge.");
      const body = typeof b.body === "string" ? b.body.trim() : "";
      if (mode !== "introduce" && (body.length < 1 || body.length > 4000))
        return problem("BAD_REQUEST", "Skriv något, högst 4000 tecken.");
      if (body.length > 4000) return problem("BAD_REQUEST", "Högst 4000 tecken.");
      const to = b.toPersonaId === undefined || b.toPersonaId === null ? null : b.toPersonaId;
      if (to !== null && !isId(to)) return problem("BAD_REQUEST", "Ogiltig mottagare.");
      if (mode === "whisper" && to === null) return problem("BAD_REQUEST", "Välj vem du viskar till.");
      const { data, error } = await db.rpc("post_in_scene", {
        p_character: characterId,
        p_scene: b.sceneId,
        p_mode: mode,
        p_body: body,
        p_to_persona: to,
      });
      if (error) return dbError(error);
      return json({ postId: data });
    }
    case "/hide": {
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      const { error } = await db.rpc("hide_in_scene", { p_character: characterId, p_scene: b.sceneId });
      if (error) return dbError(error);
      await runDetections(db, b.sceneId);
      return json({ ok: true });
    }
    case "/invite": {
      if (!isId(b.sceneId) || !isId(b.personaId)) return problem("BAD_REQUEST", "Välj vem du bjuder in.");
      const { error } = await db.rpc("invite_to_scene", {
        p_character: characterId,
        p_scene: b.sceneId,
        p_persona: b.personaId,
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/summary": {
      const body = typeof b.body === "string" ? b.body.trim() : "";
      if (!isId(b.sceneId) || body.length < 10 || body.length > 4000)
        return problem("BAD_REQUEST", "Ett referat är 10–4000 tecken.");
      const { data, error } = await db.rpc("write_summary", {
        p_character: characterId,
        p_scene: b.sceneId,
        p_body: body,
      });
      if (error) return dbError(error);
      return json({ summaryId: data }, 201);
    }
    case "/reveal": {
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      const { error } = await db.rpc("reveal_in_scene", { p_character: characterId, p_scene: b.sceneId });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/leave": {
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      const { error } = await db.rpc("leave_scene", { p_character: characterId, p_scene: b.sceneId });
      if (error) return dbError(error);
      return json({ ok: true });
    }
  }
  return problem("NOT_FOUND", "Okänd väg.");
});
