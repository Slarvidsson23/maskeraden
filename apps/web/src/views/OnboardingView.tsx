import type { SupabaseClient } from "@supabase/supabase-js";
import { useState, type FormEvent } from "react";
import { callFn } from "../lib/api.ts";

/** Steg 2 av fyra: signum, 18 år och uppförandekoden. Ligger utanför fiktionen. */
export function OnboardingView({ client, onDone }: { client: SupabaseClient; onDone: () => void }) {
  const [signum, setSignum] = useState("");
  const [adult, setAdult] = useState(false);
  const [conduct, setConduct] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await callFn(client, "account/onboarding", { signum, adult, conduct });
    setBusy(false);
    if (r.ok) onDone();
    else setError(r.error.detail);
  }

  return (
    <main className="page-narrow">
      <div className="overline">Innan du går in</div>
      <h1 className="t-display-l" style={{ margin: "6px 0 16px" }}>
        Välkommen till Vinterhamn
      </h1>
      <form onSubmit={submit} className="mk-ooc mk-col" style={{ gap: 16, padding: 24 }}>
        <div className="mk-row">
          <span className="chip">OOC</span>
          <span className="muted">Det här gäller dig som spelare, inte din rollperson.</span>
        </div>
        <label className="mk-col">
          <span className="t-ui-label">Signum</span>
          <input
            className="field"
            value={signum}
            onChange={(e) => setSignum(e.target.value)}
            required
            minLength={3}
            maxLength={24}
            pattern="[A-Za-zÅÄÖåäö0-9_\-]{3,24}"
            aria-describedby="signum-help"
          />
          <span id="signum-help" className="t-ui-caption muted">
            Ditt namn utanför spelet: i OOC, i kalendern och mot moderatorer. Det kopplas aldrig offentligt
            till dina rollpersoner.
          </span>
        </label>
        <label className="mk-row" style={{ alignItems: "flex-start" }}>
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
          <span>Jag är 18 år eller äldre.</span>
        </label>
        <label className="mk-row" style={{ alignItems: "flex-start" }}>
          <input type="checkbox" checked={conduct} onChange={(e) => setConduct(e.target.checked)} />
          <span>
            Jag följer uppförandekoden: vi spelar mörka berättelser med respekt för varandra, håller isär
            spelare och rollpersoner, och använder innehållsgränser utan att någon behöver förklara sig.
          </span>
        </label>
        <p className="t-ui-caption muted" style={{ margin: 0 }}>
          Maskeraden är ett fanprojekt under Paradox Interactives Dark Pack-licens. Det är inte officiellt
          material och säljs inte.
        </p>
        {error && (
          <p role="alert" className="t-blood" style={{ margin: 0 }}>
            {error}
          </p>
        )}
        <div>
          <button className="btn btn-primary" disabled={busy || !adult || !conduct}>
            {busy ? "Sparar…" : "Fortsätt"}
          </button>
        </div>
      </form>
    </main>
  );
}
