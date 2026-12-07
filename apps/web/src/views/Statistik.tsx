/**
 * Statistik för spelledningen: hur spelet används de senaste dagarna. Bara summor; ingen rad pekar ut en spelare.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { rpc } from "../lib/rpc.ts";

interface Summary {
  since: string;
  players: { characters_created: number; active_characters: number; solo_cities: number };
  nights: { rested: number; hours_per_night: number | null };
  stories: { id: string; started: number; done: number; abandoned: number; steps: number | null }[];
  actions: {
    waited: number;
    phone: Record<string, number>;
    dossier_facts: number;
    pressed: number;
    sold: number;
    retainers: number;
    false_havens: number;
  };
  views: Record<string, number>;
}

const VIA: Record<string, string> = { sms: "sms", call: "samtal", letter: "brev" };

export function StatistikTab(props: { client: SupabaseClient }) {
  const [days, setDays] = useState(7);
  const [s, setS] = useState<Summary | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    rpc(props.client, "usage_summary", { p_days: days }).then(({ data, error }) => {
      if (error) setErr("Statistiken går inte att läsa.");
      else setS(data as unknown as Summary);
    });
  }, [props.client, days]);
  if (err) return <p role="alert">{err}</p>;
  if (!s) return <p className="muted">Hämtar…</p>;
  const tiles: [string, string | number][] = [
    ["Nya rollpersoner", s.players.characters_created],
    ["Aktiva rollpersoner", s.players.active_characters],
    ["Nya egna städer", s.players.solo_cities],
    ["Nätter som tog slut", s.nights.rested],
    ["Timmar använda per natt", s.nights.hours_per_night ?? "–"],
    ["Väntat och sett", s.actions.waited],
    ["Rader i akterna", s.actions.dossier_facts],
    ["Pressat / sålt", `${s.actions.pressed} / ${s.actions.sold}`],
    ["Tjänare och ghouls", s.actions.retainers],
    ["Falska tillhåll nu", s.actions.false_havens],
  ];
  const views = Object.entries(s.views).sort((a, b) => b[1] - a[1]);
  return (
    <div className="mk-col" style={{ gap: 16 }}>
      <label className="t-ui-caption">
        Period{" "}
        <select className="field" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={1}>Ett dygn</option>
          <option value={7}>En vecka</option>
          <option value={30}>En månad</option>
          <option value={90}>Tre månader</option>
        </select>
      </label>
      <div className="card-grid">
        {tiles.map(([label, value]) => (
          <div key={label} className="mk-card">
            <div className="t-ui-caption muted">{label}</div>
            <div className="t-display-l" style={{ fontSize: 28 }}>
              {value}
            </div>
          </div>
        ))}
      </div>
      <p className="t-ui-caption">
        Telefonen:{" "}
        {Object.entries(s.actions.phone)
          .map(([k, v]) => `${v} ${VIA[k] ?? k}`)
          .join(", ") || "inget"}
        .
      </p>
      <section>
        <h3 className="t-ui-heading">Berättelser</h3>
        <table className="staff-table">
          <thead>
            <tr>
              <th>Berättelse</th>
              <th>Började</th>
              <th>Avslutade</th>
              <th>Gick ifrån</th>
              <th>Steg i snitt</th>
            </tr>
          </thead>
          <tbody>
            {s.stories.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td>{r.started}</td>
                <td>
                  {r.done} ({r.started ? Math.round((100 * r.done) / r.started) : 0} %)
                </td>
                <td>{r.abandoned}</td>
                <td>{r.steps ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h3 className="t-ui-heading">Vyer</h3>
        {views.length === 0 ? (
          <p className="muted">Inga vyer öppnade under perioden.</p>
        ) : (
          <ul className="t-prose-small">
            {views.map(([v, n]) => (
              <li key={v}>
                {v}: {n}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
