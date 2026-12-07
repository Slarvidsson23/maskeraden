import {
  CLANS,
  costLine,
  humanityWord,
  TIE_STATES,
  type ClanId,
  type TieState,
} from "@maskeraden/rules-engine";
import type { StoryListItem } from "../lib/city.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { rpc } from "../lib/rpc.ts";

/** Det som står överst i I natt: kapitlets fråga, nästa avgörande och rutan Maskeraden och människan. */
export interface Compass {
  chapter: { number: number; night: number; nights: number; title: string | null };
  question: {
    title: string;
    question: string;
    decided: boolean;
    share: number;
    clocks: { label: string; value: number; steps: number }[];
  } | null;
  next: { kind: "court" | "promise"; nights: number; text: string }[];
  pending: number;
  court: {
    claimed_clan: string | null;
    standing: string;
    beliefs: { who: string; belief: string }[];
    markers: number;
  };
  truth: {
    clan: string | null;
    humanity: number;
    exposure: number;
    tie: string | null;
    tie_state: TieState | null;
    tie_threat?: boolean;
  };
  curve: { date: string; humanity: number; exposure: number }[];
}

export function useCompass(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [state, setState] = useState<{ compass: Compass | null; key: unknown }>({
    compass: null,
    key: undefined,
  });
  useEffect(() => {
    if (!client || !characterId) return;
    let live = true;
    void rpc(client, "night_compass", { p_character: characterId }).then(({ data }) => {
      if (live) setState({ compass: (data as unknown as Compass | null) ?? null, key: refresh });
    });
    return () => {
      live = false;
    };
  }, [client, characterId, refresh]);
  // Kompassen visar bara det servern har bekräftat efter den senaste handlingen (R2 i omtestet).
  return { compass: state.compass, fresh: state.key === refresh };
}

const STANDING: Record<string, string> = {
  newcomer: "ny i staden",
  guest: "gäst vid hovet",
  recognized: "erkänd av fursten",
  denied: "nekad erkännande",
};

/** Samma steg som jaktmarkerna använder: lugnt, frågor, utredning, kris. */
export function exposureWord(e: number): string {
  return e >= 7 ? "kris" : e >= 5 ? "utredning" : e >= 3 ? "frågor" : "lugnt";
}

const clan = (c: string | null) => (c ? (CLANS[c as ClanId]?.name ?? c) : "okänd");
const nightsText = (n: number) => (n <= 0 ? "i natt" : n === 1 ? "i morgon natt" : `om ${n} nätter`);

export function CompassHeader(props: {
  compass: Compass | null;
  /** Nästa tillfälle med bandet, när ett möte går att börja eller fortsätta. */
  tieNext?: StoryListItem;
  hoursLeft?: number | null;
  hoursMax?: number | null;
  onGo?: (to: string) => void;
  /** Servern har inte bekräftat läget efter den senaste handlingen än. */
  syncing?: boolean;
}) {
  const c = props.compass;
  if (!c) return null;
  const next = [...c.next].sort((a, b) => a.nights - b.nights);
  return (
    <section
      className={`compass${props.syncing ? " syncing" : ""}`}
      aria-label="Kapitlet"
      aria-busy={props.syncing}
    >
      {c.question && (
        <div className="compass-question">
          <div className="overline">Kapitlets fråga</div>
          <p className="t-title" style={{ fontSize: 20, margin: "2px 0 6px" }}>
            {c.question.question || c.question.title}
          </p>
          <div
            className="compass-share"
            title={c.question.clocks.map((k) => `${k.label}: ${k.value} av ${k.steps}`).join(" · ")}
          >
            <progress
              max={100}
              value={c.question.decided ? 100 : c.question.share}
              aria-label="Hur mycket som är avgjort"
            />
            <span className="t-ui-caption muted">
              {c.question.decided ? "Avgjort" : `${c.question.share} % avgjort`} · natt {c.chapter.night} av{" "}
              {c.chapter.nights} i kapitel {c.chapter.number}
            </span>
          </div>
        </div>
      )}
      {next.length > 0 && (
        <div className="compass-next">
          <div className="overline">Nästa avgörande</div>
          <ul className="t-prose-small">
            {next.slice(0, 3).map((n, i) => (
              <li key={i}>
                <b>
                  {n.kind === "promise"
                    ? "Ditt löfte"
                    : nightsText(n.nights).replace(/^./, (x) => x.toUpperCase())}
                </b>
                {n.kind === "promise" ? ` (senast ${nightsText(n.nights)}): ` : ": "}
                {n.text}
              </li>
            ))}
          </ul>
          {c.pending > 0 && (
            <p className="t-ui-caption muted" style={{ margin: 0 }}>
              {c.pending === 1 ? "Något du har gjort" : `${c.pending} saker du har gjort`} får följder längre
              fram.
            </p>
          )}
        </div>
      )}
      <MasqueradeBox compass={c} />
      {c.truth.tie && (
        <div className="mk-card tie-card" aria-label={`Bandet: ${c.truth.tie}`}>
          <div className="overline">{c.truth.tie}</div>
          <p className="t-prose-small" style={{ margin: "2px 0 6px" }}>
            {TIE_STATES[c.truth.tie_state ?? "tryggt"]}
            {c.truth.tie_threat && <b> {TIE_STATES.hotat}</b>}
          </p>
          {props.tieNext ? (
            <button className="btn" onClick={() => props.onGo?.(`view:map#story-${props.tieNext!.id}`)}>
              Visa scenkort: {props.tieNext.title} ·{" "}
              {props.tieNext.status === "paused"
                ? "redan betald"
                : costLine(props.tieNext.hours, props.hoursLeft, props.hoursMax).toLowerCase()}
            </button>
          ) : (
            <p className="t-ui-caption muted" style={{ margin: 0 }}>
              Inget möte väntar just nu. Telefonen kostar ingen tid.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/** Maskeraden och människan: vad hovet tror bredvid vad som är sant, och kurvorna över nätterna. */
function MasqueradeBox({ compass: c }: { compass: Compass }) {
  const h = humanityWord(c.truth.humanity);
  const humanity = [...c.curve.map((p) => p.humanity), c.truth.humanity];
  const exposure = [...c.curve.map((p) => p.exposure), c.truth.exposure];
  const beliefs = c.court.beliefs.slice(0, 3);
  return (
    <div className="mk-card compass-box">
      <div className="overline">Maskeraden och människan</div>
      <div className="compass-cols">
        <div>
          <div className="t-ui-label">Vad hovet tror</div>
          <ul className="t-prose-small">
            <li>
              Att du är {clan(c.court.claimed_clan)}, {STANDING[c.court.standing] ?? c.court.standing}.
            </li>
            {beliefs.map((b) => (
              <li key={b.who + b.belief}>
                {b.who} tror att du är {b.belief}.
              </li>
            ))}
            {c.court.markers !== 0 && (
              <li>
                {c.court.markers > 0
                  ? "Du har fler goda omdömen än dåliga."
                  : "Det har talats illa om dig inför hovet."}
              </li>
            )}
          </ul>
        </div>
        <div>
          <div className="t-ui-label">Vad som är sant</div>
          <ul className="t-prose-small">
            {c.truth.clan !== c.court.claimed_clan && <li>Du är {clan(c.truth.clan)}.</li>}
            <li>
              Människligheten är {c.truth.humanity}: {h.word.toLowerCase()}.
            </li>
            {c.truth.tie && (
              <li>
                {c.truth.tie}. {TIE_STATES[c.truth.tie_state ?? "tryggt"]}
                {c.truth.tie_threat && <b> {TIE_STATES.hotat}</b>}
              </li>
            )}
            <li>Maskeraden i staden: {exposureWord(c.truth.exposure)}.</li>
          </ul>
        </div>
      </div>
      <div className="compass-curves">
        <Spark label="Människlighet" values={humanity} max={10} tone="brass" />
        <Spark label="Exponering" values={exposure} max={10} tone="blood" />
      </div>
    </div>
  );
}

/** En liten kurva över nätterna. Bara en punkt ritas som en prick. */
function Spark(props: { label: string; values: number[]; max: number; tone: "brass" | "blood" }) {
  const w = 140;
  const hgt = 32;
  const n = props.values.length;
  const x = (i: number) => (n <= 1 ? w / 2 : (i * (w - 4)) / (n - 1) + 2);
  const y = (v: number) => hgt - 2 - (v / props.max) * (hgt - 4);
  const last = props.values[n - 1] ?? 0;
  const first = props.values[0] ?? 0;
  const trend = last > first ? "stigit" : last < first ? "sjunkit" : "legat still";
  return (
    <figure className="spark">
      <svg
        width={w}
        height={hgt}
        viewBox={`0 0 ${w} ${hgt}`}
        role="img"
        aria-label={`${props.label}: ${last} av ${props.max}, har ${trend} de senaste ${n} nätterna`}
      >
        <line x1={0} x2={w} y1={hgt - 2} y2={hgt - 2} className="spark-base" />
        {n > 1 && (
          <polyline
            className={`spark-line spark-${props.tone}`}
            points={props.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
          />
        )}
        <circle cx={x(n - 1)} cy={y(last)} r={3} className={`spark-dot spark-${props.tone}`} />
      </svg>
      <figcaption className="t-ui-caption muted">
        {props.label} · {last}
      </figcaption>
    </figure>
  );
}
