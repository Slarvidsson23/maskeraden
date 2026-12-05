import type { SupabaseClient } from "@supabase/supabase-js";
import { useState, type FormEvent } from "react";

/** Inloggning med e-postlänk, som är standard. Sidan ligger utanför fiktionen men har spelets ton. */
export function LoginView({ client }: { client: SupabaseClient | null }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!client) return;
    setState("sending");
    const { error } = await client.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL },
    });
    setState(error ? "error" : "sent");
  }

  return (
    <main className="login">
      <div className="overline">Vinterhamn</div>
      <h1 className="t-display-xl" style={{ margin: "8px 0 4px" }}>
        Maskeraden
      </h1>
      <p className="t-epithet muted" style={{ margin: 0 }}>
        En gäst vid hovet, i natt som alla nätter.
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
    </main>
  );
}
