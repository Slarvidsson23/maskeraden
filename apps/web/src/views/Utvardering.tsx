/**
 * Utvärdering för spelledningen (14 december): följ valen, se var spelare fastnar, vad som är för svårt eller för
 * lätt och vad det kostar dem. Tre upplösningar: summor, grupper av likar (spel, del, klan, människa eller vampyr)
 * och enskilda genomspelningar under ett anonymt nummer. Ligger utanför fiktionen.
 *
 * Ändringar görs i koden, med tester: vyn pekar ut vad som behöver ses över, den ändrar inte spelet.
 */
import { PROFILE_KEYS, PROFILES, STORIES } from "@maskeraden/content";
import { CLANS, ERA_IDS, ERAS, simulateStory } from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useMemo, useState } from "react";
import { rpc } from "../lib/rpc.ts";

type Level = "oversikt" | "berattelse" | "kurvor" | "slag" | "enskilda";
const LEVELS: [Level, string][] = [
  ["oversikt", "Översikt"],
  ["berattelse", "Berättelse nod för nod"],
  ["kurvor", "Följder över tid"],
  ["slag", "Slag och svårighet"],
  ["enskilda", "Enskilda genomspelningar"],
];

interface Filter {
  days: number;
  game: string | null;
  era: string | null;
  clan: string | null;
  kind: string | null;
  group: "game" | "era" | "clan" | "kind" | "profile";
}

/** Under så många bakom en siffra är den osäker, och vyn säger det. */
const FA = 5;

const pct = (x: unknown) => (x == null ? "–" : `${Math.round(Number(x) * 100)} %`);
const storyTitle = (id: string) => STORIES.find((s) => s.id === id)?.title ?? id;
const choiceLabel = (story: string, node: string, choice: string) =>
  STORIES.find((s) => s.id === story)?.nodes[node]?.choices.find((c) => c.id === choice)?.label ?? choice;
const GROUP_NAME: Record<string, string> = {
  vinterhamn: "Vinterhamn",
  giovanni: "Giovannikrönikan",
  mortal: "Människa",
  vampire: "Vampyr",
  ...Object.fromEntries(ERA_IDS.map((e) => [e, ERAS[e].name])),
  ...Object.fromEntries(Object.entries(CLANS).map(([k, v]) => [k, v.name])),
  ...Object.fromEntries(PROFILE_KEYS.map((k) => [k, PROFILES[k].name])),
};
const groupName = (k: string) => GROUP_NAME[k] ?? k;

/** Hämtar ett svar från en av utvärderingens funktioner. */
function useEval<T>(
  load: (() => PromiseLike<{ data: unknown; error: { message: string } | null }>) | null,
  key: string,
) {
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null }>({
    key: "",
    data: null,
    error: null,
  });
  useEffect(() => {
    if (!load) return;
    let live = true;
    void load().then(({ data, error }) => {
      if (live) setState({ key, data: (data as T) ?? null, error: error?.message ?? null });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state : { key, data: null, error: null };
}

export function UtvarderingTab(props: { client: SupabaseClient }) {
  const [level, setLevel] = useState<Level>("oversikt");
  const [f, setF] = useState<Filter>({
    days: 30,
    game: null,
    era: null,
    clan: null,
    kind: null,
    group: "game",
  });
  const [story, setStory] = useState<string | null>(null);
  const [run, setRun] = useState<string | null>(null);
  const openStory = (id: string) => {
    setStory(id);
    setLevel("berattelse");
  };
  const openRun = (id: string) => {
    setRun(id);
    setLevel("enskilda");
  };
  return (
    <section className="utv mk-col" style={{ gap: 16 }} aria-labelledby="utv-rubrik">
      <div>
        <h2 id="utv-rubrik" className="t-ui-heading" style={{ margin: 0 }}>
          Utvärdering
        </h2>
        <p className="t-ui-caption muted" style={{ margin: "4px 0 0", maxWidth: "75ch" }}>
          Valen spelarna gör, som summor, i grupper av likar och som enskilda genomspelningar. Ingen ser namn
          eller konto: en genomspelning har ett nummer. Siffror med färre än {FA} bakom sig är markerade som
          osäkra.
        </p>
      </div>
      <Filters f={f} setF={setF} />
      <nav className="mk-row staff-tabs" role="tablist" aria-label="Utvärderingens nivåer">
        {LEVELS.map(([l, label]) => (
          <button
            key={l}
            role="tab"
            aria-selected={level === l}
            className={`mode${level === l ? " on" : ""}`}
            onClick={() => setLevel(l)}
          >
            {label}
          </button>
        ))}
      </nav>
      {level === "oversikt" && <Oversikt client={props.client} f={f} onStory={openStory} />}
      {level === "berattelse" && (
        <Berattelse client={props.client} f={f} story={story} setStory={setStory} onRun={openRun} />
      )}
      {level === "kurvor" && <Kurvor client={props.client} f={f} />}
      {level === "slag" && <Slag client={props.client} f={f} onStory={openStory} />}
      {level === "enskilda" && (
        <Enskilda client={props.client} f={f} run={run} setRun={setRun} story={story} />
      )}
    </section>
  );
}

function Filters(props: { f: Filter; setF: (f: Filter) => void }) {
  const { f, setF } = props;
  const sel = (
    label: string,
    value: string | null,
    options: [string, string][],
    on: (v: string | null) => void,
  ) => (
    <label className="utv-filter">
      <span className="t-ui-caption">{label}</span>
      <select value={value ?? ""} onChange={(e) => on(e.target.value || null)}>
        <option value="">Alla</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="mk-row utv-filters" role="group" aria-label="Urval">
      <label className="utv-filter">
        <span className="t-ui-caption">Period</span>
        <select value={f.days} onChange={(e) => setF({ ...f, days: Number(e.target.value) })}>
          <option value={1}>Senaste dygnet</option>
          <option value={7}>7 dagar</option>
          <option value={30}>30 dagar</option>
          <option value={90}>90 dagar</option>
          <option value={365}>Ett år</option>
        </select>
      </label>
      {sel(
        "Spel",
        f.game,
        [
          ["vinterhamn", "Vinterhamn"],
          ["giovanni", "Giovannikrönikan"],
        ],
        (v) => setF({ ...f, game: v }),
      )}
      {sel(
        "Del",
        f.era,
        ERA_IDS.map((e) => [e, ERAS[e].name]),
        (v) => setF({ ...f, era: v }),
      )}
      {sel(
        "Klan",
        f.clan,
        Object.entries(CLANS).map(([k, v]) => [k, v.name]),
        (v) => setF({ ...f, clan: v }),
      )}
      {sel(
        "Typ",
        f.kind,
        [
          ["mortal", "Människa"],
          ["vampire", "Vampyr"],
        ],
        (v) => setF({ ...f, kind: v }),
      )}
    </div>
  );
}

const args = (f: Filter) => ({
  p_days: f.days,
  p_game: f.game ?? undefined,
  p_era: f.era ?? undefined,
  p_clan: f.clan ?? undefined,
  p_kind: f.kind ?? undefined,
});
const fkey = (f: Filter) => JSON.stringify(f);

interface Group {
  key: string;
  players: number;
  runs: number;
  done: number;
  abandoned: number;
  choices: number;
  success_rate: number | null;
  expected_rate: number | null;
  botch_rate: number | null;
  humanity_lost: number;
  blood_spent: number;
}
interface StoryRow {
  story: string;
  game: string;
  era: string;
  players: number;
  runs: number;
  done: number;
  abandoned: number;
  active: number;
  choices: number;
  botch_rate: number | null;
  humanity_lost: number;
}
interface Overview {
  totals: {
    players: number;
    runs: number;
    choices: number;
    rolls: number;
    botches: number;
    humanity_lost: number;
  };
  groups: Group[];
  stories: StoryRow[];
}

function Few(props: { n: number }) {
  return props.n < FA ? (
    <span className="utv-fa" title={`Bara ${props.n} bakom siffran`}>
      få
    </span>
  ) : null;
}

function Oversikt(props: { client: SupabaseClient; f: Filter; onStory: (id: string) => void }) {
  const { f } = props;
  const [group, setGroup] = useState<Filter["group"]>("game");
  const r = useEval<Overview>(
    () => rpc(props.client, "eval_overview", { ...args(f), p_group: group }),
    `${fkey(f)}:${group}`,
  );
  if (r.error) return <p className="t-blood">{r.error}</p>;
  const o = r.data;
  if (!o) return <p className="muted">Hämtar…</p>;
  if (o.totals.choices === 0)
    return (
      <p className="t-prose-small muted">
        Inga val i urvalet än. Händelserna sparas från och med den här versionen; äldre genomspelningar finns
        bara som summor under Statistik.
      </p>
    );
  return (
    <div className="mk-col" style={{ gap: 20 }}>
      <div className="utv-tal">
        <Tal n={o.totals.players} label="spelare" />
        <Tal n={o.totals.runs} label="genomspelningar" />
        <Tal n={o.totals.choices} label="val" />
        <Tal n={o.totals.rolls} label="slag" />
        <Tal n={o.totals.botches} label="som gick riktigt illa" />
        <Tal n={o.totals.humanity_lost} label="Mänsklighet förlorad" />
      </div>
      <section>
        <div className="mk-row" style={{ gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
          <h3 className="t-ui-label" style={{ margin: 0 }}>
            Grupper av likar
          </h3>
          <label className="utv-filter">
            <span className="t-ui-caption">Dela på</span>
            <select value={group} onChange={(e) => setGroup(e.target.value as Filter["group"])}>
              <option value="game">Spel</option>
              <option value="era">Del</option>
              <option value="clan">Klan</option>
              <option value="kind">Människa eller vampyr</option>
              <option value="profile">Vem de är</option>
            </select>
          </label>
        </div>
        <div className="utv-tabell-ram">
          <table className="utv-tabell">
            <thead>
              <tr>
                <th scope="col">Grupp</th>
                <th scope="col">Spelare</th>
                <th scope="col">Genomspelningar</th>
                <th scope="col">Till slut</th>
                <th scope="col">Lämnade</th>
                <th scope="col">Lyckade slag</th>
                <th scope="col">Förväntat</th>
                <th scope="col">Riktigt illa</th>
                <th scope="col">Mänsklighet −</th>
                <th scope="col">Blod −</th>
              </tr>
            </thead>
            <tbody>
              {o.groups.map((g) => (
                <tr key={g.key}>
                  <th scope="row">
                    {groupName(g.key)} <Few n={g.players} />
                  </th>
                  <td>{g.players}</td>
                  <td>{g.runs}</td>
                  <td>{g.done}</td>
                  <td>{g.abandoned}</td>
                  <td>{pct(g.success_rate)}</td>
                  <td className="muted">{pct(g.expected_rate)}</td>
                  <td>{pct(g.botch_rate)}</td>
                  <td>{g.humanity_lost}</td>
                  <td>{g.blood_spent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h3 className="t-ui-label" style={{ margin: 0 }}>
          Berättelserna
        </h3>
        <p className="t-ui-caption muted" style={{ margin: "2px 0 6px" }}>
          Andelen som lämnar visar var spelare tappar intresset eller fastnar. Välj en berättelse för att se
          den nod för nod.
        </p>
        <div className="utv-tabell-ram">
          <table className="utv-tabell">
            <thead>
              <tr>
                <th scope="col">Berättelse</th>
                <th scope="col">Spelare</th>
                <th scope="col">Påbörjade</th>
                <th scope="col">Till slut</th>
                <th scope="col">Lämnade</th>
                <th scope="col">Pågår</th>
                <th scope="col">Val</th>
                <th scope="col">Riktigt illa</th>
                <th scope="col">Mänsklighet −</th>
              </tr>
            </thead>
            <tbody>
              {o.stories.map((s) => (
                <tr key={s.story}>
                  <th scope="row">
                    <button className="btn btn-quiet utv-lank" onClick={() => props.onStory(s.story)}>
                      {storyTitle(s.story)}
                    </button>{" "}
                    <span className="t-ui-caption muted">{groupName(s.era)}</span> <Few n={s.players} />
                  </th>
                  <td>{s.players}</td>
                  <td>{s.runs}</td>
                  <td>{s.done}</td>
                  <td className={s.runs >= FA && s.abandoned / s.runs > 0.3 ? "utv-varning" : undefined}>
                    {s.abandoned}
                  </td>
                  <td>{s.active}</td>
                  <td>{s.choices}</td>
                  <td>{pct(s.botch_rate)}</td>
                  <td>{s.humanity_lost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Tal(props: { n: number; label: string }) {
  return (
    <div className="utv-tal-ruta">
      <div className="utv-tal-siffra">{props.n}</div>
      <div className="t-ui-caption muted">{props.label}</div>
    </div>
  );
}

interface ChoiceStat {
  choice: string;
  n: number;
  share: number;
  success: number;
  failure: number;
  botch: number;
  auto: number;
  expected: number | null;
  pool: number | null;
  difficulty: number | null;
  blood: number;
  willpower: number;
  humanity: number;
  beast_took: number;
  next: (string | null)[];
}
interface NodeStat {
  node: string;
  runs: number;
  dwell_median: number | null;
  choices: ChoiceStat[] | null;
  locked: Record<string, number>;
}
interface StoryStat {
  story: string;
  nodes: NodeStat[];
  stops: { node: string; abandoned: number; active: number }[];
}

function Berattelse(props: {
  client: SupabaseClient;
  f: Filter;
  story: string | null;
  setStory: (s: string | null) => void;
  onRun: (id: string) => void;
}) {
  const { f, story } = props;
  const r = useEval<StoryStat>(
    story ? () => rpc(props.client, "eval_story", { p_story: story, ...args(f) }) : null,
    `${story}:${fkey(f)}`,
  );
  const def = STORIES.find((s) => s.id === story);
  // Simulerade genomspelningar med provrollerna, bredvid det spelarna gjorde.
  const sim = useMemo(() => (def ? simulateStory(def) : null), [def]);
  return (
    <div className="mk-col" style={{ gap: 16 }}>
      <label className="utv-filter">
        <span className="t-ui-caption">Berättelse</span>
        <select value={story ?? ""} onChange={(e) => props.setStory(e.target.value || null)}>
          <option value="">Välj …</option>
          {STORIES.filter((s) => !f.era || (s.era ?? "nutid") === f.era).map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </label>
      {!story && <p className="muted t-prose-small">Välj en berättelse, eller klicka på en i översikten.</p>}
      {story && r.error && <p className="t-blood">{r.error}</p>}
      {story && !r.data && !r.error && <p className="muted">Hämtar…</p>}
      {story && r.data && r.data.nodes.length === 0 && (
        <p className="muted t-prose-small">Ingen har gjort ett val i den här berättelsen i urvalet.</p>
      )}
      {sim && (
        <p className="t-ui-caption muted" style={{ margin: 0, maxWidth: "75ch" }}>
          Provspel: fyra provroller spelade berättelsen {sim.plays} gånger och valde på måfå bland valen som
          gick. {Math.round((sim.ended / sim.plays) * 100)} % kom till ett slut. I snitt per genomspelning:
          Mänsklighet {sim.humanity.toFixed(1)}, blod {sim.blood.toFixed(1)}, vilja {sim.willpower.toFixed(1)}
          .
          {def && Object.keys(def.nodes).filter((n) => !sim.reached[n]).length > 0 && (
            <>
              {" "}
              Ingen provroll nådde{" "}
              {Object.keys(def.nodes)
                .filter((n) => !sim.reached[n])
                .map((n) => n)
                .join(", ")}
              .
            </>
          )}
        </p>
      )}
      {r.data?.stops && r.data.stops.length > 0 && (
        <section>
          <h3 className="t-ui-label" style={{ margin: 0 }}>
            Där genomspelningar står still
          </h3>
          <ul className="t-prose-small" style={{ margin: "4px 0 0" }}>
            {r.data.stops.map((s) => (
              <li key={s.node}>
                <code>{s.node}</code>: {s.abandoned} lämnade, {s.active} pågår
              </li>
            ))}
          </ul>
        </section>
      )}
      {r.data?.nodes.map((n) => {
        const defined = def?.nodes[n.node]?.choices ?? [];
        const seen = new Set((n.choices ?? []).map((c) => c.choice));
        const never = defined.filter((c) => !seen.has(c.id));
        return (
          <section key={n.node} className="mk-card utv-nod">
            <div className="mk-row" style={{ gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
              <h3 className="t-ui-label" style={{ margin: 0 }}>
                <code>{n.node}</code>
              </h3>
              <span className="t-ui-caption muted">
                {n.runs} genomspelningar · stannar i median{" "}
                {n.dwell_median == null ? "–" : `${Math.round(n.dwell_median)} s`}
                {sim && ` · provspelen når noden ${pct((sim.reached[n.node] ?? 0) / sim.plays)}`}
              </span>
              <Few n={n.runs} />
            </div>
            <div className="utv-tabell-ram">
              <table className="utv-tabell">
                <thead>
                  <tr>
                    <th scope="col">Val</th>
                    <th scope="col">Andel</th>
                    <th scope="col">Låst</th>
                    <th scope="col">Lyckas</th>
                    <th scope="col">Förväntat</th>
                    <th scope="col">Provspel</th>
                    <th scope="col">Riktigt illa</th>
                    <th scope="col">Blod</th>
                    <th scope="col">Vilja</th>
                    <th scope="col">Mänsklighet</th>
                    <th scope="col">Vart</th>
                  </tr>
                </thead>
                <tbody>
                  {(n.choices ?? []).map((c) => {
                    const rolled = c.success + c.failure + c.botch;
                    const observed = rolled ? c.success / rolled : null;
                    const off =
                      rolled >= FA &&
                      c.expected != null &&
                      observed != null &&
                      Math.abs(observed - c.expected) > 0.15;
                    const dominant = n.runs >= 10 && c.share > 0.8;
                    return (
                      <tr key={c.choice}>
                        <th scope="row">
                          {choiceLabel(story!, n.node, c.choice)}
                          {dominant && <span className="utv-flagga"> nästan alla väljer</span>}
                        </th>
                        <td>
                          <span className="utv-stapel" style={{ width: `${Math.round(c.share * 100)}%` }} />
                          {pct(c.share)} <span className="muted">({c.n})</span>
                        </td>
                        <td>{n.locked[c.choice] ?? 0}</td>
                        <td className={off ? "utv-varning" : undefined}>{rolled ? pct(observed) : "–"}</td>
                        <td className="muted">
                          {c.expected == null ? "–" : `${pct(c.expected)} (${c.pool} mot ${c.difficulty})`}
                        </td>
                        <td className="muted">
                          {(() => {
                            const x = sim?.choices[`${n.node}/${c.choice}`];
                            if (!x) return "–";
                            return x.rolled
                              ? `${pct(x.success / x.rolled)} av ${x.rolled}`
                              : `valt ${x.picked}${x.locked ? `, låst ${x.locked}` : ""}`;
                          })()}
                        </td>
                        <td>{rolled ? pct(c.botch / rolled) : "–"}</td>
                        <td>{c.blood || ""}</td>
                        <td>{c.willpower || ""}</td>
                        <td className={c.humanity < 0 ? "utv-varning" : undefined}>{c.humanity || ""}</td>
                        <td className="t-ui-caption">
                          {c.next.map((x) => (x === null ? "slut" : x)).join(", ")}
                        </td>
                      </tr>
                    );
                  })}
                  {never.map((c) => (
                    <tr key={c.id} className="utv-aldrig">
                      <th scope="row">
                        {c.label}
                        <span className="utv-flagga"> ingen har valt</span>
                      </th>
                      <td>0 %</td>
                      <td>{n.locked[c.id] ?? 0}</td>
                      <td colSpan={8} className="t-ui-caption muted">
                        {(n.locked[c.id] ?? 0) > 0
                          ? "Låst varje gång någon stod här, eller valdes bort."
                          : "Valdes bort."}
                        {(() => {
                          const x = sim?.choices[`${n.node}/${c.id}`];
                          return x
                            ? ` Provspelen: valt ${x.picked}, låst ${x.locked}.`
                            : " Provspelen tog det aldrig.";
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
      {story && (
        <button className="btn btn-quiet" style={{ alignSelf: "flex-start" }} onClick={() => props.onRun("")}>
          Visa genomspelningarna av {storyTitle(story)}
        </button>
      )}
    </div>
  );
}

interface CurveRow {
  story: string;
  era: string;
  profile: string;
  players: number;
  humanity: number;
  blood: number;
  willpower: number;
}

const MEASURES = [
  ["humanity", "Mänsklighet", "var(--ink)"],
  ["blood", "Blod", "var(--blood)"],
  ["willpower", "Vilja", "var(--amber)"],
] as const;

/**
 * Följder över tid: vad en rollperson i snitt har vunnit eller förlorat i Mänsklighet, blod och vilja, summerat
 * berättelse för berättelse i spelets ordning. Den streckade linjen är provspelens Mänsklighet för samma berättelser.
 */
function Kurvor(props: { client: SupabaseClient; f: Filter }) {
  const { f } = props;
  const [profile, setProfile] = useState<string>("");
  const r = useEval<CurveRow[]>(() => rpc(props.client, "eval_curves", args(f)), fkey(f));
  const rows = (r.data ?? []).filter((x) => !profile || x.profile === profile);
  // Per berättelse: vägt snitt över beskrivningarna.
  const per = new Map<string, { players: number; humanity: number; blood: number; willpower: number }>();
  for (const x of rows) {
    const a = per.get(x.story) ?? { players: 0, humanity: 0, blood: 0, willpower: 0 };
    a.players += x.players;
    a.humanity += Number(x.humanity) * x.players;
    a.blood += Number(x.blood) * x.players;
    a.willpower += Number(x.willpower) * x.players;
    per.set(x.story, a);
  }
  const order = (id: string) => {
    const i = STORIES.findIndex((s) => s.id === id);
    const era = STORIES[i]?.era ?? "nutid";
    return ERA_IDS.indexOf(era as (typeof ERA_IDS)[number]) * 1000 + (i < 0 ? 999 : i);
  };
  const stories = [...per.keys()].sort((a, b) => order(a) - order(b));
  const sims = useMemo(
    () =>
      Object.fromEntries(
        stories.map((id) => {
          const def = STORIES.find((s) => s.id === id);
          return [id, def ? simulateStory(def, undefined, 8).humanity : 0];
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stories.join(",")],
  );
  const cum: Record<string, number[]> = { humanity: [], blood: [], willpower: [], sim: [] };
  let acc = { humanity: 0, blood: 0, willpower: 0, sim: 0 };
  for (const id of stories) {
    const a = per.get(id)!;
    acc = {
      humanity: acc.humanity + a.humanity / a.players,
      blood: acc.blood + a.blood / a.players,
      willpower: acc.willpower + a.willpower / a.players,
      sim: acc.sim + (sims[id] ?? 0),
    };
    cum.humanity!.push(acc.humanity);
    cum.blood!.push(acc.blood);
    cum.willpower!.push(acc.willpower);
    cum.sim!.push(acc.sim);
  }
  const all = Object.values(cum).flat();
  const lo = Math.min(0, ...all);
  const hi = Math.max(0, ...all);
  const W = 900;
  const H = 260;
  const P = 36;
  const x = (i: number) => P + (stories.length <= 1 ? 0 : (i * (W - 2 * P)) / (stories.length - 1));
  const y = (v: number) => (hi === lo ? H / 2 : P / 2 + ((hi - v) * (H - P - P / 2)) / (hi - lo));
  const path = (vs: number[]) =>
    vs.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const parts = stories.map((id) => STORIES.find((s) => s.id === id)?.era ?? "nutid");
  return (
    <div className="mk-col" style={{ gap: 12 }}>
      <div className="mk-row" style={{ gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
        <label className="utv-filter">
          <span className="t-ui-caption">Vem de är</span>
          <select value={profile} onChange={(e) => setProfile(e.target.value)}>
            <option value="">Alla</option>
            {PROFILE_KEYS.map((k) => (
              <option key={k} value={k}>
                {PROFILES[k].name}
              </option>
            ))}
          </select>
        </label>
        {profile && (
          <span className="t-ui-caption muted">{PROFILES[profile as keyof typeof PROFILES]?.rule}</span>
        )}
      </div>
      {r.error && <p className="t-blood">{r.error}</p>}
      {!r.data && !r.error && <p className="muted">Hämtar…</p>}
      {r.data && stories.length === 0 && <p className="muted t-prose-small">Inga val i urvalet.</p>}
      {stories.length > 0 && (
        <>
          <svg
            className="utv-kurva"
            viewBox={`0 0 ${W} ${H + 24}`}
            role="img"
            aria-label="Mänsklighet, blod och vilja summerat berättelse för berättelse"
          >
            <line className="axel" x1={P} x2={P} y1={P / 2} y2={H - P} />
            <line className="noll" x1={P} x2={W - P} y1={y(0)} y2={y(0)} />
            <text x={P - 6} y={y(hi) + 4} textAnchor="end">
              {hi.toFixed(1)}
            </text>
            <text x={P - 6} y={y(lo) + 4} textAnchor="end">
              {lo.toFixed(1)}
            </text>
            {parts.map((e, i) =>
              i === 0 || parts[i - 1] !== e ? (
                <g key={`del-${i}`}>
                  <line className="axel" x1={x(i)} x2={x(i)} y1={P / 2} y2={H - P} />
                  <text x={x(i) + 4} y={H - P + 16}>
                    {groupName(e)}
                  </text>
                </g>
              ) : null,
            )}
            <path className="linje" d={path(cum.sim!)} stroke="var(--ink-muted)" strokeDasharray="5 4" />
            {MEASURES.map(([k, , color]) => (
              <path key={k} className="linje" d={path(cum[k]!)} stroke={color} />
            ))}
            {stories.map((id, i) => (
              <circle key={id} cx={x(i)} cy={y(cum.humanity![i]!)} r={3} fill="var(--ink)">
                <title>
                  {storyTitle(id)}: Mänsklighet {cum.humanity![i]!.toFixed(1)}, blod{" "}
                  {cum.blood![i]!.toFixed(1)}, vilja {cum.willpower![i]!.toFixed(1)}
                </title>
              </circle>
            ))}
          </svg>
          <p className="t-ui-caption" style={{ margin: 0 }}>
            {MEASURES.map(([k, label, color]) => (
              <span key={k} style={{ marginRight: 16 }}>
                <span style={{ color }}>━</span> {label}
              </span>
            ))}
            <span className="muted">╌ Provspelens Mänsklighet</span>
          </p>
          <div className="utv-tabell-ram">
            <table className="utv-tabell">
              <thead>
                <tr>
                  <th scope="col">Berättelse</th>
                  <th scope="col">Spelare</th>
                  <th scope="col">Mänsklighet</th>
                  <th scope="col">Provspel</th>
                  <th scope="col">Blod</th>
                  <th scope="col">Vilja</th>
                </tr>
              </thead>
              <tbody>
                {stories.map((id) => {
                  const a = per.get(id)!;
                  const h = a.humanity / a.players;
                  const off = a.players >= FA && Math.abs(h - (sims[id] ?? 0)) > 0.5;
                  return (
                    <tr key={id}>
                      <th scope="row">
                        {storyTitle(id)} <Few n={a.players} />
                      </th>
                      <td>{a.players}</td>
                      <td className={off ? "utv-varning" : undefined}>{h.toFixed(2)}</td>
                      <td className="muted">{(sims[id] ?? 0).toFixed(2)}</td>
                      <td>{(a.blood / a.players).toFixed(2)}</td>
                      <td>{(a.willpower / a.players).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

interface RollRow {
  story: string;
  node: string;
  choice: string;
  n: number;
  pool: number;
  difficulty: number;
  expected: number;
  observed: number;
  botch: number;
}

function Slag(props: { client: SupabaseClient; f: Filter; onStory: (id: string) => void }) {
  const r = useEval<RollRow[]>(() => rpc(props.client, "eval_rolls", args(props.f)), fkey(props.f));
  if (r.error) return <p className="t-blood">{r.error}</p>;
  if (!r.data) return <p className="muted">Hämtar…</p>;
  if (r.data.length === 0) return <p className="muted t-prose-small">Inga slag i urvalet än.</p>;
  return (
    <div className="mk-col" style={{ gap: 8 }}>
      <p className="t-ui-caption muted" style={{ margin: 0, maxWidth: "75ch" }}>
        Varje val med slag: chansen regelmotorn räknade med när valet gjordes, mot hur det faktiskt gick.
        Störst skillnad först. En skillnad på mer än 15 procentenheter med minst {FA} slag är markerad.
      </p>
      <div className="utv-tabell-ram">
        <table className="utv-tabell">
          <thead>
            <tr>
              <th scope="col">Val</th>
              <th scope="col">Berättelse</th>
              <th scope="col">Slag</th>
              <th scope="col">Tärningar mot svårighet</th>
              <th scope="col">Förväntat</th>
              <th scope="col">Faktiskt</th>
              <th scope="col">Riktigt illa</th>
            </tr>
          </thead>
          <tbody>
            {r.data.map((x) => {
              const off = x.n >= FA && Math.abs(x.observed - x.expected) > 0.15;
              return (
                <tr key={`${x.story}/${x.node}/${x.choice}`}>
                  <th scope="row">{choiceLabel(x.story, x.node, x.choice)}</th>
                  <td>
                    <button className="btn btn-quiet utv-lank" onClick={() => props.onStory(x.story)}>
                      {storyTitle(x.story)}
                    </button>{" "}
                    <code className="t-ui-caption">{x.node}</code>
                  </td>
                  <td>
                    {x.n} <Few n={x.n} />
                  </td>
                  <td>
                    {x.pool} mot {x.difficulty}
                  </td>
                  <td className="muted">{pct(x.expected)}</td>
                  <td className={off ? "utv-varning" : undefined}>{pct(x.observed)}</td>
                  <td>{pct(x.botch)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface RunRow {
  run: string;
  player: string;
  story: string;
  game: string;
  era: string;
  clan: string | null;
  kind: string;
  status: string;
  choices: number;
  humanity: number;
  blood: number;
  first: string;
  last: string;
}
interface RunDetail {
  player: string | null;
  other_runs: { run: string; story: string }[];
  events: {
    at: string;
    node: string;
    choice: string;
    next: string | null;
    outcome: string;
    pool: number | null;
    difficulty: number | null;
    expected: number | null;
    successes: number | null;
    blood: number;
    willpower: number;
    humanity: number;
    conscience: string | null;
    beast: string | null;
    options: { id: string; available: boolean }[];
  }[];
}

const OUTCOME: Record<string, string> = {
  success: "lyckades",
  failure: "misslyckades",
  botch: "gick riktigt illa",
  auto: "inget slag",
};
const STATUS: Record<string, string> = { done: "till slut", abandoned: "lämnad", active: "pågår" };
const tid = (t: string) => new Date(t).toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" });

function Enskilda(props: {
  client: SupabaseClient;
  f: Filter;
  run: string | null;
  setRun: (r: string | null) => void;
  story: string | null;
}) {
  const list = useEval<RunRow[]>(
    () => rpc(props.client, "eval_runs", { ...args(props.f), p_story: props.story ?? undefined }),
    `${fkey(props.f)}:${props.story}`,
  );
  const runId = props.run || null;
  const detail = useEval<RunDetail>(
    runId ? () => rpc(props.client, "eval_run", { p_run: runId }) : null,
    `run:${runId}`,
  );
  if (runId) {
    const d = detail.data;
    const row = list.data?.find((x) => x.run === runId);
    return (
      <div className="mk-col" style={{ gap: 12 }}>
        <button
          className="btn btn-quiet"
          style={{ alignSelf: "flex-start" }}
          onClick={() => props.setRun(null)}
        >
          ← Alla genomspelningar
        </button>
        {detail.error && <p className="t-blood">{detail.error}</p>}
        {!d && !detail.error && <p className="muted">Hämtar…</p>}
        {d && (
          <>
            <h3 className="t-ui-label" style={{ margin: 0 }}>
              {d.player} · {row ? storyTitle(row.story) : ""}{" "}
              {row && (
                <span className="t-ui-caption muted">
                  {groupName(row.era)} · {row.clan ? groupName(row.clan) : groupName(row.kind)} ·{" "}
                  {STATUS[row.status] ?? row.status}
                </span>
              )}
            </h3>
            <ol className="utv-tidslinje">
              {d.events.map((e, i) => {
                const story = row?.story ?? "";
                const locked = e.options
                  .filter((o) => !o.available)
                  .map((o) => choiceLabel(story, e.node, o.id));
                return (
                  <li key={i}>
                    <div className="t-ui-caption muted">
                      {tid(e.at)} · <code>{e.node}</code>
                    </div>
                    <div className="t-prose-small">
                      <b>{choiceLabel(story, e.node, e.choice)}</b>{" "}
                      <span className="muted">
                        {e.pool != null
                          ? `${e.pool} tärningar mot ${e.difficulty}, ${e.successes ?? 0} framgångar, ${OUTCOME[e.outcome]} (chans ${pct(e.expected)})`
                          : OUTCOME[e.outcome]}
                        {e.blood ? ` · blod ${e.blood}` : ""}
                        {e.willpower ? ` · Vilja ${e.willpower}` : ""}
                        {e.humanity ? ` · Mänsklighet ${e.humanity}` : ""}
                        {e.conscience ? ` · samvetet ${e.conscience === "held" ? "höll" : "höll inte"}` : ""}
                        {e.beast === "took" ? " · Odjuret tog över" : ""}
                      </span>
                    </div>
                    {locked.length > 0 && (
                      <div className="t-ui-caption muted">Låst just då: {locked.join(" · ")}</div>
                    )}
                  </li>
                );
              })}
            </ol>
            {d.other_runs.length > 0 && (
              <section>
                <h4 className="t-ui-label" style={{ margin: 0 }}>
                  Samma spelares andra genomspelningar
                </h4>
                <ul className="t-prose-small">
                  {d.other_runs.map((o) => (
                    <li key={o.run}>
                      <button className="btn btn-quiet utv-lank" onClick={() => props.setRun(o.run)}>
                        {storyTitle(o.story)}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    );
  }
  if (list.error) return <p className="t-blood">{list.error}</p>;
  if (!list.data) return <p className="muted">Hämtar…</p>;
  if (list.data.length === 0)
    return <p className="muted t-prose-small">Inga genomspelningar i urvalet än.</p>;
  return (
    <div className="utv-tabell-ram">
      <table className="utv-tabell">
        <thead>
          <tr>
            <th scope="col">Spelare</th>
            <th scope="col">Berättelse</th>
            <th scope="col">Del</th>
            <th scope="col">Klan eller typ</th>
            <th scope="col">Läge</th>
            <th scope="col">Val</th>
            <th scope="col">Mänsklighet</th>
            <th scope="col">Senast</th>
          </tr>
        </thead>
        <tbody>
          {list.data.map((x) => (
            <tr key={x.run}>
              <th scope="row">
                <button className="btn btn-quiet utv-lank" onClick={() => props.setRun(x.run)}>
                  {x.player}
                </button>
              </th>
              <td>{storyTitle(x.story)}</td>
              <td>{groupName(x.era)}</td>
              <td>{x.clan ? groupName(x.clan) : groupName(x.kind)}</td>
              <td>{STATUS[x.status] ?? x.status}</td>
              <td>{x.choices}</td>
              <td>{x.humanity || ""}</td>
              <td className="t-ui-caption">{tid(x.last)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
