// Ekonomi och domäner. Alla anrop görs som en rollperson (X-Character-Id).
//   POST /economy/domain   { areaId, text }            Sök hovets erkännande för ett ledigt område
//   POST /economy/sphere   { sphere }                  Vilken sfär Influence-inkomsten går till
//   POST /economy/give     { personaId, amount, note }  Ge kapital till en persona du känner
//   POST /economy/business/buy        { slug }          Köp in dig i en verksamhet som ingen äger
//   POST /economy/business/extraction { slug, level }   Uttagsnivå. Hårt och utsugning prövar samvetet.
//   POST /economy/business/keeper     { slug, act }     Det du gör med föreståndaren (tala, hoj-lonen, hota …)
//   POST /economy/business/boast      { slug, text }    Säg i scenen att verksamheten är din
//   POST /economy/business/tend       { slug, action }  Vårda, bygga ut eller släppa (tend|expand|release)
//   POST /economy/business/hunt       { slug }          Jaga bland dina egna människor, en timme
//   POST /economy/business/attack     { slug, kind, points }  Rör dig mot en verksamhet du misstänker någon bakom
//   POST /economy/business/defend     { challenge, points }   Försvara en av dina mot den som rör sig
import {
  conscienceCheck,
  cryptoRng,
  CHALLENGE_MAX_POINTS,
  EXTRACTION,
  isChallengeKind,
  isExtraction,
  sinReaches,
  SPHERES,
} from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { touchNight } from "../_shared/night.ts";
import { isOwnerAct, keeperAct } from "../_shared/folket.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";
import { requireModule } from "../_shared/moduler.ts";

const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
const isSlug = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9-]{2,60}$/.test(v);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const b = await readJson(req);
  if (!b) return problem("BAD_REQUEST", "Ogiltig JSON.");
  const db = serviceClient();
  // Rörelserna finns inte i alla epoker (regelprofilens modul businesses).
  if (subpath(req, "economy").startsWith("/business/")) {
    const off = await requireModule(db, characterId, "businesses");
    if (off) return off;
  }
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
    case "/business/buy": {
      if (!isSlug(b.slug)) return problem("BAD_REQUEST", "Välj en verksamhet.");
      const { data, error } = await db.rpc("business_acquire", { p_character: characterId, p_slug: b.slug });
      if (error) return dbError(error);
      return json(data);
    }
    case "/business/keeper": {
      // Det rollen gör med föreståndaren: talar, höjer lönen, ger sig till känna, ber om en tjänst, hotar.
      if (!isSlug(b.slug) || !isOwnerAct(b.act) || b.act === "vakta")
        return problem("BAD_REQUEST", "Välj verksamhet och vad du gör.");
      const out = await keeperAct(db, characterId, b.slug, b.act);
      if ("error" in out && out.error) return dbError(out.error);
      return json(out);
    }
    case "/business/extraction": {
      if (!isSlug(b.slug) || !isExtraction(b.level))
        return problem("BAD_REQUEST", "Välj verksamhet och nivå.");
      const { data: old, error } = await db.rpc("business_set_extraction", {
        p_character: characterId,
        p_slug: b.slug,
        p_level: b.level,
      });
      if (error) return dbError(error);
      // Att välja att pressa människorna är synden. Den prövas när beslutet fattas, inte varje kapitel.
      const sin = EXTRACTION[b.level].sin;
      if (!sin || old === b.level) return json({ conscience: null });
      const { data: sheet } = await db
        .from("character_sheet")
        .select("humanity, virtues, blood_max")
        .eq("character_id", characterId)
        .single();
      if (!sheet || !sinReaches(sin.level, sheet.humanity)) return json({ conscience: null });
      const virtues = (sheet.virtues ?? {}) as Record<string, number>;
      const check = conscienceCheck(virtues.conscience ?? 1, cryptoRng());
      if (check.result !== "held") {
        const { error: e2 } = await db.rpc("apply_story_effects", {
          p_character: characterId,
          p_effects: [
            {
              type: "humanity",
              amount: -1,
              ...(check.result === "broken" ? { conscience: -1 } : {}),
              reason: sin.act,
            },
          ],
          p_area_slug: null,
          p_blood_max: sheet.blood_max,
          p_title: sin.act,
          p_source: "business",
        });
        if (e2) return dbError(e2);
      }
      return json({ conscience: check.result });
    }
    case "/business/boast": {
      const words = typeof b.text === "string" ? b.text.trim().slice(0, 600) : "";
      if (!isSlug(b.slug) || words.length < 3) return problem("BAD_REQUEST", "Säg något.");
      const { data, error } = await db.rpc("business_boast", {
        p_character: characterId,
        p_slug: b.slug,
        p_body: words,
      });
      if (error) return dbError(error);
      // Ett skryt syns: uppmärksamheten stiger med en.
      await db.rpc("empire_bump", { p_character: characterId, p_n: 1 });
      return json(data);
    }
    case "/business/hunt": {
      if (!isSlug(b.slug)) return problem("BAD_REQUEST", "Välj verksamhet.");
      const { data, error } = await db.rpc("business_hunt", { p_character: characterId, p_slug: b.slug });
      if (error) return dbError(error);
      return json(data);
    }
    case "/business/tend": {
      const action = b.action;
      if (!isSlug(b.slug) || (action !== "tend" && action !== "expand" && action !== "release"))
        return problem("BAD_REQUEST", "Välj verksamhet och vad du vill göra.");
      const { data, error } = await db.rpc("business_tend", {
        p_character: characterId,
        p_slug: b.slug,
        p_action: action,
      });
      if (error) return dbError(error);
      return json(data);
    }
    case "/business/attack": {
      const points = Number(b.points);
      if (
        !isSlug(b.slug) ||
        !isChallengeKind(b.kind) ||
        !Number.isInteger(points) ||
        points < 1 ||
        points > CHALLENGE_MAX_POINTS
      )
        return problem("BAD_REQUEST", "Välj verksamhet, sätt och styrka.");
      const { data, error } = await db.rpc("business_attack", {
        p_character: characterId,
        p_slug: b.slug,
        p_kind: b.kind,
        p_points: points,
      });
      if (error) return dbError(error);
      return json(data);
    }
    case "/business/defend": {
      const points = Number(b.points);
      if (!isId(b.challenge) || !Number.isInteger(points) || points < 1 || points > CHALLENGE_MAX_POINTS)
        return problem("BAD_REQUEST", "Välj utmaning och styrka.");
      const { data, error } = await db.rpc("business_defend", {
        p_character: characterId,
        p_challenge: b.challenge,
        p_points: points,
      });
      if (error) return dbError(error);
      return json(data);
    }
  }
  return problem("NOT_FOUND", "Okänd väg.");
});
