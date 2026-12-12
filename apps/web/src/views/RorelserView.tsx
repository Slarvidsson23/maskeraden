import type { ReactNode } from "react";
import {
  BUSINESSES,
  businessBySlug,
  staffOf,
  temperamentOf,
  type Business,
} from "@maskeraden/content/verksamheter";
import {
  ASSETS,
  businessPrice,
  businessYield,
  capitalCap,
  EXTRACTION,
  EXTRACTION_LEVELS,
  fearFrom,
  KNOWS_LABEL,
  OWNER_ACTS,
  ownerLine,
  STANCE_DOES,
  STANCE_LABEL,
  stanceOf,
  staffLine,
  TEMPERAMENT_LABEL,
  type Knows,
  type OwnerAct,
  type PersonState,
  inChain,
  KNOWLEDGE,
  RESOURCES_INCOME,
  SPHERE_LABEL,
  type ExtractionLevel,
} from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { Icon, Tag } from "@maskeraden/ui";
import { CLAN_NAME, clanTone } from "../lib/taggar.ts";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";
import { AttackForm, CareAndDefense, EmpirePanel, type Empire } from "./Uppmarksamhet.tsx";

/** En rad ur business_list: det rollen själv vet. Ägaren syns bara för ägaren. */
interface Row {
  slug: string;
  name: string;
  area: string;
  level: number;
  mine: boolean;
  extraction?: ExtractionLevel;
  visibility?: number;
  loyalty?: number;
  extraction_chapters?: number;
  persona?: string;
  clan_fit?: boolean;
  keeper_trust?: number;
  keeper_threat?: number;
  keeper_knows?: Knows;
  keeper_talked_today?: boolean;
  keeper_raised?: boolean;
  staff_turnover?: number;
  knowledge?: 1 | 2 | 3 | null;
  suspect?: string | null;
  source?: string | null;
  /** Var rollen såg verksamheten, om hon har sett den. */
  seen?: string | null;
}

const AREA_NAMES: Record<string, string> = {
  kajerna: "Kajerna",
  farjelaget: "Färjeläget",
  soderport: "Söderport",
  centralstationen: "Centralstationen",
  "gamla-stan": "Gamla stan",
};
const AREA_ORDER = Object.keys(AREA_NAMES);

const VISIBILITY = [
  "Ingen pratar.",
  "Någon har märkt något.",
  "Folk undrar.",
  "Det pratas. Nästa natt blir det ett rykte.",
  "Det pratas mycket.",
  "Ditt namn nämns.",
];
const LOYALTY = [
  "Har slutat bry sig.",
  "Tvekar.",
  "Gör sitt jobb.",
  "Lojal.",
  "Ställer upp.",
  "Går genom eld för dig.",
];

const k = (cents: number) => (cents / 100).toLocaleString("sv-SE", { maximumFractionDigits: 1 });
const SPHERE_NAMES: Record<string, string> = {
  politik: "politik",
  rattsvasende: "rättsväsende",
  media: "media",
  finans: "finans",
  industri: "industri",
  halsa: "hälsa",
  akademi: "akademi",
  gatan: "gatan",
};

function yieldLine(
  b: Business,
  extraction: ExtractionLevel,
  clanFit: boolean,
  loyalty: number,
  level: number = b.level,
) {
  const y = businessYield(b.kind, level, extraction, clanFit, loyalty);
  const parts = [
    y.capital ? `${k(y.capital)} K kapital` : null,
    y.influence && y.sphere ? `${k(y.influence)} inflytande i ${SPHERE_NAMES[y.sphere] ?? y.sphere}` : null,
    y.intel ? `${k(y.intel)} underrättelser` : null,
    b.blood ? `${b.blood} blodpåsar` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "Inget som går att räkna. Värdet är resursen.";
}

/** Taggarna: vad verksamheten är, vilka klaner den passar, vad den ger och vad du vet. */
function BusinessTags(props: { b: Business; row: Row }) {
  const { b, row } = props;
  return (
    <div className="tags">
      {row.mine && (
        <Tag tone="brass" icon="key">
          Din
        </Tag>
      )}
      <Tag tone="sage" icon="business">
        {ASSETS[b.kind].name}
      </Tag>
      {b.blood ? (
        <Tag tone="blood" icon="blood">
          Blod
        </Tag>
      ) : null}
      {b.hunt ? (
        <Tag tone="blood" icon="hunt">
          Jakt
        </Tag>
      ) : null}
      {ASSETS[b.kind].sphere && (
        <Tag tone="frost" icon="seal">
          {SPHERE_NAMES[ASSETS[b.kind].sphere!] ?? ASSETS[b.kind].sphere}
        </Tag>
      )}
      {b.clans.map((c) => (
        <Tag
          key={c}
          tone={clanTone(c)}
          title={`Passar ${CLAN_NAME[c] ?? c}: ägs den av någon av klanen ger den som om den vore en nivå högre.`}
        >
          Passar {CLAN_NAME[c] ?? c}
        </Tag>
      ))}
      {!row.mine && row.knowledge ? (
        <Tag tone="amber" icon="eye">
          {KNOWLEDGE[row.knowledge]}
        </Tag>
      ) : null}
    </div>
  );
}

/** Det staden ser av en verksamhet: utseende, historia och människan som driver den. */
function Catalog(props: { b: Business }) {
  const { b } = props;
  return (
    <>
      <p className="t-prose-small" style={{ margin: 0 }}>
        {b.look} {b.history}
      </p>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        <span className="t-ui-body">{b.keeper.name}.</span> {b.keeper.text} Staden tror att{" "}
        {b.facade.toLowerCase()} äger den.
      </p>
      {b.clans.length > 0 && (
        <p className="t-ui-caption muted" style={{ margin: 0 }}>
          Passar {b.clans.map((c) => CLAN_NAME[c] ?? c).join(" och ")}: en ägare av{" "}
          {b.clans.length > 1 ? "de klanerna" : "klanen"} får avkastning som om den vore en nivå högre.
        </p>
      )}
    </>
  );
}

const KEEPER_ACTS: readonly OwnerAct[] = ["tala", "hoj-lonen", "ge-sig-till-kanna", "be-om-tjanst", "hota"];

/**
 * Föreståndaren som människa: vad hen säger om dig, var hen står och vad du kan göra med hen. Folk-biblioteket
 * räknar; spelservern sparar.
 */
function Keeper(props: {
  client: SupabaseClient;
  characterId: string;
  row: Row;
  b: Business;
  onChanged: () => void;
}) {
  const { row, b } = props;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const person: PersonState = {
    kind: "forestandare",
    temperament: temperamentOf(row.slug),
    loyalty: row.loyalty ?? 3,
    fear: Math.min(5, fearFrom(row.extraction ?? "normalt", 0) + (row.keeper_threat ?? 0)),
    trust: row.keeper_trust ?? 1,
    knows: row.keeper_knows ?? "vet-inte",
  };
  const stance = stanceOf(person);
  const staff = staffOf(row.slug, row.staff_turnover ?? 0);
  const act = async (a: OwnerAct) => {
    setBusy(true);
    setNote(null);
    const r = await callFn<{ refused?: string }>(
      props.client,
      "economy/business/keeper",
      { slug: row.slug, act: a },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setNote(r.error.detail);
    setNote(r.data.refused ?? null);
    props.onChanged();
  };
  const blocked = (a: OwnerAct) =>
    (a === "tala" && row.keeper_talked_today) ||
    (a === "hoj-lonen" && row.keeper_raised) ||
    (a === "ge-sig-till-kanna" && person.knows === "vet");
  return (
    <section className="mk-col" style={{ gap: 6 }} aria-label={`${b.keeper.name} om dig`}>
      <p className="t-prose-small" style={{ margin: 0 }}>
        {ownerLine(b.keeper.name, person)}
      </p>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        {TEMPERAMENT_LABEL[person.temperament]} · {STANCE_LABEL[stance]} · {KNOWS_LABEL[person.knows]}.{" "}
        {STANCE_DOES[stance]}
      </p>
      {staff && (
        <p className="t-prose-small" style={{ margin: 0 }}>
          <span className="t-ui-label">
            {staff.name}, {staff.role}:
          </span>{" "}
          {staffLine(staff.name, b.keeper.name, person, row.extraction ?? "normalt")}
        </p>
      )}
      <div className="mk-row" style={{ gap: 6, flexWrap: "wrap" }}>
        {KEEPER_ACTS.map((a) => (
          <button
            key={a}
            type="button"
            className="btn btn-quiet"
            disabled={busy || blocked(a)}
            onClick={() => void act(a)}
            title={OWNER_ACTS[a].cost}
          >
            {OWNER_ACTS[a].label}
          </button>
        ))}
      </div>
      {note && (
        <p className="t-ui-caption" role="status" style={{ margin: 0 }}>
          {note}
        </p>
      )}
    </section>
  );
}

function MyBusiness(props: {
  client: SupabaseClient;
  characterId: string;
  row: Row;
  chained: boolean;
  empire: Empire | null;
  onChanged: () => void;
}) {
  const { row } = props;
  const b = businessBySlug(row.slug);
  const [level, setLevel] = useState<ExtractionLevel>(row.extraction ?? "normalt");
  const [boast, setBoast] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setLevel(row.extraction ?? "normalt"), [row.extraction]);
  if (!b) return null;

  const saveExtraction = async () => {
    setBusy(true);
    setError(null);
    setNote(null);
    const r = await callFn<{ conscience: "held" | "lost" | "broken" | null }>(
      props.client,
      "economy/business/extraction",
      { slug: row.slug, level },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setError(r.error.detail);
    const c = r.data.conscience;
    setNote(
      c === "held"
        ? "Ditt samvete höll. Du vet vad du gör mot dem, och du är fortfarande du."
        : c === "lost"
          ? "Något i dig ger efter. Det blev lättare än det borde ha varit. Mänskligheten sjunker."
          : c === "broken"
            ? "Du kände ingenting alls. Mänskligheten sjunker, och samvetet med den."
            : "Uttaget är ändrat. Det märks vid kapitelskiftet.",
    );
    props.onChanged();
  };

  const sayIt = async () => {
    setBusy(true);
    setError(null);
    setNote(null);
    const r = await callFn<{ knew: number; heard: number }>(
      props.client,
      "economy/business/boast",
      { slug: row.slug, text: boast.trim() },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setError(r.error.detail);
    setBoast("");
    const n = r.data.knew + r.data.heard;
    setNote(
      n === 0
        ? "Du sa det, men ingen annan var där för att höra det."
        : `Nu vet ${n === 1 ? "en till" : `${n} till`} att ${b.name} är din. Det pratas mer om den.`,
    );
    props.onChanged();
  };

  const huntHere = async () => {
    setBusy(true);
    setError(null);
    setNote(null);
    const r = await callFn<{ blood: number }>(
      props.client,
      "economy/business/hunt",
      { slug: row.slug },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setError(r.error.detail);
    setNote(
      `Du tog det du behövde bland människorna där: ${r.data.blood} blod. Någon kommer att minnas en blek gäst.`,
    );
    props.onChanged();
  };

  const sin = EXTRACTION[level].sin;
  return (
    <article
      className="mk-card mk-col edge accent-brass"
      style={{ gap: 8 }}
      aria-labelledby={`b-${row.slug}`}
    >
      <BusinessTags b={b} row={row} />
      <div className="overline">
        {AREA_NAMES[row.area] ?? row.area} · {ASSETS[b.kind].name} · nivå {row.level}
        {row.clan_fit ? " · passar din klan" : ""}
      </div>
      <h3 id={`b-${row.slug}`} className="t-title" style={{ fontSize: 20, margin: 0 }}>
        {row.name}
      </h3>
      <Catalog b={b} />
      <dl className="mk-col" style={{ gap: 2, margin: 0 }}>
        <div className="t-ui-caption">
          <dt style={{ display: "inline" }} className="t-ui-label">
            Resurs:{" "}
          </dt>
          <dd style={{ display: "inline", margin: 0 }}>
            {b.resource.name}. {b.resource.text}
          </dd>
        </div>
        <div className="t-ui-caption">
          <dt style={{ display: "inline" }} className="t-ui-label">
            Synlighet:{" "}
          </dt>
          <dd style={{ display: "inline", margin: 0 }}>{VISIBILITY[row.visibility ?? 0]}</dd>
        </div>
        <div className="t-ui-caption">
          <dt style={{ display: "inline" }} className="t-ui-label">
            {b.keeper.name}:{" "}
          </dt>
          <dd style={{ display: "inline", margin: 0 }}>{LOYALTY[row.loyalty ?? 3]}</dd>
        </div>
        <div className="t-ui-caption">
          <dt style={{ display: "inline" }} className="t-ui-label">
            Det mänskliga:{" "}
          </dt>
          <dd style={{ display: "inline", margin: 0 }}>{b.question}</dd>
        </div>
      </dl>

      <Keeper
        client={props.client}
        characterId={props.characterId}
        row={row}
        b={b}
        onChanged={props.onChanged}
      />

      <fieldset className="mk-col" style={{ border: 0, padding: 0, gap: 4 }}>
        <legend className="t-ui-label">Hur hårt du tar ut</legend>
        {EXTRACTION_LEVELS.map((id) => (
          <label key={id} className="mk-row" style={{ gap: 6, alignItems: "baseline" }}>
            <input
              type="radio"
              name={`uttag-${row.slug}`}
              checked={level === id}
              onChange={() => setLevel(id)}
            />
            <span>
              <span className="t-ui-body">{EXTRACTION[id].label}.</span>{" "}
              <span className="t-ui-caption muted">{EXTRACTION[id].text}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p className="t-ui-caption" style={{ margin: 0 }}>
        Varje kapitel:{" "}
        {yieldLine(b, level, !!row.clan_fit, row.loyalty ?? 3, row.level + (props.chained ? 1 : 0))}
        {props.chained ? " (med kedjan)" : ""}.
        {row.extraction === "utsugning" && (row.extraction_chapters ?? 0) >= 1
          ? " Ett kapitel till av utsugning, och något går sönder."
          : ""}
      </p>
      {sin && level !== row.extraction && (
        <p className="t-ui-caption" role="note" style={{ margin: 0, color: "var(--blood-text)" }}>
          {sin.act}. Det här kan kosta dig mänsklighet.
        </p>
      )}
      <div>
        <button
          className="btn btn-primary"
          disabled={busy || level === row.extraction}
          onClick={() => void saveExtraction()}
        >
          Ändra uttaget
        </button>
      </div>

      <label className="mk-col" style={{ gap: 4, marginTop: 6 }}>
        <span className="t-ui-label">Skryt i scenen du är i</span>
        <span className="t-ui-caption muted">
          De som ser dig får veta att {row.name} är din. Den som är intresserad kan utmana dig om den.
        </span>
        <input
          className="field"
          value={boast}
          maxLength={600}
          placeholder={`${row.name} är min. Den har varit det länge.`}
          onChange={(e) => setBoast(e.target.value)}
        />
      </label>
      <div>
        <button
          className="btn btn-quiet"
          disabled={busy || boast.trim().length < 3}
          onClick={() => void sayIt()}
        >
          Säg det
        </button>
      </div>
      {note && (
        <p className="t-ui-caption" role="status" style={{ margin: 0 }}>
          {note}
        </p>
      )}
      {error && (
        <p className="t-ui-caption" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      {(b.hunt ?? 0) > 0 && (
        <div className="mk-row" style={{ gap: 6, alignItems: "baseline", flexWrap: "wrap" }}>
          <button className="btn btn-quiet" disabled={busy} onClick={() => void huntHere()}>
            Jaga här (1 timme)
          </button>
          <span className="t-ui-caption muted">
            Egen jakt bland dina egna människor, utanför allmänningen. Ger {b.hunt} blod, mer om du tar hårt.
            Det syns, och en människa som redan pressas litar mindre på dig. En gång per natt.
          </span>
        </div>
      )}
      {props.empire && (
        <CareAndDefense
          client={props.client}
          characterId={props.characterId}
          slug={row.slug}
          name={row.name}
          level={row.level}
          loyalty={row.loyalty ?? 3}
          empire={props.empire}
          onChanged={props.onChanged}
        />
      )}
    </article>
  );
}

function CityBusiness(props: {
  client: SupabaseClient;
  characterId: string;
  row: Row;
  onChanged: () => void;
}) {
  const { row } = props;
  const b = businessBySlug(row.slug);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!b) return null;
  const buy = async () => {
    setBusy(true);
    setMsg(null);
    const r = await callFn<{ result: "acquired" | "taken" | "mine" }>(
      props.client,
      "economy/business/buy",
      { slug: row.slug },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setMsg(r.error.detail);
    setMsg(
      r.data.result === "taken"
        ? `Någon har redan handen över ${b.name}. Vem går inte att se härifrån, men nu vet du att den har en ägare.`
        : `${b.name} är din. Ingen behöver veta det.`,
    );
    props.onChanged();
  };
  return (
    <li
      className={`mk-col business-row lift edge accent-${row.knowledge ? "amber" : "sage"}`}
      style={{ gap: 4 }}
    >
      <BusinessTags b={b} row={row} />
      <button
        className="btn btn-quiet t-ui-body"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{ textAlign: "left" }}
      >
        {row.name}
        <span className="t-ui-caption muted">
          {" "}
          · {ASSETS[b.kind].name} · nivå {row.level}
          {row.knowledge
            ? ` · ${KNOWLEDGE[row.knowledge].toLowerCase()}: ${row.suspect ?? "någon står bakom"}`
            : ""}
        </span>
      </button>
      {open && (
        <div className="mk-col" style={{ gap: 6 }}>
          <Catalog b={b} />
          {row.seen && (
            <p className="t-ui-caption muted" style={{ margin: 0 }}>
              <Icon name="eye" className="heading-icon" />
              {row.seen}.
            </p>
          )}
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            Ger varje kapitel: {yieldLine(b, "normalt", false, 3)}. Resurs: {b.resource.name.toLowerCase()}.
          </p>
          {row.knowledge ? (
            <p className="t-ui-caption" style={{ margin: 0 }}>
              {row.knowledge === 1
                ? "Du anar att någon står bakom den."
                : `${row.knowledge === 3 ? "Du vet" : "Du misstänker"} att ${row.suspect ?? "någon"} står bakom den.`}{" "}
              {row.source ? `(${row.source}.)` : ""}
            </p>
          ) : (
            <div>
              <button className="btn" disabled={busy} onClick={() => void buy()}>
                Köp in dig ({k(businessPrice(row.level))} K)
              </button>
            </div>
          )}
          {msg && (
            <p className="t-ui-caption" role="status" style={{ margin: 0 }}>
              {msg}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * Rörelser: verksamheterna du äger i hemlighet, det du vet om andras och resten av staden. Ägarskap är aldrig
 * synligt för andra; de vet bara det de har hört eller sett.
 */
/**
 * Tillgångarna: pengarna, rörelserna och domänerna på en sida (genomspelningarna 12 dec: två system för samma sak,
 * på två ställen). Rörelserna ger kapital, domänerna jakträtt och inflytande; båda avräknas vid kapitelskiftet.
 */
export function RorelserView(props: { client: SupabaseClient; characterId: string; domains?: ReactNode }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [empire, setEmpire] = useState<Empire | null>(null);
  const load = useCallback(async () => {
    const [list, emp] = await Promise.all([
      rpc(props.client, "business_list", { p_character: props.characterId }),
      rpc(props.client, "my_empire", { p_character: props.characterId }),
    ]);
    setRows((list.data as Row[] | null) ?? []);
    setEmpire((emp.data as Empire | null) ?? null);
  }, [props.client, props.characterId]);
  useEffect(() => {
    void load();
  }, [load]);

  if (!rows) return <p className="muted">Hämtar …</p>;
  const mine = rows.filter((r) => r.mine);
  const holdings = mine.flatMap((r) => {
    const b = businessBySlug(r.slug);
    return b ? [{ kind: b.kind }] : [];
  });
  const known = rows.filter((r) => !r.mine && r.knowledge);
  const inCatalog = new Set(BUSINESSES.map((b) => b.slug));
  const others = rows.filter((r) => !r.mine && inCatalog.has(r.slug));
  return (
    <div className="mk-col" style={{ gap: 16 }}>
      <header className="mk-col" style={{ gap: 6 }}>
        <h1 className="t-title" style={{ margin: 0 }}>
          Tillgångar
        </h1>
        <nav className="snabbrad" aria-label="På sidan">
          <button type="button" className="btn btn-quiet" onClick={() => jumpTo("mina-rorelser")}>
            Rörelser
          </button>
          {props.domains && (
            <button type="button" className="btn btn-quiet" onClick={() => jumpTo("mal-domaner")}>
              Domäner och mark
            </button>
          )}
          <button type="button" className="btn btn-quiet" onClick={() => jumpTo("stadens-rorelser")}>
            Staden
          </button>
        </nav>
        <p className="t-prose-small muted" style={{ margin: 0, maxWidth: 640 }}>
          Människornas verksamheter, och den hand du har över några av dem. Du ser bara de du har varit nära
          eller hört talas om; fler hittar du när du rör dig i staden. Ingen vet vad du äger om du inte
          berättar det, och det du tar ut märks hos människorna som arbetar där. Avkastningen kommer vid
          kapitelskiftet. Fursten tar inget tionde av det hon inte vet om.
        </p>
        <p className="t-prose-small muted" style={{ margin: 0, maxWidth: 640 }}>
          Men ju mer du håller och ju hårdare du tar, desto fler tittar. Den som syns blir utmanad, och den
          som syns för mycket får hovet på sig.
        </p>
      </header>

      <Assets client={props.client} characterId={props.characterId} owned={mine.length} />

      {empire && (mine.length > 0 || empire.heat > 0) && <EmpirePanel empire={empire} />}

      <section className="mk-col" style={{ gap: 10 }} aria-labelledby="mina-rorelser">
        <h2 id="mina-rorelser" className="t-ui-label">
          Dina rörelser
        </h2>
        {mine.length === 0 ? (
          <p className="t-ui-caption muted">
            Du äger ingenting ännu. Staden är full av rörelser som ingen har tagit.
          </p>
        ) : (
          mine.map((r) => (
            <MyBusiness
              key={r.slug}
              client={props.client}
              characterId={props.characterId}
              row={r}
              chained={(() => {
                const b = businessBySlug(r.slug);
                return !!b && inChain(b.kind, holdings);
              })()}
              empire={empire}
              onChanged={load}
            />
          ))
        )}
      </section>

      {known.length > 0 && (
        <section className="mk-col" style={{ gap: 6 }} aria-labelledby="andras-rorelser">
          <h2 id="andras-rorelser" className="t-ui-label">
            Det du vet om andras
          </h2>
          <ul className="mk-col" style={{ gap: 4, listStyle: "none", padding: 0, margin: 0 }}>
            {known.map((r) => (
              <li key={r.slug} className="t-ui-caption mk-col" style={{ gap: 4 }}>
                <span>
                  <span className="t-ui-body">{r.name}.</span> {KNOWLEDGE[r.knowledge!]}:{" "}
                  {r.suspect ?? "någon står bakom den"}.
                </span>
                {empire && (r.knowledge ?? 0) >= 2 && (
                  <details>
                    <summary className="t-ui-caption">Gör något åt det</summary>
                    <AttackForm
                      client={props.client}
                      characterId={props.characterId}
                      slug={r.slug}
                      name={r.name}
                      empire={empire}
                      onChanged={load}
                    />
                  </details>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {props.domains && (
        <section
          id="mal-domaner"
          tabIndex={-1}
          className="mk-col"
          style={{ gap: 6 }}
          aria-labelledby="domaner-h"
        >
          <h2 id="domaner-h" className="t-ui-label">
            Domäner och mark
          </h2>
          <p className="t-ui-caption muted" style={{ margin: 0, maxWidth: 640 }}>
            Var du har rätt att jaga, och vad marken ger i inflytande. En domän söker du hos fursten; den
            avgörs vid nästa hov.
          </p>
          {props.domains}
        </section>
      )}

      <section className="mk-col" style={{ gap: 6 }} aria-labelledby="stadens-rorelser">
        <h2 id="stadens-rorelser" className="t-ui-label">
          Staden
        </h2>
        <p className="t-ui-caption muted" style={{ margin: 0 }}>
          Du har sett {rows.length} av stadens {BUSINESSES.length} rörelser.
          {rows.length < BUSINESSES.length ? " Resten väntar där du inte har varit än." : ""}
        </p>
        {AREA_ORDER.map((area) => {
          const list = others.filter((r) => r.area === area);
          if (list.length === 0) return null;
          return (
            <div key={area} className="mk-col" style={{ gap: 2 }}>
              <h3 className="t-ui-body" style={{ margin: "8px 0 0" }}>
                {AREA_NAMES[area]}
              </h3>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {list.map((r) => (
                  <CityBusiness
                    key={r.slug}
                    client={props.client}
                    characterId={props.characterId}
                    row={r}
                    onChanged={load}
                  />
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}

/**
 * Tillgångarna: det rollen har att handla för, och varifrån det kommer. Pengar mäts i K (tusentals kronor);
 * Resources bestämmer inkomsten per kapitel, taket och hur många rörelser rollen kan hålla.
 */
function Assets(props: { client: SupabaseClient; characterId: string; owned: number }) {
  const [a, setA] = useState<{
    capital: number;
    intel: number;
    influence: Record<string, number>;
    resources: number;
  } | null>(null);
  useEffect(() => {
    void Promise.all([
      props.client
        .from("purse")
        .select("capital, intel, influence")
        .eq("character_id", props.characterId)
        .maybeSingle(),
      props.client
        .from("character_sheet")
        .select("backgrounds")
        .eq("character_id", props.characterId)
        .maybeSingle(),
    ]).then(([p, s]) => {
      const bg = ((s.data?.backgrounds ?? {}) as Record<string, number>) ?? {};
      setA({
        capital: Number(p.data?.capital ?? 0),
        intel: Number(p.data?.intel ?? 0),
        influence: (p.data?.influence ?? {}) as Record<string, number>,
        resources: Number(bg.resources ?? 0),
      });
    });
    // Läses om när rollen köper eller släpper en rörelse, så att saldot stämmer direkt (genomspelningen 12 dec).
  }, [props.client, props.characterId, props.owned]);
  if (!a) return null;
  const r = Math.max(0, Math.min(5, a.resources));
  const limit = 1 + r;
  const affordable = [3, 2, 1].find((lvl) => businessPrice(lvl) <= a.capital) ?? 0;
  const influence = Object.entries(a.influence).filter(([, v]) => v > 0);
  return (
    <section className="mk-card mk-col assets" style={{ gap: 8 }} aria-labelledby="tillgangar">
      <h2 id="tillgangar" className="t-ui-label" style={{ margin: 0 }}>
        <Icon name="capital" className="heading-icon" />
        Dina tillgångar
      </h2>
      <div className="assets-row">
        <div className="asset">
          <span className="asset-value">{k(a.capital)} K</span>
          <span className="t-ui-caption muted">kapital att köpa och betala med</span>
        </div>
        <div className="asset">
          <span className="asset-value">{k(a.intel)} U</span>
          <span className="t-ui-caption muted">underrättelser</span>
        </div>
        <div className="asset">
          <span className="asset-value">
            {"●".repeat(r)}
            <span className="muted">{"○".repeat(5 - r)}</span>
          </span>
          <span className="t-ui-caption muted">Resources {r}</span>
        </div>
      </div>
      {influence.length > 0 && (
        <p className="t-ui-caption" style={{ margin: 0 }}>
          Inflytande:{" "}
          {influence
            .map(([s, v]) => `${(SPHERE_LABEL as Record<string, string>)[s] ?? s} ${k(v)} I`)
            .join(", ")}
          .
        </p>
      )}
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        Resources {r} ger {RESOURCES_INCOME[r]} K varje kapitel, tak {capitalCap(r)} K, och låter dig hålla{" "}
        {limit} {limit === 1 ? "rörelse" : "rörelser"} (du håller {props.owned}). En rörelse kostar 3 K per
        nivå.{" "}
        {affordable > 0
          ? `Just nu har du råd med en på nivå ${affordable} eller lägre.`
          : "Just nu har du inte råd med någon: vänta på kapitelskiftet, eller sälj en tjänst."}
      </p>
    </section>
  );
}

/** Till ett avsnitt på sidan utan att ändra adressen (appen använder #/vy). */
function jumpTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ block: "start" });
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}
