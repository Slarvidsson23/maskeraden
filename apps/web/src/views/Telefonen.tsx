import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";
import type { CalendarEvent } from "../lib/city.ts";
import type { NewsItem } from "../lib/del2.ts";
import { when } from "../lib/templates.ts";

type App = "home" | "messages" | "thread" | "contacts" | "news" | "notes" | "calendar" | "bank";

interface Contact {
  npc: string;
  name: string;
  shortDesc: string;
  phone: "mobil" | "fast" | "ingen";
}
interface Thread {
  npc: string;
  name: string;
  last: string;
  at: string;
  unread: number;
}
interface Message {
  id: string;
  from_me: boolean;
  body: string;
  created_at: string;
}

const APPS: { id: App; label: string; icon: IconName }[] = [
  { id: "messages", label: "Meddelanden", icon: "letter" },
  { id: "contacts", label: "Kontakter", icon: "people" },
  { id: "news", label: "Nyheter", icon: "paper" },
  { id: "notes", label: "Anteckningar", icon: "lore" },
  { id: "calendar", label: "Kalender", icon: "hourglass" },
  { id: "bank", label: "Bank", icon: "capital" },
];

const PHONE_TEXT: Record<Contact["phone"], string> = {
  mobil: "Mobil",
  fast: "Bara fast telefon",
  ingen: "Ingen telefon",
};

/**
 * Telefonen. Rollen är ung och har en mobil: meddelanden till människor och vampyrer som använder telefon, kontakterna,
 * tidningen, det hon har antecknat, kalendern och banken. De äldre har ingen telefon; dem når man på annat sätt.
 */
export function PhoneView(props: {
  client: SupabaseClient;
  characterId: string;
  paper: NewsItem[];
  events: CalendarEvent[];
  /** Gå till kartan, för den som vill gå dit i stället för att skriva. */
  onMap: () => void;
}) {
  const [app, setApp] = useState<App>("home");
  const [with_, setWith] = useState<Contact | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const { client, characterId } = props;

  const load = useCallback(async () => {
    const [c, t] = await Promise.all([
      callFn<Contact[]>(client, "characters/phone/contacts", {}, { characterId }),
      rpc(client, "phone_threads", { p_character: characterId }),
    ]);
    if (c.ok) setContacts(c.data);
    setThreads((t.data as Thread[] | null) ?? []);
  }, [client, characterId]);
  useEffect(() => {
    void load();
  }, [load]);

  const unread = threads.reduce((n, t) => n + Number(t.unread), 0);
  const open = (c: Contact) => {
    setWith(c);
    setApp("thread");
  };
  const title =
    app === "thread" && with_ ? with_.name : (APPS.find((a) => a.id === app)?.label ?? "Telefonen");

  return (
    <section className="phone-wrap" aria-label="Telefonen">
      <div className="phone">
        <div className="phone-status" aria-hidden="true">
          <span>{new Date().toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" })}</span>
          <span>Vinterhamn ▮▮▮</span>
        </div>
        {app !== "home" && (
          <div className="phone-bar">
            <button
              className="btn btn-quiet"
              onClick={() => setApp(app === "thread" ? "messages" : "home")}
              aria-label="Tillbaka"
            >
              ←
            </button>
            <h2 className="t-ui-label" style={{ margin: 0 }}>
              {title}
            </h2>
          </div>
        )}
        <div className="phone-screen">
          {app === "home" && (
            <div className="phone-home">
              {APPS.map((a) => (
                <button key={a.id} className="phone-app" onClick={() => setApp(a.id)}>
                  <span className="phone-app-icon">
                    <Icon name={a.icon} />
                    {a.id === "messages" && unread > 0 && <span className="pill">{unread}</span>}
                  </span>
                  <span className="phone-app-label">{a.label}</span>
                </button>
              ))}
              <button className="phone-app" onClick={props.onMap}>
                <span className="phone-app-icon">
                  <Icon name="place" />
                </span>
                <span className="phone-app-label">Karta</span>
              </button>
            </div>
          )}
          {app === "messages" && (
            <ul className="phone-list">
              {threads.length === 0 && (
                <li className="t-ui-caption muted">
                  Inga meddelanden än. Öppna Kontakter och skriv till någon.
                </li>
              )}
              {threads.map((t) => (
                <li key={t.npc}>
                  <button
                    className="phone-row"
                    onClick={() => {
                      const c = contacts.find((x) => x.npc === t.npc);
                      if (c) open(c);
                    }}
                  >
                    <span className="t-ui-label">
                      {t.name}
                      {Number(t.unread) > 0 && <span className="pill">{t.unread}</span>}
                    </span>
                    <span className="t-ui-caption muted phone-preview">{t.last}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {app === "contacts" && (
            <ul className="phone-list">
              {contacts.length === 0 && (
                <li className="t-ui-caption muted">Du har inte träffat någon än. Den du möter hamnar här.</li>
              )}
              {contacts.map((c) => (
                <li key={c.npc}>
                  <button
                    className="phone-row"
                    disabled={c.phone !== "mobil"}
                    onClick={() => open(c)}
                    title={c.phone === "mobil" ? "Skriv till hen" : PHONE_TEXT[c.phone]}
                  >
                    <span className="t-ui-label">{c.name}</span>
                    <span className="t-ui-caption muted">
                      {c.shortDesc} · {PHONE_TEXT[c.phone]}
                    </span>
                  </button>
                </li>
              ))}
              {contacts.some((c) => c.phone !== "mobil") && (
                <li className="t-ui-caption muted" style={{ padding: "8px 4px" }}>
                  De äldre har ingen mobil. Dem når du med ett brev, eller genom att gå dit.
                </li>
              )}
            </ul>
          )}
          {app === "thread" && with_ && (
            <ThreadView
              client={client}
              characterId={characterId}
              contact={with_}
              onSent={() => void load()}
            />
          )}
          {app === "news" && (
            <div className="mk-col" style={{ gap: 10 }}>
              {props.paper.length === 0 && (
                <p className="t-ui-caption muted">Tidningen har inte kommit än.</p>
              )}
              {props.paper.map((n, i) => (
                <article key={i} className="phone-news">
                  <div className="t-ui-caption muted">
                    {n.medium}
                    {n.area ? ` · ${n.area}` : ""}
                  </div>
                  <div className="newspaper-headline">{n.headline}</div>
                  <p className="t-prose-small" style={{ margin: 0 }}>
                    {n.body}
                  </p>
                </article>
              ))}
            </div>
          )}
          {app === "notes" && <Notes client={client} characterId={characterId} />}
          {app === "calendar" && (
            <ul className="phone-list">
              {props.events.length === 0 && <li className="t-ui-caption muted">Inget i kalendern.</li>}
              {props.events.map((e) => (
                <li key={e.id} className="phone-row static">
                  <span className="t-ui-label">{e.title}</span>
                  <span className="t-ui-caption muted">
                    {when(e.starts_at)} · {e.place}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {app === "bank" && <Bank client={client} characterId={characterId} />}
        </div>
      </div>
    </section>
  );
}

function ThreadView(props: {
  client: SupabaseClient;
  characterId: string;
  contact: Contact;
  onSent: () => void;
}) {
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const { client, characterId, contact } = props;

  const load = useCallback(async () => {
    const { data } = await rpc(client, "phone_thread", { p_character: characterId, p_npc_slug: contact.npc });
    setMsgs((data as Message[] | null) ?? []);
    void rpc(client, "phone_read", { p_character: characterId, p_npc_slug: contact.npc });
  }, [client, characterId, contact.npc]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [msgs.length]);

  async function send() {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    setNote(null);
    const r = await callFn<{ reply: string | null; read: boolean }>(
      client,
      "characters/phone/send",
      { npc: contact.npc, body },
      { characterId },
    );
    setBusy(false);
    if (!r.ok) return setNote(r.error.detail);
    setText("");
    if (r.data.read) setNote("Läst.");
    await load();
    props.onSent();
  }

  return (
    <div className="phone-thread">
      <div className="phone-bubbles" aria-live="polite">
        {msgs.length === 0 && (
          <p className="t-ui-caption muted" style={{ textAlign: "center" }}>
            {contact.name}. {contact.shortDesc}.
          </p>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={`bubble ${m.from_me ? "me" : "them"}`}>
            {m.body}
          </div>
        ))}
        {note && <div className="t-ui-caption muted phone-note">{note}</div>}
        <div ref={end} />
      </div>
      <form
        className="phone-input"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <input
          className="field"
          value={text}
          maxLength={600}
          placeholder={`Skriv till ${contact.name.split(" ")[0]}`}
          aria-label={`Meddelande till ${contact.name}`}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn btn-primary" disabled={busy || !text.trim()}>
          Skicka
        </button>
      </form>
    </div>
  );
}

function Notes(props: { client: SupabaseClient; characterId: string }) {
  const [items, setItems] = useState<
    { title: string; body: string; source_label: string; created_at: string }[]
  >([]);
  useEffect(() => {
    void props.client
      .from("knowledge_item")
      .select("title, body, source_label, created_at")
      .eq("character_id", props.characterId)
      .order("created_at", { ascending: false })
      .then(({ data }) => setItems(data ?? []));
  }, [props.client, props.characterId]);
  return (
    <ul className="phone-list">
      {items.length === 0 && (
        <li className="t-ui-caption muted">Inga anteckningar än. Det du får veta hamnar här.</li>
      )}
      {items.map((i, n) => (
        <li key={n} className="phone-row static">
          <span className="t-ui-label">{i.title}</span>
          <span className="t-prose-small">{i.body}</span>
          {i.source_label && <span className="t-ui-caption muted">{i.source_label}</span>}
        </li>
      ))}
    </ul>
  );
}

function Bank(props: { client: SupabaseClient; characterId: string }) {
  const [capital, setCapital] = useState<number | null>(null);
  const [rows, setRows] = useState<{ kind: string; capital: number; note: string; created_at: string }[]>([]);
  useEffect(() => {
    void props.client
      .from("purse")
      .select("capital")
      .eq("character_id", props.characterId)
      .maybeSingle()
      .then(({ data }) => setCapital(data ? Number(data.capital) / 100 : 0));
    void props.client
      .from("economy_ledger")
      .select("kind, capital, note, created_at")
      .eq("character_id", props.characterId)
      .neq("capital", 0)
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => setRows(data ?? []));
  }, [props.client, props.characterId]);
  return (
    <div className="mk-col" style={{ gap: 10 }}>
      <div className="phone-balance">
        <span className="t-ui-caption muted">Saldo</span>
        <span className="asset-value">{capital === null ? "…" : `${capital.toLocaleString("sv-SE")} K`}</span>
      </div>
      <ul className="phone-list">
        {rows.map((r, i) => (
          <li key={i} className="phone-row static">
            <span className="t-ui-label">{r.note || r.kind}</span>
            <span className={`t-mono ${r.capital < 0 ? "t-blood" : ""}`}>
              {(r.capital / 100).toLocaleString("sv-SE")} K
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
