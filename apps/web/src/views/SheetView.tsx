import { Overtygelser } from "./Overtygelser.tsx";
import {
  abilityName,
  ARCHETYPE_LABEL,
  ARCHETYPES,
  ATTRIBUTE_GROUPS,
  BLOOD_HELP,
  CLANS,
  DISCIPLINE_HELP,
  ERAS,
  disciplineLevelText,
  healthWord,
  HUMANITY_HELP,
  humanityWord,
  TRAIT_LABEL,
  type Discipline,
  WILLPOWER_HELP,
  willpowerWord,
  VIRTUES,
  xpCost,
  type ClanId,
  type TraitKind,
} from "@maskeraden/rules-engine";
import { ClanMark, Icon, type Clan } from "@maskeraden/ui";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { callFn } from "../lib/api.ts";
import type { FullSheet } from "../lib/game.ts";
import { Term } from "../shell/Term.tsx";
import { useProfile } from "../lib/moduler.ts";

function Pips({ value, max = 5, label }: { value: number; max?: number; label: string }) {
  return (
    <span className="dots" role="img" aria-label={`${label}: ${value}`}>
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={`dot static${i < value ? " on" : ""}`} />
      ))}
    </span>
  );
}

/** Blod som flaskor, Vilja som stenar, Mänsklighet som ett ljus (designsystemets Mätare). */
export function Meters(props: { sheet: FullSheet; bloodMax: number; mortal?: boolean }) {
  const { sheet, bloodMax } = props;
  return (
    <div className="meters" data-lots="matare">
      <div className="mk-card" hidden={props.mortal}>
        <div className="meter-lab">
          <Term k="blood" title="Blod" text={BLOOD_HELP}>
            Blod
          </Term>{" "}
          <b className="t-mono">{`${sheet.blood_cur}/${bloodMax}`}</b>
        </div>
        <div className="vials" role="img" aria-label={`Blod ${sheet.blood_cur} av ${bloodMax}`}>
          {Array.from({ length: bloodMax }, (_, i) => (
            <i key={i} className={i < sheet.blood_cur ? "f" : ""} />
          ))}
        </div>
      </div>
      <div className="mk-card">
        <div className="meter-lab">
          <Term
            k="willpower"
            title="Vilja"
            text={WILLPOWER_HELP}
            extra={`${sheet.willpower_perm}: ${willpowerWord(sheet.willpower_perm)}`}
          >
            Vilja
          </Term>{" "}
          <b className="t-mono">{`${sheet.willpower_cur}/${sheet.willpower_perm}`}</b>
        </div>
        <div
          className="stones"
          role="img"
          aria-label={`Vilja ${sheet.willpower_cur} av ${sheet.willpower_perm}`}
        >
          {Array.from({ length: sheet.willpower_perm }, (_, i) => (
            <i key={i} className={i < sheet.willpower_cur ? "f" : ""} />
          ))}
        </div>
      </div>
      <div className="mk-card">
        <div className="meter-lab">
          <Term
            k="humanity"
            title="Mänsklighet"
            text={HUMANITY_HELP}
            extra={`${sheet.humanity}, ${humanityWord(sheet.humanity).word.toLowerCase()}. Det som skulle sänka den nu: ${humanityWord(sheet.humanity).sin.toLowerCase()}`}
          >
            Mänsklighet
          </Term>{" "}
          <b className="t-mono">{sheet.humanity}</b>
        </div>
        <div className="candle" role="img" aria-label={`Mänsklighet ${sheet.humanity}`}>
          <div className="c" style={{ height: 8 + sheet.humanity * 4 }} />
          <Icon name="humanity" />
        </div>
      </div>
    </div>
  );
}

/** Skadan rollpersonen bär efter en strid, och att läka den med blod. */
function Wounds(props: {
  client: SupabaseClient;
  characterId: string;
  sheet: FullSheet;
  onChanged: () => void;
}) {
  const { sheet } = props;
  const bashing = sheet.health_bashing ?? 0;
  const lethal = sheet.health_lethal ?? 0;
  const agg = sheet.health_agg ?? 0;
  const total = bashing + lethal + agg;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (total === 0) return null;
  const healable = Math.min(bashing + lethal, sheet.blood_cur);
  async function heal() {
    setBusy(true);
    setError(null);
    const r = await callFn(
      props.client,
      "characters/heal",
      { levels: healable },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) setError(r.error.detail);
    props.onChanged();
  }
  const parts = [
    bashing > 0 && `${bashing} slagskada`,
    lethal > 0 && `${lethal} dödlig`,
    agg > 0 && `${agg} aggraverad`,
  ].filter(Boolean);
  return (
    <div className="mk-card" style={{ marginTop: 12 }} role="group" aria-label="Hälsa">
      <div className="meter-lab">
        Hälsa <b className="t-mono">{healthWord(total)}</b>
      </div>
      <p className="t-prose-small" style={{ margin: "4px 0 8px" }}>
        Du bär {parts.join(", ")}. Slag- och dödlig skada läks med en blodpoäng per nivå. Aggraverad skada
        läks bara med vila, en natt i taget.
      </p>
      {healable > 0 && (
        <button className="btn" disabled={busy} onClick={heal}>
          Läk {healable} {healable === 1 ? "nivå" : "nivåer"} för {healable} blod
        </button>
      )}
      {error && (
        <p role="alert" className="t-blood">
          {error}
        </p>
      )}
    </div>
  );
}

type Row = { group: string; key: string; label: string; value: number; kind: TraitKind; max: number };

/** Rollbladet: egenskaper, mätare och erfarenhet. Bara rollpersonens ägare ser det. */
export function SheetView(props: {
  client: SupabaseClient;
  characterId: string;
  name: string;
  clan: string | null;
  generation: number;
  maxTrait: number;
  bloodMax: number;
  sheet: FullSheet | null;
  ledger: { type: string; amount: number; note: string; created_at: string }[];
  onChanged: () => void;
  /** Giovannikrönikan före förvandlingen: en människa, utan klan, generation, blod och discipliner. */
  mortal?: boolean;
  /** Förvandlad men ännu utan förklaring: disciplinerna finns i blodet men rollen vet inte vad de är. */
  disciplinesLocked?: boolean;
}) {
  const { sheet } = props;
  // Förmågorna är krönikans epoks: ingen Datorer i 1444, men Ridning och Teologi.
  const { era } = useProfile();
  const [buying, setBuying] = useState<Row | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Lärarna i Giovannikrönikan (planen 14 december): det rollen har fått lära sig av någon i berättelsen.
  const [teachers, setTeachers] = useState<Set<string>>(new Set());
  const chronicle = era !== "nutid";
  useEffect(() => {
    if (!chronicle) return;
    void props.client.rpc("my_legacy", { p_character: props.characterId }).then(({ data }) => {
      const keys = (data as string[] | null) ?? [];
      setTeachers(
        new Set(keys.flatMap((k) => k.match(/:larare:((?:abilities|disciplines)\.[a-z_]+)$/)?.[1] ?? [])),
      );
    });
  }, [props.client, props.characterId, chronicle]);
  if (!sheet) return <p className="muted">Hämtar rollformuläret…</p>;
  const clan = CLANS[props.clan as ClanId];
  const clanDisc = clan?.disciplines ?? [];

  async function buy(r: Row) {
    setBusy(true);
    setError(null);
    const res = await callFn(
      props.client,
      "characters/xp",
      { group: r.group, key: r.key },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (res.ok) {
      setBuying(null);
      props.onChanged();
    } else setError(res.error.detail);
  }

  const taught = (r: Row) => teachers.has(`${r.group}.${r.key}`);
  const canRaise = (r: Row) =>
    r.value < r.max && (r.value > 0 || taught(r) || (r.kind !== "ability" && !r.kind.endsWith("Discipline")));

  const line = (r: Row) => (
    <div key={r.group + r.key} className="dots-row">
      <span className="dots-label">
        {r.group === "disciplines" ? (
          <Term
            k={r.key}
            text={DISCIPLINE_HELP[r.key as Discipline]?.text}
            extra={
              r.value > 0
                ? disciplineLevelText(r.key as Discipline, r.value)
                : `Nivå 1: ${DISCIPLINE_HELP[r.key as Discipline]?.levels[0].name ?? ""}`
            }
          >
            {r.label}
          </Term>
        ) : r.key === "humanity" ? (
          <Term k="humanity" title="Mänsklighet" text={HUMANITY_HELP}>
            {r.label}
          </Term>
        ) : r.key === "willpower" ? (
          <Term k="willpower" title="Vilja" text={WILLPOWER_HELP}>
            {r.label}
          </Term>
        ) : (
          <Term k={r.key}>{r.label}</Term>
        )}
      </span>
      <span className="mk-row" style={{ gap: 6 }}>
        <Pips value={r.value} max={Math.max(5, r.max > 5 ? r.max : 5)} label={r.label} />
        {r.key !== "humanity" && (
          <button
            className="btn btn-quiet xp-btn"
            disabled={!canRaise(r)}
            aria-label={`Höj ${r.label}`}
            title={
              canRaise(r)
                ? `${xpCost(r.kind, r.value)} erfarenhetspoäng`
                : r.value === 0
                  ? "Kräver en lärare i spelet"
                  : "Högsta värdet"
            }
            onClick={() => setBuying(r)}
          >
            +
          </button>
        )}
      </span>
    </div>
  );

  const attrRows = (g: keyof typeof ATTRIBUTE_GROUPS): Row[] =>
    ATTRIBUTE_GROUPS[g]
      .filter((a) => !(a === "appearance" && clan?.appearanceZero))
      .map((a) => ({
        group: "attributes",
        key: a,
        label: TRAIT_LABEL[a]!,
        value: sheet.attributes[a] ?? 1,
        kind: "attribute",
        max: props.maxTrait,
      }));
  const abilityRows = (g: keyof (typeof ERAS)["nutid"]["abilities"]): Row[] =>
    ERAS[era].abilities[g].map((a) => ({
      group: "abilities",
      key: a,
      label: abilityName(a, era),
      value: sheet.abilities[a] ?? 0,
      kind: "ability",
      max: props.maxTrait,
    }));
  const discRows: Row[] = Array.from(
    new Set([
      ...clanDisc,
      ...Object.keys(sheet.disciplines),
      ...[...teachers].filter((t) => t.startsWith("disciplines.")).map((t) => t.slice("disciplines.".length)),
    ]),
  ).map((d) => ({
    group: "disciplines",
    key: d,
    label: TRAIT_LABEL[d] ?? d,
    value: sheet.disciplines[d] ?? 0,
    kind: clanDisc.includes(d as never) ? "clanDiscipline" : "otherDiscipline",
    max: props.maxTrait,
  }));
  const virtueRows: Row[] = VIRTUES.map((v) => ({
    group: "virtues",
    key: v,
    label: TRAIT_LABEL[v]!,
    value: sheet.virtues[v] ?? 1,
    kind: "virtue",
    max: 5,
  }));

  return (
    <section>
      <div className="mk-row">
        {!props.mortal && <ClanMark clan={props.clan as Clan} />}
        <div>
          <div className="overline">Rollformulär</div>
          <h1 className="t-display-l" style={{ margin: 0 }}>
            {props.name}
          </h1>
        </div>
      </div>
      <Overtygelser client={props.client} characterId={props.characterId} />
      <p className="t-ui-body muted">
        {props.mortal ? (
          <Term
            title="Människa"
            text="Du lever. Hjärtat slår, du äter och du åldras. Det du blir vid middagen vet du inte än."
          >
            Människa
          </Term>
        ) : (
          <>
            {clan?.name} ·{" "}
            <Term k="generation" title="Generation">
              Generation {props.generation}
            </Term>
          </>
        )}{" "}
        ·{" "}
        <Term title="Natur" text={`Den du är innerst inne. ${ARCHETYPES[sheet.nature ?? ""] ?? ""}`}>
          {ARCHETYPE_LABEL[sheet.nature ?? ""] ?? sheet.nature}
        </Term>{" "}
        /{" "}
        <Term title="Fasad" text={`Den du visar utåt. ${ARCHETYPES[sheet.demeanor ?? ""] ?? ""}`}>
          {ARCHETYPE_LABEL[sheet.demeanor ?? ""] ?? sheet.demeanor}
        </Term>
      </p>
      <Meters sheet={sheet} bloodMax={props.bloodMax} mortal={props.mortal} />
      <Wounds
        client={props.client}
        characterId={props.characterId}
        sheet={sheet}
        onChanged={props.onChanged}
      />

      <div className="mk-row xp-bar">
        <span className="chip chip-brass">{sheet.xp_unspent} erfarenhetspoäng att spendera</span>
        <span className="t-ui-caption muted">
          Klicka + för att höja ett värde. Håll muspekaren över ett namn för att se vad det betyder. En
          förmåga eller disciplin du saknar helt behöver övas eller läras ut i spelet först.
        </span>
      </div>
      {buying && (
        <div
          className="mk-float"
          role="dialog"
          aria-label="Höj med erfarenhet"
          style={{ maxWidth: 420, margin: "12px 0" }}
        >
          <p className="t-prose" style={{ marginTop: 0 }}>
            Höj {buying.label} från {buying.value} till {buying.value + 1} för{" "}
            <b className="t-mono">{xpCost(buying.kind, buying.value)} erfarenhetspoäng</b>?
          </p>
          {error && (
            <p role="alert" className="t-blood">
              {error}
            </p>
          )}
          <div className="mk-row" style={{ justifyContent: "flex-end" }}>
            <button className="btn btn-quiet" onClick={() => setBuying(null)}>
              Avbryt
            </button>
            <button
              className="btn btn-primary"
              disabled={busy || sheet.xp_unspent < xpCost(buying.kind, buying.value)}
              onClick={() => buy(buying)}
            >
              Höj
            </button>
          </div>
        </div>
      )}

      <div className="group-grid" style={{ marginTop: 16 }}>
        {(Object.keys(ATTRIBUTE_GROUPS) as (keyof typeof ATTRIBUTE_GROUPS)[]).map((g) => (
          <div key={g} className="mk-card">
            <h2 className="t-ui-heading" style={{ margin: "0 0 4px" }}>
              {g === "physical" ? "Fysiska" : g === "social" ? "Sociala" : "Mentala"}
            </h2>
            {attrRows(g).map(line)}
          </div>
        ))}
        {(Object.keys(ERAS[era].abilities) as (keyof (typeof ERAS)["nutid"]["abilities"])[]).map((g) => (
          <div key={g} className="mk-card">
            <h2 className="t-ui-heading" style={{ margin: "0 0 4px" }}>
              {g === "talents" ? "Talanger" : g === "skills" ? "Färdigheter" : "Kunskaper"}
            </h2>
            {abilityRows(g).map(line)}
          </div>
        ))}
        {!props.mortal && (
          <div className="mk-card">
            <h2 className="t-ui-heading" style={{ margin: "0 0 4px" }}>
              Discipliner
            </h2>
            {props.disciplinesLocked ? (
              <p className="t-prose-small muted" style={{ margin: 0 }}>
                Något har vaknat i blodet, men ingen har sagt dig vad det är. Det kommer.
              </p>
            ) : (
              discRows.map(line)
            )}
          </div>
        )}
        <div className="mk-card">
          <h2 className="t-ui-heading" style={{ margin: "0 0 4px" }}>
            Dygder och mer
          </h2>
          {virtueRows.map(line)}
          {line({
            group: "humanity",
            key: "humanity",
            label: "Mänsklighet",
            value: sheet.humanity,
            kind: "humanityOrPath",
            max: 10,
          })}
          {line({
            group: "willpower",
            key: "willpower",
            label: "Vilja",
            value: sheet.willpower_perm,
            kind: "willpower",
            max: 10,
          })}
        </div>
        <div className="mk-card">
          <h2 className="t-ui-heading" style={{ margin: "0 0 4px" }}>
            Bakgrunder
          </h2>
          {Object.entries(sheet.backgrounds)
            .filter(([, v]) => v > 0)
            .map(([b, v]) => (
              <div key={b} className="dots-row">
                <span className="dots-label">
                  <Term k={b}>{TRAIT_LABEL[b] ?? b}</Term>
                </span>
                <Pips value={v} label={TRAIT_LABEL[b] ?? b} />
              </div>
            ))}
          <p className="t-ui-caption muted">
            Bakgrunder ändras genom händelser i spelet, inte med erfarenhet.
          </p>
        </div>
      </div>

      {props.ledger.length > 0 && (
        <div className="mk-card" style={{ marginTop: 16, maxWidth: 560 }}>
          <h2 className="t-ui-heading" style={{ margin: "0 0 8px" }}>
            Erfarenhet
          </h2>
          {chronicle && (
            <p className="t-ui-caption muted" style={{ margin: "0 0 8px" }}>
              I krönikan får du en poäng för varje huvudscen du spelar till slut och tre när en del är slut.
              Insikter, att stå emot när det kostar och att be om nåd för andra ger en poäng var, några gånger
              per del. Du lär dig nytt när du vilar mellan berättelserna, och det du saknar helt kräver en
              lärare i berättelsen.
            </p>
          )}
          {props.ledger.map((l, i) => (
            <div key={i} className="dots-row">
              <span className="t-ui-body">{l.type === "spend" ? l.note : l.note || l.type}</span>
              <span className={`t-mono ${l.amount > 0 ? "t-sage" : "muted"}`}>
                {l.amount > 0 ? "+" : ""}
                {l.amount}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
