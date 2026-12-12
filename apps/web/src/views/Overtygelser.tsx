import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Tag, type TagTone } from "@maskeraden/ui";
import { CONVICTION_STATE_LABEL, convictionLine, type ConvictionState } from "@maskeraden/rules-engine";

const TONE: Record<ConvictionState, TagTone> = { lever: "sage", sviktar: "amber", brusten: "blood" };

/**
 * Det du fortfarande tror på: övertygelserna från Säsong noll eller konceptet, med läget de har. De prövas av det
 * rollen gör; en som går emot dem får dem att svikta, en som håller dem ger Vilja tillbaka.
 */
export function Overtygelser(props: { client: SupabaseClient; characterId: string }) {
  const [rows, setRows] = useState<{ key: string; state: ConvictionState }[] | null>(null);
  const [tie, setTie] = useState<string | null>(null);
  useEffect(() => {
    void props.client
      .from("character")
      .select("convictions, tie_name")
      .eq("id", props.characterId)
      .single()
      .then(({ data }) => {
        const d = data as { convictions?: unknown; tie_name?: string | null } | null;
        setRows(
          Array.isArray(d?.convictions) ? (d.convictions as { key: string; state: ConvictionState }[]) : [],
        );
        setTie(d?.tie_name ?? null);
      });
  }, [props.client, props.characterId]);
  if (!rows || rows.length === 0) return null;
  const p = (t: string) => t.replaceAll("{band}", tie ?? "den du älskar");
  return (
    <section className="mk-card mk-col" style={{ gap: 6, margin: "12px 0" }} aria-labelledby="tror-pa">
      <h2 id="tror-pa" className="t-ui-heading" style={{ margin: 0 }}>
        Det du fortfarande tror på
      </h2>
      {rows.map((r) => (
        <p key={r.key} className="t-prose-small" style={{ margin: 0 }}>
          <Tag tone={TONE[r.state]}>{CONVICTION_STATE_LABEL[r.state]}</Tag> {convictionLine(r, p)}
        </p>
      ))}
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        Det du gör prövar det här när du vilar. Går du emot en övertygelse sviktar den, och gör du det igen
        brister den. Håller du fast vid den får du Vilja tillbaka.
      </p>
    </section>
  );
}
