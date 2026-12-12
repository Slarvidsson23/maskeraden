import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useMemo, useRef, useState } from "react";
import { ClanMark, type Clan } from "@maskeraden/ui";
import {
  AMBITIONS,
  ARCHETYPE_LABEL,
  CLANS,
  CONCEPTS,
  s0Character,
  s0Run,
  TIE_RELATIONS,
  TRAIT_LABEL,
  S0_START_CLANS,
  type ClanId,
  type Gender,
} from "@maskeraden/rules-engine";
import { SEASON_ZERO } from "@maskeraden/content/sasong-noll";
import { callFn } from "../lib/api.ts";

const SAVE_KEY = "sasong-noll";

interface Saved {
  name: string;
  tieName: string;
  gender: Gender;
  choices: string[];
}

function load(): Saved | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const s = raw ? (JSON.parse(raw) as Saved) : null;
    return s && Array.isArray(s.choices) ? s : null;
  } catch {
    return null;
  }
}
function save(s: Saved | null) {
  try {
    if (s) localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    else localStorage.removeItem(SAVE_KEY);
  } catch {
    /* utan lagring går det ändå, bara inte efter omladdning */
  }
}

/**
 * Säsong noll: rollen spelas fram i scener, från människan till hovet. Scenerna visas här, ur samma motor som
 * spelservern använder; när säsongen är slut skickas bara valen, och servern bygger rollen ur dem.
 */
export function SasongNoll(props: {
  client: SupabaseClient;
  limits: Record<string, string>;
  /** Klanerna som går att spela; säsong II öppnar fler skapare. */
  openClans?: string[] | null;
  onCreated: () => void;
  onCancel: () => void;
}) {
  const saved = useMemo(load, []);
  const [name, setName] = useState(saved?.name ?? "");
  const [tieName, setTieName] = useState(saved?.tieName ?? "");
  const [gender, setGender] = useState<Gender>(saved?.gender ?? "kvinna");
  const [choices, setChoices] = useState<string[]>(saved?.choices ?? []);
  const [started, setStarted] = useState(!!saved && saved.choices.length > 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const clans = (props.openClans ?? S0_START_CLANS).filter((c): c is ClanId => c in CLANS);
  const inputs = { name, tieName, clans };
  const run = useMemo(() => s0Run(SEASON_ZERO, choices, inputs), [choices, name, tieName, props.openClans]); // eslint-disable-line react-hooks/exhaustive-deps
  const result = run.done ? s0Character(SEASON_ZERO, run.state, inputs) : null;

  useEffect(() => {
    if (started) save({ name, tieName, gender, choices });
  }, [started, name, tieName, gender, choices]);
  useEffect(() => {
    if (started) heading.current?.focus();
  }, [choices.length, started]);

  const ready = name.trim().length >= 2 && tieName.trim().length >= 2;

  async function finish() {
    setBusy(true);
    setError(null);
    const r = await callFn<{ id: string }>(props.client, "characters", {
      seasonZero: { choices, name: name.trim(), tieName: tieName.trim() },
      gender,
      contentLimits: props.limits,
    });
    setBusy(false);
    if (!r.ok) return setError(r.error.detail);
    save(null);
    props.onCreated();
  }

  if (!started)
    return (
      <section className="mk-col" style={{ gap: 16, maxWidth: 680 }} aria-labelledby="s0-rubrik">
        <div className="overline">Säsong noll</div>
        <h2 id="s0-rubrik" className="t-display-l" style={{ margin: 0 }}>
          Innan Vinterhamn visste att du fanns
        </h2>
        <p className="t-prose">
          Du spelar fram din roll: vem du var som människa, vem du brydde dig om, vem som valde dig och vad
          det första året gjorde med dig. Dina val blir ditt rollformulär, dina övertygelser och skälet till
          att du nu går till furstinnan. Det tar ungefär en kvart.
        </p>
        <label className="mk-col" style={{ gap: 4 }}>
          <span className="t-ui-label">Ditt namn</span>
          <input className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="mk-col" style={{ gap: 4 }}>
          <span className="t-ui-label">Namnet på den du bryr dig mest om</span>
          <input
            className="field"
            value={tieName}
            maxLength={40}
            onChange={(e) => setTieName(e.target.value)}
          />
          <span className="t-ui-caption muted">Vem hen är för dig väljer du i den andra scenen.</span>
        </label>
        <div className="mk-row" role="radiogroup" aria-label="Kvinna eller man" style={{ gap: 6 }}>
          {(["kvinna", "man"] as const).map((g) => (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={gender === g}
              className={`btn ${gender === g ? "" : "btn-quiet"}`}
              onClick={() => setGender(g)}
            >
              {g === "kvinna" ? "Kvinna" : "Man"}
            </button>
          ))}
        </div>
        <div className="mk-row" style={{ gap: 8 }}>
          <button className="btn btn-primary" disabled={!ready} onClick={() => setStarted(true)}>
            Börja
          </button>
          <button className="btn btn-quiet" onClick={props.onCancel}>
            Tillbaka
          </button>
        </div>
      </section>
    );

  if (result) {
    const clan = CLANS[result.draft.clan];
    const concept = CONCEPTS.find((c) => c.id === result.concept);
    return (
      <section className="mk-col" style={{ gap: 14, maxWidth: 680 }} aria-labelledby="s0-slut">
        <div className="overline">Säsong noll · slut</div>
        <h2 id="s0-slut" ref={heading} tabIndex={-1} className="t-display-l" style={{ margin: 0 }}>
          {name.trim()}
        </h2>
        <p className="mk-row t-ui-body" style={{ gap: 8, margin: 0 }}>
          <ClanMark clan={result.draft.clan as Clan} /> {clan.name}, förvandlad av {result.sire.name}.{" "}
          {concept?.name}.
        </p>
        <p className="t-prose-small muted" style={{ margin: 0 }}>
          {result.sire.who}
        </p>
        {result.reason && (
          <p className="t-prose" style={{ margin: 0 }}>
            <strong>{result.reason.title}.</strong> {result.reason.text}
          </p>
        )}
        <dl className="mk-col" style={{ gap: 4, margin: 0 }}>
          <div className="t-ui-caption">
            <dt className="t-ui-label" style={{ display: "inline" }}>
              Natur:{" "}
            </dt>
            <dd style={{ display: "inline", margin: 0 }}>
              {ARCHETYPE_LABEL[result.draft.nature] ?? result.draft.nature} · uppträder som{" "}
              {ARCHETYPE_LABEL[result.draft.demeanor] ?? result.draft.demeanor}
            </dd>
          </div>
          <div className="t-ui-caption">
            <dt className="t-ui-label" style={{ display: "inline" }}>
              Det du lärde dig mest:{" "}
            </dt>
            <dd style={{ display: "inline", margin: 0 }}>
              {Object.entries(result.draft.disciplines)
                .map(([d, v]) => `${TRAIT_LABEL[d] ?? d} ${v}`)
                .join(", ")}
            </dd>
          </div>
          {result.tie && (
            <div className="t-ui-caption">
              <dt className="t-ui-label" style={{ display: "inline" }}>
                Den du bryr dig om:{" "}
              </dt>
              <dd style={{ display: "inline", margin: 0 }}>
                {tieName.trim()}, {TIE_RELATIONS[result.tie.relation]}
              </dd>
            </div>
          )}
          {result.ambition && (
            <div className="t-ui-caption">
              <dt className="t-ui-label" style={{ display: "inline" }}>
                Det du vill:{" "}
              </dt>
              <dd style={{ display: "inline", margin: 0 }}>{AMBITIONS[result.ambition]?.label}</dd>
            </div>
          )}
        </dl>
        <div>
          <h3 className="t-ui-label" style={{ margin: "4px 0" }}>
            Det du fortfarande tror på
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {result.convictions.map((c) => (
              <li key={c.key} className="t-prose-small">
                {c.text}
              </li>
            ))}
          </ul>
        </div>
        {error && (
          <p className="t-blood" role="alert">
            {error}
          </p>
        )}
        <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn-primary" disabled={busy} onClick={() => void finish()}>
            {busy ? "Staden förbereds …" : "Gå till Vinterhamn"}
          </button>
          <button className="btn btn-quiet" disabled={busy} onClick={() => setChoices((c) => c.slice(0, -1))}>
            Backa
          </button>
        </div>
      </section>
    );
  }

  const sc = run.scene;
  if (!sc)
    return (
      <p role="alert">
        Säsong noll gick inte att läsa.{" "}
        <button className="btn btn-quiet" onClick={() => setChoices([])}>
          Börja om
        </button>
      </p>
    );
  return (
    <section className="mk-col" style={{ gap: 12, maxWidth: 680 }} aria-labelledby="s0-scen">
      <div className="overline">Säsong noll · {sc.actLabel}</div>
      <h2 id="s0-scen" ref={heading} tabIndex={-1} className="t-display-l" style={{ margin: 0 }}>
        {sc.title}
      </h2>
      <p className="t-prose" style={{ maxWidth: "65ch" }}>
        {sc.text}
      </p>
      <ol
        className="mk-col scen-val"
        style={{ gap: 10, padding: 0, listStyle: "none" }}
        aria-label="Dina val"
      >
        {sc.choices.map((c, i) => (
          <li key={c.id}>
            <button
              className="mk-card pick"
              style={{ width: "100%", textAlign: "left" }}
              onClick={() => setChoices((x) => [...x, c.id])}
            >
              <span className="t-ui-body">
                {i + 1}. {c.label}
              </span>
              {c.intent && <span className="t-ui-caption muted"> {c.intent}</span>}
            </button>
          </li>
        ))}
      </ol>
      <div className="mk-row" style={{ gap: 8 }}>
        {choices.length > 0 && (
          <button className="btn btn-quiet" onClick={() => setChoices((c) => c.slice(0, -1))}>
            Backa
          </button>
        )}
        <button
          className="btn btn-quiet"
          onClick={() => {
            save(null);
            setChoices([]);
            setStarted(false);
          }}
        >
          Börja om
        </button>
      </div>
    </section>
  );
}
