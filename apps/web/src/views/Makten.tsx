/**
 * Makten i natt: det rollen äger, vad det ger vid kapitelskiftet och vad hennes människor gör medan hon sover. Står i
 * Nattens högra marginal, så att motorn syns natt för natt och inte bara på Du → Rörelserna (de två genomspelningarna
 * 12 december: ekonomin fanns men var svår att upptäcka och följa).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { businessBySlug } from "@maskeraden/content/verksamheter";
import { businessYield, type ExtractionLevel } from "@maskeraden/rules-engine";
import { useEffect, useState } from "react";
import { rpc } from "../lib/rpc.ts";

interface Owned {
  slug: string;
  name: string;
  level: number;
  mine: boolean;
  extraction?: ExtractionLevel;
  loyalty?: number;
  clan_fit?: boolean;
}
interface Person {
  name: string;
  status: string;
  task: string | null;
}

const TASK_WORD: Record<string, string> = {
  spana: "spanar",
  tjana: "tjänar pengar",
  vakta: "vaktar",
  blod: "skaffar blod",
};

/** Vad rörelserna ger vid nästa kapitelskifte, i K, med uttaget som det står nu. */
export function chapterYieldK(rows: readonly Owned[]): number {
  let sum = 0;
  for (const r of rows) {
    if (!r.mine) continue;
    const b = businessBySlug(r.slug);
    if (!b) continue;
    sum +=
      businessYield(b.kind, r.level, r.extraction ?? "normalt", !!r.clan_fit, r.loyalty ?? 3).capital ?? 0;
  }
  return sum;
}

export function MaktKort(props: {
  client: SupabaseClient;
  characterId: string;
  capital: number | undefined;
  nightsLeft: number | null;
  refresh: unknown;
  onGo: (to: string) => void;
}) {
  const [owned, setOwned] = useState<Owned[] | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  useEffect(() => {
    void Promise.all([
      rpc(props.client, "business_list", { p_character: props.characterId }),
      rpc(props.client, "my_retainers", { p_character: props.characterId }),
    ]).then(([b, r]) => {
      setOwned(((b.data ?? []) as Owned[]).filter((x) => x.mine));
      setPeople(((r.data ?? []) as Person[]).filter((x) => x.status === "active"));
    });
  }, [props.client, props.characterId, props.refresh]);
  if (!owned) return null;
  const yieldK = chapterYieldK(owned);
  const when =
    props.nightsLeft === null
      ? "vid kapitelskiftet"
      : props.nightsLeft <= 0
        ? "när hovet har sammanträtt"
        : `om ${props.nightsLeft} ${props.nightsLeft === 1 ? "natt" : "nätter"}`;
  return (
    <section className="marginal-del" aria-labelledby="makten">
      <h2 id="makten" className="marginal-rubrik">
        Makten
      </h2>
      <p className="t-prose-small" style={{ margin: "4px 0" }}>
        {props.capital !== undefined ? `${props.capital} K att handla för.` : null}{" "}
        {owned.length === 0
          ? "Du äger ingenting än."
          : `${owned.map((o) => o.name).join(", ")} ger ${yieldK} K ${when}.`}
      </p>
      {people.length > 0 && (
        <ul className="t-prose-small" style={{ margin: "4px 0", paddingLeft: 18 }}>
          {people.map((p) => (
            <li key={p.name}>
              {p.name.split(" ")[0]} {p.task ? (TASK_WORD[p.task] ?? p.task) : "väntar på besked"}
            </li>
          ))}
        </ul>
      )}
      <div className="mk-row" style={{ gap: 6, flexWrap: "wrap" }}>
        <button type="button" className="btn btn-quiet" onClick={() => props.onGo("view:businesses")}>
          Tillgångar
        </button>
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => props.onGo("view:haven#mal-manniskor")}
        >
          {people.length === 0 ? "Någon som kan arbeta för dig" : "Dina människor"}
        </button>
      </div>
    </section>
  );
}
