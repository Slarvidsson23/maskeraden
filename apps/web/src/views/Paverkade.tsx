/**
 * De människor rollen har påverkat (korrigeringsplanen 12 dec): den senaste följden per person, i ord, och rollens
 * egen röst om dem, som ändras efter upprepade skador innan Mänskligheten gör det.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { TRACE_LABEL, usePersonLedger, type PersonTrace } from "../lib/foljder.ts";
import { decayOf, decayVoice } from "../lib/forfall.ts";

export function PaverkadeCard(props: { client: SupabaseClient; characterId: string; refresh?: unknown }) {
  const rows = usePersonLedger(props.client, props.characterId, props.refresh);
  if (!rows || rows.length === 0) return null;
  const latest = new Map<string, PersonTrace>();
  for (const r of rows) if (!latest.has(r.person)) latest.set(r.person, r);
  const decay = decayOf(rows);
  const people = [...latest.values()];
  return (
    <section className="mk-card mk-col" style={{ gap: 8, marginTop: 12 }} aria-labelledby="paverkade-h">
      <h2 id="paverkade-h" className="t-title" style={{ fontSize: 20, margin: 0 }}>
        Människorna du har påverkat
      </h2>
      <p className={`t-prose-small forfall-${decay}`} style={{ margin: 0 }}>
        {decayVoice(
          decay,
          people.map((p) => p.person),
        )}
      </p>
      <ul className="mk-col" style={{ gap: 6, listStyle: "none", padding: 0, margin: 0 }}>
        {people.slice(0, 8).map((p) => (
          <li key={p.person} className={`t-prose-small place-trace place-trace-${p.kind}`}>
            <span className="place-trace-label">
              {decay === "kall" ? "Någon" : p.person} {TRACE_LABEL[p.kind]}.
            </span>{" "}
            {p.note}
          </li>
        ))}
      </ul>
    </section>
  );
}
