import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { StoryListItem, StoryView } from "../lib/city.ts";

const CHANCE_CLASS: Record<string, string> = {
  goda: "chip-brass",
  jämna: "chip-amber",
  dåliga: "chip-blood",
};
const RESULT_TEXT: Record<string, string> = {
  success: "Det lyckas.",
  failure: "Det misslyckas.",
  botch: "Det går riktigt illa.",
};

/** Stories i staden och den som pågår. Följderna blir verkliga: blod, spår, Exponering och rykten. */
export function StoriesPanel(props: {
  client: SupabaseClient;
  characterId: string;
  stories: StoryListItem[] | null;
  current: StoryView | null;
  setCurrent: (v: StoryView | null) => void;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [echo, setEcho] = useState<string | null>(null);

  async function start(id: string) {
    setBusy(true);
    setError(null);
    setEcho(null);
    const r = await callFn<{ current: StoryView }>(
      props.client,
      "stories/start",
      { storyId: id },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (r.ok) {
      props.setCurrent(r.data.current);
      props.onDone();
    } else setError(r.error.detail);
  }

  async function pick(choiceId: string) {
    if (!props.current) return;
    setBusy(true);
    setError(null);
    const r = await callFn<{
      roll: { dice: number[]; result: string } | null;
      text: string | null;
      done: boolean;
      current: StoryView | null;
    }>(
      props.client,
      "stories/choose",
      { runId: props.current.runId, choiceId },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) {
      setError(r.error.detail);
      return;
    }
    const roll = r.data.roll
      ? `${r.data.roll.dice.join(" ")} · ${RESULT_TEXT[r.data.roll.result] ?? ""}`
      : null;
    setEcho([roll, r.data.text].filter(Boolean).join(" ") || null);
    props.setCurrent(r.data.current);
    props.onDone();
  }

  async function leave() {
    if (!props.current) return;
    setBusy(true);
    setError(null);
    const r = await callFn(
      props.client,
      "stories/leave",
      { runId: props.current.runId },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) {
      setError(r.error.detail);
      return;
    }
    setEcho("Du går därifrån. Timmarna du lade är borta, men inget annat har hänt.");
    props.setCurrent(null);
    props.onDone();
  }

  const c = props.current;
  return (
    <section style={{ marginTop: 40 }}>
      <h2 className="t-display-l" style={{ fontSize: 28, margin: 0 }}>
        I staden i natt
      </h2>
      {error && (
        <p role="alert" className="t-blood">
          {error}
        </p>
      )}
      {echo && (
        <p className="t-prose" role="status">
          {echo}
        </p>
      )}
      {c ? (
        <article className="mk-card" style={{ marginTop: 12 }}>
          <div className="overline">{c.title}</div>
          <p className="t-prose">{c.text}</p>
          <div className="mk-col" style={{ gap: 8 }}>
            {c.choices.map((ch) => (
              <button
                key={ch.id}
                className="btn btn-quiet"
                style={{ justifyContent: "space-between", textAlign: "left" }}
                disabled={busy || !ch.available}
                title={ch.available ? undefined : "Det kräver något du inte har."}
                onClick={() => pick(ch.id)}
              >
                <span>{ch.label}</span>
                {ch.chance && <span className={`chip ${CHANCE_CLASS[ch.chance]}`}>{ch.chance} chanser</span>}
              </button>
            ))}
            <button className="btn btn-quiet" disabled={busy} onClick={leave}>
              Gå därifrån
            </button>
          </div>
        </article>
      ) : (
        <div className="card-grid" style={{ marginTop: 12 }}>
          {props.stories === null && <p className="muted">Hämtar…</p>}
          {props.stories?.map((s) => (
            <div key={s.id} className="mk-card mk-col">
              <div className="t-ui-caption muted">
                {s.area} · {s.hours} {s.hours === 1 ? "timme" : "timmar"}
              </div>
              <div className="t-title" style={{ fontSize: 20 }}>
                {s.title}
              </div>
              <p className="t-prose-small">{s.teaser}</p>
              {s.status === "open" ? (
                <button className="btn" disabled={busy} onClick={() => start(s.id)}>
                  Gå dit
                </button>
              ) : (
                <span className="t-ui-caption muted">
                  {s.status === "resting" ? "Du har redan varit där." : "Pågår."}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
