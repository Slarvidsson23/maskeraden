import { useCallback, useEffect, useState } from "react";
import type { Place } from "../lib/game.ts";

type Call = <T>(path: string, body?: unknown) => Promise<T | null>;

const STATUS: Record<string, string> = {
  draft: "Utkast",
  planned: "Planerat",
  active: "Aktivt",
  resolution: "Upplösning",
  epilogue: "Epilog",
  archived: "Arkiverat",
};
const NEXT: Record<string, string | null> = {
  draft: "planned",
  planned: "active",
  active: "resolution",
  resolution: null,
  epilogue: "archived",
  archived: null,
};

interface ScenarioRow {
  id: string;
  slug: string;
  title: string;
  kind: string;
  status: string;
  is_public: boolean;
  phase: number;
  chapters_run: number;
  max_chapters: number;
  end_proposal: string | null;
  scenario_clock: { key: string; label: string; value: number; steps: number; is_public: boolean }[];
}

interface Part {
  id: string;
  [k: string]: unknown;
}

interface ScenarioFull extends ScenarioRow {
  premise: string;
  question: string;
  public_summary: string;
  resolution_text: string | null;
  scenario_hook: Part[];
  scenario_clue: Part[];
  scenario_agenda: Part[];
  scenario_outcome: Part[];
  scenario_turn: Part[];
  scenario_ripple: Part[];
  scenario_contribution: {
    kind: string;
    note: string;
    character: { persona: { display_name: string; is_primary: boolean }[] };
  }[];
}

const asText = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));

/** Varför servern föreslår ett avslut, i spelledningens ord. */
export function proposalText(p: string, outcomes: Part[] = []): string {
  if (p === "max_chapters") return "maxlängden är nådd";
  if (p.startsWith("clock:")) return `klockan ${p.slice(6)} är full`;
  if (p.startsWith("outcome:")) {
    const key = p.slice(8);
    const o = outcomes.find((x) => x.key === key);
    return `en vändpunkt föreslår ”${o ? String(o.title) : key}”`;
  }
  return p;
}

/* ---------- Scenarier ---------- */

export function ScenariosTab({ call, places }: { call: Call; places: Place[] }) {
  const [list, setList] = useState<ScenarioRow[]>([]);
  const [open, setOpen] = useState<ScenarioFull | null>(null);
  const load = useCallback(() => void call<ScenarioRow[]>("scenarios").then((d) => setList(d ?? [])), [call]);
  useEffect(load, [load]);
  const reopen = async (id: string) => setOpen(await call<ScenarioFull>("scenario", { id }));
  const after = async (id: string) => {
    load();
    await reopen(id);
  };

  if (open)
    return (
      <ScenarioEditor
        s={open}
        call={call}
        places={places}
        onBack={() => setOpen(null)}
        onChanged={() => after(open.id)}
      />
    );
  return (
    <div className="mk-col" style={{ gap: 12 }}>
      <table className="staff-table">
        <thead>
          <tr>
            <th>Scenario</th>
            <th>Läge</th>
            <th>Klockor</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((s) => (
            <tr key={s.id}>
              <td>
                {s.title}
                {s.end_proposal && <span className="chip chip-amber"> Föreslås avslut</span>}
              </td>
              <td>
                {STATUS[s.status]} · fas {s.phase} · kapitel {s.chapters_run}/{s.max_chapters}
              </td>
              <td>{s.scenario_clock.map((c) => `${c.label} ${c.value}/${c.steps}`).join(", ")}</td>
              <td>
                <button className="btn btn-quiet" onClick={() => reopen(s.id)}>
                  Öppna
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        className="btn btn-quiet"
        onClick={async () => {
          const title = window.prompt("Titel på det nya scenariot");
          if (!title) return;
          const slug = title
            .toLowerCase()
            .normalize("NFD")
            .replace(/[̀-ͯ]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 60);
          const r = await call<{ id: string }>("scenario/save", {
            slug: slug.length >= 3 ? slug : `scenario-${Date.now()}`,
            title,
          });
          if (r) await after(r.id);
        }}
      >
        Nytt scenario
      </button>
    </div>
  );
}

function ScenarioEditor(props: {
  s: ScenarioFull;
  call: Call;
  places: Place[];
  onBack: () => void;
  onChanged: () => void;
}) {
  const { s, call } = props;
  const [core, setCore] = useState({
    title: s.title,
    premise: s.premise,
    question: s.question,
    publicSummary: s.public_summary,
    isPublic: s.is_public,
    kind: s.kind,
    maxChapters: s.max_chapters,
  });
  const [outcome, setOutcome] = useState("");
  const [resolution, setResolution] = useState("");
  const part = async (table: string, row: Record<string, unknown>, op: "upsert" | "delete" = "upsert") => {
    if (await call("scenario/part", { table, op, row: { ...row, scenario_id: s.id } })) props.onChanged();
  };
  const next = NEXT[s.status];
  const placeName = (id: unknown) => props.places.find((p) => p.id === id)?.name ?? "okänd plats";

  return (
    <div className="mk-col" style={{ gap: 16 }}>
      <button className="btn btn-quiet" onClick={props.onBack}>
        ← Alla scenarier
      </button>
      <div className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <h2 className="t-ui-heading">
          {s.title} · {STATUS[s.status]} · fas {s.phase}
        </h2>
        <span className="mk-row">
          {next && (
            <button
              className="btn"
              onClick={async () => {
                if (await call("scenario/status", { id: s.id, status: next })) props.onChanged();
              }}
            >
              {next === "active" ? "Starta (krokarna skickas)" : `Till ${STATUS[next]?.toLowerCase()}`}
            </button>
          )}
          {s.status === "active" && (
            <button
              className="btn btn-quiet"
              onClick={async () => {
                if (await call("scenario/phase", { id: s.id, phase: s.phase + 1 })) props.onChanged();
              }}
            >
              Nästa fas
            </button>
          )}
        </span>
      </div>
      {s.end_proposal && (
        <p className="mk-ooc">
          Servern föreslår avslut ({proposalText(s.end_proposal, s.scenario_outcome)}). Du avgör: välj en
          följd nedan.
        </p>
      )}

      <section className="mk-card mk-col">
        <div className="t-ui-label">Grunden</div>
        <input
          className="field"
          value={core.title}
          onChange={(e) => setCore({ ...core, title: e.target.value })}
          aria-label="Titel"
        />
        <textarea
          className="field"
          rows={4}
          placeholder="Premiss: vad har hänt och varför spelar det roll (bara för spelledningen)"
          value={core.premise}
          onChange={(e) => setCore({ ...core, premise: e.target.value })}
        />
        <input
          className="field"
          placeholder="Avgörande fråga"
          value={core.question}
          onChange={(e) => setCore({ ...core, question: e.target.value })}
        />
        <textarea
          className="field"
          rows={2}
          placeholder="Det spelarna ser om scenariot är offentligt"
          value={core.publicSummary}
          onChange={(e) => setCore({ ...core, publicSummary: e.target.value })}
        />
        <div className="mk-row" style={{ flexWrap: "wrap" }}>
          <select
            className="field"
            aria-label="Slag av scenario"
            value={core.kind}
            onChange={(e) => setCore({ ...core, kind: e.target.value })}
          >
            <option value="main">Huvudscenario</option>
            <option value="side">Sidoscenario</option>
            <option value="personal">Personligt</option>
            <option value="player">Spelarscenario</option>
            <option value="intro">Introduktion</option>
          </select>
          <label className="mk-row">
            <input
              type="checkbox"
              checked={core.isPublic}
              onChange={(e) => setCore({ ...core, isPublic: e.target.checked })}
            />
            Offentligt
          </label>
          <label className="mk-row">
            Högst
            <input
              className="field"
              type="number"
              min={1}
              max={12}
              value={core.maxChapters}
              onChange={(e) => setCore({ ...core, maxChapters: Number(e.target.value) })}
            />
            kapitel
          </label>
          <button
            className="btn"
            onClick={async () => {
              if (await call("scenario/save", { id: s.id, slug: s.slug, ...core })) props.onChanged();
            }}
          >
            Spara
          </button>
        </div>
      </section>

      <section className="mk-card mk-col">
        <div className="t-ui-label">Klockor</div>
        {s.scenario_clock.map((c) => (
          <div key={c.key} className="mk-row">
            <span style={{ minWidth: 180 }}>
              {c.label} {c.is_public ? "" : "(dold)"}
            </span>
            <progress max={c.steps} value={c.value} aria-label={c.label} />
            <span>
              {c.value}/{c.steps}
            </span>
            <button
              className="btn btn-quiet"
              onClick={async () =>
                (await call("scenario/clock", { id: s.id, key: c.key, by: -1 })) && props.onChanged()
              }
            >
              −
            </button>
            <button
              className="btn btn-quiet"
              onClick={async () =>
                (await call("scenario/clock", { id: s.id, key: c.key, by: 1 })) && props.onChanged()
              }
            >
              +
            </button>
          </div>
        ))}
        <button
          className="btn btn-quiet"
          onClick={() => {
            const label = window.prompt("Klockans namn, till exempel Maskeradkris");
            if (!label) return;
            const key =
              label
                .toLowerCase()
                .normalize("NFD")
                .replace(/[^a-z0-9]+/g, "_")
                .slice(0, 30) || "klocka";
            void part("scenario_clock", { key, label, steps: 6, value: 0, per_chapter: 0, is_public: false });
          }}
        >
          Ny klocka (6 steg)
        </button>
      </section>

      <PartList
        title="Krokar"
        rows={s.scenario_hook}
        describe={(h) =>
          `Fas ${h.phase} · ${h.target_kind} ${h.target_value} · ${h.from_label}: ${h.body}${h.sent_at ? " (skickad)" : ""}`
        }
        onDelete={(id) => part("scenario_hook", { id }, "delete")}
        onAdd={() => {
          const kind = window.prompt("Till vilka? all, clan, office, standing, age eller character", "all");
          if (!kind) return;
          const value =
            kind === "all"
              ? ""
              : (window.prompt("Värde (till exempel toreador, harpy, guest, fledgling)") ?? "");
          const from = window.prompt("Avsändaren som den syns", "En okänd avsändare");
          const body = window.prompt("Texten");
          if (from && body)
            void part("scenario_hook", {
              phase: s.phase,
              target_kind: kind,
              target_value: value,
              from_label: from,
              body,
            });
        }}
      />

      <PartList
        title="Ledtrådar"
        rows={s.scenario_clue}
        describe={(c) =>
          `Fas ${c.phase} · ${placeName(c.place_id)} · ${c.title}: ${c.body} · krav ${asText(c.requirement)} · hittad av ${
            (c.scenario_clue_found as unknown[] | undefined)?.length ?? 0
          }`
        }
        onDelete={(id) => part("scenario_clue", { id }, "delete")}
        onAdd={() => {
          const place = window.prompt(`Plats (slug): ${props.places.map((p) => p.slug).join(", ")}`);
          const placeId = props.places.find((p) => p.slug === place)?.id;
          const title = window.prompt("Rubrik");
          const body = window.prompt("Vad som hittas");
          const pool = window.prompt(
            "Pott, till exempel perception+investigation (tomt = inget slag)",
            "perception+investigation",
          );
          const diff = Number(window.prompt("Svårighet", "6"));
          const hint = window.prompt("Antydan som syns på platsen (tomt = ingen)", "") ?? "";
          if (!placeId || !title || !body) return;
          const requirement = pool
            ? { pool: pool.split("+").map((x) => x.trim()), difficulty: diff || 6 }
            : {};
          void part("scenario_clue", { phase: s.phase, place_id: placeId, title, body, requirement, hint });
        }}
      />

      <PartList
        title="Bifigurernas agendor"
        rows={s.scenario_agenda}
        describe={(a) =>
          `${a.actor_label}: ${a.intent} · ${a.due_at ? `förfaller ${new Date(String(a.due_at)).toLocaleString("sv-SE")}` : `efter ${a.after_nights} nätter`} · ${a.status}`
        }
        onDelete={(id) => part("scenario_agenda", { id }, "delete")}
        extra={(a) =>
          a.status !== "done" ? (
            <button
              className="btn btn-quiet"
              onClick={async () =>
                (await call("scenario/agenda", {
                  agendaId: a.id,
                  status: a.status === "prevented" ? "pending" : "prevented",
                })) && props.onChanged()
              }
            >
              {a.status === "prevented" ? "Släpp" : "Hindra"}
            </button>
          ) : null
        }
        onAdd={() => {
          const actor = window.prompt("Vem, till exempel Journalisten");
          const intent = window.prompt("Vad hen gör om ingen ingriper");
          const nights = Number(window.prompt("Efter hur många nätter", "3"));
          const news = window.prompt("Nyheten som går ut när det händer (tomt = ingen)", "");
          if (!actor || !intent) return;
          void part("scenario_agenda", {
            actor_label: actor,
            intent,
            after_nights: nights || 3,
            effects: news ? [{ type: "news", text: news }] : [],
          });
        }}
      />

      <PartList
        title="Vändpunkter"
        rows={s.scenario_turn ?? []}
        describe={(t) =>
          `${t.clock_key} ${t.direction === "down" ? "≤" : "≥"} ${t.at}: ${t.title} · ${
            t.public_text ? `”${t.public_text}”` : "dold"
          } · ${asText(t.effects)}${t.fired_at ? " (har inträffat)" : ""}`
        }
        onDelete={(id) => part("scenario_turn", { id }, "delete")}
        onAdd={() => {
          const clock = window.prompt(
            `Vilken klocka: ${s.scenario_clock.map((c) => c.key).join(", ")}`,
            s.scenario_clock[0]?.key,
          );
          const at = Number(window.prompt("Vid vilket värde", "3"));
          const down = window.confirm("Gäller den när klockan går nedåt? (Avbryt = uppåt)");
          const title = window.prompt("Vad händer, kort");
          const text = window.prompt("Text till alla spelare (tomt = dold vändpunkt)", "") ?? "";
          const propose = window.prompt(
            `Föreslå ett utfall för spelledningen (tomt = inget): ${s.scenario_outcome.map((o) => o.key).join(", ")}`,
            "",
          );
          if (!clock || !title || Number.isNaN(at)) return;
          void part("scenario_turn", {
            key:
              title
                .toLowerCase()
                .normalize("NFD")
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")
                .slice(0, 40) || `v${Date.now()}`,
            clock_key: clock,
            at,
            direction: down ? "down" : "up",
            title,
            public_text: text,
            effects: propose ? [{ type: "propose", outcome: propose }] : [],
          });
        }}
      />

      <PartList
        title="Ringar på vattnet"
        rows={s.scenario_ripple ?? []}
        describe={(r) => {
          const marks = (r.ripple_mark as { count: number }[] | undefined)?.[0]?.count ?? 0;
          return `${r.key}: ${marks} av ${r.threshold} · ${r.headline ?? "ingen nyhet"}${
            r.rumor_claim ? ` · rykte: ”${r.rumor_claim}”` : ""
          } · kvitto: ”${r.receipt}”${r.fired_at ? " (har nått staden)" : ""}`;
        }}
        onDelete={(id) => part("scenario_ripple", { id }, "delete")}
        onAdd={() => {
          const key = window.prompt("Nyckel som stories använder, till exempel kaj4.minnesstunden");
          const threshold = Number(window.prompt("Hur många rollpersoner innan staden märker det", "2"));
          const headline = window.prompt("Rubriken i tidningen (tomt = ingen nyhet)", "") || null;
          const receipt = window.prompt("Vad de som bidrog får veta");
          if (!key || !receipt) return;
          void part("scenario_ripple", { key, threshold: threshold || 2, headline, receipt });
        }}
      />

      <PartList
        title="Möjliga följder"
        rows={s.scenario_outcome}
        describe={(o) => `${o.title}: ${o.description} · ${asText(o.effects)}`}
        onDelete={(id) => part("scenario_outcome", { id }, "delete")}
        onAdd={() => {
          const title = window.prompt("Följdens namn");
          const news = window.prompt("Nyheten när det avgörs");
          if (!title) return;
          void part("scenario_outcome", {
            key:
              title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .slice(0, 30) || `f${Date.now()}`,
            title,
            description: "",
            effects: news ? [{ type: "news", text: news }] : [],
          });
        }}
      />

      {(s.status === "active" || s.status === "resolution") && (
        <section className="mk-card mk-col">
          <div className="t-ui-label">Avgörandet</div>
          <select
            className="field"
            aria-label="Följd"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
          >
            <option value="">Välj följd …</option>
            {s.scenario_outcome.map((o) => (
              <option key={o.id} value={o.id}>
                {String(o.title)}
              </option>
            ))}
          </select>
          <textarea
            className="field"
            rows={3}
            placeholder="Hur det slutade, i spelets ord. Går till alla som bidrog."
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
          />
          <button
            className="btn"
            disabled={!outcome || resolution.trim().length < 3}
            onClick={async () => {
              const r = await call<{ xp_awarded: number }>("scenario/resolve", {
                id: s.id,
                outcomeId: outcome,
                text: resolution,
              });
              if (r) {
                window.alert(`Avgjort. ${r.xp_awarded} fick XP för berättelseavslut.`);
                props.onChanged();
              }
            }}
          >
            Verkställ
          </button>
        </section>
      )}

      <section className="mk-card">
        <div className="t-ui-label">De som bidragit</div>
        {s.scenario_contribution.map((c, i) => (
          <div key={i} className="t-prose-small">
            {c.character.persona.find((p) => p.is_primary)?.display_name}: {c.kind} {c.note}
          </div>
        ))}
      </section>
    </div>
  );
}

function PartList(props: {
  title: string;
  rows: Part[];
  describe: (r: Part) => string;
  onDelete: (id: string) => void;
  onAdd: () => void;
  extra?: (r: Part) => React.ReactNode;
}) {
  return (
    <section className="mk-card mk-col">
      <div className="t-ui-label">{props.title}</div>
      {props.rows.map((r) => (
        <div key={r.id} className="mk-row" style={{ justifyContent: "space-between" }}>
          <span className="t-prose-small">{props.describe(r)}</span>
          <span className="mk-row">
            {props.extra?.(r)}
            <button className="btn btn-quiet" onClick={() => props.onDelete(r.id)}>
              Ta bort
            </button>
          </span>
        </div>
      ))}
      <button className="btn btn-quiet" onClick={props.onAdd}>
        Lägg till
      </button>
    </section>
  );
}

/* ---------- Säsonger ---------- */

interface SeasonRow {
  id: string;
  number: number;
  title: string;
  public_summary: string;
  status: "planned" | "active" | "closed";
  started_at: string | null;
  ended_at: string | null;
  epilogue: string | null;
  legacy: { outcomes?: string[]; turns?: string[]; ripples?: string[] };
}

const SEASON_STATUS = { planned: "Kommande", active: "Pågår", closed: "Avslutad" } as const;

export function SeasonsTab({ call }: { call: Call }) {
  const [seasons, setSeasons] = useState<SeasonRow[]>([]);
  const [epilogue, setEpilogue] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(() => void call<SeasonRow[]>("seasons").then((d) => setSeasons(d ?? [])), [call]);
  useEffect(load, [load]);
  const active = seasons.find((x) => x.status === "active");
  return (
    <div className="mk-col" style={{ gap: 12 }}>
      {msg && (
        <p className="t-prose-small" role="status">
          {msg}
        </p>
      )}
      {seasons.map((x) => (
        <section key={x.id} className="mk-card mk-col" aria-label={`Säsong ${x.number}`}>
          <div className="t-ui-label">
            Säsong {x.number}: {x.title} · {SEASON_STATUS[x.status]}
          </div>
          <p className="t-prose-small">{x.public_summary}</p>
          {x.epilogue && <p className="t-prose-small">Epilog: {x.epilogue}</p>}
          {x.status === "closed" && (
            <p className="t-ui-caption muted">
              Arv:{" "}
              {[...(x.legacy.outcomes ?? []), ...(x.legacy.turns ?? []), ...(x.legacy.ripples ?? [])].join(
                ", ",
              ) || "inget"}
            </p>
          )}
        </section>
      ))}
      {active && (
        <section className="mk-card mk-col">
          <div className="t-ui-label">Avsluta säsong {active.number}</div>
          <p className="t-prose-small muted">
            Scenarier som ingen avgjort får sitt förberedda utfall. Stadens läge sparas som arv, alla får
            epilogen, och nästa säsong börjar med sina huvudscenarier.
          </p>
          <textarea
            className="field"
            rows={3}
            aria-label="Epilog"
            placeholder="Epilogen, i spelets ord. Går till alla spelare."
            value={epilogue}
            onChange={(e) => setEpilogue(e.target.value)}
          />
          <button
            className="btn"
            disabled={epilogue.trim().length < 3}
            onClick={async () => {
              if (!window.confirm(`Avsluta säsong ${active.number}? Det går inte att ångra.`)) return;
              const r = await call<{ closed: number; opened: number | null; fallback: number }>(
                "season/close",
                {
                  epilogue,
                },
              );
              if (r) {
                setMsg(
                  `Säsong ${r.closed} är avslutad.${r.opened ? ` Säsong ${r.opened} har börjat.` : ""}${
                    r.fallback ? ` ${r.fallback} scenario fick sitt förberedda utfall.` : ""
                  }`,
                );
                setEpilogue("");
                load();
              }
            }}
          >
            Avsluta säsongen
          </button>
        </section>
      )}
    </div>
  );
}

/* ---------- Ämbeten ---------- */

interface OfficeRow {
  id: string;
  kind: string;
  name: string;
  piece: string;
  mandate: { holder_persona_id: string; revoked_at: string | null; persona: { display_name: string } }[];
}

export function OfficesTab({ call }: { call: Call }) {
  const [data, setData] = useState<{
    offices: OfficeRow[];
    people: { id: string; display_name: string }[];
  } | null>(null);
  const load = useCallback(() => void call<typeof data>("offices").then(setData), [call]);
  useEffect(load, [load]);
  if (!data) return <p className="muted">Hämtar…</p>;
  return (
    <table className="staff-table">
      <tbody>
        {data.offices.map((o) => {
          const holder = o.mandate.find((m) => !m.revoked_at);
          return (
            <tr key={o.id}>
              <td>
                {o.piece} {o.name}
              </td>
              <td>{holder?.persona.display_name ?? <span className="muted">ledigt</span>}</td>
              <td>
                <select
                  className="field"
                  value=""
                  aria-label={`Tillsätt ${o.name}`}
                  onChange={async (e) => {
                    const reason = window.prompt("Anledning (loggas)");
                    if (!reason) return;
                    const personaId = e.target.value === "__none" ? null : e.target.value;
                    if (await call("appoint", { officeId: o.id, personaId, reason })) load();
                  }}
                >
                  <option value="">Tillsätt …</option>
                  <option value="__none">Lämna ledigt</option>
                  {data.people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/* ---------- Moderering ---------- */

interface SanctionRow {
  id: string;
  kind: string;
  reason: string;
  until: string | null;
  created_at: string;
  account: { signum: string };
}

export function ModerationTab({ call }: { call: Call }) {
  const [list, setList] = useState<SanctionRow[]>([]);
  const [f, setF] = useState({ signum: "", kind: "warning", reason: "", days: 3 });
  const load = useCallback(() => void call<SanctionRow[]>("sanctions").then((d) => setList(d ?? [])), [call]);
  useEffect(load, [load]);
  const KIND: Record<string, string> = {
    warning: "Varning",
    suspension: "Avstängning",
    ban: "Permanent avstängning",
  };
  return (
    <div className="mk-col" style={{ gap: 12 }}>
      <p className="t-prose-small muted">
        Moderering gäller verkliga spelare och sker alltid genom plattformens roller, aldrig genom ämbeten i
        fiktionen.
      </p>
      <div className="mk-card mk-col">
        <div className="mk-row" style={{ flexWrap: "wrap" }}>
          <input
            className="field"
            placeholder="Signum"
            value={f.signum}
            onChange={(e) => setF({ ...f, signum: e.target.value })}
          />
          <select
            className="field"
            aria-label="Sanktion"
            value={f.kind}
            onChange={(e) => setF({ ...f, kind: e.target.value })}
          >
            {Object.entries(KIND).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {f.kind === "suspension" && (
            <label className="mk-row">
              <input
                className="field"
                type="number"
                min={1}
                max={90}
                value={f.days}
                onChange={(e) => setF({ ...f, days: Number(e.target.value) })}
              />
              dygn
            </label>
          )}
        </div>
        <textarea
          className="field"
          rows={2}
          placeholder="Anledning (visas för spelaren)"
          value={f.reason}
          onChange={(e) => setF({ ...f, reason: e.target.value })}
        />
        <button
          className="btn"
          disabled={!f.signum || f.reason.trim().length < 3}
          onClick={async () => {
            if (await call("sanction", f)) {
              setF({ ...f, reason: "" });
              load();
            }
          }}
        >
          Utfärda
        </button>
      </div>
      <table className="staff-table">
        <tbody>
          {list.map((s) => (
            <tr key={s.id}>
              <td>{s.account.signum}</td>
              <td>
                {KIND[s.kind]}
                {s.until && ` till ${new Date(s.until).toLocaleString("sv-SE")}`}
              </td>
              <td>{s.reason}</td>
              <td>
                <button
                  className="btn btn-quiet"
                  onClick={async () => {
                    const reason = window.prompt("Varför hävs den?");
                    if (reason && (await call("sanction/lift", { id: s.id, reason }))) load();
                  }}
                >
                  Häv
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Provspel ---------- */

/** Spelledningens provspel: spola fram de egna rollpersonerna till nästa natt. Loggas. */
export function TestTab({ call }: { call: Call }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <section className="mk-card mk-col" style={{ maxWidth: 640 }}>
      <h2 className="t-ui-heading" style={{ margin: 0 }}>
        Spola fram till nästa natt
      </h2>
      <p className="t-prose-small">
        För att prova tråden och andra stories utan att vänta till kl. 06.00. Dina egna rollpersoner får
        nattens sex timmar tillbaka, och följder som väntar på dem inträffar direkt. Ingen annans rollperson
        påverkas. Det loggas att du gjorde det.
      </p>
      {msg && (
        <p className="t-prose-small" role="status">
          {msg}
        </p>
      )}
      <button
        className="btn"
        onClick={async () => {
          const r = await call<{ characters: number; consequences: number }>("test/next-night");
          if (r)
            setMsg(
              `Klart. ${r.characters} ${r.characters === 1 ? "rollperson" : "rollpersoner"} fick nya timmar, och ${r.consequences} ${
                r.consequences === 1 ? "följd" : "följder"
              } inträffade.`,
            );
        }}
      >
        Spola fram mina rollpersoner
      </button>
    </section>
  );
}

/* ---------- Berättelser ---------- */

interface StoryRow {
  id: string;
  title: string;
  area: string;
  hours: number;
  thread: { title: string; step: number } | null;
  scenario: string | null;
  requires: string[];
  nodes: string[];
  problems: string[];
}

interface Preview {
  profile: string;
  available: boolean;
  view: {
    text: string;
    choices: {
      id: string;
      label: string;
      available: boolean;
      chance: string | null;
      roll: boolean;
      locked: string | null;
    }[];
  } | null;
  variants: { when: string[]; text: string }[];
  choices: {
    id: string;
    label: string;
    requires: string[];
    themes: string[];
    roll: string | null;
    outcomes: { kind: string; next: string; text: string | null; effects: string[] }[];
  }[];
  profiles: { id: string; label: string }[];
}

/** Så ser ett läge ut för olika sorters roller. Påhittade profiler; ingen riktig rollperson läses. */
export function StoriesTab({ call }: { call: Call }) {
  const [list, setList] = useState<StoryRow[]>([]);
  const [story, setStory] = useState<StoryRow | null>(null);
  const [node, setNode] = useState("");
  const [profile, setProfile] = useState("ny");
  const [flags, setFlags] = useState("");
  const [knowledge, setKnowledge] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  useEffect(() => void call<StoryRow[]>("stories").then((d) => setList(d ?? [])), [call]);
  useEffect(() => {
    if (!story) return;
    void call<Preview>("stories/preview", {
      storyId: story.id,
      nodeId: node,
      profile,
      flags,
      knowledge,
    }).then((d) => setPreview(d));
  }, [call, story, node, profile, flags, knowledge]);

  if (!story)
    return (
      <table className="staff-table">
        <thead>
          <tr>
            <th>Story</th>
            <th>Tråd</th>
            <th>Krav</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((s) => (
            <tr key={s.id}>
              <td>
                {s.title}
                {s.problems.length > 0 && <span className="chip chip-blood"> {s.problems.length} fel</span>}
              </td>
              <td>{s.thread ? `${s.thread.title}, del ${s.thread.step}` : (s.scenario ?? "")}</td>
              <td className="t-ui-caption">{s.requires.join(", ")}</td>
              <td>
                <button
                  className="btn btn-quiet"
                  onClick={() => {
                    setStory(s);
                    setNode(s.nodes[0] ?? "");
                  }}
                >
                  Förhandsgranska
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );

  return (
    <div className="mk-col" style={{ gap: 12, maxWidth: 820 }}>
      <button className="btn btn-quiet" onClick={() => setStory(null)}>
        ← Alla stories
      </button>
      <h2 className="t-ui-heading" style={{ margin: 0 }}>
        {story.title}
      </h2>
      <div className="mk-row" style={{ flexWrap: "wrap", gap: 8 }}>
        <select className="field" aria-label="Läge" value={node} onChange={(e) => setNode(e.target.value)}>
          {story.nodes.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <select
          className="field"
          aria-label="Profil"
          value={profile}
          onChange={(e) => setProfile(e.target.value)}
        >
          {(preview?.profiles ?? [{ id: "ny", label: "Ny Brujah utan Disciplines" }]).map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <input
          className="field"
          aria-label="Flaggor"
          placeholder="Flaggor, till exempel fn.1, fn.drack"
          value={flags}
          onChange={(e) => setFlags(e.target.value)}
        />
        <input
          className="field"
          aria-label="Kunskap"
          placeholder="Kunskap, till exempel kaj4.viktors-vittnesmal"
          value={knowledge}
          onChange={(e) => setKnowledge(e.target.value)}
        />
      </div>
      {story.problems.length > 0 && (
        <ul className="t-blood">
          {story.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      {preview && (
        <>
          <section className="mk-card mk-col" aria-label="Så ser spelaren det">
            <div className="t-ui-caption muted">
              {preview.profile} · {preview.available ? "erbjuds" : "erbjuds inte med de här villkoren"}
            </div>
            <p className="t-prose">{preview.view?.text}</p>
            <ul className="t-prose-small">
              {preview.view?.choices.map((c) => (
                <li key={c.id}>
                  {c.label}{" "}
                  <span className="t-ui-caption muted">
                    {c.available
                      ? c.roll
                        ? `· slag, ${c.chance} chanser`
                        : "· inget slag"
                      : `· låst: ${c.locked}`}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          {preview.variants.length > 0 && (
            <section className="mk-card mk-col" aria-label="Andra versioner av läget">
              <div className="t-ui-label">Andra versioner av läget</div>
              {preview.variants.map((v, i) => (
                <p key={i} className="t-prose-small">
                  <span className="t-ui-caption muted">När {v.when.join(" och ")}: </span>
                  {v.text}
                </p>
              ))}
            </section>
          )}
          <section className="mk-card mk-col" aria-label="Alla val och utfall">
            <div className="t-ui-label">Alla val och utfall</div>
            {preview.choices.map((c) => (
              <div key={c.id} className="t-prose-small">
                <b>{c.label}</b>
                <span className="t-ui-caption muted">
                  {c.requires.length > 0 && ` · kräver ${c.requires.join(", ")}`}
                  {c.themes.length > 0 && ` · teman ${c.themes.join(", ")}`}
                  {c.roll && ` · ${c.roll}`}
                </span>
                <ul>
                  {c.outcomes.map((o) => (
                    <li key={o.kind}>
                      {o.kind} → {o.next}
                      {o.text && `: ${o.text}`}
                      {o.effects.length > 0 && (
                        <span className="t-ui-caption muted"> [{o.effects.join(", ")}]</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
