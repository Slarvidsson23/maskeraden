import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";

/**
 * Gå till vila: i en egen stad avslutar spelaren natten själv. Medan rollen sover räknar staden, och när hon vaknar
 * står det som hände i Sedan sist och i tidningen.
 */
export function RestButton(props: {
  client: SupabaseClient;
  characterId: string;
  hoursLeft: number | null;
  onRested: (r: { date: string; chapter_done: boolean; traits?: string[]; season?: number | null }) => void;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const left = props.hoursLeft ?? 0;

  async function rest() {
    setBusy(true);
    setError(null);
    const r = await callFn<{
      date: string;
      chapter_done: boolean;
      traits?: string[];
      season?: number | null;
    }>(props.client, "characters/rest", {}, { characterId: props.characterId });
    setBusy(false);
    setAsking(false);
    if (!r.ok) return setError(r.error.detail);
    props.onRested(r.data);
  }

  return (
    <div className="rest mk-col" style={{ gap: 6 }}>
      {asking ? (
        <div className="mk-col" style={{ gap: 6 }} role="group" aria-label="Gå till vila">
          <p className="t-ui-caption" style={{ margin: 0 }}>
            {left > 0
              ? `Du har ${left} ${left === 1 ? "timme" : "timmar"} kvar. Det du inte hinner får vänta till nästa natt.`
              : "Natten är förbrukad."}{" "}
            Medan du sover rör sig staden.
          </p>
          <div className="mk-row" style={{ gap: 8 }}>
            <button className="btn btn-primary" disabled={busy} onClick={() => void rest()}>
              {busy ? "Gryningen kommer …" : "Gå till vila"}
            </button>
            <button className="btn btn-quiet" disabled={busy} onClick={() => setAsking(false)}>
              Inte än
            </button>
          </div>
        </div>
      ) : (
        <button className={left === 0 ? "btn btn-primary" : "btn"} onClick={() => setAsking(true)}>
          Gå till vila
        </button>
      )}
      {error && (
        <p className="t-ui-caption t-blood" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Börja om från början: rollpersonen avslutas och staden stannar som den är. Den som vill göra andra val skapar en ny
 * rollperson, som får en ny stad. Det går inte att ångra, så knappen frågar en gång till.
 */
export function RestartCard(props: {
  client: SupabaseClient;
  characterId: string;
  name: string;
  onDone: () => void;
  /** En gäst börjar om som Mira; att välja en annan rollperson kräver ett eget konto (omtestet, NG5). */
  guest?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function restart() {
    setBusy(true);
    setError(null);
    const r = await callFn(props.client, "characters/restart", {}, { characterId: props.characterId });
    setBusy(false);
    if (!r.ok) return setError(r.error.detail);
    props.onDone();
  }
  return (
    <section className="mk-card mk-col" style={{ gap: 8, marginTop: 24 }} aria-labelledby="restart-h">
      <h2 id="restart-h" className="t-ui-heading" style={{ margin: 0 }}>
        Börja om från början
      </h2>
      <p className="t-prose-small" style={{ margin: 0 }}>
        {props.guest
          ? `Vill du göra andra val? Då avslutas ${props.name}, och du börjar om som Mira Lind i en ny stad. Som gäst spelar du alltid Mira; med ett eget konto kan du välja en annan rollperson.`
          : `Vill du göra andra val? Då avslutas ${props.name}, och du skapar en ny rollperson i en ny stad.`}{" "}
        Allt börjar om: människorna, berättelserna och natten.
      </p>
      {asking ? (
        <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }} role="group" aria-label="Börja om">
          <button
            className="btn btn-primary"
            type="button"
            disabled={busy}
            aria-busy={busy}
            onClick={() => void restart()}
          >
            {busy
              ? "Staden byggs om …"
              : props.guest
                ? "Ja, starta om som Mira"
                : `Ja, avsluta ${props.name.split(" ")[0]} och börja om`}
          </button>
          <button className="btn btn-quiet" type="button" onClick={() => setAsking(false)}>
            Nej, fortsätt spela
          </button>
        </div>
      ) : (
        <button className="btn btn-quiet" type="button" onClick={() => setAsking(true)}>
          {props.guest ? "Starta om som Mira" : "Börja om"}
        </button>
      )}
      {error && (
        <p className="t-blood" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
    </section>
  );
}
