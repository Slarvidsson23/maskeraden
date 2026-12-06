import {
  CHALLENGE_KINDS,
  CHALLENGE_MAX_POINTS,
  CHALLENGE_POINT_COST,
  CHALLENGES,
  EXPAND_MIN_LOYALTY,
  expandCost,
  HEAT_COOLING,
  HEAT_MAX,
  HEAT_THRESHOLDS,
  tendCost,
  type ChallengeKind,
} from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { Icon, Tag } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";

/** Ur my_empire: bara det egna. Den som rör sig mot dig syns aldrig. */
export interface Empire {
  heat: number;
  last_pressure: Pressure | null;
  pressure: Pressure;
  chains: { key: string; label: string; kinds: [string, string] }[];
  tended: string[];
  defending: {
    id: string;
    slug: string;
    name: string;
    kind: ChallengeKind;
    status: "open" | "held" | "lost" | "void";
    defense: number;
    rival: boolean;
    resolved_at: string | null;
  }[];
  attacking: {
    id: string;
    slug: string;
    name: string;
    kind: ChallengeKind;
    attack: number;
    status: "open" | "held" | "lost";
    resolved_at: string | null;
  }[];
}
interface Pressure {
  holdings: number;
  concentration: number;
  chains: number;
  total: number;
}

const k = (cents: number) => (cents / 100).toLocaleString("sv-SE", { maximumFractionDigits: 1 });
const currencyName = (kind: ChallengeKind) =>
  CHALLENGES[kind].currency === "capital" ? "K" : "underrättelser";

const HEAT_TEXT = [
  "Ingen tittar.",
  "Ingen tittar.",
  "Någon har lagt märke till dig.",
  "Det pratas.",
  "Det pratas mer.",
  "Någon rör sig.",
  "Någon räknar vad du äger.",
  "Hovet vill veta.",
  "Hovet frågar öppet.",
  "Maskeraden är i fara.",
  "Hela staden tittar.",
];

/** Uppmärksamheten: hur mycket staden ser av det du håller. */
export function EmpirePanel(props: { empire: Empire }) {
  const { heat, pressure, chains } = props.empire;
  const trend = pressure.total - HEAT_COOLING;
  return (
    <section className="mk-card mk-col edge accent-blood" style={{ gap: 8 }} aria-labelledby="uppmarksamhet">
      <div className="meter-lab">
        <span id="uppmarksamhet">
          <Icon name="heat" className="heading-icon" />
          Uppmärksamhet
        </span>
        <b>
          {heat} av {HEAT_MAX}
        </b>
      </div>
      <div
        className="heat-track"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={HEAT_MAX}
        aria-valuenow={heat}
        aria-label="Uppmärksamhet"
      >
        {Array.from({ length: HEAT_MAX }, (_, i) => (
          <i
            key={i}
            className={`${i < heat ? "f" : ""} ${HEAT_THRESHOLDS.some((t) => t.at === i + 1) ? "t" : ""}`}
          />
        ))}
      </div>
      <p className="t-ui-body" style={{ margin: 0 }}>
        {HEAT_TEXT[heat]}
      </p>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        Trycket från det du håller: {pressure.total} ({pressure.holdings} från rörelserna
        {pressure.concentration ? `, ${pressure.concentration} för att flera ligger i samma område` : ""}
        {pressure.chains ? `, ${pressure.chains} för kedjorna` : ""}). Staden glömmer {HEAT_COOLING} per
        kapitel.{" "}
        {trend > 0
          ? `Vid nästa kapitelskifte stiger uppmärksamheten med ${trend}.`
          : trend < 0
            ? `Vid nästa kapitelskifte svalnar den${heat > 0 ? ` med ${Math.min(heat, -trend)}` : ""}.`
            : "Den ligger still."}
      </p>
      <ul className="mk-col" style={{ gap: 2, listStyle: "none", padding: 0, margin: 0 }}>
        {HEAT_THRESHOLDS.map((t) => (
          <li key={t.key} className={`t-ui-caption ${heat >= t.at ? "" : "muted"}`}>
            <span className="t-ui-label">
              {t.at} {t.label}.
            </span>{" "}
            {t.text}
          </li>
        ))}
      </ul>
      {chains.length > 0 && (
        <div className="mk-row" style={{ gap: 6, flexWrap: "wrap" }}>
          {chains.map((c) => (
            <Tag key={c.key} tone="brass" icon="handshake">
              {c.label}
            </Tag>
          ))}
          <span className="t-ui-caption muted">Kedjorna räknas en nivå högre, men de syns.</span>
        </div>
      )}
    </section>
  );
}

function Status(props: { text: string | null; error?: boolean }) {
  if (!props.text) return null;
  return (
    <p className="t-ui-caption" role={props.error ? "alert" : "status"} style={{ margin: 0 }}>
      {props.text}
    </p>
  );
}

/** Skötsel och försvar för en av dina rörelser. */
export function CareAndDefense(props: {
  client: SupabaseClient;
  characterId: string;
  slug: string;
  name: string;
  level: number;
  loyalty: number;
  empire: Empire;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [releasing, setReleasing] = useState(false);
  const [points, setPoints] = useState(1);
  const tended = props.empire.tended.includes(props.slug);
  const open = props.empire.defending.filter((d) => d.slug === props.slug && d.status === "open");
  const past = props.empire.defending.filter((d) => d.slug === props.slug && d.status !== "open");

  const act = async (path: string, body: Record<string, unknown>, done: string) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    const r = await callFn(props.client, path, body, { characterId: props.characterId });
    setBusy(false);
    if (!r.ok) return setErr(r.error.detail);
    setMsg(done);
    setReleasing(false);
    props.onChanged();
  };

  return (
    <div className="mk-col" style={{ gap: 6, marginTop: 6 }}>
      {open.map((d) => (
        <div key={d.id} className="mk-col edge accent-blood" style={{ gap: 4, paddingLeft: 10 }}>
          <p className="t-ui-body" style={{ margin: 0 }}>
            <Icon name="conflict" className="heading-icon" />
            {d.rival ? "En rival" : "Någon"} rör sig mot {props.name}:{" "}
            {CHALLENGES[d.kind].label.toLowerCase()}.
          </p>
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            Förlorar du: {CHALLENGES[d.kind].lost} Ditt försvar hittills: {d.defense}. Du ser inte hur stark
            den andra sidan är. Lika räcker för att hålla.
          </p>
          {d.defense < CHALLENGE_MAX_POINTS && (
            <div className="mk-row" style={{ gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <label className="t-ui-caption">
                Sätt in{" "}
                <select
                  className="field"
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                  aria-label="Försvar"
                >
                  {Array.from({ length: CHALLENGE_MAX_POINTS - d.defense }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} ({k(n * CHALLENGE_POINT_COST)} {currencyName(d.kind)})
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="btn"
                disabled={busy}
                onClick={() =>
                  void act(
                    "economy/business/defend",
                    { challenge: d.id, points },
                    "Försvaret står. Det avgörs vid kapitelskiftet.",
                  )
                }
              >
                Försvara
              </button>
            </div>
          )}
        </div>
      ))}
      {past.slice(0, 2).map((d) => (
        <p key={d.id} className="t-ui-caption muted" style={{ margin: 0 }}>
          {CHALLENGES[d.kind].label}:{" "}
          {d.status === "held" ? "den höll" : d.status === "lost" ? "den höll inte" : "avbrutet"}.
        </p>
      ))}

      <div className="mk-row" style={{ gap: 6, flexWrap: "wrap" }}>
        <button
          className="btn btn-quiet"
          disabled={busy || tended}
          title="Lojaliteten +1, synligheten −1."
          onClick={() =>
            void act(
              "economy/business/tend",
              { slug: props.slug, action: "tend" },
              "Du tog dig tid med människorna där. Det märks.",
            )
          }
        >
          Vårda ({k(tendCost(props.level))} K)
        </button>
        {props.level < 5 && (
          <button
            className="btn btn-quiet"
            disabled={busy || tended || props.loyalty < EXPAND_MIN_LOYALTY}
            title="Nivån +1, synligheten +1, uppmärksamheten +1."
            onClick={() =>
              void act(
                "economy/business/tend",
                { slug: props.slug, action: "expand" },
                `${props.name} växer. Det syns.`,
              )
            }
          >
            Bygg ut ({k(expandCost(props.level))} K)
          </button>
        )}
        {!releasing ? (
          <button className="btn btn-quiet" disabled={busy} onClick={() => setReleasing(true)}>
            Släpp
          </button>
        ) : (
          <>
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                void act(
                  "economy/business/tend",
                  { slug: props.slug, action: "release" },
                  `Du släppte ${props.name}. De som visste vem du var vet det fortfarande.`,
                )
              }
            >
              Släpp den för gott
            </button>
            <button className="btn btn-quiet" onClick={() => setReleasing(false)}>
              Ångra
            </button>
          </>
        )}
      </div>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        {tended
          ? "Du har redan skött den det här kapitlet."
          : props.loyalty < EXPAND_MIN_LOYALTY && props.level < 5
            ? "För att bygga ut måste människan där bry sig mer. Vårda först."
            : "En sak per kapitel: vårda eller bygga ut."}
      </p>
      <Status text={msg} />
      <Status text={err} error />
    </div>
  );
}

/** Att röra sig mot en rörelse där du misstänker eller vet vem som står bakom. */
export function AttackForm(props: {
  client: SupabaseClient;
  characterId: string;
  slug: string;
  name: string;
  empire: Empire;
  onChanged: () => void;
}) {
  const [kind, setKind] = useState<ChallengeKind>("smutskastning");
  const [points, setPoints] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const mine = props.empire.attacking.filter((a) => a.slug === props.slug);
  const ongoing = mine.find((a) => a.status === "open");

  const go = async () => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    const r = await callFn<{ result: "opened" | "nobody" }>(
      props.client,
      "economy/business/attack",
      { slug: props.slug, kind, points },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setErr(r.error.detail);
    setMsg(
      r.data.result === "nobody"
        ? "Ingen står bakom den längre. Det du satte in är borta."
        : "Det är gjort. Det avgörs vid kapitelskiftet, och det märks på dig också.",
    );
    props.onChanged();
  };

  return (
    <div className="mk-col" style={{ gap: 6 }}>
      {mine
        .filter((a) => a.status !== "open")
        .slice(0, 2)
        .map((a) => (
          <p key={a.id} className="t-ui-caption muted" style={{ margin: 0 }}>
            Ditt försök ({CHALLENGES[a.kind].label.toLowerCase()}):{" "}
            {a.status === "lost" ? "det gick" : "den höll"}.
          </p>
        ))}
      {ongoing ? (
        <p className="t-ui-caption" style={{ margin: 0 }}>
          Du rör dig redan mot {props.name}: {CHALLENGES[ongoing.kind].label.toLowerCase()} med styrka{" "}
          {ongoing.attack}. Det avgörs vid kapitelskiftet.
        </p>
      ) : (
        <fieldset className="mk-col" style={{ border: 0, padding: 0, gap: 4 }}>
          <legend className="t-ui-label">Rör dig mot den</legend>
          {CHALLENGE_KINDS.map((id) => (
            <label key={id} className="mk-row" style={{ gap: 6, alignItems: "baseline" }}>
              <input
                type="radio"
                name={`angrepp-${props.slug}`}
                checked={kind === id}
                onChange={() => setKind(id)}
              />
              <span>
                <span className="t-ui-body">{CHALLENGES[id].label}.</span>{" "}
                <span className="t-ui-caption muted">
                  {CHALLENGES[id].lost} Kostar {currencyName(id)}.
                </span>
              </span>
            </label>
          ))}
          <div className="mk-row" style={{ gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <label className="t-ui-caption">
              Styrka{" "}
              <select
                className="field"
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                aria-label="Styrka"
              >
                {Array.from({ length: CHALLENGE_MAX_POINTS }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} ({k(n * CHALLENGE_POINT_COST)} {currencyName(kind)})
                  </option>
                ))}
              </select>
            </label>
            <button className="btn" disabled={busy} onClick={() => void go()}>
              Gör det
            </button>
          </div>
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            Ägaren ser att någon rör sig, men inte vem. Du ser inte hur hon försvarar sig. Ditt eget namn drar
            uppmärksamhet: +1.
          </p>
        </fieldset>
      )}
      <Status text={msg} />
      <Status text={err} error />
    </div>
  );
}
