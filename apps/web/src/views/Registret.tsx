/**
 * Personregistret i Giovannikrönikan (spelarens feedback 13 december): de personer rollen har mött, med det hon vet
 * om dem. Det växer för varje möte. Namnen i scenens text visar det rollen vet när muspekaren vilar på dem eller
 * när de får fokus från tangentbordet.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Ikon } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";
import type { Kannedom } from "../lib/city.ts";

export function useRegister(
  client: SupabaseClient | null,
  characterId: string | null,
  tick: unknown,
  on = true,
) {
  const [people, setPeople] = useState<Kannedom[] | null>(null);
  useEffect(() => {
    if (!client || !characterId || !on) return;
    let live = true;
    void callFn<{ people: Kannedom[] }>(client, "stories/people", {}, { characterId }).then((r) => {
      if (live && r.ok) setPeople(r.data.people);
    });
    return () => {
      live = false;
    };
  }, [client, characterId, tick, on]);
  return people;
}

const TITLES = [
  "Lady",
  "Lord",
  "Prins",
  "Prinsessan",
  "Greve",
  "Doktor",
  "Master",
  "Kapten",
  "Fader",
  "Monsieur",
  "Mästarinnan",
  "Riddar",
  "Broder",
  "Sir",
];

/** Orden ett namn känns igen på i texten: hela namnet, och det första namnet som inte är en titel. */
function keysOf(namn: string): string[] {
  const words = namn.split(" ").filter((w) => !TITLES.includes(w));
  const first = words[0];
  return first && first !== namn ? [namn, first] : [namn];
}

/** En text där namnen på kända personer kan hovras eller fokuseras för att visa det rollen vet. */
export function RegisterText(props: { text: string; people: readonly Kannedom[] | null }) {
  const people = props.people ?? [];
  if (people.length === 0) return <>{props.text}</>;
  const names = people
    .flatMap((p) => keysOf(p.namn).map((key) => ({ key, p })))
    .sort((a, b) => b.key.length - a.key.length);
  const pattern = new RegExp(
    `(?<![\\p{L}])(${names.map((n) => n.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}])`,
    "gu",
  );
  const parts = props.text.split(pattern);
  return (
    <>
      {parts.map((part, i) => {
        const hit = i % 2 === 1 ? names.find((n) => n.key === part) : undefined;
        if (!hit) return <span key={i}>{part}</span>;
        const tip = hit.p.vet.join(" ");
        return (
          <span key={i} className="reg-namn" tabIndex={0} title={`${hit.p.namn}. ${tip}`}>
            {part}
            <span className="reg-tips" role="tooltip">
              <b>{hit.p.namn}</b> {tip}
            </span>
          </span>
        );
      })}
    </>
  );
}

type Intro = {
  namn: string;
  slag: "forsta" | "mer";
  text: string;
  lasningar?: { namn: string; text: string }[];
};

/**
 * Personerna i scenen, var och en i en egen ruta: första mötet, det nya rollen förstår och det hon kan läsa i dem
 * med sina förmågor (feedbacken 13 december, kväll).
 */
export function Introductions(props: { items: Intro[] | undefined }) {
  if (!props.items || props.items.length === 0) return null;
  return (
    <div className="mk-col" style={{ gap: 8 }} aria-label="Personerna i scenen">
      {props.items.map((it) => (
        <aside key={it.namn} className={`lager-ruta lager-person${it.slag === "forsta" ? " forsta" : ""}`}>
          <div className="lager-rubrik">
            <Ikon namn="person" storlek={15} />
            {it.namn}
            <span className="lager-slag">
              {it.slag === "forsta" ? "första mötet" : it.text ? "du förstår mer" : "du ser"}
            </span>
          </div>
          {it.text && <p className="t-prose-small">{it.text}</p>}
          {(it.lasningar ?? []).map((l) => (
            <p key={l.namn} className="t-prose-small lager-lasning">
              <span className="lager-formaga">
                <Ikon namn="oga" storlek={13} /> {l.namn}:
              </span>{" "}
              {l.text}
            </p>
          ))}
        </aside>
      ))}
    </div>
  );
}

/** Platsens ruta: hur den ser ut, luktar och känns, och det rollens förmågor och färdigheter visar. */
export function PlaceNote(props: {
  note: { namn: string; text: string; lasningar: { namn: string; text: string }[] } | null | undefined;
}) {
  const n = props.note;
  if (!n) return null;
  return (
    <aside className="lager-ruta lager-plats" aria-label={`Platsen: ${n.namn}`}>
      <div className="lager-rubrik">
        <Ikon namn="plats" storlek={15} />
        {n.namn}
        <span className="lager-slag">platsen</span>
      </div>
      <p className="t-prose-small">{n.text}</p>
      {n.lasningar.map((l) => (
        <p key={l.namn} className="t-prose-small lager-lasning">
          <span className="lager-formaga">{l.namn}:</span> {l.text}
        </p>
      ))}
    </aside>
  );
}

const DEL_NAMN: Record<number, string> = {
  1: "Del I · Karpaterna",
  2: "Del II · Rom, Schweiz och London",
  3: "Del III · London och Egypten",
  4: "Del IV · Boston",
};

/** Registret i Människorna: alla rollen har mött, i den ordning hon mötte dem, per del. */
export function PersonRegister(props: { people: readonly (Kannedom & { forstaDel?: number })[] | null }) {
  const people = props.people;
  if (!people) return <p className="muted">Hämtar registret…</p>;
  if (people.length === 0)
    return (
      <p className="t-prose-small muted" style={{ maxWidth: 680 }}>
        Du har inte mött någon än. De du möter i berättelserna hamnar här, med det du har sett och förstått.
      </p>
    );
  const delar = [...new Set(people.map((p) => p.forstaDel ?? 1))].sort();
  return (
    <div className="mk-col" style={{ gap: 24 }}>
      {delar.map((d) => (
        <section key={d} aria-labelledby={`reg-del-${d}`}>
          <h2 id={`reg-del-${d}`} className="overline">
            {DEL_NAMN[d] ?? `Del ${d}`}
          </h2>
          <ul className="reg-lista">
            {people
              .filter((p) => (p.forstaDel ?? 1) === d)
              .map((p) => (
                <li key={p.namn} className="mk-card reg-kort">
                  <h3 className="t-title" style={{ margin: 0, fontSize: 20 }}>
                    {p.namn}
                  </h3>
                  <div className="t-ui-caption muted">
                    Först i {p.forst} · {p.moten === 1 ? "ett möte" : `${p.moten} möten`}
                  </div>
                  {p.vet.map((v, i) => (
                    <p key={i} className="t-prose-small" style={{ margin: "6px 0 0" }}>
                      {v}
                    </p>
                  ))}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
