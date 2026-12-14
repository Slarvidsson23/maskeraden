import type React from "react";
import type { MyCharacter } from "../lib/session.ts";
import type { CalendarEvent } from "../lib/city.ts";
import type { Clue, PublicScenario, Sanction } from "../lib/pilot.ts";
import { SanctionBanner, ScenarioCards } from "./PilotPanels.tsx";
import type { NewsItem } from "../lib/del2.ts";
import { NewsFeed } from "./Del2Panels.tsx";
import { when, type Observation } from "../lib/templates.ts";
import { roman, type Season } from "../lib/staden.ts";
import { HOURS_PER_NIGHT, untilNextNightText } from "../lib/natten.ts";
import { useGame, useProfile } from "../lib/moduler.ts";
import type { ViewId } from "../shell/AppShell.tsx";

/** Startvyn "I natt". Lugn och luftig, en primär knapp. */
export function TonightView(props: {
  characters: MyCharacter[] | null;
  error: string | null;
  inScene: string | null;
  news?: Observation[];
  hoursLeft?: number | null;
  /** Nattens längd i timmar (i en egen stad efter hunger och Vilja). */
  hoursMax?: number | null;
  events?: CalendarEvent[];
  /** Öppna just det evenemanget i inkorgens kalender. */
  onCalendar?: (eventId: string) => void;
  scenarios?: PublicScenario[];
  clues?: Clue[];
  sanctions?: Sanction[];
  paper?: NewsItem[];
  /** Öppningar: någon i staden behöver något. Visas direkt under nattens timmar. */
  openings?: React.ReactNode;
  /** Sedan sist: vad rollen satte i rörelse, vem som har svarat och stadens version. Står först. */
  sinceLast?: React.ReactNode;
  /** Det som kräver svar: kallelser, tjänster, svarsfönster och inbjudningar. Står överst. */
  attention?: React.ReactNode;
  /** Det som väntar på spelaren: en påbörjad story eller nästa steg i hennes tråd. */
  waiting?: React.ReactNode;
  /** Det som står på spel, med varför (NextMoves). */
  nextMoves?: React.ReactNode;
  /** Erbjudandet att låta lotsen visa vägen, för den som är ny. */
  lotsInvite?: React.ReactNode;
  /** Första natten: ambitionen och människan rollen inte vill förlora. */
  ambitionCard?: React.ReactNode;
  /** Finns ett nästa drag? Då är det huvudknappen, och "Gå ut i natten" blir ett alternativ. */
  hasNextMove?: boolean;
  blood?: { current: number; max: number } | null;
  /** Vänster marginal: kapitlet, dess fråga och nätterna. */
  chapter?: React.ReactNode;
  /** Höger marginal: bandet, löftena och människan. Kalendern och vilan läggs till under. */
  margin?: React.ReactNode;
  /** Makten: rörelserna, kapitalet och människorna som arbetar för rollen. */
  power?: React.ReactNode;
  /** Kapitlets natt, för överrubriken. */
  chapterNight?: { night: number; nights: number } | null;
  /** Säsongen som pågår. Utan säsong visas bara kapitlet. */
  season?: Season | null;
  /** Rollen har vilat och den nya natten hämtas: inget annat visas förrän den är spelklar. */
  preparing?: boolean;
  /** Gå till vila (bara i en egen stad, där spelaren avslutar natten själv). */
  rest?: React.ReactNode;
  /** Giovannikrönikan: platsen och året för det rollen står i, t.ex. "Boston, hösten 1959". */
  eraLine?: string | null;
  /** Gå till en annan vy, till exempel från listan över det som går att göra utan timmar. */
  onNavigate?: (v: ViewId) => void;
  onCreate: () => void;
  onGo: () => void;
}) {
  const { characters, error } = props;
  const active = characters?.find((c) => c.status === "active");
  // Giovannikrönikan och andra epoker: ingen säsong i Vinterhamn, och nätterna räknas inte i kapitel.
  const profile = useProfile();
  const elsewhere = !useGame().features.city;
  const primary = active?.persona.find((p) => p.is_primary) ?? active?.persona[0];
  const calendar = props.events && props.events.length > 0 && (
    <section className="marginal-del" aria-labelledby="kalendern">
      <h2 id="kalendern" className="marginal-rubrik">
        I kalendern
      </h2>
      <ul className="marginal-lista">
        {props.events.slice(0, 3).map((e) => (
          <li key={e.id}>
            <button className="lank-knapp" onClick={() => props.onCalendar?.(e.id)}>
              {e.title}
            </button>
            <span className="muted">
              {" "}
              {when(e.starts_at)} · {e.place}
              {e.my_status === "yes" && " · du kommer"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <section className="natt-uppslag">
      <div className="natt-sidan">
        <SanctionBanner sanctions={props.sanctions ?? []} />
        <div className="overline natt-overrubrik">
          {elsewhere
            ? `Giovannikrönikan · ${props.eraLine ?? `${profile.eraName}, ${profile.year}`}`
            : props.season
              ? `Säsong ${roman(props.season.number)} · ${props.season.title} · kapitel ${props.season.chapter}`
              : "Vinterhamn"}
          {!elsewhere &&
            props.chapterNight &&
            ` · natt ${props.chapterNight.night} av ${props.chapterNight.nights}`}
        </div>
        <h1 className="t-display-l natt-rubrik">
          {primary ? `God natt, ${primary.display_name.split(" ")[0]}.` : "God natt."}
        </h1>
        {error && (
          <p className="t-blood" role="alert">
            {error}
          </p>
        )}
        {active && props.preparing && (
          <p className="t-prose" role="status" aria-busy="true">
            Natten förbereds. Staden räknar det som hände medan du sov …
          </p>
        )}
        {active && !props.preparing && (
          <>
            {props.ambitionCard}
            {props.sinceLast}
            {/* Nattboken: en fråga per sida. Det pågående först, sedan det som kräver svar och högst två förslag. */}
            <section className="natt-val" aria-labelledby="natt-val-h">
              <h2 id="natt-val-h" className="overline">
                Vad gör du i natt?
              </h2>
              {props.waiting}
              {props.attention}
              {props.hoursLeft === 0 && (
                <NightSpent onNavigate={props.onNavigate} solo={!!props.rest} hoursMax={props.hoursMax} />
              )}
              {props.nextMoves}
              <button className="lank-knapp natt-ut" onClick={props.onGo}>
                {props.inScene ? `Tillbaka till ${props.inScene} →` : "Gå ut i staden på egen hand →"}
              </button>
            </section>
            {/* Någon i staden behöver något: det kräver ett svar och står kvar synligt. */}
            {props.openings}
            <ScenarioCards scenarios={props.scenarios ?? []} clues={props.clues ?? []} />
            {props.lotsInvite}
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
      </div>
      {active && !props.preparing && (
        <>
          <aside className="natt-kapitel" aria-label="Kapitlet">
            {props.chapter}
          </aside>
          <aside className="natt-marginal" aria-label="Marginalen">
            {props.margin}
            {props.power}
            {calendar}
            <NewsFeed news={props.paper ?? []} />
            {props.rest && (
              <div className="marginal-del natt-vila">
                {props.rest}
                <p className="t-ui-caption muted" style={{ margin: 0 }}>
                  Natten slutar när du säger det.
                </p>
              </div>
            )}
          </aside>
        </>
      )}
    </section>
  );
}

/**
 * Nattens timmar är slut. Rollen kan fortfarande tala, skriva och läsa, men inte göra något som kostar tid
 * förrän nästa natt börjar.
 */
function NightSpent(props: { onNavigate?: (v: ViewId) => void; solo?: boolean; hoursMax?: number | null }) {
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
        Du har använt nattens {props.hoursMax ?? HOURS_PER_NIGHT} timmar. Jakt, berättelser, övning och
        undersökningar får vänta. Du kan fortfarande prata, läsa och gå mellan platser.{" "}
        {props.solo
          ? "Gå till vila när du är klar, så börjar nästa natt. Medan du sover rör sig staden."
          : `Nya timmar kommer kl. 06.00, ${untilNextNightText()}. Följder av det du har gjort kan dyka upp under tiden.`}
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
        {go("contacts", "Kontaktbok")}
        {go("map", "Dagboken på kartan")}
      </div>
    </section>
  );
}
