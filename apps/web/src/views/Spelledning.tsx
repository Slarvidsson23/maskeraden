/**
 * Spelledningens egen ingång (14 december): `?spelledning` i adressen. Utanför fiktionen, utan rollperson och utan
 * nattboken runt omkring. Samma inloggning som spelet, men bara ett konto med en roll i spelledningen kommer in;
 * databasen kontrollerar rollen i varje anrop (is_staff), så sidan är bara en dörr, inte låset.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";
import { BUILD_ID } from "../lib/bygg.ts";
import type { Place } from "../lib/game.ts";
import { StaffView } from "./StaffView.tsx";

export const ADMIN_PARAM = "spelledning";

/** Är adressen spelledningens? */
export function isAdminAddress(): boolean {
  try {
    return new URLSearchParams(window.location.search).has(ADMIN_PARAM);
  } catch {
    return false;
  }
}

/** Adressen till spelledningen, för länken i spelets sidfot. */
export function adminHref(): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}?${ADMIN_PARAM}`;
}

/** Tillbaka till spelet. */
const gameHref = () => `${window.location.origin}${import.meta.env.BASE_URL}`;

export function Spelledning(props: {
  client: SupabaseClient;
  roles: string[] | null;
  places: Place[];
  onSignOut: () => void;
}) {
  return (
    <div className="spelledning">
      <header className="spelledning-huvud">
        <span className="chip">OOC</span>
        <span className="spelledning-marke">MASKERADEN · SPELLEDNINGEN</span>
        <span className="spelledning-roll t-ui-caption">
          {props.roles && props.roles.length > 0 ? props.roles.map((r) => ROLE[r] ?? r).join(", ") : ""}
        </span>
        <a className="btn btn-quiet" href={gameHref()}>
          Till spelet
        </a>
        <button type="button" className="btn btn-quiet" onClick={props.onSignOut}>
          Logga ut
        </button>
      </header>
      <main id="sidan" className="spelledning-sida">
        {props.roles === null ? (
          <p className="muted">Hämtar…</p>
        ) : props.roles.length === 0 ? (
          <section className="mk-col" style={{ gap: 8, maxWidth: "60ch" }}>
            <h1 className="t-ui-heading">Ingen behörighet</h1>
            <p className="t-prose-small">
              Det här kontot har ingen roll i spelledningen. En administratör kan ge kontot rollen spelledare,
              moderator eller administratör.
            </p>
            <a className="btn" href={gameHref()} style={{ alignSelf: "flex-start" }}>
              Till spelet
            </a>
          </section>
        ) : props.roles.includes("admin") ? (
          <TvaSteg client={props.client}>
            <StaffView client={props.client} places={props.places} />
          </TvaSteg>
        ) : (
          <StaffView client={props.client} places={props.places} />
        )}
      </main>
      <footer className="spelledning-fot t-ui-caption muted">Version {BUILD_ID}</footer>
    </div>
  );
}

const ROLE: Record<string, string> = {
  storyteller: "spelledare",
  head_storyteller: "huvudspelledare",
  moderator: "moderator",
  admin: "administratör",
};

/**
 * Inloggning i två steg för administratörer (14 december): en kod från en app som Google Authenticator, 1Password
 * eller Bitwarden. Första gången läggs appen till med en QR-kod; sedan frågar sidan efter koden vid varje ny
 * inloggning. Databasen kräver samma sak (aal2) innan utvärderingen lämnas ut.
 */
function TvaSteg(props: { client: SupabaseClient; children: React.ReactNode }) {
  const mfa = props.client.auth.mfa;
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "ok" }
    | { kind: "verify"; factorId: string }
    | { kind: "enroll"; factorId: string; qr: string; secret: string }
    | { kind: "error"; text: string }
  >({ kind: "loading" });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);

  useEffect(() => {
    let live = true;
    void (async () => {
      const aal = await mfa.getAuthenticatorAssuranceLevel();
      if (!live) return;
      if (aal.data?.currentLevel === "aal2") return setState({ kind: "ok" });
      const factors = await mfa.listFactors();
      const verified = factors.data?.totp.find((f) => f.status === "verified");
      if (verified) return live && setState({ kind: "verify", factorId: verified.id });
      // Ett påbörjat men aldrig bekräftat tillägg tas bort, så att ett nytt kan göras.
      for (const f of factors.data?.all ?? [])
        if (f.status !== "verified") await mfa.unenroll({ factorId: f.id });
      const e = await mfa.enroll({ factorType: "totp", friendlyName: "Maskeraden spelledning" });
      if (!live) return;
      if (e.error || !e.data)
        return setState({ kind: "error", text: e.error?.message ?? "Gick inte att börja." });
      setState({ kind: "enroll", factorId: e.data.id, qr: e.data.totp.qr_code, secret: e.data.totp.secret });
    })();
    return () => {
      live = false;
    };
  }, [mfa]);

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (state.kind !== "verify" && state.kind !== "enroll") return;
    setBusy(true);
    const r = await mfa.challengeAndVerify({ factorId: state.factorId, code: code.trim() });
    setBusy(false);
    if (r.error) {
      setWrong(true);
      return;
    }
    setState({ kind: "ok" });
  }

  if (state.kind === "ok") return <>{props.children}</>;
  if (state.kind === "loading") return <p className="muted">Hämtar…</p>;
  if (state.kind === "error")
    return (
      <p role="alert" className="t-blood">
        Inloggningen i två steg gick inte att starta: {state.text}
      </p>
    );
  return (
    <section className="mk-col tva-steg" style={{ gap: 12, maxWidth: "60ch" }} aria-labelledby="tva-steg-h">
      <h1 id="tva-steg-h" className="t-ui-heading" style={{ margin: 0 }}>
        Inloggning i två steg
      </h1>
      {state.kind === "enroll" ? (
        <>
          <p className="t-prose-small" style={{ margin: 0 }}>
            Administratörer loggar in i två steg. Skanna koden med en app för engångskoder, till exempel
            Google Authenticator, 1Password eller Bitwarden. Skriv sedan in de sex siffrorna appen visar.
          </p>
          <img
            src={state.qr}
            alt="QR-kod att skanna med appen"
            width={180}
            height={180}
            className="tva-steg-qr"
          />
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            Går det inte att skanna: skriv in nyckeln <code>{state.secret}</code> i appen.
          </p>
        </>
      ) : (
        <p className="t-prose-small" style={{ margin: 0 }}>
          Skriv in de sex siffrorna från appen för engångskoder.
        </p>
      )}
      <form className="mk-row" style={{ gap: 8, flexWrap: "wrap", alignItems: "flex-end" }} onSubmit={submit}>
        <label className="utv-filter">
          <span className="t-ui-caption">Kod</span>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/[^0-9]/g, ""));
              setWrong(false);
            }}
            aria-invalid={wrong || undefined}
            className="tva-steg-kod"
            required
          />
        </label>
        <button className="btn btn-primary" disabled={busy || code.length !== 6}>
          Fortsätt
        </button>
      </form>
      {wrong && (
        <p role="alert" className="t-blood" style={{ margin: 0 }}>
          Koden stämde inte. Vänta på nästa kod i appen och försök igen.
        </p>
      )}
    </section>
  );
}
