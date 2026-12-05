import {
  ABILITY_GROUPS,
  ARCHETYPES,
  ATTRIBUTE_GROUPS,
  CLANS,
  TRAIT_LABEL,
  VIRTUES,
  xpCost,
  type ClanId,
  type TraitKind,
} from "@maskeraden/rules-engine";
import { ClanMark, Icon, type Clan } from "@maskeraden/ui";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { FullSheet } from "../lib/game.ts";

function Pips({ value, max = 5, label }: { value: number; max?: number; label: string }) {
  return (
    <span className="dots" role="img" aria-label={`${label}: ${value}`}>
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={`dot static${i < value ? " on" : ""}`} />
      ))}
    </span>
  );
}

/** Blod som flaskor, Vilja som stenar, Humanity som ett ljus (designsystemets Mätare). */
export function Meters(props: { sheet: FullSheet; bloodMax: number }) {
  const { sheet, bloodMax } = props;
  return (
    <div className="meters">
      <div className="mk-card">
        <div className="meter-lab">
          Blodpool <b className="t-mono">{`${sheet.blood_cur}/${bloodMax}`}</b>
        </div>
        <div className="vials" role="img" aria-label={`Blod ${sheet.blood_cur} av ${bloodMax}`}>
          {Array.from({ length: bloodMax }, (_, i) => (
            <i key={i} className={i < sheet.blood_cur ? "f" : ""} />
          ))}
        </div>
      </div>
      <div className="mk-card">
        <div className="meter-lab">
          Vilja <b className="t-mono">{`${sheet.willpower_cur}/${sheet.willpower_perm}`}</b>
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
          Humanity <b className="t-mono">{sheet.humanity}</b>
        </div>
        <div className="candle" role="img" aria-label={`Humanity ${sheet.humanity}`}>
          <div className="c" style={{ height: 8 + sheet.humanity * 4 }} />
          <Icon name="humanity" />
        </div>
      </div>
    </div>
  );
}

type Row = { group: string; key: string; label: string; value: number; kind: TraitKind; max: number };

/** Rollbladet: egenskaper, mätare och XP. Bara rollpersonens ägare ser det. */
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
}) {
  const { sheet } = props;
  const [buying, setBuying] = useState<Row | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!sheet) return <p className="muted">Hämtar rollbladet…</p>;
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

  const canRaise = (r: Row) =>
    r.value < r.max && (r.value > 0 || (r.kind !== "ability" && !r.kind.endsWith("Discipline")));

  const line = (r: Row) => (
    <div key={r.group + r.key} className="dots-row">
      <span className="dots-label">{r.label}</span>
      <span className="mk-row" style={{ gap: 6 }}>
        <Pips value={r.value} max={Math.max(5, r.max > 5 ? r.max : 5)} label={r.label} />
        <button
          className="btn btn-quiet xp-btn"
          disabled={!canRaise(r)}
          aria-label={`Höj ${r.label}`}
          title={
            canRaise(r)
              ? `${xpCost(r.kind, r.value)} XP`
              : r.value === 0
                ? "Kräver en lärare i spelet"
                : "Högsta värdet"
          }
          onClick={() => setBuying(r)}
        >
          +
        </button>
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
  const abilityRows = (g: keyof typeof ABILITY_GROUPS): Row[] =>
    ABILITY_GROUPS[g].map((a) => ({
      group: "abilities",
      key: a,
      label: TRAIT_LABEL[a]!,
      value: sheet.abilities[a] ?? 0,
      kind: "ability",
      max: props.maxTrait,
    }));
  const discRows: Row[] = Array.from(new Set([...clanDisc, ...Object.keys(sheet.disciplines)])).map((d) => ({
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
        <ClanMark clan={props.clan as Clan} />
        <div>
          <div className="overline">Rollblad</div>
          <h1 className="t-display-l" style={{ margin: 0 }}>
            {props.name}
          </h1>
        </div>
      </div>
      <p className="t-ui-body muted">
        {clan?.name} · Generation {props.generation} · {sheet.nature} / {sheet.demeanor}
        {sheet.nature && ARCHETYPES[sheet.nature] ? ` · ${ARCHETYPES[sheet.nature]}` : ""}
      </p>
      <Meters sheet={sheet} bloodMax={props.bloodMax} />

      <div className="mk-row xp-bar">
        <span className="chip chip-brass">{sheet.xp_unspent} XP att spendera</span>
        <span className="t-ui-caption muted">
          Klicka + för att höja ett värde. En ny Ability eller Discipline kräver en lärare i spelet.
        </span>
      </div>
      {buying && (
        <div
          className="mk-float"
          role="dialog"
          aria-label="Höj med XP"
          style={{ maxWidth: 420, margin: "12px 0" }}
        >
          <p className="t-prose" style={{ marginTop: 0 }}>
            Höj {buying.label} från {buying.value} till {buying.value + 1} för{" "}
            <b className="t-mono">{xpCost(buying.kind, buying.value)} XP</b>?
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
              {g === "physical" ? "Physical" : g === "social" ? "Social" : "Mental"}
            </h2>
            {attrRows(g).map(line)}
          </div>
        ))}
        {(Object.keys(ABILITY_GROUPS) as (keyof typeof ABILITY_GROUPS)[]).map((g) => (
          <div key={g} className="mk-card">
            <h2 className="t-ui-heading" style={{ margin: "0 0 4px" }}>
              {g === "talents" ? "Talents" : g === "skills" ? "Skills" : "Knowledges"}
            </h2>
            {abilityRows(g).map(line)}
          </div>
        ))}
        <div className="mk-card">
          <h2 className="t-ui-heading" style={{ margin: "0 0 4px" }}>
            Disciplines
          </h2>
          {discRows.map(line)}
        </div>
        <div className="mk-card">
          <h2 className="t-ui-heading" style={{ margin: "0 0 4px" }}>
            Virtues och mer
          </h2>
          {virtueRows.map(line)}
          {line({
            group: "humanity",
            key: "humanity",
            label: "Humanity",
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
            Backgrounds
          </h2>
          {Object.entries(sheet.backgrounds)
            .filter(([, v]) => v > 0)
            .map(([b, v]) => (
              <div key={b} className="dots-row">
                <span className="dots-label">{TRAIT_LABEL[b] ?? b}</span>
                <Pips value={v} label={TRAIT_LABEL[b] ?? b} />
              </div>
            ))}
          <p className="t-ui-caption muted">Backgrounds ändras genom händelser i spelet, inte med XP.</p>
        </div>
      </div>

      {props.ledger.length > 0 && (
        <div className="mk-card" style={{ marginTop: 16, maxWidth: 560 }}>
          <h2 className="t-ui-heading" style={{ margin: "0 0 8px" }}>
            XP
          </h2>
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
