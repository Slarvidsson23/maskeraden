import type { MyCharacter } from "../lib/session.ts";

/** Startvyn "I natt". Lugn och luftig, en primär knapp. Innehållet byggs ut i fas 1. */
export function TonightView({
  characters,
  error,
}: {
  characters: MyCharacter[] | null;
  error: string | null;
}) {
  const primary = characters?.[0]?.persona.find((p) => p.is_primary) ?? characters?.[0]?.persona[0];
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
      {characters === null && !error && <p className="muted">Hämtar…</p>}
      {characters?.length === 0 && (
        <div className="mk-card" style={{ marginTop: 24, maxWidth: 520 }}>
          <p className="t-prose" style={{ marginTop: 0 }}>
            Du har ingen rollperson i Vinterhamn än.
          </p>
          <button className="btn btn-primary" disabled title="Kommer i nästa steg">
            Skapa rollperson
          </button>
          <p className="t-ui-caption muted" style={{ marginBottom: 0 }}>
            Rollskaparen byggs i nästa steg.
          </p>
        </div>
      )}
      {characters && characters.length > 0 && (
        <>
          <div className="overline" style={{ marginTop: 24 }}>
            Sedan sist
          </div>
          <div className="mk-card t-prose-small" style={{ marginTop: 8, maxWidth: 560 }}>
            Inget nytt sedan du var här senast.
          </div>
        </>
      )}
    </section>
  );
}
