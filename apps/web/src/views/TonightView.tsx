import type { MyCharacter } from "../lib/session.ts";
import { render, type Observation } from "../lib/templates.ts";

/** Startvyn "I natt". Lugn och luftig, en primär knapp. */
export function TonightView(props: {
  characters: MyCharacter[] | null;
  error: string | null;
  inScene: string | null;
  news?: Observation[];
  hoursLeft?: number | null;
  onCreate: () => void;
  onGo: () => void;
}) {
  const { characters, error } = props;
  const active = characters?.find((c) => c.status === "active");
  const primary = active?.persona.find((p) => p.is_primary) ?? active?.persona[0];
  return (
    <section>
      <div className="overline">Kapitel 1 · Isläggning</div>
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
          <div className="overline" style={{ marginTop: 32 }}>
            Första listan
          </div>
          <ul className="t-prose-small" style={{ maxWidth: 560 }}>
            <li>Jaga på en allmänning: Söderport eller Centralstationen. Du hittar dem under Karta.</li>
            <li>Gå till Stadsmuseet och presentera dig vid hovet.</li>
            <li>Lär dig några namn. De du möter hamnar i kontaktboken.</li>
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
