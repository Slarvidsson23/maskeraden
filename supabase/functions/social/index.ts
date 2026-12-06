// Socialt spel: statusmarkörer (Harpya), klanprestige (primogen), rådsmöten och tjänsteskulder.
// Alla anrop görs som en rollperson (X-Character-Id). Befogenheten prövas i databasen, aldrig i klienten.
//   POST /social/marker          { personaId, positive, label, event, circle? }   Harpyan ger en markör
//   POST /social/marker/contest  { markerId, reason }                             En annan Harpya bestrider
//   POST /social/prestige        { personaId, delta }                             Primogen, inom klanen
//   POST /social/council         { placeId, startsAt, topic }                     Kalla till rådsmöte
//   POST /social/boon/propose    { personaId, myRole, level, terms, trigger?, limits?, transferable?, secret?, witnessPersonaId? }
//   POST /social/boon/act        { boonId, action, text?, transferPersonaId? }
//   POST /social/boon/witness    { boonId, accept }
import {
  BOON_LEVELS,
  boonTransition,
  type BoonAction,
  type BoonStatus,
} from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { touchNight } from "../_shared/night.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";

const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
const text = (v: unknown, min: number, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length >= min && t.length <= max ? t : null;
};
const ACTIONS: readonly BoonAction[] = [
  "accept",
  "decline",
  "invoke",
  "fulfil",
  "offer_equivalent",
  "dispute",
  "refuse",
  "confirm_paid",
  "forgive",
  "transfer",
];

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

  switch (subpath(req, "social")) {
    case "/marker": {
      const label = text(b.label, 2, 40);
      const event = text(b.event, 3, 300);
      if (!isId(b.personaId) || !label || !event) return problem("BAD_REQUEST", "Ange vem, vad och varför.");
      const { data: me } = await db
        .from("persona")
        .select("display_name")
        .eq("character_id", characterId)
        .eq("is_primary", true)
        .single();
      // Ett yttrande knyts till en bestämd händelse. Samma händelse ger högst en ändring per krets.
      const key = event.toLowerCase().replace(/\s+/g, " ").slice(0, 80);
      const { data, error } = await db.rpc("give_status_marker", {
        p_issuer: characterId,
        p_issuer_label: me?.display_name ?? "Harpyan",
        p_subject_persona: b.personaId,
        p_positive: b.positive === true,
        p_label: label,
        p_event_text: event,
        p_event_key: key,
        p_circle: "camarilla",
      });
      if (error?.code === "23505") return problem("CONFLICT", "Den händelsen har redan gett en markör.");
      if (error) return dbError(error);
      return json({ markerId: data }, 201);
    }
    case "/marker/contest": {
      const reason = text(b.reason, 3, 500);
      if (!isId(b.markerId) || !reason) return problem("BAD_REQUEST", "Ange varför.");
      const { error } = await db.rpc("contest_status_marker", {
        p_harpy: characterId,
        p_marker: b.markerId,
        p_reason: reason,
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/prestige": {
      const delta = Number(b.delta);
      if (!isId(b.personaId) || (delta !== 1 && delta !== -1))
        return problem("BAD_REQUEST", "Ogiltig begäran.");
      const { data, error } = await db.rpc("set_clan_prestige", {
        p_primogen: characterId,
        p_subject_persona: b.personaId,
        p_delta: delta,
      });
      if (error) return dbError(error);
      return json({ prestige: data });
    }
    case "/council": {
      const starts = new Date(String(b.startsAt));
      const topic = text(b.topic, 3, 500);
      if (!isId(b.placeId) || Number.isNaN(starts.getTime()) || !topic)
        return problem("BAD_REQUEST", "Välj plats, tid och ämne.");
      const { data, error } = await db.rpc("call_council", {
        p_character: characterId,
        p_place: b.placeId,
        p_starts: starts.toISOString(),
        p_topic: topic,
      });
      if (error) return dbError(error);
      return json({ eventId: data }, 201);
    }
    case "/boon/propose": {
      const terms = text(b.terms, 3, 1000);
      if (!isId(b.personaId) || !terms) return problem("BAD_REQUEST", "Ange motpart och villkor.");
      if (b.myRole !== "creditor" && b.myRole !== "debtor")
        return problem("BAD_REQUEST", "Vem är skyldig vem?");
      if (!(BOON_LEVELS as readonly string[]).includes(String(b.level)))
        return problem("BAD_REQUEST", "Okänd nivå.");
      if (b.witnessPersonaId != null && !isId(b.witnessPersonaId))
        return problem("BAD_REQUEST", "Ogiltigt vittne.");
      const { data, error } = await db.rpc("propose_boon", {
        p_character: characterId,
        p_other_persona: b.personaId,
        p_my_role: b.myRole,
        p_level: b.level,
        p_terms: terms,
        p_trigger: text(b.trigger, 0, 300) ?? "",
        p_limits: text(b.limits, 0, 300) ?? "",
        p_transferable: b.transferable === true,
        p_secret: b.secret !== false,
        p_witness_persona: b.witnessPersonaId ?? null,
      });
      if (error) return dbError(error);
      return json({ boonId: data }, 201);
    }
    case "/boon/act": {
      const action = b.action as BoonAction;
      if (!isId(b.boonId) || !ACTIONS.includes(action)) return problem("BAD_REQUEST", "Ogiltig begäran.");
      const { data: boon } = await db
        .from("boon")
        .select(
          "status, proposed_by, transferable, witness_status, creditor_character_id, debtor_character_id",
        )
        .eq("id", b.boonId)
        .maybeSingle();
      if (!boon || ![boon.creditor_character_id, boon.debtor_character_id].includes(characterId))
        return problem("NOT_FOUND", "Skulden finns inte.");
      const role = boon.creditor_character_id === characterId ? "creditor" : "debtor";
      const t = boonTransition(
        {
          status: boon.status as BoonStatus,
          proposedBy: boon.proposed_by,
          transferable: boon.transferable,
          witnessed: boon.witness_status === "confirmed",
        },
        action,
        role,
      );
      if ("denied" in t) return problem("DENIED", t.denied);
      const words = text(b.text, 0, 1000) ?? "";
      if (action === "invoke" && words.length < 3) return problem("BAD_REQUEST", "Säg vad du begär.");
      const { data, error } = await db.rpc("boon_act", {
        p_character: characterId,
        p_boon: b.boonId,
        p_action: action,
        p_from: boon.status,
        p_to: t.status,
        p_text: words,
        p_negative_marker: t.negativeMarker,
        p_transfer_persona: isId(b.transferPersonaId) ? b.transferPersonaId : null,
      });
      if (error) return dbError(error);
      return json(data);
    }
    case "/boon/witness": {
      if (!isId(b.boonId)) return problem("BAD_REQUEST", "boonId saknas.");
      const { error } = await db.rpc("witness_boon", {
        p_harpy: characterId,
        p_boon: b.boonId,
        p_accept: b.accept === true,
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
  }
  return problem("NOT_FOUND", "Okänd väg.");
});
