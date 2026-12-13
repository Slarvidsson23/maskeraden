/**
 * Giovannikrönikan, del I: ingången (G4). Spelaren ser från start att krönikan har fyra delar (beslut 13 december),
 * svarar på förberättelsens fyra frågor om livet innan inbjudan, och får en klan föreslagen. Hon bekräftar eller
 * byter, och börjar som människa på värdshuset Röda lammet 1444.
 */
import { calibrate, CLANS, type ClanId } from "@maskeraden/rules-engine";
import {
  KARPATERNA_CLAN_HINT,
  KARPATERNA_NAMES,
  KARPATERNA_OPEN_CLANS,
  KARPATERNA_PROLOGUE,
} from "@maskeraden/content";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useMemo, useState } from "react";
import { callFn } from "../lib/api.ts";

const PARTS: { title: string; years: string; line: string }[] = [
  { title: "Del I. Den sista måltiden", years: "1444", line: "En inbjudan till middag i Karpaterna." },
  { title: "Del II. Blod och eld", years: "1666", line: "Rom, ett kloster i bergen och London som brinner." },
  {
    title: "Del III. Solen har gått ner",
    years: "1848–1882",
    line: "London och Egypten, som en av de äldre.",
  },
  {
    title: "Del IV. Den nya sjukan",
    years: "1929–1999",
    line: "Boston i sjuttio år, och en kvinna som bär ditt ansikte.",
  },
];

export function GiovanniStart(props: {
  client: SupabaseClient;
  limits: Record<string, string>;
  /** En gäst skriver inget eget namn utan väljer ett ur listan. */
  guest?: boolean;
  onCreated: () => void;
  onCancel: () => void;
  /** Börja i del II, III eller IV med en ny rollperson. */
  onPart?: (part: 2 | 3 | 4) => void;
}) {
  const [answers, setAnswers] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [gender, setGender] = useState<"kvinna" | "man">("kvinna");
  const [clan, setClan] = useState<ClanId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const q = KARPATERNA_PROLOGUE[answers.length];
  const result = useMemo(
    () =>
      answers.length === KARPATERNA_PROLOGUE.length
        ? calibrate(KARPATERNA_PROLOGUE, answers, KARPATERNA_OPEN_CLANS)
        : null,
    [answers],
  );
  const picked = clan ?? result?.clan ?? null;

  async function create() {
    if (!picked) return;
    setBusy(true);
    setError(null);
    const res = await callFn<{ id: string }>(props.client, "characters", {
      giovanni: { answers, name: name.trim(), clan: picked },
      gender,
      contentLimits: props.limits,
    });
    setBusy(false);
    if (!res.ok) return setError(res.error.detail);
    props.onCreated();
  }

  return (
    <section className="mk-col" style={{ gap: 20, maxWidth: "70ch" }} aria-labelledby="giovanni-rubrik">
      <div className="overline">Giovannikrönikan</div>
      <h1 id="giovanni-rubrik" className="t-display-l" style={{ margin: 0 }}>
        En krönika i fyra delar
      </h1>
      <ol className="mk-col" style={{ gap: 4, paddingLeft: 20, margin: 0 }}>
        {PARTS.map((p, i) => (
          <li key={p.title} className={i === 0 ? "t-body" : "t-ui-caption"}>
            <strong>{p.title}</strong> ({p.years}). {p.line}
          </li>
        ))}
      </ol>
      <p className="t-prose-small" style={{ margin: 0 }}>
        Det du väljer följer med från del till del. Du börjar som människa, och det är inte säkert att du
        slutar som en.
      </p>
      {props.onPart && (
        <p className="t-prose-small" style={{ margin: 0 }}>
          Du kan också börja i del II, 1666, med en ny rollperson i någon av de tretton klanerna, i del III,
          1848, som en äldste i Camarillan eller Sabbat, eller i del IV, 1929, som en äldste i Boston.{" "}
          <button type="button" className="btn btn-quiet" onClick={() => props.onPart!(2)}>
            Börja i del II
          </button>{" "}
          <button type="button" className="btn btn-quiet" onClick={() => props.onPart!(3)}>
            Börja i del III
          </button>{" "}
          <button type="button" className="btn btn-quiet" onClick={() => props.onPart!(4)}>
            Börja i del IV
          </button>
        </p>
      )}

      {q && (
        <article className="mk-card mk-col" style={{ gap: 10 }} aria-live="polite">
          <div className="overline">
            Förberättelsen, {answers.length + 1} av {KARPATERNA_PROLOGUE.length}
          </div>
          <p className="t-prose" style={{ margin: 0 }}>
            {q.text}
          </p>
          {q.options.map((o) => (
            <button
              key={o.id}
              type="button"
              className="btn btn-quiet"
              style={{ textAlign: "left" }}
              onClick={() => setAnswers([...answers, o.id])}
            >
              {o.label}
            </button>
          ))}
          {answers.length > 0 && (
            <div>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => setAnswers(answers.slice(0, -1))}
              >
                ← Tillbaka
              </button>
            </div>
          )}
        </article>
      )}

      {result && picked && (
        <article className="mk-card mk-col" style={{ gap: 10 }}>
          <div className="overline">Vem du är</div>
          <p className="t-prose" style={{ margin: 0 }}>
            {KARPATERNA_CLAN_HINT[picked] ?? ""}
          </p>
          <fieldset className="mk-row" style={{ gap: 8, border: 0, padding: 0, flexWrap: "wrap" }}>
            <legend className="t-ui-caption">Klanen du kommer att tillhöra, om du överlever middagen</legend>
            {KARPATERNA_OPEN_CLANS.map((c) => (
              <label key={c} className="mk-row" style={{ gap: 4 }}>
                <input type="radio" name="klan" checked={picked === c} onChange={() => setClan(c)} />
                {CLANS[c].name}
                {c === result.clan && " (föreslagen)"}
              </label>
            ))}
          </fieldset>
          {props.guest ? (
            <fieldset className="mk-row" style={{ gap: 8, border: 0, padding: 0, flexWrap: "wrap" }}>
              <legend className="t-ui-caption">Ditt namn</legend>
              {KARPATERNA_NAMES[gender].map((n) => (
                <label key={n} className="mk-row" style={{ gap: 4 }}>
                  <input type="radio" name="namn" checked={name === n} onChange={() => setName(n)} />
                  {n}
                </label>
              ))}
            </fieldset>
          ) : (
            <label className="mk-col" style={{ gap: 4 }}>
              <span className="t-ui-caption">Ditt namn</span>
              <input
                className="input"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}
          <fieldset className="mk-row" style={{ gap: 12, border: 0, padding: 0 }}>
            <legend className="t-ui-caption">Du är</legend>
            {(["kvinna", "man"] as const).map((g) => (
              <label key={g} className="mk-row" style={{ gap: 4 }}>
                <input
                  type="radio"
                  name="kon"
                  checked={gender === g}
                  onChange={() => {
                    setGender(g);
                    // Gästens namn hör till listan för valt kön.
                    if (props.guest) setName("");
                  }}
                />
                {g === "kvinna" ? "Kvinna" : "Man"}
              </label>
            ))}
          </fieldset>
          <div className="mk-row" style={{ gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || name.trim().length < 2}
              onClick={() => void create()}
            >
              {busy ? "Reser till Röda lammet …" : "Ta emot inbjudan"}
            </button>
          </div>
          {error && (
            <p className="t-ui-caption" role="alert">
              {error}
            </p>
          )}
        </article>
      )}

      <div>
        <button type="button" className="btn btn-quiet" onClick={props.onCancel}>
          Tillbaka till startsidan
        </button>
      </div>
    </section>
  );
}
