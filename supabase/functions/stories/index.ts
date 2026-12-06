// Stories: korta berättelser som kostar nattens timmar och lämnar verkliga följder i staden.
//   POST /stories/list     Alla stories rollpersonen kan se, med läge (öppen, vilar, pågår)
//   POST /stories/current  Den pågående storyn, med nodens text och val
//   POST /stories/start    { storyId }
//   POST /stories/choose   { runId, choiceId }
//   POST /stories/leave    { runId }               Gå därifrån. Timmarna är redan använda.
//   POST /stories/journal                          Dagboken: stories rollpersonen har upplevt, med det som hände
import { NPCS, storyById, STORIES } from "../../../packages/content/src/index.ts";
import {
  choose,
  cryptoRng,
  effectNotes,
  generationLimits,
  EMPTY_WORLD,
  isDenied,
  storyAvailable,
  viewNode,
  type Story,
  type StoryContext,
  type StoryWorld,
} from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { touchNight } from "../_shared/night.ts";
import { toSheet, type CharacterRow, type SheetRow } from "../_shared/sheet.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";

interface Loaded {
  ctx: StoryContext;
  bloodMax: number;
  chronicleId: string;
  limits: Record<string, string>;
}

async function load(db: SupabaseClient, characterId: string): Promise<Loaded | null> {
  const [{ data: c }, { data: s }, { data: flags }, { data: world }] = await Promise.all([
    db
      .from("character")
      .select(
        "id, kind, chronicle_id, true_clan, true_generation, temp_generation, domitor_character_id, content_limits",
      )
      .eq("id", characterId)
      .single(),
    db.from("character_sheet").select("*").eq("character_id", characterId).single(),
    db.rpc("my_flags", { p_character: characterId }),
    // Stadens läge: kunskap, bevis, bifigurernas minne, scenarier, områden och ämbeten. Stannar på servern.
    db.rpc("story_world", { p_character: characterId }),
  ]);
  if (!c || !s) return null;
  const virtues = (s.virtues ?? {}) as Record<string, number>;
  return {
    ctx: {
      sheet: toSheet(c as CharacterRow, s as SheetRow),
      clan: c.true_clan ?? "",
      selfControl: Number(virtues.self_control ?? 1),
      virtues,
      flags: (flags ?? {}) as Record<string, boolean>,
      world: { ...EMPTY_WORLD, ...((world ?? {}) as Partial<StoryWorld>) },
    },
    bloodMax: generationLimits(c.temp_generation ?? c.true_generation ?? 13).maxBlood,
    chronicleId: c.chronicle_id,
    limits: (c.content_limits ?? {}) as Record<string, string>,
  };
}

const NAMES: Record<string, string> = Object.fromEntries(NPCS.map((n) => [n.slug, n.name]));

/** En story med ett tema som spelaren sagt nej till visas inte. */
const allowed = (s: Story, limits: Record<string, string>) => s.themes.every((t) => limits[t] !== "no");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const b = await readJson(req);
  if (!b) return problem("BAD_REQUEST", "Ogiltig JSON.");
  const db = serviceClient();
  const path = subpath(req, "stories");
  const L = await load(db, characterId);
  if (!L) return problem("NOT_FOUND", "Rollpersonen finns inte.");

  const { data: runs } = await db
    .from("story_run")
    .select("id, story_id, story_version, chapter_id, node_id, status, log, ended_at")
    .eq("character_id", characterId)
    .order("started_at", { ascending: false })
    .limit(100);
  const active = runs?.find((r) => r.status === "active") ?? null;

  const currentView = () => {
    if (!active) return null;
    const story = storyById(active.story_id);
    const view = story && viewNode(story, active.node_id, L.ctx);
    if (!story || !view) return null;
    const log = (active.log ?? []) as { text: string | null }[];
    return {
      runId: active.id,
      storyId: story.id,
      title: story.title,
      lastText: log.length ? log[log.length - 1]!.text : null,
      ...view,
    };
  };

  if (path === "/list") {
    const { data: chapter } = await db.rpc("current_chapter", { p_chronicle: L.chronicleId });
    const { data: areas } = await db.from("area").select("slug, name");
    const areaName = new Map((areas ?? []).map((a) => [a.slug as string, a.name as string]));
    return json({
      // En story knuten till ett scenario visas bara medan det pågår, och bara om dess villkor är uppfyllda.
      stories: STORIES.filter(
        (s) => allowed(s, L.limits) && (storyAvailable(s, L.ctx) || active?.story_id === s.id),
      ).map((s) => {
        const mine = (runs ?? []).filter((r) => r.story_id === s.id);
        // En story som rollen gick ifrån kan börjas om.
        const counted = mine.filter((r) => r.status !== "abandoned");
        const resting =
          s.cooldown === "once"
            ? counted.length > 0 && active?.story_id !== s.id
            : counted.some((r) => r.chapter_id === chapter && r.status !== "active");
        return {
          id: s.id,
          title: s.title,
          teaser: s.teaser,
          area: areaName.get(s.area) ?? s.area,
          hours: s.hours,
          thread: s.thread ?? null,
          status: active?.story_id === s.id ? "active" : resting ? "resting" : "open",
        };
      }),
    });
  }

  if (path === "/current") return json({ current: currentView() });

  if (path === "/journal") {
    const done = (runs ?? []).filter((r) => r.status === "done").slice(0, 30);
    return json({
      entries: done.map((r) => ({
        id: r.id,
        title: storyById(r.story_id)?.title ?? "En natt i staden",
        endedAt: (r.ended_at as string | null) ?? null,
        lines: ((r.log ?? []) as { text: string | null }[])
          .map((l) => l.text)
          .filter((t): t is string => !!t),
      })),
    });
  }

  if (path === "/leave") {
    if (!active || b.runId !== active.id) return problem("NOT_FOUND", "Ingen pågående story.");
    const { error } = await db
      .from("story_run")
      .update({ status: "abandoned", ended_at: new Date().toISOString() })
      .eq("id", active.id)
      .eq("status", "active");
    if (error) return dbError(error);
    return json({ current: null });
  }

  // Att börja eller fortsätta en story är nattens aktivitet.
  const tn = await touchNight(db, characterId);
  if (tn) return tn;

  if (path === "/start") {
    const story = typeof b.storyId === "string" ? storyById(b.storyId) : undefined;
    if (!story || !allowed(story, L.limits) || !storyAvailable(story, L.ctx))
      return problem("NOT_FOUND", "Den storyn finns inte.");
    const { data, error } = await db.rpc("start_story", {
      p_character: characterId,
      p_story: story.id,
      p_version: story.version,
      p_entry: story.entry,
      p_hours: story.hours,
      p_cooldown: story.cooldown,
    });
    if (error) return dbError(error);
    const view = viewNode(story, story.entry, L.ctx)!;
    return json(
      { current: { runId: data, storyId: story.id, title: story.title, lastText: null, ...view } },
      201,
    );
  }

  if (path === "/choose") {
    if (!active || !UUID_RE.test(String(b.runId)) || b.runId !== active.id)
      return problem("NOT_FOUND", "Ingen pågående story.");
    const story = storyById(active.story_id);
    if (!story) return problem("NOT_FOUND", "Storyn finns inte längre.");
    const step = choose(story, active.node_id, String(b.choiceId), L.ctx, cryptoRng());
    if (isDenied(step)) return problem("DENIED", step.reason, { reason: step.code });
    const { error } = await db.rpc("story_step", {
      p_run: active.id,
      p_character: characterId,
      p_next: step.next,
      p_text: step.text,
      p_roll: step.roll,
      p_effects: step.effects,
      p_area_slug: story.area,
      p_blood_max: L.bloodMax,
      p_title: story.title,
      p_from: active.node_id,
    });
    if (error) return dbError(error);
    const done = step.next === "END";
    // Det nya läget läses om, så att valen speglar blod och flaggor efter steget.
    const after = done ? null : await load(db, characterId);
    const view = done || !after ? null : viewNode(story, step.next, after.ctx);
    return json({
      roll: step.roll ? { dice: step.roll.dice, result: step.roll.result } : null,
      text: step.text,
      done,
      effects: step.effects.map((e) => e.type),
      // Vad valet ändrade, i spelets ord. Dolda saker (flaggor, klockor) nämns inte.
      notes: effectNotes(step.effects, NAMES),
      current: view
        ? { runId: active.id, storyId: story.id, title: story.title, lastText: step.text, ...view }
        : null,
    });
  }

  return problem("NOT_FOUND", "Okänd väg.");
});
