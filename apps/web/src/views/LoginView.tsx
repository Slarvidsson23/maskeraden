import type { SupabaseClient } from "@supabase/supabase-js";
import { useState, type FormEvent } from "react";
import { callFn } from "../lib/api.ts";

/** Inloggning med e-postlänk, som är standard. Sidan ligger utanför fiktionen men har spelets ton. */
export function LoginView({ client, admin }: { client: SupabaseClient | null; admin?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!client) return;
    setState("sending");
    const { error } = await client.auth.signInWithOtp({
      email,
      // Spelledningen loggar in på sin egen adress och kommer tillbaka dit.
      options: {
        emailRedirectTo: window.location.origin + import.meta.env.BASE_URL + (admin ? "?spelledning" : ""),
      },
    });
    setState(error ? "error" : "sent");
  }

  return (
    <main className="login">
      <div className="overline">{admin ? "Utanför spelet" : "Vinterhamn"}</div>
      <h1 className="t-display-xl" style={{ margin: "8px 0 4px" }}>
        {admin ? "Spelledningen" : "Maskeraden"}
      </h1>
      <p className="t-epithet muted" style={{ margin: 0 }}>
        {admin
          ? "Logga in med kontot som har en roll i spelledningen."
          : "En gäst vid hovet, i natt som alla nätter."}
      </p>

      {!client ? (
        <div className="mk-ooc" style={{ marginTop: 32 }} role="status">
          <span className="chip">OOC</span> Servern är inte konfigurerad. Lägg in VITE_SUPABASE_URL och
          VITE_SUPABASE_PUBLISHABLE_KEY i apps/web/.env.local.
        </div>
      ) : state === "sent" ? (
        <p className="t-prose" style={{ marginTop: 32 }} role="status">
          Ett brev är på väg till <b>{email}</b>. Öppna länken i det för att stiga in.
        </p>
      ) : (
        <form onSubmit={submit} className="mk-col" style={{ marginTop: 32, maxWidth: 360 }}>
          <label className="t-ui-label muted" htmlFor="email">
            E-post
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
          <button className="btn btn-primary" type="submit" disabled={state === "sending"}>
            {state === "sending" ? "Skickar…" : "Skicka inloggningslänk"}
          </button>
          {state === "error" && (
            <p className="t-blood" role="alert" style={{ margin: 0, fontSize: 14 }}>
              Det gick inte att skicka länken. Försök igen om en stund.
            </p>
          )}
        </form>
      )}
      {client && state !== "sent" && <GuestEntry client={client} />}
    </main>
  );
}

/**
 * Gästläget: den som vill pröva kommer in utan e-post och får en färdig rollperson. Det enda som krävs är att man är
 * 18 år och följer uppförandekoden, som för alla andra.
 */
function GuestEntry({ client }: { client: SupabaseClient }) {
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function enter() {
    setBusy(true);
    setError(null);
    const r = await callFn<{ email: string; password: string }>(client, "account/guest", {
      adult: true,
      conduct: true,
    });
    if (!r.ok) {
      setBusy(false);
      return setError(r.error.detail);
    }
    const { error: e } = await client.auth.signInWithPassword(r.data);
    setBusy(false);
    if (e) setError("Det gick inte att komma in som gäst. Försök igen om en stund.");
  }
  return (
    <section
      className="mk-col guest-entry"
      style={{ marginTop: 40, maxWidth: 420 }}
      aria-labelledby="guest-h"
    >
      <h2 id="guest-h" className="t-ui-heading">
        Pröva utan att registrera dig
      </h2>
      <p className="t-prose-small muted" style={{ margin: 0 }}>
        Du väljer en av fyra färdiga rollpersoner, en ur varje klan, och får en egen stad. Inget sparas om dig
        utom det du gör i spelet.
      </p>
      <label className="mk-row t-ui-caption" style={{ gap: 8, alignItems: "flex-start" }}>
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span>Jag är 18 år eller äldre och följer uppförandekoden.</span>
      </label>
      <button className="btn" type="button" disabled={!ok || busy} onClick={() => void enter()}>
        {busy ? "Öppnar staden…" : "Gå in som gäst"}
      </button>
      {error && (
        <p className="t-blood" role="alert" style={{ margin: 0, fontSize: 14 }}>
          {error}
        </p>
      )}
    </section>
  );
}
