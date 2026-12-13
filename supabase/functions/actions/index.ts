// Spelserverns handlingar. Klienten skickar bara avsikten; servern läser tillståndet, även dolda
// värden, och låter regelmotorn avgöra. Svaren innehåller bara det användaren får veta.
//
//   POST /actions/preview   Förhandsvisa en Discipline mot en annan rollperson (pott, kostnad, risker)
//   POST /actions           Utför handlingen. Kräver Idempotency-Key.
//   POST /actions/respond   Målets svar på ett svarsfönster { windowId, choice }
//   POST /actions/hunt      Jaga i ett område { areaId, method, desired, willpower }. Kräver Idempotency-Key.
import {
  cryptoRng,
  DEFAULT_PROFILE,
  disciplines,
  ENGINE_VERSION,
  HUNT_METHODS,
  isDenied,
  type HuntMethodId,
} from "../../../packages/rules-engine/src/index.ts";
import { npcRespond } from "../_shared/bifigurer.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";
import { toSheet, type CharacterRow, type SheetRow } from "../_shared/sheet.ts";
import { previewHunt, runHunt } from "../_shared/hunting.ts";
import { touchNight } from "../_shared/night.ts";
import { storyLock } from "../_shared/las.ts";

const POWER_IDS: readonly disciplines.PowerId[] = [
  "dominate.command",
  "dominate.mesmerize",
  "presence.awe",
  "presence.dread_gaze",
  "auspex.aura_perception",
  "animalism.quell",
  "dementation.passion",
  "dementation.haunting",
  "dementation.eyes_of_chaos",
  "thaumaturgy.taste",
  "thaumaturgy.blood_rage",
];
/** Förmågor som inte märks av målet: den som använder dem kliver inte fram ur skuggorna. */
const QUIET_POWERS: readonly string[] = ["auspex.aura_perception", "dementation.eyes_of_chaos"];

interface DisciplineIntentBody {
  sceneId: string;
  targetPersonaId: string;
  powerId: disciplines.PowerId;
  text?: string;
  willpower?: boolean;
}

function parseIntent(body: unknown): DisciplineIntentBody | string {
  if (typeof body !== "object" || body === null) return "Ogiltig begäran.";
  const b = body as Record<string, unknown>;
  if (typeof b.sceneId !== "string" || !UUID_RE.test(b.sceneId)) return "sceneId saknas.";
  if (typeof b.targetPersonaId !== "string" || !UUID_RE.test(b.targetPersonaId))
    return "targetPersonaId saknas.";
  if (typeof b.powerId !== "string" || !POWER_IDS.includes(b.powerId as disciplines.PowerId))
    return "Okänd förmåga.";
  if (b.text !== undefined && (typeof b.text !== "string" || b.text.length > 400)) return "Ogiltig text.";
  return {
    sceneId: b.sceneId,
    targetPersonaId: b.targetPersonaId,
    powerId: b.powerId as disciplines.PowerId,
    text: b.text as string | undefined,
    willpower: b.willpower === true,
  };
}

/** Läser scenens tillstånd med serverklienten. Returnerar null om något inte stämmer (samma svar som "finns inte"). */
async function loadState(
  actorCharacterId: string,
  intent: DisciplineIntentBody,
): Promise<disciplines.UseState | null> {
  const db = serviceClient();
  const { data: scene } = await db
    .from("scene")
    .select("id, pace, status, place:place_id (is_elysium)")
    .eq("id", intent.sceneId)
    .maybeSingle();
  if (!scene || scene.status !== "open") return null;

  const { data: present } = await db
    .from("scene_participant")
    .select("character_id, persona_id, hidden_level, seen_by")
    .eq("scene_id", intent.sceneId)
    .is("left_at", null);
  if (!present) return null;
  const actorRow = present.find((p) => p.character_id === actorCharacterId);
  const targetRow = present.find((p) => p.persona_id === intent.targetPersonaId);
  if (!actorRow || !targetRow || targetRow.character_id === actorCharacterId) return null;

  const ids = present.map((p) => p.character_id as string);
  const [{ data: chars }, { data: sheets }] = await Promise.all([
    db
      .from("character")
      .select("id, kind, true_generation, temp_generation, domitor_character_id")
      .in("id", ids),
    db.from("character_sheet").select("*").in("character_id", ids),
  ]);
  if (!chars || !sheets) return null;
  const participant = (row: { character_id: string; persona_id: string }): disciplines.Participant | null => {
    const c = chars.find((x) => x.id === row.character_id) as CharacterRow | undefined;
    const s = sheets.find((x) => x.character_id === row.character_id) as SheetRow | undefined;
    if (!c || !s) return null;
    const clan = (c as CharacterRow & { true_clan?: string }).true_clan;
    const nature = (s as SheetRow & { nature?: string }).nature ?? "";
    return {
      characterId: c.id,
      personaId: row.persona_id,
      sheet: toSheet(c, s),
      virtues: ((s as SheetRow & { virtues?: Record<string, number> }).virtues ?? {}) as Record<
        string,
        number
      >,
      nature: nature || undefined,
      aura: {
        mood: AURA_BY_NATURE[nature] ?? "dämpat grått",
        diablerist: false,
        thaumaturge: clan === "tremere",
      },
    };
  };
  const actor = participant(actorRow);
  const target = participant(targetRow);
  if (!actor || !target) return null;

  // Perception: en dold deltagare uppfattas bara av den som sett igenom (Auspex).
  const row = (id: string) => present.find((p) => p.character_id === id)!;
  const perceives = (o: string, t: string) =>
    o === t || row(t).hidden_level === 0 || (row(t).seen_by as string[]).includes(o);
  const observers = present
    .filter((p) => p.character_id !== actor.characterId && p.character_id !== target.characterId)
    .map((p) => participant(p))
    .filter((p): p is disciplines.Participant => p !== null)
    .map((p) => ({
      ...p,
      perceivesActor: perceives(p.characterId, actor.characterId),
      perceivesTarget: perceives(p.characterId, target.characterId),
    }));

  const place = scene.place as unknown as { is_elysium: boolean } | null;
  return {
    actor,
    target,
    actorPerceivesTarget: perceives(actor.characterId, target.characterId),
    // Ögonkontakt kräver att båda ser varandra: en dold kan varken ge eller möta en blick.
    eyeContact: disciplines.hasEyeContact(
      perceives(actor.characterId, target.characterId),
      perceives(target.characterId, actor.characterId),
    ),
    observers,
    scene: { sceneId: scene.id, pace: scene.pace, isElysium: place?.is_elysium ?? false },
    profile: DEFAULT_PROFILE,
  };
}

const BEING_LABEL: Record<string, string> = { vampire: "vampyr", ghoul: "ghoul", mortal_pc: "dödlig" };

/** Aurans färg av rollpersonens Nature. Fas 1: aktuella känslor från scenen. */
const AURA_BY_NATURE: Record<string, string> = {
  Autocrat: "djupt purpur",
  Bravo: "blodröd kant",
  Caregiver: "ljust grönt",
  Judge: "kallt blått",
  Survivor: "smutsigt gult",
  Rebel: "orange, oroligt",
  Visionary: "guld",
  Martyr: "blekt rosa",
  Gallant: "skimrande, ombytligt",
  Conniver: "grönt med grå stråk",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const path = subpath(req, "actions");

  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const body = await readJson(req);
  if (!body) return problem("BAD_REQUEST", "Ogiltig JSON.");
  // Förutsättningarna före en jakt: ingen tärning, ingen tid och inget blod.
  if (path === "/hunt/preview") {
    const method = body.method as HuntMethodId;
    if (typeof body.areaId !== "string" || !UUID_RE.test(body.areaId) || !(method in HUNT_METHODS))
      return problem("BAD_REQUEST", "Område och sätt att jaga behövs.");
    const r = await previewHunt(serviceClient(), characterId, body.areaId, method);
    return "response" in r ? r.response : json(r.data);
  }
  if (path !== "/preview") {
    // Första aktiviteten under natten kostar 1 blod.
    const e = await touchNight(serviceClient(), characterId);
    if (e) return e;
  }

  if (path === "/hunt") {
    // I en låst berättelse jagar ingen (G4).
    const locked = await storyLock(serviceClient(), characterId);
    if (locked) return locked;
    return await doHunt(req, characterId, body);
  }

  if (path === "/preview" || path === "/") {
    // Låsta discipliner (G5, T57): den nyss förvandlade vet ännu inte vad blodet kan.
    const { data: me } = await serviceClient()
      .from("character")
      .select("kind, disciplines_locked")
      .eq("id", characterId)
      .single();
    if (me?.kind === "mortal_pc" || me?.disciplines_locked)
      return problem("DENIED", "Du vet ännu inte vad ditt blod kan. Någon måste visa dig först.", {
        reason: "DISCIPLINES_LOCKED",
      });
    const intent = parseIntent(body);
    if (typeof intent === "string") return problem("BAD_REQUEST", intent);
    const key = req.headers.get("Idempotency-Key");
    if (path === "/" && (!key || !UUID_RE.test(key)))
      return problem("IDEMPOTENCY_KEY_REQUIRED", "Idempotency-Key krävs.");
    const state = await loadState(characterId, intent);
    if (!state) return problem("NOT_FOUND", "Personen eller scenen finns inte här.");
    const use = { powerId: intent.powerId, text: intent.text, willpower: intent.willpower };

    if (path === "/preview") {
      const p = disciplines.preview(state, use);
      if (isDenied(p)) return problem("DENIED", p.reason, { reason: p.code });
      return json(p);
    }

    // Dominate och Presence drar uppmärksamhet: den som är dold kliver fram först.
    if (!QUIET_POWERS.includes(intent.powerId)) {
      const hiddenActor = await serviceClient()
        .from("scene_participant")
        .select("hidden_level")
        .eq("scene_id", intent.sceneId)
        .eq("character_id", characterId)
        .is("left_at", null)
        .maybeSingle();
      if ((hiddenActor.data?.hidden_level ?? 0) > 0) {
        await serviceClient().rpc("reveal_in_scene", { p_character: characterId, p_scene: intent.sceneId });
        for (const o of state.observers) o.perceivesActor = true;
      }
    }
    const out = disciplines.resolve(state, use, cryptoRng());
    if (isDenied(out)) return problem("DENIED", out.reason, { reason: out.code });
    const def = disciplines.powerDefinition(intent.powerId);
    const mine = out.observations.find((o) => o.recipientCharacterId === characterId);
    // Det användaren får se. Vid dold svårighet: tärningarna och om det tog, inget mer.
    const rollView = def.hiddenDifficulty
      ? { pool: out.roll.pool, dice: out.roll.dice, result: out.took ? "success" : "failure" }
      : {
          pool: out.roll.pool,
          difficulty: out.roll.difficulty,
          dice: out.roll.dice,
          total: out.roll.total,
          result: out.roll.result,
        };
    const resultView = {
      power: intent.powerId,
      took: out.took,
      template: mine?.template ?? null,
      params: mine?.params ?? {},
      roll: rollView,
    };
    const { data, error } = await serviceClient().rpc("record_discipline_use", {
      p: {
        idempotency_key: key,
        actor_character_id: characterId,
        actor_persona_id: state.actor.personaId,
        scene_id: intent.sceneId,
        power_id: intent.powerId,
        target_persona_id: intent.targetPersonaId,
        text: intent.text ?? null,
        willpower: intent.willpower ?? false,
        profile_version: state.profile.version,
        engine_version: ENGINE_VERSION,
        rng_ref: "webcrypto",
        outcome: out,
        roll_view: rollView,
        hidden_inputs: {
          targetWillpower: state.target.sheet.willpowerCur,
          targetGeneration: state.target.sheet.generation ?? null,
        },
        result_view: resultView,
      },
    });
    if (error) return dbError(error);
    // Blod: det förmågan kostar, och det Blodets vrede tvingar målet att spendera.
    if (!(data as { replayed?: boolean } | null)?.replayed && (out.cost.blood > 0 || out.drain.length > 0)) {
      await serviceClient().rpc("discipline_blood", {
        p_actor: characterId,
        p_cost: out.cost.blood,
        p_drain: out.drain,
      });
    }
    // En bifigur som en förmåga användes på reagerar. Aurasyn märker hon inte.
    if (!QUIET_POWERS.includes(intent.powerId) && !(data as { replayed?: boolean } | null)?.replayed) {
      const situation = !out.took
        ? "resisted"
        : intent.powerId.startsWith("dominate.")
          ? "obeys"
          : intent.powerId === "presence.dread_gaze"
            ? "terrified"
            : "awed";
      await npcRespond(serviceClient(), {
        sceneId: intent.sceneId,
        actorCharacterId: characterId,
        targetPersonaId: intent.targetPersonaId,
        situation,
      });
    }
    // Aurasyn ger osäkerhet, inte fakta: det som syns blir en misstanke i kontaktboken.
    if (intent.powerId === "auspex.aura_perception" && out.took) {
      const being = out.observations.find((o) => o.recipientCharacterId === characterId)?.params.being;
      if (typeof being === "string")
        await serviceClient().rpc("add_knowledge", {
          p_observer: characterId,
          p_persona: intent.targetPersonaId,
          p_field: "väsen",
          p_value: BEING_LABEL[being] ?? being,
          p_source: "Auspex",
          p_certainty: "suspicion",
        });
    }
    return json(data);
  }

  if (path === "/respond") {
    const windowId = body.windowId;
    if (typeof windowId !== "string" || !UUID_RE.test(windowId))
      return problem("BAD_REQUEST", "windowId saknas.");
    const choice = body.choice as disciplines.TargetChoice;
    const db = serviceClient();
    const { data: w } = await db
      .from("response_window")
      .select("id, character_id, choices, default_choice, status, deadline")
      .eq("id", windowId)
      .maybeSingle();
    if (!w || w.character_id !== characterId) return problem("NOT_FOUND", "Finns inte.");
    if (w.status !== "open" || new Date(w.deadline) < new Date())
      return problem("DENIED", "Tiden att svara har gått ut.", { reason: "WINDOW_CLOSED" });
    // game_private exponeras inte i PostgREST, så den väntande verkan läses via en serverfunktion.
    const { data: pending } = await db.rpc("window_pending_effect", { p_window: windowId });
    const { data: sheet } = await db
      .from("character_sheet")
      .select("willpower_cur")
      .eq("character_id", characterId)
      .single();
    if (!pending || !sheet) return problem("INTERNAL", "Något gick fel.");
    const resolution = disciplines.respond(
      {
        characterId,
        choices: w.choices,
        defaultChoice: w.default_choice,
        seconds: 0,
        pendingEffect: pending,
      },
      choice,
      { willpowerCur: sheet.willpower_cur } as Parameters<typeof disciplines.respond>[2],
    );
    if (isDenied(resolution)) return problem("DENIED", resolution.reason, { reason: resolution.code });
    const { error } = await db.rpc("answer_response_window", {
      p_character: characterId,
      p_window: windowId,
      p_resolution: resolution,
    });
    if (error) return dbError(error);
    return json({ ok: true, choice: resolution.choice });
  }

  return problem("NOT_FOUND", "Okänd väg.");
});

async function doHunt(req: Request, characterId: string, b: Record<string, unknown>): Promise<Response> {
  const key = req.headers.get("Idempotency-Key");
  if (!key || !UUID_RE.test(key)) return problem("IDEMPOTENCY_KEY_REQUIRED", "Idempotency-Key krävs.");
  if (typeof b.areaId !== "string" || !UUID_RE.test(b.areaId))
    return problem("BAD_REQUEST", "areaId saknas.");
  const method = b.method as HuntMethodId;
  if (!(method in HUNT_METHODS)) return problem("BAD_REQUEST", "Okänt sätt att jaga.");
  const r = await runHunt(serviceClient(), characterId, {
    areaId: b.areaId,
    method,
    desired: Number(b.desired),
    willpower: b.willpower === true,
    idempotencyKey: key,
  });
  if ("response" in r) return r.response;
  return json(r.data);
}
