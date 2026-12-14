/**
 * Sedan sist: det som har hänt sedan spelaren senast sa "uppfattat". Tre frågor i den ordningen: vad satte jag själv
 * i rörelse, vem har svarat eller vill något av mig, och vad säger staden. Stadens version får skilja sig från min,
 * och står i tidningen längre ner; här står bara att den finns. Ersätter den äldre listan över nattens notiser.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import type { NewsItem } from "../lib/del2.ts";
import { Q } from "../lib/queries.ts";
import { render, when, type Observation } from "../lib/templates.ts";
import { Icon, Tag } from "@maskeraden/ui";
import { SINCE, sinceCategory, sinceTarget } from "../lib/taggar.ts";

/** Följder av det rollen själv har gjort. */
const MINE = [
  "receipt",
  // Var rollen hamnade, och hur (G3).
  "travel.moved",
  "story.later",
  "story.ended",
  "business.rumor",
  "business.keeper",
  "business.staff",
  "social.epithet",
  "inner.conviction",
  "business.broke",
  "business.challenged",
  "business.challenge_held",
  "business.challenge_lost",
  "business.attack_won",
  "business.attack_failed",
  "empire.heat",
  "empire.tithe",
  "race.pledge_lost",
  "salon.invited",
  "hunt.clue",
  "story.promise_kept",
  "story.promise_renegotiated",
  "request.received",
  "request.answered",
  "request.expired",
  "request.vouch_called",
  "offer.betrayed",
  "shadow.felt",
  "shadow.seen",
  "npc.struck_back",
  "retainer.report",
  "npc.moved",
  "haven.lie_found",
  "blackmail.received",
  "blackmail.answered",
  "blackmail.revealed",
  "offer.given",
  "hunt.you_won",
  "hunt.over",
  "salon.held",
  "salon.dead",
  "salon.attended",
  "race.won",
  "race.lost",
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

/** När spelaren senast sa "uppfattat". Har hon aldrig gjort det visas de senaste, hur gamla de än är. */
function readSeen(characterId: string): string | null {
  try {
    return localStorage.getItem(KEY(characterId));
  } catch {
    return null;
  }
}

/** Vinterhamns ram, som inte hör hemma i Giovannikrönikan. */
const GIOVANNI_HIDDEN = ["night.awake", "night.hungry", "character.created", "night.rested"];

export function SedanSist(props: {
  client: SupabaseClient;
  characterId: string;
  paper: NewsItem[];
  tick: unknown;
  /** Gå till vyn där notisen kan följas upp. */
  onOpen: (view: string, tab?: string) => void;
  /**
   * Giovannikrönikan: berättelsens plats och år i stället för dagens datum, och utan Vinterhamns notiser om att
   * vakna, blodet natten tar och att rollen har kommit till staden (feedbacken 13 december).
   */
  era?: string | null;
}) {
  const [seen, setSeen] = useState<string | null>(() => readSeen(props.characterId));
  const [obs, setObs] = useState<Observation[] | null>(null);
  useEffect(() => {
    let q = props.client
      .from("observation")
      .select(Q.observation)
      .eq("recipient_character_id", props.characterId);
    if (seen) q = q.gt("observed_at", seen);
    void q
      .or("channel.in.(feed,notice),template.in.(offer.received,offer.answered)")
      .order("id", { ascending: false })
      .limit(10)
      .then(({ data }) => setObs((data ?? []) as Observation[]));
  }, [props.client, props.characterId, seen, props.tick]);
  if (!obs) return null;
  const shown = props.era ? obs.filter((o) => !GIOVANNI_HIDDEN.includes(o.template)) : obs;
  // De tio senaste, i tre högar. Det som inte hör till någon av dem står sist.
  const mine = shown.filter((o) => MINE.includes(o.template));
  const others = shown.filter((o) => OTHERS.includes(o.template));
  const rest = shown.filter((o) => !MINE.includes(o.template) && !OTHERS.includes(o.template));
  // Tidningen står kvar på sin plats längre ner. Här står bara att staden har en egen version.
  const city = seen ? props.paper.filter((n) => n.created_at > seen).length : 0;
  if (shown.length + city === 0) return null;
  const done = () => {
    const now = new Date().toISOString();
    try {
      localStorage.setItem(KEY(props.characterId), now);
    } catch {
      /* utan lagring visas samma sak nästa gång */
    }
    setSeen(now);
  };
  const line = (o: Observation) => {
    const c = SINCE[sinceCategory(o.template)]!;
    const to = sinceTarget(o.template);
    return (
      <li key={o.id} className={`sedan-sist-row lift edge accent-${c.tone}`}>
        <div className="tags">
          {sinceCategory(o.template) !== "other" && (
            <Tag tone={c.tone} icon={c.icon}>
              {c.label}
            </Tag>
          )}
          <span className="t-ui-caption muted">{props.era ?? when(o.observed_at)}</span>
        </div>
        <span className="t-prose-small">{render(o).text}</span>
        {to && to.label && (
          <button className="btn btn-quiet sedan-sist-go" onClick={() => props.onOpen(to.view, to.tab)}>
            {to.label}
            <Icon name="arrow" />
          </button>
        )}
      </li>
    );
  };
  return (
    <section
      className="mk-card mk-col sedan-sist"
      style={{ gap: 10, marginTop: 24, maxWidth: 640 }}
      aria-labelledby="sedan-sist"
    >
      <div className="mk-row" style={{ justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <h2 id="sedan-sist" className="overline" style={{ margin: 0 }}>
          <Icon name="moon" className="heading-icon" />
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
        </div>
      )}
      {rest.length > 0 && (
        <div>
          <h3 className="t-ui-label" style={{ margin: 0 }}>
            Också i natt
          </h3>
          <ul className="sedan-sist-list">{rest.map(line)}</ul>
        </div>
      )}
      {city > 0 && (
        <p className="t-ui-caption" style={{ margin: 0 }}>
          <span className="t-ui-label">Stadens version: </span>
          tidningen har skrivit {city === 1 ? "en ny text" : `${city} nya texter`} sedan sist. Den står under
          I tidningen, och den behöver inte stämma med det du vet.
        </p>
      )}
    </section>
  );
}
