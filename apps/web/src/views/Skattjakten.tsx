import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { Icon, Tag } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";

interface Hunt {
  slug: string;
  title: string;
  giver: string;
  announcement: string;
  prize: string;
  closes_at: string;
  status: "open" | "won" | "closed";
  won_by_me: boolean;
  total: number;
  found: { n: number; title: string; text: string }[];
}

/**
 * Skattjakten: en händelse för hela staden. Ledtrådarna hittas på platserna, i ordning, och den som först har alla
 * och lämnar fram fyndet får priset. Äran går till givaren. Ingen ser hur långt någon annan har kommit.
 */
export function HuntSection(props: { client: SupabaseClient; characterId: string; onChanged: () => void }) {
  const [hunts, setHunts] = useState<Hunt[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data } = await rpc(props.client, "hunt_view", { p_character: props.characterId });
    // Bara pågående jakter står i I natt. En avslutad flyttar till Bedrifter om rollen vann den.
    setHunts(((data as Hunt[] | null) ?? []).filter((h) => h.status === "open"));
  }, [props.client, props.characterId]);
  useEffect(() => {
    void load();
  }, [load]);
  if (!hunts || (hunts.length === 0 && !msg)) return null;

  const claim = async (slug: string) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    const r = await callFn<{ prize: string }>(
      props.client,
      "court/hunt/claim",
      { slug },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setErr(r.error.detail);
    setMsg(
      `Du lämnade fram det. Priset är ditt: ${r.data.prize}. Jakten finns nu bland dina bedrifter i rollformuläret.`,
    );
    await load();
    props.onChanged();
  };

  return (
    <>
      {hunts.map((h) => (
        <section
          key={h.slug}
          className="mk-card mk-col edge accent-amber"
          style={{ gap: 8, marginBottom: 16 }}
          aria-labelledby={`jakt-${h.slug}`}
        >
          <div className="tags">
            <Tag tone="amber" icon="key">
              Skattjakt
            </Tag>
            <Tag tone={h.status === "open" ? "sage" : "muted"}>
              {h.status === "open" ? "Pågår" : h.won_by_me ? "Du vann" : "Över"}
            </Tag>
          </div>
          <h2 id={`jakt-${h.slug}`} className="t-ui-heading" style={{ margin: 0 }}>
            {h.title}
          </h2>
          <p className="t-prose-small" style={{ margin: 0, maxWidth: 680 }}>
            {h.announcement}
          </p>
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            Utlyst av {h.giver}. Priset: {h.prize}. Ledtrådarna hittas där de finns, i ordning: gå till
            platsen när du har den förra. Du har {h.found.length} av {h.total}.
          </p>
          {h.found.map((c) => (
            <div key={c.n} className="mk-col edge accent-moon" style={{ gap: 2, paddingLeft: 10 }}>
              <span className="t-ui-label">
                <Icon name="lore" className="heading-icon" />
                {c.title}
              </span>
              <span className="t-prose-small">{c.text}</span>
            </div>
          ))}
          {h.status === "open" && h.found.length === h.total && (
            <div>
              <button className="btn" disabled={busy} onClick={() => void claim(h.slug)}>
                Lämna fram det till {h.giver}
              </button>
            </div>
          )}
          {err && (
            <p className="t-ui-caption" role="alert" style={{ margin: 0 }}>
              {err}
            </p>
          )}
        </section>
      ))}
      {msg && (
        <p className="mk-card outcome outcome-took" role="status" style={{ marginBottom: 16 }}>
          {msg}
        </p>
      )}
    </>
  );
}
