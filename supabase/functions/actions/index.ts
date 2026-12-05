// Spelserverns handlingar. Klienten skickar bara avsikten; servern läser tillståndet, även dolda
// värden, och låter regelmotorn avgöra. Svaren innehåller bara det användaren får veta.
//
//   POST /actions/preview   Förhandsvisa en Discipline mot en annan rollperson (pott, kostnad, risker)
//   POST /actions           Utför handlingen. Kräver Idempotency-Key.
//   POST /actions/respond   Målets svar på ett svarsfönster { windowId, choice }
import {
  cryptoRng,
  DEFAULT_PROFILE,
  disciplines,
  ENGINE_VERSION,
  isDenied,
} from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";
import { toSheet, type CharacterRow, type SheetRow } from "../_shared/sheet.ts";

const POWER_IDS: readonly disciplines.PowerId[] = [
  "dominate.command",
  "presence.awe",
  "auspex.aura_perception",
];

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
  if (b.text !== undefined && (typeof b.text !== "string" || b.text.length > 200)) return "Ogiltig text.";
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
    .select("character_id, persona_id")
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

  // Perceptionsfilter (Obfuscate, sidorum, mörker) kommer i fas 1. Tills dess uppfattar alla alla.
  const observers = present
    .filter((p) => p.character_id !== actor.characterId && p.character_id !== target.characterId)
    .map((p) => participant(p))
    .filter((p): p is disciplines.Participant => p !== null)
    .map((p) => ({ ...p, perceivesActor: true, perceivesTarget: true }));

  const place = scene.place as unknown as { is_elysium: boolean } | null;
  return {
    actor,
    target,
    actorPerceivesTarget: true,
    // Blickar modelleras inte än. Ögonkontakt antas i samma scen.
    eyeContact: true,
    observers,
    scene: { sceneId: scene.id, pace: scene.pace, isElysium: place?.is_elysium ?? false },
    profile: DEFAULT_PROFILE,
  };
}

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

  if (path === "/preview" || path === "/") {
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
    const { data: eff } = await db
      .schema("game_private")
      .from("response_window_effect")
      .select("pending_effect")
      .eq("window_id", windowId)
      .maybeSingle();
    const { data: sheet } = await db
      .from("character_sheet")
      .select("willpower_cur")
      .eq("character_id", characterId)
      .single();
    if (!eff || !sheet) return problem("INTERNAL", "Något gick fel.");
    const resolution = disciplines.respond(
      {
        characterId,
        choices: w.choices,
        defaultChoice: w.default_choice,
        seconds: 0,
        pendingEffect: eff.pending_effect,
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
