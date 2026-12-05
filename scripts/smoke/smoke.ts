/**
 * Röktest från början till slut mot en riktig Supabase (lokal stack i CI): två spelare loggar in,
 * gör onboarding, skapar rollpersoner, möts i en scen, pratar, viskar, presenterar sig, jagar,
 * använder en Discipline, svarar och köper XP. Klientens läsfrågor är exakt de som appen använder.
 *
 * Kör: node --experimental-strip-types scripts/smoke/smoke.ts
 * Miljö: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (eller API_URL, ANON_KEY, SERVICE_ROLE_KEY).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { quickstart } from "../../packages/rules-engine/src/index.ts";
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
  opts: { characterId?: string; key?: boolean } = {},
): Promise<{ status: number; data: T }> {
  const { data } = await c.auth.getSession();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: ANON,
    Authorization: `Bearer ${data.session?.access_token}`,
  };
  if (opts.characterId) headers["X-Character-Id"] = opts.characterId;
  if (opts.key) headers["Idempotency-Key"] = crypto.randomUUID();
  const res = await fetch(`${URL}/functions/v1/${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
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
  const hunt = await fn<{ result: { blood_now: number } }>(
    b,
    "actions/hunt",
    { areaId: commons.area_id, method: "streetwise", desired: 1 },
    { characterId: B, key: true },
  );
  check(hunt.status === 200 && typeof hunt.data.result?.blood_now === "number", "jakt", hunt.data);
  const night = await b.from("character_night").select(Q.characterNight).eq("character_id", B).maybeSingle();
  check(
    !night.error && night.data && (night.data.hours_left as number) === 5,
    "en timme av natten gick åt",
    night.error ?? night.data,
  );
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
  const board = await b.rpc("court_board");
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
  const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });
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

  console.log(failures === 0 ? "\nAllt gick igenom." : `\n${failures} kontroller misslyckades.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
