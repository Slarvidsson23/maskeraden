import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Tag, type TagTone } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";

interface Inner {
  hunger: { name: string; does: string; level: number };
  humanity: { word: string; text: string };
  convictions: { key: string; state: "lever" | "sviktar" | "brusten"; text: string }[];
  traces: { person: string; note: string; nightsAgo: number }[];
  memories: { key: string; title: string; text: string }[];
}

const STATE: Record<Inner["convictions"][number]["state"], { label: string; tone: TagTone }> = {
  lever: { label: "håller", tone: "brass" },
  sviktar: { label: "sviktar", tone: "moon" },
  brusten: { label: "brusten", tone: "blood" },
};

const ago = (n: number) => (n <= 0 ? "i natt" : n === 1 ? "i går natt" : `för ${n} nätter sedan`);

/**
 * Det inre livet: det rollen bär med sig, inte det staden ser. Hungern, det hon fortfarande tror på, de människor
 * hon nyligen har rört vid och minnena som kommer tillbaka.
 */
export function InreLivetView(props: { client: SupabaseClient; characterId: string }) {
  const [data, setData] = useState<Inner | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void callFn<Inner>(props.client, "characters/inner", {}, { characterId: props.characterId }).then((r) =>
      r.ok ? setData(r.data) : setError(r.error.detail),
    );
  }, [props.client, props.characterId]);
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p className="muted">Hämtar…</p>;
  const s0 = data.memories.filter((m) => m.key.startsWith("s0."));
  const kvar = data.memories.filter((m) => !m.key.startsWith("s0."));
  return (
    <div className="mk-col" style={{ gap: 16 }}>
      <section className="mk-card mk-col" style={{ gap: 8 }} aria-label="Hungern">
        <h3 className="t-title" style={{ fontSize: 20, margin: 0 }}>
          {data.hunger.name}
        </h3>
        <p className="t-prose" style={{ margin: 0 }}>
          {data.hunger.does}
        </p>
      </section>
      <section className="mk-card mk-col" style={{ gap: 8 }} aria-label="Det som har förändrats">
        <h3 className="t-title" style={{ fontSize: 20, margin: 0 }}>
          Det som har förändrats
        </h3>
        <p className="t-prose" style={{ margin: 0 }}>
          {data.humanity.text}
        </p>
      </section>
      {data.convictions.length > 0 && (
        <section className="mk-card mk-col" style={{ gap: 8 }} aria-label="Det du fortfarande tror på">
          <h3 className="t-title" style={{ fontSize: 20, margin: 0 }}>
            Det du fortfarande tror på
          </h3>
          {data.convictions.map((c) => (
            <div key={c.key} className="mk-row" style={{ gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
              <span className={c.state === "brusten" ? "t-prose muted" : "t-prose"}>{c.text}</span>
              <Tag tone={STATE[c.state].tone}>{STATE[c.state].label}</Tag>
            </div>
          ))}
        </section>
      )}
      <section className="mk-card mk-col" style={{ gap: 8 }} aria-label="Det som dröjer sig kvar">
        <h3 className="t-title" style={{ fontSize: 20, margin: 0 }}>
          Det som dröjer sig kvar
        </h3>
        {data.traces.length === 0 && kvar.length === 0 && (
          <p className="t-prose-small muted" style={{ margin: 0 }}>
            Ingenting, än så länge. Det brukar inte vara så länge.
          </p>
        )}
        {data.traces.map((t, i) => (
          <p key={i} className="t-prose-small" style={{ margin: 0 }}>
            <strong>{t.person}</strong>, {ago(t.nightsAgo)}. {t.note}
          </p>
        ))}
        {kvar.map((m) => (
          <p key={m.key} className="t-prose-small" style={{ margin: 0 }}>
            <strong>{m.title}.</strong> {m.text}
          </p>
        ))}
      </section>
      {s0.length > 0 && (
        <section className="mk-card mk-col" style={{ gap: 8 }} aria-label="Från tiden innan">
          <h3 className="t-title" style={{ fontSize: 20, margin: 0 }}>
            Från tiden innan
          </h3>
          {s0.map((m) => (
            <p key={m.key} className="t-prose-small" style={{ margin: 0 }}>
              <strong>{m.title}.</strong> {m.text}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
