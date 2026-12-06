// Meddelanden: grupptrådar, anslagstavlor och kanalen utanför roll.
//   POST /messages/thread/create  { name }                        Bilda ett kotteri (X-Character-Id)
//   POST /messages/thread/invite  { threadId, personaId }
//   POST /messages/thread/answer  { threadId, action }             accept, decline, leave, mute
//   POST /messages/thread/post    { threadId, body }
//   POST /messages/board/post     { placeId, body }                En lapp på platsens anslagstavla
//   POST /messages/board/remove   { postId }
//   POST /messages/ooc            { channel, body }                Utanför roll: under kontots signum
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { touchNight } from "../_shared/night.ts";
import { dbError, requireOwnCharacter, requireUser, serviceClient } from "../_shared/supabase.ts";

const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
const text = (v: unknown, min: number, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length >= min && t.length <= max ? t : null;
};
const CHANNELS = ["valkommen", "hjalp", "scensok", "allmant"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const b = await readJson(req);
  if (!b) return problem("BAD_REQUEST", "Ogiltig JSON.");
  const db = serviceClient();
  const path = subpath(req, "messages");

  if (path === "/ooc") {
    const accountId = await requireUser(req);
    if (!accountId) return problem("UNAUTHENTICATED", "Logga in först.");
    const body = text(b.body, 1, 2000);
    if (!CHANNELS.includes(String(b.channel)) || !body)
      return problem("BAD_REQUEST", "Välj kanal och skriv något.");
    const { data, error } = await db.rpc("post_ooc", {
      p_account: accountId,
      p_channel: b.channel,
      p_body: body,
    });
    if (error) return dbError(error);
    return json({ postId: data }, 201);
  }

  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  // Första aktiviteten under natten, och en avstängning gäller även här.
  const tn = await touchNight(db, characterId);
  if (tn) return tn;

  switch (path) {
    case "/thread/create": {
      const name = text(b.name, 2, 60);
      if (!name) return problem("BAD_REQUEST", "Ge kotteriet ett namn, 2–60 tecken.");
      const { data, error } = await db.rpc("create_coterie", { p_character: characterId, p_name: name });
      if (error) return dbError(error);
      return json({ threadId: data }, 201);
    }
    case "/thread/invite": {
      if (!isId(b.threadId) || !isId(b.personaId)) return problem("BAD_REQUEST", "Välj vem du bjuder in.");
      const { error } = await db.rpc("invite_to_thread", {
        p_character: characterId,
        p_thread: b.threadId,
        p_persona: b.personaId,
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/thread/answer": {
      if (!isId(b.threadId) || !["accept", "decline", "leave", "mute"].includes(String(b.action)))
        return problem("BAD_REQUEST", "Ogiltig begäran.");
      const { error } = await db.rpc("answer_thread", {
        p_character: characterId,
        p_thread: b.threadId,
        p_action: b.action,
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/thread/post": {
      const body = text(b.body, 1, 4000);
      if (!isId(b.threadId) || !body) return problem("BAD_REQUEST", "Skriv något, högst 4000 tecken.");
      const { data, error } = await db.rpc("post_thread", {
        p_character: characterId,
        p_thread: b.threadId,
        p_body: body,
      });
      if (error) return dbError(error);
      return json({ postId: data }, 201);
    }
    case "/board/post": {
      const body = text(b.body, 3, 1000);
      if (!isId(b.placeId) || !body) return problem("BAD_REQUEST", "En lapp är 3–1000 tecken.");
      const { data, error } = await db.rpc("post_board", {
        p_character: characterId,
        p_place: b.placeId,
        p_body: body,
      });
      if (error) return dbError(error);
      return json({ postId: data }, 201);
    }
    case "/board/remove": {
      if (!isId(b.postId)) return problem("BAD_REQUEST", "postId saknas.");
      const { error } = await db.rpc("remove_board_post", { p_character: characterId, p_post: b.postId });
      if (error) return dbError(error);
      return json({ ok: true });
    }
  }
  return problem("NOT_FOUND", "Okänd väg.");
});
