import { hoursWord, TIME } from "@maskeraden/rules-engine";
import type { StoryListItem } from "../lib/city.ts";
import { courtLine, type CourtPath, type Standing } from "../lib/hovsteg.ts";
import type { ViewId } from "../shell/AppShell.tsx";
import type { TourId } from "../shell/Lotsen.tsx";

/** Ett förslag på vad som är värt spelarens tid just nu, och varför. */
export interface Move {
  key: string;
  /** Det som står på spel, som rollen själv skulle säga det. */
  stake: string;
  /** Varför det föreslås: vad spelet vet om rollens läge. */
  why: string;
  action: string;
  cost?: string;
  view: ViewId;
  /** Målet i vyn som knappen ska landa på och ge fokus (mal-tillhall, mal-presentation, mal-jakt). */
  item?: string;
  tour?: TourId;
}

/**
 * Det som står på spel för rollen i natt, viktigast först. Bara det rollen själv vet om föreslås, och
 * aldrig mer än tre saker.
 */
export function nextMoves(s: {
  blood: { current: number; max: number } | null;
  hasHaven: boolean | undefined;
  courtStanding?: Standing;
  /** Toves bok och Alvas presentation. */
  courtPath?: CourtPath | null;
  xp: number;
  hoursLeft: number | null;
  conversations: StoryListItem[];
}): Move[] {
  const out: Move[] = [];
  const hours = s.hoursLeft ?? 6;
  if (s.blood && s.blood.current * 2 < s.blood.max && hours >= 1)
    out.push({
      key: "blod",
      stake: "Blodet räcker inte natten ut.",
      why: `Du har ${s.blood.current} av ${s.blood.max}. Under hälften blir hungern svårare att hålla undan, och varje förmåga kostar blod.`,
      action: "Jaga",
      cost: `${hoursWord(TIME.hunt)}, också om du inte hittar något`,
      view: "map",
      item: "mal-jakt",
      tour: "jakt",
    });
  if (s.hasHaven === false && hours >= 1)
    out.push({
      key: "tillhall",
      stake: "Du har ingenstans att sova.",
      why: "Gryningen kommer varje natt. Utan tillhåll sover du där du står, och någon kan hitta dig.",
      action: "Skaffa ett tillhåll",
      cost: "1 timme",
      view: "haven",
      item: "mal-tillhall",
      tour: "tillhall",
    });
  if (s.courtStanding === "newcomer" || s.courtStanding === "guest") {
    // Vägen in i hovet i steg, samma rad som på hovets sida (fjärde omtestet).
    const line = courtLine(s.courtStanding, s.courtPath);
    out.push(
      s.courtStanding === "guest"
        ? {
            key: "hovet",
            stake: "Din presentation väntar på hovets beslut.",
            why: `${line}. Du är gäst vid hovet tills det har beslutat. Gästrätten tar slut, så håll dig väl med dem som avgör.`,
            action: "Se hovets sida",
            cost: "Kostar ingen tid",
            view: "court",
          }
        : {
            key: "hovet",
            stake: s.courtPath?.book
              ? "Tove har ditt namn i boken, men hovet har inte tagit emot dig."
              : "Hovet vet inte vem du är.",
            why: `${line}. Du begär presentationen själv på hovets sida, och bara hovet kan erkänna dig. Toves bok och Alva Hed hjälper, men de är inte erkännandet.`,
            action: "Presentera dig vid hovet",
            cost: "Kostar ingen tid",
            view: "court",
            item: "mal-presentation",
            tour: "hovet",
          },
    );
  }
  const talk = s.conversations.find((c) => c.conversation && c.status === "open");
  if (talk && hours >= talk.hours)
    out.push({
      key: `samtal-${talk.id}`,
      stake: talk.teaser,
      why: `Du har inte talat med ${talk.conversation!.npc} än i det här kapitlet. Ett samtal ger råd, kunskap och förtroende, och hen minns vad du sa.`,
      action: `Sök upp ${talk.conversation!.npc}`,
      cost: `${talk.hours} ${talk.hours === 1 ? "timme" : "timmar"}`,
      view: "map",
    });
  if (s.xp > 0)
    out.push({
      key: "xp",
      stake: `Du har ${s.xp} erfarenhetspoäng att spendera.`,
      why: "Erfarenhet höjer det du redan kan. En förmåga du saknar helt behöver övas först.",
      action: "Öppna rollformuläret",
      view: "sheet",
      tour: "rollblad",
    });
  return out.slice(0, 3);
}

export function NextMoves(props: {
  moves: Move[];
  onGo: (v: ViewId, item?: string) => void;
  onShow: (t: TourId) => void;
}) {
  if (props.moves.length === 0) return null;
  return (
    <section className="next-moves" data-lots="nasta-drag" aria-labelledby="next-moves-heading">
      <h3 id="next-moves-heading" className="overline">
        Det som står på spel
      </h3>
      <ul className="next-list">
        {/* Högst två förslag i taget, så att det viktigaste syns (granskningens F5). */}
        {props.moves.slice(0, 2).map((m) => (
          <li key={m.key} className="next-item">
            <div className="next-stake">
              <span className="t-prose">{m.stake}</span>
              <details className="next-why">
                <summary>Varför föreslås det här?</summary>
                <span className="t-prose-small">{m.why}</span>
              </details>
            </div>
            <div className="next-act">
              <button className="btn" onClick={() => props.onGo(m.view, m.item)}>
                {m.action}
              </button>
              {m.tour && (
                <button className="btn btn-quiet" onClick={() => props.onShow(m.tour!)}>
                  Visa mig
                </button>
              )}
              {m.cost && <span className="t-ui-caption muted">{m.cost}</span>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
