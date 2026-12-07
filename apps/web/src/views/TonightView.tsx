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
  /** Kapitlets fråga, nästa avgörande och Maskeraden och människan. */
  compass?: React.ReactNode;
  /** Säsongen som pågår. Utan säsong visas bara kapitlet. */
  season?: Season | null;
  /** Rollen har vilat och den nya natten hämtas: inget annat visas förrän den är spelklar. */
  preparing?: boolean;
  /** Gå till vila (bara i en egen stad, där spelaren avslutar natten själv). */
  rest?: React.ReactNode;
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
      {active && props.preparing && (
        <p className="mk-card t-prose" role="status" aria-busy="true">
          Natten förbereds. Staden räknar det som hände medan du sov …
        </p>
      )}
      {active && !props.preparing && (
        <>
          {(props.hoursLeft != null || props.blood) && (
            <div className="night-strip" aria-label="Nattens läge">
              {props.blood && (
                <div className="night-stat">
                  <span className="overline">Blod</span>
                  <span className="vials vials-small" aria-hidden="true">
                    {Array.from({ length: props.blood.max }, (_, i) => (
                      <i key={i} className={i < props.blood!.current ? "f" : ""} />
                    ))}
                  </span>
                  <span className="t-mono">
                    Blod {props.blood.current} av {props.blood.max}
                  </span>
                </div>
              )}
              {props.hoursLeft != null && (
                <div className="night-stat">
                  <span className="overline">Timmar</span>
                  <span className="hour-pips" aria-hidden="true">
                    {Array.from({ length: props.hoursMax ?? HOURS_PER_NIGHT }, (_, i) => (
                      <i key={i} className={i < (props.hoursLeft ?? 0) ? "f" : ""} />
                    ))}
                  </span>
                  <span className="t-amber t-ui-body">
                    {props.rest
                      ? props.hoursLeft > 0
                        ? `${props.hoursLeft} av ${props.hoursMax ?? HOURS_PER_NIGHT} timmar kvar i natt`
                        : "Natten är förbrukad"
                      : props.hoursLeft > 0
                        ? `${props.hoursLeft} av ${HOURS_PER_NIGHT} timmar kvar i natt · nya timmar kl. 06.00`
                        : `Natten är förbrukad · nya timmar ${untilNextNightText()}`}
                  </span>
                  {props.rest}
                </div>
              )}
            </div>
          )}
          {/* Det pågående eller nästa ärendet först, sedan det som kräver svar och högst två förslag. Kompassen,
              valen som hör till första natten och återblicken kommer efter (granskningens F5). */}
          {props.waiting}
          {props.attention}
          {props.hoursLeft === 0 && (
            <NightSpent onNavigate={props.onNavigate} solo={!!props.rest} hoursMax={props.hoursMax} />
          )}
          {props.nextMoves}
          {props.compass}
          {props.lotsInvite}
          {props.ambitionCard}
          {props.sinceLast}
          <NewsFeed news={props.paper ?? []} />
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
          <ScenarioCards scenarios={props.scenarios ?? []} clues={props.clues ?? []} />
          {props.events && props.events.length > 0 && (
            <section aria-labelledby="kalendern" style={{ maxWidth: 640 }}>
              <h2 id="kalendern" className="overline" style={{ marginTop: 32 }}>
                I kalendern
              </h2>
              <div className="mk-col" style={{ marginTop: 8 }}>
                {props.events.slice(0, 3).map((e) => (
                  <button
                    key={e.id}
                    className="mk-card pick"
                    style={{ textAlign: "left" }}
                    onClick={() => props.onCalendar?.(e.id)}
                  >
                    <div className="t-ui-label">{e.title}</div>
                    <div className="t-ui-caption muted">
                      {when(e.starts_at)} · {e.place}
                      {e.my_status === "yes" && " · du kommer"}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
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
