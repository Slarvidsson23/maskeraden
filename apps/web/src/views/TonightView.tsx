import type React from "react";
import type { MyCharacter } from "../lib/session.ts";
import type { CalendarEvent } from "../lib/city.ts";
import type { Clue, PublicScenario, Sanction } from "../lib/pilot.ts";
import { SanctionBanner, ScenarioCards } from "./PilotPanels.tsx";
import type { NewsItem } from "../lib/del2.ts";
import { NewsFeed } from "./Del2Panels.tsx";
import { render, when, type Observation } from "../lib/templates.ts";
import { roman, type Season } from "../lib/staden.ts";

/** Startvyn "I natt". Lugn och luftig, en primär knapp. */
export function TonightView(props: {
  characters: MyCharacter[] | null;
  error: string | null;
  inScene: string | null;
  news?: Observation[];
  hoursLeft?: number | null;
  events?: CalendarEvent[];
  onCalendar?: () => void;
  scenarios?: PublicScenario[];
  clues?: Clue[];
  sanctions?: Sanction[];
  paper?: NewsItem[];
  /** Öppningar: någon i staden behöver något. Visas direkt under nattens timmar. */
  openings?: React.ReactNode;
  /** Det som väntar på spelaren: en påbörjad story eller nästa steg i hennes tråd. */
  waiting?: React.ReactNode;
  /** Säsongen som pågår. Utan säsong visas bara kapitlet. */
  season?: Season | null;
  onCreate: () => void;
  onGo: () => void;
}) {
  const { characters, error } = props;
  const active = characters?.find((c) => c.status === "active");
  const primary = active?.persona.find((p) => p.is_primary) ?? active?.persona[0];
  return (
    <section>
      <SanctionBanner sanctions={props.sanctions ?? []} />
      <div className="overline">
        {props.season
          ? `Säsong ${roman(props.season.number)} · ${props.season.title} · kapitel ${props.season.chapter}`
          : "Kapitel 1 · Isläggning"}
      </div>
      <h1 className="t-display-l" style={{ margin: "6px 0 4px" }}>
        {primary ? `God natt, ${primary.display_name.split(" ")[0]}.` : "God natt."}
      </h1>
      {error && (
        <p className="t-blood" role="alert">
          {error}
        </p>
      )}
      {active && (
        <>
          <p className="t-prose muted" style={{ maxWidth: 560 }}>
            {props.inScene ? `Du är på ${props.inScene}.` : "Staden väntar. Vart går du först?"}
          </p>
          <button className="btn btn-primary" onClick={props.onGo}>
            {props.inScene ? `Tillbaka till ${props.inScene}` : "Gå ut i natten"}
          </button>
          {props.hoursLeft != null && (
            <p className="t-ui-body t-amber" style={{ marginTop: 12 }}>
              {props.hoursLeft} timmar kvar före gryningen
            </p>
          )}
          {props.waiting}
          {props.openings}
          {props.news && props.news.length > 0 && (
            <>
              <div className="overline" style={{ marginTop: 32 }}>
                Sedan sist
              </div>
              <div className="mk-col" style={{ maxWidth: 640, marginTop: 8 }}>
                {props.news.slice(0, 7).map((o) => (
                  <div
                    key={o.id}
                    className={`mk-card t-prose-small${o.channel === "notice" ? " notice-card" : ""}`}
                  >
                    {render(o).text}
                  </div>
                ))}
              </div>
            </>
          )}
          <ScenarioCards scenarios={props.scenarios ?? []} clues={props.clues ?? []} />
          <NewsFeed news={props.paper ?? []} />
          {props.events && props.events.length > 0 && (
            <>
              <div className="overline" style={{ marginTop: 32 }}>
                I kalendern
              </div>
              <div className="mk-col" style={{ maxWidth: 640, marginTop: 8 }}>
                {props.events.slice(0, 3).map((e) => (
                  <button
                    key={e.id}
                    className="mk-card pick"
                    style={{ textAlign: "left" }}
                    onClick={props.onCalendar}
                  >
                    <div className="t-ui-label">{e.title}</div>
                    <div className="t-ui-caption muted">
                      {when(e.starts_at)} · {e.place}
                      {e.my_status === "yes" && " · du kommer"}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="overline" style={{ marginTop: 32 }}>
            Första listan
          </div>
          <ul className="t-prose-small" style={{ maxWidth: 560 }}>
            <li>Jaga på en allmänning: Söderport eller Centralstationen. Du hittar dem under Karta.</li>
            <li>Skaffa ett tillhåll innan gryningen. Det gör du under Tillhåll.</li>
            <li>Gå till Stadsmuseet och presentera dig vid hovet.</li>
            <li>Lär dig några namn. De du möter hamnar i kontaktboken, och dem kan du skriva brev till.</li>
          </ul>
        </>
      )}
      {characters && characters.length > 0 && !active && (
        <div className="mk-card" style={{ marginTop: 24, maxWidth: 520 }}>
          <p className="t-prose" style={{ marginTop: 0 }}>
            Du har ingen aktiv rollperson.
          </p>
          <button className="btn btn-primary" onClick={props.onCreate}>
            Skapa rollperson
          </button>
        </div>
      )}
    </section>
  );
}
