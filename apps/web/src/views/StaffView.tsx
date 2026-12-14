import { meritInfo } from "@maskeraden/rules-engine";
import { StatistikTab } from "./Statistik.tsx";
import { UtvarderingTab } from "./Utvardering.tsx";
import {
  ModerationTab,
  OfficesTab,
  proposalText,
  ScenariosTab,
  SeasonsTab,
  StoriesTab,
  TestTab,
} from "./StaffPilot.tsx";
import { playableClans } from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { callFn } from "../lib/api.ts";
import type { Place } from "../lib/game.ts";
import { render, type Observation } from "../lib/templates.ts";
import { PlaytestTab } from "./Forfattarprov.tsx";

type Tab =
  | "eval"
  | "queue"
  | "scenarios"
  | "seasons"
  | "stories"
  | "npcs"
  | "scenes"
  | "offices"
  | "edicts"
  | "areas"
  | "moderation"
  | "test"
  | "playtest"
  | "stats";
/**
 * Flikarna i grupper (14 december): förut stod tretton flikar i en rad. Utvärderingen först, sedan det som hör till
 * en stad i drift, innehållet och modereringen.
 */
const TAB_GROUPS: { label: string; tabs: [Tab, string][] }[] = [
  {
    label: "Utvärdera",
    tabs: [
      ["eval", "Utvärdering"],
      ["stats", "Statistik"],
      ["test", "Provspel"],
      ["playtest", "Författarens provspel"],
    ],
  },
  {
    label: "Staden i drift",
    tabs: [
      ["queue", "Bedömningskö"],
      ["scenarios", "Scenarier"],
      ["seasons", "Säsonger"],
      ["npcs", "Bifigurer"],
      ["scenes", "Scener och insyn"],
      ["offices", "Ämbeten"],
      ["edicts", "Påbud"],
      ["areas", "Områden"],
    ],
  },
  { label: "Innehåll", tabs: [["stories", "Berättelser"]] },
  { label: "Trygghet", tabs: [["moderation", "Moderering"]] },
];

interface Queue {
  merits: { character_id: string; name: string; id: string; kind: "merit" | "flaw" }[];
  scenarios?: { id: string; title: string; proposal: string }[];
  contests?: { id: string; subject: string; issuer: string; label: string; event: string; reason: string }[];
  boons?: {
    id: string;
    creditor: string;
    debtor: string;
    level: string;
    terms: string;
    request: string;
    response: string;
  }[];
  presentations: {
    id: string;
    name: string;
    short_desc: string;
    claim: { text?: string };
    created_at: string;
  }[];
  humanity: { id: string; name: string; view: Record<string, unknown>; created_at: string }[];
  traces: {
    id: string;
    kind: string;
    severity: number;
    payload: Record<string, unknown>;
    created_at: string;
  }[];
  reports: {
    id: string;
    reason: string;
    template: string;
    params: Record<string, unknown>;
    reporter: string;
    created_at: string;
  }[];
}

interface Npc {
  id: string;
  true_clan: string;
  persona: { id: string; display_name: string; short_desc: string }[];
  scene_participant: { scene_id: string; left_at: string | null; hidden_level: number }[];
}

const TRACE_LABEL: Record<string, string> = {
  poaching: "Tjuvjakt",
  witness: "Vittne",
  recording: "Inspelning",
  vessel_harmed: "Skadat byte",
  vessel_dead: "Dött byte",
  elysium_peace_breach: "Brott mot Elysiums frid",
};

const when = (t: string) => new Date(t).toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" });

/** Spelledarens verktyg. Ligger utanför fiktionen. Allt som görs här loggas. */
export function StaffView(props: { client: SupabaseClient; places: Place[] }) {
  const [tab, setTab] = useState<Tab>("eval");
  const [error, setError] = useState<string | null>(null);
  const call = useCallback(
    async <T,>(path: string, body: unknown = {}) => {
      const r = await callFn<T>(props.client, `staff/${path}`, body);
      if (!r.ok) {
        setError(r.error.detail);
        return null;
      }
      setError(null);
      return r.data;
    },
    [props.client],
  );

  return (
    <section className="staff">
      <div className="mk-ooc staff-head">
        <span className="chip">OOC</span>
        <span className="overline" style={{ color: "var(--ooc-ink)" }}>
          Spelledningen
        </span>
        <span className="muted">Spelledarens verktyg. Insyn och ingrepp loggas.</span>
      </div>
      <nav className="staff-grupper" aria-label="Spelledningens verktyg">
        {TAB_GROUPS.map((g) => (
          <div key={g.label} className="staff-grupp">
            <span className="t-ui-caption staff-grupp-namn">{g.label}</span>
            <div className="mk-row staff-tabs" role="tablist" aria-label={g.label}>
              {g.tabs.map(([t, l]) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  className={`mode${tab === t ? " on" : ""}`}
                  onClick={() => setTab(t)}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>{" "}
      {error && (
        <p role="alert" className="t-blood">
          {error}
        </p>
      )}
      {tab === "eval" && <UtvarderingTab client={props.client} />}
      {tab === "queue" && <QueueTab call={call} />}
      {tab === "npcs" && (
        <>
          <NpcTab call={call} places={props.places} />
          <NpcMemory call={call} />
        </>
      )}
      {tab === "scenes" && <ScenesTab call={call} />}
      {tab === "edicts" && <EdictTab call={call} />}
      {tab === "areas" && <AreasTab call={call} />}
      {tab === "scenarios" && <ScenariosTab call={call} places={props.places} />}
      {tab === "seasons" && <SeasonsTab call={call} />}
      {tab === "offices" && <OfficesTab call={call} />}
      {tab === "moderation" && <ModerationTab call={call} />}
      {tab === "test" && <TestTab call={call} />}
      {tab === "stories" && <StoriesTab call={call} />}
      {tab === "playtest" && <PlaytestTab call={call} />}
      {tab === "stats" && <StatistikTab client={props.client} />}
    </section>
  );
}

type Call = <T>(path: string, body?: unknown) => Promise<T | null>;

function QueueTab({ call }: { call: Call }) {
  const [q, setQ] = useState<Queue | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const load = useCallback(() => void call<Queue>("queue").then(setQ), [call]);
  useEffect(load, [load]);
  const resolve = async (kind: string, refId: string, dismiss = false) => {
    if (
      (await call("resolve", {
        kind,
        refId,
        note: notes[refId] || (dismiss ? "Avfärdad" : "Hanterad"),
        dismiss,
      })) !== null
    )
      load();
  };
  const decide = async (caseId: string, decision: string) => {
    if ((await call("decide", { caseId, decision, note: notes[caseId] ?? "" })) !== null) load();
  };
  if (!q) return <p className="muted">Hämtar…</p>;
  const empty =
    !(q.merits ?? []).length &&
    !q.presentations.length &&
    !q.humanity.length &&
    !q.traces.length &&
    !q.reports.length;
  const note = (id: string) => (
    <input
      className="field"
      placeholder="Anteckning"
      value={notes[id] ?? ""}
      onChange={(e) => setNotes((n) => ({ ...n, [id]: e.target.value }))}
    />
  );
  return (
    <div className="mk-col" style={{ gap: 20 }}>
      {empty && <p className="t-prose muted">Kön är tom.</p>}
      {(q.scenarios ?? []).length > 0 && (
        <div>
          <h2 className="t-ui-heading">Scenarier som föreslås avslutas</h2>
          {q.scenarios!.map((sc) => (
            <div key={sc.id} className="mk-ooc staff-item">
              {sc.title}: {proposalText(sc.proposal)}. Avgör under Scenarier.
            </div>
          ))}
        </div>
      )}
      {(q.contests ?? []).length > 0 && (
        <div>
          <h2 className="t-ui-heading">Bestridda statusmarkörer</h2>
          {q.contests!.map((m) => (
            <div key={m.id} className="mk-ooc staff-item">
              <p style={{ margin: "4px 0" }}>
                {m.issuer} kallade {m.subject} {m.label.toLowerCase()}: {m.event}
              </p>
              <p className="t-prose-small">Bestridd: ”{m.reason}”</p>
              <div className="mk-row">
                {note(m.id)}
                <button
                  className="btn"
                  onClick={async () =>
                    (await call("marker/decide", {
                      markerId: m.id,
                      uphold: true,
                      reason: notes[m.id] ?? "",
                    })) !== null && load()
                  }
                >
                  Står fast
                </button>
                <button
                  className="btn btn-quiet"
                  onClick={async () =>
                    (await call("marker/decide", {
                      markerId: m.id,
                      uphold: false,
                      reason: notes[m.id] ?? "",
                    })) !== null && load()
                  }
                >
                  Stryk
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {(q.boons ?? []).length > 0 && (
        <div>
          <h2 className="t-ui-heading">Utestående tjänsteskulder</h2>
          {q.boons!.map((bn) => (
            <div key={bn.id} className="mk-ooc staff-item">
              <p style={{ margin: "4px 0" }}>
                {bn.debtor} är skyldig {bn.creditor} ({bn.level}): {bn.terms}
              </p>
              {bn.request && <p className="t-prose-small">Begäran: ”{bn.request}”</p>}
              {bn.response && <p className="t-prose-small">Svar: ”{bn.response}”</p>}
              <div className="mk-row" style={{ flexWrap: "wrap" }}>
                {note(bn.id)}
                {(
                  [
                    ["paid", "Betald"],
                    ["settled", "Förlikt"],
                    ["forgiven", "Efterskänkt"],
                    ["broken", "Bruten"],
                  ] as const
                ).map(([st, l]) => (
                  <button
                    key={st}
                    className="btn btn-quiet"
                    onClick={async () =>
                      (await call("boon/decide", {
                        boonId: bn.id,
                        status: st,
                        reason: notes[bn.id] ?? "",
                      })) !== null && load()
                    }
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {(q.merits ?? []).length > 0 && (
        <div>
          <h2 className="t-ui-heading">Merits och Flaws</h2>
          {q.merits.map((m) => {
            const info = meritInfo(m.id);
            const key = `${m.character_id}:${m.id}`;
            const decideMerit = async (approved: boolean) => {
              if (
                (await call("merit", {
                  characterId: m.character_id,
                  id: m.id,
                  approved,
                  reason: notes[key] ?? "",
                })) !== null
              )
                load();
            };
            return (
              <div key={key} className="mk-ooc staff-item">
                <div className="t-ui-caption muted">
                  {m.name} · {m.kind === "merit" ? "Merit" : "Flaw"}
                </div>
                <p style={{ margin: "4px 0" }}>
                  {info ? `${info.name} (${info.points}): ${info.text}` : m.id}
                </p>
                <div className="mk-row">
                  {note(key)}
                  <button className="btn" onClick={() => decideMerit(true)}>
                    Godkänn
                  </button>
                  <button className="btn btn-quiet" onClick={() => decideMerit(false)}>
                    Avslå
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {q.reports.length > 0 && (
        <div>
          <h2 className="t-ui-heading">Anmälningar</h2>
          {q.reports.map((r) => (
            <div key={r.id} className="mk-ooc staff-item">
              <div className="t-ui-caption muted">
                {when(r.created_at)} · från {r.reporter}
              </div>
              <p style={{ margin: "4px 0" }}>”{r.reason}”</p>
              <p className="t-prose-small" style={{ margin: "4px 0" }}>
                {
                  render({
                    template: r.template,
                    params: r.params,
                    shown_persona_ids: [],
                  } as unknown as Observation).text
                }
              </p>
              <div className="mk-row">
                {note(r.id)}
                <button className="btn" onClick={() => resolve("report", r.id)}>
                  Åtgärdad
                </button>
                <button className="btn btn-quiet" onClick={() => resolve("report", r.id, true)}>
                  Avfärda
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {q.presentations.length > 0 && (
        <div>
          <h2 className="t-ui-heading">Presentationer vid hovet</h2>
          {q.presentations.map((p) => (
            <div key={p.id} className="mk-card official staff-item">
              <div className="t-title" style={{ fontSize: 20 }}>
                {p.name} <span className="t-ui-caption muted">{p.short_desc}</span>
              </div>
              <p className="t-prose-small">”{p.claim.text}”</p>
              <div className="mk-row">
                {note(p.id)}
                <button className="btn btn-brass" onClick={() => decide(p.id, "recognized")}>
                  Erkänn
                </button>
                <button className="btn" onClick={() => decide(p.id, "conditions")}>
                  Med villkor
                </button>
                <button className="btn btn-quiet" onClick={() => decide(p.id, "denied")}>
                  Avvisa
                </button>
              </div>
              <p className="t-ui-caption muted">Beslutet visas i furstens namn.</p>
            </div>
          ))}
        </div>
      )}
      {q.humanity.length > 0 && (
        <div>
          <h2 className="t-ui-heading">Samvetsprov</h2>
          {q.humanity.map((h) => (
            <div key={h.id} className="mk-card staff-item">
              <div className="t-ui-caption muted">{when(h.created_at)}</div>
              <p className="t-prose-small">
                {h.name}:{" "}
                {
                  render({
                    template: "hunt.result",
                    params: h.view,
                    shown_persona_ids: [],
                  } as unknown as Observation).text
                }
              </p>
              <div className="mk-row">
                {note(h.id)}
                <button className="btn" onClick={() => resolve("humanity", h.id)}>
                  Prov genomfört
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {q.traces.length > 0 && (
        <div>
          <h2 className="t-ui-heading">Spår</h2>
          {q.traces.map((t) => (
            <div key={t.id} className="mk-card staff-item mk-row" style={{ justifyContent: "space-between" }}>
              <span>
                <span className="chip chip-amber">{TRACE_LABEL[t.kind] ?? t.kind}</span>{" "}
                <span className="t-ui-caption muted">
                  {when(t.created_at)} · allvar {t.severity}
                </span>
              </span>
              <span className="mk-row">
                {note(t.id)}
                <button className="btn btn-quiet" onClick={() => resolve("trace", t.id)}>
                  Hanterat
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface NpcMemoryRow {
  npc: string;
  slug: string;
  kind: string;
  memories: { who: string; attitude: number; marks: string[]; history: { at: string; note: string }[] }[];
}

/** Vad bifigurerna minns av rollpersonerna. Den som spelar en bifigur gör det i takt med vad som hänt. */
function NpcMemory({ call }: { call: Call }) {
  const [rows, setRows] = useState<NpcMemoryRow[]>([]);
  useEffect(() => void call<NpcMemoryRow[]>("npcs/memory").then((d) => setRows(d ?? [])), [call]);
  const met = rows.filter((r) => r.memories.length > 0);
  return (
    <section style={{ marginTop: 24 }}>
      <h2 className="t-ui-heading">Vad bifigurerna minns</h2>
      {met.length === 0 && <p className="muted">Ingen bifigur har mött någon rollperson ännu.</p>}
      {met.map((r) => (
        <div key={r.slug} className="mk-card" style={{ marginBottom: 8 }}>
          <div className="t-ui-label">{r.npc}</div>
          {r.memories.map((m) => {
            const marks = readableMarks(m.marks);
            return (
              <div key={m.who} style={{ margin: "6px 0" }}>
                <div className="t-prose-small">
                  <b>{m.who}</b> · {attitudeWord(m.attitude)} ({m.attitude > 0 ? "+" : ""}
                  {m.attitude})
                </div>
                {marks.length > 0 && (
                  <div className="t-ui-caption muted">Minns särskilt: {marks.join(", ")}</div>
                )}
                <ul className="t-prose-small" style={{ margin: "2px 0 0", paddingLeft: 18 }}>
                  {[...m.history]
                    .reverse()
                    .slice(0, 6)
                    .map((h, i) => (
                      <li key={i}>
                        <span className="t-ui-caption muted">{h.at.slice(0, 10)}: </span>
                        {h.note}
                      </li>
                    ))}
                </ul>
              </div>
            );
          })}
        </div>
      ))}
    </section>
  );
}

function NpcTab({ call, places }: { call: Call; places: Place[] }) {
  const [npcs, setNpcs] = useState<Npc[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [view, setView] = useState<{
    scene: {
      scene_id: string;
      place: { name: string };
      hidden: boolean;
      participants: { persona_id: string; label: string; is_me: boolean }[];
    } | null;
    feed?: Observation[];
  } | null>(null);
  const [text, setText] = useState("");
  const [mode, setMode] = useState("say");
  const [form, setForm] = useState({ name: "", shortDesc: "", clan: "ventrue" });
  const load = useCallback(() => void call<Npc[]>("npcs").then((d) => setNpcs(d ?? [])), [call]);
  useEffect(load, [load]);
  const loadView = useCallback(async () => {
    if (active) setView(await call("npc/view", { npcId: active }));
  }, [active, call]);
  useEffect(() => {
    void loadView();
    const t = setInterval(() => void loadView(), 5000);
    return () => clearInterval(t);
  }, [loadView]);

  const npc = npcs.find((n) => n.id === active);
  return (
    <div className="staff-npcs">
      <div className="mk-col" style={{ gap: 8 }}>
        {npcs.map((n) => (
          <button
            key={n.id}
            className={`mk-card pick${n.id === active ? " on" : ""}`}
            onClick={() => setActive(n.id)}
          >
            <span className="t-title" style={{ fontSize: 18 }}>
              {n.persona[0]?.display_name}
            </span>
            <span className="t-ui-caption muted">
              {n.true_clan} · {n.scene_participant.some((s) => !s.left_at) ? "i en scen" : "inte ute"}
            </span>
          </button>
        ))}
        <div className="mk-ooc mk-col">
          <span className="t-ui-label">Ny bifigur</span>
          <input
            className="field"
            placeholder="Namn"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            className="field"
            placeholder="kort beskrivning"
            value={form.shortDesc}
            onChange={(e) => setForm({ ...form, shortDesc: e.target.value })}
          />
          <select
            className="field"
            aria-label="Klan"
            value={form.clan}
            onChange={(e) => setForm({ ...form, clan: e.target.value })}
          >
            {playableClans(3).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            className="btn"
            onClick={async () => {
              if ((await call("npcs/create", form)) !== null) {
                setForm({ name: "", shortDesc: "", clan: "ventrue" });
                load();
              }
            }}
          >
            Skapa
          </button>
        </div>
      </div>
      {npc && (
        <div className="mk-col" style={{ gap: 12 }}>
          <h2 className="t-display-l" style={{ fontSize: 28, margin: 0 }}>
            {npc.persona[0]?.display_name}
          </h2>
          {!view?.scene ? (
            <div className="mk-row" style={{ flexWrap: "wrap" }}>
              {places.map((p) => (
                <button
                  key={p.id}
                  className="btn"
                  onClick={async () => {
                    await call("npc/join", { npcId: npc.id, placeId: p.id });
                    void loadView();
                    load();
                  }}
                >
                  Gå till {p.name}
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="mk-row" style={{ justifyContent: "space-between" }}>
                <span className="t-ui-heading">{view.scene.place.name}</span>
                <button
                  className="btn btn-quiet"
                  onClick={async () => {
                    await call("npc/leave", { npcId: npc.id, sceneId: view.scene!.scene_id });
                    void loadView();
                    load();
                  }}
                >
                  Lämna
                </button>
              </div>
              <div className="t-ui-caption muted">
                Ser:{" "}
                {view.scene.participants
                  .filter((p) => !p.is_me)
                  .map((p) => p.label)
                  .join(", ") || "ingen"}
              </div>
              <div className="log" style={{ maxHeight: 360 }}>
                {(view.feed ?? []).map((o) => (
                  <div key={o.id} className="line sys" style={{ color: "var(--ink)" }}>
                    {(() => {
                      const l = render(o);
                      return l.who ? `${l.who}: ${l.text}` : l.text;
                    })()}
                  </div>
                ))}
              </div>
              <div className="mk-row">
                <select className="field" value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="say">Säg</option>
                  <option value="emote">Gestalta</option>
                  <option value="introduce">Presentera</option>
                </select>
                <input className="field grow" value={text} onChange={(e) => setText(e.target.value)} />
                <button
                  className="btn btn-primary"
                  onClick={async () => {
                    if (
                      (await call("npc/post", {
                        npcId: npc.id,
                        sceneId: view.scene!.scene_id,
                        mode,
                        body: text,
                      })) !== null
                    ) {
                      setText("");
                      void loadView();
                    }
                  }}
                >
                  Skicka som {npc.persona[0]?.display_name}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

interface Insight {
  people: {
    character_id: string;
    hidden_level: number;
    left_at: string | null;
    persona: { display_name: string };
    character: { true_clan: string; is_npc: boolean; account: { signum: string } | null };
  }[];
  posts: { id: string; mode: string; body: string; created_at: string; persona: { display_name: string } }[];
  actions: {
    id: string;
    card_id: string;
    created_at: string;
    roll: { dice: number[]; difficulty: number | null; result: { result?: string } }[];
  }[];
  outcomes: { action_id: string; internal_reason: string | null; hidden_inputs: Record<string, unknown> }[];
}

function ScenesTab({ call }: { call: Call }) {
  const [scenes, setScenes] = useState<{ id: string; place: string; present: number; created_at: string }[]>(
    [],
  );
  const [reason, setReason] = useState("");
  const [insight, setInsight] = useState<Insight | null>(null);
  useEffect(() => void call<typeof scenes>("scenes").then((d) => setScenes(d ?? [])), [call]);
  return (
    <div className="mk-col" style={{ gap: 12 }}>
      <label className="mk-col" style={{ maxWidth: 480 }}>
        <span className="t-ui-label">Anledning till insyn (loggas)</span>
        <input
          className="field"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Tvist om ett slag i scenen"
        />
      </label>
      {scenes.map((s) => (
        <div key={s.id} className="mk-card mk-row" style={{ justifyContent: "space-between" }}>
          <span>
            {s.place}{" "}
            <span className="t-ui-caption muted">
              · {s.present} närvarande · {when(s.created_at)}
            </span>
          </span>
          <button
            className="btn"
            disabled={reason.trim().length < 5}
            onClick={async () => setInsight(await call<Insight>("insight", { sceneId: s.id, reason }))}
          >
            Insyn
          </button>
        </div>
      ))}
      {scenes.length === 0 && <p className="muted">Inga öppna scener.</p>}
      {insight && (
        <div className="mk-ooc mk-col" style={{ gap: 12 }}>
          <div className="t-ui-heading">Deltagare</div>
          {insight.people.map((p) => (
            <div key={p.character_id + p.persona.display_name} className="t-ui-body">
              {p.persona.display_name} · {p.character.true_clan} ·{" "}
              {p.character.is_npc ? "bifigur" : `spelare ${p.character.account?.signum ?? ""}`}
              {p.hidden_level > 0 ? " · dold" : ""}
              {p.left_at ? " · har gått" : ""}
            </div>
          ))}
          <div className="t-ui-heading">Inlägg</div>
          {insight.posts.map((p) => (
            <div key={p.id} className="t-ui-body">
              <span className="muted">{p.mode}</span> {p.persona.display_name}: {p.body}
            </div>
          ))}
          <div className="t-ui-heading">Handlingar och slag</div>
          {insight.actions.map((a) => {
            const o = insight.outcomes.find((x) => x.action_id === a.id);
            return (
              <div key={a.id} className="t-mono-small">
                {a.card_id} · tärningar {a.roll[0]?.dice.join(" ")} · {o?.internal_reason ?? ""} · dolt:{" "}
                {JSON.stringify(o?.hidden_inputs ?? {})}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EdictTab({ call }: { call: Call }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [done, setDone] = useState<string | null>(null);
  return (
    <div className="mk-col" style={{ gap: 8, maxWidth: 640 }}>
      <p className="t-ui-body muted">
        Påbudet kungörs i furstens namn och når alla rollpersoner i Sedan sist.
      </p>
      <input
        className="field"
        placeholder="Rubrik"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        className="field t-prose"
        aria-label="Påbudets text"
        rows={5}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <button
        className="btn btn-primary"
        disabled={title.length < 3 || body.length < 3}
        onClick={async () => {
          if ((await call("edict", { title, body })) !== null) {
            setDone(title);
            setTitle("");
            setBody("");
          }
        }}
      >
        Kungör
      </button>
      {done && <p className="t-sage">”{done}” är kungjort.</p>}
    </div>
  );
}

function AreasTab({ call }: { call: Call }) {
  const [areas, setAreas] = useState<
    {
      id: string;
      name: string;
      status: string;
      hunt_difficulty: number;
      hunt_capacity: number;
      capacity_left: number;
      exposure: number;
    }[]
  >([]);
  const load = useCallback(() => void call<typeof areas>("areas").then((d) => setAreas(d ?? [])), [call]);
  useEffect(load, [load]);
  return (
    <table className="staff-table">
      <thead>
        <tr>
          <th>Område</th>
          <th>Status</th>
          <th>Svårighet</th>
          <th>Kapacitet</th>
          <th>Exponering</th>
        </tr>
      </thead>
      <tbody>
        {areas.map((a) => (
          <tr key={a.id}>
            <td>{a.name}</td>
            <td>{a.status}</td>
            <td className="t-mono">{a.hunt_difficulty}</td>
            <td className="t-mono">
              {a.capacity_left}/{a.hunt_capacity}{" "}
              <button
                className="btn btn-quiet"
                onClick={async () => {
                  await call("areas/update", { areaId: a.id, capacityLeft: a.hunt_capacity });
                  load();
                }}
              >
                Fyll på
              </button>
            </td>
            <td className="t-mono">
              <button
                className="btn btn-quiet"
                aria-label="Sänk Exponering"
                onClick={async () => {
                  await call("areas/update", { areaId: a.id, exposure: a.exposure - 1 });
                  load();
                }}
              >
                −
              </button>
              {a.exposure}
              <button
                className="btn btn-quiet"
                aria-label="Höj Exponering"
                onClick={async () => {
                  await call("areas/update", { areaId: a.id, exposure: a.exposure + 1 });
                  load();
                }}
              >
                +
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Bifigurens inställning i ord. */
function attitudeWord(a: number): string {
  if (a >= 3) return "litar på hen";
  if (a >= 1) return "tycker om hen";
  if (a === 0) return "neutral";
  if (a >= -2) return "ogillar hen";
  return "hatar hen";
}

/**
 * Markeringarna så som en människa läser dem. Tekniska markeringar (vilka förslag som prövats i natt) och
 * tillfälliga markeringar med datum visas inte; ”träffat” säger historiken redan.
 */
export function readableMarks(marks: readonly string[]): string[] {
  const out = new Set<string>();
  for (const m of marks) {
    if (m.startsWith("förslag:") || m === "träffat") continue;
    const [text] = m.split("@");
    out.add(text!.replace(/-/g, " "));
  }
  return [...out];
}
