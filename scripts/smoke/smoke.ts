/**
 * Röktest från början till slut mot en riktig Supabase (lokal stack i CI): två spelare loggar in,
 * gör onboarding, skapar rollpersoner, möts i en scen, pratar, viskar, presenterar sig, jagar,
 * använder en Discipline, svarar och köper XP. Klientens läsfrågor är exakt de som appen använder.
 *
 * Kör: node --experimental-strip-types scripts/smoke/smoke.ts
 * Miljö: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (eller API_URL, ANON_KEY, SERVICE_ROLE_KEY).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { interludeOptions, questionAsked, quickstart } from "../../packages/rules-engine/src/index.ts";
import {
  DEL_I_TILL_II,
  DEL_II_TILL_III,
  DEL_III_TILL_IV,
  KARPATERNA_PROLOGUE,
  NY_I_DEL_II,
} from "../../packages/content/src/index.ts";
import { Q } from "../../apps/web/src/lib/queries.ts";

const URL = process.env.SUPABASE_URL ?? process.env.API_URL ?? "";
const ANON = process.env.SUPABASE_ANON_KEY ?? process.env.ANON_KEY ?? process.env.PUBLISHABLE_KEY ?? "";
const SERVICE =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SERVICE_ROLE_KEY ?? process.env.SECRET_KEY ?? "";
if (!URL || !ANON || !SERVICE) throw new Error("Saknar SUPABASE_URL, ANON_KEY eller SERVICE_ROLE_KEY");

let failures = 0;
function check(ok: unknown, what: string, detail?: unknown) {
  if (ok) console.log(`ok   ${what}`);
  else {
    failures += 1;
    console.log(`FAIL ${what}`, detail === undefined ? "" : JSON.stringify(detail));
  }
}

async function fn<T = Record<string, unknown>>(
  c: SupabaseClient,
  path: string,
  body: unknown,
  opts: { characterId?: string; key?: boolean | string } = {},
): Promise<{ status: number; data: T }> {
  const { data } = await c.auth.getSession();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: ANON,
    Authorization: `Bearer ${data.session?.access_token}`,
  };
  if (opts.characterId) headers["X-Character-Id"] = opts.characterId;
  if (opts.key) headers["Idempotency-Key"] = typeof opts.key === "string" ? opts.key : crypto.randomUUID();
  const res = await fetch(`${URL}/functions/v1/${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  // Måtten för ett val i en berättelse skrivs ut, så att röktestet visar var tiden går (fjärde omtestet).
  const timing = res.headers.get("server-timing");
  if (timing && path === "stories/choose") console.log(`  tid för valet: ${timing}`);
  return { status: res.status, data: (await res.json().catch(() => ({}))) as T };
}

async function player(email: string): Promise<SupabaseClient> {
  const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });
  const password = `pw-${crypto.randomUUID()}`;
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const c = createClient(URL, ANON, { auth: { persistSession: false } });
  const { error: e } = await c.auth.signInWithPassword({ email, password });
  if (e) throw e;
  return c;
}

async function main() {
  const run = crypto.randomUUID().slice(0, 8);
  const a = await player(`a-${run}@example.com`);
  const b = await player(`b-${run}@example.com`);
  // Människorna på platserna står annars i scenerna och räknas med. De prövas för sig sist.
  const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });
  await admin.from("npc_presence").delete().gte("from_hour", 0);
  // Röktestet prövar också det som finns mellan spelare. Det är avstängt i enspelarläget, men koden finns kvar.
  await admin.from("chronicle").update({ mode: "multi" }).eq("slug", "vinterhamn");

  // Konto och onboarding
  const acc = await a.from("account").select(Q.account).maybeSingle();
  check(acc.data && !acc.error, "kontot finns och går att läsa", acc.error);
  check(
    (await fn(a, "account/onboarding", { signum: `a_${run}`, adult: true, conduct: true })).status === 200,
    "onboarding A",
  );
  check(
    (await fn(b, "account/onboarding", { signum: `b_${run}`, adult: true, conduct: true })).status === 200,
    "onboarding B",
  );

  // Rollpersoner: A är Ventrue (Dominate), B är Toreador
  const ca = await fn<{ id: string }>(a, "characters", {
    draft: quickstart("arvtagaren", "ventrue"),
    concept: "arvtagaren",
    persona: { name: "Henrik Saar", shortDesc: "en lång man med handskar", appearance: "" },
  });
  const cb = await fn<{ id: string }>(b, "characters", {
    draft: quickstart("konststaderskan", "toreador"),
    concept: "konststaderskan",
    persona: { name: "Mira Lind", shortDesc: "en kvinna i grå kappa", appearance: "" },
  });
  check(ca.status === 201 && cb.status === 201, "två rollpersoner skapas", [ca, cb]);
  const A = ca.data.id;
  const B = cb.data.id;

  const mine = await a.from("character").select(Q.myCharacters);
  check(!mine.error && mine.data?.length === 1, "appens fråga om egna rollpersoner fungerar", mine.error);
  check(
    (mine.data?.[0] as unknown as { persona: unknown[] } | undefined)?.persona?.length === 1,
    "personan bäddas in",
    mine.data,
  );
  const sheet = await a.from("character_sheet").select(Q.sheet).eq("character_id", A).maybeSingle();
  check(sheet.data && !sheet.error, "rollbladet går att läsa", sheet.error);
  const other = await a.from("character").select("id").eq("id", B);
  check(other.data?.length === 0, "A ser inte B:s rollperson");

  // Platser och scen
  const places = await a.from("place").select(Q.places);
  check(!places.error && (places.data?.length ?? 0) >= 3, "platserna", places.error);
  const museum = places.data!.find((p) => p.slug === "stadsmuseet")!;
  const ja = await fn<{ sceneId: string }>(a, "scenes/join", { placeId: museum.id }, { characterId: A });
  const jb = await fn<{ sceneId: string }>(b, "scenes/join", { placeId: museum.id }, { characterId: B });
  check(ja.status === 200 && jb.data.sceneId === ja.data.sceneId, "båda hamnar i samma scen", [ja, jb]);
  const scene = ja.data.sceneId;

  // Realtid: B lyssnar på sin kanal
  await b.realtime.setAuth((await b.auth.getSession()).data.session!.access_token);
  const heard: string[] = [];
  const ch = b
    .channel(`char:${B}`, { config: { private: true } })
    .on("broadcast", { event: "observation" }, ({ payload }) =>
      heard.push((payload as { template: string }).template),
    );
  await new Promise<void>((resolve) => ch.subscribe((s) => s === "SUBSCRIBED" && resolve()));
  // Kanalens behörighet prövas strax efter att den öppnats. Vänta en stund innan första meddelandet.
  await new Promise((r) => setTimeout(r, 2000));

  const say = await fn(
    a,
    "scenes/post",
    { sceneId: scene, mode: "say", body: "God afton." },
    { characterId: A },
  );
  check(say.status === 200, "Säg", say.data);
  const ms = await b.rpc("my_scene", { p_character: B });
  check(!ms.error && ms.data?.participants?.length === 2, "my_scene visar båda", ms.error ?? ms.data);
  const henrik = (ms.data?.participants as { persona_id: string; label: string; is_me: boolean }[]).find(
    (p) => !p.is_me,
  )!;
  check(henrik.label === "en lång man med handskar", "okänt namn visas som beskrivning", henrik);

  await fn(a, "scenes/post", { sceneId: scene, mode: "introduce", body: "" }, { characterId: A });
  const ms2 = await b.rpc("my_scene", { p_character: B });
  check(
    (ms2.data?.participants as { label: string }[]).some((p) => p.label === "Henrik Saar"),
    "efter presentationen syns namnet",
    ms2.data,
  );

  const feed = await b
    .from("observation")
    .select(Q.observation)
    .eq("recipient_character_id", B)
    .eq("scene_id", scene);
  check(!feed.error && feed.data!.some((o) => o.template === "post.say"), "B ser repliken", feed.error);
  for (let i = 0; i < 20 && !heard.includes("post.say"); i++) await new Promise((r) => setTimeout(r, 500));
  check(heard.includes("post.say"), "repliken kom i realtid", heard);
  await b.removeChannel(ch);

  // Discipline: A befaller B
  const mira = (
    (await a.rpc("my_scene", { p_character: A })).data.participants as {
      persona_id: string;
      is_me: boolean;
    }[]
  ).find((p) => !p.is_me)!;
  const pv = await fn(
    a,
    "actions/preview",
    { sceneId: scene, targetPersonaId: mira.persona_id, powerId: "dominate.command", text: "Stanna" },
    { characterId: A },
  );
  check(
    pv.status === 200 && (pv.data as { difficulty: unknown }).difficulty === null,
    "förhandsvisningen döljer målets Vilja",
    pv.data,
  );
  const use = await fn(
    a,
    "actions",
    {
      sceneId: scene,
      targetPersonaId: mira.persona_id,
      powerId: "dominate.command",
      text: "Stanna",
      willpower: true,
    },
    { characterId: A, key: true },
  );
  check(use.status === 200, "Befallning utförs", use.data);
  const rolls = await a.from("roll").select("difficulty").limit(1);
  check(
    !rolls.error && rolls.data?.[0]?.difficulty === null,
    "svårigheten (målets Vilja) sparas inte för A",
    rolls.data,
  );
  const win = await b
    .from("response_window")
    .select(Q.responseWindow)
    .eq("character_id", B)
    .eq("status", "open");
  check(!win.error && win.data?.length === 1, "B får ett svarsfönster", win.error ?? win.data);
  if (win.data?.[0]) {
    const ans = await fn(
      b,
      "actions/respond",
      { windowId: win.data[0].id, choice: "content_limit" },
      { characterId: B },
    );
    check(ans.status === 200, "B svarar med innehållsgräns", ans.data);
  }

  // Jakt och natten
  const grounds = await b.rpc("hunting_grounds", { p_character: B });
  check(
    !grounds.error && grounds.data?.some((g: { rights: string }) => g.rights === "commons"),
    "jaktmarker med allmänningar",
    grounds.error,
  );
  const commons = grounds.data.find((g: { rights: string }) => g.rights === "commons");
  const huntKey = crypto.randomUUID();
  const hunt = await fn<{ result: { blood_now: number } }>(
    b,
    "actions/hunt",
    { areaId: commons.area_id, method: "streetwise", desired: 1 },
    { characterId: B, key: huntKey },
  );
  check(hunt.status === 200 && typeof hunt.data.result?.blood_now === "number", "jakt", hunt.data);
  const night = await b.from("character_night").select(Q.characterNight).eq("character_id", B).maybeSingle();
  check(
    !night.error && night.data && (night.data.hours_left as number) === 5,
    "en timme av natten gick åt",
    night.error ?? night.data,
  );
  // Svaret tappas och klienten skickar samma nyckel igen: samma jakt, ingen ny timme.
  const huntAgain = await fn<{ result: { blood_now: number }; replayed?: boolean }>(
    b,
    "actions/hunt",
    { areaId: commons.area_id, method: "streetwise", desired: 1 },
    { characterId: B, key: huntKey },
  );
  check(
    huntAgain.status === 200 &&
      huntAgain.data.replayed === true &&
      huntAgain.data.result?.blood_now === hunt.data.result?.blood_now,
    "en omsänd jakt ger samma utfall",
    huntAgain.data,
  );
  const nightAgain = await b
    .from("character_night")
    .select(Q.characterNight)
    .eq("character_id", B)
    .maybeSingle();
  check(nightAgain.data?.hours_left === 5, "och kostar ingen ny timme", nightAgain.data);
  const news = await b
    .from("observation")
    .select(Q.observation)
    .eq("recipient_character_id", B)
    .in("channel", ["feed", "notice"]);
  check(
    !news.error && news.data!.some((o) => o.template === "night.awake"),
    "nattkostnaden syns i Sedan sist",
    news.error,
  );

  // Kontaktbok och anteckning
  const contacts = await b.rpc("my_contacts", { p_character_id: B });
  check(!contacts.error && contacts.data?.length === 1, "kontaktboken", contacts.error);
  const upd = await b
    .from("recognition")
    .update({ nickname: "Handsken", note: "Befallde mig." })
    .eq("observer_character_id", B)
    .eq("persona_id", henrik.persona_id);
  check(!upd.error, "anteckning i kontaktboken", upd.error);

  // XP: ingen XP än, köpet nekas begripligt
  const xp = await fn(a, "characters/xp", { group: "attributes", key: "wits" }, { characterId: A });
  check(xp.status === 422, "XP-köp utan XP nekas", xp.data);
  const ledger = await a.from("xp_ledger").select(Q.xpLedger);
  check(!ledger.error, "XP-liggaren går att läsa", ledger.error);

  // ---------- Hovet ----------
  const board = await b.rpc("court_board", { p_character: B });
  check(
    !board.error &&
      board.data?.some(
        (x: { kind: string; holder_name: string | null }) => x.kind === "prince" && x.holder_name,
      ),
    "hovets bräde med fursten",
    board.error,
  );
  const edicts = await b.from("edict").select(Q.edicts);
  check(!edicts.error && (edicts.data?.length ?? 0) >= 1, "påbuden går att läsa", edicts.error);
  const pres = await fn(
    b,
    "court/present",
    { text: "Jag är Mira Lind, nyss kommen från Göteborg." },
    { characterId: B },
  );
  check(pres.status === 200, "B begär presentation", pres.data);
  const mc = await b.rpc("my_court", { p_character: B });
  check(mc.data?.standing === "guest", "B har gästpass", mc.data ?? mc.error);
  const noInbox = await b.rpc("court_inbox", { p_character: B });
  check(!noInbox.error && noInbox.data?.length === 0, "B utan ämbete ser inga ärenden", noInbox.error);

  // ---------- Spelledning ----------
  const st = await player(`s-${run}@example.com`);
  const stId = (await st.auth.getUser()).data.user!.id;
  await admin.from("platform_role").insert({ account_id: stId, role: "storyteller" });
  const notStaff = await fn(a, "staff/queue", {});
  check(notStaff.status === 404, "en spelare når inte spelledarens verktyg", notStaff);
  const queue = await fn<{ presentations: { id: string }[] }>(st, "staff/queue", {});
  check(
    queue.status === 200 && queue.data.presentations.length >= 1,
    "presentationen ligger i bedömningskön",
    queue.data,
  );
  const dec = await fn<{ as: string }>(st, "staff/decide", {
    caseId: queue.data.presentations[0]?.id,
    decision: "recognized",
    note: "Välkommen.",
  });
  check(
    dec.status === 200 && /Furste/.test(dec.data.as ?? ""),
    "spelledaren avgör i furstens namn",
    dec.data,
  );
  check((await b.rpc("my_court", { p_character: B })).data?.standing === "recognized", "B är erkänd");

  const npc = await fn<{ id: string }>(st, "staff/npcs/create", {
    name: "Elsa Nord",
    shortDesc: "en kvinna med en hund",
    clan: "gangrel",
  });
  check(npc.status === 201, "en bifigur skapas", npc.data);
  const nj = await fn<{ sceneId: string }>(st, "staff/npc/join", { npcId: npc.data.id, placeId: museum.id });
  check(nj.data.sceneId === scene, "bifiguren går in i samma scen", nj.data);
  const np = await fn(st, "staff/npc/post", {
    npcId: npc.data.id,
    sceneId: scene,
    mode: "say",
    body: "Kvällen är ung.",
  });
  check(np.status === 200, "spelledaren talar som bifiguren", np.data);
  const bSaw = await b
    .from("observation")
    .select(Q.observation)
    .eq("recipient_character_id", B)
    .eq("template", "post.say");
  check(
    bSaw.data?.some((o) => (o.params as { body?: string }).body === "Kvällen är ung."),
    "B hör bifiguren",
    bSaw.data,
  );
  const noReason = await fn(st, "staff/insight", { sceneId: scene, reason: "" });
  check(noReason.status === 400, "insyn kräver en anledning", noReason);
  const ins = await fn<{ posts: unknown[] }>(st, "staff/insight", {
    sceneId: scene,
    reason: "Röktest av insyn",
  });
  check(ins.status === 200 && ins.data.posts.length >= 2, "insyn visar alla inlägg", ins.data);

  // ---------- Perception ----------
  const c = await player(`c-${run}@example.com`);
  await fn(c, "account/onboarding", { signum: `c_${run}`, adult: true, conduct: true });
  const cc = await fn<{ id: string }>(c, "characters", {
    draft: quickstart("journalisten", "nosferatu"),
    concept: "journalisten",
    persona: { name: "Gustav Ek", shortDesc: "en figur i regnrock", appearance: "" },
  });
  const C = cc.data.id;
  const before = ((await a.rpc("my_scene", { p_character: A })).data.participants as unknown[]).length;
  const cj = await fn(c, "scenes/join", { placeId: museum.id, hidden: true }, { characterId: C });
  check(cj.status === 200, "C går in osedd (Obfuscate 2)", cj.data);
  const after = ((await a.rpc("my_scene", { p_character: A })).data.participants as unknown[]).length;
  check(after === before, "A ser inte C, inte ens som antal", { before, after });
  await fn(
    c,
    "scenes/post",
    { sceneId: scene, mode: "emote", body: "lyssnar från skuggan" },
    { characterId: C },
  );
  const aObs = await a.from("observation").select(Q.observation).eq("recipient_character_id", A);
  check(
    !aObs.data?.some((o) => JSON.stringify(o.params).includes("lyssnar från skuggan")),
    "A ser inte den dolda gestalta",
  );
  check(
    !aObs.data?.some(
      (o) =>
        o.template === "scene.arrived" &&
        (o.shown_persona_ids as string[]).length &&
        JSON.stringify(o.params).includes("Gustav"),
    ),
    "A fick ingen ankomst",
  );
  await fn(
    c,
    "scenes/post",
    { sceneId: scene, mode: "say", body: "Ni pratar för högt." },
    { characterId: C },
  );
  const aObs2 = await a
    .from("observation")
    .select(Q.observation)
    .eq("recipient_character_id", A)
    .eq("template", "scene.revealed");
  check((aObs2.data?.length ?? 0) === 1, "att tala bryter Obfuscate: A ser C kliva fram", aObs2.data);

  // ---------- Anmälan och påbud ----------
  const toReport = bSaw.data?.[0];
  const rep = await fn(b, "account/report", { observationId: toReport?.id, reason: "Röktest av anmälan" });
  check(rep.status === 200, "B anmäler ett inlägg", rep.data);
  const stolen = await fn(a, "account/report", { observationId: toReport?.id, reason: "Någon annans" });
  check(stolen.status === 404, "ingen kan anmäla något den inte själv sett", stolen);
  const q2 = await fn<{ reports: { id: string }[] }>(st, "staff/queue", {});
  check(q2.data.reports.length === 1, "anmälan ligger i kön", q2.data);
  const res = await fn(st, "staff/resolve", {
    kind: "report",
    refId: q2.data.reports[0]?.id,
    note: "Inget att åtgärda",
  });
  check(res.status === 200, "spelledaren hanterar anmälan", res.data);
  const ed = await fn(st, "staff/edict", { title: "Röktestets påbud", body: "Inga tester efter gryningen." });
  check(ed.status === 200, "ett påbud kungörs", ed.data);
  const bNews = await b
    .from("observation")
    .select(Q.observation)
    .eq("recipient_character_id", B)
    .eq("template", "court.edict");
  check((bNews.data?.length ?? 0) >= 1, "B får påbudet i Sedan sist", bNews.data);

  // ---------- Staden lever ----------
  const havenAreas = await a.rpc("hunting_grounds", { p_character: A });
  const kaj = havenAreas.data.find((g: { rights: string }) => g.rights === "commons");
  const hv = await fn(
    a,
    "city/haven/create",
    { areaId: kaj.area_id, name: "Röktestets källare" },
    { characterId: A },
  );
  check(hv.status === 201, "A skaffar ett tillhåll", hv.data);
  const myHaven = await a.from("haven").select(Q.haven).eq("character_id", A);
  check(!myHaven.error && myHaven.data?.length === 1, "A ser sitt tillhåll", myHaven.error);
  const theirHaven = await b.from("haven").select(Q.haven);
  check(!theirHaven.error && theirHaven.data?.length === 0, "B ser inte A:s tillhåll", theirHaven.error);
  const tr = await fn(a, "city/train", { ability: "brawl" }, { characterId: A });
  check(tr.status === 200 && typeof tr.data.progress === "number", "A övar", tr.data);
  const trRows = await a.from("training_progress").select(Q.training).eq("character_id", A);
  check(!trRows.error && trRows.data?.length === 1, "träningen går att läsa", trRows.error);
  const ru = await fn(
    a,
    "city/routines/save",
    { kind: "hunt", params: { areaId: kaj.area_id, method: "streetwise" } },
    { characterId: A },
  );
  check(ru.status === 201, "A sparar en rutin", ru.data);
  const ruRows = await a.from("routine").select(Q.routines).eq("character_id", A);
  check(!ruRows.error && ruRows.data?.length === 1, "rutinerna går att läsa", ruRows.error);

  const letter = await fn(
    b,
    "city/letters/send",
    { toPersonaId: henrik.persona_id, body: "Vi ses på Elysium." },
    { characterId: B },
  );
  check(letter.status === 201, "B skickar ett brev till Henrik", letter.data);
  await admin.from("letter").update({ deliver_at: new Date().toISOString() }).eq("id", letter.data.letterId);
  const delivered = await admin.rpc("deliver_letters");
  check(!delivered.error && (delivered.data as number) >= 1, "brevet levereras", delivered.error);
  const aLetters = await a.rpc("my_letters", { p_character: A });
  check(
    !aLetters.error && aLetters.data?.[0]?.other_label === "Mira Lind",
    "A läser brevet och lär sig avsändarens namn",
    aLetters.error ?? aLetters.data,
  );
  check(!JSON.stringify(aLetters.data).includes(B), "brevlådan innehåller inga rollperson-id");
  const miraId = aLetters.data?.[0]?.other_persona_id as string;

  const rumor = await fn(
    a,
    "city/rumors/tell",
    { claim: "Det sägs att Sheriffen sover i hamnen.", source: "en hamnarbetare", toPersonaId: miraId },
    { characterId: A },
  );
  check(rumor.status === 201, "A berättar ett rykte för Mira", rumor.data);
  const bRumors = await b.rpc("my_rumors", { p_character: B });
  check(
    !bRumors.error && bRumors.data?.some((r: { teller: string }) => r.teller === "Henrik Saar"),
    "Mira har hört ryktet från Henrik",
    bRumors.error ?? bRumors.data,
  );

  const ev = await fn(
    a,
    "city/events/create",
    {
      placeId: museum.id,
      title: "Röktestets salong",
      startsAt: new Date(Date.now() + 3600_000).toISOString(),
      hours: 2,
      visibility: "invite",
      invite: [miraId],
    },
    { characterId: A },
  );
  check(ev.status === 201, "A bjuder in till en salong", ev.data);
  const bCal = await b.rpc("calendar", { p_character: B });
  check(
    !bCal.error && bCal.data?.some((e: { title: string }) => e.title === "Röktestets salong"),
    "Mira ser inbjudan i kalendern",
    bCal.error ?? bCal.data,
  );
  const rsvp = await fn(
    b,
    "city/events/rsvp",
    { eventId: ev.data.eventId, status: "yes" },
    { characterId: B },
  );
  check(rsvp.status === 200, "Mira tackar ja", rsvp.data);

  const list = await fn<{ stories: { id: string; status: string }[] }>(
    a,
    "stories/list",
    {},
    { characterId: A },
  );
  check(list.status === 200 && list.data.stories.length >= 3, "stories listas", list.data);
  const startS = await fn<{ current: { runId: string } }>(
    a,
    "stories/start",
    { storyId: "mannen-pa-pollaren" },
    { characterId: A },
  );
  check(startS.status === 201, "A börjar en story", startS.data);
  const leave = await fn<{ done: boolean }>(
    a,
    "stories/choose",
    { runId: startS.data.current?.runId, choiceId: "leave" },
    { characterId: A },
  );
  check(leave.status === 200 && leave.data.done === true, "storyn tar slut", leave.data);
  const q3 = await fn<{ merits: unknown[] }>(st, "staff/queue", {});
  check(Array.isArray(q3.data.merits), "spelledningens kö har Merits och Flaws", q3.data);

  // ---------- Pilot A ----------
  const kaj4 = places.data!.find((p) => p.slug === "kaj-4")!;
  const scenarioId = "01938000-0000-7000-8000-000000000701";
  const started = await fn(st, "staff/scenario/status", { id: scenarioId, status: "active" });
  check(started.status === 200, "spelledaren startar Vittnet från kaj 4", started.data);
  const hookObs = await a
    .from("observation")
    .select(Q.observation)
    .eq("recipient_character_id", A)
    .eq("template", "scenario.hook");
  check(
    !hookObs.error && (hookObs.data?.length ?? 0) === 1,
    "kroken når en nykomling",
    hookObs.error ?? hookObs.data,
  );
  const pub = await a.rpc("scenarios_public", { p_character: A });
  check(
    !pub.error && pub.data?.[0]?.clocks?.length === 1,
    "scenariot syns med bara den offentliga klockan",
    pub.error ?? pub.data,
  );
  const atKaj = await fn<{ sceneId: string }>(a, "scenes/join", { placeId: kaj4.id }, { characterId: A });
  const hints = await a.rpc("place_hints", { p_character: A, p_place: kaj4.id });
  check(
    !hints.error && (hints.data?.length ?? 0) >= 1,
    "platsen antyder att något finns att undersöka",
    hints.error,
  );
  const search = await fn<{ searched: number }>(
    a,
    "city/search",
    { sceneId: atKaj.data.sceneId },
    { characterId: A },
  );
  check(search.status === 200 && search.data.searched >= 1, "A undersöker kaj 4", search.data);
  check((await a.rpc("my_clues", { p_character: A })).error === null, "ledtrådarna går att läsa");
  const editor = await fn<{ scenario_clue: unknown[] }>(st, "staff/scenario", { id: scenarioId });
  check(
    editor.status === 200 && editor.data.scenario_clue.length === 3,
    "scenarioredigeraren visar alla ledtrådar",
    editor.data,
  );

  // Ämbeten, status och tjänsteskulder: Mira blir Harpya.
  const offices = await fn<{ offices: { id: string; kind: string }[] }>(st, "staff/offices", {});
  const harpyOffice = offices.data.offices.find((o) => o.kind === "harpy")!;
  const appoint = await fn(st, "staff/appoint", {
    officeId: harpyOffice.id,
    personaId: miraId,
    reason: "Röktest",
  });
  check(appoint.status === 200, "Mira tillsätts som Harpya", appoint.data);
  const marker = await fn(
    b,
    "social/marker",
    {
      personaId: henrik.persona_id,
      positive: true,
      label: "Hedervärd",
      event: "Bjöd in till salong i röktestet.",
    },
    { characterId: B },
  );
  check(marker.status === 201, "Harpyan uttalar sig om Henrik", marker.data);
  const notHarpy = await fn(
    a,
    "social/marker",
    { personaId: miraId, positive: false, label: "Feg", event: "Något i röktestet." },
    { characterId: A },
  );
  check(notHarpy.status === 422, "den som inte är Harpya kan inte ge markörer", notHarpy.data);
  const aStanding = await a.rpc("my_standing", { p_character: A });
  check(
    !aStanding.error && aStanding.data?.markers?.length === 1,
    "Henrik ser sin markör",
    aStanding.error ?? aStanding.data,
  );
  const boon = await fn<{ boonId: string }>(
    a,
    "social/boon/propose",
    {
      personaId: miraId,
      myRole: "debtor",
      level: "minor",
      terms: "En introduktion vid nästa Elysium.",
      witnessPersonaId: null,
    },
    { characterId: A },
  );
  check(boon.status === 201, "Henrik föreslår en tjänsteskuld", boon.data);
  const accept = await fn(
    b,
    "social/boon/act",
    { boonId: boon.data.boonId, action: "accept" },
    { characterId: B },
  );
  check(accept.status === 200, "Mira bekräftar", accept.data);
  const wrong = await fn(
    a,
    "social/boon/act",
    { boonId: boon.data.boonId, action: "invoke", text: "Nu" },
    { characterId: A },
  );
  check(wrong.status === 422, "den som är skyldig kan inte åberopa", wrong.data);
  const bBoons = await b.rpc("my_boons", { p_character: B });
  check(
    !bBoons.error && bBoons.data?.[0]?.status === "active",
    "skulden gäller",
    bBoons.error ?? bBoons.data,
  );
  check(!JSON.stringify(bBoons.data).includes(A), "skulderna innehåller inga rollperson-id");
  const ledgerH = await b.rpc("harpy_ledger", { p_character: B });
  check(!ledgerH.error && ledgerH.data !== null, "Harpyan ser registret", ledgerH.error);

  // Ekonomi och domäner.
  const purse = await b.from("purse").select(Q.purse).eq("character_id", B).maybeSingle();
  check(!purse.error && purse.data !== null, "plånboken går att läsa", purse.error);
  const ecoLedger = await b.from("economy_ledger").select(Q.economyLedger).eq("character_id", B);
  check(!ecoLedger.error, "kapitalrörelserna går att läsa", ecoLedger.error);
  const register = await b.rpc("domain_register", { p_character: B });
  const vacant = (register.data as { area_id: string; status: string }[] | null)?.find(
    (d) => d.status === "vacant",
  );
  check(!register.error && !!vacant, "domänregistret visar ett ledigt område", register.error);
  const claim = await fn<{ caseId: string }>(
    b,
    "economy/domain",
    { areaId: vacant!.area_id, text: "Röktest" },
    { characterId: B },
  );
  check(claim.status === 201, "Mira söker domän", claim.data);
  const princeOffice = offices.data.offices.find((o) => o.kind === "prince")!;
  const grant = await fn(st, "staff/decide", {
    caseId: claim.data.caseId,
    decision: "recognized",
    note: "",
    office: princeOffice.id,
  });
  check(grant.status === 200, "fursten erkänner domänen", grant.data);
  const mine2 = await b.rpc("domain_register", { p_character: B });
  check(
    (mine2.data as { mine: boolean }[] | null)?.some((d) => d.mine) === true,
    "domänen är Miras",
    mine2.data,
  );

  // Meddelanden och sökning.
  const coterie = await fn<{ threadId: string }>(
    b,
    "messages/thread/create",
    { name: "Röktestarna" },
    { characterId: B },
  );
  check(coterie.status === 201, "Mira bildar ett kotteri", coterie.data);
  await fn(
    b,
    "messages/thread/invite",
    { threadId: coterie.data.threadId, personaId: henrik.persona_id },
    { characterId: B },
  );
  await fn(
    a,
    "messages/thread/answer",
    { threadId: coterie.data.threadId, action: "accept" },
    { characterId: A },
  );
  const tpost = await fn(
    a,
    "messages/thread/post",
    { threadId: coterie.data.threadId, body: "Ses vid fyrtornet." },
    { characterId: A },
  );
  check(tpost.status === 201, "Henrik skriver i kotteriet", tpost.data);
  const tposts = await b.rpc("thread_posts", { p_character: B, p_thread: coterie.data.threadId });
  check(
    !tposts.error && tposts.data?.[0]?.author === "Henrik Saar",
    "Mira läser inlägget under Henriks namn",
    tposts.error ?? tposts.data,
  );
  const found = await b.rpc("search_mine", { p_character: B, p_query: "fyrtornet" });
  check(!found.error && (found.data?.length ?? 0) >= 1, "sökningen hittar det", found.error);
  const ooc = await fn(a, "messages/ooc", { channel: "allmant", body: "Hej från röktestet" });
  check(ooc.status === 201, "ett inlägg utanför roll", ooc.data);
  const oocFeed = await b.rpc("ooc_feed", { p_channel: "allmant" });
  check(
    !oocFeed.error && oocFeed.data?.[0]?.signum === `a_${run}`,
    "utanför roll syns signum, inte rollpersonens namn",
    oocFeed.error ?? oocFeed.data,
  );
  const boardPost = await fn(
    b,
    "messages/board/post",
    { placeId: museum.id, body: "Söker sällskap." },
    { characterId: B },
  );
  check(boardPost.status === 201, "en lapp på anslagstavlan", boardPost.data);
  const boardRows = await a.rpc("board", { p_character: A, p_place: museum.id });
  check(
    !boardRows.error && boardRows.data?.[0]?.author === "Mira Lind",
    "anslagstavlan visar avsändaren som läsaren känner henne",
    boardRows.error ?? boardRows.data,
  );

  // Personas, kunskap och möten.
  await fn(a, "scenes/leave", { sceneId: atKaj.data.sceneId }, { characterId: A });
  const alias = await fn<{ personaId: string }>(
    a,
    "characters/alias",
    { name: "Herr Grå", shortDesc: "en man i grå rock", cover: "none" },
    { characterId: A },
  );
  check(alias.status === 201, "Henrik skaffar ett alias", alias.data);
  const personas = await a.rpc("my_personas", { p_character: A });
  check(!personas.error && personas.data?.length === 2, "aliasen går att läsa", personas.error);
  const know = await b.rpc("my_knowledge", { p_character: B });
  check(!know.error && Array.isArray(know.data?.entries), "kontaktbokens uppgifter går att läsa", know.error);
  const meeting = await fn<{ place_id: string }>(
    b,
    "city/meeting",
    {
      title: "Röktestets möte",
      newPlace: "Taket över garaget",
      mood: "Vinden tar i.",
      startsAt: new Date().toISOString(),
      hours: 2,
      visibility: "invite",
      invite: [henrik.persona_id],
    },
    { characterId: B },
  );
  check(meeting.status === 201, "Mira bjuder in till ett möte på en ny plats", meeting.data);
  const priv = await a.rpc("my_private_places", { p_character: A });
  check(!priv.error && priv.data?.length === 1, "Henrik ser mötesplatsen", priv.error ?? priv.data);
  const cPriv = await c.rpc("my_private_places", { p_character: C });
  check(!cPriv.error && cPriv.data?.length === 0, "den som inte är bjuden ser den inte", cPriv.error);
  const cJoin = await fn(c, "scenes/join", { placeId: meeting.data.place_id }, { characterId: C });
  check(cJoin.status === 404, "och kan inte gå dit", cJoin);
  const recent = await b.rpc("recent_scenes", { p_character: B });
  check(!recent.error && (recent.data?.length ?? 0) >= 1, "nyliga scener för referat", recent.error);

  // Sanktioner.
  const sanction = await fn(st, "staff/sanction", {
    signum: `c_${run}`,
    kind: "suspension",
    reason: "Röktest",
    days: 1,
  });
  check(sanction.status === 201, "spelledningen stänger av ett konto", sanction.data);
  const blocked = await fn(c, "city/train", { ability: "brawl" }, { characterId: C });
  check(
    blocked.status === 422 && (blocked.data as { reason?: string }).reason === "SUSPENDED",
    "ett avstängt konto kan inte spela",
    blocked.data,
  );
  const mySanctions = await c.rpc("my_sanctions");
  check(
    !mySanctions.error && mySanctions.data?.length === 1,
    "spelaren ser sin avstängning",
    mySanctions.error,
  );

  // ---------- Pilot A, del 2 ----------
  const map = await a.rpc("city_map", { p_character: A });
  check(!map.error && (map.data?.areas?.length ?? 0) >= 4, "kartan visar områdena", map.error ?? map.data);
  check(!JSON.stringify(map.data).includes(B), "kartan innehåller inga rollperson-id");
  const sheriffOffice = offices.data.offices.find((o) => o.kind === "sheriff")!;
  const appS = await fn(st, "staff/appoint", {
    officeId: sheriffOffice.id,
    personaId: henrik.persona_id,
    reason: "Röktest",
  });
  check(appS.status === 200, "Henrik tillsätts som sheriff", appS.data);
  const districts = (map.data?.districts ?? []) as { id: string }[];
  const hound = await fn(a, "sheriff/hound", { districtId: districts[0]!.id }, { characterId: A });
  check(hound.status === 200, "sheriffen placerar en hund", hound.data);
  const desk = await a.rpc("sheriff_desk", { p_character: A });
  check(!desk.error && desk.data?.hounds?.length === 1, "sheriffens skrivbord", desk.error ?? desk.data);
  const notSheriff = await fn(b, "sheriff/hound", { districtId: districts[0]!.id }, { characterId: B });
  check(notSheriff.status === 422, "bara sheriffen har hundar", notSheriff.data);
  const tipR = await fn(
    b,
    "court/tip",
    { body: "Någon jagar vid varvet.", anonymous: true },
    { characterId: B },
  );
  check(tipR.status === 201, "ett anonymt tips", tipR.data);
  const deskTips = await a.rpc("sheriff_desk", { p_character: A });
  check(deskTips.data?.tips?.[0]?.from === null, "tipset har ingen avsändare", deskTips.data);
  const summonR = await fn<{ caseId: string }>(
    a,
    "sheriff/summon",
    { personaId: miraId, reason: "Förhör om kajen." },
    { characterId: A },
  );
  check(summonR.status === 201, "sheriffen kallar Mira", summonR.data);
  const bSummons = await b.rpc("my_summons", { p_character: B });
  check(!bSummons.error && bSummons.data?.length === 1, "Mira ser kallelsen", bSummons.error);
  const answerR = await fn(
    b,
    "court/answer",
    { caseId: summonR.data.caseId, text: "Jag var inte där." },
    { characterId: B },
  );
  check(answerR.status === 200, "Mira inställer sig", answerR.data);
  const wantedR = await fn(
    a,
    "sheriff/wanted",
    { personaId: miraId, level: 1, reason: "Röktest" },
    { characterId: A },
  );
  check(wantedR.status === 201, "sheriffen efterlyser", wantedR.data);
  const wantedL = await b.rpc("wanted_list", { p_character: B });
  check(!wantedL.error && wantedL.data?.length === 1, "efterlysningen är offentlig", wantedL.error);
  const audienceR = await fn<{ caseId: string }>(
    b,
    "court/audience",
    { text: "Jag vill tala om efterlysningen." },
    { characterId: B },
  );
  check(audienceR.status === 201, "Mira begär audiens", audienceR.data);
  const audDecide = await fn(st, "staff/decide", {
    caseId: audienceR.data.caseId,
    decision: "recognized",
    note: "I natt.",
  });
  check(audDecide.status === 200, "fursten tar emot", audDecide.data);
  const evid = await a.rpc("my_evidence", { p_character: A });
  check(!evid.error, "bevisarkivet går att läsa", evid.error);
  const regR = await fn<{ seen: unknown[] }>(
    a,
    "sheriff/register",
    { placeId: museum.id },
    { characterId: A },
  );
  check(regR.status === 200 && Array.isArray(regR.data.seen), "korsreferera register", regR.data);

  // Granskningen: kartan och jaktmarkerna är överens om jakträtten, och nattens arbetare svarar.
  const mapRights = await a.rpc("city_map", { p_character: A });
  const groundsA = await a.rpc("hunting_grounds", { p_character: A });
  const disagree = ((mapRights.data?.areas ?? []) as { id: string; rights: string }[]).filter(
    (ar) =>
      (groundsA.data as { area_id: string; rights: string }[]).find((g) => g.area_id === ar.id)?.rights !==
      ar.rights,
  );
  check(
    !mapRights.error && !groundsA.error && disagree.length === 0,
    "kartan och jakten har samma jakträtt",
    disagree,
  );
  const worker = await fetch(`${URL}/functions/v1/night`, { method: "POST", headers: { apikey: ANON } });
  const workerBody = await worker.json().catch(() => ({}));
  check(
    worker.status === 200 && JSON.stringify(workerBody) === '{"ok":true}',
    "nattens arbetare svarar utan att säga något om spelarna",
    workerBody,
  );

  // Scen: iaktta och sidorum.
  const ja2 = await fn<{ sceneId: string }>(a, "scenes/join", { placeId: museum.id }, { characterId: A });
  await fn(b, "scenes/join", { placeId: museum.id }, { characterId: B });
  const look = await fn<{ short: { text: string }[] }>(
    a,
    "scenes/describe",
    { sceneId: ja2.data.sceneId, personaId: miraId },
    { characterId: A },
  );
  check(look.status === 200 && look.data.short.length === 2, "Henrik iakttar Mira", look.data);
  const side = await fn<{ sceneId: string }>(
    a,
    "scenes/side-room",
    { sceneId: ja2.data.sceneId, name: "Bakrummet", personaIds: [miraId] },
    { characterId: A },
  );
  check(side.status === 202, "Henrik bjuder in Mira till ett sidorum", side.data);
  const invites = await b.rpc("my_side_room_invites", { p_character: B });
  check(
    !invites.error && invites.data?.length === 1,
    "Mira ser inbjudan, utan rollperson-id",
    invites.error ?? invites.data,
  );
  check(!JSON.stringify(invites.data).includes(A), "inbjudan visar inte Henriks rollperson-id", invites.data);
  const yes = await fn<{ sceneId: string }>(
    b,
    "scenes/side-room/answer",
    { inviteId: invites.data![0].id, accept: true },
    { characterId: B },
  );
  check(yes.status === 200, "Mira säger ja och de drar sig undan", yes.data);
  side.data.sceneId = yes.data.sceneId;
  const bScene = await b.rpc("my_scene", { p_character: B });
  check(bScene.data?.scene_id === side.data.sceneId, "Mira är i sidorummet", bScene.data);

  // Strid mellan spelare: inte i Elysium, en tur i taget, och den som ger upp lämnar platsen.
  const inElysium = await fn<{ reason?: string }>(
    a,
    "scenes/conflict",
    {
      sceneId: side.data.sceneId,
      personaId: miraId,
      goal: "retirera",
      weapon: "hand",
      tactic: "anfall",
      useBlood: true,
    },
    { characterId: A },
  );
  check(
    inElysium.status === 422 && inElysium.data.reason === "ELYSIUM",
    "ingen strid i Elysium",
    inElysium.data,
  );
  const quay = places.data!.find((p) => p.slug === "kaj-4")!;
  const atQuay = await fn<{ sceneId: string }>(a, "scenes/join", { placeId: quay.id }, { characterId: A });
  await fn(b, "scenes/join", { placeId: quay.id }, { characterId: B });
  const attack = await fn<{ conflictId: string }>(
    a,
    "scenes/conflict",
    {
      sceneId: atQuay.data.sceneId,
      personaId: miraId,
      goal: "retirera",
      weapon: "kniv",
      tactic: "anfall",
      useBlood: true,
    },
    { characterId: A },
  );
  check(attack.status === 201, "Henrik anfaller Mira på kajen", attack.data);
  const miraSees = await b.rpc("my_conflict", { p_character: B });
  check(
    !miraSees.error && miraSees.data?.turn === 1 && miraSees.data?.other_ready === true,
    "Mira ser striden och att Henrik har valt",
    miraSees.error ?? miraSees.data,
  );
  check(
    !JSON.stringify(miraSees.data).includes(A) && !JSON.stringify(miraSees.data).includes("anfall"),
    "men inte Henriks rollperson-id eller val",
    miraSees.data,
  );
  const t1 = await fn<{ resolved: boolean }>(
    b,
    "scenes/conflict/declare",
    { conflictId: attack.data.conflictId, turn: 1, tactic: "forsvar", useBlood: false },
    { characterId: B },
  );
  check(t1.status === 200 && t1.data.resolved, "när båda har valt avgörs turen", t1.data);
  const turnSeen = await b
    .from("observation")
    .select(Q.observation)
    .eq("recipient_character_id", B)
    .eq("template", "conflict.turn");
  check(
    (turnSeen.data ?? []).length === 1,
    "Mira läser turen i scenens logg",
    turnSeen.error ?? turnSeen.data,
  );
  const still = await b.rpc("my_conflict", { p_character: B });
  if (still.data) {
    const giveUp = await fn<{ resolved: boolean }>(
      b,
      "scenes/conflict/declare",
      {
        conflictId: attack.data.conflictId,
        turn: still.data.turn,
        tactic: "forsvar",
        useBlood: false,
        yield: true,
      },
      { characterId: B },
    );
    check(giveUp.status === 202, "Mira ger upp och väntar på att turen avgörs", giveUp.data);
    const t2 = await fn(
      a,
      "scenes/conflict/declare",
      { conflictId: attack.data.conflictId, turn: still.data.turn, tactic: "anfall", useBlood: true },
      { characterId: A },
    );
    check(t2.status === 200, "Henrik väljer och turen avgörs", t2.data);
  }
  const over = await b.rpc("my_conflict", { p_character: B });
  check(!over.error && over.data === null, "striden är slut", over.error ?? over.data);
  const miraWhere = await b.rpc("my_scene", { p_character: B });
  check(!miraWhere.data, "den som förlorar har lämnat kajen", miraWhere.data);
  const wounds = await b
    .from("character_sheet")
    .select("health_bashing, health_lethal")
    .eq("character_id", B)
    .single();
  check(!wounds.error, "skadan står på Miras rollblad", wounds.error);
  if ((wounds.data?.health_lethal ?? 0) + (wounds.data?.health_bashing ?? 0) > 0) {
    const healR = await fn<{ healed: number }>(b, "characters/heal", { levels: 7 }, { characterId: B });
    check(healR.status === 200 && healR.data.healed > 0, "Mira läker med blod", healR.data);
  }

  // Ensamspel, notiser och inställningar.
  const bizz = await fn(
    b,
    "city/routines/save",
    { kind: "business", params: { style: "intelligence" } },
    { characterId: B },
  );
  check(bizz.status === 201, "en affärsrutin", bizz.data);
  check((await a.rpc("news_feed", { p_character: A })).error === null, "nyhetsflödet går att läsa");
  const unreadR = await b.rpc("unread_counts", { p_character: B });
  check(!unreadR.error && (unreadR.data?.inbox ?? 0) >= 1, "olästa räknas", unreadR.error ?? unreadR.data);
  const markR = await b.rpc("mark_read", { p_character: B, p_channels: ["inbox"] });
  check(!markR.error && (markR.data ?? 0) >= 1, "inkorgen markeras som läst", markR.error);
  const storyR = await fn(
    b,
    "characters/story",
    { official: "Konstnär från Göteborg.", trueStory: "Flydde från Sabbat." },
    { characterId: B },
  );
  check(storyR.status === 200, "officiell och sann berättelse", storyR.data);
  const official = await a.rpc("persona_official", { p_character: A, p_persona: miraId });
  check(
    official.data === "Konstnär från Göteborg.",
    "den officiella berättelsen syns för den som vet namnet",
    official.data,
  );
  check(!JSON.stringify(official.data).includes("Sabbat"), "den sanna gör det inte");
  // Mänskligheten: ambitionen och bandet väljs en gång, och berättelserna talar om människan vid namn.
  const amb = await fn(
    b,
    "characters/ambition",
    { ambition: "skydda", tieName: "Elin", tieRelation: "syster" },
    { characterId: B },
  );
  check(amb.status === 200, "Mira väljer ambition och en människa hon inte vill förlora", amb.data);
  const ambitionAgain = await fn(b, "characters/ambition", { ambition: "hovet" }, { characterId: B });
  check(ambitionAgain.status === 422, "ambitionen väljs en gång", ambitionAgain.data);
  const vowsR = await fn(b, "characters/vows", { vows: ["sovande", "minne"] }, { characterId: B });
  check(vowsR.status === 200, "Mira lovar sig själv två saker", vowsR.data);
  const myVows = await b.from("vow").select("key").eq("character_id", B);
  check(!myVows.error && myVows.data?.length === 2, "Mira ser sina löften", myVows.error ?? myVows.data);
  const othersVows = await a.from("vow").select("key").eq("character_id", B);
  check(!othersVows.error && othersVows.data?.length === 0, "ingen annan ser dem", othersVows.data);
  // Grupperingar och klaner: bara det rollen själv har nått, och ingen annans.
  const grupperingar = await fn<{ factions: { truth: string | null }[] }>(
    b,
    "characters/factions",
    {},
    { characterId: B },
  );
  check(
    grupperingar.status === 200 && grupperingar.data.factions.every((f) => f.truth === null),
    "Mira ser inga sanningar om grupperingarna hon inte vet",
    grupperingar.data,
  );
  const andrasGrupperingar = await fn(a, "characters/factions", {}, { characterId: B });
  check(andrasGrupperingar.status === 404, "ingen läser en annans grupperingar", andrasGrupperingar.data);
  const klanerna = await fn<{ clans: { step: number; steps: string[] }[] }>(
    b,
    "characters/clans",
    {},
    { characterId: B },
  );
  check(
    klanerna.status === 200 && klanerna.data.clans.every((c) => c.steps.length === c.step),
    "Mira får bara de steg om klanerna hon har nått",
    klanerna.data,
  );
  // Ett erbjudande mellan spelare: Henrik ber Mira förvara något, Mira ställer ett motkrav, Henrik godtar.
  const henrikChar = await admin.from("character").select("chronicle_id").eq("id", A).single();
  const copyRow = await admin
    .from("evidence")
    .insert({
      chronicle_id: henrikChar.data!.chronicle_id,
      holder_character_id: A,
      summary: "Röktestets kopia",
      source: "röktest",
    })
    .select("id")
    .single();
  const offerR = await fn<{ offerId: string }>(
    a,
    "characters/evidence/offer",
    {
      evidenceId: copyRow.data!.id,
      personaId: miraId,
      terms: "Jag står för skulden om hovet frågar.",
      hours: 24,
    },
    { characterId: A },
  );
  check(offerR.status === 201, "Henrik ber Mira förvara kopian", offerR.data);
  const miraOffers = await b.rpc("my_offers", { p_character: B });
  check(
    (miraOffers.data as { terms: string }[] | null)?.[0]?.terms === "Jag står för skulden om hovet frågar.",
    "Mira ser villkoren med Henriks ord",
    miraOffers.error ?? miraOffers.data,
  );
  const counterR = await fn(
    b,
    "characters/evidence/answer",
    { offerId: offerR.data.offerId, answer: "counter", text: "Om du inte nämner mig för Ruth." },
    { characterId: B },
  );
  check(counterR.status === 200, "Mira ställer ett motkrav", counterR.data);
  const agreed = await fn(
    a,
    "characters/evidence/answer",
    { offerId: offerR.data.offerId, answer: "accept" },
    { characterId: A },
  );
  check(agreed.status === 200, "Henrik godtar motkravet", agreed.data);
  const miraEvidence = await b.rpc("my_evidence", { p_character: B });
  check(
    (miraEvidence.data as { summary: string }[] | null)?.some((e) => e.summary === "Röktestets kopia") ===
      true,
    "kopian finns nu hos Mira",
    miraEvidence.error ?? miraEvidence.data,
  );
  // Verksamheterna: ägarskapet är hemligt. Den som försöker köpa vet sedan bara att någon står bakom.
  await admin.from("purse").update({ capital: 2000 }).eq("character_id", B);
  // Båda har varit vid Centralstationen och sett Hittegodset.
  const hittegodset = await admin.from("business").select("id").eq("slug", "hittegodset").single();
  await admin.from("business_seen").insert([
    { character_id: A, business_id: hittegodset.data!.id, how: "röktest" },
    { character_id: B, business_id: hittegodset.data!.id, how: "röktest" },
  ]);
  const bought = await fn<{ result: string }>(
    b,
    "economy/business/buy",
    { slug: "hittegodset" },
    { characterId: B },
  );
  check(
    bought.status === 200 && bought.data.result === "acquired",
    "Mira köper in sig i Hittegodset",
    bought.data,
  );
  const tooLate = await fn<{ result: string }>(
    a,
    "economy/business/buy",
    { slug: "hittegodset" },
    { characterId: A },
  );
  check(
    tooLate.status === 200 && tooLate.data.result === "taken",
    "Henrik får veta att någon äger den",
    tooLate.data,
  );
  const henrikList = await a.rpc("business_list", { p_character: A });
  const seen = (henrikList.data as { slug: string; knowledge?: number }[] | null)?.find(
    (x) => x.slug === "hittegodset",
  );
  check(
    seen?.knowledge === 1 && !JSON.stringify(seen).includes("Mira") && !("visibility" in (seen ?? {})),
    "Henrik anar, men ser inget namn och inget läge",
    seen,
  );
  const gentle = await fn(
    b,
    "economy/business/extraction",
    { slug: "hittegodset", level: "varsamt" },
    { characterId: B },
  );
  check(gentle.status === 200, "Mira tar ut varsamt", gentle.data);
  const miraList = await b.rpc("business_list", { p_character: B });
  check(
    (miraList.data as { slug: string; mine: boolean; extraction?: string }[] | null)?.some(
      (x) => x.slug === "hittegodset" && x.mine && x.extraction === "varsamt",
    ) === true,
    "Mira ser sin rörelse och sitt uttag",
    miraList.error ?? miraList.data,
  );
  const personal = await fn<{ stories: { id: string; teaser: string }[] }>(
    b,
    "stories/list",
    {},
    { characterId: B },
  );
  check(
    (personal.data.stories ?? []).some((s) => s.id === "fodelsedagen" && s.teaser.startsWith("Elin")),
    "Födelsedagen erbjuds, med Elins namn",
    personal.data,
  );
  const cons = await fn<{ pending?: number }>(b, "characters/consequence", { level: 2 }, { characterId: B });
  check(cons.status === 200, "konsekvensnivån höjs", cons.data);
  const blockR = await fn(
    b,
    "characters/block",
    { personaId: henrik.persona_id, block: true },
    { characterId: B },
  );
  check(blockR.status === 200, "Mira blockerar Henrik", blockR.data);
  const settingsR = await b.rpc("my_settings", { p_character: B });
  check(
    !settingsR.error && settingsR.data?.blocked?.length === 1,
    "inställningarna går att läsa",
    settingsR.error ?? settingsR.data,
  );

  // ---------- Människorna på platserna ----------
  const skiftet = places.data!.find((p) => p.slug === "sista-skiftet")!;
  const nadjaNpc = await admin.from("npc").select("id").eq("slug", "nadja").single();
  await admin
    .from("npc_presence")
    .insert({ npc_id: nadjaNpc.data!.id, place_id: skiftet.id, from_hour: 0, to_hour: 23 });
  const atSkiftet = await fn<{ sceneId: string }>(
    a,
    "scenes/join",
    { placeId: skiftet.id },
    { characterId: A },
  );
  check(atSkiftet.status === 200, "A går in på Sista Skiftet", atSkiftet.data);
  const there = (await a.rpc("my_scene", { p_character: A })).data.participants as {
    persona_id: string;
    is_me: boolean;
    label: string;
  }[];
  const nadja = there.find((p) => !p.is_me);
  check(nadja?.label.includes("baren"), "Nadja står redan bakom baren när A kommer in", there);
  await fn(
    a,
    "scenes/post",
    {
      sceneId: atSkiftet.data.sceneId,
      mode: "say",
      body: "Var kan man jaga?",
      toPersonaId: nadja!.persona_id,
    },
    { characterId: A },
  );
  const answer = await a
    .from("observation")
    .select(Q.observation)
    .eq("recipient_character_id", A)
    .eq("scene_id", atSkiftet.data.sceneId)
    .in("template", ["post.say", "post.introduce"]);
  check(
    (answer.data ?? []).some((o) => (o.params as { author?: string }).author === nadja!.persona_id),
    "Nadja svarar när A talar till henne",
    answer.data,
  );
  const known = (await a.rpc("my_scene", { p_character: A })).data.participants as {
    label: string;
    is_me: boolean;
  }[];
  check(
    known.some((p) => !p.is_me && p.label === "Nadja Ryd"),
    "Nadja presenterar sig första gången, och A vet nu vad hon heter",
    known,
  );
  const stories = await fn<{ stories: { id: string; conversation: { here: boolean } | null }[] }>(
    a,
    "stories/list",
    {},
    { characterId: A },
  );
  check(
    stories.data.stories.find((x) => x.id === "samtal-nadja")?.conversation?.here === true,
    "samtalet med Nadja går att börja där hon står",
    stories.data,
  );
  const appr = await fn<{ approaches: { id: string; roll?: unknown }[] }>(
    a,
    "scenes/approaches",
    { sceneId: atSkiftet.data.sceneId, personaId: nadja!.persona_id },
    { characterId: A },
  );
  check(
    appr.status === 200 && appr.data.approaches.some((x) => x.id === "plain.talk" && x.roll),
    "A får svarsförslag mot Nadja, med slag",
    appr.data,
  );
  const tried = await fn<{ success: boolean; dice: number[] }>(
    a,
    "scenes/approach",
    { sceneId: atSkiftet.data.sceneId, personaId: nadja!.persona_id, approachId: "plain.talk" },
    { characterId: A },
  );
  check(
    tried.status === 200 && tried.data.dice.length > 0,
    "förslaget slås och Nadja tar emot det",
    tried.data,
  );
  const again = await fn(
    a,
    "scenes/approach",
    { sceneId: atSkiftet.data.sceneId, personaId: nadja!.persona_id, approachId: "plain.talk" },
    { characterId: A },
  );
  check(again.status === 422, "samma förslag mot samma bifigur går inte två gånger samma natt", again);
  await fn(a, "scenes/leave", { sceneId: atSkiftet.data.sceneId }, { characterId: A });
  const closed = await admin.from("scene").select("status").eq("id", atSkiftet.data.sceneId).single();
  check(
    closed.data?.status === "closed",
    "Nadja går när den sista spelaren har gått, och scenen stängs",
    closed.data,
  );

  // ---------- Gästläget, och att rollpersonens vägar når fram ----------
  const anon = createClient(URL, ANON, { auth: { persistSession: false } });
  const noLogin = await fetch(`${URL}/functions/v1/account/guest`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: ANON },
    body: JSON.stringify({ adult: true, conduct: true }),
  });
  const cred = (await noLogin.json().catch(() => ({}))) as { email?: string; password?: string };
  check(
    noLogin.status === 201 && cred.email && cred.password,
    "en gäst får ett konto utan att logga in",
    cred,
  );
  const { error: gIn } = await anon.auth.signInWithPassword({ email: cred.email!, password: cred.password! });
  check(!gIn, "gästen loggar in", gIn);
  const gc = await fn<{ id: string }>(anon, "characters", { premade: "toreador" });
  check(gc.status === 201, "gästen får en rollperson", gc);
  const gp = await anon.from("persona").select("display_name").eq("character_id", gc.data.id).single();
  check(gp.data?.display_name === "Mira Lind", "gästen som väljer Toreador blir Mira Lind", gp.data);
  // Gästkaraktärer för de tre andra klanerna (Björn, 7 december): var och en får sin stad och sin första natt.
  for (const [clan, gender, name] of [
    ["brujah", "kvinna", "Sanna Brink"],
    ["nosferatu", "man", "Isak Saar"],
    ["ventrue", "kvinna", "Viktoria Lilliehöök"],
  ] as const) {
    const other = createClient(URL, ANON, { auth: { persistSession: false } });
    const res = await fetch(`${URL}/functions/v1/account/guest`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: ANON },
      body: JSON.stringify({ adult: true, conduct: true }),
    });
    const c = (await res.json().catch(() => ({}))) as { email?: string; password?: string };
    const { error: e } = await other.auth.signInWithPassword({ email: c.email!, password: c.password! });
    check(!e, `gästen som väljer ${clan} loggar in`, e);
    const made = await fn<{ id: string }>(other, "characters", { premade: clan, gender });
    check(made.status === 201, `gästen får ${name}`, made);
    const pp = await other.from("persona").select("display_name").eq("character_id", made.data.id).single();
    check(pp.data?.display_name === name, `${name} heter rätt`, pp.data);
    // Tredje omtestet: klanen har en egen början bredvid Nadja, i samma tråd.
    const entry = {
      ventrue: "in-rederiet",
      brujah: "in-facket",
      toreador: "in-magasinet",
      nosferatu: "in-kulverten",
    }[clan];
    const listed = await fn<{ stories: { id: string; status: string; thread: { step: number } | null }[] }>(
      other,
      "stories/list",
      {},
      { characterId: made.data.id },
    );
    const own = (listed.data.stories ?? []).find((s) => s.id === entry);
    check(
      own?.status === "open" && own.thread?.step === 1,
      `${name} kan börja i ${entry} i stället för hos Nadja`,
      own,
    );
    const first = await fn<{ current: { runId: string } }>(
      other,
      "stories/start",
      { storyId: "fn-nadja" },
      { characterId: made.data.id },
    );
    check(first.status === 201, `${name} börjar hos Nadja`, first.data);
    const { data: who } = await other.auth.getUser();
    const acc = await other.from("account").select("signum").eq("id", who.user!.id).single();
    const gone = await fn<{ deleted: boolean }>(other, "account/delete", { confirm: acc.data?.signum });
    check(gone.status === 200, `${name}s gästkonto raderas efter provet`, gone);
  }
  for (const path of ["characters/phone/contacts", "characters/retainers/candidates"]) {
    const r = await fn(anon, path, {}, { characterId: gc.data.id });
    check(r.status === 200, `${path} når fram`, r);
  }
  // Första natten: efter kylväskan säger servern att Nattkliniken öppnades, med plats och kostnad (granskningens F1, F2).
  const nadjaRun = await fn<{ current: { runId: string; revision: number } }>(
    anon,
    "stories/start",
    { storyId: "fn-nadja" },
    { characterId: gc.data.id },
  );
  check(nadjaRun.status === 201, "gästen börjar hos Nadja", nadjaRun.data);
  type Step = {
    done: boolean;
    current: { runId: string; revision: number } | null;
    opened?: { id: string; area: string; hours: number }[];
  };
  let cur: { runId: string; revision: number } | null = nadjaRun.data.current;
  let last: Step | null = null;
  for (const choiceId of ["honest", "film", "take"]) {
    const r = await fn<Step>(
      anon,
      "stories/choose",
      { runId: cur?.runId, choiceId, revision: cur?.revision },
      { characterId: gc.data.id },
    );
    check(r.status === 200, `Nadja: ${choiceId}`, r.data);
    last = r.data;
    cur = r.data.current;
  }
  const klinik = last?.opened?.find((o) => o.id === "fn-nattkliniken");
  check(
    last?.done === true && klinik?.area === "Färjeläget" && klinik.hours === 1,
    "efter kylväskan öppnas Nattkliniken vid Färjeläget, en timme",
    last,
  );
  const rest = await fn<{ title?: string; detail?: string }>(
    anon,
    "characters/rest",
    {},
    { characterId: gc.data.id },
  );
  check(rest.status !== 400 && rest.data.detail !== "Utkast saknas.", "Gå till vila når fram", rest);

  // Inför riktiga spelare: registerutdrag, felrapport och radering, med gästens konto.
  const exp = await fn<{ characters: unknown[] }>(anon, "account/export", {});
  check(
    exp.status === 200 && exp.data.characters.length >= 1,
    "registerutdraget har gästens rollperson",
    exp,
  );
  const bugR = await fn(anon, "account/bug", { view: "i-natt", body: "Röktestets felrapport." });
  check(bugR.status === 201, "en felrapport tas emot", bugR);
  const { data: me } = await anon.auth.getUser();
  const meAcc = await anon.from("account").select("signum").eq("id", me.user!.id).single();
  const wrongSignum = await fn(anon, "account/delete", { confirm: "fel" });
  check(wrongSignum.status === 400, "radering kräver signum", wrongSignum);
  const del = await fn<{ deleted: boolean }>(anon, "account/delete", { confirm: meAcc.data?.signum });
  check(del.status === 200 && del.data.deleted, "gästen raderar sitt konto", del);
  const gone = await admin.from("character").select("id").eq("id", gc.data.id);
  check((gone.data ?? []).length === 0, "rollpersonen är borta efter raderingen", gone.data);

  await giovanni(run);
  console.log(failures === 0 ? "\nAllt gick igenom." : `\n${failures} kontroller misslyckades.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

type ChoiceV = { id: string; available: boolean };
type StoryV = { runId: string; revision: number; storyId: string; choices: ChoiceV[]; locked: boolean };

/**
 * Spelar en rollpersons berättelser genom spelservern: startar den första öppna berättelsen (eller reser längs den
 * första vägen), väljer det första valet som går att välja, och fortsätter tills inget mer är öppet. Ett läge utan
 * ett enda möjligt val är ett fel. Returnerar berättelserna i den ordning de spelades.
 */
async function playAll(c: SupabaseClient, id: string, label: string, maxChoices = 400): Promise<string[]> {
  const played: string[] = [];
  let choices = 0;
  const travelled = new Set<string>();
  for (let round = 0; round < 60 && choices < maxChoices; round++) {
    const l = await fn<{
      current: StoryV | null;
      stories?: { id: string; status: string }[];
      routes?: { id: string }[];
    }>(c, "stories/list", {}, { characterId: id });
    if (l.status !== 200) {
      check(false, `${label}: listan svarar`, l);
      return played;
    }
    let cur = l.data.current;
    if (!cur) {
      const open = (l.data.stories ?? []).find((s) => s.status === "open" || s.status === "paused");
      const route = (l.data.routes ?? []).find((r) => !travelled.has(r.id));
      if (open) {
        const st = await fn<{ current: StoryV }>(
          c,
          "stories/start",
          { storyId: open.id },
          { characterId: id },
        );
        if (st.status !== 201 && st.status !== 200) {
          check(false, `${label}: ${open.id} går att börja`, st);
          return played;
        }
        played.push(open.id);
        cur = st.data.current;
      } else if (route) {
        travelled.add(route.id);
        const tr = await fn<{ current: StoryV | null }>(
          c,
          "stories/travel",
          { routeId: route.id },
          { characterId: id },
        );
        if (tr.status >= 400) {
          check(false, `${label}: resan går att göra`, tr);
          return played;
        }
        cur = tr.data.current;
        if (cur) played.push(cur.storyId);
      } else break;
    }
    while (cur && choices < maxChoices) {
      const pick = cur.choices.find((x) => x.available);
      if (!pick) {
        check(false, `${label}: ${cur.storyId} har ett val att göra`, cur);
        return played;
      }
      const r = await fn<{ current: StoryV | null; done: boolean }>(
        c,
        "stories/choose",
        { runId: cur.runId, choiceId: pick.id, revision: cur.revision },
        { characterId: id },
      );
      choices += 1;
      if (r.status !== 200) {
        check(false, `${label}: ${cur.storyId}/${pick.id} går att välja`, r);
        return played;
      }
      cur = r.data.current;
    }
  }
  return played;
}

/** Giovannikrönikan genom spelservern: del I, mellanspelet, hela del II, och en ny rollperson i del II (G8, G9). */
async function giovanni(run: string) {
  const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });
  // Varje rollperson i Giovannikrönikan får en egen krönika, och det gör den bara i enspelarläget.
  await admin.from("chronicle").update({ mode: "solo" }).eq("slug", "vinterhamn");
  const g = await player(`g-${run}@example.com`);
  check(
    (await fn(g, "account/onboarding", { signum: `g_${run}`, adult: true, conduct: true })).status === 200,
    "Giovanni: onboarding",
  );
  const answers = KARPATERNA_PROLOGUE.map((q) => q.options[0]!.id);
  const made = await fn<{ id: string; clan: string }>(g, "characters", {
    giovanni: { answers, name: "Elisabeta" },
    gender: "kvinna",
  });
  check(made.status === 201, "Giovanni: en rollperson börjar del I", made);
  const I = made.data.id;
  const first = await g.from("character").select(Q.myCharacters).eq("id", I).single();
  check(
    first.data?.kind === "mortal_pc" && (first.data?.chronicle as { era?: string } | null)?.era === "1444",
    "Giovanni: hon är människa, i 1444",
    first.data,
  );
  const part1 = await playAll(g, I, "Del I");
  console.log(`  del I spelades: ${part1.join(", ")}`);
  const done1 = await g.rpc("my_part_done", { p_character: I });
  check(done1.data === 1, "Giovanni: del I spelas till slut genom servern", { done: done1.data, part1 });
  if (done1.data !== 1) return;

  // Mellanspelet: första svaret som syns för henne på varje fråga, två punkter Vilja och en flyttad förmåga.
  const legacy = ((await g.rpc("my_legacy", { p_character: I })).data as string[] | null) ?? [];
  const pick = Object.fromEntries(
    DEL_I_TILL_II.questions
      .filter((q) => questionAsked(q, legacy))
      .map((q) => [q.id, interludeOptions(q, legacy)[0]!.id]),
  );
  const bad = await fn(g, "characters", {
    interlude: { from: I, answers: pick, purchases: [{ kind: "attribute", key: "strength", dots: 7 }] },
  });
  check(bad.status === 400, "Giovanni: mellanspelet nekar köp över budgeten", bad);
  const carried = await fn<{ id: string; spent: number }>(g, "characters", {
    interlude: { from: I, answers: pick, purchases: [{ kind: "willpower", dots: 2 }] },
  });
  check(
    carried.status === 201 && carried.data.spent === 2,
    "Giovanni: rollen går vidare till del II",
    carried,
  );
  const II = carried.data.id;
  const again = await fn(g, "characters", { interlude: { from: I, answers: pick } });
  check(again.status >= 400, "Giovanni: samma roll kan inte föras vidare två gånger", again);
  const both = await g
    .from("character")
    .select("id, status, previous_character_id, age_tier")
    .in("id", [I, II]);
  const old = both.data?.find((x) => x.id === I);
  const now = both.data?.find((x) => x.id === II);
  check(
    old?.status === "retired" && now?.previous_character_id === I && now?.age_tier === "ancilla",
    "Giovanni: den gamla raden pensioneras, den nya pekar bakåt och är äldre",
    both.data,
  );
  const legacy2 = ((await g.rpc("my_legacy", { p_character: II })).data as string[] | null) ?? [];
  check(legacy2.includes("giovanni-1:del-i-slut"), "Giovanni: del II läser arvet från del I", legacy2);

  const part2 = await playAll(g, II, "Del II", 600);
  console.log(`  del II spelades: ${part2.join(", ")}`);
  const done2 = await g.rpc("my_part_done", { p_character: II });
  check(done2.data === 2, "Giovanni: del II spelas till slut genom servern", { done: done2.data, part2 });
  for (const s of [
    "kallelsen",
    "spaaret-i-rom",
    "vagen-till-klostret",
    "svarta-klostret",
    "overfarten",
    "london-1666",
    "branden",
  ])
    check(part2.includes(s), `Giovanni: del II går genom ${s}`, part2);

  // Mellanspelet till del III (G10): det första svaret på varje fråga, som är Camarillan.
  const legacy3 = ((await g.rpc("my_legacy", { p_character: II })).data as string[] | null) ?? [];
  const pick3 = Object.fromEntries(
    DEL_II_TILL_III.questions
      .filter((q) => questionAsked(q, legacy3))
      .map((q) => [q.id, interludeOptions(q, legacy3)[0]!.id]),
  );
  const carried3 = await fn<{ id: string }>(g, "characters", {
    interlude: { from: II, answers: pick3, purchases: [{ kind: "willpower", dots: 1 }] },
  });
  check(carried3.status === 201, "Giovanni: rollen går vidare till del III", carried3);
  const III = carried3.data.id;
  const row3 = await g.from("character").select("age_tier, previous_character_id").eq("id", III).single();
  check(
    row3.data?.age_tier === "elder" && row3.data?.previous_character_id === II,
    "Giovanni: i del III är hon en äldste, och raden pekar bakåt till del II",
    row3.data,
  );
  const part3 = await playAll(g, III, "Del III", 900);
  console.log(`  del III spelades: ${part3.join(", ")}`);
  const done3 = await g.rpc("my_part_done", { p_character: III });
  check(done3.data === 3, "Giovanni: del III spelas till slut genom servern", { done: done3.data, part3 });
  for (const s of [
    "justitiarien",
    "kammarherren",
    "bryggeriet",
    "festen",
    "anfallet",
    "kryptan",
    "stjarnkartan",
    "kairo",
    "alexandria",
    "vagen-till-luxor",
    "eldhovet",
    "lasarus-grav",
  ])
    check(part3.includes(s), `Giovanni: del III går genom ${s}`, part3);
  check(
    !part3.includes("viskgalleriet") && !part3.includes("rattslottet"),
    "Giovanni: Camarillans äldste ser inget av Sabbats väg",
    part3,
  );

  // Mellanspelet till del IV: det första svaret på varje fråga. Del IV är krönikans sista del.
  const open3 = await g.rpc("my_part_done", { p_character: III });
  check(open3.data === 3, "Giovanni: del III är spelad, och omgången kan gå vidare", open3.data);
  const legacy4 = ((await g.rpc("my_legacy", { p_character: III })).data as string[] | null) ?? [];
  const pick4 = Object.fromEntries(
    DEL_III_TILL_IV.questions
      .filter((q) => questionAsked(q, legacy4))
      .map((q) => [q.id, interludeOptions(q, legacy4)[0]!.id]),
  );
  const carried4 = await fn<{ id: string }>(g, "characters", {
    interlude: { from: III, answers: pick4, purchases: [{ kind: "willpower", dots: 1 }] },
  });
  check(carried4.status === 201, "Giovanni: rollen går vidare till del IV", carried4);
  const IV = carried4.data.id;
  const row4 = await g.from("character").select("age_tier, previous_character_id").eq("id", IV).single();
  check(
    row4.data?.age_tier === "elder" && row4.data?.previous_character_id === III,
    "Giovanni: i del IV är hon fortfarande en äldste, och raden pekar bakåt till del III",
    row4.data,
  );
  const part4 = await playAll(g, IV, "Del IV", 900);
  console.log(`  del IV spelades: ${part4.join(", ")}`);
  const done4 = await g.rpc("my_part_done", { p_character: IV });
  check(done4.data === 4, "Giovanni: del IV spelas till slut genom servern", { done: done4.data, part4 });
  for (const s of [
    "sjukhuset",
    "massan",
    "roda-mattan",
    "banken",
    "trettio-ar",
    "hamnen",
    "rattegangen",
    "kyrkan",
    "genevra",
    "kulten",
    "till-var-och-en-som-segrar",
  ])
    check(part4.includes(s), `Giovanni: del IV går genom ${s}`, part4);
  const leg4 = ((await g.rpc("my_legacy", { p_character: IV })).data as string[] | null) ?? [];
  check(
    leg4.includes("giovanni-4:del-iv-slut") && leg4.includes("giovanni-3:del-iii-slut"),
    "Giovanni: arvet från del III följer med, och del IV förseglas",
    leg4.filter((k) => k.includes("slut")),
  );

  // En ny rollperson i del II, utan arv.
  const other = await player(`h-${run}@example.com`);
  check(
    (await fn(other, "account/onboarding", { signum: `h_${run}`, adult: true, conduct: true })).status ===
      200,
    "Giovanni: onboarding för en ny spelare",
  );
  const newAnswers = Object.fromEntries(NY_I_DEL_II.questions.map((q) => [q.id, q.options[0]!.id]));
  const wrongClan = await fn(other, "characters", {
    giovanni: { part: 2, clan: "cappadocian", name: "Isabella", answers: newAnswers },
  });
  check(wrongClan.status === 400, "Giovanni: kappadocierna går inte att välja i del II", wrongClan);
  const fresh = await fn<{ id: string; clan: string }>(other, "characters", {
    giovanni: {
      part: 2,
      clan: "lasombra",
      name: "Isabella",
      estate: "adel",
      answers: newAnswers,
      purchases: [{ kind: "discipline", key: "obtenebration", dots: 1 }],
    },
    gender: "kvinna",
  });
  check(
    fresh.status === 201 && fresh.data.clan === "lasombra",
    "Giovanni: en ny Lasombra börjar i del II",
    fresh,
  );
  const fl = await fn<{ stories?: { id: string; status: string }[] }>(
    other,
    "stories/list",
    {},
    { characterId: fresh.data.id },
  );
  check(
    (fl.data.stories ?? []).some((s) => s.id === "kallelsen" && s.status === "open") &&
      !(fl.data.stories ?? []).some((s) => s.id === "middagen"),
    "Giovanni: den nya rollpersonen kallas till Rom och ser inget ur 1444",
    fl.data.stories?.map((s) => s.id),
  );
  const leg = ((await other.rpc("my_legacy", { p_character: fresh.data.id })).data as string[] | null) ?? [];
  check(
    leg.includes("giovanni-2:nya-bonder") && !leg.some((k) => k.startsWith("giovanni-1:")),
    "Giovanni: nya bönder, och inget arv från någon annans del I",
    leg,
  );

  // En ny äldste i del III, i Sabbat (G10).
  const elder = await fn<{ id: string; clan: string }>(other, "characters", {
    giovanni: {
      part: 3,
      clan: "tzimisce",
      name: "Clothilde",
      estate: "adel",
      answers: { fodd: "korstagen", sekten: "sabbat" },
      purchases: [{ kind: "discipline", key: "vicissitude", dots: 2 }],
    },
    gender: "kvinna",
  });
  check(
    elder.status === 201 && elder.data.clan === "tzimisce",
    "Giovanni: en ny Tzimisce börjar i del III",
    elder,
  );
  const el = await fn<{ stories?: { id: string; status: string }[] }>(
    other,
    "stories/list",
    {},
    { characterId: elder.data.id },
  );
  check(
    (el.data.stories ?? []).some((s) => s.id === "viskgalleriet" && s.status === "open") &&
      !(el.data.stories ?? []).some((s) => s.id === "justitiarien" || s.id === "kallelsen"),
    "Giovanni: Sabbats äldste börjar hos Lady Astor, och ser inget ur 1666",
    el.data.stories?.map((s) => s.id),
  );
  const elleg =
    ((await other.rpc("my_legacy", { p_character: elder.data.id })).data as string[] | null) ?? [];
  check(
    elleg.includes("giovanni-3:nya-aldste") && elleg.includes("giovanni-3:sekt-sabbat"),
    "Giovanni: nya äldste och Sabbat står i arvet",
    elleg,
  );
  const elrow = await other.from("character").select("age_tier").eq("id", elder.data.id).single();
  check(
    elrow.data?.age_tier === "elder",
    "Giovanni: den nya rollpersonen i del III är en äldste",
    elrow.data,
  );

  // En ny äldste i del IV. Giovanni går inte att välja: det är familjen hon ska möta.
  const noGio = await fn(other, "characters", {
    giovanni: {
      part: 4,
      clan: "giovanni",
      name: "Prudence",
      answers: { fodd: "branden", sekten: "oberoende" },
    },
  });
  check(noGio.status === 400, "Giovanni: klanen Giovanni går inte att välja i del IV", noGio);
  const boston = await fn<{ id: string; clan: string }>(other, "characters", {
    giovanni: {
      part: 4,
      clan: "nosferatu",
      name: "Prudence",
      estate: "borgare",
      answers: { fodd: "branden", sekten: "oberoende" },
      purchases: [{ kind: "discipline", key: "obfuscate", dots: 1 }],
    },
    gender: "kvinna",
  });
  check(
    boston.status === 201 && boston.data.clan === "nosferatu",
    "Giovanni: en ny Nosferatu börjar i del IV",
    boston,
  );
  const bl = await fn<{ stories?: { id: string; status: string }[] }>(
    other,
    "stories/list",
    {},
    { characterId: boston.data.id },
  );
  check(
    (bl.data.stories ?? []).some((s) => s.id === "sjukhuset" && s.status === "open") &&
      !(bl.data.stories ?? []).some((s) => s.id === "viskgalleriet" || s.id === "justitiarien"),
    "Giovanni: den nya äldsten i Boston börjar på sjukhuset, och ser inget ur 1848",
    bl.data.stories?.map((s) => s.id),
  );
  const bleg =
    ((await other.rpc("my_legacy", { p_character: boston.data.id })).data as string[] | null) ?? [];
  check(
    bleg.includes("giovanni-4:nya-aldste") && !bleg.includes("giovanni-3:sekt-sabbat"),
    "Giovanni: nya äldste i del IV, och inget arv från någon annans del III",
    bleg,
  );
}
