import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { Icon, Tag } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";
import type { Contact, Place } from "../lib/game.ts";
import { rpc } from "../lib/rpc.ts";

interface Salons {
  calendar: {
    id: string;
    title: string;
    kind: Kind;
    date: string;
    place: string;
    host: string;
    mine: boolean;
    invited: boolean;
  }[];
  hosting: {
    id: string;
    title: string;
    date: string;
    place: string;
    guests: { label: string; answer: Answer }[];
  } | null;
  invitations: {
    salon: string;
    title: string;
    kind: Kind;
    date: string;
    place: string;
    host: string;
    text: string;
    answer: Answer;
    coming: string[] | null;
  }[];
}
type Kind = "kultur" | "divertissemang" | "schack";
type Answer = "pending" | "accepted" | "declined";

const KIND: Record<Kind, { label: string; text: string }> = {
  kultur: {
    label: "Kultursalong",
    text: "Musik, konst eller ett föredrag. Värden visar vad hon tycker är vackert.",
  },
  divertissemang: {
    label: "Divertissemang",
    text: "En lek med människor som insats. Gästerna ser vem som vågar och vem som tvekar.",
  },
  schack: {
    label: "Levande schack",
    text: "Ett parti där dragen på brädet motsvarar drag i staden. Den som ser brädet ser värdens strategi.",
  },
};
const day = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" });
const ANSWER: Record<Answer, string> = {
  pending: "har inte svarat",
  accepted: "kommer",
  declined: "kommer inte",
};

/**
 * Salongskalendern. Den som bestämmer kalendern har makt: en värd bjuder in med egna ord, och den som uteblir sänder
 * ett budskap. Kommer färre än två dör salongen, och det märks på värdens anseende.
 */
export function SalonSection(props: {
  client: SupabaseClient;
  characterId: string;
  places: Place[];
  contacts: Contact[] | null;
  onChanged: () => void;
}) {
  const [data, setData] = useState<Salons | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const venues = props.places.filter((p) => ["elysium", "club", "permanent"].includes(p.kind));
  const [form, setForm] = useState({ place: "", date: "", kind: "kultur" as Kind, title: "" });
  const [invite, setInvite] = useState({ persona: "", text: "" });

  const load = useCallback(async () => {
    const { data } = await rpc(props.client, "my_salons", { p_character: props.characterId });
    setData((data as Salons | null) ?? null);
  }, [props.client, props.characterId]);
  useEffect(() => {
    void load();
  }, [load]);
  if (!data) return null;

  const act = async (path: string, body: Record<string, unknown>, done: string) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    const r = await callFn(props.client, path, body, { characterId: props.characterId });
    setBusy(false);
    if (!r.ok) return setErr(r.error.detail);
    setMsg(done);
    await load();
    props.onChanged();
  };

  const today = new Date();
  const dates = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + i + 1);
    return d.toLocaleDateString("sv-SE");
  });
  const invited = new Set(data.hosting?.guests.map((g) => g.label) ?? []);
  const guests = (props.contacts ?? []).filter((c) => c.level >= 1);

  return (
    <section
      id="salonger"
      className="mk-card mk-col edge accent-moon"
      style={{ gap: 12 }}
      aria-labelledby="salonger-h"
    >
      <h2 id="salonger-h" className="t-ui-heading" style={{ margin: 0 }}>
        <Icon name="letter" className="heading-icon" />
        Salongerna
      </h2>
      <p className="t-prose-small muted" style={{ margin: 0, maxWidth: 680 }}>
        Den som bestämmer kalendern har makt. En salong kostar 1 K och bjuds in med egna ord. Kommer minst två
        blir den av och värden får anseende; kommer färre dör den, och det märks. Den som uteblir sänder ett
        budskap, och värden får veta vem.
      </p>

      {data.invitations.length > 0 && (
        <div className="mk-col" style={{ gap: 8 }}>
          <span className="t-ui-label">Dina inbjudningar</span>
          {data.invitations.map((i) => (
            <article key={i.salon} className="mk-col edge accent-frost" style={{ gap: 4, paddingLeft: 10 }}>
              <span className="t-ui-body">
                {i.title}, {day(i.date)} på {i.place}. Värd: {i.host}.
              </span>
              <blockquote className="t-prose-small" style={{ margin: 0, fontStyle: "italic" }}>
                {i.text}
              </blockquote>
              {i.answer === "pending" ? (
                <div className="mk-row" style={{ gap: 6 }}>
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() =>
                      void act("court/salon/answer", { salon: i.salon, answer: "accepted" }, "Du kommer.")
                    }
                  >
                    Tacka ja
                  </button>
                  <button
                    className="btn btn-quiet"
                    disabled={busy}
                    onClick={() =>
                      void act(
                        "court/salon/answer",
                        { salon: i.salon, answer: "declined" },
                        "Du kommer inte. Värden kommer att veta det.",
                      )
                    }
                  >
                    Tacka nej
                  </button>
                </div>
              ) : (
                <span className="t-ui-caption">
                  Du {ANSWER[i.answer]}.
                  {i.coming && i.coming.length > 0 ? ` Också där: ${i.coming.join(", ")}.` : ""}
                </span>
              )}
            </article>
          ))}
        </div>
      )}

      {data.hosting ? (
        <div className="mk-col" style={{ gap: 6 }}>
          <span className="t-ui-label">
            Din salong: {data.hosting.title}, {day(data.hosting.date)} på {data.hosting.place}
          </span>
          {data.hosting.guests.length === 0 ? (
            <span className="t-ui-caption muted">Ingen är inbjuden än.</span>
          ) : (
            <ul className="mk-col" style={{ gap: 2, listStyle: "none", padding: 0, margin: 0 }}>
              {data.hosting.guests.map((g) => (
                <li key={g.label} className="t-ui-caption">
                  {g.label}: {ANSWER[g.answer]}.
                </li>
              ))}
            </ul>
          )}
          <label className="t-ui-caption">
            Bjud in{" "}
            <select
              className="field"
              value={invite.persona}
              onChange={(e) => setInvite({ ...invite, persona: e.target.value })}
              aria-label="Gäst"
            >
              <option value="">Välj någon du känner igen</option>
              {guests
                .filter((c) => !invited.has(c.display_name ?? c.short_desc))
                .map((c) => (
                  <option key={c.persona_id} value={c.persona_id}>
                    {c.nickname ?? c.display_name ?? c.short_desc}
                  </option>
                ))}
            </select>
          </label>
          <textarea
            className="field"
            rows={3}
            maxLength={600}
            placeholder="Skriv inbjudan med egen hand."
            aria-label="Inbjudan"
            value={invite.text}
            onChange={(e) => setInvite({ ...invite, text: e.target.value })}
          />
          <div>
            <button
              className="btn"
              disabled={busy || !invite.persona || invite.text.trim().length < 10}
              onClick={() =>
                void act(
                  "court/salon/invite",
                  { salon: data.hosting!.id, persona: invite.persona, text: invite.text },
                  "Inbjudan är skickad.",
                ).then(() => setInvite({ persona: "", text: "" }))
              }
            >
              Skicka inbjudan
            </button>
          </div>
        </div>
      ) : (
        <fieldset className="mk-col" style={{ border: 0, padding: 0, gap: 6 }}>
          <legend className="t-ui-label">Bjud till salong</legend>
          <div className="mk-row" style={{ gap: 6, flexWrap: "wrap" }}>
            <select
              className="field"
              value={form.place}
              onChange={(e) => setForm({ ...form, place: e.target.value })}
              aria-label="Plats"
            >
              <option value="">Var?</option>
              {venues.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              className="field"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              aria-label="Natt"
            >
              <option value="">Vilken natt?</option>
              {dates.map((d) => (
                <option key={d} value={d}>
                  {day(d)}
                </option>
              ))}
            </select>
            <select
              className="field"
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}
              aria-label="Sort"
            >
              {(Object.keys(KIND) as Kind[]).map((k) => (
                <option key={k} value={k}>
                  {KIND[k].label}
                </option>
              ))}
            </select>
          </div>
          <span className="t-ui-caption muted">{KIND[form.kind].text}</span>
          <input
            className="field"
            maxLength={80}
            placeholder="Kvällens titel"
            aria-label="Titel"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div>
            <button
              className="btn"
              disabled={busy || !form.place || !form.date || form.title.trim().length < 3}
              onClick={() =>
                void act("court/salon/host", form, "Salongen står i kalendern. Bjud in dina gäster.")
              }
            >
              Bjud till salong (1 K)
            </button>
          </div>
        </fieldset>
      )}

      <div className="mk-col" style={{ gap: 4 }}>
        <span className="t-ui-label">Kalendern</span>
        {data.calendar.length === 0 ? (
          <span className="t-ui-caption muted">Ingen har bjudit till något de närmaste nätterna.</span>
        ) : (
          data.calendar.map((c) => (
            <div key={c.id} className="mk-row" style={{ gap: 6, alignItems: "baseline", flexWrap: "wrap" }}>
              <span className="t-ui-body">{day(c.date)}:</span>
              <span>
                {c.title}, {c.place}. Värd: {c.host}.
              </span>
              <Tag tone="moon">{KIND[c.kind].label}</Tag>
              {c.invited && <Tag tone="frost">Du är bjuden</Tag>}
            </div>
          ))
        )}
      </div>
      {msg && (
        <p className="t-ui-caption" role="status" style={{ margin: 0 }}>
          {msg}
        </p>
      )}
      {err && (
        <p className="t-ui-caption" role="alert" style={{ margin: 0 }}>
          {err}
        </p>
      )}
    </section>
  );
}
