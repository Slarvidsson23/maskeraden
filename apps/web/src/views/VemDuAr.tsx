/**
 * Vem du är (14 december): en beskrivning av rollen byggd av hennes egna val, för hela rollen och del för del.
 * Visas på Du-sidan och i mellanspelet när en del är slut. Siffrorna är bara den egna rollpersonens summor.
 */
import { profileOf } from "@maskeraden/content";
import { ERAS, type EraId } from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { rpc } from "../lib/rpc.ts";

interface MyProfile {
  key: string;
  choices: number;
  rolls: number;
  successes: number;
  humanity_lost: number;
  held: number;
  fell: number;
  beast: number;
  blood_spent: number;
  stories: number;
  parts: { era: string; key: string; choices: number; stories: number; humanity_lost: number }[];
}

const eraName = (e: string) => (ERAS as Record<string, { name: string } | undefined>)[e as EraId]?.name ?? e;

export function VemDuArCard(props: {
  client: SupabaseClient;
  characterId: string;
  /** Bara en del, till exempel den som just tog slut. */
  era?: string;
  refresh?: unknown;
  heading?: string;
}) {
  const [p, setP] = useState<MyProfile | null>(null);
  useEffect(() => {
    void rpc(props.client, "my_profile", { p_character: props.characterId }).then(({ data }) =>
      setP((data as MyProfile | null) ?? null),
    );
  }, [props.client, props.characterId, props.refresh]);
  if (!p) return null;
  const part = props.era ? p.parts.find((x) => x.era === props.era) : null;
  const key = props.era ? (part?.key ?? "oskriven") : p.key;
  const profile = profileOf(key);
  const many = p.parts.length > 1 && !props.era;
  return (
    <section className="mk-card mk-col vem-du-ar" style={{ gap: 8, marginTop: 12 }} aria-labelledby="vem-h">
      <div className="overline">{props.heading ?? "Vem du är"}</div>
      <h2 id="vem-h" className="t-title" style={{ fontSize: 22, margin: 0 }}>
        {profile.name}
      </h2>
      <p className="t-prose" style={{ margin: 0 }}>
        {profile.text}
      </p>
      {key !== "oskriven" && (
        <p className="t-ui-caption muted" style={{ margin: 0 }}>
          {props.era && part
            ? `${part.stories} berättelser och ${part.choices} val i ${eraName(part.era)}.`
            : `${p.stories} berättelser, ${p.choices} val, ${p.rolls} slag. ` +
              (p.held + p.fell > 0 ? `Samvetet höll ${p.held} av ${p.held + p.fell} gånger. ` : "") +
              (p.humanity_lost > 0
                ? `${p.humanity_lost} Mänsklighet förlorad.`
                : "Ingen Mänsklighet förlorad.")}
        </p>
      )}
      {many && (
        <ol className="vem-delar t-ui-caption" aria-label="Del för del">
          {p.parts.map((x) => (
            <li key={x.era}>
              <span className="muted">{eraName(x.era)}:</span> {profileOf(x.key).name}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
