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
  onRested: (r: { date: string; chapter_done: boolean }) => void;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const left = props.hoursLeft ?? 0;

  async function rest() {
    setBusy(true);
    setError(null);
    const r = await callFn<{ date: string; chapter_done: boolean }>(
      props.client,
      "characters/rest",
      {},
      { characterId: props.characterId },
    );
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
