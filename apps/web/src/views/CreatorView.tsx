import {
  abilityName,
  ARCHETYPE_LABEL,
  ARCHETYPES,
  ATTRIBUTE_GROUPS,
  BACKGROUNDS,
  CLANS,
  DEFAULT_CREATION_RULES,
  CONCEPTS,
  DISCIPLINE_HELP,
  disciplineLevelText,
  ERAS,
  type EraId,
  HUMANITY_HELP,
  humanityWord,
  MAX_FLAW_POINTS,
  MERITS,
  playableClans,
  quickstart,
  TRAIT_LABEL,
  validateCreation,
  VIRTUES,
  WILLPOWER_HELP,
  willpowerWord,
  type ClanId,
  type CreationDraft,
  type CreationReport,
} from "@maskeraden/rules-engine";
import { ClanMark, type Clan } from "@maskeraden/ui";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CLAN_START, PREMADE, type Gender } from "@maskeraden/rules-engine";
import { callFn } from "../lib/api.ts";
import { SasongNoll } from "./SasongNoll.tsx";
import { rpc } from "../lib/rpc.ts";
import { Term } from "../shell/Term.tsx";
import { GiovanniStart } from "./GiovanniStart.tsx";

const STEPS = [
  "Koncept och klan",
  "Grundegenskaper",
  "Förmågor",
  "Fördelar",
  "Persona",
  "Granskning",
] as const;
const GROUP_LABEL: Record<string, string> = {
  physical: "Fysiska",
  social: "Sociala",
  mental: "Mentala",
  talents: "Talanger",
  skills: "Färdigheter",
  knowledges: "Kunskaper",
};
const CONTENT_THEMES: [string, string][] = [
  ["compulsion", "Tvång och sinneskontroll"],
  ["blood_bond", "Blodsband"],
  ["body_horror", "Kroppsskräck"],
  ["torture", "Tortyr"],
];

/** Punkter som rad med knappar. Tangentbord: pil vänster och höger. */
export function Dots(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  /** Egenskapens nyckel. Ger förklaringen vid muspekaren. */
  k?: string;
  /** Förklaringen, om den inte kommer från nyckeln. */
  help?: ReactNode;
  extra?: ReactNode;
}) {
  const { value, min, max, onChange, label } = props;
  return (
    <div className="dots-row">
      <span className="dots-label">
        {props.k || props.help ? (
          <Term k={props.k} text={props.help} extra={props.extra}>
            {label}
          </Term>
        ) : (
          label
        )}
      </span>
      <span className="dots" role="group" aria-label={`${label}: ${value}`}>
        {Array.from({ length: 5 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className={`dot${n <= value ? " on" : ""}`}
            aria-label={`${label} ${n}`}
            aria-pressed={n <= value}
            disabled={props.disabled || n > max || (n < min && n > value)}
            onClick={() => onChange(n === value && n > min ? n - 1 : Math.max(min, n))}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") onChange(Math.min(max, value + 1));
              if (e.key === "ArrowLeft") onChange(Math.max(min, value - 1));
            }}
          />
        ))}
      </span>
    </div>
  );
}

function Budget({ used, budget, label }: { used: number; budget: number; label: string }) {
  const over = used > budget;
  return (
    <span className={`chip ${over ? "chip-amber" : used === budget ? "chip-brass" : ""}`}>
      {label} {used}/{budget}
      {over ? " · fria poäng" : ""}
    </span>
  );
}

/**
 * Epoken för en ny rollperson. Nya rollpersoner hamnar alltid i Vinterhamn än så länge; när spelaren kan välja
 * krönika (Karpaterna 1444) blir det den valda mallens epok.
 */
const CREATION_ERA: EraId = "nutid";
const GROUPS = ERAS[CREATION_ERA].abilities;

export function CreatorView({ client, onCreated }: { client: SupabaseClient; onCreated: () => void }) {
  const [step, setStep] = useState(0);
  const [concept, setConcept] = useState(CONCEPTS[0]!.id);
  const [draft, setDraft] = useState<CreationDraft>(() =>
    quickstart(CONCEPTS[0]!.id, "toreador", CREATION_ERA),
  );
  const [name, setName] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [appearance, setAppearance] = useState("");
  const [limits, setLimits] = useState<Record<string, string>>({});
  const [gender, setGender] = useState<Gender>("kvinna");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Giovannikrönikan, del I (G4): en egen ingång bredvid Säsong noll.
  const [giovanni, setGiovanni] = useState(false);
  const [zero, setZero] = useState(() => {
    try {
      return !!localStorage.getItem("sasong-noll");
    } catch {
      return false;
    }
  });
  // Klanerna som går att välja just nu. Säsong II öppnar Gangrel, Malkavian och Tremere en i taget.
  const [openClans, setOpenClans] = useState<string[] | null>(null);
  useEffect(() => {
    void rpc(client, "open_clans", {}).then(({ data }) => setOpenClans((data as string[] | null) ?? null));
  }, [client]);
  const report: CreationReport = useMemo(
    () =>
      validateCreation(draft, {
        ...DEFAULT_CREATION_RULES,
        openClans: openClans ?? undefined,
        era: CREATION_ERA,
      }),
    [draft, openClans],
  );
  const clan = CLANS[draft.clan];
  const maxTrait = report.derived.maxTrait;

  const set = (f: (d: CreationDraft) => void) =>
    setDraft((d) => {
      const n = structuredClone(d);
      f(n);
      return n;
    });

  const pickQuickstart = (c: string, k: ClanId) => {
    setConcept(c);
    setDraft(quickstart(c, k, CREATION_ERA));
  };

  async function create() {
    setBusy(true);
    setError(null);
    const r = await callFn<{ id: string }>(client, "characters", {
      draft,
      concept,
      persona: { name, shortDesc, appearance },
      contentLimits: limits,
      gender,
    });
    setBusy(false);
    if (r.ok) onCreated();
    else setError(r.error.issues?.map((i) => i.message).join(" ") || r.error.detail);
  }

  async function createPremade(clan: string) {
    setBusy(true);
    setError(null);
    const r = await callFn<{ id: string }>(client, "characters", {
      premade: clan,
      gender,
      contentLimits: limits,
    });
    setBusy(false);
    if (r.ok) onCreated();
    else setError(r.error.detail);
  }

  const personaReady = name.trim().length >= 2 && shortDesc.trim().length >= 3;

  if (giovanni)
    return (
      <main className="page">
        <GiovanniStart
          client={client}
          limits={limits}
          onCreated={onCreated}
          onCancel={() => setGiovanni(false)}
        />
      </main>
    );

  if (zero)
    return (
      <main className="page">
        <SasongNoll
          client={client}
          limits={limits}
          openClans={openClans}
          onCreated={onCreated}
          onCancel={() => setZero(false)}
        />
      </main>
    );

  return (
    <main className="page">
      <div className="overline">Rollskaparen</div>
      <h1 className="t-display-l" style={{ margin: "6px 0 4px" }}>
        {name.trim() || "Ny rollperson"}
      </h1>
      <ol className="steps" aria-label="Steg">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              className={`step${i === step ? " on" : ""}`}
              onClick={() => setStep(i)}
              aria-current={i === step}
            >
              {i + 1}. {s}
            </button>
          </li>
        ))}
      </ol>

      <div className="mk-row budget-bar" aria-live="polite">
        <span
          className={`chip ${report.freebies.spent > report.freebies.available ? "chip-blood" : "chip-brass"}`}
        >
          Fria poäng {report.freebies.spent}/{report.freebies.available}
        </span>
        <span className="chip">Generation {report.derived.generation}</span>
        <span className="chip">Mänsklighet {report.derived.humanity}</span>
        <span className="chip">Vilja {report.derived.willpower}</span>
        <span className="chip chip-blood">
          Blod {report.derived.bloodStart}/{report.derived.bloodMax}
        </span>
      </div>

      {step === 0 && (
        <section className="mk-col" style={{ gap: 24 }}>
          <article className="mk-card mk-col edge accent-brass" style={{ gap: 6 }} aria-labelledby="s0-kort">
            <div className="overline">Säsong noll</div>
            <h2 id="s0-kort" className="t-ui-heading" style={{ margin: 0 }}>
              Spela fram din roll
            </h2>
            <p className="t-prose-small" style={{ margin: 0, maxWidth: "65ch" }}>
              Vem du var som människa, vem som valde dig, och vad det första året som vampyr gjorde med dig.
              Dina val blir rollformuläret, det du tror på och skälet till att du nu går till hovet.
            </p>
            <div>
              <button className="btn btn-primary" onClick={() => setZero(true)}>
                Börja Säsong noll
              </button>
            </div>
          </article>
          <article className="mk-card mk-col" style={{ gap: 6 }} aria-labelledby="giovanni-kort">
            <div className="overline">Giovannikrönikan</div>
            <h2 id="giovanni-kort" className="t-ui-heading" style={{ margin: 0 }}>
              En inbjudan till middag, Karpaterna 1444
            </h2>
            <p className="t-prose-small" style={{ margin: 0, maxWidth: "65ch" }}>
              Första delen av en krönika i fyra delar. Du börjar som människa, i en egen krönika, långt från
              Vinterhamn.
            </p>
            <div>
              <button className="btn btn-quiet" onClick={() => setGiovanni(true)}>
                Öppna inbjudan
              </button>
            </div>
          </article>
          <Premades
            gender={gender}
            setGender={setGender}
            busy={busy}
            error={error}
            onPick={(c) => void createPremade(c)}
          />
          <div>
            <h2 className="t-ui-heading">Klan</h2>
            <div className="card-grid">
              {(openClans
                ? Object.values(CLANS).filter((c) => openClans.includes(c.id))
                : playableClans(1)
              ).map((c) => (
                <button
                  key={c.id}
                  className={`mk-card pick${draft.clan === c.id ? " on" : ""}`}
                  onClick={() => pickQuickstart(concept, c.id)}
                  aria-pressed={draft.clan === c.id}
                >
                  <span className="mk-row">
                    <ClanMark clan={c.id as Clan} />
                    <span className="t-title" style={{ fontSize: 22 }}>
                      {c.name}
                    </span>
                  </span>
                  <span className="t-ui-caption muted">
                    {c.disciplines.map((d) => TRAIT_LABEL[d]).join(", ")}
                  </span>
                  <span className="t-prose-small">{c.entry}</span>
                  <span className="t-ui-caption muted">Svaghet: {c.weakness}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="t-ui-heading">Koncept</h2>
            <p className="t-ui-caption muted">
              Ett koncept fyller i en färdig fördelning som du kan ändra i nästa steg.
            </p>
            <div className="card-grid">
              {CONCEPTS.map((c) => (
                <button
                  key={c.id}
                  className={`mk-card pick${concept === c.id ? " on" : ""}`}
                  onClick={() => pickQuickstart(c.id, draft.clan)}
                  aria-pressed={concept === c.id}
                >
                  <span className="t-title" style={{ fontSize: 20 }}>
                    {c.name}
                  </span>
                  <span className="t-prose-small">{c.pitch}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="group-grid">
          {(Object.keys(ATTRIBUTE_GROUPS) as (keyof typeof ATTRIBUTE_GROUPS)[]).map((g) => (
            <div key={g} className="mk-card">
              <div className="mk-row" style={{ justifyContent: "space-between" }}>
                <h2 className="t-ui-heading" style={{ margin: 0 }}>
                  {GROUP_LABEL[g]}
                </h2>
                <Budget label="" used={report.attributes[g].used} budget={report.attributes[g].budget} />
              </div>
              {ATTRIBUTE_GROUPS[g].map((a) => (
                <Dots
                  key={a}
                  label={TRAIT_LABEL[a]!}
                  k={a}
                  value={draft.attributes[a]}
                  min={a === "appearance" && clan.appearanceZero ? 0 : 1}
                  max={a === "appearance" && clan.appearanceZero ? 0 : maxTrait}
                  disabled={a === "appearance" && clan.appearanceZero}
                  onChange={(v) => set((d) => void (d.attributes[a] = v))}
                />
              ))}
            </div>
          ))}
          <p className="t-ui-caption muted span-all">
            7, 5 och 3 punkter fördelas på grupperna, utöver 1 i varje. Den bästa ordningen väljs åt dig. Fler
            punkter kostar 5 fria poäng styck. Håll muspekaren över ett namn för att se vad det betyder.
          </p>
        </section>
      )}

      {step === 2 && (
        <section className="group-grid">
          {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => (
            <div key={g} className="mk-card">
              <div className="mk-row" style={{ justifyContent: "space-between" }}>
                <h2 className="t-ui-heading" style={{ margin: 0 }}>
                  {GROUP_LABEL[g]}
                </h2>
                <Budget label="" used={report.abilities[g].used} budget={report.abilities[g].budget} />
              </div>
              {GROUPS[g].map((a) => (
                <Dots
                  key={a}
                  label={abilityName(a, CREATION_ERA)}
                  k={a}
                  value={draft.abilities[a] ?? 0}
                  min={0}
                  max={maxTrait}
                  onChange={(v) =>
                    set((d) => {
                      if (v === 0) delete d.abilities[a];
                      else d.abilities[a] = v;
                    })
                  }
                />
              ))}
            </div>
          ))}
          <p className="t-ui-caption muted span-all">
            13, 9 och 5 punkter. Högst 3 i en förmåga innan fria poäng. Varje extra punkt kostar 2 fria poäng.
          </p>
        </section>
      )}

      {step === 3 && (
        <section className="group-grid">
          <div className="mk-card">
            <div className="mk-row" style={{ justifyContent: "space-between" }}>
              <h2 className="t-ui-heading" style={{ margin: 0 }}>
                Discipliner
              </h2>
              <Budget label="" used={report.disciplines.used} budget={3} />
            </div>
            {clan.disciplines.map((d) => (
              <div key={d}>
                <Dots
                  label={TRAIT_LABEL[d]!}
                  help={DISCIPLINE_HELP[d].text}
                  extra={disciplineLevelText(d, 5)}
                  value={draft.disciplines[d] ?? 0}
                  min={0}
                  max={3}
                  onChange={(v) =>
                    set((x) => {
                      if (v === 0) delete x.disciplines[d];
                      else x.disciplines[d] = v;
                    })
                  }
                />
                <p className="t-ui-caption muted" style={{ margin: "0 0 8px", whiteSpace: "pre-line" }}>
                  {(draft.disciplines[d] ?? 0) > 0
                    ? disciplineLevelText(d, draft.disciplines[d] ?? 0)
                    : `${DISCIPLINE_HELP[d].text} Nivå 1 ger ${DISCIPLINE_HELP[d].levels[0].name.toLowerCase()}.`}
                </p>
              </div>
            ))}
          </div>
          <div className="mk-card">
            <div className="mk-row" style={{ justifyContent: "space-between" }}>
              <h2 className="t-ui-heading" style={{ margin: 0 }}>
                Bakgrunder
              </h2>
              <Budget label="" used={report.backgrounds.used} budget={5} />
            </div>
            {BACKGROUNDS.filter((b) => b !== "status").map((b) => (
              <Dots
                key={b}
                label={TRAIT_LABEL[b]!}
                k={b}
                value={draft.backgrounds[b] ?? 0}
                min={0}
                max={b === "generation" ? 2 : 5}
                onChange={(v) =>
                  set((x) => {
                    if (v === 0) delete x.backgrounds[b];
                    else x.backgrounds[b] = v;
                  })
                }
              />
            ))}
          </div>
          <div className="mk-card">
            <div className="mk-row" style={{ justifyContent: "space-between" }}>
              <h2 className="t-ui-heading" style={{ margin: 0 }}>
                Dygder
              </h2>
              <Budget label="" used={report.virtues.used} budget={7} />
            </div>
            {VIRTUES.map((v) => (
              <Dots
                key={v}
                label={TRAIT_LABEL[v]!}
                k={v}
                value={draft.virtues[v]}
                min={1}
                max={5}
                onChange={(n) =>
                  set((x) => {
                    x.virtues[v] = n;
                    delete x.humanity;
                    delete x.willpower;
                  })
                }
              />
            ))}
            <hr className="mk-rule" />
            {(
              [
                ["humanity", "Mänsklighet", draft.virtues.conscience + draft.virtues.self_control, 2],
                ["willpower", "Vilja", draft.virtues.courage, 1],
              ] as const
            ).map(([k, l, base, cost]) => (
              <div key={k} className="dots-row">
                <span className="dots-label">
                  <Term
                    title={l}
                    text={k === "humanity" ? HUMANITY_HELP : WILLPOWER_HELP}
                    extra={
                      k === "humanity"
                        ? `${report.derived.humanity}: ${humanityWord(report.derived.humanity).word}. Startvärdet är Samvete + Självbehärskning.`
                        : `${report.derived.willpower}: ${willpowerWord(report.derived.willpower)} Startvärdet är Mod.`
                    }
                  >
                    {l}
                  </Term>{" "}
                  <span className="muted t-ui-caption">
                    ({cost} fria poäng per punkt över {base})
                  </span>
                </span>
                <span className="mk-row" style={{ gap: 4 }}>
                  <button
                    className="btn btn-quiet"
                    aria-label={`Sänk ${l}`}
                    disabled={report.derived[k] <= base}
                    onClick={() => set((x) => void (x[k] = report.derived[k] - 1))}
                  >
                    −
                  </button>
                  <span className="t-mono" style={{ minWidth: 20, textAlign: "center" }}>
                    {report.derived[k]}
                  </span>
                  <button
                    className="btn btn-quiet"
                    aria-label={`Höj ${l}`}
                    disabled={report.derived[k] >= 10}
                    onClick={() => set((x) => void (x[k] = report.derived[k] + 1))}
                  >
                    +
                  </button>
                </span>
              </div>
            ))}
          </div>
          <div className="mk-card span-all">
            <h2 className="t-ui-heading" style={{ margin: 0 }}>
              Meriter och brister
            </h2>
            <p className="t-prose-small muted">
              Meriter kostar fria poäng. Brister ger fler, högst {MAX_FLAW_POINTS}. De flesta bedöms av
              spelledningen innan de gäller fullt ut; du får besked i inkorgen.
            </p>
            <div className="group-grid">
              {(["merit", "flaw"] as const).map((kind) => (
                <fieldset key={kind} className="mk-col" style={{ border: 0, padding: 0, gap: 4 }}>
                  <legend className="t-ui-label">{kind === "merit" ? "Meriter" : "Brister"}</legend>
                  {MERITS.filter((x) => x.kind === kind && !x.excludedClans?.includes(draft.clan)).map(
                    (x) => {
                      const list = kind === "merit" ? (draft.merits ?? []) : (draft.flaws ?? []);
                      const on = list.includes(x.id);
                      return (
                        <label key={x.id} className="mk-row" style={{ alignItems: "flex-start", gap: 8 }}>
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() =>
                              set((d) => {
                                const k = kind === "merit" ? "merits" : "flaws";
                                const cur = d[k] ?? [];
                                d[k] = on ? cur.filter((i) => i !== x.id) : [...cur, x.id];
                              })
                            }
                          />
                          <span>
                            <span className="t-ui-body">
                              {x.name} ({kind === "merit" ? `${x.points}` : `+${x.points}`})
                            </span>
                            <br />
                            <span className="t-ui-caption muted">{x.text}</span>
                          </span>
                        </label>
                      );
                    },
                  )}
                </fieldset>
              ))}
            </div>
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="mk-col" style={{ gap: 16, maxWidth: 640 }}>
          <label className="mk-col">
            <span className="t-ui-label">Namn</span>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </label>
          <label className="mk-col">
            <span className="t-ui-label">Kort beskrivning</span>
            <input
              className="field"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              maxLength={140}
              placeholder="en kvinna i grå kappa"
            />
            <span className="t-ui-caption muted">
              Så ser andra dig innan de vet ditt namn. Skriv med liten bokstav, som en del av en mening.
            </span>
          </label>
          <label className="mk-col">
            <span className="t-ui-label">Utseende</span>
            <textarea
              className="field"
              rows={4}
              value={appearance}
              onChange={(e) => setAppearance(e.target.value)}
              maxLength={1000}
            />
          </label>
          <div className="mk-row" style={{ gap: 16, flexWrap: "wrap" }}>
            {(["nature", "demeanor"] as const).map((k) => (
              <label key={k} className="mk-col" style={{ minWidth: 240 }}>
                <span className="t-ui-label">
                  {k === "nature" ? "Natur (vem du är)" : "Fasad (vem du visar)"}
                </span>
                <select
                  className="field"
                  value={draft[k]}
                  onChange={(e) => set((d) => void (d[k] = e.target.value))}
                >
                  {Object.keys(ARCHETYPES).map((a) => (
                    <option key={a} value={a}>
                      {ARCHETYPE_LABEL[a] ?? a}
                    </option>
                  ))}
                </select>
                <span className="t-ui-caption muted">{ARCHETYPES[draft[k]]}</span>
              </label>
            ))}
          </div>
          <fieldset className="mk-ooc" style={{ border: 0 }}>
            <legend className="t-ui-label">
              <span className="chip">OOC</span> Innehållsgränser
            </legend>
            {CONTENT_THEMES.map(([k, l]) => (
              <label key={k} className="mk-row" style={{ justifyContent: "space-between", padding: "4px 0" }}>
                <span>{l}</span>
                <select
                  className="field"
                  value={limits[k] ?? "fade"}
                  onChange={(e) => setLimits((x) => ({ ...x, [k]: e.target.value }))}
                >
                  <option value="ok">Ok</option>
                  <option value="fade">Tonas ned</option>
                  <option value="no">Inte alls</option>
                </select>
              </label>
            ))}
          </fieldset>
        </section>
      )}

      {step === 5 && (
        <section className="mk-col" style={{ gap: 16, maxWidth: 640 }}>
          <div className="mk-card">
            <div className="mk-row">
              <ClanMark clan={draft.clan as Clan} />
              <div>
                <div className="t-title">{name || "Namnlös"}</div>
                <div className="t-prose-small muted">{shortDesc || "Ingen beskrivning än"}</div>
              </div>
            </div>
            <p className="t-ui-body">
              {clan.name} · {ARCHETYPE_LABEL[draft.nature] ?? draft.nature} /{" "}
              {ARCHETYPE_LABEL[draft.demeanor] ?? draft.demeanor} · Generation {report.derived.generation}
            </p>
          </div>
          {report.issues.length > 0 || !personaReady ? (
            <div className="mk-card" style={{ borderColor: "var(--amber)" }}>
              <div className="overline">Kvar att göra</div>
              <ul>
                {!personaReady && <li>Ge rollpersonen ett namn och en kort beskrivning.</li>}
                {report.issues.map((i) => (
                  <li key={i.field + i.message}>{i.message}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="t-prose">
              Allt stämmer. När du skapar rollpersonen kommer hon till Vinterhamn i natt.
            </p>
          )}
          {error && (
            <p role="alert" className="t-blood">
              {error}
            </p>
          )}
          <div>
            <button
              className="btn btn-primary"
              disabled={busy || !report.valid || !personaReady}
              onClick={create}
            >
              {busy ? "Skapar…" : "Skapa rollperson"}
            </button>
          </div>
        </section>
      )}

      <div className="mk-row" style={{ marginTop: 32, justifyContent: "space-between", maxWidth: 960 }}>
        <button className="btn btn-quiet" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          Tillbaka
        </button>
        {step < STEPS.length - 1 && (
          <button className="btn" onClick={() => setStep((s) => s + 1)}>
            Nästa: {STEPS[step + 1]}
          </button>
        )}
      </div>
    </main>
  );
}

/**
 * De fyra färdiga rollpersonerna: Ventrue, Brujah, Toreador och Nosferatu, som kvinna eller man. Varje kort säger vem
 * hon var, vad som är lätt och svårt, vilka som redan känner henne och ett råd, som i Förvaltningen. Den färdiga har
 * ett försprång: människor som känner henne och saker hon vet.
 */
function Premades(props: {
  gender: Gender;
  setGender: (g: Gender) => void;
  busy: boolean;
  error: string | null;
  onPick: (clan: string) => void;
  /** Gäster väljer bara bland de färdiga; ingen egen rollperson. */
  guest?: boolean;
  /** Klanen som håller på att skapas, så att rätt knapp säger det. */
  picking?: string | null;
}) {
  return (
    <div className="mk-col premades" style={{ gap: 12 }}>
      <div className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 className="t-ui-heading" style={{ margin: 0 }}>
            {props.guest ? "Välj vem du spelar" : "Börja med en färdig rollperson"}
          </h2>
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            {props.guest
              ? "Fyra rollpersoner, en ur varje klan. Var och en har människor som redan känner henne eller honom, och saker hen redan vet."
              : "Den färdiga har ett försprång: människor som redan känner dig och saker du redan vet."}
          </p>
        </div>
        <div className="mk-row" role="radiogroup" aria-label="Kvinna eller man" style={{ gap: 6 }}>
          {(["kvinna", "man"] as const).map((g) => (
            <button
              key={g}
              type="button"
              role="radio"
              aria-checked={props.gender === g}
              className={`btn ${props.gender === g ? "" : "btn-quiet"}`}
              onClick={() => props.setGender(g)}
            >
              {g === "kvinna" ? "Kvinna" : "Man"}
            </button>
          ))}
        </div>
      </div>
      <div className="card-grid">
        {PREMADE.map((p) => {
          const start = CLAN_START[p.clan]!;
          return (
            <article key={p.clan} className="mk-card mk-col premade" style={{ gap: 6 }}>
              <span className="mk-row" style={{ gap: 8 }}>
                <ClanMark clan={p.clan as Clan} />
                <span>
                  <span className="t-title" style={{ fontSize: 20, display: "block" }}>
                    {p.name[props.gender]}
                  </span>
                  <span className="t-ui-caption muted">
                    {CLANS[p.clan]?.name} · {p.title}
                  </span>
                </span>
              </span>
              <span className="t-prose-small">{p.who}</span>
              <span className="t-ui-caption premade-plus">+ {p.plus}</span>
              <span className="t-ui-caption premade-minus">− {p.minus}</span>
              <span className="t-ui-caption muted">
                Känner dig: {start.knows.map((k) => NPC_NAMES[k.npc] ?? k.npc).join(", ")}
              </span>
              <span className="t-ui-caption">
                <b>Råd:</b> {start.advice}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={props.busy}
                aria-busy={props.picking === p.clan}
                onClick={() => props.onPick(p.clan)}
              >
                {props.picking === p.clan
                  ? "Staden byggs …"
                  : `Börja som ${p.name[props.gender].split(" ")[0]}`}
              </button>
            </article>
          );
        })}
      </div>
      {props.error && (
        <p className="t-blood" role="alert" style={{ margin: 0 }}>
          {props.error}
        </p>
      )}
      {!props.guest && (
        <h2 className="t-ui-heading" style={{ margin: "12px 0 0" }}>
          Eller skapa din egen
        </h2>
      )}
    </div>
  );
}

const NPC_NAMES: Record<string, string> = {
  "agnes-wrede": "Agnes Wrede",
  "carl-holm": "Carl Holm",
  ruth: "Ruth",
  nadja: "Nadja Ryd",
  viktor: "Viktor Ed",
  "bo-vik": "Bo Vik",
  "inez-sand": "Inez Sand",
  "alva-hed": "Alva Hed",
  "tove-svarte": "Tove Svarte",
};

/** Gästen får standardrollpersonen direkt. Spelservern väljer den; klienten ber bara om den. */
/**
 * Gästens början: en av de fyra färdiga rollpersonerna, en ur varje klan (Björn, 7 december). Gästen skapar ingen egen;
 * det kräver ett konto.
 */
export function GuestStart({
  client,
  onCreated,
}: {
  client: SupabaseClient;
  onCreated: (name: string) => void;
}) {
  const [gender, setGender] = useState<Gender>("kvinna");
  const [picking, setPicking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function pick(clan: string) {
    setPicking(clan);
    setError(null);
    const r = await callFn<{ id: string }>(client, "characters", { premade: clan, gender });
    setPicking(null);
    const p = PREMADE.find((x) => x.clan === clan);
    if (r.ok) onCreated(p ? p.name[gender] : "Din rollperson");
    else setError(r.error.detail);
  }
  return (
    <main className="page">
      <div className="overline">Vinterhamn</div>
      <h1 className="t-display-l">Vem vaknar i natt?</h1>
      <p className="t-prose muted">
        Du får en stad som är bara din. Som gäst spelar du en av de färdiga rollpersonerna; med ett eget konto
        kan du skapa en egen.
      </p>
      <Premades
        gender={gender}
        setGender={setGender}
        busy={picking !== null}
        error={error}
        onPick={(c) => void pick(c)}
        guest
        picking={picking}
      />
    </main>
  );
}
