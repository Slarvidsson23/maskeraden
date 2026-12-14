/**
 * Mellanspelet (G8). Mellan delarna i Giovannikrönikan går det år. Spelaren svarar på några frågor om vad åren gjorde
 * med rollen, fördelar fripoängen tiden gav och får flytta några punkter mellan förmågor och mellan bakgrunder. Samma
 * vy används för den som börjar del II med en ny rollperson: då väljer hon först klan, stånd och namn.
 *
 * Allt räknas med regelmotorn medan spelaren väljer, och samma regler prövas igen på spelservern.
 */
import {
  applyInterlude,
  ATTRIBUTES,
  BACKGROUNDS,
  CLANS,
  type ClanId,
  DEFAULT_CREATION_RULES,
  eraAbilities,
  type EraId,
  type Estate,
  FREEBIE_COST,
  type FreebiePurchase,
  grantPoints,
  type Interlude,
  interludeOptions,
  questionAsked,
  type PointMove,
  quickstart,
  type SheetPoints,
  TRAIT_LABEL,
  validateCreation,
  VIRTUES,
} from "@maskeraden/rules-engine";
import { NEW_IN_PART } from "@maskeraden/content";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useMemo, useState } from "react";
import { callFn } from "../lib/api.ts";
import { VemDuArCard } from "./VemDuAr.tsx";

const START_CONCEPT: Record<Estate, string> = {
  adel: "arvtagaren",
  borgare: "journalisten",
  prast: "lakarstudenten",
  bonde: "hamnarbetaren",
};

const ESTATE_LABEL: Record<Estate, string> = {
  adel: "Adel",
  borgare: "Borgare och köpmän",
  prast: "Präster och lärda",
  bonde: "Bönder, tjänstefolk och soldater",
};

type Mode =
  | { kind: "carry"; from: string; name: string; clan: ClanId; interlude: Interlude }
  | { kind: "new"; guest: boolean; part: number };

const label = (k: string) => TRAIT_LABEL[k] ?? k;
const ROMAN: Record<number, string> = { 1: "I", 2: "II", 3: "III", 4: "IV" };
const FROM_ERA: Record<number, string> = { 1: "1444", 2: "1666", 3: "1848", 4: "1929" };

/** Raderna i poängbutiken, med nyckel och grupp. */
function rows(
  clan: ClanId,
  sheet: SheetPoints,
  era: EraId,
): { kind: FreebiePurchase["kind"]; key?: string; group: string }[] {
  const abilities = eraAbilities(era);
  const disciplines = [
    ...new Set([
      ...CLANS[clan].disciplines,
      ...Object.keys(sheet.disciplines).filter((d) => sheet.disciplines[d]! > 0),
    ]),
  ];
  return [
    ...ATTRIBUTES.map((key) => ({ kind: "attribute" as const, key, group: "Egenskaper" })),
    ...abilities.map((key) => ({ kind: "ability" as const, key, group: "Förmågor" })),
    ...disciplines.map((key) => ({ kind: "discipline" as const, key, group: "Discipliner" })),
    ...BACKGROUNDS.filter((b) => b !== "generation").map((key) => ({
      kind: "background" as const,
      key,
      group: "Bakgrunder",
    })),
    ...VIRTUES.map((key) => ({ kind: "virtue" as const, key, group: "Dygder" })),
    { kind: "humanity" as const, group: "Mänsklighet och Vilja" },
    { kind: "willpower" as const, group: "Mänsklighet och Vilja" },
  ];
}

function valueOf(sheet: SheetPoints, kind: FreebiePurchase["kind"], key?: string): number {
  switch (kind) {
    case "attribute":
      return sheet.attributes[key!] ?? 0;
    case "ability":
      return sheet.abilities[key!] ?? 0;
    case "discipline":
      return sheet.disciplines[key!] ?? 0;
    case "background":
      return sheet.backgrounds[key!] ?? 0;
    case "virtue":
      return sheet.virtues[key!] ?? 0;
    case "humanity":
      return sheet.humanity;
    case "willpower":
      return sheet.willpower;
  }
}

export function Mellanspel(props: {
  client: SupabaseClient;
  mode: Mode;
  onDone: () => void;
  onCancel: () => void;
}) {
  const entry = props.mode.kind === "new" ? NEW_IN_PART[props.mode.part]! : null;
  const interlude = props.mode.kind === "carry" ? props.mode.interlude : entry!.interlude;
  const [legacy, setLegacy] = useState<string[] | null>(props.mode.kind === "new" ? [] : null);
  const [base, setBase] = useState<SheetPoints | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [purchases, setPurchases] = useState<FreebiePurchase[]>([]);
  const [moves, setMoves] = useState<PointMove[]>([]);
  const [step, setStep] = useState<"intro" | "fragor" | "poang" | "slut">("intro");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bara för en ny rollperson.
  const [clan, setClan] = useState<ClanId | null>(props.mode.kind === "carry" ? props.mode.clan : null);
  const [estate, setEstate] = useState<Estate>("borgare");
  const [gender, setGender] = useState<"kvinna" | "man">("kvinna");
  const [name, setName] = useState("");

  // Rollen som går vidare: hennes rollformulär och arv.
  const carryFrom = props.mode.kind === "carry" ? props.mode.from : null;
  useEffect(() => {
    if (!carryFrom) return;
    const from = carryFrom;
    void (async () => {
      const [{ data: s }, { data: l }] = await Promise.all([
        props.client
          .from("character_sheet")
          .select("attributes, abilities, disciplines, backgrounds, virtues, humanity, willpower_perm")
          .eq("character_id", from)
          .single(),
        props.client.rpc("my_legacy", { p_character: from }),
      ]);
      if (s)
        setBase({
          attributes: s.attributes ?? {},
          abilities: s.abilities ?? {},
          disciplines: s.disciplines ?? {},
          backgrounds: s.backgrounds ?? {},
          virtues: s.virtues ?? {},
          humanity: s.humanity,
          willpower: s.willpower_perm,
        });
      setLegacy((l as string[] | null) ?? []);
    })();
  }, [props.client, carryFrom]);

  // En ny rollperson: samma snabbstart som spelservern bygger, så att det spelaren ser stämmer.
  const fresh = useMemo(() => {
    if (props.mode.kind !== "new" || !clan) return null;
    const draft = quickstart(START_CONCEPT[estate], clan, interlude.era);
    const report = validateCreation(draft, {
      ...DEFAULT_CREATION_RULES,
      openClans: [clan],
      era: interlude.era,
    });
    const sheet: SheetPoints = {
      attributes: { ...draft.attributes },
      abilities: Object.fromEntries(Object.entries(draft.abilities).map(([k, v]) => [k, v ?? 0])),
      disciplines: Object.fromEntries(Object.entries(draft.disciplines).map(([k, v]) => [k, v ?? 0])),
      backgrounds: Object.fromEntries(Object.entries(draft.backgrounds).map(([k, v]) => [k, v ?? 0])),
      virtues: { ...draft.virtues },
      humanity: report.derived.humanity,
      willpower: report.derived.willpower,
    };
    return { sheet, leftover: Math.max(0, report.freebies.available - report.freebies.spent) };
  }, [props.mode.kind, clan, estate, interlude.era]);

  const start = props.mode.kind === "new" ? (fresh?.sheet ?? null) : base;
  const budget = interlude.freebies + (props.mode.kind === "new" ? (fresh?.leftover ?? 0) : 0);
  const rules = clan ? { freebies: budget, moveLimit: interlude.moveLimit, era: interlude.era, clan } : null;
  const chosen = useMemo(
    () =>
      interlude.questions.flatMap((q) => {
        const o = interludeOptions(q, legacy ?? []).find((x) => x.id === answers[q.id]);
        return o ? [o] : [];
      }),
    [interlude, legacy, answers],
  );
  const granted = useMemo(
    () =>
      start && rules
        ? grantPoints(
            start,
            chosen.flatMap((o) => o.grants ?? []),
            rules,
          )
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [start, chosen, clan, budget],
  );
  const result = useMemo(
    () => (granted && rules ? applyInterlude(granted, purchases, moves, rules) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [granted, purchases, moves, clan, budget],
  );

  function buy(kind: FreebiePurchase["kind"], key: string | undefined, delta: 1 | -1) {
    setPurchases((ps) => {
      const i = ps.findIndex((p) => p.kind === kind && p.key === key);
      const cur = i >= 0 ? ps[i]!.dots : 0;
      const next = cur + delta;
      const rest = ps.filter((_, j) => j !== i);
      return next > 0 ? [...rest, { kind, key, dots: next }] : rest;
    });
  }
  const bought = (kind: FreebiePurchase["kind"], key?: string) =>
    purchases.find((p) => p.kind === kind && p.key === key)?.dots ?? 0;

  async function submit() {
    setBusy(true);
    setError(null);
    const res =
      props.mode.kind === "carry"
        ? await callFn<{ id: string }>(props.client, "characters", {
            interlude: { from: props.mode.from, answers, purchases, moves },
          })
        : await callFn<{ id: string }>(props.client, "characters", {
            giovanni: { part: interlude.to, clan, name: name.trim(), estate, answers, purchases },
            gender,
          });
    setBusy(false);
    if (!res.ok) return setError(res.error.detail);
    props.onDone();
  }

  const q = interlude.questions.find((x) => questionAsked(x, legacy ?? []) && !answers[x.id]);
  const lastChosen = chosen.at(-1);
  const names = entry?.names[gender] ?? [];
  const readyToStart = props.mode.kind === "carry" || (clan && name.trim().length >= 2);

  return (
    <section className="mk-col" style={{ gap: 20, maxWidth: "70ch" }} aria-labelledby="mellanspel-rubrik">
      <div className="overline">
        {props.mode.kind === "new"
          ? `Giovannikrönikan · del ${ROMAN[interlude.to]}`
          : `Giovannikrönikan · mellan del ${ROMAN[interlude.from]} och del ${ROMAN[interlude.to]}`}
      </div>
      <h1 id="mellanspel-rubrik" className="t-display-l" style={{ margin: 0 }}>
        {interlude.title}
      </h1>

      {step === "intro" && (
        <div className="mk-col" style={{ gap: 14 }}>
          <p className="t-prose" style={{ margin: 0 }}>
            {interlude.intro}
          </p>
          {(() => {
            // Det rollen bär med sig från förra delen (granskningen: mellanspelen läste för få av hennes val).
            const minns = (interlude.recall ?? []).filter((r) => (legacy ?? []).includes(r.legacy));
            return minns.length > 0 ? (
              <aside className="lager-ruta lager-person" aria-label="Det du bär med dig">
                <div className="lager-rubrik">Det du bär med dig</div>
                {minns.map((r) => (
                  <p key={r.legacy} className="t-prose-small">
                    {r.text}
                  </p>
                ))}
              </aside>
            ) : null;
          })()}
          {carryFrom && (
            <VemDuArCard
              client={props.client}
              characterId={carryFrom}
              era={FROM_ERA[interlude.from]}
              heading={`Vem du var i del ${ROMAN[interlude.from]}`}
            />
          )}
          {props.mode.kind === "new" && (
            <div className="mk-col" style={{ gap: 14 }}>
              <fieldset className="mk-col" style={{ gap: 6, border: 0, padding: 0 }}>
                <legend className="t-ui-caption">Din klan</legend>
                {(entry?.clans ?? []).map((c) => (
                  <label key={c} className="mk-row" style={{ gap: 8, alignItems: "baseline" }}>
                    <input type="radio" name="klan" checked={clan === c} onChange={() => setClan(c)} />
                    <span>
                      <strong>{CLANS[c].name}.</strong>{" "}
                      <span className="t-ui-caption">{entry?.hints[c]}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <label className="mk-col" style={{ gap: 4 }}>
                <span className="t-ui-caption">Vem du var som människa</span>
                <select
                  className="input"
                  value={estate}
                  onChange={(e) => setEstate(e.target.value as Estate)}
                >
                  {(Object.keys(ESTATE_LABEL) as Estate[]).map((e) => (
                    <option key={e} value={e}>
                      {ESTATE_LABEL[e]}
                    </option>
                  ))}
                </select>
              </label>
              <fieldset className="mk-row" style={{ gap: 12, border: 0, padding: 0 }}>
                <legend className="t-ui-caption">Du är</legend>
                {(["kvinna", "man"] as const).map((g) => (
                  <label key={g} className="mk-row" style={{ gap: 4 }}>
                    <input
                      type="radio"
                      name="kon"
                      checked={gender === g}
                      onChange={() => {
                        setGender(g);
                        if (props.mode.kind === "new" && props.mode.guest) setName("");
                      }}
                    />
                    {g === "kvinna" ? "Kvinna" : "Man"}
                  </label>
                ))}
              </fieldset>
              {props.mode.guest ? (
                <fieldset className="mk-row" style={{ gap: 8, border: 0, padding: 0, flexWrap: "wrap" }}>
                  <legend className="t-ui-caption">Ditt namn</legend>
                  {names.map((n) => (
                    <label key={n} className="mk-row" style={{ gap: 4 }}>
                      <input type="radio" name="namn" checked={name === n} onChange={() => setName(n)} />
                      {n}
                    </label>
                  ))}
                </fieldset>
              ) : (
                <label className="mk-col" style={{ gap: 4 }}>
                  <span className="t-ui-caption">Ditt namn</span>
                  <input
                    className="input"
                    value={name}
                    maxLength={60}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
              )}
            </div>
          )}
          <div className="mk-row" style={{ gap: 12 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!readyToStart || legacy === null}
              onClick={() => setStep("fragor")}
            >
              Gå vidare
            </button>
            <button type="button" className="btn btn-quiet" onClick={props.onCancel}>
              Tillbaka till startsidan
            </button>
          </div>
        </div>
      )}

      {step === "fragor" && (
        <div className="mk-col" style={{ gap: 14 }}>
          {lastChosen && (
            <p className="t-prose-small" style={{ margin: 0, fontStyle: "italic" }}>
              {lastChosen.text}
            </p>
          )}
          {q ? (
            <div className="mk-card mk-col" style={{ gap: 8 }}>
              <h2 className="t-body" style={{ margin: 0 }}>
                {q.text}
              </h2>
              {(() => {
                const opts = interludeOptions(q, legacy ?? []);
                // Ett enda möjligt svar är en följd av det rollen redan har gjort, inte ett val (granskningen):
                // det står som berättelse, med en knapp för att gå vidare.
                if (opts.length === 1)
                  return (
                    <>
                      <p className="t-prose" style={{ margin: 0 }}>
                        {opts[0]!.label}
                      </p>
                      <p className="t-ui-caption muted" style={{ margin: 0 }}>
                        Så blev det, efter det du gjorde.
                      </p>
                      <button
                        type="button"
                        className="btn btn-quiet"
                        style={{ alignSelf: "flex-start" }}
                        onClick={() => setAnswers((a) => ({ ...a, [q.id]: opts[0]!.id }))}
                      >
                        Gå vidare
                      </button>
                    </>
                  );
                return opts.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    className="btn btn-quiet"
                    style={{ textAlign: "left" }}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}
                  >
                    {o.label}
                  </button>
                ));
              })()}
            </div>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setStep("poang")}>
              Fördela det åren gav
            </button>
          )}
          {Object.keys(answers).length > 0 && (
            <button type="button" className="btn btn-quiet" onClick={() => setAnswers({})}>
              Svara om från början
            </button>
          )}
        </div>
      )}

      {step === "poang" && result && granted && clan && (
        <div className="mk-col" style={{ gap: 14 }}>
          <p className="t-prose-small" style={{ margin: 0 }}>
            Du har {budget} fripoäng. En egenskap kostar {FREEBIE_COST.attribute} per punkt, en förmåga{" "}
            {FREEBIE_COST.ability}, en disciplin {FREEBIE_COST.discipline}, en bakgrund{" "}
            {FREEBIE_COST.background}, en dygd {FREEBIE_COST.virtue}, Mänsklighet {FREEBIE_COST.humanity} och
            Vilja {FREEBIE_COST.willpower}. Egenskaper, förmågor, discipliner, bakgrunder och dygder får inte
            bli högre än 5; Mänsklighet och Vilja får nå 10. Det du inte använder sparas inte.
          </p>
          <div className="t-body" aria-live="polite">
            Kvar: <strong>{budget - result.spent}</strong> av {budget}
          </div>
          {[...new Set(rows(clan, granted, interlude.era).map((r) => r.group))].map((g) => (
            <fieldset key={g} className="mk-col" style={{ gap: 2, border: 0, padding: 0 }}>
              <legend className="overline">{g}</legend>
              {rows(clan, granted, interlude.era)
                .filter((r) => r.group === g)
                .map((r) => {
                  const now = valueOf(result.sheet, r.kind, r.key);
                  const name = r.key ? label(r.key) : r.kind === "humanity" ? "Mänsklighet" : "Vilja";
                  const mine = bought(r.kind, r.key);
                  return (
                    <div
                      key={`${r.kind}.${r.key ?? ""}`}
                      className="mk-row"
                      style={{ gap: 8, alignItems: "center" }}
                    >
                      <span style={{ flex: 1 }}>
                        {name} <span className="t-ui-caption">{now}</span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-quiet"
                        aria-label={`Sänk ${name}`}
                        disabled={mine === 0}
                        onClick={() => buy(r.kind, r.key, -1)}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        className="btn btn-quiet"
                        aria-label={`Höj ${name}`}
                        disabled={
                          budget - result.spent < FREEBIE_COST[r.kind] ||
                          now >= (r.kind === "humanity" || r.kind === "willpower" ? 10 : 5)
                        }
                        onClick={() => buy(r.kind, r.key, 1)}
                      >
                        +
                      </button>
                    </div>
                  );
                })}
            </fieldset>
          ))}
          {interlude.moveLimit > 0 && (
            <MoveEditor
              sheet={granted}
              moves={moves}
              limit={interlude.moveLimit}
              era={interlude.era}
              onChange={setMoves}
            />
          )}
          {result.issues.length > 0 && (
            <p className="t-ui-caption" role="alert" style={{ margin: 0 }}>
              {result.issues.join(" ")}
            </p>
          )}
          <div className="mk-row" style={{ gap: 12 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!result.ok}
              onClick={() => setStep("slut")}
            >
              Klart
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setStep("fragor")}>
              Tillbaka till frågorna
            </button>
          </div>
        </div>
      )}

      {step === "slut" && (
        <div className="mk-col" style={{ gap: 14 }}>
          <p className="t-prose" style={{ margin: 0 }}>
            {interlude.outro}
          </p>
          {props.mode.kind === "carry" && (
            <p className="t-ui-caption" style={{ margin: 0 }}>
              {props.mode.name} lämnar del {ROMAN[interlude.from]} bakom sig. Den gamla spelomgången avslutas,
              och det hon gjorde följer med som arv.
            </p>
          )}
          {error && (
            <p className="t-ui-caption" role="alert" style={{ margin: 0 }}>
              {error}
            </p>
          )}
          <div className="mk-row" style={{ gap: 12 }}>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void submit()}>
              {interlude.to === 2 ? "Res till Rom" : interlude.to === 4 ? "Res till Boston" : "Res"}
            </button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => setStep("poang")}>
              Ändra poängen
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/** Flytta punkter mellan förmågor eller mellan bakgrunder, högst så många som åren tillåter. */
function MoveEditor(props: {
  sheet: SheetPoints;
  moves: PointMove[];
  limit: number;
  era: EraId;
  onChange: (m: PointMove[]) => void;
}) {
  const [kind, setKind] = useState<"ability" | "background">("ability");
  const own = Object.entries(kind === "ability" ? props.sheet.abilities : props.sheet.backgrounds)
    .filter(([, v]) => v > 0)
    .map(([k]) => k);
  const targets =
    kind === "ability" ? eraAbilities(props.era) : BACKGROUNDS.filter((b) => b !== "generation");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const used = props.moves.reduce((a, m) => a + m.dots, 0);
  return (
    <fieldset className="mk-col" style={{ gap: 6, border: 0, padding: 0 }}>
      <legend className="overline">Flytta punkter</legend>
      <p className="t-ui-caption" style={{ margin: 0 }}>
        Åren har gjort dig bättre på något och sämre på annat. Du får flytta {props.limit} punkter, en i
        taget, mellan förmågor eller mellan bakgrunder. Flyttade: {used}.
      </p>
      <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
        <select
          className="input"
          aria-label="Vad som flyttas"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as "ability" | "background");
            setFrom("");
            setTo("");
          }}
        >
          <option value="ability">Förmågor</option>
          <option value="background">Bakgrunder</option>
        </select>
        <select className="input" aria-label="Från" value={from} onChange={(e) => setFrom(e.target.value)}>
          <option value="">Från …</option>
          {own.map((k) => (
            <option key={k} value={k}>
              {label(k)}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Till" value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">Till …</option>
          {targets
            .filter((k) => k !== from)
            .map((k) => (
              <option key={k} value={k}>
                {label(k)}
              </option>
            ))}
        </select>
        <button
          type="button"
          className="btn btn-quiet"
          disabled={!from || !to || used >= props.limit}
          onClick={() => props.onChange([...props.moves, { kind, from, to, dots: 1 }])}
        >
          Flytta en punkt
        </button>
      </div>
      {props.moves.length > 0 && (
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {props.moves.map((m, i) => (
            <li key={i} className="t-ui-caption">
              {label(m.from)} → {label(m.to)}{" "}
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => props.onChange(props.moves.filter((_, j) => j !== i))}
              >
                Ångra
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
