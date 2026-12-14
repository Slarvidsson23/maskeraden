/**
 * Startsidan: spelaren väljer spel och spelomgång. Vinterhamn och Giovannikrönikan har egna rollpersoner, och varje
 * rollperson har sin egen krönika. Högst tre pågående spelomgångar per spel.
 */
import { CLANS, type ClanId } from "@maskeraden/rules-engine";
import { DELENS_IKON, Ikon } from "@maskeraden/ui";
import { GAMES, type GameId, gameOf, ROUNDS_PER_GAME } from "../lib/spel.ts";
import type { MyCharacter } from "../lib/session.ts";

/** Vad rollpersonen är, i en rad: klanen, eller att hon fortfarande är människa. */
export function whatLine(c: MyCharacter): string {
  const clan = c.true_clan && c.true_clan in CLANS ? CLANS[c.true_clan as ClanId].name : null;
  if (c.kind === "mortal_pc") return "Människa";
  return clan ? `Vampyr, ${clan}` : "Vampyr";
}

/** Vilken del av Giovannikrönikan en rollperson är i, efter krönikans epok. */
const PART_LABEL: Record<string, string> = {
  "1444": "Del I, 1444",
  "1666": "Del II, 1666",
  "1848": "Del III, 1848",
  "1929": "Del IV, 1929",
};

/** Delens tecken bredvid spelomgången (ritytan Ikonfamiljen): kalk, eld, ankh, telefon. */
const PART_NO: Record<string, 1 | 2 | 3 | 4> = { "1444": 1, "1666": 2, "1848": 3, "1929": 4 };

/** Vad som står när en del är spelad till slut: hur lång tid som väntar, eller att nästa del inte finns än. */
const AFTER_PART: Record<string, { part: number; line: string; next?: string }> = {
  "1444": {
    part: 1,
    line: "Del I är slut. Två hundra tjugotvå år väntar innan del II.",
    next: "Gå vidare till del II",
  },
  "1666": {
    part: 2,
    line: "Del II är slut. Ett hundra åttiotvå år väntar innan del III.",
    next: "Gå vidare till del III",
  },
  "1848": {
    part: 3,
    line: "Del III är slut. Fyrtiosju år väntar innan del IV.",
    next: "Gå vidare till del IV",
  },
  "1929": { part: 4, line: "Del IV är slut, och krönikan med den." },
};

export function Startsida(props: {
  characters: MyCharacter[];
  /** Den högsta del varje rollperson har spelat till slut (my_part_done). */
  partDone?: Record<string, number>;
  onPlay: (id: string) => void;
  onNew: (game: GameId) => void;
  /** Mellanspelet: rollpersonen går vidare till nästa del. */
  onCarry?: (id: string) => void;
}) {
  const active = props.characters.filter((c) => c.status === "active");
  // Delen är spelad till slut och rollen är kvar i dess epok: nästa steg är mellanspelet, om det finns.
  const after = (c: MyCharacter) => {
    const a = AFTER_PART[c.chronicle?.era ?? ""];
    return a && (props.partDone?.[c.id] ?? 0) >= a.part ? a : null;
  };
  return (
    <main className="page" id="sidan">
      <div className="overline">Maskeraden</div>
      <h1 className="t-display-l" style={{ margin: "6px 0 20px" }}>
        Vad vill du spela?
      </h1>
      <div className="mk-col" style={{ gap: 24, maxWidth: "72ch" }}>
        {GAMES.map((g) => {
          const mine = active.filter((c) => gameOf(c) === g.id);
          // En omgång som har spelat den senaste delen till slut är färdig och räknas inte (som på servern).
          const full = mine.filter((c) => !(after(c) && !after(c)!.next)).length >= ROUNDS_PER_GAME;
          return (
            <section
              key={g.id}
              className="mk-card mk-col edge accent-brass"
              style={{ gap: 10 }}
              aria-labelledby={`spel-${g.id}`}
            >
              <div className="overline start-tecken">
                {g.id === "giovanni" ? (
                  [1, 2, 3, 4].map((n) => (
                    <Ikon key={n} namn={DELENS_IKON[n as 1 | 2 | 3 | 4]} storlek={14} />
                  ))
                ) : (
                  <Ikon namn="maane" storlek={14} />
                )}
                {g.tagline}
              </div>
              <h2 id={`spel-${g.id}`} className="t-display-m" style={{ margin: 0 }}>
                {g.title}
              </h2>
              <p className="t-prose-small" style={{ margin: 0 }}>
                {g.text}
              </p>
              {mine.length > 0 && (
                <ul
                  style={{ listStyle: "none", padding: 0, margin: 0 }}
                  aria-label={`Dina spelomgångar i ${g.title}`}
                >
                  {mine.map((c) => {
                    const name =
                      (c.persona.find((p) => p.is_primary) ?? c.persona[0])?.display_name ?? "Namnlös";
                    return (
                      <li
                        key={c.id}
                        className="mk-row"
                        style={{ justifyContent: "space-between", gap: 12, padding: "6px 0" }}
                      >
                        <div>
                          <div className="t-body">{name}</div>
                          <div className="t-ui-caption start-del">
                            {PART_NO[c.chronicle?.era ?? ""] && (
                              <Ikon namn={DELENS_IKON[PART_NO[c.chronicle!.era!]!]} storlek={14} />
                            )}
                            {whatLine(c)} ·{" "}
                            {PART_LABEL[c.chronicle?.era ?? ""] ?? c.chronicle?.name ?? g.title}
                          </div>
                          {after(c) && <div className="t-ui-caption">{after(c)!.line}</div>}
                        </div>
                        {after(c)?.next && props.onCarry ? (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => props.onCarry!(c.id)}
                          >
                            {after(c)!.next}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => props.onPlay(c.id)}
                          >
                            Fortsätt
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              <div>
                <button
                  type="button"
                  className="btn btn-quiet"
                  disabled={full}
                  onClick={() => props.onNew(g.id)}
                >
                  {g.newLabel}
                </button>
                {full && (
                  <p className="t-ui-caption" style={{ margin: "6px 0 0" }}>
                    Du har {ROUNDS_PER_GAME} pågående spelomgångar här. Avsluta en med Börja om innan du
                    börjar en ny.
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
