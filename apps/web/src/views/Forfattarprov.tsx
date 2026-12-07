import { useEffect, useMemo, useRef, useState } from "react";

type Call = <T>(path: string, body?: unknown) => Promise<T | null>;

interface ChoiceView {
  id: string;
  label: string;
  available: boolean;
  chance: string | null;
  locked: string | null;
  sin: string | null;
}
interface Step {
  node: string;
  text: string;
  choices: ChoiceView[];
  picked: string | null;
  label: string | null;
  outcome: string | null;
  dice: number[] | null;
  result: string | null;
  role: string[];
  npcs: string[];
  city: string[];
}
interface Run {
  roles: { id: string; label: string; tests: string }[];
  role: string;
  available: boolean;
  steps: Step[];
  ended: boolean;
  flags: Record<string, boolean>;
  npc: Record<string, { attitude: number; marks: string[] }>;
  warnings: Warning[];
}
interface Warning {
  kind: "promise" | "memory" | "dead_end" | "sin" | "unreached";
  story: string;
  text: string;
}

const KIND: Record<Warning["kind"], string> = {
  promise: "Löfte som aldrig följs upp",
  memory: "Minne som inget möte läser",
  dead_end: "Slut utan väg vidare",
  sin: "Synd utan förvarning",
  unreached: "Gren som ingen provroll når",
};

/** Det som skiljer två förlopp åt i slutet: flaggor och vad bifigurerna minns. */
function diff(a: Run, b: Run): string[] {
  const out: string[] = [];
  const keys = new Set([...Object.keys(a.flags), ...Object.keys(b.flags)]);
  for (const k of keys)
    if (a.flags[k] !== b.flags[k]) out.push(`Flagga ${k}: ${a.flags[k] ?? "–"} → ${b.flags[k] ?? "–"}`);
  const npcs = new Set([...Object.keys(a.npc), ...Object.keys(b.npc)]);
  for (const n of npcs) {
    const x = a.npc[n];
    const y = b.npc[n];
    if ((x?.attitude ?? 0) !== (y?.attitude ?? 0))
      out.push(`${n}: inställning ${x?.attitude ?? 0} → ${y?.attitude ?? 0}`);
    const added = (y?.marks ?? []).filter((m) => !(x?.marks ?? []).includes(m));
    const gone = (x?.marks ?? []).filter((m) => !(y?.marks ?? []).includes(m));
    if (added.length) out.push(`${n} minns nu: ${added.join(", ")}`);
    if (gone.length) out.push(`${n} minns inte längre: ${gone.join(", ")}`);
  }
  if (a.ended !== b.ended)
    out.push(b.ended ? "Förloppet når nu ett slut" : "Förloppet når inte längre ett slut");
  return out;
}

/**
 * Författarens provspel: spela en berättelse med en av fyra provroller, byt ett val och se vad som blir annorlunda,
 * ur tre perspektiv. Ingenting skrivs: spelservern kör regelmotorn mot en kopia och ett låtsat stadsläge.
 */
export function PlaytestTab({ call }: { call: Call }) {
  const [stories, setStories] = useState<{ id: string; title: string }[]>([]);
  const [storyId, setStoryId] = useState("");
  const [role, setRole] = useState("hungrig");
  const [picks, setPicks] = useState<Record<number, string>>({});
  const [seed, setSeed] = useState(1);
  const [run, setRun] = useState<Run | null>(null);
  const [prev, setPrev] = useState<Run | null>(null);
  const [all, setAll] = useState<Warning[] | null>(null);
  const last = useRef<{ key: string; run: Run } | null>(null);

  useEffect(() => {
    void call<{ id: string; title: string }[]>("stories").then((d) => {
      setStories(d ?? []);
      if (d?.[0]) setStoryId(d[0].id);
    });
  }, [call]);
  useEffect(() => {
    if (!storyId) return;
    void call<Run>("playtest", { storyId, role, picks, seed }).then((d) => {
      // Jämför med förra förloppet för samma berättelse och provroll: det är där ett bytt val syns.
      const key = `${storyId}:${role}:${seed}`;
      setPrev(last.current?.key === key ? last.current.run : null);
      last.current = d ? { key, run: d } : null;
      setRun(d);
    });
  }, [call, storyId, role, picks, seed]);
  const changes = useMemo(() => (run && prev ? diff(prev, run) : []), [run, prev]);

  const pick = (i: number, id: string) => {
    // Ett nytt val i ett steg gäller därifrån: de senare stegen väljer rollen själv igen.
    const next: Record<number, string> = {};
    for (const [k, v] of Object.entries(picks)) if (Number(k) < i) next[Number(k)] = v;
    next[i] = id;
    setPicks(next);
  };

  return (
    <div className="mk-col" style={{ gap: 16 }}>
      <p className="t-prose-small muted" style={{ maxWidth: 760, margin: 0 }}>
        Spela en berättelse från början till slut med en provroll. Klicka på ett annat val i ett steg för att
        se vad som blir annorlunda. Varje steg visas ur tre perspektiv: rollen, bifigurerna och staden. Inget
        skrivs till databasen.
      </p>
      <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
        <select
          className="field"
          aria-label="Berättelse"
          value={storyId}
          onChange={(e) => {
            setStoryId(e.target.value);
            setPicks({});
            setPrev(null);
          }}
        >
          {stories.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
        <label className="mk-row" style={{ gap: 4 }}>
          <span className="t-ui-label">Frö</span>
          <input
            className="field"
            type="number"
            min={1}
            max={9999}
            value={seed}
            style={{ width: 90 }}
            onChange={(e) => setSeed(Math.max(1, Number(e.target.value) || 1))}
          />
        </label>
        <button className="btn btn-quiet" onClick={() => setPicks({})}>
          Börja om
        </button>
      </div>
      {run && (
        <div className="tags" role="group" aria-label="Provroll">
          {run.roles.map((r) => (
            <button
              key={r.id}
              className={`btn btn-quiet filter-chip${role === r.id ? " on" : ""}`}
              aria-pressed={role === r.id}
              title={r.tests}
              onClick={() => {
                setRole(r.id);
                setPicks({});
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
      {run && (
        <p className="t-ui-caption" style={{ margin: 0 }}>
          {run.roles.find((r) => r.id === role)?.tests}{" "}
          {!run.available && (
            <span className="t-amber">Berättelsen erbjuds inte den här rollen; förloppet visas ändå.</span>
          )}
        </p>
      )}
      {changes.length > 0 && (
        <div className="mk-card outcome outcome-took" role="status">
          <span className="overline">Det här blev annorlunda</span>
          <ul className="result-notes">
            {changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}
      {run?.steps.map((s, i) => (
        <article key={i} className="mk-card mk-col" style={{ gap: 8 }}>
          <div className="overline">
            Steg {i + 1} · {s.node}
          </div>
          <p className="t-prose-small" style={{ margin: 0 }}>
            {s.text}
          </p>
          <div className="mk-row" style={{ gap: 6, flexWrap: "wrap" }}>
            {s.choices.map((c) => (
              <button
                key={c.id}
                className={`chip${c.id === s.picked ? " chip-brass" : ""}`}
                disabled={!c.available}
                title={c.locked ?? c.sin ?? c.chance ?? ""}
                onClick={() => pick(i, c.id)}
              >
                {c.label}
                {c.sin ? " ⚠" : ""}
              </button>
            ))}
          </div>
          {s.outcome && (
            <p className="t-prose-small" style={{ margin: 0 }}>
              {s.dice && (
                <span className="t-mono muted">
                  {s.dice.join(" ")} · {s.result} ·{" "}
                </span>
              )}
              {s.outcome}
            </p>
          )}
          <div className="playtest-views">
            <div>
              <div className="t-ui-label">Rollen</div>
              {s.role.length ? (
                s.role.map((x) => (
                  <div key={x} className="t-ui-caption">
                    {x}
                  </div>
                ))
              ) : (
                <div className="t-ui-caption muted">Inget nytt.</div>
              )}
            </div>
            <div>
              <div className="t-ui-label">Bifigurerna</div>
              {s.npcs.length ? (
                s.npcs.map((x) => (
                  <div key={x} className="t-ui-caption">
                    {x}
                  </div>
                ))
              ) : (
                <div className="t-ui-caption muted">Ingen märker något.</div>
              )}
            </div>
            <div>
              <div className="t-ui-label">Staden</div>
              {s.city.length ? (
                s.city.map((x) => (
                  <div key={x} className="t-ui-caption">
                    {x}
                  </div>
                ))
              ) : (
                <div className="t-ui-caption muted">Inget beslutas.</div>
              )}
            </div>
          </div>
        </article>
      ))}
      {run && (
        <p className="t-ui-caption muted" style={{ margin: 0 }}>
          {run.ended ? "Förloppet når ett slut." : "Förloppet når inget slut med de här valen."}
        </p>
      )}
      {run && run.warnings.length > 0 && (
        <section className="mk-col" style={{ gap: 4 }}>
          <h3 className="t-ui-heading">Varningar för den här berättelsen</h3>
          {run.warnings.map((w, i) => (
            <div key={i} className="t-ui-caption">
              <b>{KIND[w.kind]}:</b> {w.text}
            </div>
          ))}
        </section>
      )}
      <section className="mk-col" style={{ gap: 4 }}>
        <h3 className="t-ui-heading">Alla berättelser</h3>
        {all === null ? (
          <div>
            <button
              className="btn btn-quiet"
              onClick={() => void call<Warning[]>("warnings").then((d) => setAll(d ?? []))}
            >
              Visa varningarna för alla berättelser
            </button>
          </div>
        ) : (
          (Object.keys(KIND) as Warning["kind"][]).map((k) => {
            const list = all.filter((w) => w.kind === k);
            return (
              <details key={k}>
                <summary className="t-ui-label">
                  {KIND[k]} ({list.length})
                </summary>
                {list.map((w, i) => (
                  <div key={i} className="t-ui-caption">
                    {w.story}: {w.text}
                  </div>
                ))}
              </details>
            );
          })
        )}
      </section>
    </div>
  );
}
