/**
 * Sedan sist: det som har hänt sedan spelaren senast sa "uppfattat". Tre frågor i den ordningen: vad satte jag själv
 * i rörelse, vem har svarat eller vill något av mig, och vad säger staden. Stadens version får skilja sig från min.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import type { NewsItem } from "../lib/del2.ts";
import { Q } from "../lib/queries.ts";
import { render, when, type Observation } from "../lib/templates.ts";

/** Följder av det rollen själv har gjort. */
const MINE = [
  "receipt",
  "story.later",
  "story.ended",
  "business.rumor",
  "business.broke",
  "offer.expired",
  "chapter.settled",
  "economy.upkeep_warning",
  "economy.upkeep_lapse",
  "routine.report",
  "training.result",
  "trace.discovered",
  "court.decided",
  "court.domain_decided",
  "court.audience_decided",
];
/** Andra som har svarat, eller som vill något. */
const OTHERS = [
  "offer.received",
  "offer.answered",
  "letter.received",
  "evidence.received",
  "knowledge.shared",
  "boon.proposed",
  "boon.changed",
  "boon.transferred",
  "boon.timeout",
  "boon.timeout_you",
  "event.invited",
  "event.answer",
  "scene.invited",
  "thread.invited",
  "court.summons",
  "court.wanted",
  "opening.new",
  "rumor.heard",
];

const KEY = (c: string) => `mk.sedan-sist.${c}`;
const DAY = 24 * 3600 * 1000;

function readSeen(characterId: string): string {
  try {
    const v = localStorage.getItem(KEY(characterId));
    if (v) return v;
  } catch {
    /* utan lagring: det senaste dygnet */
  }
  return new Date(Date.now() - DAY).toISOString();
}

export function SedanSist(props: {
  client: SupabaseClient;
  characterId: string;
  paper: NewsItem[];
  tick: unknown;
  onOpenContacts: () => void;
  onOpenInbox: () => void;
}) {
  const [seen, setSeen] = useState(() => readSeen(props.characterId));
  const [obs, setObs] = useState<Observation[] | null>(null);
  useEffect(() => {
    void props.client
      .from("observation")
      .select(Q.observation)
      .eq("recipient_character_id", props.characterId)
      .in("channel", ["feed", "notice", "inbox"])
      .gt("observed_at", seen)
      .order("id", { ascending: false })
      .limit(40)
      .then(({ data }) => setObs((data ?? []) as Observation[]));
  }, [props.client, props.characterId, seen, props.tick]);
  if (!obs) return null;
  const mine = obs.filter((o) => MINE.includes(o.template)).slice(0, 5);
  const others = obs.filter((o) => OTHERS.includes(o.template)).slice(0, 5);
  const city = props.paper.filter((n) => n.created_at > seen).slice(0, 3);
  if (mine.length + others.length + city.length === 0) return null;
  const done = () => {
    const now = new Date().toISOString();
    try {
      localStorage.setItem(KEY(props.characterId), now);
    } catch {
      /* utan lagring visas samma sak nästa gång */
    }
    setSeen(now);
  };
  const line = (o: Observation) => (
    <li key={o.id} className="t-prose-small">
      <span className="t-ui-caption muted">{when(o.observed_at)}: </span>
      {render(o).text}
    </li>
  );
  return (
    <section
      className="mk-card mk-col sedan-sist"
      style={{ gap: 10, marginTop: 24, maxWidth: 640 }}
      aria-labelledby="sedan-sist"
    >
      <div className="mk-row" style={{ justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <h2 id="sedan-sist" className="overline" style={{ margin: 0 }}>
          Sedan sist
        </h2>
        <button className="btn btn-quiet" onClick={done}>
          Uppfattat
        </button>
      </div>
      {mine.length > 0 && (
        <div>
          <h3 className="t-ui-label" style={{ margin: 0 }}>
            Det du satte i rörelse
          </h3>
          <ul className="sedan-sist-list">{mine.map(line)}</ul>
        </div>
      )}
      {others.length > 0 && (
        <div>
          <h3 className="t-ui-label" style={{ margin: 0 }}>
            Andra har svarat, eller vill något
          </h3>
          <ul className="sedan-sist-list">{others.map(line)}</ul>
          <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
            {others.some((o) => o.template.startsWith("offer.") || o.template === "evidence.received") && (
              <button className="btn btn-quiet" onClick={props.onOpenContacts}>
                Till erbjudandena
              </button>
            )}
            {others.some((o) => o.template === "letter.received" || o.template === "rumor.heard") && (
              <button className="btn btn-quiet" onClick={props.onOpenInbox}>
                Till inkorgen
              </button>
            )}
          </div>
        </div>
      )}
      {city.length > 0 && (
        <div>
          <h3 className="t-ui-label" style={{ margin: 0 }}>
            Stadens version
          </h3>
          <ul className="sedan-sist-list">
            {city.map((n) => (
              <li key={n.created_at + n.headline} className="t-prose-small">
                <span className="t-ui-caption muted">{n.medium}: </span>
                <span className="t-ui-body">{n.headline}</span> {n.body}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
