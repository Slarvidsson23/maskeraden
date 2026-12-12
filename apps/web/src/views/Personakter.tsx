/**
 * Personakterna: människorna rollen har mött, vad de minns av henne och vad hon själv har tagit reda på om dem. Varje
 * akt fylls i rad för rad: fråga runt (en timme) eller skugga (två timmar), en gång per person och natt. En hemlighet
 * kan hon pressa personen med, eller sälja vidare. Båda går att göra en gång, och båda kan slå tillbaka.
 */
import { TIME_SLOT_LABEL, TIME_STATUS_LABEL, type TimeEntry } from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { ThreadView, type Contact } from "./Telefonen.tsx";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";
import type { KnownNpc } from "../lib/staden.ts";
import { Icon } from "@maskeraden/ui";

interface DossierFact {
  field: "home" | "routine" | "income" | "hunts" | "secret";
  key: string | null;
  body: string;
  value: 1 | 2 | 3 | null;
  gives: "betalar" | "berättar" | "tjänst" | null;
  used: "pressed" | "sold" | null;
}

export interface Dossier {
  slug: string;
  name: string;
  short_desc: string;
  kind: string;
  attitude: number;
  trust: number;
  beliefs: string[];
  looked_into_tonight: boolean;
  facts: DossierFact[];
}

const FIELD: Record<DossierFact["field"], string> = {
  home: "Bor",
  routine: "Nätterna",
  income: "Lever av",
  hunts: "Jagar",
  secret: "Hemlighet",
};

const WEIGHT = ["", "obehaglig om den kommer ut", "skadlig om den kommer ut", "förödande om den kommer ut"];
const GIVES: Record<NonNullable<DossierFact["gives"]>, string> = {
  betalar: "hen skulle hellre betala",
  berättar: "hen skulle hellre berätta något",
  tjänst: "hen skulle hellre stå i skuld",
};

function when(at: string): string {
  return new Date(at).toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
}

export function useDossiers(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "my_dossiers", { p_character: characterId }).then(({ data }) =>
      setDossiers(((data ?? []) as unknown as Dossier[]) ?? []),
    );
  }, [client, characterId, refresh]);
  return dossiers;
}

/** En person som spelservern ser henne: relationens fyra sidor, målen, oron och berättelsen hittills. */
export interface Person {
  slug: string;
  name: string;
  short_desc: string;
  kind: string;
  rel: Record<"attitude" | "trust" | "respect" | "loyalty", { value: number; word: string }>;
  beliefs: string[];
  history: { at: string; note: string }[];
  looked_into_tonight: boolean;
  facts: DossierFact[];
  official: string | null;
  personal: string | null;
  worry: string | null;
  stage: number;
  stages: string[];
  arc: string[];
  /** För vampyrer: hovets räkning av åldern och tidslinjen av det rollen har belägg för. */
  time?: {
    tier: { tier: string; label: string; meaning: string } | null;
    entries: TimeEntry[];
  } | null;
}

/**
 * Ålder och tid hos en vampyr i akten (Perspektiv och vampyrålder, 12 dec). Hovets räkning står för sig; tidslinjen
 * visar bara belägg, med källa och säkerhet, och säger rakt ut när något är okänt eller omstritt.
 */
export function TimeSection(props: { name: string; time: NonNullable<Person["time"]> }) {
  const { tier, entries } = props.time;
  return (
    <section className="akt-tid" aria-label={`${props.name.split(" ")[0]} i tiden`}>
      <div className="t-ui-caption muted">Ålder och tid</div>
      <dl className="dossier-facts t-prose-small">
        {tier && (
          <div>
            <dt className="t-ui-caption muted">Hovet räknar hen som</dt>
            <dd>
              {tier.label}. <span className="muted">{tier.meaning}</span>
            </dd>
          </div>
        )}
        {entries.map((e) => (
          <div key={e.slot}>
            <dt className="t-ui-caption muted">{TIME_SLOT_LABEL[e.slot]}</dt>
            <dd>
              <span className={`chip tid-chip tid-${e.status}`}>{TIME_STATUS_LABEL[e.status]}</span>
              {e.claims.map((c, i) => (
                <span key={i} className="tid-belagg">
                  {" "}
                  {c.text}{" "}
                  <span className="t-ui-caption muted">
                    ({c.certainty}, {c.source})
                  </span>
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const DIM: Record<keyof Person["rel"], string> = {
  attitude: "Sympati",
  trust: "Tilltro",
  respect: "Respekt",
  loyalty: "Lojalitet",
};

export function usePeople(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [people, setPeople] = useState<Person[] | null>(null);
  useEffect(() => {
    if (!client || !characterId) return;
    void callFn<{ people: Person[] }>(client, "characters/people", {}, { characterId }).then((r) =>
      setPeople(r.ok ? r.data.people : []),
    );
  }, [client, characterId, refresh]);
  return people;
}

/** En begäran att öppna en akt, från ett namn i en berättelse. Kontakterna läser den när de visas. */
let pendingOpen: string | null = null;
export function requestOpenPerson(slug: string) {
  pendingOpen = slug;
  window.dispatchEvent(new CustomEvent("mk-open-person", { detail: slug }));
}

export function PeopleSection(props: {
  client: SupabaseClient;
  characterId: string;
  npcs: KnownNpc[];
  onChanged: () => void;
}) {
  const [tick, setTick] = useState(0);
  const people = usePeople(props.client, props.characterId, tick);
  const dossiers = people ?? [];
  const [open, setOpen] = useState<string | null>(() => {
    const p = pendingOpen;
    pendingOpen = null;
    return p;
  });
  useEffect(() => {
    const on = (e: Event) => setOpen((e as CustomEvent<string>).detail);
    window.addEventListener("mk-open-person", on);
    return () => window.removeEventListener("mk-open-person", on);
  }, []);
  useEffect(() => {
    if (open) document.getElementById(`akt-${open}`)?.scrollIntoView({ block: "nearest" });
  }, [open, people]);
  // Nattboken: på en bred skärm är Människorna ett register med akten bredvid, så den första akten står öppen.
  useEffect(() => {
    if (open || !people || people.length === 0) return;
    if (typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1024px)").matches)
      setOpen(people[0]!.slug);
  }, [people, open]);
  const [msg, setMsg] = useState<{ slug: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const history = new Map(props.npcs.map((n) => [n.name, n.history]));

  const act = async (slug: string, path: string, body: Record<string, unknown>) => {
    setBusy(true);
    const r = await callFn<Record<string, unknown>>(props.client, `characters/dossier/${path}`, body, {
      characterId: props.characterId,
    });
    setBusy(false);
    if (!r.ok) return setMsg({ slug, text: r.error.detail });
    const d = r.data;
    let text = "";
    if (path === "investigate") {
      const l = d.learned as { field: DossierFact["field"]; body: string } | null;
      text = l
        ? l.field === "secret"
          ? "Du fick veta något hen inte vill att någon ska veta."
          : `Du fick veta mer: ${FIELD[l.field].toLowerCase()}.`
        : "Natten gav inget du inte redan visste.";
    } else if (path === "press") {
      text = d.yields
        ? d.gives === "betalar"
          ? `Hen gav efter och betalade ${String(d.paysK)} K.`
          : d.gives === "berättar"
            ? `Hen gav efter och berättade: ${(d.tells as { text: string } | null)?.text ?? ""}`
            : "Hen gav efter. Hen står i skuld till dig nu."
        : d.retaliates
          ? "Hen vägrade, och du såg i hens ögon att det inte är över."
          : "Hen vägrade. Hemligheten är inte värd lika mycket nu.";
    } else {
      text = d.found
        ? `Du fick ${String(d.priceK)} K. Hemligheten var för tung för att stanna anonym: hen vet vem som sålde den.`
        : `Du fick ${String(d.priceK)} K, och ingen vet var det kom ifrån.`;
    }
    setMsg({ slug, text });
    setTick((t) => t + 1);
    props.onChanged();
  };

  return (
    <section aria-labelledby="npcs-heading" className="registret">
      <h2 id="npcs-heading" className="t-ui-heading">
        <Icon name="person" className="heading-icon" />
        Människor du har mött
      </h2>
      {dossiers.length === 0 && <p className="t-prose-small muted">Ingen i staden minns dig ännu.</p>}
      {dossiers.map((n) => {
        const isOpen = open === n.slug;
        const h = n.history?.length ? n.history : (history.get(n.name) ?? []);
        const secrets = n.facts.filter((f) => f.field === "secret");
        const rest = n.facts.filter((f) => f.field !== "secret");
        return (
          <article key={n.slug} id={`akt-${n.slug}`} className={`mk-card dossier${isOpen ? " oppen" : ""}`}>
            <button
              type="button"
              className="dossier-head"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : n.slug)}
            >
              <span className="t-ui-label">{n.name}</span>
              <span className="t-ui-caption muted"> · {n.short_desc}</span>
              <span className="t-ui-caption dossier-mood">
                {n.rel.attitude.word.toLowerCase()}, {n.rel.trust.word.toLowerCase()}
              </span>
              <ArcBar stage={n.stage} stages={n.stages} />
            </button>
            {h.length > 0 && !isOpen && (
              <p className="t-prose-small" style={{ margin: "4px 0 0" }}>
                <span className="t-ui-caption muted">{when(h[h.length - 1]!.at)}: </span>
                {h[h.length - 1]!.note}
              </p>
            )}
            {isOpen && (
              <div className="mk-col akten" style={{ gap: 8, marginTop: 8 }}>
                <h3 className="akten-namn">{n.name}</h3>
                <dl className="dossier-goals t-prose-small">
                  <div>
                    <dt className="t-ui-caption muted">Officiellt mål</dt>
                    <dd>{n.official ?? "Okänt."}</dd>
                  </div>
                  <div>
                    <dt className="t-ui-caption muted">Personligt mål</dt>
                    <dd>{n.personal ?? <i className="muted">Du vet inte än.</i>}</dd>
                  </div>
                  <div>
                    <dt className="t-ui-caption muted">Oro</dt>
                    <dd>{n.worry ?? <i className="muted">Det märks när hen litar på dig.</i>}</dd>
                  </div>
                </dl>
                <div className="rel-dims" role="list" aria-label="Er relation">
                  {(Object.keys(DIM) as (keyof Person["rel"])[]).map((k) => (
                    <div key={k} role="listitem" className="rel-dim">
                      <span className="t-ui-caption muted">{DIM[k]}</span>
                      <span className="rel-pips" aria-hidden="true">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <span
                            key={i}
                            className={`rel-pip${i <= Math.max(-2, Math.min(2, n.rel[k].value)) + 2 ? (n.rel[k].value < 0 ? " neg" : " on") : ""}`}
                          />
                        ))}
                      </span>
                      <span className="t-ui-caption">{n.rel[k].word}</span>
                    </div>
                  ))}
                </div>
                {n.arc.length > 0 && (
                  <section className="arc-text" aria-label={`${n.name.split(" ")[0]}s berättelse`}>
                    <div className="t-ui-caption muted">
                      {n.name.split(" ")[0]}s berättelse · {n.stages[n.stage - 1]}
                    </div>
                    <p className="t-prose-small" style={{ margin: "2px 0 0" }}>
                      {n.arc[n.arc.length - 1]}
                    </p>
                  </section>
                )}
                {n.time && <TimeSection name={n.name} time={n.time} />}
                {n.beliefs.length > 0 && (
                  <p className="t-ui-caption">Hen tror att du är: {n.beliefs.join(", ")}.</p>
                )}
                <dl className="dossier-facts t-prose-small">
                  {rest.map((f) => (
                    <div key={f.field}>
                      <dt className="t-ui-caption muted">{FIELD[f.field]}</dt>
                      <dd>{f.body}</dd>
                    </div>
                  ))}
                </dl>
                {rest.length === 0 && secrets.length === 0 && (
                  <p className="t-prose-small muted">
                    Akten är tom. Du vet bara det hen själv har visat dig.
                  </p>
                )}
                {secrets.map((f) => (
                  <div key={f.key} className="dossier-secret">
                    <div className="t-ui-caption muted">
                      {FIELD.secret}, {WEIGHT[f.value ?? 1]}; {GIVES[f.gives ?? "betalar"]}
                    </div>
                    <p className="t-prose-small" style={{ margin: "2px 0 6px" }}>
                      {f.body}
                    </p>
                    {f.used ? (
                      <div className="t-ui-caption muted">
                        {f.used === "pressed"
                          ? "Du har redan pressat hen med det."
                          : "Du har sålt det vidare."}
                      </div>
                    ) : (
                      <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn"
                          disabled={busy}
                          onClick={() => act(n.slug, "press", { npc: n.slug, secret: f.key })}
                        >
                          Pressa hen med det · 1 h
                        </button>
                        <button
                          type="button"
                          className="btn btn-quiet"
                          disabled={busy}
                          onClick={() => act(n.slug, "sell", { npc: n.slug, secret: f.key })}
                        >
                          Sälj det vidare · {f.value ?? 1} K
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy || n.looked_into_tonight}
                    onClick={() => act(n.slug, "investigate", { npc: n.slug, method: "ask" })}
                  >
                    Fråga runt om hen · 1 h
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy || n.looked_into_tonight}
                    onClick={() => act(n.slug, "investigate", { npc: n.slug, method: "shadow" })}
                  >
                    Skugga hen · 2 h
                  </button>
                </div>
                {n.looked_into_tonight && (
                  <p className="t-ui-caption muted">Du har redan tagit reda på något om hen i natt.</p>
                )}
                <PersonThread
                  client={props.client}
                  characterId={props.characterId}
                  slug={n.slug}
                  name={n.name}
                />
                {h.length > 0 && (
                  <>
                    <div className="t-ui-caption muted">Vad hen minns</div>
                    <ul className="t-prose-small" style={{ margin: 0 }}>
                      {h
                        .slice(-5)
                        .reverse()
                        .filter((x) => x.note)
                        .map((x) => (
                          <li key={x.at}>
                            <span className="t-ui-caption muted">{when(x.at)}: </span>
                            {x.note}
                          </li>
                        ))}
                    </ul>
                  </>
                )}
              </div>
            )}
            {msg?.slug === n.slug && (
              <p className="t-prose-small" role="status" style={{ marginTop: 6 }}>
                {msg.text}
              </p>
            )}
          </article>
        );
      })}
    </section>
  );
}

/** Bifigurens egen berättelse i fem steg, som i Förvaltningen: hur långt den har kommit. */
function ArcBar({ stage, stages }: { stage: number; stages: string[] }) {
  return (
    <span className="arc-bar" title={`${stages[stage - 1]} (${stage} av ${stages.length})`}>
      {stages.map((st, i) => (
        <span key={st} className={`arc-seg${i < stage ? " on" : ""}${i === stage - 1 ? " now" : ""}`} />
      ))}
      <span className="visually-hidden">
        Berättelsen: {stages[stage - 1]}, steg {stage} av {stages.length}
      </span>
    </span>
  );
}

/**
 * Text där namnen på människor rollen har mött blir länkar, med en prickad linje som i Förvaltningen. Muspekaren visar
 * vem det är och var relationen står; ett klick öppnar akten.
 */
export function PeopleText(props: { text: string; people: Person[] | null; onOpen: (slug: string) => void }) {
  const people = props.people ?? [];
  if (people.length === 0) return <>{props.text}</>;
  const names = people
    .flatMap((p) => [
      { key: p.name, p },
      ...(p.name.includes(" ") ? [{ key: p.name.split(" ")[0]!, p }] : []),
    ])
    .sort((a, b) => b.key.length - a.key.length);
  const pattern = new RegExp(
    `(${names.map((n) => n.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "g",
  );
  const parts = props.text.split(pattern);
  return (
    <>
      {parts.map((part, i) => {
        const hit = names.find((n) => n.key === part);
        if (!hit) return <span key={i}>{part}</span>;
        const p = hit.p;
        return (
          <button
            key={i}
            type="button"
            className="np"
            title={`${p.name} · ${p.short_desc}. ${p.rel.attitude.word}, ${p.rel.trust.word.toLowerCase()}.`}
            onClick={() => props.onOpen(p.slug)}
          >
            {part}
          </button>
        );
      })}
    </>
  );
}

/**
 * Samtal och brev står hos personen (Nattboken): samma tråd som i telefonen, i akten. Den läses först när spelaren
 * öppnar den, så att ett meddelande inte räknas som läst bara för att akten visades.
 */
function PersonThread(props: { client: SupabaseClient; characterId: string; slug: string; name: string }) {
  const [contact, setContact] = useState<Contact | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const { client, characterId, slug } = props;
  useEffect(() => {
    let live = true;
    void callFn<Contact[]>(client, "characters/phone/contacts", {}, { characterId }).then((r) => {
      if (live) setContact(r.ok ? (r.data.find((c) => c.npc === slug) ?? null) : null);
    });
    return () => {
      live = false;
    };
  }, [client, characterId, slug]);
  if (!contact) return null;
  const first = props.name.split(" ")[0];
  return (
    <details className="akten-samtal" onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>
        {contact.phone === "ingen" ? `Skriv ett brev till ${first}` : `Samtal och meddelanden med ${first}`}
      </summary>
      {open && <ThreadView client={client} characterId={characterId} contact={contact} onSent={() => {}} />}
    </details>
  );
}
