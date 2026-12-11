// Konto: onboarding med signum, bekräftelse av 18 år och uppförandekoden.
//   POST /account/onboarding  { signum, adult: true, conduct: true }
//   POST /account/report      { observationId, reason }   Anmäl något till moderatorerna. Ingen annan spelare får veta.
//   POST /account/guest       { adult: true, conduct: true }  Ett gästkonto utan registrering. Svarar med inloggningen
//   POST /account/usage       { view, solo }              En vy öppnades. Bara summor sparas: varken konto eller roll
//   POST /account/export      {}                          Registerutdraget: det spelaren har gett och skrivit
//   POST /account/delete      { confirm: signum }         Radera kontot och allt som hör till det. Går inte att ångra
//   POST /account/bug         { view, body }              En felrapport, högst tio om dygnet
import { corsHeaders, json, problem, readJson, subpath } from "../_shared/http.ts";
import { dbError, requireUser, serviceClient } from "../_shared/supabase.ts";

const SIGNUM_RE = /^[A-Za-zÅÄÖåäö0-9_-]{3,24}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  // Gästläget: den som vill pröva får ett konto utan e-post och loggar in med det. Kontot skapas av spelservern, som
  // sätter ett tak på hur många gäster som kommer i timmen.
  if (subpath(req, "account") === "/guest") return await guest(req);
  const accountId = await requireUser(req);
  if (!accountId) return problem("UNAUTHENTICATED", "Logga in först.");

  if (subpath(req, "account") === "/onboarding") {
    const b = await readJson(req);
    if (!b) return problem("BAD_REQUEST", "Ogiltig JSON.");
    const signum = typeof b.signum === "string" ? b.signum.trim() : "";
    if (!SIGNUM_RE.test(signum))
      return problem("BAD_REQUEST", "Signum är 3–24 tecken: bokstäver, siffror, - och _.", {
        field: "signum",
      });
    if (b.adult !== true)
      return problem("BAD_REQUEST", "Du måste vara 18 år eller äldre.", { field: "adult" });
    if (b.conduct !== true) return problem("BAD_REQUEST", "Godkänn uppförandekoden.", { field: "conduct" });
    const { error } = await serviceClient().rpc("complete_onboarding", {
      p_account: accountId,
      p_signum: signum,
    });
    if (error?.code === "23505") return problem("CONFLICT", "Det signumet är upptaget.", { field: "signum" });
    if (error) return dbError(error);
    return json({ ok: true, signum });
  }
  if (subpath(req, "account") === "/report") {
    const b = await readJson(req);
    if (!b || typeof b.observationId !== "string") return problem("BAD_REQUEST", "Vad gäller anmälan?");
    const reason = typeof b.reason === "string" ? b.reason.trim() : "";
    if (reason.length < 3 || reason.length > 1000)
      return problem("BAD_REQUEST", "Beskriv kort vad som hänt.");
    const db = serviceClient();
    // Anmälaren kan bara anmäla något hennes egna rollpersoner har sett.
    const { data: obs } = await db
      .from("observation")
      .select("id, character:recipient_character_id (account_id)")
      .eq("id", b.observationId)
      .maybeSingle();
    const owner = (obs?.character as unknown as { account_id: string } | null)?.account_id;
    if (!obs || owner !== accountId) return problem("NOT_FOUND", "Finns inte.");
    const { error } = await db
      .from("report")
      .insert({ reporter_account_id: accountId, observation_id: obs.id, reason });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (subpath(req, "account") === "/export") {
    const { data, error } = await serviceClient().rpc("my_data_export", { p_account: accountId });
    if (error) return dbError(error);
    return json(data);
  }
  if (subpath(req, "account") === "/delete") {
    const b = await readJson(req);
    const db = serviceClient();
    const { data: acc } = await db.from("account").select("signum").eq("id", accountId).single();
    // Spelaren skriver sitt signum för att bekräfta. Det går inte att ångra.
    if (!acc?.signum || b?.confirm !== acc.signum)
      return problem("BAD_REQUEST", "Skriv ditt signum exakt som det står för att radera kontot.", {
        field: "confirm",
      });
    const { error } = await db.rpc("purge_account", { p_account: accountId });
    if (error) return dbError(error);
    return json({ deleted: true });
  }
  if (subpath(req, "account") === "/bug") {
    const b = await readJson(req);
    const view = typeof b?.view === "string" ? b.view : "";
    const body = typeof b?.body === "string" ? b.body.trim() : "";
    if (!/^[a-z-]{2,24}$/.test(view)) return problem("BAD_REQUEST", "Vilken vy?");
    if (body.length < 3 || body.length > 2000)
      return problem("BAD_REQUEST", "Beskriv felet med 3–2000 tecken.", { field: "body" });
    const { data, error } = await serviceClient().rpc("report_bug", {
      p_account: accountId,
      p_view: view,
      p_body: body,
      // Byggets ID först, så att rapporten går att knyta till rätt version (omtestets R5).
      p_agent: [
        typeof b?.build === "string" && /^[a-z0-9]{1,12}$/.test(b.build) ? `bygg ${b.build}` : null,
        req.headers.get("user-agent") ?? "",
      ]
        .filter(Boolean)
        .join(" · ")
        .slice(0, 300),
    });
    if (error?.message?.includes("TOO_MANY"))
      return problem("DENIED", "Du har skickat många rapporter i dag. Tack! Vi läser dem.");
    if (error) return dbError(error);
    return json({ id: data }, 201);
  }
  if (subpath(req, "account") === "/usage") {
    const b = await readJson(req);
    const view = typeof b?.view === "string" ? b.view : "";
    if (!/^[a-z-]{2,24}$/.test(view)) return problem("BAD_REQUEST", "Vilken vy?");
    const { error } = await serviceClient().rpc("log_view", { p_view: view, p_solo: b?.solo !== false });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  return problem("NOT_FOUND", "Okänd väg.");
});

const GUESTS_PER_HOUR = 60;

async function guest(req: Request): Promise<Response> {
  const b = await readJson(req);
  if (b?.adult !== true)
    return problem("BAD_REQUEST", "Du måste vara 18 år eller äldre.", { field: "adult" });
  if (b?.conduct !== true) return problem("BAD_REQUEST", "Godkänn uppförandekoden.", { field: "conduct" });
  const db = serviceClient();
  // Gästkonton lever i två dygn. Den som kommer nu städar bort några av de gamla.
  const { data: stale } = await db.rpc("stale_guests", { p_limit: 5 });
  // Radera med samma väg som när en spelare raderar sitt konto, så att inget i staden stoppar det.
  for (const old of (stale as string[] | null) ?? []) await db.rpc("purge_account", { p_account: old });
  const { data: n } = await db.rpc("guests_last_hour");
  if (Number(n ?? 0) >= GUESTS_PER_HOUR)
    return problem("DENIED", "Många prövar just nu. Försök igen om en stund, eller logga in med e-post.");
  const id = crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const password = btoa(String.fromCharCode(...bytes));
  const email = `gast-${id}@gast.maskeraden.invalid`;
  const { data: user, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !user?.user) return problem("INTERNAL", "Gästkontot gick inte att skapa.");
  const { error: e2 } = await db.rpc("mark_guest", {
    p_account: user.user.id,
    p_signum: `Gäst-${id.slice(0, 8)}`,
  });
  if (e2) return dbError(e2);
  return json({ email, password }, 201);
}
