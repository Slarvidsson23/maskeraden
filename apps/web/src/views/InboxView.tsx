import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { callFn } from "../lib/api.ts";
import type { CalendarEvent, Letter, Rumor } from "../lib/city.ts";
import type { Contact, Place } from "../lib/game.ts";
import { Q } from "../lib/queries.ts";
import { rpc } from "../lib/rpc.ts";
import type { RecentScene, Thread } from "../lib/pilot.ts";
import { render, when, type Observation } from "../lib/templates.ts";
import { MeetingForm, OocTab, SearchTab, SummariesTab, ThreadsTab } from "./MessagesTabs.tsx";

export type InboxTab = "notices" | "letters" | "rumors" | "calendar" | "groups" | "scenes" | "ooc" | "search";
const TABS: { id: InboxTab; label: string }[] = [
  { id: "notices", label: "Meddelanden" },
  { id: "letters", label: "Brev" },
  { id: "rumors", label: "Rykten" },
  { id: "groups", label: "Grupper" },
  { id: "calendar", label: "Kalender" },
  { id: "scenes", label: "Referat" },
  { id: "ooc", label: "Utanför roll" },
  { id: "search", label: "Sök" },
];

/** Inkorgen: meddelanden, brev, rykten och nattens kalender. */
export function InboxView(props: {
  client: SupabaseClient;
  characterId: string;
  letters: Letter[] | null;
  rumors: Rumor[] | null;
  events: CalendarEvent[] | null;
  contacts: Contact[] | null;
  places: Place[];
  threads: Thread[];
  recent: RecentScene[];
  onChanged: () => void;
  /** Fliken som öppnas, till exempel Kalender när spelaren kommer från ett evenemang i I natt. */
  initialTab?: InboxTab;
  /** Anropas när spelaren byter flik, så att adressen följer med. */
  onTab?: (t: InboxTab) => void;
  /** Anropas när visade poster har markerats som lästa, så att räknarna uppdateras. */
  onRead?: () => void;
}) {
  const [tab, setTab] = useState<InboxTab>(props.initialTab ?? "notices");
  const known = (props.contacts ?? []).filter((c) => c.name_known);
  const call = async (path: string, body: unknown) => {
    const r = await callFn(props.client, path, body, { characterId: props.characterId });
    if (r.ok) props.onChanged();
    return r.ok ? null : r.error.detail;
  };
  return (
    <section>
      <div className="overline">Inkorg</div>
      <h1 className="t-display-l" style={{ margin: "6px 0 16px" }}>
        Det som når dig
      </h1>
      <nav className="mk-row staff-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`mode${tab === t.id ? " on" : ""}`}
            onClick={() => {
              setTab(t.id);
              props.onTab?.(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>
      {tab === "notices" && (
        <Notices client={props.client} characterId={props.characterId} onRead={props.onRead} />
      )}
      {tab === "letters" && <Letters letters={props.letters} known={known} call={call} />}
      {tab === "rumors" && <Rumors rumors={props.rumors} known={known} call={call} />}
      {tab === "calendar" && (
        <>
          <Calendar events={props.events} known={known} places={props.places} call={call} />
          <div style={{ marginTop: 16 }}>
            <MeetingForm
              client={props.client}
              characterId={props.characterId}
              places={props.places}
              contacts={props.contacts ?? []}
              onDone={props.onChanged}
            />
          </div>
        </>
      )}
      {tab === "groups" && (
        <ThreadsTab
          client={props.client}
          characterId={props.characterId}
          threads={props.threads}
          contacts={props.contacts ?? []}
          onChanged={props.onChanged}
        />
      )}
      {tab === "scenes" && (
        <SummariesTab client={props.client} characterId={props.characterId} recent={props.recent} />
      )}
      {tab === "ooc" && <OocTab client={props.client} />}
      {tab === "search" && <SearchTab client={props.client} characterId={props.characterId} />}
    </section>
  );
}

type Call = (path: string, body: unknown) => Promise<string | null>;

/**
 * Det som når rollpersonen personligen: krokar, kallelser, beslut vid hovet, svar och tips. Det är det
 * inkorgens räknare räknar, så det måste också gå att läsa här.
 */
function Notices(props: { client: SupabaseClient; characterId: string; onRead?: () => void }) {
  const [items, setItems] = useState<Observation[] | null>(null);
  useEffect(() => {
    let live = true;
    void props.client
      .from("observation")
      .select(Q.observation)
      .eq("recipient_character_id", props.characterId)
      .eq("channel", "inbox")
      .order("id", { ascending: false })
      .limit(50)
      .then(async ({ data }) => {
        if (!live) return;
        const rows = (data ?? []) as Observation[];
        setItems(rows);
        // Markera just de poster som nu visas som lästa. "Nytt" står kvar tills vyn lämnas.
        const shown = rows.filter((o) => !o.read_at).map((o) => o.id);
        if (shown.length > 0) {
          await rpc(props.client, "mark_read_ids", { p_character: props.characterId, p_ids: shown });
          props.onRead?.();
        }
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.client, props.characterId]);
  return (
    <div className="mk-col" style={{ gap: 12, marginTop: 16, maxWidth: 680 }}>
      {items === null && <p className="muted">Hämtar…</p>}
      {items?.length === 0 && <p className="t-prose muted">Inget har nått dig än.</p>}
      {items?.map((o) => (
        <article key={o.id} className={`mk-card${o.read_at ? "" : " is-new"}`}>
          <div className="t-ui-caption muted">
            {!o.read_at && <span className="new-mark">Nytt · </span>}
            {when(o.observed_at)}
          </div>
          <p className="t-prose" style={{ margin: "4px 0 0", whiteSpace: "pre-wrap" }}>
            {render(o).text}
          </p>
        </article>
      ))}
    </div>
  );
}

const who = (c: Contact) => c.nickname ?? c.display_name ?? c.short_desc;

function Letters(props: { letters: Letter[] | null; known: Contact[]; call: Call }) {
  const [to, setTo] = useState("");
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    const e = await props.call("city/letters/send", { toPersonaId: to, body });
    setBusy(false);
    if (e) setMsg(e);
    else {
      setBody("");
      setMsg("Brevet är på väg. Det når fram inom en kvart.");
    }
  }

  return (
    <div className="mk-col" style={{ gap: 16, marginTop: 16 }}>
      <div className="mk-card mk-col">
        <div className="t-ui-label">Skriv ett brev</div>
        {props.known.length === 0 ? (
          <p className="t-prose-small muted">Du kan bara skriva till den vars namn du vet.</p>
        ) : (
          <>
            <select
              className="field"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              aria-label="Mottagare"
            >
              <option value="">Till …</option>
              {props.known.map((c) => (
                <option key={c.persona_id} value={c.persona_id}>
                  {who(c)}
                </option>
              ))}
            </select>
            <textarea
              className="field"
              rows={5}
              maxLength={4000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              aria-label="Brevet"
            />
            <div className="mk-row">
              <button className="btn" disabled={busy || !to || !body.trim()} onClick={send}>
                Skicka med bud
              </button>
              {msg && <span className="t-ui-caption muted">{msg}</span>}
            </div>
          </>
        )}
      </div>
      {props.letters === null && <p className="muted">Hämtar…</p>}
      {props.letters?.length === 0 && <p className="t-prose muted">Inga brev än.</p>}
      {props.letters?.map((l) => (
        <article key={`${l.direction}-${l.id}`} className="mk-card">
          <div className="t-ui-caption muted">
            {l.direction === "in" ? `Från ${l.other_label}` : `Till ${l.other_label}`} · {when(l.sent_at)}
            {l.direction === "out" && !l.delivered_at && " · på väg"}
          </div>
          <p className="t-prose" style={{ whiteSpace: "pre-wrap" }}>
            {l.body}
          </p>
        </article>
      ))}
    </div>
  );
}

function Rumors(props: { rumors: Rumor[] | null; known: Contact[]; call: Call }) {
  const [passing, setPassing] = useState<Rumor | null>(null);
  const [to, setTo] = useState("");
  const [claim, setClaim] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function pass() {
    if (!passing) return;
    const e = await props.call("city/rumors/tell", {
      parentVersionId: passing.version_id,
      claim,
      source: passing.told_by_me ? passing.source_claim : passing.teller,
      toPersonaId: to,
    });
    if (e) setMsg(e);
    else {
      setPassing(null);
      setMsg("Ryktet har fått nya öron.");
    }
  }

  return (
    <div className="mk-col" style={{ gap: 16, marginTop: 16 }}>
      <p className="t-prose-small muted" style={{ maxWidth: 560 }}>
        Rykten byter form när de förs vidare. Du ser bara vem som berättade för dig, aldrig vem som började. I
        en scen kan du själv sätta ett rykte i omlopp.
      </p>
      {msg && <p className="t-ui-caption">{msg}</p>}
      {props.rumors === null && <p className="muted">Hämtar…</p>}
      {props.rumors?.length === 0 && <p className="t-prose muted">Du har inte hört något än.</p>}
      {props.rumors?.map((r) => (
        <article key={`${r.version_id}-${r.told_by_me}`} className="mk-card">
          <p className="t-prose" style={{ margin: 0 }}>
            ”{r.claim}”
          </p>
          <div className="t-ui-caption muted">
            {r.told_by_me ? "Du berättade det" : `Hört från ${r.teller}`}
            {r.source_claim && ` · enligt ${r.source_claim}`} · {when(r.happened_at)}
          </div>
          {passing?.version_id === r.version_id ? (
            <div className="mk-col" style={{ marginTop: 8 }}>
              <select
                className="field"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                aria-label="Till vem"
              >
                <option value="">Berätta för …</option>
                {props.known.map((c) => (
                  <option key={c.persona_id} value={c.persona_id}>
                    {who(c)}
                  </option>
                ))}
              </select>
              <textarea
                className="field"
                rows={3}
                maxLength={600}
                value={claim}
                onChange={(e) => setClaim(e.target.value)}
                aria-label="Med dina ord"
              />
              <div className="mk-row">
                <button className="btn btn-quiet" onClick={() => setPassing(null)}>
                  Avbryt
                </button>
                <button className="btn" disabled={!to || claim.trim().length < 5} onClick={pass}>
                  För vidare
                </button>
              </div>
            </div>
          ) : (
            <button
              className="btn btn-quiet"
              onClick={() => {
                setPassing(r);
                setClaim(r.claim);
                setMsg(null);
              }}
            >
              För vidare
            </button>
          )}
        </article>
      ))}
    </div>
  );
}

const RSVP: { id: "yes" | "maybe" | "no" | "proxy"; label: string }[] = [
  { id: "yes", label: "Kommer" },
  { id: "maybe", label: "Kanske" },
  { id: "no", label: "Kommer inte" },
  { id: "proxy", label: "Skickar ombud" },
];
const ANSWER: Record<string, string> = {
  yes: "kommer",
  maybe: "kanske",
  no: "kommer inte",
  proxy: "skickar ombud",
  propose: "föreslår en annan tid",
};

function Calendar(props: { events: CalendarEvent[] | null; known: Contact[]; places: Place[]; call: Call }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    placeId: "",
    title: "",
    description: "",
    startsAt: "",
    hours: 3,
    visibility: "public" as "public" | "invite",
    invite: [] as string[],
  });
  const [msg, setMsg] = useState<string | null>(null);

  async function create() {
    const e = await props.call("city/events/create", { ...f, startsAt: new Date(f.startsAt).toISOString() });
    if (e) setMsg(e);
    else {
      setOpen(false);
      setMsg("Evenemanget står i kalendern.");
    }
  }

  return (
    <div className="mk-col" style={{ gap: 16, marginTop: 16 }}>
      {msg && <p className="t-ui-caption">{msg}</p>}
      {props.events === null && <p className="muted">Hämtar…</p>}
      {props.events?.length === 0 && <p className="t-prose muted">Inget planerat de närmaste nätterna.</p>}
      {props.events?.map((e) => (
        <article key={e.id} id={`event-${e.id}`} className="mk-card">
          <div className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <div>
              <div className="t-title" style={{ fontSize: 22 }}>
                {e.title}
              </div>
              <div className="t-ui-caption muted">
                {when(e.starts_at)} · {e.place} · värd: {e.host}
                {e.visibility === "invite" && " · bara inbjudna"}
              </div>
            </div>
            {e.going !== null && (
              <span className="chip chip-brass">
                {e.going} kommer{e.maybe ? `, ${e.maybe} kanske` : ""}
              </span>
            )}
          </div>
          {e.description && <p className="t-prose-small">{e.description}</p>}
          {!e.is_host && (
            <div className="mk-row" role="group" aria-label="Svar">
              {RSVP.map((r) => (
                <button
                  key={r.id}
                  className={`mode${e.my_status === r.id ? " on" : ""}`}
                  aria-pressed={e.my_status === r.id}
                  onClick={async () =>
                    setMsg(await props.call("city/events/rsvp", { eventId: e.id, status: r.id }))
                  }
                >
                  {r.label}
                </button>
              ))}
              <button
                className={`mode${e.my_status === "propose" ? " on" : ""}`}
                onClick={async () => {
                  const t = window.prompt("Vilken tid föreslår du? (ÅÅÅÅ-MM-DD TT:MM)");
                  if (!t) return;
                  const d = new Date(t.replace(" ", "T"));
                  if (Number.isNaN(d.getTime())) return setMsg("Tiden gick inte att läsa.");
                  setMsg(
                    await props.call("city/events/rsvp", {
                      eventId: e.id,
                      status: "propose",
                      proposedAt: d.toISOString(),
                    }),
                  );
                }}
              >
                Föreslå annan tid
              </button>
            </div>
          )}
          {e.is_host && e.answers && e.answers.length > 0 && (
            <ul className="t-prose-small">
              {e.answers.map((a, i) => (
                <li key={i}>
                  {a.who}: {ANSWER[a.status] ?? a.status}
                  {a.proposed_at && ` (${when(a.proposed_at)})`}
                  {a.note && ` ”${a.note}”`}
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
      {open ? (
        <div className="mk-card mk-col">
          <div className="t-ui-label">Bjud in till något</div>
          <select
            className="field"
            value={f.placeId}
            onChange={(e) => setF({ ...f, placeId: e.target.value })}
            aria-label="Plats"
          >
            <option value="">Var …</option>
            {props.places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            className="field"
            placeholder="Titel"
            maxLength={80}
            value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })}
          />
          <textarea
            className="field"
            rows={3}
            placeholder="Vad som ska hända"
            maxLength={1000}
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
          />
          <div className="mk-row" style={{ flexWrap: "wrap" }}>
            <label className="mk-col">
              <span className="t-ui-label">När</span>
              <input
                className="field"
                type="datetime-local"
                value={f.startsAt}
                onChange={(e) => setF({ ...f, startsAt: e.target.value })}
              />
            </label>
            <label className="mk-col">
              <span className="t-ui-label">Timmar</span>
              <input
                className="field"
                type="number"
                min={1}
                max={12}
                value={f.hours}
                onChange={(e) => setF({ ...f, hours: Number(e.target.value) })}
              />
            </label>
            <label className="mk-col">
              <span className="t-ui-label">Vilka</span>
              <select
                className="field"
                value={f.visibility}
                onChange={(e) => setF({ ...f, visibility: e.target.value as "public" | "invite" })}
              >
                <option value="public">Öppet för alla</option>
                <option value="invite">Bara inbjudna</option>
              </select>
            </label>
          </div>
          {f.visibility === "invite" && (
            <fieldset className="mk-col" style={{ border: 0, padding: 0 }}>
              <legend className="t-ui-label">Gäster</legend>
              {props.known.map((c) => (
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
            </fieldset>
          )}
          <div className="mk-row">
            <button className="btn btn-quiet" onClick={() => setOpen(false)}>
              Avbryt
            </button>
            <button
              className="btn"
              disabled={!f.placeId || f.title.trim().length < 3 || !f.startsAt}
              onClick={create}
            >
              Lägg i kalendern
            </button>
          </div>
        </div>
      ) : (
        <button className="btn btn-quiet" onClick={() => setOpen(true)}>
          Bjud in till något
        </button>
      )}
    </div>
  );
}
