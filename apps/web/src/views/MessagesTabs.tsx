import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { Contact, Place } from "../lib/game.ts";
import { useOoc, useThreadPosts, type RecentScene, type SearchHit, type Thread } from "../lib/pilot.ts";
import { when } from "../lib/templates.ts";
import { rpc } from "../lib/rpc.ts";

const who = (c: Contact) => c.nickname ?? c.display_name ?? c.short_desc;

/* ---------- Grupper: kotterier och klanen ---------- */

export function ThreadsTab(props: {
  client: SupabaseClient;
  characterId: string;
  threads: Thread[];
  contacts: Contact[];
  onChanged: () => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const posts = useThreadPosts(props.client, props.characterId, open, tick);
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [invite, setInvite] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const call = async (path: string, b: unknown) => {
    const r = await callFn(props.client, path, b, { characterId: props.characterId });
    setMsg(r.ok ? null : r.error.detail);
    if (r.ok) {
      props.onChanged();
      setTick((t) => t + 1);
    }
    return r.ok;
  };
  const thread = props.threads.find((t) => t.id === open) ?? null;
  return (
    <div className="mk-col" style={{ gap: 12, marginTop: 16 }}>
      {msg && (
        <p className="t-blood" role="alert">
          {msg}
        </p>
      )}
      {props.threads.map((t) => (
        <div
          key={t.id}
          className="mk-card mk-row"
          style={{ justifyContent: "space-between", flexWrap: "wrap" }}
        >
          <button
            className="btn btn-quiet"
            onClick={() => setOpen(open === t.id ? null : t.id)}
            disabled={t.role === "invited"}
          >
            {t.name}
            {t.kind === "clan" && <span className="muted"> · klanen</span>}
            {t.last_post_at && <span className="muted"> · {when(t.last_post_at)}</span>}
          </button>
          {t.role === "invited" ? (
            <span className="mk-row">
              <span className="t-ui-caption muted">Inbjuden av {t.invited_by}</span>
              <button
                className="btn"
                onClick={() => call("messages/thread/answer", { threadId: t.id, action: "accept" })}
              >
                Gå med
              </button>
              <button
                className="btn btn-quiet"
                onClick={() => call("messages/thread/answer", { threadId: t.id, action: "decline" })}
              >
                Avböj
              </button>
            </span>
          ) : (
            t.kind === "coterie" && (
              <button
                className="btn btn-quiet"
                onClick={() => call("messages/thread/answer", { threadId: t.id, action: "mute" })}
              >
                {t.muted ? "Slå på besked" : "Tysta"}
              </button>
            )
          )}
        </div>
      ))}
      {thread && (
        <section className="mk-card mk-col">
          <h2 className="t-ui-heading">{thread.name}</h2>
          <div className="mk-row">
            <textarea
              className="field grow"
              rows={2}
              maxLength={4000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <button
              className="btn"
              disabled={!body.trim()}
              onClick={async () => {
                if (await call("messages/thread/post", { threadId: thread.id, body })) setBody("");
              }}
            >
              Skriv
            </button>
          </div>
          {posts.map((p) => (
            <div key={p.id}>
              <span className="t-ui-label">{p.mine ? "Du" : p.author}</span>{" "}
              <span className="t-ui-caption muted">{when(p.created_at)}</span>
              <p className="t-prose-small" style={{ margin: "2px 0 8px", whiteSpace: "pre-wrap" }}>
                {p.body}
              </p>
            </div>
          ))}
          {thread.role === "owner" && (
            <div className="mk-row">
              <select
                className="field"
                value={invite}
                onChange={(e) => setInvite(e.target.value)}
                aria-label="Bjud in"
              >
                <option value="">Bjud in …</option>
                {props.contacts
                  .filter((c) => c.name_known)
                  .map((c) => (
                    <option key={c.persona_id} value={c.persona_id}>
                      {who(c)}
                    </option>
                  ))}
              </select>
              <button
                className="btn btn-quiet"
                disabled={!invite}
                onClick={() => call("messages/thread/invite", { threadId: thread.id, personaId: invite })}
              >
                Bjud in
              </button>
            </div>
          )}
        </section>
      )}
      <div className="mk-row">
        <input
          className="field"
          placeholder="Namn på ett nytt kotteri"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          className="btn btn-quiet"
          disabled={name.trim().length < 2}
          onClick={async () => {
            if (await call("messages/thread/create", { name })) setName("");
          }}
        >
          Bilda kotteri
        </button>
      </div>
    </div>
  );
}

/* ---------- Scener: referat ---------- */

export function SummariesTab(props: { client: SupabaseClient; characterId: string; recent: RecentScene[] }) {
  const [scene, setScene] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="mk-col" style={{ gap: 12, marginTop: 16, maxWidth: 640 }}>
      <p className="t-prose-small muted">
        Ett referat går till alla som var med i scenen, under det namn du bar där. Det är din version av vad
        som hände.
      </p>
      <select className="field" value={scene} onChange={(e) => setScene(e.target.value)} aria-label="Scen">
        <option value="">Vilken scen …</option>
        {props.recent.map((r) => (
          <option key={r.scene_id} value={r.scene_id}>
            {r.place}, {when(r.left_at)}
          </option>
        ))}
      </select>
      <textarea
        className="field"
        aria-label="Referatet"
        rows={6}
        maxLength={4000}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <div className="mk-row">
        <button
          className="btn"
          disabled={!scene || body.trim().length < 10}
          onClick={async () => {
            const r = await callFn(
              props.client,
              "scenes/summary",
              { sceneId: scene, body },
              { characterId: props.characterId },
            );
            setMsg(r.ok ? "Referatet är skickat." : r.error.detail);
            if (r.ok) setBody("");
          }}
        >
          Skicka referat
        </button>
        {msg && <span className="t-ui-caption">{msg}</span>}
      </div>
    </div>
  );
}

/* ---------- Utanför roll ---------- */

const OOC_CHANNELS = [
  { id: "valkommen", label: "Välkommen" },
  { id: "hjalp", label: "Hjälp" },
  { id: "scensok", label: "Scensök" },
  { id: "allmant", label: "Allmänt" },
];

export function OocTab(props: { client: SupabaseClient }) {
  const [channel, setChannel] = useState("allmant");
  const [tick, setTick] = useState(0);
  const posts = useOoc(props.client, channel, tick);
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="mk-col" style={{ gap: 12, marginTop: 16, maxWidth: 680 }}>
      <p className="t-prose-small muted">
        Utanför roll. Här syns ditt signum, aldrig dina rollpersoners namn. Det som sägs här är inte kunskap i
        spelet.
      </p>
      <nav className="mk-row" role="tablist">
        {OOC_CHANNELS.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={channel === c.id}
            className={`mode${channel === c.id ? " on" : ""}`}
            onClick={() => setChannel(c.id)}
          >
            {c.label}
          </button>
        ))}
      </nav>
      <div className="mk-row">
        <input
          className="field grow"
          maxLength={2000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-label="Meddelande"
        />
        <button
          className="btn"
          disabled={!body.trim()}
          onClick={async () => {
            const r = await callFn(props.client, "messages/ooc", { channel, body });
            setMsg(r.ok ? null : r.error.detail);
            if (r.ok) {
              setBody("");
              setTick((t) => t + 1);
            }
          }}
        >
          Skicka
        </button>
      </div>
      {msg && <p className="t-blood">{msg}</p>}
      {posts.map((p) => (
        <div key={p.id} className="mk-ooc">
          <span className="t-ui-label">{p.signum}</span>{" "}
          <span className="t-ui-caption muted">{when(p.created_at)}</span>
          <div className="t-ui-body">{p.body}</div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Sök ---------- */

const KIND_LABEL: Record<string, string> = {
  scen: "Scen",
  brev: "Brev",
  tråd: "Grupp",
  lore: "Kunskap",
  kontakt: "Kontakt",
};

export function SearchTab(props: { client: SupabaseClient; characterId: string }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  return (
    <div className="mk-col" style={{ gap: 12, marginTop: 16, maxWidth: 680 }}>
      <form
        className="mk-row"
        onSubmit={async (e) => {
          e.preventDefault();
          const { data } = await rpc(props.client, "search_mine", {
            p_character: props.characterId,
            p_query: q,
          });
          setHits((data ?? []) as SearchHit[]);
        }}
      >
        <input
          className="field grow"
          placeholder="Minst tre tecken"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Sök"
        />
        <button className="btn" disabled={q.trim().length < 3}>
          Sök
        </button>
      </form>
      <p className="t-ui-caption muted">
        Du söker bara i det din rollperson själv har sett, fått eller skrivit.
      </p>
      {hits?.length === 0 && <p className="t-prose-small muted">Inget hittades.</p>}
      {hits?.map((h, i) => (
        <div key={i} className="mk-card">
          <div className="t-ui-caption muted">
            {KIND_LABEL[h.kind] ?? h.kind} · {h.title} · {when(h.at)}
          </div>
          <div className="t-prose-small">{h.snippet}</div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Möten ---------- */

export function MeetingForm(props: {
  client: SupabaseClient;
  characterId: string;
  places: Place[];
  contacts: Contact[];
  onDone: () => void;
}) {
  const [f, setF] = useState({
    title: "",
    description: "",
    placeId: "",
    newPlace: "",
    mood: "",
    startsAt: "",
    hours: 2,
    visibility: "invite" as "invite" | "public",
    invite: [] as string[],
  });
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="mk-card mk-col">
      <div className="t-ui-label">Ett möte</div>
      <p className="t-ui-caption muted">
        På en befintlig plats, eller på en plats som bara finns för mötet. Ett privat möte syns inte på kartan
        för andra.
      </p>
      <input
        className="field"
        placeholder="Titel"
        maxLength={80}
        value={f.title}
        onChange={(e) => setF({ ...f, title: e.target.value })}
      />
      <select
        className="field"
        value={f.placeId}
        onChange={(e) => setF({ ...f, placeId: e.target.value })}
        aria-label="Plats"
      >
        <option value="">En ny plats för mötet …</option>
        {props.places.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {!f.placeId && (
        <>
          <input
            className="field"
            placeholder="Till exempel: taket över garaget"
            maxLength={60}
            value={f.newPlace}
            onChange={(e) => setF({ ...f, newPlace: e.target.value })}
          />
          <input
            className="field"
            placeholder="Stämningen där"
            maxLength={200}
            value={f.mood}
            onChange={(e) => setF({ ...f, mood: e.target.value })}
          />
        </>
      )}
      <div className="mk-row" style={{ flexWrap: "wrap" }}>
        <input
          className="field"
          type="datetime-local"
          aria-label="När"
          value={f.startsAt}
          onChange={(e) => setF({ ...f, startsAt: e.target.value })}
        />
        <input
          className="field"
          type="number"
          min={1}
          max={12}
          value={f.hours}
          onChange={(e) => setF({ ...f, hours: Number(e.target.value) })}
          aria-label="Timmar"
        />
        <select
          className="field"
          aria-label="Vilka som får komma"
          value={f.visibility}
          onChange={(e) => setF({ ...f, visibility: e.target.value as "invite" | "public" })}
        >
          <option value="invite">Bara gäster</option>
          <option value="public">Öppet</option>
        </select>
      </div>
      {props.contacts
        .filter((c) => c.name_known)
        .map((c) => (
          <label key={c.persona_id} className="mk-row">
            <input
              type="checkbox"
              checked={f.invite.includes(c.persona_id)}
              onChange={(e) =>
                setF({
                  ...f,
                  invite: e.target.checked
                    ? [...f.invite, c.persona_id]
                    : f.invite.filter((x) => x !== c.persona_id),
                })
              }
            />
            {who(c)}
          </label>
        ))}
      <div className="mk-row">
        <button
          className="btn"
          disabled={f.title.trim().length < 3 || !f.startsAt || (!f.placeId && f.newPlace.trim().length < 2)}
          onClick={async () => {
            const r = await callFn(
              props.client,
              "city/meeting",
              { ...f, placeId: f.placeId || null, startsAt: new Date(f.startsAt).toISOString() },
              { characterId: props.characterId },
            );
            setMsg(r.ok ? "Mötet står i kalendern och gästerna har fått inbjudan." : r.error.detail);
            if (r.ok) props.onDone();
          }}
        >
          Bjud in
        </button>
        {msg && <span className="t-ui-caption">{msg}</span>}
      </div>
    </div>
  );
}
