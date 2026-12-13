/**
 * Vägar härifrån (G3): vägarna från platsen rollen står på, som hon känner till. En väg utan resescen tar sina timmar
 * och rollen är framme; en väg med resescen öppnar berättelsen, och dess slut avgör var hon hamnar.
 * Visas bara där det finns vägar, alltså aldrig i Vinterhamn.
 */
import { hoursWord } from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { RouteItem, StoryView } from "../lib/city.ts";

const TRANSPORT: Record<string, string> = {
  fot: "till fots",
  hast: "till häst",
  vagn: "med vagn",
  skepp: "med skepp",
  tag: "med tåg",
  bil: "med bil",
};

const DANGER = [
  "",
  "Lugn väg.",
  "Det händer att folk blir rånade.",
  "Farlig väg.",
  "Mycket farlig väg.",
  "Ingen går här frivilligt.",
];

/** Hur lång resan är, i spelets ord. */
export function routeLength(r: Pick<RouteItem, "hours" | "nights">): string {
  if (r.nights > 0) return r.nights === 1 ? "en natt och en dag" : `${r.nights} nätter`;
  return hoursWord(r.hours);
}

export function RoutesPanel(props: {
  client: SupabaseClient;
  characterId: string;
  routes: RouteItem[];
  hoursLeft: number | null;
  onStarted: (v: StoryView) => void;
  onArrived: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (props.routes.length === 0) return null;

  async function go(r: RouteItem) {
    setBusy(r.id);
    setError(null);
    const res = await callFn<{ current: StoryView | null; arrived?: boolean }>(
      props.client,
      "stories/travel",
      { routeId: r.id },
      { characterId: props.characterId },
    );
    setBusy(null);
    if (!res.ok) return setError(res.error.detail);
    if (res.data.current) props.onStarted(res.data.current);
    else props.onArrived();
  }

  return (
    <section className="mk-card" aria-labelledby="vagar-rubrik" id="mal-vagar">
      <h2 id="vagar-rubrik" className="t-ui-heading" style={{ margin: "0 0 8px" }}>
        Vägar härifrån
      </h2>
      <ul className="mk-list" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {props.routes.map((r) => {
          const tooLong = r.nights === 0 && !r.scene && props.hoursLeft !== null && props.hoursLeft < r.hours;
          return (
            <li
              key={r.id}
              className="mk-row"
              style={{ justifyContent: "space-between", gap: 12, padding: "6px 0" }}
            >
              <div>
                <div className="t-body">{r.to}</div>
                <div className="t-ui-caption">
                  {routeLength(r)} {TRANSPORT[r.transport] ?? ""}. {DANGER[r.danger] ?? ""}
                </div>
              </div>
              <button
                type="button"
                className="mk-btn"
                disabled={busy !== null || tooLong}
                title={tooLong ? "Natten räcker inte till den resan." : undefined}
                onClick={() => void go(r)}
              >
                {busy === r.id ? "Ger dig av …" : "Res dit"}
              </button>
            </li>
          );
        })}
      </ul>
      {error && (
        <p className="t-ui-caption" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
