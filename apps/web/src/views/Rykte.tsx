import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Tag, type TagTone } from "@maskeraden/ui";
import { CIRCLE_WHERE, type Circle } from "@maskeraden/rules-engine";
import { callFn } from "../lib/api.ts";

interface Social {
  circles: { circle: Circle; known: boolean; line: string; words: string[] }[];
  epithets: {
    id: string;
    text: string;
    giver: string;
    circle: Circle;
    state: "viskat" | "fast" | "buret" | "blekt" | "forlorat";
    scar: boolean;
    fade: number;
  }[];
  statuses: {
    id: string;
    label: string;
    meaning: string;
    ends: string;
    left?: string;
    about?: string;
    effect?: string;
  }[];
  rumors: { claim: string; strength: number; circles: Circle[] }[];
}

const STATE: Record<Social["epithets"][number]["state"], { label: string; tone: TagTone }> = {
  viskat: { label: "viskas", tone: "muted" },
  fast: { label: "har fäst", tone: "brass" },
  buret: { label: "bärs", tone: "brass" },
  blekt: { label: "bleknar", tone: "moon" },
  forlorat: { label: "förlorat", tone: "blood" },
};

/**
 * Hur staden ser dig: en rad per krets, epiteten andra har gett dig, statusarna du har och ryktena som går. Allt
 * räknas av spelservern ur det du har gjort inför andra.
 */
export function RyktePanel(props: { client: SupabaseClient; characterId: string }) {
  const [data, setData] = useState<Social | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void callFn<Social>(props.client, "characters/social", {}, { characterId: props.characterId }).then(
      (r) => (r.ok ? setData(r.data) : setError(r.error.detail)),
    );
  }, [props.client, props.characterId]);
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p className="muted">Hämtar…</p>;
  return (
    <section className="mk-card mk-col" style={{ gap: 12 }} aria-label="Hur staden ser dig">
      <h3 className="t-title" style={{ fontSize: 20, margin: 0 }}>
        Hur staden ser dig
      </h3>
      <ul className="mk-col" style={{ gap: 4, margin: 0, paddingLeft: 18 }}>
        {data.circles.map((c) => (
          <li key={c.circle} className={c.known ? "t-prose-small" : "t-prose-small muted"}>
            {c.line}
          </li>
        ))}
      </ul>
      {data.epithets.length > 0 && (
        <div className="mk-col" style={{ gap: 6 }}>
          <h4 className="t-ui-label" style={{ margin: 0 }}>
            Det de kallar dig
          </h4>
          {data.epithets.map((e) => (
            <div key={e.id} className="mk-row" style={{ gap: 8, flexWrap: "wrap", alignItems: "baseline" }}>
              <span className="t-prose">”{e.text}”</span>
              <Tag tone={e.scar ? "blood" : STATE[e.state].tone}>{STATE[e.state].label}</Tag>
              <span className="t-prose-small muted">
                {e.giver}.{" "}
                {e.state === "viskat"
                  ? "Det fäster om du gör det igen."
                  : `Bleknar efter ${e.fade} nätter utan att du gör skäl för det.`}
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="mk-col" style={{ gap: 6 }}>
        <h4 className="t-ui-label" style={{ margin: 0 }}>
          Det du är just nu
        </h4>
        {data.statuses.map((s, i) => (
          <p key={`${s.id}-${i}`} className="t-prose-small" style={{ margin: 0 }}>
            <strong>
              {s.label}
              {s.about ? ` ${s.about}` : ""}.
            </strong>{" "}
            {s.meaning} {s.effect && <>Det märks: {s.effect} </>}
            <span className="muted">Tar slut: {s.left ?? s.ends}</span>
          </p>
        ))}
      </div>
      {data.rumors.length > 0 && (
        <div className="mk-col" style={{ gap: 6 }}>
          <h4 className="t-ui-label" style={{ margin: 0 }}>
            Det som sägs
          </h4>
          {data.rumors.map((r, i) => (
            <p key={i} className="t-prose-small" style={{ margin: 0 }}>
              ”{r.claim}”{" "}
              <span className="muted">Hörs {r.circles.map((c) => CIRCLE_WHERE[c]).join(", ")}.</span>
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
