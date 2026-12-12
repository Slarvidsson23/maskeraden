import { HUNT_METHODS, TRAIT_LABEL, type HuntMethodId, hoursWord } from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import { callFn } from "../lib/api.ts";
import type { HuntingGround } from "../lib/game.ts";
import { render, type Observation } from "../lib/templates.ts";

const RIGHTS_LABEL: Record<string, { label: string; cls: string }> = {
  commons: { label: "Allmänning", cls: "chip-brass" },
  domain: { label: "Din domän", cls: "chip-brass" },
  none: { label: "Ingen jakträtt", cls: "chip-amber" },
  forbidden: { label: "Jakt förbjuden", cls: "chip-blood" },
};

/** Jaktmarkerna och jaktkortet. Ett jaktslag tar en timme av natten. */
export function HuntPanel(props: {
  client: SupabaseClient;
  characterId: string;
  grounds: HuntingGround[];
  blood: { current: number; max: number } | null;
  hoursLeft: number | null;
  onDone: () => void;
}) {
  const [areaId, setAreaId] = useState<string | null>(null);
  const [method, setMethod] = useState<HuntMethodId>("streetwise");
  const [desired, setDesired] = useState(2);
  const [willpower, setWillpower] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  // Förutsättningarna för vald plats och vald metod, från spelservern (inga tärningar, ingen tid).
  const [preview, setPreview] = useState<{
    pool: number;
    difficulty: number;
    chance: string;
    reasons: string[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = useRef(crypto.randomUUID());
  const form = useRef<HTMLDivElement>(null);
  // Valen för jakten ska synas när spelaren har valt mark, utan att hon behöver leta efter dem.
  useEffect(() => {
    if (areaId) form.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [areaId]);
  const area = props.grounds.find((g) => g.area_id === areaId) ?? null;
  useEffect(() => {
    setPreview(null);
    if (!areaId) return;
    let live = true;
    void callFn<{ pool: number; difficulty: number; chance: string; reasons: string[] }>(
      props.client,
      "actions/hunt/preview",
      { areaId, method },
      { characterId: props.characterId },
    ).then((r) => live && r.ok && setPreview(r.data));
    return () => {
      live = false;
    };
  }, [props.client, props.characterId, areaId, method, props.hoursLeft]);
  const missing = props.blood ? props.blood.max - props.blood.current : 10;

  async function go() {
    if (!area) return;
    setBusy(true);
    setError(null);
    const r = await callFn<{ result: Record<string, unknown>; conscience?: string | null }>(
      props.client,
      "actions/hunt",
      { areaId: area.area_id, method, desired, willpower },
      { characterId: props.characterId, idempotencyKey: key.current },
    );
    setBusy(false);
    if (r.ok) {
      // Ny nyckel först när utfallet är känt. Efter ett tappat svar skickas samma nyckel igen, och servern
      // svarar med den jakt som redan är gjord i stället för att jaga en gång till.
      key.current = crypto.randomUUID();
      const o = { template: "hunt.result", params: r.data.result } as unknown as Observation;
      const moral =
        r.data.conscience === "held"
          ? " Ditt samvete höll, men du vet vad du gjorde."
          : r.data.conscience === "lost" || r.data.conscience === "broken"
            ? " Något i dig blev kallare i natt. Din mänsklighet sjönk."
            : "";
      // Tjuvjakt syns i samma besked som jakten (fjärde omtestet).
      const poach =
        area.rights === "none"
          ? " Ingen har gett dig rätt att jaga här. Sheriffen kommer att höra om det."
          : "";
      setResult(render(o).text + moral + poach);
      props.onDone();
    } else setError(r.error.detail);
  }

  return (
    <section id="mal-jakt" tabIndex={-1} style={{ marginTop: 40, scrollMarginTop: 16 }} data-lots="jakt">
      <div className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <h2 className="t-display-l" style={{ fontSize: 28, margin: 0 }}>
          Jaktmarker
        </h2>
        <span className="mk-row" style={{ gap: 8 }}>
          {props.blood && (
            <span className="chip chip-blood">
              Blod {props.blood.current}/{props.blood.max}
            </span>
          )}
          {props.hoursLeft !== null && (
            <span className="chip chip-amber">{hoursWord(props.hoursLeft)} kvar i natt</span>
          )}
        </span>
      </div>
      <div className="card-grid" style={{ marginTop: 12 }}>
        {props.grounds.map((g) => (
          <button
            key={g.area_id}
            className={`mk-card pick${g.area_id === areaId ? " on" : ""}`}
            aria-pressed={g.area_id === areaId}
            disabled={g.rights === "forbidden"}
            onClick={() => {
              setAreaId(g.area_id);
              setResult(null);
            }}
          >
            <span className="overline">{g.district}</span>
            <span className="t-title" style={{ fontSize: 22 }}>
              {g.name}
            </span>
            <span className="t-prose-small muted">{g.description}</span>
            <span className="mk-row" style={{ flexWrap: "wrap", gap: 6 }}>
              <span className={`chip ${RIGHTS_LABEL[g.rights]?.cls}`}>{RIGHTS_LABEL[g.rights]?.label}</span>
              <span className="chip">Bytet: {g.plenty}</span>
              <span className="chip t-moon">◐ {g.calm}</span>
              {g.failures_tonight > 0 && (
                <span className="chip chip-amber">{g.failures_tonight} misslyckade i natt</span>
              )}
            </span>
          </button>
        ))}
      </div>

      {area && (
        <div ref={form} className="mk-float" style={{ marginTop: 16, maxWidth: 640, scrollMarginBottom: 24 }}>
          <div className="overline">Jakt · {area.name}</div>
          <div className="mk-row" style={{ flexWrap: "wrap", gap: 6, margin: "10px 0" }}>
            {Object.values(HUNT_METHODS).map((m) => (
              <button
                key={m.id}
                className={`chip${m.id === method ? " chip-brass" : ""}`}
                aria-pressed={m.id === method}
                onClick={() => setMethod(m.id)}
              >
                {m.name}
              </button>
            ))}
          </div>
          <p className="t-prose-small" style={{ margin: "0 0 8px" }}>
            {HUNT_METHODS[method].pitch}
          </p>
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            Pott: {HUNT_METHODS[method].pool.map((t) => TRAIT_LABEL[t] ?? t).join(" och ")}. Tar en timme av
            natten, också om du inte hittar något.
          </p>
          {preview && (
            <p className="t-ui-caption" style={{ margin: "4px 0 0" }} aria-live="polite">
              Du slår {preview.pool} tärningar mot {preview.difficulty}: {preview.chance.toLowerCase()}{" "}
              chanser att hitta ett byte.
              {preview.reasons.length > 0 && <span className="muted"> {preview.reasons.join(". ")}.</span>}
            </p>
          )}
          {area.rights === "none" && (
            <p className="t-amber t-ui-body" style={{ margin: "8px 0 0" }}>
              Du har ingen jakträtt här. Den som har det kan få veta.
            </p>
          )}
          <label className="mk-col" style={{ marginTop: 12 }}>
            <span className="t-ui-label">
              Hur mycket dricker du? <b className="t-mono">{desired}</b> blod
            </span>
            <input
              type="range"
              min={1}
              max={Math.max(1, Math.min(10, missing))}
              value={desired}
              onChange={(e) => setDesired(Number(e.target.value))}
            />
            <span className={`t-ui-caption ${desired > 2 ? "t-amber" : "muted"}`}>
              {desired <= 2
                ? "Säkert uttag. Bytet märker inget."
                : desired < 5
                  ? "Bytet blir svagt och yr."
                  : desired < 10
                    ? "Bytet behöver sjukhusvård. Det syns."
                    : "Bytet dör."}
            </span>
          </label>
          <label className="mk-row" style={{ margin: "8px 0" }}>
            <input type="checkbox" checked={willpower} onChange={(e) => setWillpower(e.target.checked)} />
            <span>Spendera 1 Vilja för en säker framgång</span>
          </label>
          {result && (
            <div className="mk-card outcome outcome-took" role="status">
              <span className="overline">Så gick jakten</span>
              <p className="t-prose" style={{ margin: "6px 0 0" }}>
                {result}
              </p>
            </div>
          )}
          {error && (
            <p role="alert" className="t-blood">
              {error}
            </p>
          )}
          <button className="btn btn-primary" disabled={busy || missing <= 0} onClick={go}>
            {busy ? "Jagar…" : missing <= 0 ? "Du är mätt" : "Jaga"}
          </button>
        </div>
      )}
    </section>
  );
}
