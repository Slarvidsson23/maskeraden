// Spelserverns handlingar. Klienten skickar bara avsikten; servern läser tillståndet, även dolda
// värden, och låter regelmotorn avgöra. Svaren innehåller bara det användaren får veta.
//
//   POST /actions/preview   Förhandsvisa en Discipline mot en annan rollperson (pott, kostnad, risker)
//   POST /actions           Utför handlingen. Kräver Idempotency-Key. Byggs i nästa steg (fas 1).
import { DEFAULT_PROFILE, disciplines, isDenied } from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, UUID_RE } from "../_shared/http.ts";
import { requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";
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
    return { characterId: c.id, personaId: row.persona_id, sheet: toSheet(c, s) };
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const path = new URL(req.url).pathname.replace(/^.*\/actions/, "") || "/";

  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return problem("BAD_REQUEST", "Ogiltig JSON.");
  }

  if (path === "/preview") {
    const intent = parseIntent(body);
    if (typeof intent === "string") return problem("BAD_REQUEST", intent);
    const state = await loadState(characterId, intent);
    if (!state) return problem("NOT_FOUND", "Personen eller scenen finns inte här.");
    const p = disciplines.preview(state, {
      powerId: intent.powerId,
      text: intent.text,
      willpower: intent.willpower,
    });
    if (isDenied(p)) return problem("DENIED", p.reason, { reason: p.code });
    return json(p);
  }

  if (path === "/" || path === "") {
    const key = req.headers.get("Idempotency-Key");
    if (!key || !UUID_RE.test(key)) return problem("IDEMPOTENCY_KEY_REQUIRED", "Idempotency-Key krävs.");
    return problem("NOT_IMPLEMENTED", "Att utföra handlingar byggs i nästa steg.");
  }

  return problem("NOT_FOUND", "Okänd väg.");
});
