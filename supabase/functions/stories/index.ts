// Stories: korta berättelser som kostar nattens timmar och lämnar verkliga följder i staden.
//   POST /stories/list     Alla stories rollpersonen kan se, med läge (öppen, vilar, pågår), och den pågående storyn
//   POST /stories/current  Den pågående storyn, med nodens text och val
//   POST /stories/travel   { routeId }    Res längs en väg från platsen rollen står på (G3)
//   POST /stories/start    { storyId }    Ett samtal går bara att börja där bifiguren står
//   POST /stories/choose   { runId, choiceId, revision, key }   key gör valet idempotent
//   POST /stories/leave    { runId }               Gå därifrån. Storyn pausas och kan fortsätta senare.
//   POST /stories/back     { runId }               Backa: ta tillbaka ett val utan slag och utan följd
//   POST /stories/wait                             Vänta och se på platsen där rollen står. En timme
//   POST /stories/chronicle                        Krönikan: varje natt, som den var och som människorna såg den
//   POST /stories/journal                          Dagboken: stories rollpersonen har upplevt, med det som hände
import {
  ENDING_GROUPS,
  ENDINGS,
  ENSEMBLE_CAST,
  kaj4Receipt,
  NPCS,
  PLACES,
  reckoning,
  STORIES,
  storyById,
  unseenEvents,
  besoktaNoder,
  introduktioner,
  personerINod,
  sceneLayers,
  type SceneLayers,
  type KordaBerattelse,
  registret,
  NIGHT_WINDOWS,
  nightsUsed,
  rumorWord,
} from "../../../packages/content/src/index.ts";
import {
  type AppliedEffect,
  choose,
  moralLine,
  vowAgainLine,
  cryptoRng,
  EMPTY_WORLD,
  meets,
  generationLimits,
  innerVoices,
  aftermathLine,
  isDenied,
  chance,
  type StepResult,
  isEstate,
  eraOf,
  featuresOfEra,
  gameOfEra,
  personalize,
  resultNotes,
  deedsFromEffects,
  type Story,
  storyAvailable,
  threadBecause,
  type StoryContext,
  traitValue,
  type TraitRef,
  type StoryWorld,
  type ItemState,
  type CharacterCondition,
  viewNode,
} from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { touchNight } from "../_shared/night.ts";
import { earnTraits } from "../_shared/fortjanat.ts";
import { resolveIntrigue } from "../_shared/intrig.ts";
import { innerTracesOf, statusIdsOf } from "../_shared/rykte.ts";
import { type CharacterRow, type SheetRow, toSheet } from "../_shared/sheet.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";

interface Loaded {
  ctx: StoryContext;
  /** En människa före förvandlingen (Giovannikrönikan). */
  mortal: boolean;
  bloodMax: number;
  chronicleId: string;
  limits: Record<string, string>;
}

async function load(db: SupabaseClient, characterId: string): Promise<Loaded | null> {
  // Svarstiderna (granskningen 13 december): rollens läge i ett anrop i stället för sjutton, och statusarna och det
  // inre livet samtidigt.
  const [{ data: bundle }, statusIds, inner] = await Promise.all([
    db.rpc("story_load", { p_character: characterId }),
    statusIdsOf(db, characterId).catch(() => [] as string[]),
    innerTracesOf(db, characterId).catch(() => ({ traces: [], deedCounts: {} })),
  ]);
  const b = (bundle ?? {}) as Record<string, unknown>;
  // Raderna kommer som JSON ur databasen, precis som de kom ur select tidigare.
  // deno-lint-ignore no-explicit-any
  const c = b.character as any;
  // deno-lint-ignore no-explicit-any
  const s = b.sheet as any;
  const flags = b.flags;
  const world = b.world;
  const insights = b.insights as { key: string }[] | null;
  const owned = b.owned as
    { slug: string; level: number; keeper_loyalty: number; extraction: string }[] | null;
  const openClans = b.open_clans;
  const vows = b.vows as { key: string }[] | null;
  const broken = b.broken as { key: string }[] | null;
  const legacy = b.legacy;
  const items = b.items as { key: string; state: string; wear: number }[] | null;
  const conditions = b.conditions as { kind: string; by_label: string | null }[] | null;
  const ensemble = b.ensemble;
  if (!c || !s) return null;
  const virtues = (s.virtues ?? {}) as Record<string, number>;
  return {
    // En människa före förvandlingen (Giovannikrönikan): inga röster från Hungern eller Odjuret.
    mortal: c.kind === "mortal_pc",
    ctx: {
      // Låsta discipliner (Giovannikrönikan, före förklaringen i borgen) finns i blodet men inte i valen.
      sheet: (() => {
        const sh = toSheet(c as CharacterRow, s as SheetRow);
        return (c as { disciplines_locked?: boolean }).disciplines_locked ? { ...sh, disciplines: {} } : sh;
      })(),
      clan: c.true_clan ?? "",
      selfControl: Number(virtues.self_control ?? 1),
      virtues,
      flags: (flags ?? {}) as Record<string, boolean>,
      world: {
        ...EMPTY_WORLD,
        ...((world ?? {}) as Partial<StoryWorld>),
        // Rörelserna rollen äger. Ägarskapet är källdata och stannar på servern.
        businesses: Object.fromEntries(
          (owned ?? []).map((b) => [
            b.slug as string,
            { level: Number(b.level), loyalty: Number(b.keeper_loyalty), extraction: String(b.extraction) },
          ]),
        ),
        openClans: (openClans as string[] | null) ?? [],
      },
      limits: (c.content_limits ?? {}) as Record<string, string>,
      ambition: (c.ambition as string | null) ?? null,
      tie: c.tie_name
        ? {
            name: c.tie_name as string,
            relation: (c.tie_relation as string) ?? "van",
            state: ((c.tie_state as string) ?? "tryggt") as "tryggt" | "oroligt" | "hotat" | "forlorat",
            threat: c.tie_threat === true,
          }
        : null,
      insights: (insights ?? []).map((i) => i.key as string),
      vows: (vows ?? []).map((v) => v.key as string),
      brokenVows: (broken ?? []).map((v) => v.key as string),
      statuses: statusIds,
      traces: inner.traces,
      deedCounts: inner.deedCounts,
      // Det inre livet: naturen och livet innan färgar rösterna.
      nature: (s.nature as string | null) ?? null,
      concept: (c.concept as string | null) ?? null,
      convictions: Array.isArray(c.convictions)
        ? (c.convictions as { key: string; state: "lever" | "sviktar" | "brusten" }[]).map((x) => ({
            key: x.key,
            state: x.state,
          }))
        : [],
      // Epoken: språken, läskunnigheten och ståndet (G2).
      languages: Array.isArray(c.languages) ? (c.languages as string[]) : ["svenska"],
      literate: c.literate !== false,
      estate: isEstate(c.estate) ? c.estate : null,
      // Krönikans epok: en berättelse erbjuds bara i sin egen epok.
      era: eraOf((c.chronicle as unknown as { era: string | null } | null)?.era).id,
      legacy: (legacy as string[] | null) ?? [],
      items: (items ?? []).map((i) => ({
        key: i.key as string,
        state: i.state as ItemState,
        wear: Number(i.wear),
      })),
      conditions: (conditions ?? []).map((x) => ({
        kind: x.kind as CharacterCondition,
        by: (x.by_label as string | null) ?? null,
      })),
      ensemble: (ensemble ?? {}) as StoryContext["ensemble"],
      ensembleCast: ENSEMBLE_CAST,
    },
    bloodMax: generationLimits(c.temp_generation ?? c.true_generation ?? 13).maxBlood,
    chronicleId: c.chronicle_id,
    limits: (c.content_limits ?? {}) as Record<string, string>,
  };
}

/** Områdenas namn för krönikans mänskliga version. */
const AREA_NAMES: Record<string, string> = {
  "gamla-stan": "Gamla stan",
  soderport: "Söderport",
  centralstationen: "Centralstationen",
  kajerna: "Kajerna",
  farjelaget: "Färjeläget",
};

const NAMES: Record<string, string> = Object.fromEntries(NPCS.map((n) => [n.slug, n.name]));

/**
 * Var rollen står just nu och vilka bifigurer som står där med henne. Samtal går bara att börja med
 * den som är på samma plats.
 */
/** Spelas Maskeraden som enspelarspel? Så är det om inte krönikan säger annat. */
async function solo(db: SupabaseClient): Promise<boolean> {
  const { data } = await db.rpc("game_mode");
  return data !== "multi";
}

async function hereNow(
  db: SupabaseClient,
  characterId: string,
): Promise<{ place: string | null; npcs: string[] }> {
  const { data: me } = await db
    .from("scene_participant")
    .select("scene_id, scene:scene_id (place:place_id (slug))")
    .eq("character_id", characterId)
    .is("left_at", null)
    .order("joined_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!me) return { place: null, npcs: [] };
  const place = (me.scene as unknown as { place: { slug: string } | null } | null)?.place?.slug ?? null;
  const { data: others } = await db
    .from("scene_participant")
    .select("persona_id")
    .eq("scene_id", me.scene_id)
    .is("left_at", null);
  const personas = (others ?? []).map((o) => o.persona_id as string);
  if (personas.length === 0) return { place, npcs: [] };
  const { data: npcs } = await db.from("npc").select("slug").in("persona_id", personas);
  return { place, npcs: (npcs ?? []).map((n) => n.slug as string) };
}

/** En story med ett tema som spelaren sagt nej till visas inte. */
const allowed = (s: Story, limits: Record<string, string>) => s.themes.every((t) => limits[t] !== "no");

/**
 * Första mötena i scenen, med det rollen kan läsa i personerna med sina förmågor. Läsningarna står också för
 * personer rollen redan känner, när de är i scenen (feedbacken 13 december, kväll).
 */
function withReadings(
  layers: SceneLayers,
  ctx: StoryContext,
  intro: { namn: string; slag: "forsta" | "mer"; text: string }[],
  story: Story,
  nodeId: string,
) {
  const trait = (r: string) => traitValue(ctx, r as TraitRef);
  const out = intro.map((i) => ({ ...i, lasningar: layers.readings(i.namn, trait) }));
  for (const p of personerINod(story, nodeId)) {
    if (out.some((o) => o.namn === p.namn)) continue;
    const l = layers.readings(p.namn, trait);
    if (l.length) out.push({ namn: p.namn, slag: "mer", text: "", lasningar: l });
  }
  return out;
}

/** Summan av ett slags följd i ett steg: blod, Vilja eller Mänsklighet. */
function deltaOf(effects: readonly { type: string }[], type: "blood" | "willpower" | "humanity"): number {
  return effects
    .filter((e) => e.type === type)
    .reduce((n, e) => n + Number((e as { amount?: number }).amount ?? 0), 0);
}

/**
 * Ett val som en händelse för spelledningens utvärdering: berättelse, nod, val, slag mot förväntad chans, följder,
 * vilka val som var låsta, klan och om rollen var människa. Inga namn.
 */
async function logChoice(
  db: SupabaseClient,
  a: {
    run: { id: string; node_id: string; story_version?: number | null };
    characterId: string;
    story: Story;
    choiceId: string;
    step: StepResult;
    ctx: StoryContext;
    mortal: boolean;
  },
): Promise<void> {
  const view = viewNode(a.story, a.run.node_id, a.ctx);
  const roll = a.step.roll;
  await db.rpc("log_choice_event", {
    p: {
      run_id: a.run.id,
      character_id: a.characterId,
      game: gameOfEra(a.ctx.era),
      era: a.ctx.era ?? "nutid",
      story_id: a.story.id,
      story_version: a.run.story_version ?? 1,
      node_id: a.run.node_id,
      choice_id: a.choiceId,
      next_node: a.step.next === "END" ? null : a.step.next,
      outcome: a.step.outcome,
      pool: roll?.pool ?? null,
      difficulty: roll?.difficulty ?? null,
      expected: roll ? chance({ pool: roll.pool, difficulty: roll.difficulty }).success : null,
      successes: roll?.total ?? null,
      blood: deltaOf(a.step.effects, "blood"),
      willpower: deltaOf(a.step.effects, "willpower"),
      humanity: deltaOf(a.step.effects, "humanity"),
      conscience: a.step.conscience?.result ?? null,
      beast: a.step.beast,
      options: (view?.choices ?? []).map((c) => ({ id: c.id, available: c.available })),
      clan: a.mortal ? null : a.ctx.clan || null,
      kind: a.mortal ? "mortal" : "vampire",
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  // Varje svar bär sin tidtagning (Server-Timing): behörigheten och läsningen före det vägen själv gör.
  const clock = timer();
  const path = subpath(req, "stories");
  const res = await handle(req, path, clock);
  clock.done(`stories${path}`);
  return clock.withTiming(res, "append");
});

async function handle(req: Request, path: string, clock: ReturnType<typeof timer>): Promise<Response> {
  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const b = await readJson(req);
  if (!b) return problem("BAD_REQUEST", "Ogiltig JSON.");
  clock.mark("behorighet");
  const db = serviceClient();
  // Rollens läge, hennes stories och områdenas namn beror inte av varandra och hämtas samtidigt.
  const [loaded, { data: runs }, { data: areaRows }, { data: regionRows }] = await Promise.all([
    load(db, characterId),
    db
      .from("story_run")
      .select("id, story_id, story_version, chapter_id, node_id, status, log, ended_at, revision, locked")
      .eq("character_id", characterId)
      .order("started_at", { ascending: false })
      .limit(100),
    db.from("area").select("slug, name"),
    // Giovannikrönikans berättelser utspelar sig i regioner (Rom, Jurabergen), inte i Vinterhamns områden.
    db.from("region").select("slug, name"),
  ]);
  let L = loaded;
  if (!L) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  clock.mark("lasning");
  const active = runs?.find((r) => r.status === "active") ?? null;

  type Run = NonNullable<typeof runs>[number];
  const viewOf = (run: Run, ctx: StoryContext) => {
    const story = storyById(run.story_id);
    const view = story && viewNode(story, run.node_id, ctx);
    if (!story || !view) return null;
    // Rollens spel: det som är gemensamt och det som bara hör till spelet (designgenomgången 14 december).
    const game = gameOfEra(ctx.era);
    const features = featuresOfEra(ctx.era);
    const layers = sceneLayers(game);
    const log = (run.log ?? []) as {
      text: string | null;
      from?: string;
      roll?: unknown;
      applied?: unknown[];
    }[];
    const last = log.length ? log[log.length - 1]! : null;
    return {
      // Ett val utan slag och utan följd kan tas tillbaka.
      canBack: !!last?.from && !last.roll && (last.applied ?? []).length === 0,
      runId: run.id,
      storyId: story.id,
      title: story.title,
      area: story.area,
      hours: story.hours,
      revision: Number(run.revision ?? 0),
      register: story.register ?? (story.type === "personal" ? "private" : "street"),
      lastText: log.length ? log[log.length - 1]!.text : null,
      // En perspektivscen: spelaren är någon annan i natt.
      perspective: story.perspective ?? null,
      // En låst berättelse (G4): Gå därifrån, kartan och vilan finns inte förrän låset släpper.
      locked: !!(story.locked && (run as { locked?: boolean }).locked),
      // Underlaget står kvar tills första repliken är sagd.
      brief: log.length === 0 ? (story.brief ?? null) : null,
      // De inre rösterna i underlagets ordning: oftast en, ibland två mot varandra. Samma steg ger samma röster,
      // också efter en omladdning, och det som sades i scenens tidigare steg sägs inte igen.
      ...(() => {
        const recent = log
          .map((l) => l.from)
          .filter((f): f is string => !!f)
          .flatMap((f) =>
            innerVoices(ctx, { node: story.nodes[f], seed: `${run.id}:${f}` }).map((v) => v.line),
          );
        const voices = innerVoices(ctx, {
          node: story.nodes[run.node_id],
          seed: `${run.id}:${run.node_id}`,
          recent,
          place: story.place ?? null,
        });
        // Scenens egna röster, om spelet har dem (Giovannikrönikan: människans före förvandlingen).
        const own = layers.voices(story.id, run.node_id, !!L!.mortal, (w) => meets(ctx, w));
        if (own) {
          const g = own.map((v) => ({ id: v.name.toLowerCase(), name: v.name, line: v.line }));
          return { voice: g[0] ?? null, voices: g };
        }
        return { voice: voices[0] ?? null, voices };
      })(),
      // Platsens ruta: hur den ser ut och känns, och det rollens förmågor visar.
      place_note: features.placeNotes
        ? layers.place(
            story,
            (w) => meets(ctx, w),
            (r) => traitValue(ctx, r as TraitRef),
          )
        : null,
      // Personregistret (Giovannikrönikan): första mötet med en person, eller det nya rollen förstår när de möts
      // igen i en ny berättelse. Räknas ur de andra berättelserna rollen har spelat.
      introductions: !features.register
        ? []
        : withReadings(
            layers,
            ctx,
            introduktioner(
              registret(
                [...(runs ?? [])].reverse().filter((r) => r.id !== run.id) as KordaBerattelse[],
                storyById,
              ),
              story,
              besoktaNoder(run as KordaBerattelse),
              run.node_id,
            ),
            story,
            run.node_id,
          ),
      ...view,
    };
  };
  const currentView = () => (active ? viewOf(active, L!.ctx) : null);

  const areaName = new Map(
    [...(regionRows ?? []), ...(areaRows ?? [])].map((a) => [a.slug as string, a.name as string]),
  );
  /** En berättelse som spelaren ser den i listan och bland vägarna vidare. */
  const listItem = (
    s: Story,
    chapter: string | null,
    here: { place: string | null; npcs: string[] },
    ctx: StoryContext = L!.ctx,
  ) => {
    const mine = (runs ?? []).filter((r) => r.story_id === s.id);
    const paused = mine.some((r) => r.status === "paused");
    const counted = mine.filter((r) => r.status === "done");
    const resting =
      s.cooldown === "once" ? counted.length > 0 : counted.some((r) => r.chapter_id === chapter);
    return {
      id: s.id,
      title: s.title,
      teaser: personalize(s.teaser, L!.ctx.tie),
      area: areaName.get(s.area) ?? s.area,
      hours: s.hours,
      // Trådens steg, med en rad om vad som ledde hit (tredje omtestet).
      thread: s.thread
        ? {
            id: s.thread.id,
            title: s.thread.title,
            step: s.thread.step,
            invitation: personalize(s.thread.invitation, ctx.tie),
            because: threadBecause(s, ctx),
          }
        : null,
      brief: s.brief ?? null,
      perspective: s.perspective ?? null,
      // Ett möte med bandet: visas som nästa tillfälle på bandkortet i I natt.
      tie: (s.requires ?? []).some((r) => r.type === "tie" || r.type === "tie_threat"),
      web: s.web ? { title: s.web.title } : null,
      // Platsen där berättelsen utspelar sig, och om rollen står där nu (fjärde omtestet).
      place: s.place
        ? { slug: s.place, name: PLACES[s.place]?.name ?? s.place, here: here.place === s.place }
        : null,
      conversation: s.conversation
        ? {
            npc: NAMES[s.conversation.npc] ?? s.conversation.npc,
            here: here.place === s.conversation.place && here.npcs.includes(s.conversation.npc),
          }
        : null,
      status: active?.story_id === s.id ? "active" : paused ? "paused" : resting ? "resting" : "open",
      // En låst berättelse i en krönika (G4): den är rollens nästa steg, och nattsidan visar den.
      locked: !!s.locked,
      // En natt i staden (14 december): fönstret, hur många nätter som är använda och vad som viskas om rollen.
      night:
        s.night && NIGHT_WINDOWS[s.night]
          ? {
              title: NIGHT_WINDOWS[s.night]!.title,
              intro: NIGHT_WINDOWS[s.night]!.intro,
              used: nightsUsed(NIGHT_WINDOWS[s.night]!, ctx.flags),
              total: NIGHT_WINDOWS[s.night]!.nights,
              rumor: rumorWord(NIGHT_WINDOWS[s.night]!, ctx.flags),
            }
          : null,
      categories: [
        ...(s.scenario || s.thread ? ["plot"] : []),
        ...(Object.values(s.nodes).some((n) => n.choices.some((c) => c.sin)) ? ["humanity"] : []),
        ...(s.conversation ? ["conversation"] : []),
        s.type,
      ],
    };
  };

  if (path === "/list") {
    const [{ data: chapter }, here, { data: routes }] = await Promise.all([
      db.rpc("current_chapter", { p_chronicle: L.chronicleId }),
      hereNow(db, characterId),
      // Vägarna från platsen rollen står på, som hon känner till (G3). Tom i Vinterhamn.
      db.rpc("my_routes", { p_character: characterId }),
    ]);
    return json({
      // Den pågående storyn följer med, så att en laddning av sidan räcker med ett anrop (och en läsning).
      current: currentView(),
      routes: routes ?? [],
      // Kapitlets kvitto, när kaj 4 är avgjort och rollen hade en avsikt med det.
      receipt: kaj4Receipt(L.ctx),
      // Vägen in i hovet: Toves bok och Alvas presentation. Den formella presentationen läses ur rollen.
      court: {
        book: (L.ctx.world?.npc["tove-svarte"]?.marks ?? []).includes("står i boken"),
        herald: !!L.ctx.flags["fn.alva-presenterar"],
      },
      // En story knuten till ett scenario visas bara medan det pågår, och bara om dess villkor är uppfyllda.
      stories: STORIES.filter(
        (s) =>
          !s.travel &&
          allowed(s, L!.limits) &&
          (storyAvailable(s, L!.ctx) || (runs ?? []).some((r) => r.story_id === s.id && r.status !== "done")),
      ).map((s) => listItem(s, chapter as string | null, here)),
    });
  }

  if (path === "/current") return json({ current: currentView() });
  // Personregistret i Giovannikrönikan: alla rollen har mött och vad hon vet om dem.
  if (path === "/people")
    return json({
      people: featuresOfEra(L.ctx.era).register
        ? registret([...(runs ?? [])].reverse() as KordaBerattelse[], storyById)
        : [],
    });

  // Res längs en väg (G3). Utan resescen är rollen framme direkt; med resescen börjar berättelsen, och dess slut
  // (effekten arrive) avgör var hon hamnar.
  if (path === "/travel") {
    if (typeof b.routeId !== "string" || !UUID_RE.test(b.routeId))
      return problem("BAD_REQUEST", "Välj en väg.");
    if (active) return problem("CONFLICT", "Du är redan mitt i en annan berättelse.");
    const { data: route } = await db
      .from("route")
      .select("travel_story, chronicle_id")
      .eq("id", b.routeId)
      .maybeSingle();
    if (!route || route.chronicle_id !== L.chronicleId) return problem("NOT_FOUND", "Den vägen finns inte.");
    const story = route.travel_story ? storyById(route.travel_story as string) : undefined;
    if (route.travel_story && (!story || (story.era ?? "nutid") !== (L.ctx.era ?? "nutid")))
      return problem("NOT_FOUND", "Den vägen finns inte.");
    const tn = await touchNight(db, characterId);
    if (tn) return tn;
    const { data, error } = await db.rpc("travel", {
      p_character: characterId,
      p_route: b.routeId,
      p_story_version: story?.version ?? null,
      p_entry: story?.entry ?? null,
      p_story_hours: story?.hours ?? null,
    });
    if (error) return dbError(error);
    const runId = (data as { run?: string } | null)?.run;
    if (!runId) return json({ current: null, arrived: true });
    L = (await load(db, characterId)) ?? L;
    const { data: run } = await db
      .from("story_run")
      .select("id, story_id, story_version, chapter_id, node_id, status, log, ended_at, revision, locked")
      .eq("id", runId)
      .single();
    return json({ current: run ? viewOf(run as Run, L.ctx) : null }, 201);
  }

  // Slutet: omdöme och sanning, redovisningen och arkivet. Först när frågan om kaj 4 är avgjord.
  if (path === "/ending") {
    const sc = L.ctx.world?.scenarios["vittnet-fran-kaj-4"];
    const { data: c } = await db
      .from("character")
      .select("account_id, court_standing")
      .eq("id", characterId)
      .single();
    const archiveOf = async () => {
      const { data } = await db
        .from("ending_archive")
        .select("key")
        .eq("account_id", c?.account_id ?? "");
      const have = new Set((data ?? []).map((x) => x.key as string));
      // Ett utfall som spelaren inte har nått visas utan titel.
      return ENDINGS.map((e) => ({
        key: e.key,
        group: ENDING_GROUPS[e.group],
        title: have.has(e.key) ? e.title : null,
        line: have.has(e.key) ? e.line : null,
      }));
    };
    // Slutet kommer när kaj 4 är avgjord, eller när Odjuret har tagit rollen (Humanity 0).
    if (L.ctx.sheet.humanity > 0 && (!sc || !["epilogue", "archived"].includes(sc.status)))
      return json({ ending: null, archive: await archiveOf() });
    const areas = Object.values(L.ctx.world?.areas ?? {}) as { exposure?: number }[];
    const r = reckoning({
      flags: L.ctx.flags,
      npc: L.ctx.world?.npc ?? {},
      humanity: L.ctx.sheet.humanity,
      tieName: L.ctx.tie?.name ?? null,
      tieState: L.ctx.tie?.state ?? null,
      standing: String(c?.court_standing ?? "newcomer"),
      insights: L.ctx.insights ?? [],
      outcome: sc?.outcome ?? null,
      exposure: Math.max(0, ...areas.map((a) => Number(a.exposure ?? 0))),
    });
    await db.rpc("archive_endings", { p_character: characterId, p_keys: r.endings });
    return json({ ending: r, archive: await archiveOf() });
  }

  if (path === "/wait") {
    // Vänta och se: något händer på platsen där rollen står, som hon inte har sett förut.
    const here = await hereNow(db, characterId);
    if (!here.place) return problem("DENIED", "Du står inte på någon plats. Gå dit först.");
    const [{ data: seen }, L2] = await Promise.all([
      db.rpc("place_events_seen", { p_character: characterId }),
      load(db, characterId),
    ]);
    if (!L2) return problem("NOT_FOUND", "Rollpersonen finns inte.");
    const candidates = unseenEvents(here.place, (seen as string[] | null) ?? []).filter((e) =>
      (e.requires ?? []).every((c) => meets(L2.ctx, c)),
    );
    if (candidates.length === 0)
      return json({
        text: "Du väntar en stund. Det som händer här har du redan sett. Staden får röra sig någon annanstans.",
        seen: true,
      });
    const tn = await touchNight(db, characterId);
    if (tn) return tn;
    const rng = cryptoRng();
    const ev = candidates[((rng.d10() - 1) * 10 + rng.d10() - 1) % candidates.length]!;
    const { data: place } = await db
      .from("place")
      .select("name, area:area_id (slug)")
      .eq("chronicle_id", L2.chronicleId)
      .eq("slug", here.place)
      .single();
    const effects = ev.effects ?? [];
    const { error } = await db.rpc("place_wait", {
      p_character: characterId,
      p_event: ev.key,
      p_effects: effects.filter((e) => e.type !== "relation"),
      p_area_slug: (place?.area as unknown as { slug: string } | null)?.slug ?? null,
      p_blood_max: L2.bloodMax,
      p_title: (place?.name as string | undefined) ?? "Att vänta",
    });
    if (error) return dbError(error);
    for (const e of effects)
      if (e.type === "relation")
        await db.rpc("relate", {
          p_character: characterId,
          p_npc: e.npc,
          p_trust: e.trust ?? 0,
          p_belief: e.belief ?? "",
          p_note: e.note ?? "",
          p_respect: e.respect ?? 0,
          p_loyalty: e.loyalty ?? 0,
        });
    return json({ text: ev.text, seen: false });
  }

  if (path === "/chronicle") {
    // Krönikan: nätterna rollen har levt, i två versioner. Den odöda är det som hände. Den mänskliga är det en
    // människa kunde se: tidningen, och en främling som syntes någonstans sent på natten.
    const [{ data: nights }, { data: news }, { data: persona }] = await Promise.all([
      db
        .from("night")
        .select("date, starts_at, ends_at")
        .eq("chronicle_id", L.chronicleId)
        .lte("starts_at", new Date().toISOString())
        .order("date", { ascending: false })
        .limit(30),
      db
        .from("news_item")
        .select("headline, body, created_at")
        .eq("chronicle_id", L.chronicleId)
        .order("created_at", { ascending: false })
        .limit(200),
      db
        .from("persona")
        .select("short_desc")
        .eq("character_id", characterId)
        .eq("is_primary", true)
        .maybeSingle(),
    ]);
    const desc = String(persona?.short_desc ?? "någon");
    const Desc = desc.charAt(0).toUpperCase() + desc.slice(1);
    const within = (at: string | null, n: { starts_at: string; ends_at: string }) =>
      !!at && at >= n.starts_at && (n.ends_at === "infinity" || at < n.ends_at);
    const HUMAN: Record<string, readonly string[]> = {
      street: [
        `${Desc} sågs i {area} efter midnatt. Ingen minns vad som hände där.`,
        `I {area} gick ${desc} förbi en nattöppen kiosk två gånger. Biträdet tyckte att det var konstigt.`,
      ],
      job: [
        `${Desc} hade ärenden i {area} och betalade kontant.`,
        `Någon i {area} fick besök av ${desc} sent på natten. Det var ett kort möte.`,
      ],
      personal: [
        `${Desc} satt länge med någon i {area}. De talade lågt.`,
        `En granne i {area} hörde röster i trapphuset vid fyra. En av dem tillhörde ${desc}.`,
      ],
      lore: [
        `${Desc} läste i {area} till långt in på natten.`,
        `I {area} lyste det i ett fönster hela natten. Ingen vet vem som satt där.`,
      ],
    };
    const done = (runs ?? []).filter((r) => r.status !== "active" && r.ended_at);
    return json({
      nights: (nights ?? [])
        .map((n) => {
          const mine = done.filter((r) => within(r.ended_at as string, n));
          const undead = mine.map((r) => {
            const st = storyById(r.story_id);
            const lines = ((r.log ?? []) as { text: string | null }[])
              .map((l) => l.text)
              .filter((t): t is string => !!t);
            return { title: st?.title ?? "En natt i staden", text: lines[lines.length - 1] ?? "" };
          });
          const human = [
            ...(news ?? [])
              .filter((x) => within(x.created_at as string, n))
              .map((x) => ({ title: x.headline as string, text: x.body as string })),
            ...mine.map((r, i) => {
              const st = storyById(r.story_id);
              const options = HUMAN[st?.type ?? "street"] ?? HUMAN.street!;
              const area = AREA_NAMES[st?.area ?? ""] ?? "staden";
              return {
                title: null,
                text: options[(i + String(n.date).length) % options.length]!.replace("{area}", area),
              };
            }),
          ];
          return { date: n.date as string, undead, human };
        })
        .filter((n) => n.undead.length > 0 || n.human.length > 0),
    });
  }

  if (path === "/journal") {
    // Förvandlingen: löften från första natten som rollen har brutit, med det hon sa och det hon gjorde.
    const { data: broken } = await db
      .from("vow")
      .select("key, broken_at, broken_line")
      .eq("character_id", characterId)
      .not("broken_at", "is", null)
      .order("broken_at");
    const seen = (runs ?? [])
      .filter((r) => r.status !== "active" && ((r.log ?? []) as unknown[]).length > 0)
      .slice(0, 30);
    return json({
      entries: seen.map((r) => ({
        id: r.id,
        storyId: r.story_id,
        title: storyById(r.story_id)?.title ?? "En natt i staden",
        status: r.status,
        endedAt: (r.ended_at as string | null) ?? null,
        lines: ((r.log ?? []) as { text: string | null }[])
          .map((l) => l.text)
          .filter((t): t is string => !!t),
      })),
      transformations: (broken ?? []).map((v) => ({
        at: v.broken_at as string,
        line: v.broken_line as string,
      })),
    });
  }

  if (path === "/back") {
    if (!active || b.runId !== active.id) return problem("NOT_FOUND", "Ingen berättelse att backa i.");
    const { error } = await db.rpc("story_back", { p_run: active.id, p_character: characterId });
    if (error) return dbError(error);
    const { data: run } = await db
      .from("story_run")
      .select("id, story_id, story_version, chapter_id, node_id, status, log, ended_at, revision, locked")
      .eq("id", active.id)
      .single();
    return json({ current: run ? viewOf(run, L.ctx) : null });
  }

  if (path === "/leave") {
    // Gå därifrån: storyn pausas. Det som redan hänt står kvar, och den fortsätter där den slutade.
    if (!active || b.runId !== active.id) {
      return problem("NOT_FOUND", "Ingen pågående story.");
    }
    if ((active as { locked?: boolean }).locked)
      return problem("DENIED", "Du kan inte gå härifrån. Inte än.", { reason: "LOCKED" });
    const { error } = await db
      .from("story_run")
      .update({ status: "paused" })
      .eq("id", active.id)
      .eq("status", "active");
    if (error) return dbError(error);
    return json({ current: null });
  }

  if (path === "/start") {
    const story = typeof b.storyId === "string" ? storyById(b.storyId) : undefined;
    const mine = (runs ?? []).filter((r) => r.story_id === story?.id);
    const resuming = mine.some((r) => r.status === "paused");
    // En resescen startas bara av en resa (/travel), aldrig härifrån.
    if (!story || story.travel || !allowed(story, L.limits) || (!resuming && !storyAvailable(story, L.ctx))) {
      return problem("NOT_FOUND", "Den storyn finns inte.");
    }
    if (active) {
      return problem("CONFLICT", "Du är redan mitt i en annan berättelse.");
    }
    if (story.conversation) {
      const here = await hereNow(db, characterId);
      if (here.place !== story.conversation.place || !here.npcs.includes(story.conversation.npc))
        return problem("DENIED", `${NAMES[story.conversation.npc] ?? "Hen"} är inte här just nu.`);
    }
    // Ett start som ändå skulle nekas får inte kosta nattens blod eller timmar.
    if (!resuming && story.cooldown === "once" && mine.some((r) => r.status === "done")) {
      return problem("DENIED", "Du har redan varit där.");
    }
    const tn = await touchNight(db, characterId);
    if (tn) return tn;
    // En plats i taget: den som börjar en berättelse någon annanstans har lämnat platsen hon var på.
    if (!story.conversation && (await solo(db))) {
      const { data: here } = await db
        .from("scene_participant")
        .select("scene_id")
        .eq("character_id", characterId)
        .is("left_at", null);
      for (const h of here ?? [])
        await db.rpc("leave_scene", { p_character: characterId, p_scene: h.scene_id as string });
    }
    const { data, error } = await db.rpc("start_story", {
      p_character: characterId,
      p_story: story.id,
      p_version: story.version,
      p_entry: story.entry,
      p_hours: story.hours,
      p_cooldown: story.cooldown,
    });
    if (error) return dbError(error);
    // En låst berättelse äger tiden från första stund (G4).
    if (story.locked && !resuming)
      await db
        .from("story_run")
        .update({ locked: true })
        .eq("id", data as string);
    // Den som är i ett område ser rörelserna där.
    await db.rpc("discover_area_slug", {
      p_character: characterId,
      p_area_slug: story.area,
      p_how: `Du var där i ${story.title}`,
    });
    // Läget efter väckningen: hungern kan ha ändrats av nattens kostnad.
    L = (await load(db, characterId)) ?? L;
    const { data: run } = await db
      .from("story_run")
      .select("id, story_id, story_version, chapter_id, node_id, status, log, ended_at, revision, locked")
      .eq("id", data as string)
      .single();
    return json({ current: run ? viewOf(run as Run, L.ctx) : null }, 201);
  }

  if (path === "/choose") {
    const key = typeof b.key === "string" && b.key.length >= 8 && b.key.length <= 80 ? b.key : null;
    // Samma avsikt igen, till exempel efter ett tappat svar: samma resultat, inget verkställs två gånger.
    if (key) {
      const earlier = (runs ?? []).find((r) =>
        ((r.log ?? []) as { key?: string }[]).some((l) => l.key === key),
      );
      if (earlier) {
        const entry = (
          (earlier.log ?? []) as {
            key?: string;
            text: string | null;
            roll: { dice: number[]; result: string } | null;
            applied?: AppliedEffect[];
          }[]
        ).find((l) => l.key === key)!;
        return json({
          roll: entry.roll ? { dice: entry.roll.dice, result: entry.roll.result } : null,
          text: entry.text,
          done: earlier.status === "done",
          replay: true,
          notes: resultNotes(entry.applied ?? [], NAMES),
          current: earlier.status === "active" ? viewOf(earlier, L.ctx) : null,
        });
      }
    }
    if (!active || !UUID_RE.test(String(b.runId)) || b.runId !== active.id) {
      return problem("NOT_FOUND", "Ingen pågående story.");
    }
    const story = storyById(active.story_id);
    if (!story) return problem("NOT_FOUND", "Storyn finns inte längre.");
    if (typeof b.revision === "number" && b.revision !== Number(active.revision ?? 0)) {
      return problem("CONFLICT", "Det valet är redan gjort.", {
        code: "STORY_STALE",
        current: currentView(),
      });
    }
    const step = choose(story, active.node_id, String(b.choiceId), L.ctx, cryptoRng());
    if (isDenied(step)) {
      return problem("DENIED", step.reason, { reason: step.code });
    }
    // Mätning: hur länge varje del av valet tar, i svaret (Server-Timing) och i loggen när det går långsamt.
    const t = timer();
    // Att fortsätta en story är nattens aktivitet. Intrigens belägg och anklagelser blir vanliga effekter, ur
    // stadens lott. De två läser oberoende av varandra och hämtas samtidigt.
    const [tn, intrigue] = await Promise.all([
      touchNight(db, characterId),
      resolveIntrigue(db, characterId, L.ctx, step.effects),
    ]);
    if (tn) return tn;
    step.effects = intrigue.effects;
    // Rykte-biblioteket: det som görs inför andra, och det som händer människor, blir handlingar i loggen.
    step.effects = [
      ...step.effects,
      ...deedsFromEffects(step.effects)
        .filter((d) => !step.effects.some((e) => e.type === "deed" && e.deed === d.deed))
        .map((d) => ({ type: "deed" as const, ...d })),
    ];
    t.mark("natten");
    const { data: result, error } = await db.rpc("story_step", {
      p_run: active.id,
      p_character: characterId,
      p_next: step.next,
      p_text: step.text,
      p_roll: step.roll,
      // Alla följder verkställs i samma transaktion som steget, också relationer och rörelser (M2).
      p_effects: step.effects,
      p_area_slug: story.area,
      p_blood_max: L.bloodMax,
      p_title: story.title,
      p_from: active.node_id,
      p_key: key,
      p_revision: typeof b.revision === "number" ? b.revision : null,
    });
    if (error) return dbError(error);
    t.mark("steget");
    const r = result as {
      applied: AppliedEffect[];
      text: string | null;
      done: boolean;
      replay: boolean;
    };
    // Odjuret prövades: det blir en insikt, och insikterna räknas när egenskaperna delas ut.
    if (!r.replay && step.beast) {
      const took = step.beast === "took";
      await db.rpc("apply_story_effects", {
        p_character: characterId,
        p_effects: [
          {
            type: "insight",
            key: `${took ? "odjuret" : "odjuret-holl"}.${active.id}`,
            title: took ? "Odjuret talade" : "Du höll Odjuret tillbaka",
            text: took
              ? `I ${story.title.toLowerCase()} tog hungern ordet innan du hann välja dina.`
              : `I ${story.title.toLowerCase()} ville Odjuret tala. Du lät det inte.`,
          },
        ],
        p_area_slug: null,
        p_blood_max: L.bloodMax,
        p_title: story.title,
        p_source: story.id,
      });
    }
    // Utvärderingen (14 december): valet som en händelse för spelledningen. Ett fel här stoppar aldrig spelet.
    const eventP = r.replay
      ? Promise.resolve()
      : logChoice(db, {
          run: active,
          characterId,
          story,
          choiceId: String(b.choiceId),
          step,
          ctx: L.ctx,
          mortal: !!L.mortal,
        }).catch(() => undefined);
    // Egenskaperna och hovets protokoll skriver olika saker och kan göras samtidigt.
    const traitsP = !r.replay && (r.done || step.beast) ? earnTraits(db, characterId) : Promise.resolve([]);
    // Hovets protokoll: seneschalen skickar det när mötet är slut, en gång per möte.
    if (!r.replay && step.minutes) {
      const m = step.minutes;
      const sms = [
        `Protokoll, ${story.title.toLowerCase()}.`,
        `Beslut: ${m.decision}`,
        `Ansvarig: ${m.owner}.`,
        ...(m.deadline ? [`Senast: ${m.deadline}.`] : []),
        "C. H.",
      ].join("\n");
      await db.rpc("npc_move", {
        p_character: characterId,
        p_key: `protokoll.${active.id}`,
        p_npc: "carl-holm",
        p_text: `Seneschalen Carl Holm har skickat protokollet från ${story.title.toLowerCase()}.`,
        p_sms: sms,
        p_effects: [],
        p_blood_max: L.bloodMax,
      });
    }
    const [traits] = await Promise.all([traitsP, eventP]);
    t.mark("egenskaper");
    // Det nya läget läses om, så att valen speglar blod och flaggor efter steget. Läget, steget som det sparades,
    // kapitlet och platsen hämtas samtidigt.
    const wantOpened = r.done && !r.replay;
    const [after, { data: run }, chapterRes, here] = await Promise.all([
      load(db, characterId),
      db
        .from("story_run")
        .select("id, story_id, story_version, chapter_id, node_id, status, log, ended_at, revision, locked")
        .eq("id", active.id)
        .single(),
      wantOpened
        ? db.rpc("current_chapter", { p_chronicle: L.chronicleId })
        : Promise.resolve({ data: null }),
      wantOpened ? hereNow(db, characterId) : Promise.resolve({ place: null, npcs: [] as string[] }),
    ]);
    t.mark("läget");
    // Det som valet öppnade: berättelser som går att börja nu men inte gick innan. Servern säger det, i samma svar,
    // så att spelaren får sin väg vidare direkt (granskningens F1).
    let opened: ReturnType<typeof listItem>[] = [];
    if (wantOpened && after) {
      opened = STORIES.filter(
        (s) =>
          s.id !== story.id &&
          allowed(s, L!.limits) &&
          !storyAvailable(s, L!.ctx) &&
          storyAvailable(s, after.ctx),
      ).map((s) => listItem(s, chapterRes.data as string | null, here, after.ctx));
    }
    // Efter en skada som rollen bär själv: frågan om vad som dröjer sig kvar väntar till nästa scen (det inre livet).
    if (
      !r.replay &&
      (!step.conscience || step.conscience.result === "held") &&
      step.effects.some((e) => e.type === "affected" && e.kind === "skada")
    )
      await db.rpc("apply_story_effects", {
        p_character: characterId,
        p_effects: [{ type: "flag", key: "inre.efterat", value: true }],
        p_area_slug: null,
        p_blood_max: L.bloodMax,
        p_title: story.title,
        p_source: story.id,
      });
    t.done(`stories/choose ${story.id}/${active.node_id}`);
    return t.withTiming(
      json({
        roll: step.roll ? { dice: step.roll.dice, result: step.roll.result } : null,
        text: r.text,
        done: r.done,
        replay: r.replay,
        // Vad valet faktiskt ändrade, i spelets ord. Dolda saker (flaggor, klockor) nämns inte.
        notes: [
          ...(step.moral && !r.replay ? [moralLine(step.moral)] : []),
          ...(r.replay ? [] : step.vowsAgain.map((v) => vowAgainLine(v, L!.ctx.tie))),
          ...(step.conscience?.result === "held"
            ? ["Ditt samvete höll. Du känner skulden, men du är fortfarande du."]
            : []),
          ...(step.beast === "took"
            ? ["Hungern talade åt dig. Det var Odjuret som tog ordet."]
            : step.beast === "held"
              ? ["Odjuret ville tala. Du höll det tillbaka."]
              : []),
          ...(step.minutes && !r.replay ? ["Seneschalen skriver det i protokollet."] : []),
          ...(r.replay ? [] : intrigue.notes),
          ...traits,
          ...resultNotes(r.applied ?? [], NAMES),
          ...step.effects.flatMap((e) => (e.type === "business" ? [e.note] : [])),
        ],
        conscience: step.conscience ? step.conscience.result : null,
        // Efteråt: den som skadade någon får en rad om det, också när samvetet inte prövades (det inre livet).
        after: (() => {
          if (r.replay || (step.conscience && step.conscience.result !== "held")) return null;
          const hurt = step.effects.find((e) => e.type === "affected" && e.kind === "skada");
          if (!hurt || hurt.type !== "affected") return null;
          const v = aftermathLine(after?.ctx ?? L!.ctx, hurt.person, step.conscience?.result === "held");
          return { name: v.name, line: v.line };
        })(),
        beast: step.beast,
        current: !r.done && after && run ? viewOf(run as Run, after.ctx) : null,
        opened,
      }),
    );
  }

  return problem("NOT_FOUND", "Okänd väg.");
}

/**
 * Tidtagning för ett anrop: varje del får sitt mått. Svaret bär måtten i Server-Timing, och ett anrop som tar mer än
 * en och en halv sekund skrivs i funktionens logg med delarna, så att det långsamma går att hitta.
 */
function timer() {
  const start = performance.now();
  let last = start;
  const parts: { name: string; ms: number }[] = [];
  const slug = (n: string) => n.normalize("NFD").replace(/[^a-z]/gi, "");
  return {
    mark(name: string) {
      const now = performance.now();
      parts.push({ name, ms: now - last });
      last = now;
    },
    done(label: string) {
      const total = performance.now() - start;
      if (total > 1500)
        console.warn(
          `långsamt: ${label} ${Math.round(total)} ms (${parts.map((p) => `${p.name} ${Math.round(p.ms)}`).join(", ")})`,
        );
    },
    /** "append" lägger måtten efter dem som redan finns, så att ett inre mått (valets delar) står kvar. */
    withTiming(res: Response, how: "set" | "append" = "set"): Response {
      const total = performance.now() - start;
      const value = [
        ...parts.map((p) => `${slug(p.name)};dur=${p.ms.toFixed(0)}`),
        `${how === "append" ? "hela" : "total"};dur=${total.toFixed(0)}`,
      ].join(", ");
      try {
        res.headers[how]("Server-Timing", value);
      } catch {
        // Ett svar med låsta rubriker (till exempel ett omdirigerat) får gå utan mått.
      }
      return res;
    },
  };
}
