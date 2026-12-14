import { HumanityCandles, HumanityScale } from "./Manniskoljus.tsx";
import {
  AMBITIONS,
  PROMISE_STATUS_LABEL,
  type PromiseStatus,
  EARNED_TRAITS,
  TRAIT_PREFIX,
  type EarnedTraitKey,
  humanityTier,
  personalize,
  TIE_RELATIONS,
  TIE_STATES,
  VOWS,
  type TieState,
} from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";
import type { MyCharacter } from "../lib/session.ts";

/**
 * Första natten: det rollen vill, och människan hon inte vill förlora. Ambitionen öppnar scener, bandet sätter
 * gränser. Väljs en gång.
 */
export function AmbitionCard(props: { client: SupabaseClient; character: MyCharacter; onDone: () => void }) {
  const [ambition, setAmbition] = useState<string>("");
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("syster");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    setBusy(true);
    setError(null);
    const r = await callFn(
      props.client,
      "characters/ambition",
      { ambition, tieName: name.trim(), tieRelation: relation },
      { characterId: props.character.id },
    );
    setBusy(false);
    if (!r.ok) setError(r.error.detail);
    else props.onDone();
  }
  return (
    <section className="mk-card mk-col" style={{ gap: 10, marginTop: 16 }} aria-labelledby="ambition-heading">
      <div className="overline">Innan natten börjar</div>
      <h2 id="ambition-heading" className="t-title" style={{ fontSize: 22, margin: 0 }}>
        Vad vill du, och vem vill du inte förlora?
      </h2>
      <p className="t-prose-small muted" style={{ margin: 0, maxWidth: 620 }}>
        Ambitionen öppnar scener som bara du får. Människan du väljer finns kvar i ditt liv, och berättelserna
        kommer att fråga vad du är beredd att göra mot henne för det du vill. Du väljer en gång.
      </p>
      <fieldset className="mk-col" style={{ border: 0, padding: 0, gap: 4 }}>
        <legend className="t-ui-label">Din ambition</legend>
        {Object.entries(AMBITIONS).map(([id, a]) => (
          <label key={id} className="mk-row" style={{ gap: 6, alignItems: "baseline" }}>
            <input type="radio" name="ambition" checked={ambition === id} onChange={() => setAmbition(id)} />
            <span>
              <span className="t-ui-body">{a.label}.</span>{" "}
              <span className="t-ui-caption muted">{a.text}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="mk-row" style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label className="mk-col" style={{ gap: 4 }}>
          <span className="t-ui-label">En människa som fortfarande tror att du lever</span>
          <input
            className="field"
            value={name}
            maxLength={40}
            placeholder="Till exempel: Elin"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="mk-col" style={{ gap: 4 }}>
          <span className="t-ui-label">Hen är</span>
          <select className="field" value={relation} onChange={(e) => setRelation(e.target.value)}>
            {Object.entries(TIE_RELATIONS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        Utan en människa blir det lättare, och ensammare. Du kan lämna namnet tomt.
      </p>
      {error && (
        <p role="alert" className="t-blood" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      <span>
        <button className="btn btn-primary" disabled={busy || !ambition} onClick={save}>
          Det här är jag
        </button>
      </span>
    </section>
  );
}

interface Insight {
  key: string;
  title: string;
  text: string;
}

/** Människan på rollbladet: Humanity i ord, ambitionen, bandet och insikterna. */
export function HumanityCard(props: { client: SupabaseClient; character: MyCharacter; humanity: number }) {
  const { character } = props;
  const [insights, setInsights] = useState<Insight[]>([]);
  useEffect(() => {
    void props.client
      .from("insight")
      .select("key, title, text")
      .eq("character_id", character.id)
      .order("created_at")
      .then(({ data }) => setInsights((data ?? []) as Insight[]));
  }, [props.client, character.id]);
  const tier = humanityTier(props.humanity);
  // Egenskaperna rollen har förtjänat sparas som insikter; de visas för sig, med fördel och baksida.
  const earned = insights.flatMap((i) =>
    i.key.startsWith(TRAIT_PREFIX)
      ? [EARNED_TRAITS[i.key.slice(TRAIT_PREFIX.length) as EarnedTraitKey]].filter(Boolean)
      : [],
  );
  const plain = insights.filter((i) => !i.key.startsWith(TRAIT_PREFIX));
  const amb = character.ambition ? AMBITIONS[character.ambition] : null;
  return (
    <section className="mk-card mk-col" style={{ gap: 8, marginTop: 12 }} aria-labelledby="manniskan-heading">
      <h2 id="manniskan-heading" className="t-title" style={{ fontSize: 20, margin: 0 }}>
        Människan
      </h2>
      <p className="t-prose-small" style={{ margin: 0 }}>
        <b>{tier.word}.</b> {tier.text}
      </p>
      <HumanityCandles value={props.humanity} />
      <HumanityScale value={props.humanity} />
      {amb && (
        <p className="t-prose-small" style={{ margin: 0 }}>
          <span className="t-ui-label">Ambition: </span>
          {amb.label}. <span className="muted">{amb.text}</span>
        </p>
      )}
      {character.tie_name && (
        <p className="t-prose-small" style={{ margin: 0 }}>
          <span className="t-ui-label">Bandet: </span>
          {character.tie_name}, {TIE_RELATIONS[character.tie_relation ?? ""] ?? "någon du älskar"}.{" "}
          <span className="muted">{TIE_STATES[(character.tie_state ?? "tryggt") as TieState]}</span>
        </p>
      )}
      {earned.length > 0 && (
        <div>
          <span className="t-ui-label">Egenskaper du har förtjänat</span>
          <ul className="t-prose-small earned-traits" style={{ margin: "4px 0 0" }}>
            {earned.map((t) => (
              <li key={t.key}>
                <b>{t.title}.</b> <span className="muted">{t.earnedBy}</span>
                <br />
                <span className="trait-plus">Fördel:</span> {t.advantage}{" "}
                <span className="trait-minus">Baksida:</span> {t.drawback}
              </li>
            ))}
          </ul>
        </div>
      )}
      {plain.length > 0 && (
        <div>
          <span className="t-ui-label">Insikter</span>
          <ul className="t-prose-small" style={{ margin: "4px 0 0" }}>
            {plain.map((i) => (
              <li key={i.key}>
                <b>{i.title}.</b> {i.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/**
 * Löftena: det rollen säger att hon aldrig skulle göra. När hon har gjort det står båda meningarna i dagboken.
 * Högst tre, och inga är också ett svar.
 */
export function VowsCard(props: { client: SupabaseClient; character: MyCharacter; onDone: () => void }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tie = props.character.tie_name
    ? {
        name: props.character.tie_name,
        relation: props.character.tie_relation ?? "van",
        state: (props.character.tie_state ?? "tryggt") as TieState,
      }
    : null;
  const toggle = (k: string) =>
    setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : c.length >= 3 ? c : [...c, k]));
  async function save() {
    setBusy(true);
    setError(null);
    const r = await callFn(
      props.client,
      "characters/vows",
      { vows: chosen },
      { characterId: props.character.id },
    );
    setBusy(false);
    if (!r.ok) setError(r.error.detail);
    else props.onDone();
  }
  return (
    <section className="mk-card mk-col" style={{ gap: 10, marginTop: 16 }} aria-labelledby="vows-heading">
      <div className="overline">Innan natten börjar</div>
      <h2 id="vows-heading" className="t-title" style={{ fontSize: 22, margin: 0 }}>
        Vad skulle du aldrig göra?
      </h2>
      <p className="t-prose-small muted" style={{ margin: 0, maxWidth: 620 }}>
        Välj högst tre. Ingen annan ser dem. Om du en natt gör det du sa att du aldrig skulle göra, står båda
        meningarna i din dagbok, bredvid varandra. Löftena gäller från det att du sparar dem; det du redan har
        gjort räknas inte som ett brott mot dem.
      </p>
      <fieldset className="mk-col" style={{ border: 0, padding: 0, gap: 4 }}>
        <legend className="t-ui-label">Jag skulle aldrig …</legend>
        {Object.entries(VOWS).map(([k, text]) => (
          <label key={k} className="mk-row" style={{ gap: 6, alignItems: "baseline" }}>
            <input type="checkbox" checked={chosen.includes(k)} onChange={() => toggle(k)} />
            <span className="t-ui-body">{personalize(text, tie)}</span>
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="t-blood" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      <span>
        <button className="btn btn-primary" disabled={busy} onClick={save}>
          {chosen.length === 0 ? "Jag lovar ingenting" : "Det här lovar jag mig själv"}
        </button>
      </span>
    </section>
  );
}

interface PromiseRow {
  text: string;
  due_at: string;
  title: string;
  kept: boolean;
  /** Läget i ord. Äldre svar saknar fältet och räknas som väntande eller hållna. */
  status?: PromiseStatus;
  /** Scenen där löftet hålls. */
  scene?: string | null;
}

/** Löftets läge, också för svar från en äldre server. */
export function promiseStatus(r: Pick<PromiseRow, "kept" | "status">): PromiseStatus {
  return r.status ?? (r.kept ? "hallet" : "vantar");
}

/** Förfaller löftet innan nästa kväll? */
export function dueTonight(dueAt: string, now: Date = new Date()): boolean {
  const ms = new Date(dueAt).getTime() - now.getTime();
  return ms >= 0 && ms < 24 * 3600 * 1000;
}

/**
 * Löften med deadline: det rollen har lovat någon, och hur länge hon har på sig. Bara de egna. Det som har avgjorts
 * den senaste veckan står kvar med sitt läge i ord, så att "brutet", "hållet" och "omförhandlat" går att läsa utan
 * färg (korrigeringsplanen 12 dec), och ett väntande löfte leder till scenen där det hålls.
 */
export function PromisesCard(props: {
  client: SupabaseClient;
  characterId: string;
  refresh?: unknown;
  onGo?: (target: string) => void;
}) {
  const [rows, setRows] = useState<PromiseRow[]>([]);
  // Läses om efter varje handling, så att ett hållet löfte syns som hållet direkt efter kvittot (NG4).
  useEffect(() => {
    void rpc(props.client, "my_promises", { p_character: props.characterId }).then(({ data }) =>
      setRows((data as PromiseRow[] | null) ?? []),
    );
  }, [props.client, props.characterId, props.refresh]);
  if (rows.length === 0) return null;
  return (
    <section
      className="mk-card mk-col edge accent-blood"
      style={{ gap: 8, marginTop: 12 }}
      aria-labelledby="loften-h"
    >
      <h2 id="loften-h" className="t-title" style={{ fontSize: 20, margin: 0 }}>
        Det du har lovat
      </h2>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        Datumet är en frist, inte en bokad tid: du kan hålla löftet vilken natt som helst före dess.
      </p>
      <ul className="mk-col" style={{ gap: 8, listStyle: "none", padding: 0, margin: 0 }}>
        {rows.map((r, i) => {
          const status = promiseStatus(r);
          const tonight = status === "vantar" && dueTonight(r.due_at);
          return (
            <li key={i} className={`t-prose-small promise promise-${status}`}>
              <span className={`chip promise-chip promise-chip-${status}`}>
                {tonight ? "Förfaller i natt" : PROMISE_STATUS_LABEL[status]}
              </span>{" "}
              {r.text}{" "}
              {status === "vantar" && (
                <span className="t-ui-caption muted">
                  Senast{" "}
                  {new Date(r.due_at).toLocaleDateString("sv-SE", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                  .
                </span>
              )}
              {status === "vantar" && r.scene && props.onGo && (
                <>
                  {" "}
                  <button className="btn btn-quiet" onClick={() => props.onGo!(`view:map#story-${r.scene}`)}>
                    Till scenen
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
