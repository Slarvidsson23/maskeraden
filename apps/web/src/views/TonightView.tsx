import type React from "react";
import type { MyCharacter } from "../lib/session.ts";
import type { CalendarEvent } from "../lib/city.ts";
import type { Clue, PublicScenario, Sanction } from "../lib/pilot.ts";
import { SanctionBanner, ScenarioCards } from "./PilotPanels.tsx";
import type { NewsItem } from "../lib/del2.ts";
import { NewsFeed } from "./Del2Panels.tsx";
import { render, when, type Observation } from "../lib/templates.ts";
import { roman, type Season } from "../lib/staden.ts";
import { HOURS_PER_NIGHT, untilNextNightText } from "../lib/natten.ts";
import type { ViewId } from "../shell/AppShell.tsx";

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
  /** Det som kräver svar: kallelser, tjänster, svarsfönster och inbjudningar. Står överst. */
  attention?: React.ReactNode;
  /** Det som väntar på spelaren: en påbörjad story eller nästa steg i hennes tråd. */
  waiting?: React.ReactNode;
  /** Finns ett nästa drag? Då är det huvudknappen, och "Gå ut i natten" blir ett alternativ. */
  hasNextMove?: boolean;
  blood?: { current: number; max: number } | null;
  /** Säsongen som pågår. Utan säsong visas bara kapitlet. */
  season?: Season | null;
  /** Gå till en annan vy, till exempel från listan över det som går att göra utan timmar. */
  onNavigate?: (v: ViewId) => void;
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
          {(props.hoursLeft != null || props.blood) && (
            <p className="t-ui-body" style={{ marginTop: 8 }}>
              {props.blood && (
                <span className="t-mono">
                  Blod {props.blood.current} av {props.blood.max}
                </span>
              )}
              {props.hoursLeft != null && props.hoursLeft > 0 && (
                <span className="t-amber">
                  {props.blood ? " · " : ""}
                  {props.hoursLeft} av {HOURS_PER_NIGHT} timmar kvar i natt · nya timmar kl. 06.00
                </span>
              )}
            </p>
          )}
          {props.attention}
          {props.hoursLeft === 0 && <NightSpent onNavigate={props.onNavigate} />}
          {props.waiting}
          <p className="t-prose muted" style={{ maxWidth: 560, marginTop: 24 }}>
            {props.inScene
              ? `Du är på ${props.inScene}.`
              : props.hasNextMove
                ? "Eller gå ut i staden på egen hand."
                : "Staden väntar. Vart går du först?"}
          </p>
          <button className={props.hasNextMove ? "btn" : "btn btn-primary"} onClick={props.onGo}>
            {props.inScene ? `Tillbaka till ${props.inScene}` : "Gå ut i natten"}
          </button>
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

/**
 * Nattens timmar är slut. Rollen kan fortfarande tala, skriva och läsa, men inte göra något som kostar tid
 * förrän nästa natt börjar.
 */
function NightSpent(props: { onNavigate?: (v: ViewId) => void }) {
  const go = (v: ViewId, label: string) => (
    <button className="btn btn-quiet" onClick={() => props.onNavigate?.(v)}>
      {label}
    </button>
  );
  return (
    <section
      aria-labelledby="night-spent-heading"
      className="mk-card"
      style={{ marginTop: 16, maxWidth: 640 }}
    >
      <h2 id="night-spent-heading" className="t-ui-heading" style={{ margin: 0 }}>
        Nattens timmar är slut
      </h2>
      <p className="t-prose-small">
        Du har använt nattens {HOURS_PER_NIGHT} timmar. Jakt, stories, träning och undersökningar kostar tid
        och får vänta. Nya timmar kommer kl. 06.00, {untilNextNightText()}. Följder av det du har gjort kan
        dyka upp under tiden.
      </p>
      <p className="t-prose-small" style={{ marginBottom: 4 }}>
        Det här kostar ingen tid:
      </p>
      <ul className="t-prose-small" style={{ marginTop: 0 }}>
        <li>tala med andra i en scen, och gå mellan platser;</li>
        <li>skriva brev och berätta rykten vidare;</li>
        <li>lämna bevis och berätta det du vet för någon du känner;</li>
        <li>svara på det som väntar på svar, och läsa din dagbok.</li>
      </ul>
      <div className="mk-row" style={{ flexWrap: "wrap", gap: 8 }}>
        {go("scenes", "Scener")}
        {go("inbox", "Inkorg")}
        {go("contacts", "Kontakter")}
        {go("map", "Dagboken på kartan")}
      </div>
    </section>
  );
}
