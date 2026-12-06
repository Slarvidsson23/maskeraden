import {
  cryptoRng,
  fight,
  SPARRING,
  WEAPONS,
  type Attribute,
  type FightResult,
  type Sheet,
  type Tactic,
} from "@maskeraden/rules-engine";
import { useState } from "react";
import type { FullSheet } from "../lib/game.ts";

const TACTICS: { id: Tactic; label: string; help: string }[] = [
  { id: "anfall", label: "Anfall", help: "Slå varje tur med hela potten." },
  { id: "forsiktig", label: "Försiktig", help: "Dela potten mellan anfall och undanmanöver." },
  { id: "vanta", label: "Vänta ut", help: "Fullt försvar de första turerna, sedan anfall." },
];
const MY_WEAPONS = ["hand", "klubba", "kniv"] as const;

/**
 * Provstrid i övningsrummet: pröva kroppen mot en motståndare, utan följder. Ingenting sparas och
 * ingen tid går åt. Striden räknas av samma regelmotor som riktiga strider kommer att använda.
 */
export function Provstrid(props: {
  sheet: FullSheet | null;
  kind: Sheet["kind"];
  generation: number;
  name: string;
}) {
  const [opponent, setOpponent] = useState(SPARRING[0]!.id);
  const [weapon, setWeapon] = useState<(typeof MY_WEAPONS)[number]>("hand");
  const [tactic, setTactic] = useState<Tactic>("anfall");
  const [result, setResult] = useState<FightResult | null>(null);
  if (!props.sheet) return null;
  const s = props.sheet;
  const me: Sheet = {
    kind: props.kind,
    attributes: s.attributes as Record<Attribute, number>,
    abilities: s.abilities,
    disciplines: s.disciplines,
    willpowerPerm: s.willpower_perm,
    willpowerCur: s.willpower_cur,
    bloodCur: s.blood_cur,
    humanity: s.humanity,
    generation: props.generation,
  };
  const first = props.name.split(" ")[0] ?? props.name;
  function run() {
    const o = SPARRING.find((x) => x.id === opponent)!;
    setResult(
      fight(
        { name: first, sheet: me, weapon: WEAPONS[weapon]!, tactic, useBlood: true },
        o.fighter("Motståndaren"),
        cryptoRng(),
        { stopAt: "forsta-blodet" },
      ),
    );
  }
  return (
    <section style={{ marginTop: 40 }} data-lots="provstrid" aria-labelledby="provstrid-heading">
      <h2 id="provstrid-heading" className="t-display-l" style={{ fontSize: 28 }}>
        Provstrid i övningsrummet
      </h2>
      <p className="t-prose-small muted" style={{ maxWidth: 620 }}>
        Pröva kroppen mot en motståndare, till första blodet. Ingenting sparas och ingen tid går åt. Striden
        räknas som en riktig strid: Smidighet och Slagsmål eller Närstrid för att träffa, Styrka för skadan,
        Uthållighet för att ta emot den. Potence ger tärningar på skadan och, för en blodpoäng per tur, säkra
        framgångar. Celerity ger tärningar på Smidighet och, för en blodpoäng per tur, lika många extra
        handlingar. Fortitude ger skydd utan blod, även mot kniven.
      </p>
      <div className="mk-row" style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label className="mk-col" style={{ gap: 4 }}>
          <span className="t-ui-label">Motståndare</span>
          <select className="field" value={opponent} onChange={(e) => setOpponent(e.target.value)}>
            {SPARRING.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="mk-col" style={{ gap: 4 }}>
          <span className="t-ui-label">Ditt vapen</span>
          <select
            className="field"
            value={weapon}
            onChange={(e) => setWeapon(e.target.value as (typeof MY_WEAPONS)[number])}
          >
            {MY_WEAPONS.map((w) => (
              <option key={w} value={w}>
                {WEAPONS[w]!.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="mk-row" style={{ border: 0, padding: 0, gap: 6 }}>
          <legend className="t-ui-label">Taktik</legend>
          {TACTICS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`chip${tactic === t.id ? " chip-brass" : ""}`}
              aria-pressed={tactic === t.id}
              title={t.help}
              onClick={() => setTactic(t.id)}
            >
              {t.label}
            </button>
          ))}
        </fieldset>
        <button className="btn btn-primary" onClick={run}>
          Sparra
        </button>
      </div>
      {result && (
        <div className="mk-card" style={{ marginTop: 16, maxWidth: 720 }} role="status">
          <div className="t-title" style={{ fontSize: 20 }}>
            {result.winner === first
              ? "Du vann provstriden."
              : result.winner
                ? "Du gav upp först."
                : "Oavgjort. Ingen av er kom igenom."}
          </div>
          <div className="t-ui-caption muted">
            {result.turns} {result.turns === 1 ? "tur" : "turer"} ·{" "}
            {Object.entries(result.after)
              .map(([n, a]) => `${n === first ? "du" : "motståndaren"}: ${a.worst.toLowerCase()}`)
              .join(" · ")}
          </div>
          <ol className="t-prose-small fight-log" tabIndex={0} aria-label="Stridens förlopp">
            {result.log.map((e, i) => (
              <li key={i} className={e.text.startsWith("Tur ") ? "fight-turn" : undefined}>
                {e.text}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
