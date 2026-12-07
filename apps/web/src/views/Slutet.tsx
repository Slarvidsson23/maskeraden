import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { callFn } from "../lib/api.ts";

/** Slutet som spelservern ser det: omdöme och sanning, redovisningen och arkivet. */
export interface Reckoning {
  title: string;
  score: string;
  verdict: string;
  truth: string;
  sections: { n: number; heading: string; lines: string[] }[];
  endings: string[];
}
export interface ArchiveEntry {
  key: string;
  group: string;
  title: string | null;
  line: string | null;
}

export function useEnding(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [state, setState] = useState<{ ending: Reckoning | null; archive: ArchiveEntry[] } | null>(null);
  useEffect(() => {
    if (!client || !characterId) return;
    void callFn<{ ending: Reckoning | null; archive: ArchiveEntry[] }>(
      client,
      "stories/ending",
      {},
      { characterId },
    ).then((r) => setState(r.ok ? r.data : null));
  }, [client, characterId, refresh]);
  return state;
}

/** Slutet: hovets omdöme bredvid sanningen, och redovisningen i samma ordning varje gång. */
export function EndingCard(props: { ending: Reckoning | null }) {
  const e = props.ending;
  if (!e) return null;
  return (
    <article
      className="mk-card ending-card"
      aria-labelledby="ending-title"
      style={{ maxWidth: 640, marginTop: 16 }}
    >
      <div className="overline">Slutet · {e.score} utfall</div>
      <h2 id="ending-title" className="t-title" style={{ fontSize: 24, margin: "4px 0 8px" }}>
        {e.title}
      </h2>
      <div className="ending-verdict">
        <div>
          <div className="t-ui-caption muted">Hovets omdöme</div>
          <p className="t-prose" style={{ margin: "2px 0 0" }}>
            {e.verdict}
          </p>
        </div>
        <div>
          <div className="t-ui-caption muted">Sanningen</div>
          <p className="t-prose" style={{ margin: "2px 0 0" }}>
            {e.truth}
          </p>
        </div>
      </div>
      <ol className="ending-sections">
        {e.sections.map((s) => (
          <li key={s.n}>
            <span className="t-ui-label">{s.heading}</span>
            {s.lines.map((l) => (
              <p key={l} className="t-prose-small" style={{ margin: "2px 0" }}>
                {l}
              </p>
            ))}
          </li>
        ))}
      </ol>
    </article>
  );
}

/** Arkivet: utfallen i grupper. Det spelaren inte har nått står utan titel. */
export function ArchiveSection(props: { archive: ArchiveEntry[] }) {
  const groups = [...new Set(props.archive.map((a) => a.group))];
  const reached = props.archive.filter((a) => a.title).length;
  if (reached === 0) return null;
  return (
    <section aria-labelledby="arkivet" style={{ maxWidth: 640, marginTop: 24 }}>
      <h2 id="arkivet" className="overline">
        Arkivet · {reached} av {props.archive.length} utfall
      </h2>
      {groups.map((g) => (
        <div key={g} className="archive-group">
          <div className="t-ui-label">{g}</div>
          <ul className="archive-list">
            {props.archive
              .filter((a) => a.group === g)
              .map((a) => (
                <li key={a.key} className={a.title ? "reached" : "unreached"} title={a.line ?? undefined}>
                  {a.title ?? "Ett utfall du inte har nått"}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
