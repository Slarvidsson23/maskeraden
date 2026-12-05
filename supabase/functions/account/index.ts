// Konto: onboarding med signum, bekräftelse av 18 år och uppförandekoden.
//   POST /account/onboarding  { signum, adult: true, conduct: true }
import { corsHeaders, json, problem, readJson, subpath } from "../_shared/http.ts";
import { dbError, requireUser, serviceClient } from "../_shared/supabase.ts";

const SIGNUM_RE = /^[A-Za-zÅÄÖåäö0-9_-]{3,24}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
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
  return problem("NOT_FOUND", "Okänd väg.");
});
