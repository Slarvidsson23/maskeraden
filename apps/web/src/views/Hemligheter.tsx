import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { Icon, Tag } from "@maskeraden/ui";
import { PRESSABLE, SHADOW_FIELD_LABEL, SHADOW_HOURS, type ShadowField } from "@maskeraden/rules-engine";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";
import type { KnowledgeEntry } from "../lib/pilot.ts";

interface ShadowResult {
  result: "success" | "failure" | "botch";
  dice: number[];
  difficulty: number;
  learned: { field: ShadowField; value: string }[];
  noticed: "no" | "felt" | "seen";
}

/**
 * Hemligheter om en person i kontaktboken: skugga hen för att se var hen jagar, bor och vad hen äger, och pressa
 * hen med det du vet. Det du ser blir en kunskapspost; det du pressar med måste du faktiskt ha.
 */
export function SecretsActions(props: {
  client: SupabaseClient;
  characterId: string;
  personaId: string;
  name: string;
  entries: KnowledgeEntry[];
  /** Att pressa riktar sig mot andra spelare; i enspelarläget finns det inte än. */
  canPress?: boolean;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<ShadowResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pressing, setPressing] = useState(false);
  const [entryId, setEntryId] = useState("");
  const [amount, setAmount] = useState(3);
  const [words, setWords] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const pressable = props.entries.filter(
    (e) => e.persona_id === props.personaId && e.id && PRESSABLE.includes(e.field),
  );

  async function doShadow() {
    setBusy(true);
    setErr(null);
    setOut(null);
    const r = await callFn<ShadowResult>(
      props.client,
      "characters/shadow",
      { personaId: props.personaId },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setErr(r.error.detail);
    setOut(r.data);
    props.onChanged();
  }

  async function press() {
    setBusy(true);
    setErr(null);
    const r = await callFn(
      props.client,
      "characters/blackmail/send",
      { entryId, amountK: amount, words },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setErr(r.error.detail);
    setSent(`Kravet är skickat. ${props.name} har två nätter på sig att svara.`);
    setPressing(false);
    setWords("");
    props.onChanged();
  }

  return (
    <div className="secrets mk-col" style={{ gap: 8 }}>
      <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button className="btn btn-quiet" disabled={busy} onClick={() => void doShadow()}>
          <Icon name="eye" className="heading-icon" />
          Skugga hen ({SHADOW_HOURS} timmar)
        </button>
        {props.canPress !== false && pressable.length > 0 && (
          <button
            className="btn btn-quiet"
            disabled={busy}
            aria-expanded={pressing}
            onClick={() => {
              setPressing((p) => !p);
              setEntryId(pressable[0]!.id!);
            }}
          >
            <Icon name="seal" className="heading-icon" />
            Pressa med det du vet
          </button>
        )}
      </div>
      {out && (
        <div
          className={`mk-card outcome ${out.learned.length > 0 ? "outcome-took" : "outcome-failed"}`}
          role="status"
        >
          <span className="overline">
            Skuggningen · {out.dice.join(" ")} mot {out.difficulty}
          </span>
          {out.learned.length > 0 ? (
            <ul className="result-notes">
              {out.learned.map((f) => (
                <li key={f.field}>
                  {SHADOW_FIELD_LABEL[f.field]}: {f.value}
                </li>
              ))}
            </ul>
          ) : (
            <p className="t-prose-small" style={{ margin: "6px 0 0" }}>
              {out.result === "success"
                ? "Du följde hen en bit men såg inget du inte redan visste."
                : "Du tappade bort hen i folkvimlet."}
            </p>
          )}
          {out.noticed !== "no" && (
            <p className="t-ui-caption t-amber" style={{ margin: "6px 0 0" }}>
              {out.noticed === "seen"
                ? "Hen vände sig om och såg dig. Hen vet vem som följde efter."
                : "Hen anade att någon följde efter. Hen vet inte vem."}
            </p>
          )}
        </div>
      )}
      {pressing && (
        <div className="mk-card mk-col" style={{ gap: 8 }}>
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            Du kräver kapital för att tiga. Betalar hen får du pengarna. Vägrar hen, eller svarar inte inom
            två nätter, kan du sprida det du vet: det blir ett rykte vid hovet och fler börjar titta på hen.
            Hen ser dig så som hen känner dig, och vet vad du vet.
          </p>
          <label className="mk-col">
            <span className="t-ui-label">Det du vet</span>
            <select className="field" value={entryId} onChange={(e) => setEntryId(e.target.value)}>
              {pressable.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.value}
                </option>
              ))}
            </select>
          </label>
          <label className="mk-col">
            <span className="t-ui-label">
              Kravet: <b className="t-mono">{amount} K</b>
            </span>
            <input
              type="range"
              min={1}
              max={20}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </label>
          <label className="mk-col">
            <span className="t-ui-label">Vad du skriver</span>
            <textarea
              className="field"
              rows={3}
              maxLength={600}
              value={words}
              placeholder="Säg det så att hen förstår, utan att säga för mycket."
              onChange={(e) => setWords(e.target.value)}
            />
          </label>
          <div>
            <button className="btn" disabled={busy || words.trim().length < 10} onClick={() => void press()}>
              Skicka kravet
            </button>
          </div>
        </div>
      )}
      {sent && (
        <p className="t-ui-caption" role="status" style={{ margin: 0 }}>
          {sent}
        </p>
      )}
      {err && (
        <p className="t-ui-caption t-blood" role="alert" style={{ margin: 0 }}>
          {err}
        </p>
      )}
    </div>
  );
}

interface Blackmail {
  id: string;
  mine: boolean;
  other: string;
  secret: string;
  amount: number;
  words: string;
  status: "open" | "paid" | "refused" | "revealed";
  due_at: string;
  can_reveal: boolean;
}

const STATUS: Record<Blackmail["status"], string> = {
  open: "Väntar på svar",
  paid: "Betalt",
  refused: "Vägrade",
  revealed: "Spritt",
};

/** Påtryckningarna: det du kräver av andra, och det andra kräver av dig. */
export function BlackmailPanel(props: {
  client: SupabaseClient;
  characterId: string;
  onChanged: () => void;
}) {
  const [list, setList] = useState<Blackmail[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data } = await rpc(props.client, "my_blackmail", { p_character: props.characterId });
    setList((data as Blackmail[] | null) ?? []);
  }, [props.client, props.characterId]);
  useEffect(() => {
    void load();
  }, [load]);
  if (list.length === 0) return null;

  async function act(path: string, body: unknown, ok: string) {
    setBusy(true);
    const r = await callFn(props.client, path, body, { characterId: props.characterId });
    setBusy(false);
    setMsg(r.ok ? ok : r.error.detail);
    if (r.ok) {
      await load();
      props.onChanged();
    }
  }

  return (
    <section className="mk-col" style={{ gap: 8, marginBottom: 24 }} aria-labelledby="patryckningar">
      <h2 id="patryckningar" className="t-ui-heading">
        <Icon name="seal" className="heading-icon" />
        Påtryckningar
      </h2>
      {list.map((b) => (
        <article
          key={b.id}
          className={`mk-card mk-col edge accent-${b.mine ? "brass" : "blood"}`}
          style={{ gap: 6 }}
        >
          <div className="tags">
            <Tag tone={b.mine ? "brass" : "blood"} icon="seal">
              {b.mine ? `Du pressar ${b.other}` : `${capitalize(b.other)} pressar dig`}
            </Tag>
            <Tag tone="muted">{STATUS[b.status]}</Tag>
          </div>
          <p className="t-prose-small" style={{ margin: 0 }}>
            ”{b.words}”
          </p>
          <p className="t-ui-caption" style={{ margin: 0 }}>
            {b.mine ? "Det du vet" : "Det hen vet"}: {b.secret}. Kravet: {b.amount} K.
            {b.status === "open" &&
              ` Svar senast ${new Date(b.due_at).toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" })}.`}
          </p>
          {!b.mine && b.status === "open" && (
            <div className="mk-row" style={{ gap: 8 }}>
              <button
                className="btn"
                disabled={busy}
                onClick={() =>
                  void act(
                    "characters/blackmail/answer",
                    { blackmailId: b.id, pay: true },
                    "Du betalade. Det stannar mellan er, så länge hen håller sitt ord.",
                  )
                }
              >
                Betala {b.amount} K
              </button>
              <button
                className="btn btn-quiet"
                disabled={busy}
                onClick={() =>
                  void act(
                    "characters/blackmail/answer",
                    { blackmailId: b.id, pay: false },
                    "Du vägrade. Hen kan sprida det hen vet.",
                  )
                }
              >
                Vägra
              </button>
            </div>
          )}
          {b.can_reveal && (
            <div>
              <button
                className="btn btn-quiet"
                disabled={busy}
                onClick={() =>
                  void act(
                    "characters/blackmail/reveal",
                    { blackmailId: b.id },
                    "Det är spritt. Ryktet går, och fler tittar nu åt hens håll.",
                  )
                }
              >
                Sprid det du vet
              </button>
            </div>
          )}
        </article>
      ))}
      {msg && (
        <p className="t-ui-caption" role="status" style={{ margin: 0 }}>
          {msg}
        </p>
      )}
    </section>
  );
}

const capitalize = (t: string) => (t ? t[0]!.toUpperCase() + t.slice(1) : t);
