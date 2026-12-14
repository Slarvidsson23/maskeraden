/**
 * Krönikan: nätterna rollen har levt, i två versioner. Den odöda är det som hände. Den mänskliga är det en människa
 * kunde ha sett: tidningen, och en främling som syntes någonstans sent på natten. De två världarna har var sitt
 * utseende: människornas är ljus som papper, nattens är mörk.
 */
import { useProfile } from "../lib/moduler.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { callFn } from "../lib/api.ts";

interface Night {
  date: string;
  undead: { title: string; text: string }[];
  human: { title: string | null; text: string }[];
}

function day(d: string): string {
  return new Date(`${d}T12:00:00`).toLocaleDateString("sv-SE", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function Kronikan(props: { client: SupabaseClient; characterId: string }) {
  // Giovannikrönikan: kapitel i stället för dagens datum (designgenomgången 14 december).
  const giovanni = useProfile().era !== "nutid";
  const [nights, setNights] = useState<Night[] | null>(null);
  const [world, setWorld] = useState<"undead" | "human">("undead");
  useEffect(() => {
    void callFn<{ nights: Night[] }>(
      props.client,
      "stories/chronicle",
      {},
      { characterId: props.characterId },
    ).then((r) => r.ok && setNights(r.data.nights));
  }, [props.client, props.characterId]);
  if (!nights || nights.length === 0) return null;
  return (
    <section aria-labelledby="kronikan-heading" style={{ marginTop: 32, maxWidth: 640 }}>
      <h3 id="kronikan-heading" className="t-ui-heading">
        Krönikan
      </h3>
      <div className="mk-row kronikan-val" role="tablist" aria-label="Vems krönika">
        <button
          type="button"
          role="tab"
          aria-selected={world === "undead"}
          className={`btn ${world === "undead" ? "" : "btn-quiet"}`}
          onClick={() => setWorld("undead")}
        >
          Som det var
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={world === "human"}
          className={`btn ${world === "human" ? "" : "btn-quiet"}`}
          onClick={() => setWorld("human")}
        >
          Som människorna såg det
        </button>
      </div>
      <div className={`kronikan world-${world}`} role="tabpanel">
        {nights.map((n, i) => {
          const rows = world === "undead" ? n.undead : n.human;
          return (
            <article key={n.date} className="kronikan-natt">
              <div className="overline">
                {giovanni
                  ? `Kapitel ${i + 1}`
                  : world === "undead"
                    ? `Natten till ${day(n.date)}`
                    : day(n.date)}
              </div>
              {rows.length === 0 && (
                <p className="t-prose-small muted">
                  {world === "undead" ? "Ingenting du minns." : "Ingenting som någon lade märke till."}
                </p>
              )}
              {rows.map((r, i) => (
                <p key={i} className="t-prose-small">
                  {r.title && <strong>{r.title}. </strong>}
                  {r.text}
                </p>
              ))}
            </article>
          );
        })}
      </div>
    </section>
  );
}
