/**
 * Spelledningens egen ingång (14 december): `?spelledning` i adressen. Utanför fiktionen, utan rollperson och utan
 * nattboken runt omkring. Samma inloggning som spelet, men bara ett konto med en roll i spelledningen kommer in;
 * databasen kontrollerar rollen i varje anrop (is_staff), så sidan är bara en dörr, inte låset.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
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
