import { KartBild } from "./KartBild.tsx";
import { Icon } from "@maskeraden/ui";
import { layoutMap } from "../lib/kartlayout.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { callFn } from "../lib/api.ts";
import type { CityMapData, Evidence, NewsItem, Settings, SheriffDesk, Summons, Wanted } from "../lib/del2.ts";
import type { Contact, HuntingGround, Place, SceneParticipant } from "../lib/game.ts";
import { when } from "../lib/templates.ts";

const who = (c: Contact) => c.nickname ?? c.display_name ?? c.short_desc;

/* ---------- Kartan ---------- */

const STATUS_FILL: Record<string, string> = {
  commons: "var(--brass)",
  domain: "var(--frost)",
  elysium: "var(--ink-muted)",
  vacant: "var(--surface-3)",
  contested: "var(--amber)",
  forbidden: "var(--blood)",
  prince: "var(--ink-faint)",
};
const STATUS_TEXT: Record<string, string> = {
  commons: "Allmänning",
  domain: "Domän",
  elysium: "Elysium",
  vacant: "Ledigt",
  contested: "Omstritt",
  forbidden: "Förbjudet",
  prince: "Furstens mark",
};

/** Stadens karta. Den visar platser och områden, aldrig var någon befinner sig. */
const RIGHTS_TEXT: Record<string, string> = {
  commons: "fri jakt",
  domain: "du jagar här",
  none: "ingen jakträtt",
  forbidden: "jakt förbjuden",
};

/** Det kartan behöver veta om nattens berättelser: var de finns och om de är öppna. */
export interface MapStory {
  id: string;
  title: string;
  area: string;
  status: string;
}

type MapFocus = { kind: "area" | "place"; id: string };

export function CityMap(props: {
  map: CityMapData | null;
  places: Place[];
  grounds: HuntingGround[];
  stories?: MapStory[] | null;
  onEnter: (placeId: string) => void;
  onStory?: (storyId: string) => void;
  busy: boolean;
}) {
  // Det muspekaren vilar på, och det som är fastnålat med ett klick. Pekskärmar har bara det senare.
  const [hover, setHover] = useState<MapFocus | null>(null);
  const [pinned, setPinned] = useState<MapFocus | null>(null);
  // Rutan ligger kvar ett ögonblick, så att muspekaren hinner flytta över till den.
  const leaving = useRef<number | null>(null);
  const enter = (f: MapFocus) => {
    if (leaving.current) window.clearTimeout(leaving.current);
    setHover(f);
  };
  const leave = () => {
    if (leaving.current) window.clearTimeout(leaving.current);
    leaving.current = window.setTimeout(() => setHover(null), 300);
  };
  // En fastnålad ruta stängs med Escape och med sin egen knapp (omtestet 7 december).
  // Escape och stängknappen lämnar fokus på markören som öppnade rutan, även när fokus var inne i rutan (NG2).
  const close = useCallback(() => {
    setPinned((p) => {
      if (p) window.setTimeout(() => document.getElementById(`kart-${p.kind}-${p.id}`)?.focus(), 0);
      return null;
    });
  }, []);
  useEffect(() => {
    if (!pinned) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [pinned, close]);
  if (!props.map) return <p className="muted">Hämtar kartan…</p>;
  const layout = layoutMap(props.map, props.places);
  const areas = props.map.areas
    .filter((a) => layout.areas.has(a.id))
    .map((a) => ({ ...a, x: layout.areas.get(a.id)!.x, y: layout.areas.get(a.id)!.y }));
  const shownPlaces = props.places
    .filter((p) => layout.places.has(p.id))
    .map((p) => ({ ...p, map_x: layout.places.get(p.id)!.x, map_y: layout.places.get(p.id)!.y }));
  const W = 800;
  const H = 480;
  const sx = (x: number) => (x / 100) * W;
  const sy = (y: number) => (y / 100) * H;
  const districts = props.map.districts.map((d) => {
    const pts = areas.filter((a) => a.district_id === d.id);
    if (pts.length === 0) return null;
    const xs = pts.map((p) => sx(p.x!));
    const ys = pts.map((p) => sy(p.y!));
    const pad = 60;
    return {
      ...d,
      x: Math.min(...xs) - pad,
      y: Math.min(...ys) - pad,
      w: Math.max(...xs) - Math.min(...xs) + pad * 2,
      h: Math.max(...ys) - Math.min(...ys) + pad * 2,
    };
  });
  const focus = hover ?? pinned;
  // Ett klick visar det som klickades, inte det muspekaren passerade nyss.
  const toggle = (f: MapFocus) => {
    if (leaving.current) window.clearTimeout(leaving.current);
    setHover(null);
    setPinned((p) => (p && p.kind === f.kind && p.id === f.id ? null : f));
  };
  const isOn = (kind: MapFocus["kind"], id: string) =>
    (pinned?.kind === kind && pinned.id === id) || (hover?.kind === kind && hover.id === id);

  // Informationsrutan: placeras vid platsen på kartan, eller under kartan på smala skärmar.
  let info: ReactNode = null;
  if (focus?.kind === "area") {
    const area = areas.find((a) => a.id === focus.id);
    if (area) {
      const ground = props.grounds.find((g) => g.area_id === area.id);
      const here = shownPlaces.filter((p) => p.area_id === area.id);
      const stories = (props.stories ?? []).filter((s) => s.area === area.name && s.status !== "resting");
      info = (
        <>
          <div className="t-title" style={{ fontSize: 20 }}>
            {area.name}
          </div>
          <div className="t-ui-caption muted">
            {STATUS_TEXT[area.status] ?? area.status}
            {area.mine ? " · din domän" : area.holder ? ` · ${area.holder}` : ""}
            {area.rights && ` · ${RIGHTS_TEXT[area.rights]}`}
            {ground && ` · jakt: ${ground.plenty}, ${ground.calm}`}
          </div>
          <p className="t-prose-small" style={{ margin: "6px 0" }}>
            {area.description}
          </p>
          {here.length > 0 && (
            <div className="mk-col" style={{ gap: 4 }}>
              <span className="t-ui-label">Platser</span>
              {here.map((p) => (
                <button
                  key={p.id}
                  className="btn btn-quiet kart-info-rad"
                  disabled={props.busy}
                  onClick={() => props.onEnter(p.id)}
                >
                  {p.name}
                  {p.is_elysium ? " · Elysium" : ""} <Icon name="arrow" />
                </button>
              ))}
            </div>
          )}
          {stories.length > 0 && (
            <div className="mk-col" style={{ gap: 4, marginTop: 6 }}>
              <span className="t-ui-label">I natt</span>
              {stories.map((s) => (
                <button
                  key={s.id}
                  className="btn btn-quiet kart-info-rad"
                  onClick={() => props.onStory?.(s.id)}
                >
                  {s.title} <Icon name="arrow" />
                </button>
              ))}
            </div>
          )}
        </>
      );
    }
  } else if (focus?.kind === "place") {
    const p = shownPlaces.find((x) => x.id === focus.id);
    if (p) {
      const area = areas.find((a) => a.id === p.area_id);
      info = (
        <>
          <div className="t-title" style={{ fontSize: 20 }}>
            {p.name}
          </div>
          <div className="t-ui-caption muted">
            {p.is_elysium ? "Elysium · ingen får lyfta en hand" : (PLACE_KIND[p.kind] ?? "Plats")}
            {area ? ` · ${area.name}` : ""}
          </div>
          {p.mood && (
            <p className="t-prose-small" style={{ margin: "6px 0" }}>
              {p.mood}
            </p>
          )}
          <button className="btn" disabled={props.busy} onClick={() => props.onEnter(p.id)}>
            Gå dit <Icon name="arrow" />
          </button>
        </>
      );
    }
  }

  return (
    <section style={{ marginBottom: 16 }}>
      <div className="kart-yta">
        <div className="map-frame kart-ram">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="group"
            aria-label="Karta över Vinterhamn"
            style={{ width: "100%" }}
            className="kart-svg"
          >
            <KartBild />
            {districts.map(
              (d) =>
                d && (
                  <text
                    key={d.id}
                    x={d.x + d.w / 2}
                    y={d.y + 22}
                    textAnchor="middle"
                    className="kart-stadsdel"
                  >
                    {d.name.toUpperCase()}
                  </text>
                ),
            )}
            {areas.map((a) => (
              <g
                key={a.id}
                id={`kart-area-${a.id}`}
                className={`kart-omrade${isOn("area", a.id) ? " on" : ""}`}
                onClick={() => toggle({ kind: "area", id: a.id })}
                onMouseEnter={() => enter({ kind: "area", id: a.id })}
                onMouseLeave={leave}
                role="button"
                tabIndex={0}
                aria-label={`${a.name}, ${STATUS_TEXT[a.status] ?? a.status}`}
                aria-pressed={pinned?.kind === "area" && pinned.id === a.id}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle({ kind: "area", id: a.id });
                  }
                }}
              >
                {/* Området tar emot klick på ringen och namnet, inte i mitten där platserna ligger (NG2). */}
                <circle
                  cx={sx(a.x!)}
                  cy={sy(a.y!)}
                  r={40}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={16}
                  pointerEvents="stroke"
                />
                <circle
                  cx={sx(a.x!)}
                  cy={sy(a.y!)}
                  r={40}
                  pointerEvents="none"
                  fill={STATUS_FILL[a.status] ?? "var(--surface-2)"}
                  fillOpacity={0.22}
                  stroke={a.mine ? "var(--brass)" : (STATUS_FILL[a.status] ?? "var(--line)")}
                  strokeWidth={a.mine ? 3 : 1.4}
                  strokeDasharray={a.status === "vacant" ? "5 4" : undefined}
                />
                <text x={sx(a.x!)} y={sy(a.y!) + 58} textAnchor="middle" className="kart-namn">
                  {a.name}
                </text>
              </g>
            ))}
            {shownPlaces.map((p) => (
              <g
                key={p.id}
                id={`kart-place-${p.id}`}
                className={`kart-plats${isOn("place", p.id) ? " on" : ""}`}
                onClick={() => toggle({ kind: "place", id: p.id })}
                onMouseEnter={() => enter({ kind: "place", id: p.id })}
                onMouseLeave={leave}
                role="button"
                tabIndex={0}
                aria-label={`${p.name}: visa mer`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle({ kind: "place", id: p.id });
                  }
                }}
              >
                {/* Markören och namnet är en gemensam träffyta, minst 32 px hög (NG2). */}
                <rect
                  className="kart-traff"
                  x={p.map_x! > 70 ? sx(p.map_x!) - 14 - labelWidth(p.name) : sx(p.map_x!) - 12}
                  y={sy(p.map_y!) - 16}
                  width={labelWidth(p.name) + 26}
                  height={32}
                  rx={4}
                />
                <g transform={`translate(${sx(p.map_x!)} ${sy(p.map_y!)})`} pointerEvents="none">
                  <rect
                    x={-7}
                    y={-7}
                    width={14}
                    height={14}
                    transform="rotate(45)"
                    className="kart-plats-markor"
                  />
                </g>
                {/* Namnet ligger på den sida där det får plats, så att det inte klipps mot kanten (granskningens F6). */}
                <text
                  x={sx(p.map_x!) + (p.map_x! > 70 ? -14 : 14)}
                  y={sy(p.map_y!) + 5}
                  textAnchor={p.map_x! > 70 ? "end" : "start"}
                  className="kart-platsnamn"
                  pointerEvents="none"
                >
                  {p.name}
                </text>
              </g>
            ))}
          </svg>
        </div>
        {/* Rutan står bredvid kartan på bred skärm och under den på smal, så att den aldrig skymmer en markör (NG2). */}
        <div
          className={`mk-card kart-info${info ? "" : " tom"}`}
          role="region"
          aria-label="Om stället på kartan"
          aria-live="polite"
          onMouseEnter={() => leaving.current && window.clearTimeout(leaving.current)}
          onMouseLeave={leave}
        >
          {info ? (
            <>
              {pinned && !hover && (
                <button
                  type="button"
                  className="btn btn-quiet kart-info-stang"
                  aria-label="Stäng rutan"
                  onClick={close}
                >
                  ×
                </button>
              )}
              {info}
            </>
          ) : (
            <p className="t-ui-caption muted" style={{ margin: 0 }}>
              Välj ett område eller en plats.
            </p>
          )}
        </div>
      </div>
      <p className="kart-instruktion muted">
        Välj en plats på kartan eller i listan. Enter öppnar. Escape stänger.
      </p>
    </section>
  );
}

/** Ungefärlig bredd på ett platsnamn i kartans typsnitt, för träffytan. */
function labelWidth(name: string): number {
  return Math.round(name.length * 8.6);
}

const PLACE_KIND: Record<string, string> = {
  permanent: "Plats",
  club: "Klubb",
  elysium: "Elysium",
  planned: "Planerad plats",
};

/* ---------- I scenen: iaktta och sidorum ---------- */

export function ObservePanel(props: {
  client: SupabaseClient;
  characterId: string;
  sceneId: string;
  others: SceneParticipant[];
  onMoved: () => void;
}) {
  const [layers, setLayers] = useState<{ who: string; lines: string[] } | null>(null);
  const [pick, setPick] = useState<string[]>([]);
  const [room, setRoom] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="mk-card mk-col">
      <h2 className="t-ui-heading">Iaktta och dra er undan</h2>
      {props.others.map((o) => (
        <div key={o.persona_id} className="mk-row" style={{ justifyContent: "space-between" }}>
          <label className="mk-row">
            <input
              type="checkbox"
              checked={pick.includes(o.persona_id)}
              onChange={(e) =>
                setPick(e.target.checked ? [...pick, o.persona_id] : pick.filter((x) => x !== o.persona_id))
              }
            />
            {o.label}
          </label>
          <button
            className="btn btn-quiet"
            onClick={async () => {
              const r = await callFn<{ short: { text: string }[]; more: { text: string }[] }>(
                props.client,
                "scenes/describe",
                { sceneId: props.sceneId, personaId: o.persona_id },
                { characterId: props.characterId },
              );
              if (r.ok)
                setLayers({ who: o.label, lines: [...r.data.short, ...r.data.more].map((l) => l.text) });
              else setMsg(r.error.detail);
            }}
          >
            Iaktta
          </button>
        </div>
      ))}
      {layers && (
        <div className="t-prose-small">
          <b>{layers.who}</b>
          {layers.lines.map((l, i) => (
            <p key={i} style={{ margin: "4px 0" }}>
              {l}
            </p>
          ))}
        </div>
      )}
      <div className="mk-row">
        <input
          className="field grow"
          placeholder="Sidorummets namn, till exempel bakrummet"
          maxLength={60}
          value={room}
          onChange={(e) => setRoom(e.target.value)}
        />
        <button
          className="btn btn-quiet"
          disabled={pick.length === 0 || room.trim().length < 2}
          onClick={async () => {
            const r = await callFn(
              props.client,
              "scenes/side-room",
              { sceneId: props.sceneId, name: room, personaIds: pick },
              { characterId: props.characterId },
            );
            if (r.ok) {
              setPick([]);
              setRoom("");
              const d = r.data as { sceneId: string | null; invited: number };
              setMsg(
                d.invited > 0
                  ? d.sceneId
                    ? "Ni har dragit er undan. De andra du bjöd in får frågan och kommer efter om de vill."
                    : "Du har bjudit in. Den som säger ja följer med dig in i sidorummet."
                  : null,
              );
              props.onMoved();
            } else setMsg(r.error.detail);
          }}
        >
          Dra er undan
        </button>
      </div>
      <p className="t-ui-caption muted">
        De du väljer får frågan och säger själva ja eller nej. De som stannar ser er gå, men hör inte vad som
        sägs i sidorummet.
      </p>
      {msg && (
        <p className="t-prose-small" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}

/* ---------- Hovet för alla: tips, audiens, kallelser och efterlysningar ---------- */

export function CourtAccess(props: {
  client: SupabaseClient;
  characterId: string;
  summons: Summons[];
  wanted: Wanted[];
  onChanged: () => void;
}) {
  const [tip, setTip] = useState({ body: "", anonymous: true });
  const [audience, setAudience] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const call = async (path: string, body: unknown, ok: string) => {
    const r = await callFn(props.client, path, body, { characterId: props.characterId });
    setMsg(r.ok ? ok : r.error.detail);
    if (r.ok) props.onChanged();
    return r.ok;
  };
  return (
    <div className="mk-col" style={{ gap: 16, marginTop: 16 }}>
      {msg && <p className="t-prose-small">{msg}</p>}
      {props.summons.map((s) => (
        <div key={s.case_id} className="mk-card official">
          <div className="t-ui-label">Kallelse från {s.by_label}</div>
          <p className="t-prose-small">{s.reason}</p>
          <div className="t-ui-caption t-amber">
            Svara senast {when(s.deadline)}. Att utebli är ett brott i sig.
          </div>
          <button
            className="btn"
            onClick={() => {
              const text = window.prompt("Ditt svar till hovet");
              if (text) void call("court/answer", { caseId: s.case_id, text }, "Ditt svar är lämnat.");
            }}
          >
            Inställ dig
          </button>
        </div>
      ))}
      {props.wanted.length > 0 && (
        <div className="mk-card">
          <div className="t-ui-label">Efterlysta</div>
          {props.wanted.map((w) => (
            <p key={w.id} className="t-prose-small" style={{ margin: "4px 0" }}>
              {w.label} · nivå {w.level}: {w.reason} <span className="muted">({w.issued_by})</span>
            </p>
          ))}
        </div>
      )}
      <div className="mk-card mk-col" id="tips">
        <div className="t-ui-label">Ett tips till sheriffen</div>
        <textarea
          id="tips-text"
          className="field"
          aria-label="Tipset"
          rows={2}
          maxLength={2000}
          value={tip.body}
          onChange={(e) => setTip({ ...tip, body: e.target.value })}
        />
        <label className="mk-row">
          <input
            type="checkbox"
            checked={tip.anonymous}
            onChange={(e) => setTip({ ...tip, anonymous: e.target.checked })}
          />
          Utan avsändare
        </label>
        <button
          className="btn btn-quiet"
          disabled={tip.body.trim().length < 5}
          onClick={async () => {
            if (await call("court/tip", tip, "Tipset har nått sheriffen.")) setTip({ ...tip, body: "" });
          }}
        >
          Skicka
        </button>
      </div>
      <div className="mk-card mk-col" id="audiens">
        <div className="t-ui-label">Begär audiens hos fursten</div>
        <textarea
          id="audiens-text"
          className="field"
          aria-label="Ditt ärende till fursten"
          rows={2}
          maxLength={2000}
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
        />
        <button
          className="btn btn-quiet"
          disabled={audience.trim().length < 10}
          onClick={async () => {
            if (await call("court/audience", { text: audience }, "Din begäran ligger hos hovet."))
              setAudience("");
          }}
        >
          Begär audiens
        </button>
      </div>
    </div>
  );
}

/* ---------- Sheriffens skrivbord ---------- */

export function SheriffTab(props: {
  client: SupabaseClient;
  characterId: string;
  desk: SheriffDesk;
  evidence: Evidence[];
  map: CityMapData | null;
  places: Place[];
  contacts: Contact[];
  onChanged: () => void;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [area, setArea] = useState("");
  const [place, setPlace] = useState("");
  const [person, setPerson] = useState("");
  const call = async <T,>(path: string, body: unknown) => {
    const r = await callFn<T>(props.client, path, body, { characterId: props.characterId });
    if (r.ok) props.onChanged();
    else setMsg(r.error.detail);
    return r.ok ? r.data : null;
  };
  const known = props.contacts;
  return (
    <div className="mk-col" style={{ gap: 16, marginTop: 16 }}>
      {msg && (
        <p className="t-prose-small" role="status" style={{ whiteSpace: "pre-wrap" }}>
          {msg}
        </p>
      )}
      <section className="mk-card mk-col">
        <h2 className="t-ui-heading">Hundar</h2>
        <p className="t-ui-caption muted">
          En hund vaktar en stadsdel och rapporterar spår till dig. Du kan ha Status + 1.
        </p>
        {props.map?.districts.map((d) => {
          const placed = props.desk.hounds.some((h) => h.district_id === d.id);
          return (
            <div key={d.id} className="mk-row" style={{ justifyContent: "space-between" }}>
              <span>{d.name}</span>
              <button
                className="btn btn-quiet"
                onClick={() => call("sheriff/hound", { districtId: d.id, remove: placed })}
              >
                {placed ? "Kalla hem" : "Placera hund"}
              </button>
            </div>
          );
        })}
      </section>
      <section className="mk-card mk-col">
        <h2 className="t-ui-heading">Utred</h2>
        <div className="mk-row" style={{ flexWrap: "wrap" }}>
          <select
            className="field"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            aria-label="Område"
          >
            <option value="">Område …</option>
            {props.map?.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <button
            className="btn btn-quiet"
            disabled={!area}
            onClick={async () => {
              const r = await call<{ found: { summary: string; points_to: string | null }[] }>(
                "sheriff/investigate",
                { areaId: area },
              );
              if (r)
                setMsg(
                  r.found.length
                    ? r.found
                        .map((f) => `${f.summary}${f.points_to ? `. Spåren pekar på ${f.points_to}.` : ""}`)
                        .join("\n")
                    : "Platsen ger ingenting i natt.",
                );
            }}
          >
            Undersök brottsplats (1 timme)
          </button>
        </div>
        <div className="mk-row" style={{ flexWrap: "wrap" }}>
          <select
            className="field"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            aria-label="Plats"
          >
            <option value="">Plats …</option>
            {props.places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            className="btn btn-quiet"
            disabled={!place}
            onClick={async () => {
              const r = await call<{ seen: { label: string; last_seen: string }[] }>("sheriff/register", {
                placeId: place,
              });
              if (r)
                setMsg(
                  r.seen.length
                    ? `Synliga där de senaste nätterna:\n${r.seen.map((s) => `${s.label}, ${when(s.last_seen)}`).join("\n")}`
                    : "Registren ger ingenting.",
                );
            }}
          >
            Korsreferera register (1 timme)
          </button>
        </div>
      </section>
      <section className="mk-card mk-col">
        <h2 className="t-ui-heading">Efterlysa eller kalla</h2>
        <select className="field" value={person} onChange={(e) => setPerson(e.target.value)} aria-label="Vem">
          <option value="">Vem …</option>
          {known.map((c) => (
            <option key={c.persona_id} value={c.persona_id}>
              {who(c)}
            </option>
          ))}
        </select>
        <div className="mk-row" style={{ flexWrap: "wrap" }}>
          {[1, 2, 3].map((level) => (
            <button
              key={level}
              className="btn btn-quiet"
              disabled={!person}
              onClick={() => {
                const reason = window.prompt("Varför efterlyses personen?");
                if (reason) void call("sheriff/wanted", { personaId: person, level, reason });
              }}
            >
              Efterlys, nivå {level}
            </button>
          ))}
          <button
            className="btn btn-quiet"
            disabled={!person}
            onClick={() => {
              const reason = window.prompt("Vad gäller förhöret?");
              if (reason) void call("sheriff/summon", { personaId: person, reason });
            }}
          >
            Kalla till förhör
          </button>
        </div>
      </section>
      <section className="mk-card mk-col">
        <h2 className="t-ui-heading">Bevisarkivet</h2>
        {props.evidence.length === 0 && <p className="t-prose-small muted">Inga bevis än.</p>}
        {props.evidence.map((e) => (
          <div key={e.id} className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <span className="t-prose-small">
              {e.summary}
              {e.points_to && ` · pekar på ${e.points_to}`} <span className="muted">({e.source})</span>
            </span>
            {e.points_to && (
              <button
                className="btn btn-quiet"
                onClick={() => {
                  const text = window.prompt("Anklagelsen inför fursten");
                  if (text) void call("sheriff/accuse", { evidenceId: e.id, text });
                }}
              >
                Lägg fram
              </button>
            )}
          </div>
        ))}
      </section>
      <section className="mk-card mk-col">
        <h2 className="t-ui-heading">Tips och kallelser</h2>
        {props.desk.tips.map((t) => (
          <p key={t.id} className="t-prose-small" style={{ margin: "4px 0" }}>
            ”{t.body}”{" "}
            <span className="muted">
              {t.from ?? "utan avsändare"}, {when(t.at)}
            </span>
          </p>
        ))}
        {props.desk.summons.map((s) => (
          <p key={s.id} className="t-prose-small" style={{ margin: "4px 0" }}>
            {s.who}: {s.reason} · {s.status === "open" ? `svar senast ${when(s.deadline)}` : s.answer}
          </p>
        ))}
      </section>
    </div>
  );
}

/* ---------- I natt: nyhetsflödet ---------- */

export function NewsFeed(props: { news: NewsItem[] }) {
  if (props.news.length === 0) return null;
  return (
    <>
      <div className="overline" style={{ marginTop: 32 }}>
        I tidningen
      </div>
      <div className="mk-col" style={{ maxWidth: 640, marginTop: 8 }}>
        {props.news.slice(0, 5).map((n, i) => (
          <article key={i} className="mk-card newspaper world-human">
            <div className="newspaper-masthead">
              <span>{n.medium}</span>
              <span>
                {n.area ? `${n.area} · ` : ""}
                {when(n.created_at)}
              </span>
            </div>
            {Date.now() - new Date(n.created_at).getTime() < 24 * 3600 * 1000 && (
              <span className="newspaper-new">Nytt i natt</span>
            )}
            <div className="newspaper-headline">{n.headline}</div>
            <p className="t-prose-small newspaper-body">{n.body}</p>
          </article>
        ))}
      </div>
    </>
  );
}

/* ---------- Rollbladet: berättelser, konsekvensnivå och blockeringar ---------- */

const LEVELS = [
  {
    level: 1,
    label: "Skyddad",
    help: "Skada, förlorade föremål, status och exil. Aldrig dvala eller slutgiltig död.",
  },
  { level: 2, label: "Standard", help: "Som skyddad, plus dvala och fångenskap i högst ett kapitel." },
  {
    level: 3,
    label: "Allt på spel",
    help: "Som standard, plus slutgiltig död efter spelledarens godkännande.",
  },
];

export function SettingsPanel(props: {
  client: SupabaseClient;
  characterId: string;
  settings: Settings | null;
  onChanged: () => void;
}) {
  const s = props.settings;
  const [story, setStory] = useState<{ official: string; trueStory: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const current = story ?? { official: s?.story?.official ?? "", trueStory: s?.story?.true_story ?? "" };
  const call = async (path: string, body: unknown, ok: string) => {
    const r = await callFn<Record<string, unknown>>(props.client, path, body, {
      characterId: props.characterId,
    });
    setMsg(r.ok ? ok : r.error.detail);
    if (r.ok) props.onChanged();
  };
  if (!s) return null;
  return (
    <section style={{ marginTop: 40 }} className="mk-col">
      <h2 className="t-display-l" style={{ fontSize: 28 }}>
        Berättelsen och gränserna
      </h2>
      {msg && <p className="t-prose-small">{msg}</p>}
      <div className="mk-card mk-col">
        <div className="t-ui-label">Officiell berättelse</div>
        <p className="t-ui-caption muted">
          Det du säger om dig själv till andra. Den som vet ditt namn kan läsa den.
        </p>
        <textarea
          className="field"
          aria-label="Officiell berättelse"
          rows={4}
          maxLength={4000}
          value={current.official}
          onChange={(e) => setStory({ ...current, official: e.target.value })}
        />
        <div className="t-ui-label">Sann berättelse</div>
        <p className="t-ui-caption muted">
          Vad som faktiskt hände. Bara du och spelledningen ser den. Skillnaden är spelbar.
        </p>
        <textarea
          className="field"
          aria-label="Sann berättelse"
          rows={4}
          maxLength={8000}
          value={current.trueStory}
          onChange={(e) => setStory({ ...current, trueStory: e.target.value })}
        />
        <button
          className="btn"
          onClick={() => call("characters/story", current, "Berättelserna är sparade.")}
        >
          Spara
        </button>
      </div>
      <div className="mk-card mk-col">
        <div className="t-ui-label">Konsekvensnivå</div>
        {LEVELS.map((l) => (
          <label key={l.level} className="mk-row" style={{ alignItems: "flex-start" }}>
            <input
              type="radio"
              name="consequence"
              checked={s.consequence_level === l.level}
              onChange={() =>
                call("characters/consequence", { level: l.level }, "Konsekvensnivån är ändrad.")
              }
            />
            <span>
              <b>{l.label}</b> <span className="t-ui-caption muted">{l.help}</span>
            </span>
          </label>
        ))}
        {s.consequence_pending && (
          <p className="t-ui-caption t-amber">
            Sänks till {LEVELS[s.consequence_pending - 1]?.label.toLowerCase()} från{" "}
            {when(s.consequence_from ?? "")}.
          </p>
        )}
      </div>
      {s.blocked.length > 0 && (
        <div className="mk-card mk-col">
          <div className="t-ui-label">Blockerade</div>
          {s.blocked.map((b) => (
            <div key={b.persona_id} className="mk-row" style={{ justifyContent: "space-between" }}>
              <span>{b.label}</span>
              <button
                className="btn btn-quiet"
                onClick={() =>
                  call("characters/block", { personaId: b.persona_id, block: false }, "Blockeringen är hävd.")
                }
              >
                Häv
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
