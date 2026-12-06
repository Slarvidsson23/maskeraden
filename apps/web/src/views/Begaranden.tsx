import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";
import type { Contact } from "../lib/game.ts";
import { rpc } from "../lib/rpc.ts";
import type { Fact } from "../lib/staden.ts";
import { when } from "../lib/templates.ts";

type Kind = "vouch" | "witness";
interface Request {
  id: string;
  kind: Kind;
  sent: boolean;
  other: string;
  text: string;
  counter: string | null;
  status: "pending" | "countered" | "accepted" | "declined" | "withdrawn" | "expired";
  respond_by: string;
  vouch_until: string | null;
  vouch_called: boolean;
}

const KIND: Record<Kind, { label: string; ask: string; text: string }> = {
  vouch: {
    label: "Gå i god för mig",
    ask: "ber dig gå i god",
    text: "Den som går i god sätter sin ställning på spel vid hovet. Får den hon gick i god för en anmärkning inom fyra veckor, får hon en också.",
  },
  witness: {
    label: "Vittna för mig",
    ask: "ber dig vittna",
    text: "Vittnet lägger fram något hon vet. Den som bad får det som vittnesmål, och det blir mindre säkert på vägen.",
  },
};
const STATUS: Record<Request["status"], string> = {
  pending: "Väntar på svar",
  countered: "Eget villkor",
  accepted: "Godtaget",
  declined: "Avböjt",
  withdrawn: "Tillbakadraget",
  expired: "Gick ut utan svar",
};

/**
 * Begäranden mellan spelare: gå i god och vittna. Mottagaren svarar, avböjer eller skriver ett eget villkor, som
 * den första godtar eller avböjer. Den som inte svarar har inte svarat.
 */
export function RequestsPanel(props: {
  client: SupabaseClient;
  characterId: string;
  contacts: Contact[];
  facts: Fact[];
  onChanged: () => void;
}) {
  const [rows, setRows] = useState<Request[]>([]);
  const [form, setForm] = useState({ kind: "vouch" as Kind, personaId: "", text: "", hours: 24 });
  const [counter, setCounter] = useState<Record<string, string>>({});
  const [pick, setPick] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data } = await rpc(props.client, "my_requests", { p_character: props.characterId });
    setRows((data as Request[] | null) ?? []);
  }, [props.client, props.characterId]);
  useEffect(() => {
    void load();
  }, [load]);
  const known = props.contacts.filter((c) => c.name_known);

  const call = async (path: string, body: Record<string, unknown>, done: string) => {
    setBusy(true);
    setMsg(null);
    const r = await callFn(props.client, path, body, { characterId: props.characterId });
    setBusy(false);
    if (!r.ok) return setMsg(r.error.detail);
    setMsg(done);
    await load();
    props.onChanged();
  };

  return (
    <section aria-labelledby="requests-heading" className="mk-col" style={{ gap: 8 }}>
      <h2 id="requests-heading" className="t-ui-heading">
        <Icon name="handshake" className="heading-icon" />
        Begäranden
      </h2>
      {rows.map((r) => {
        const open = r.status === "pending" || r.status === "countered";
        return (
          <article key={r.id} className="mk-card mk-col offer-card" style={{ gap: 6 }}>
            <div className="mk-row" style={{ justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span className="t-ui-label">
                {r.sent
                  ? `Till ${r.other}: ${KIND[r.kind].label.toLowerCase()}`
                  : `${r.other} ${KIND[r.kind].ask}`}
              </span>
              <span className={`chip${open ? " t-amber" : ""}`}>{STATUS[r.status]}</span>
            </div>
            <p className="t-prose-small" style={{ margin: 0 }}>
              <q>{r.text}</q>
            </p>
            {r.counter && (
              <p className="t-prose-small" style={{ margin: 0 }}>
                {r.sent ? `${r.other} vill ha: ` : "Ditt villkor: "}
                <q>{r.counter}</q>
              </p>
            )}
            {open && (
              <p className="t-ui-caption t-amber" style={{ margin: 0 }}>
                Svar senast {when(r.respond_by)}.
              </p>
            )}
            {r.kind === "vouch" && r.status === "accepted" && r.vouch_until && (
              <p className="t-ui-caption muted" style={{ margin: 0 }}>
                {r.vouch_called
                  ? "Borgen föll: den som fick den fick en anmärkning."
                  : `Borgen gäller till ${when(r.vouch_until)}.`}
              </p>
            )}
            {!r.sent && r.status === "pending" && (
              <div className="mk-col" style={{ gap: 6 }}>
                {r.kind === "witness" && (
                  <select
                    className="field"
                    value={pick[r.id] ?? ""}
                    onChange={(e) => setPick({ ...pick, [r.id]: e.target.value })}
                    aria-label="Vad du vittnar om"
                  >
                    <option value="">Vad vittnar du om?</option>
                    {props.facts.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.title} ({f.certainty})
                      </option>
                    ))}
                  </select>
                )}
                <div className="mk-row" style={{ gap: 6, flexWrap: "wrap" }}>
                  <button
                    className="btn"
                    disabled={busy || (r.kind === "witness" && !pick[r.id])}
                    onClick={() =>
                      void call(
                        "characters/requests/answer",
                        { requestId: r.id, answer: "accept", knowledgeKey: pick[r.id] },
                        "Du har sagt ja.",
                      )
                    }
                  >
                    {r.kind === "vouch" ? "Gå i god" : "Vittna"}
                  </button>
                  <button
                    className="btn btn-quiet"
                    disabled={busy}
                    onClick={() =>
                      void call(
                        "characters/requests/answer",
                        { requestId: r.id, answer: "decline" },
                        "Du har sagt nej.",
                      )
                    }
                  >
                    Avböj
                  </button>
                </div>
                <input
                  className="field"
                  maxLength={300}
                  placeholder="Eller skriv ditt eget villkor"
                  aria-label="Eget villkor"
                  value={counter[r.id] ?? ""}
                  onChange={(e) => setCounter({ ...counter, [r.id]: e.target.value })}
                />
                <div>
                  <button
                    className="btn btn-quiet"
                    disabled={
                      busy || (counter[r.id] ?? "").trim().length < 3 || (r.kind === "witness" && !pick[r.id])
                    }
                    onClick={() =>
                      void call(
                        "characters/requests/answer",
                        { requestId: r.id, answer: "counter", text: counter[r.id], knowledgeKey: pick[r.id] },
                        "Ditt villkor är skickat.",
                      )
                    }
                  >
                    Skicka villkoret
                  </button>
                </div>
              </div>
            )}
            {r.sent && r.status === "countered" && (
              <div className="mk-row" style={{ gap: 6 }}>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() =>
                    void call(
                      "characters/requests/answer",
                      { requestId: r.id, answer: "accept" },
                      "Du godtog villkoret.",
                    )
                  }
                >
                  Godta villkoret
                </button>
                <button
                  className="btn btn-quiet"
                  disabled={busy}
                  onClick={() =>
                    void call(
                      "characters/requests/answer",
                      { requestId: r.id, answer: "decline" },
                      "Du avböjde.",
                    )
                  }
                >
                  Avböj
                </button>
              </div>
            )}
          </article>
        );
      })}
      <fieldset className="mk-card mk-col" style={{ gap: 6 }}>
        <legend className="t-ui-label">Be någon om något</legend>
        <div className="mk-row" style={{ gap: 6, flexWrap: "wrap" }}>
          <select
            className="field"
            value={form.kind}
            onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}
            aria-label="Vad du ber om"
          >
            {(Object.keys(KIND) as Kind[]).map((k) => (
              <option key={k} value={k}>
                {KIND[k].label}
              </option>
            ))}
          </select>
          <select
            className="field"
            value={form.personaId}
            onChange={(e) => setForm({ ...form, personaId: e.target.value })}
            aria-label="Vem du ber"
          >
            <option value="">Vem? (någon du vet namnet på)</option>
            {known.map((c) => (
              <option key={c.persona_id} value={c.persona_id}>
                {c.nickname ?? c.display_name ?? c.short_desc}
              </option>
            ))}
          </select>
          <select
            className="field"
            value={form.hours}
            onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })}
            aria-label="Svarstid"
          >
            {[6, 12, 24, 48].map((h) => (
              <option key={h} value={h}>
                Svar inom {h} timmar
              </option>
            ))}
          </select>
        </div>
        <span className="t-ui-caption muted">{KIND[form.kind].text}</span>
        <input
          className="field"
          maxLength={300}
          placeholder="Med dina egna ord"
          aria-label="Din begäran"
          value={form.text}
          onChange={(e) => setForm({ ...form, text: e.target.value })}
        />
        <div>
          <button
            className="btn"
            disabled={busy || !form.personaId || form.text.trim().length < 3}
            onClick={() =>
              void call("characters/requests/send", form, "Begäran är skickad.").then(() =>
                setForm({ ...form, text: "" }),
              )
            }
          >
            Skicka
          </button>
        </div>
      </fieldset>
      {msg && (
        <p className="t-ui-caption" role="status" style={{ margin: 0 }}>
          {msg}
        </p>
      )}
    </section>
  );
}
