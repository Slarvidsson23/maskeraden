/**
 * Erbjudanden mellan spelare: be någon förvara ett bevis, med egna villkor och en svarstid. Ett utkast finns kvar om
 * spelaren lämnar sidan, och ett bindande erbjudande bekräftas först när det står vem som ser det och vad man lovar.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useId, useState } from "react";
import { Icon } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";
import type { Contact } from "../lib/game.ts";
import { rpc } from "../lib/rpc.ts";
import { when } from "../lib/templates.ts";

export interface Offer {
  id: string;
  sent: boolean;
  other: string;
  title: string;
  terms: string;
  counter: string | null;
  status:
    "pending" | "countered" | "accepted" | "declined" | "withdrawn" | "fallback" | "expired" | "betrayed";
  respond_by: string;
  created_at: string;
  holder: "me" | "other" | "elsewhere";
}

/** Utkast sparas i webbläsaren, så att ett avbrott inte tar orden. Går det inte att spara gör det inget. */
function useDraft(key: string): [string, (v: string) => void, () => void] {
  const [v, setV] = useState(() => {
    try {
      return localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  });
  const set = (x: string) => {
    setV(x);
    try {
      if (x) localStorage.setItem(key, x);
      else localStorage.removeItem(key);
    } catch {
      /* utan lagring finns utkastet bara medan sidan är öppen */
    }
  };
  return [v, set, () => set("")];
}

const who = (c: Contact) => c.nickname ?? c.display_name ?? c.short_desc;

/** Be någon förvara ett bevis. Två steg: förbered, läs igenom, skicka. */
export function OfferForm(props: {
  client: SupabaseClient;
  characterId: string;
  evidenceId: string;
  known: Contact[];
  onDone: (msg: string) => void;
}) {
  const [to, setTo] = useState("");
  const [terms, setTerms, clearTerms] = useDraft(`mk.utkast.erbjudande.${props.evidenceId}`);
  const [hours, setHours] = useState(24);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  if (props.known.length === 0) return null;
  const name = props.known.find((c) => c.persona_id === to);
  const send = async () => {
    setBusy(true);
    setError(null);
    const r = await callFn(
      props.client,
      "characters/evidence/offer",
      { evidenceId: props.evidenceId, personaId: to, terms: terms.trim(), hours },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setError(r.error.detail);
    clearTerms();
    setReview(false);
    props.onDone(
      `Erbjudandet är skickat till ${name ? who(name) : "mottagaren"}. Beviset är kvar hos dig tills hen svarar.`,
    );
  };
  return (
    <details className="offer-form" open={terms.length > 0 || undefined}>
      <summary className="t-ui-caption">Be någon förvara det{terms ? " · utkast sparat" : ""}</summary>
      {!review ? (
        <div className="mk-col" style={{ gap: 6, marginTop: 6 }}>
          <label className="mk-col" style={{ gap: 2 }}>
            <span className="t-ui-label">Vem</span>
            <select className="field" value={to} onChange={(e) => setTo(e.target.value)}>
              <option value="">Välj …</option>
              {props.known.map((c) => (
                <option key={c.persona_id} value={c.persona_id}>
                  {who(c)}
                </option>
              ))}
            </select>
          </label>
          <label className="mk-col" style={{ gap: 2 }}>
            <span className="t-ui-label">Vad du lovar i gengäld</span>
            <textarea
              className="field"
              rows={2}
              maxLength={300}
              value={terms}
              placeholder="Jag står för skulden om hovet frågar."
              onChange={(e) => setTerms(e.target.value)}
            />
          </label>
          <label className="mk-col" style={{ gap: 2 }}>
            <span className="t-ui-label">Svar senast</span>
            <select className="field" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
              <option value={12}>om 12 timmar</option>
              <option value={24}>om ett dygn</option>
              <option value={48}>om två dygn</option>
            </select>
          </label>
          <div>
            <button
              className="btn btn-quiet"
              disabled={!to || terms.trim().length < 3}
              onClick={() => setReview(true)}
            >
              Läs igenom innan du skickar
            </button>
          </div>
        </div>
      ) : (
        <div className="mk-col offer-review" style={{ gap: 6, marginTop: 6 }} aria-describedby={id}>
          <p id={id} className="t-prose-small" style={{ margin: 0 }}>
            Bara {name ? who(name) : "mottagaren"} ser det här. Du lovar, med dina egna ord:
          </p>
          <blockquote className="t-prose-small offer-quote">”{terms.trim()}”</blockquote>
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            Beviset stannar hos dig tills hen svarar. Svarar hen inte inom{" "}
            {hours === 12 ? "tolv timmar" : hours === 24 ? "ett dygn" : "två dygn"} går erbjudandet ut, och du
            kan lämna det hos Nadja i stället, mot en tjänst.
          </p>
          {error && (
            <p className="t-ui-caption" role="alert" style={{ margin: 0 }}>
              {error}
            </p>
          )}
          <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-primary" disabled={busy} onClick={() => void send()}>
              Skicka erbjudandet till {name ? who(name) : "mottagaren"}
            </button>
            <button className="btn btn-quiet" disabled={busy} onClick={() => setReview(false)}>
              Ändra
            </button>
          </div>
        </div>
      )}
    </details>
  );
}

const STATUS: Record<Offer["status"], string> = {
  pending: "Väntar på svar",
  countered: "Motkrav",
  accepted: "Godtaget",
  declined: "Avböjt",
  withdrawn: "Tillbakadraget",
  fallback: "Lämnat hos Nadja",
  expired: "Gick ut utan svar",
  betrayed: "Svek",
};

function OfferCard(props: {
  client: SupabaseClient;
  characterId: string;
  o: Offer;
  contacts: Contact[];
  onChanged: () => void;
}) {
  const { o } = props;
  const [giveTo, setGiveTo] = useState("");
  const [giving, setGiving] = useState(false);
  const [counter, setCounter, clearCounter] = useDraft(`mk.utkast.motkrav.${o.id}`);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const answer = async (a: "accept" | "decline" | "counter" | "withdraw") => {
    setBusy(true);
    setMsg(null);
    const r = await callFn(
      props.client,
      "characters/evidence/answer",
      { offerId: o.id, answer: a, text: a === "counter" ? counter.trim() : "" },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setMsg(r.error.detail);
    if (a === "counter") clearCounter();
    props.onChanged();
  };
  const fallback = async () => {
    setBusy(true);
    const r = await callFn(
      props.client,
      "characters/evidence/fallback",
      { offerId: o.id },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setMsg(r.error.detail);
    props.onChanged();
  };
  const open = o.status === "pending" || o.status === "countered";
  const holder =
    o.holder === "me"
      ? "Hos dig."
      : o.holder === "other"
        ? `Hos ${o.other}.`
        : "Varken hos dig eller hos " + o.other + ".";
  return (
    <article className="mk-card mk-col offer-card" style={{ gap: 6 }} aria-label={`Erbjudande: ${o.title}`}>
      <div className="mk-row" style={{ justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <span className="t-ui-label">
          {o.sent ? `Till ${o.other}` : `Från ${o.other}`}: {o.title}
        </span>
        <span className={`chip${open ? " t-amber" : ""}`}>{STATUS[o.status]}</span>
      </div>
      <p className="t-ui-caption" style={{ margin: 0 }}>
        <span className="t-ui-label">Var det är nu: </span>
        {holder}
      </p>
      <p className="t-prose-small" style={{ margin: 0 }}>
        {o.sent ? "Du lovade: " : `${o.other} lovar: `}
        <q>{o.terms}</q>
      </p>
      {o.counter && (
        <p className="t-prose-small" style={{ margin: 0 }}>
          {o.sent ? `${o.other} vill ha: ` : "Ditt motkrav: "}
          <q>{o.counter}</q>
        </p>
      )}
      {open && (
        <p className="t-ui-caption t-amber" style={{ margin: 0 }}>
          Svar senast {when(o.respond_by)}.{" "}
          {!o.sent && o.status === "pending"
            ? `Svarar du inte går erbjudandet ut, och ${o.other} får leta någon annan.`
            : o.sent && o.status === "countered"
              ? "Svarar du inte går det ut, och beviset stannar hos dig."
              : ""}
        </p>
      )}

      {!o.sent && o.status === "pending" && (
        <div className="mk-col" style={{ gap: 6 }}>
          <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-primary" disabled={busy} onClick={() => void answer("accept")}>
              Ta emot det
            </button>
            <button className="btn btn-quiet" disabled={busy} onClick={() => void answer("decline")}>
              Avböj
            </button>
          </div>
          <label className="mk-col" style={{ gap: 2 }}>
            <span className="t-ui-label">Eller ställ ett motkrav</span>
            <textarea
              className="field"
              rows={2}
              maxLength={300}
              value={counter}
              placeholder="Jag förvarar den, om du lovar att inte säga mitt namn till Ruth."
              onChange={(e) => setCounter(e.target.value)}
            />
          </label>
          <div>
            <button
              className="btn btn-quiet"
              disabled={busy || counter.trim().length < 3}
              onClick={() => void answer("counter")}
            >
              Skicka motkravet
            </button>
          </div>
        </div>
      )}
      {o.sent && o.status === "countered" && (
        <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn-primary" disabled={busy} onClick={() => void answer("accept")}>
            Godta motkravet och lämna över det
          </button>
          <button className="btn btn-quiet" disabled={busy} onClick={() => void answer("decline")}>
            Avböj
          </button>
        </div>
      )}
      {o.sent && open && (
        <div>
          <button className="btn btn-quiet" disabled={busy} onClick={() => void answer("withdraw")}>
            Dra tillbaka erbjudandet
          </button>
        </div>
      )}
      {!o.sent && o.status === "accepted" && o.holder === "me" && (
        <div className="mk-col" style={{ gap: 4 }}>
          {!giving ? (
            <div>
              <button className="btn btn-quiet" onClick={() => setGiving(true)}>
                Ge det till någon annan
              </button>
            </div>
          ) : (
            <>
              <span className="t-ui-caption t-amber">
                Det är ett svek. {o.other} får veta att det inte finns hos dig längre, med sina egna ord, men
                inte vem som har det.
              </span>
              <div className="mk-row" style={{ gap: 6, flexWrap: "wrap" }}>
                <select
                  className="field"
                  value={giveTo}
                  onChange={(e) => setGiveTo(e.target.value)}
                  aria-label="Till vem"
                >
                  <option value="">Till vem?</option>
                  {props.contacts
                    .filter((c) => c.name_known)
                    .map((c) => (
                      <option key={c.persona_id} value={c.persona_id}>
                        {c.nickname ?? c.display_name ?? c.short_desc}
                      </option>
                    ))}
                </select>
                <button
                  className="btn"
                  disabled={busy || !giveTo}
                  onClick={() => {
                    setBusy(true);
                    void callFn(
                      props.client,
                      "characters/evidence/betray",
                      { offerId: o.id, personaId: giveTo },
                      { characterId: props.characterId },
                    ).then((r) => {
                      setBusy(false);
                      if (!r.ok) return setMsg(r.error.detail);
                      props.onChanged();
                    });
                  }}
                >
                  Ge bort det
                </button>
                <button className="btn btn-quiet" onClick={() => setGiving(false)}>
                  Ångra
                </button>
              </div>
            </>
          )}
        </div>
      )}
      {o.sent && (o.status === "declined" || o.status === "expired") && o.holder === "me" && (
        <div className="mk-col" style={{ gap: 4 }}>
          <span className="t-ui-caption muted">
            Nadja förvarar det åt dig och lämnar det inte till någon annan. Priset är en tjänst du är skyldig
            henne.
          </span>
          <div>
            <button className="btn btn-quiet" disabled={busy} onClick={() => void fallback()}>
              Lämna det hos Nadja i stället
            </button>
          </div>
        </div>
      )}
      {msg && (
        <p className="t-ui-caption" role="alert" style={{ margin: 0 }}>
          {msg}
        </p>
      )}
    </article>
  );
}

/** Erbjudanden rollen har skickat eller fått. Öppna först. */
export function OffersPanel(props: {
  client: SupabaseClient;
  characterId: string;
  tick: number;
  contacts: Contact[];
  onChanged: () => void;
}) {
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const load = useCallback(async () => {
    const { data } = await rpc(props.client, "my_offers", { p_character: props.characterId });
    setOffers((data as Offer[] | null) ?? []);
  }, [props.client, props.characterId]);
  useEffect(() => {
    void load();
  }, [load, props.tick]);
  if (!offers || offers.length === 0) return null;
  const isOpen = (o: Offer) => o.status === "pending" || o.status === "countered";
  const sorted = [...offers.filter(isOpen), ...offers.filter((o) => !isOpen(o)).slice(0, 5)];
  return (
    <section aria-labelledby="offers-heading" className="mk-col" style={{ gap: 8 }}>
      <h2 id="offers-heading" className="t-ui-heading">
        <Icon name="handshake" className="heading-icon" />
        Erbjudanden
      </h2>
      {sorted.map((o) => (
        <OfferCard
          key={o.id}
          client={props.client}
          characterId={props.characterId}
          o={o}
          contacts={props.contacts}
          onChanged={() => {
            void load();
            props.onChanged();
          }}
        />
      ))}
    </section>
  );
}
