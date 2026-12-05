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

  console.log(failures === 0 ? "\nAllt gick igenom." : `\n${failures} kontroller misslyckades.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
