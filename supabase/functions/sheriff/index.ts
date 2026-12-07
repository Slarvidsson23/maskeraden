// Sheriffen. Alla anrop görs som en rollperson (X-Character-Id) med sheriffens mandat, som prövas i databasen.
//   POST /sheriff/hound        { districtId, remove? }        Placera eller kalla hem en hund
//   POST /sheriff/investigate  { areaId }                     Undersöka brottsplats. 1 timme
//   POST /sheriff/register     { placeId }                    Korsreferera register. 1 timme
//   POST /sheriff/wanted       { personaId, level, reason }   Efterlysa, nivå 1–3
//   POST /sheriff/wanted/lift  { wantedId }
//   POST /sheriff/summon       { personaId, reason }          Kalla till förhör, svar inom två nätter
//   POST /sheriff/accuse       { evidenceId, text }           Lägga fram bevis inför fursten
import {
  crossReference,
  cryptoRng,
  IDENTIFY_SUCCESSES,
  investigateScene,
  wantedLevelAllowed,
  TIME,
} from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { touchNight } from "../_shared/night.ts";
import { toSheet, type CharacterRow, type SheetRow } from "../_shared/sheet.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";

const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
const text = (v: unknown, min: number, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length >= min && t.length <= max ? t : null;
};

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
  const { data: isSheriff } = await db.rpc("holds_office", {
    p_character: characterId,
    p_kinds: ["sheriff"],
  });
  if (isSheriff !== true) return problem("DENIED", "Det kräver sheriffens mandat.");

  const loadSheet = async () => {
    const [{ data: c }, { data: s }] = await Promise.all([
      db
        .from("character")
        .select("id, kind, true_generation, temp_generation, domitor_character_id")
        .eq("id", characterId)
        .single(),
      db.from("character_sheet").select("*").eq("character_id", characterId).single(),
    ]);
    return c && s ? toSheet(c as CharacterRow, s as SheetRow) : null;
  };

  switch (subpath(req, "sheriff")) {
    case "/hound": {
      if (!isId(b.districtId)) return problem("BAD_REQUEST", "Välj en stadsdel.");
      const { data, error } = await db.rpc("place_hound", {
        p_sheriff: characterId,
        p_district: b.districtId,
        p_remove: b.remove === true,
      });
      if (error) return dbError(error);
      return json({ hounds: data });
    }
    case "/investigate": {
      if (!isId(b.areaId)) return problem("BAD_REQUEST", "Välj ett område.");
      const [sheet, { data: traces }] = await Promise.all([
        loadSheet(),
        db.rpc("scene_traces", { p_sheriff: characterId, p_area: b.areaId }),
      ]);
      if (!sheet) return problem("NOT_FOUND", "Rollpersonen finns inte.");
      const newest = (traces as { created_at: string }[] | null)?.[0];
      const nights = newest
        ? Math.floor((Date.now() - new Date(newest.created_at).getTime()) / 86_400_000)
        : 0;
      const r = investigateScene(sheet, nights, cryptoRng());
      const { data, error } = await db.rpc("record_investigation", {
        p_sheriff: characterId,
        p_area: b.areaId,
        p_found: r.found,
        p_identify: r.found >= IDENTIFY_SUCCESSES,
      });
      if (error) return dbError(error);
      return json({ roll: { dice: r.roll.dice, result: r.roll.result }, found: data });
    }
    case "/register": {
      if (!isId(b.placeId)) return problem("BAD_REQUEST", "Välj en plats.");
      const sheet = await loadSheet();
      if (!sheet) return problem("NOT_FOUND", "Rollpersonen finns inte.");
      const r = crossReference(sheet, cryptoRng());
      if (!r.ok) {
        const { error } = await db.rpc("spend_hours", { p_character: characterId, p_hours: TIME.sheriffAsk });
        if (error) return dbError(error);
        return json({ roll: { dice: r.roll.dice, result: r.roll.result }, seen: [] });
      }
      const { data, error } = await db.rpc("place_register", { p_sheriff: characterId, p_place: b.placeId });
      if (error) return dbError(error);
      return json({ roll: { dice: r.roll.dice, result: r.roll.result }, seen: data ?? [] });
    }
    case "/wanted": {
      const level = Number(b.level);
      const reason = text(b.reason, 3, 500);
      if (!isId(b.personaId) || !reason) return problem("BAD_REQUEST", "Ange vem och varför.");
      if (!wantedLevelAllowed(level)) return problem("DENIED", "Högre än nivå 3 kräver furstens beslut.");
      const { data, error } = await db.rpc("issue_wanted", {
        p_sheriff: characterId,
        p_persona: b.personaId,
        p_level: level,
        p_reason: reason,
      });
      if (error) return dbError(error);
      return json({ wantedId: data }, 201);
    }
    case "/wanted/lift": {
      if (!isId(b.wantedId)) return problem("BAD_REQUEST", "wantedId saknas.");
      const { error } = await db.rpc("lift_wanted", { p_sheriff: characterId, p_wanted: b.wantedId });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/summon": {
      const reason = text(b.reason, 3, 500);
      if (!isId(b.personaId) || !reason) return problem("BAD_REQUEST", "Ange vem och varför.");
      const { data, error } = await db.rpc("summon", {
        p_by: characterId,
        p_persona: b.personaId,
        p_reason: reason,
      });
      if (error?.code === "23505") return problem("CONFLICT", "Personen är redan kallad.");
      if (error) return dbError(error);
      return json({ caseId: data }, 201);
    }
    case "/accuse": {
      const words = text(b.text, 3, 2000);
      if (!isId(b.evidenceId) || !words) return problem("BAD_REQUEST", "Välj bevis och skriv anklagelsen.");
      const { data, error } = await db.rpc("accuse", {
        p_sheriff: characterId,
        p_evidence: b.evidenceId,
        p_text: words,
      });
      if (error?.code === "23505")
        return problem("CONFLICT", "Det finns redan en öppen anklagelse mot personen.");
      if (error) return dbError(error);
      return json({ caseId: data }, 201);
    }
  }
  return problem("NOT_FOUND", "Okänd väg.");
});
