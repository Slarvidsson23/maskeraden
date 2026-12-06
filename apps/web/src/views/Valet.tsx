import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { Icon, Tag } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";

/** Ur race_view: kandidater med det namn rollen känner dem under, och stöd från bifigurer hon har mött. */
interface Race {
  slug: string;
  title: string;
  status: "open" | "decided";
  closes_at: string;
  npc_candidate: string | null;
  winner: string | null;
  mine: boolean;
  candidates: { key: string; label: string; me: boolean }[];
  pledges: {
    npc: string;
    name: string;
    level: number | null;
    candidate: string | null;
    to_me: boolean;
    blocked: string | null;
  }[];
}

const PRICE = ["", "en liten tjänst", "en mindre tjänst", "en stor tjänst"];
const WHY: Record<string, string> = {
  "carl-holm": "Seneschalen stöder den som är honom till nytta, och den som inte har stött sig med honom.",
  ruth: "Sheriffen stöder den som vet något om mannen i grå rock.",
  "tove-svarte": "Elysiums väktare stöder bara den som står i hennes bok.",
  nadja: "Nadja stöder vem som helst, utom den som sheriffen redan stöder.",
};

/**
 * Stödets marknad: ett ledigt ämbete och de röster som avgör det. Stödet köps med tjänster, och den som vill ta
 * över en röst får betala mer än den förra. Den som inte vill sitta själv kan köpa röster åt någon annan.
 */
export function RaceSection(props: { client: SupabaseClient; characterId: string; onChanged: () => void }) {
  const [races, setRaces] = useState<Race[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [target, setTarget] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    const { data } = await rpc(props.client, "race_view", { p_character: props.characterId });
    setRaces((data as Race[] | null) ?? []);
  }, [props.client, props.characterId]);
  useEffect(() => {
    void load();
  }, [load]);
  if (!races || races.length === 0) return null;

  const act = async (path: string, body: Record<string, unknown>, done: string) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    const r = await callFn(props.client, path, body, { characterId: props.characterId });
    setBusy(false);
    if (!r.ok) return setErr(r.error.detail);
    setMsg(done);
    await load();
    props.onChanged();
  };

  return (
    <>
      {races.map((race) => {
        const options = [
          ...(race.npc_candidate ? [{ key: "npc", label: race.npc_candidate }] : []),
          ...race.candidates.map((c) => ({ key: c.key, label: c.me ? `${c.label} (du)` : c.label })),
        ];
        const pick = target[race.slug] ?? race.candidates.find((c) => c.me)?.key ?? options[0]?.key ?? "npc";
        return (
          <section
            key={race.slug}
            id="valet"
            className="mk-card mk-col edge accent-brass"
            style={{ gap: 10, scrollMarginTop: 16 }}
            aria-labelledby={`lopp-${race.slug}`}
          >
            <h2 id={`lopp-${race.slug}`} className="t-ui-heading" style={{ margin: 0 }}>
              <Icon name="crown" className="heading-icon" />
              Vem blir {race.title.toLowerCase()}?
            </h2>
            {race.status === "decided" ? (
              <p className="t-prose-small" style={{ margin: 0 }}>
                Loppet är avgjort. {race.winner ?? "Någon"} är {race.title.toLowerCase()}.
              </p>
            ) : (
              <>
                <p className="t-prose-small" style={{ margin: 0, maxWidth: 680 }}>
                  Ämbetet är ledigt. Den som har flest av hovets röster bakom sig när loppet stänger{" "}
                  {new Date(race.closes_at).toLocaleDateString("sv-SE", { day: "numeric", month: "long" })}{" "}
                  får det. Varje röst kostar en tjänst, och den som vill ta en röst från någon annan får
                  betala mer än den förra. Fursten litar inte på den som har både seneschalen och sheriffen
                  bakom sig. Att söka stöd syns.
                </p>
                <div className="tags">
                  {race.npc_candidate && (
                    <Tag tone="brass" icon="person">
                      {race.npc_candidate}
                    </Tag>
                  )}
                  {race.candidates.map((c) => (
                    <Tag key={c.key} tone={c.me ? "frost" : "muted"} icon="person">
                      {c.me ? `${c.label} (du)` : c.label}
                    </Tag>
                  ))}
                </div>
                {!race.mine && (
                  <div>
                    <button
                      className="btn"
                      disabled={busy}
                      onClick={() =>
                        void act(
                          "court/race/declare",
                          { slug: race.slug },
                          "Du har ställt upp. Nu vet hovet att du vill något.",
                        )
                      }
                    >
                      Ställ upp själv
                    </button>
                  </div>
                )}
                <label className="t-ui-caption">
                  Köp röster åt{" "}
                  <select
                    className="field"
                    value={pick}
                    onChange={(e) => setTarget({ ...target, [race.slug]: e.target.value })}
                    aria-label="Kandidat"
                  >
                    {options.map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            {race.pledges.length === 0 ? (
              <p className="t-ui-caption muted" style={{ margin: 0 }}>
                Du har inte mött någon av dem vars röst räknas. Seneschalen, sheriffen, Elysiums väktare och
                Nadja på Sista Skiftet har varsin.
              </p>
            ) : (
              <ul className="mk-col" style={{ gap: 8, listStyle: "none", padding: 0, margin: 0 }}>
                {race.pledges.map((p) => {
                  const next = (p.level ?? 0) + 1;
                  return (
                    <li key={p.npc} className="mk-col" style={{ gap: 2 }}>
                      <span className="t-ui-body">
                        {p.name}:{" "}
                        {p.candidate ? `stöder ${p.to_me ? "dig" : p.candidate}` : "har inte tagit ställning"}
                        .
                      </span>
                      <span className="t-ui-caption muted">{WHY[p.npc]}</span>
                      {race.status === "open" &&
                        (p.blocked ? (
                          <span className="t-ui-caption">{p.blocked}</span>
                        ) : next > 3 ? (
                          <span className="t-ui-caption muted">Hens röst kan inte köpas dyrare.</span>
                        ) : (
                          <div>
                            <button
                              className="btn btn-quiet"
                              disabled={busy}
                              onClick={() =>
                                void act(
                                  "court/race/pledge",
                                  { slug: race.slug, npc: p.npc, candidate: pick },
                                  `${p.name} har bytt sida. Du står i skuld för det.`,
                                )
                              }
                            >
                              Köp rösten för {PRICE[next]}
                            </button>
                          </div>
                        ))}
                    </li>
                  );
                })}
              </ul>
            )}
            {msg && (
              <p className="t-ui-caption" role="status" style={{ margin: 0 }}>
                {msg}
              </p>
            )}
            {err && (
              <p className="t-ui-caption" role="alert" style={{ margin: 0 }}>
                {err}
              </p>
            )}
          </section>
        );
      })}
    </>
  );
}
