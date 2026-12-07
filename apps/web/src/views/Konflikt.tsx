import {
  CONFLICT_GOALS,
  CONFLICT_TACTICS,
  healthWord,
  WEAPONS,
  type ConflictGoal,
  type ConflictTactic,
} from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";
import type { SceneParticipant } from "../lib/game.ts";

const MY_WEAPONS = ["hand", "klubba", "kniv", "svard", "yxa", "klor"] as const;
const TACTICS = Object.entries(CONFLICT_TACTICS) as [ConflictTactic, { label: string; help: string }][];
const cap = (t?: string) => (t ? t[0]!.toUpperCase() + t.slice(1) : "");

export interface MyConflict {
  id: string;
  scene_id: string;
  attacker: boolean;
  other_persona_id: string;
  other_label: string;
  goal: ConflictGoal;
  turn: number;
  window_ends_at: string;
  weapon: string;
  mine: { tactic: ConflictTactic; useBlood: boolean; yield?: boolean; weapon?: string } | null;
  other_ready: boolean;
  my_damage: number;
  my_blood: number;
  other_damage: number;
}

/** Valen inför en tur: taktik, vapen och blod. Samma i anfallet och i varje tur som följer. */
function Choices(props: {
  tactic: ConflictTactic;
  setTactic: (t: ConflictTactic) => void;
  weapon: string;
  setWeapon: (w: string) => void;
  useBlood: boolean;
  setUseBlood: (b: boolean) => void;
}) {
  return (
    <>
      <fieldset className="mk-row" style={{ border: 0, padding: 0, gap: 6, flexWrap: "wrap" }}>
        <legend className="t-ui-label">Hur du slåss</legend>
        {TACTICS.map(([id, t]) => (
          <button
            key={id}
            type="button"
            className={`chip${props.tactic === id ? " chip-brass" : ""}`}
            aria-pressed={props.tactic === id}
            onClick={() => props.setTactic(id)}
          >
            {t.label}
          </button>
        ))}
      </fieldset>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        {CONFLICT_TACTICS[props.tactic].help}
      </p>
      <div className="mk-row" style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label className="mk-col" style={{ gap: 4 }}>
          <span className="t-ui-label">Vapen</span>
          <select className="field" value={props.weapon} onChange={(e) => props.setWeapon(e.target.value)}>
            {MY_WEAPONS.map((w) => (
              <option key={w} value={w}>
                {cap(WEAPONS[w]!.name)}
              </option>
            ))}
          </select>
        </label>
        <label className="mk-row" style={{ gap: 6, alignItems: "center" }}>
          <input
            type="checkbox"
            checked={props.useBlood}
            onChange={(e) => props.setUseBlood(e.target.checked)}
          />
          <span className="t-ui-body">Använd blod: Potence och Celerity den här turen, och läkning</span>
        </label>
      </div>
    </>
  );
}

/** Anfall någon i scenen: välj mål, vapen och hur du slåss i första turen. */
export function ConflictStart(props: {
  client: SupabaseClient;
  characterId: string;
  sceneId: string;
  target: SceneParticipant;
  elysium: boolean;
  onClose: () => void;
  onStarted: () => void;
}) {
  const [goal, setGoal] = useState<ConflictGoal>("retirera");
  const [tactic, setTactic] = useState<ConflictTactic>("anfall");
  const [weapon, setWeapon] = useState("hand");
  const [useBlood, setUseBlood] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (props.elysium)
    return (
      <div className="mk-card person-menu" role="group" aria-label="Anfall">
        <p className="t-prose-small" style={{ margin: 0 }}>
          I Elysium är våld förbjudet. Den som bryter freden möter fursten. Möt hen någon annanstans.
        </p>
        <button className="btn btn-quiet" onClick={props.onClose}>
          Stäng
        </button>
      </div>
    );
  async function start() {
    setBusy(true);
    setError(null);
    const r = await callFn(
      props.client,
      "scenes/conflict",
      { sceneId: props.sceneId, personaId: props.target.persona_id, goal, weapon, tactic, useBlood },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) {
      setError(r.error.detail);
      return;
    }
    props.onStarted();
  }
  return (
    <div
      className="mk-card mk-col person-menu conflict-card"
      role="group"
      aria-label={`Anfall ${props.target.label}`}
    >
      <div className="t-title" style={{ fontSize: 18 }}>
        Anfall {props.target.label}
      </div>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        Alla här ser striden. Hen väljer själv hur hen möter dig och kan ge upp när som helst. Skadan stannar
        kvar efteråt.
      </p>
      <fieldset className="mk-col" style={{ border: 0, padding: 0, gap: 4 }}>
        <legend className="t-ui-label">Vad vill du uppnå?</legend>
        {(Object.entries(CONFLICT_GOALS) as [ConflictGoal, { label: string; help: string }][]).map(
          ([id, g]) => (
            <label key={id} className="mk-row" style={{ gap: 6, alignItems: "baseline" }}>
              <input type="radio" name="goal" checked={goal === id} onChange={() => setGoal(id)} />
              <span>
                <span className="t-ui-body">{g.label}.</span>{" "}
                <span className="t-ui-caption muted">{g.help}</span>
              </span>
            </label>
          ),
        )}
      </fieldset>
      <Choices
        tactic={tactic}
        setTactic={setTactic}
        weapon={weapon}
        setWeapon={setWeapon}
        useBlood={useBlood}
        setUseBlood={setUseBlood}
      />
      {error && (
        <p role="alert" className="t-blood" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      <span className="mk-row" style={{ gap: 8 }}>
        <button className="btn btn-primary" disabled={busy} onClick={start}>
          Anfall
        </button>
        <button className="btn btn-quiet" onClick={props.onClose}>
          Avstå
        </button>
      </span>
    </div>
  );
}

/** Den pågående striden: läget, ditt val inför turen och möjligheten att ge upp. */
export function ConflictPanel(props: {
  client: SupabaseClient;
  characterId: string;
  /** Ändras när något nytt händer i scenen, så att panelen läser om. */
  refresh: unknown;
  onChanged: () => void;
}) {
  const { client, characterId, refresh } = props;
  const [c, setC] = useState<MyConflict | null>(null);
  const [tactic, setTactic] = useState<ConflictTactic>("forsiktig");
  const [weapon, setWeapon] = useState("hand");
  const [useBlood, setUseBlood] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    void rpc(client, "my_conflict", { p_character: characterId }).then(({ data }) => {
      const next = (data ?? null) as MyConflict | null;
      setC(next);
      if (next) setWeapon(next.mine?.weapon ?? next.weapon);
    });
  }, [client, characterId, refresh]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  if (!c) return null;
  const expired = new Date(c.window_ends_at).getTime() <= now;
  const minutes = Math.max(0, Math.ceil((new Date(c.window_ends_at).getTime() - now) / 60000));

  async function send(path: "declare" | "settle", giveUp = false) {
    if (!c) return;
    setBusy(true);
    setError(null);
    const r = await callFn(
      client,
      `scenes/conflict/${path}`,
      path === "settle"
        ? { conflictId: c.id, turn: c.turn }
        : { conflictId: c.id, turn: c.turn, tactic, useBlood, weapon, yield: giveUp },
      { characterId },
    );
    setBusy(false);
    if (!r.ok && r.error.code !== "CONFLICT") setError(r.error.detail);
    props.onChanged();
    const { data } = await rpc(client, "my_conflict", { p_character: characterId });
    setC((data ?? null) as MyConflict | null);
  }

  return (
    <section className="mk-card mk-col conflict-card" aria-labelledby="conflict-heading" style={{ gap: 8 }}>
      <div className="overline">Strid · tur {c.turn}</div>
      <h3 id="conflict-heading" className="t-title" style={{ fontSize: 20, margin: 0 }}>
        {c.attacker ? `Du har anfallit ${c.other_label}` : `${cap(c.other_label)} har anfallit dig`}
      </h3>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        {c.attacker ? CONFLICT_GOALS[c.goal].label + "." : "Möt hen, försvara dig eller ge upp."} Du är{" "}
        {healthWord(c.my_damage).toLowerCase()} och har {c.my_blood} blod kvar. {cap(c.other_label)} ser{" "}
        {healthWord(c.other_damage).toLowerCase()} ut.
      </p>
      {c.mine ? (
        <p className="t-prose-small" style={{ margin: 0 }}>
          {c.mine.yield
            ? "Du har gett upp. Turen avgörs när hen har valt."
            : `Du har valt: ${CONFLICT_TACTICS[c.mine.tactic].label.toLowerCase()}. `}
          {!c.mine.yield && (c.other_ready ? "Turen avgörs nu." : "Väntar på att hen ska välja.")}
        </p>
      ) : (
        <Choices
          tactic={tactic}
          setTactic={setTactic}
          weapon={weapon}
          setWeapon={setWeapon}
          useBlood={useBlood}
          setUseBlood={setUseBlood}
        />
      )}
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        {expired
          ? "Tiden för turen är ute. Den som inte har valt kämpar försiktigt."
          : `${minutes} ${minutes === 1 ? "minut" : "minuter"} kvar att välja. ${c.other_ready ? "Hen har valt." : "Hen har inte valt än."}`}
      </p>
      {error && (
        <p role="alert" className="t-blood" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      <span className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
        {!c.mine && (
          <button className="btn btn-primary" disabled={busy} onClick={() => send("declare")}>
            Gör det
          </button>
        )}
        {expired && (
          <button className="btn" disabled={busy} onClick={() => send("settle")}>
            Avgör turen
          </button>
        )}
        {!c.mine?.yield && (
          <button className="btn btn-quiet" disabled={busy} onClick={() => send("declare", true)}>
            Ge upp
          </button>
        )}
      </span>
    </section>
  );
}
