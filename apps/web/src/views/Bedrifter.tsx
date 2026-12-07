import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Icon, Tag, type IconName } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";

interface Feat {
  kind: "hunt" | "salon" | "office" | "status";
  title: string;
  text: string;
  at: string;
}

const KIND: Record<Feat["kind"], { label: string; icon: IconName }> = {
  hunt: { label: "Skattjakt", icon: "key" },
  salon: { label: "Salong", icon: "scene" },
  office: { label: "Ämbete", icon: "crown" },
  status: { label: "Status", icon: "seal" },
};

/**
 * Bedrifterna: det rollen har vunnit och klarat, samlat på ett ställe. Avslutade skattjakter, salonger som
 * hölls, ämbeten och det hovet har sagt gott om henne. Berättelserna hon har gått igenom räknas också.
 */
export function FeatsCard(props: { client: SupabaseClient; characterId: string }) {
  const [feats, setFeats] = useState<Feat[] | null>(null);
  const [stories, setStories] = useState<string[]>([]);
  useEffect(() => {
    void rpc(props.client, "my_feats", { p_character: props.characterId }).then(({ data }) =>
      setFeats((data as Feat[] | null) ?? []),
    );
    void callFn<{ entries: { title: string; status: string }[] }>(
      props.client,
      "stories/journal",
      {},
      { characterId: props.characterId },
    ).then((r) => {
      if (r.ok) setStories(r.data.entries.filter((e) => e.status === "done").map((e) => e.title));
    });
  }, [props.client, props.characterId]);
  if (!feats) return null;
  const total = feats.length + stories.length;
  return (
    <section className="mk-card mk-col feats" style={{ gap: 10 }} aria-labelledby="bedrifter">
      <div className="mk-row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
        <h2 id="bedrifter" className="t-ui-heading" style={{ margin: 0 }}>
          <Icon name="seal" className="heading-icon" />
          Bedrifter
        </h2>
        <span className="t-mono-small muted">{total} sammanlagt</span>
      </div>
      {total === 0 && (
        <p className="t-prose-small muted" style={{ margin: 0 }}>
          Inget ännu. Vinn en skattjakt, håll en salong, gå igenom en berättelse till slutet eller vinn ett
          ämbete, så hamnar det här.
        </p>
      )}
      {feats.length > 0 && (
        <ul className="feat-list">
          {feats.map((f, i) => (
            <li key={i} className="feat">
              <Tag tone="amber" icon={KIND[f.kind].icon}>
                {KIND[f.kind].label}
              </Tag>
              <div className="mk-col" style={{ gap: 2 }}>
                <span className="t-ui-label">{f.title}</span>
                <span className="t-prose-small">{f.text}</span>
                <span className="t-ui-caption muted">{String(f.at).slice(0, 10)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {stories.length > 0 && (
        <p className="t-prose-small" style={{ margin: 0 }}>
          <span className="t-ui-label">Berättelser till slut ({stories.length}): </span>
          {stories.join(", ")}.
        </p>
      )}
    </section>
  );
}
