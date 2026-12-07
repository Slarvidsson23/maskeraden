/** Berättelser i staden: öppningar i I natt, och det rollen vet, har och har mött i Kontakter. */
import { useMultiplayer } from "../lib/mode.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useId, useState } from "react";
import { Icon } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";
import type { Contact } from "../lib/game.ts";
import type { Fact, HeldEvidence, KnownNpc, Opening } from "../lib/staden.ts";
import { nextThreadStep, type StoryListItem, type StoryView } from "../lib/city.ts";
import type { AttentionItem } from "../lib/attention.ts";
import { when } from "../lib/templates.ts";
import { RequestsPanel } from "./Begaranden.tsx";
import { OfferForm, OffersPanel } from "./Erbjudanden.tsx";

/** Högst tre öppningar åt gången, de med kortast frist först. */
export const OPENINGS_SHOWN = 3;

export function OpeningsPanel(props: {
  client: SupabaseClient;
  characterId: string;
  openings: Opening[];
  onChanged: () => void;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  // Beskedet efter ett svar ska synas även när det var den sista öppningen.
  if (props.openings.length === 0 && !msg) return null;
  const call = async (path: string, body: unknown, ok: string) => {
    const r = await callFn(props.client, path, body, { characterId: props.characterId });
    setMsg(r.ok ? ok : r.error.detail);
    if (r.ok) props.onChanged();
  };
  return (
    <section aria-labelledby="openings-heading" style={{ marginTop: 32, maxWidth: 640 }}>
      <h2 id="openings-heading" className="overline" style={{ margin: 0 }}>
        Någon behöver något
      </h2>
      {msg && (
        <p className="t-prose-small" role="status">
          {msg}
        </p>
      )}
      <div className="mk-col" style={{ marginTop: 8 }}>
        {props.openings.slice(0, OPENINGS_SHOWN).map((o) => (
          <article key={o.id} className="mk-card">
            <div className="t-ui-caption muted">
              {o.from_label}
              {o.place && ` · ${o.place}`} · svara senast {when(o.deadline)}
              {o.cost_hours > 0 ? ` · kostar ${o.cost_hours} timmar` : " · kostar inga timmar"}
            </div>
            <div className="t-ui-label" style={{ marginTop: 4 }}>
              {o.title}
            </div>
            <p className="t-prose-small" style={{ margin: "4px 0 8px" }}>
              {o.body}
            </p>
            <div className="mk-row">
              <button
                className="btn"
                onClick={() => {
                  const text = window.prompt(`Ditt svar till ${o.from_label}`);
                  if (text)
                    void call(
                      "characters/openings/answer",
                      { openingId: o.id, text },
                      "Ditt svar är skickat.",
                    );
                }}
              >
                Svara
              </button>
              <button
                className="btn btn-quiet"
                onClick={() =>
                  void call("characters/openings/decline", { openingId: o.id }, "Du tackade nej.")
                }
              >
                Tacka nej
              </button>
            </div>
          </article>
        ))}
        {props.openings.length > OPENINGS_SHOWN && (
          <p className="t-ui-caption muted">Och {props.openings.length - OPENINGS_SHOWN} till.</p>
        )}
      </div>
    </section>
  );
}

const who = (c: Contact) => c.nickname ?? c.display_name ?? c.short_desc;

/** Ett val av mottagare bland dem rollen vet namnet på, och en knapp. */
function GiveTo(props: {
  label: string;
  known: Contact[];
  /** Vad som händer om spelaren lämnar över: kopieras uppgiften eller byter originalet ägare? */
  consequence: (to: string) => string;
  onGive: (personaId: string) => void;
}) {
  const [to, setTo] = useState("");
  const id = useId();
  if (props.known.length === 0) return null;
  const name = props.known.find((c) => c.persona_id === to);
  return (
    <div className="mk-col" style={{ gap: 4 }}>
      <span className="mk-row" style={{ gap: 6 }}>
        <select
          className="field"
          aria-label={`${props.label}: till vem`}
          value={to}
          onChange={(e) => setTo(e.target.value)}
        >
          <option value="">Till …</option>
          {props.known.map((c) => (
            <option key={c.persona_id} value={c.persona_id}>
              {who(c)}
            </option>
          ))}
        </select>
        <button
          className="btn btn-quiet"
          disabled={!to}
          aria-describedby={id}
          onClick={() => props.onGive(to)}
        >
          {props.label}
        </button>
      </span>
      <span id={id} className="t-ui-caption muted">
        {name ? props.consequence(who(name)) : ""}
      </span>
    </div>
  );
}

export function CityKnowledgePanel(props: {
  client: SupabaseClient;
  characterId: string;
  facts: Fact[];
  evidence: HeldEvidence[];
  npcs: KnownNpc[];
  contacts: Contact[];
  onChanged: () => void;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [offerTick, setOfferTick] = useState(0);
  // Erbjudanden och begäranden går mellan spelare. I enspelarläget finns de inte.
  const multiplayer = useMultiplayer();
  const known = props.contacts.filter((c) => c.name_known);
  const call = async (path: string, body: unknown, ok: string) => {
    const r = await callFn(props.client, path, body, { characterId: props.characterId });
    setMsg(r.ok ? ok : r.error.detail);
    if (r.ok) props.onChanged();
  };
  return (
    <div className="mk-col" style={{ gap: 24, marginTop: 32 }}>
      {msg && (
        <p className="t-prose-small" role="status">
          {msg}
        </p>
      )}
      <section aria-labelledby="npcs-heading">
        <h2 id="npcs-heading" className="t-ui-heading">
          <Icon name="person" className="heading-icon" />
          Människor du har mött
        </h2>
        {props.npcs.length === 0 && <p className="t-prose-small muted">Ingen i staden minns dig ännu.</p>}
        {[...props.npcs]
          .sort((a, b) => (latest(b) > latest(a) ? 1 : latest(b) < latest(a) ? -1 : 0))
          .map((n) => (
            <article key={n.name} className="mk-card">
              <div className="t-ui-label">
                {n.name} <span className="t-ui-caption muted">· {n.short_desc}</span>
              </div>
              <div className="t-ui-caption">{n.word}</div>
              <ul className="t-prose-small" style={{ margin: "4px 0 0" }}>
                {n.history
                  .slice(-3)
                  .reverse()
                  .map((h) => (
                    <li key={h.at}>
                      <span className="t-ui-caption muted">{when(h.at)}: </span>
                      {h.note}
                    </li>
                  ))}
              </ul>
            </article>
          ))}
      </section>
      {multiplayer && (
        <OffersPanel
          client={props.client}
          characterId={props.characterId}
          tick={offerTick}
          contacts={props.contacts}
          onChanged={props.onChanged}
        />
      )}
      {multiplayer && (
        <RequestsPanel
          client={props.client}
          characterId={props.characterId}
          contacts={props.contacts}
          facts={props.facts}
          onChanged={props.onChanged}
        />
      )}
      <section aria-labelledby="evidence-heading">
        <h2 id="evidence-heading" className="t-ui-heading">
          <Icon name="seal" className="heading-icon" />
          Bevis du har
        </h2>
        {props.evidence.length === 0 && <p className="t-prose-small muted">Inga bevis.</p>}
        {props.evidence.map((e) => (
          <article key={e.id} className="mk-card">
            <div className="t-ui-label">{e.summary}</div>
            {e.body && <p className="t-prose-small">{e.body}</p>}
            <div className="t-ui-caption muted">
              {e.source}
              {e.points_to && ` · pekar på ${e.points_to}`}
            </div>
            <GiveTo
              label="Lämna beviset"
              consequence={(to) =>
                `Du lämnar originalet till ${to}. Det försvinner ur dina bevis. Lägger någon fram det vid hovet får du ett kvitto.`
              }
              known={known}
              onGive={(personaId) =>
                void call(
                  "characters/evidence/give",
                  { evidenceId: e.id, personaId },
                  "Beviset är lämnat. Originalet finns nu hos mottagaren.",
                )
              }
            />
            <OfferForm
              client={props.client}
              characterId={props.characterId}
              evidenceId={e.id}
              known={known}
              onDone={(m) => {
                setMsg(m);
                setOfferTick((t) => t + 1);
              }}
            />
          </article>
        ))}
      </section>
      <section aria-labelledby="facts-heading">
        <h2 id="facts-heading" className="t-ui-heading">
          <Icon name="lore" className="heading-icon" />
          Det du vet
        </h2>
        {props.facts.length === 0 && <p className="t-prose-small muted">Inget särskilt ännu.</p>}
        {props.facts.map((f) => (
          <article key={f.id} className="mk-card">
            <div className="t-ui-label">
              {f.title} <span className="chip">{f.certainty}</span>
            </div>
            <p className="t-prose-small">{f.body}</p>
            <div className="t-ui-caption muted">{f.source}</div>
            <GiveTo
              label="Berätta"
              consequence={(to) =>
                `Du behåller det du vet. ${to} får veta det med lägre säkerhet, och att det kom från dig.`
              }
              known={known}
              onGive={(personaId) =>
                void call("characters/facts/share", { factId: f.id, personaId }, "Du har berättat det.")
              }
            />
          </article>
        ))}
      </section>
    </div>
  );
}

/**
 * Det som väntar på spelaren i natt: en påbörjad story, eller nästa steg i hennes tråd. Står överst i I natt
 * så att den som loggar in vet var hon ska börja.
 */
export function WaitingPanel(props: {
  client: SupabaseClient;
  characterId: string;
  stories: StoryListItem[] | null;
  current: StoryView | null;
  hoursLeft?: number | null;
  onStarted: (v: StoryView) => void;
  onContinue: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [guided, setGuided] = useState(() => readGuided(props.characterId));
  const next = nextThreadStep(props.stories);
  if (!props.current && !next) return null;
  // Vägledningen kan stängas av. Det som redan pågår visas ändå.
  if (!props.current && next && next.status !== "paused" && !guided)
    return (
      <p className="t-ui-caption muted" style={{ marginTop: 24 }}>
        Du utforskar på egen hand.{" "}
        <button
          className="btn btn-quiet"
          onClick={() => {
            writeGuided(props.characterId, true);
            setGuided(true);
          }}
        >
          Visa vägledningen igen
        </button>
      </p>
    );
  return (
    <section aria-labelledby="waiting-heading" style={{ marginTop: 32, maxWidth: 640 }}>
      <h2 id="waiting-heading" className="overline" style={{ margin: 0 }}>
        Väntar på dig
      </h2>
      {error && (
        <p role="alert" className="t-blood">
          {error}
        </p>
      )}
      <div className="mk-card" style={{ marginTop: 8 }}>
        {props.current ? (
          <>
            <div className="t-title" style={{ fontSize: 20 }}>
              {props.current.title}
            </div>
            <p className="t-prose-small">Du är mitt i det här. Det väntar på ditt nästa val.</p>
            <button className="btn btn-primary" onClick={props.onContinue}>
              Fortsätt
            </button>
          </>
        ) : (
          next && (
            <>
              <div className="t-ui-caption muted">
                {next.thread!.title}, del {next.thread!.step} · {next.area} · {next.hours}{" "}
                {next.hours === 1 ? "timme" : "timmar"}
              </div>
              <div className="t-title" style={{ fontSize: 20 }}>
                {next.title}
              </div>
              <p className="t-prose-small">{next.thread!.invitation}</p>
              {next.status === "paused" ? (
                <p className="t-prose-small muted">Du gick därifrån mitt i. Timmarna är redan betalda.</p>
              ) : (
                <p className="t-ui-caption muted">
                  Kostar {next.hours} {next.hours === 1 ? "timme" : "timmar"} av nattens budget när du går
                  dit.
                </p>
              )}
              {next.status !== "paused" && props.hoursLeft != null && props.hoursLeft < next.hours ? (
                <p className="t-prose-small muted">
                  Det här kostar {next.hours} {next.hours === 1 ? "timme" : "timmar"}, och du har{" "}
                  {props.hoursLeft} kvar i natt. Det väntar på dig när nya timmar kommer kl. 06.00.
                </p>
              ) : (
                <button
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError(null);
                    const r = await callFn<{ current: StoryView }>(
                      props.client,
                      "stories/start",
                      { storyId: next.id },
                      { characterId: props.characterId },
                    );
                    setBusy(false);
                    if (r.ok) props.onStarted(r.data.current);
                    else setError(r.error.detail);
                  }}
                >
                  {next.status === "paused" ? "Fortsätt där du slutade" : "Gå dit"}
                </button>
              )}
              {next.status !== "paused" && (
                <button
                  className="btn btn-quiet"
                  style={{ marginLeft: 8 }}
                  onClick={() => {
                    writeGuided(props.characterId, false);
                    setGuided(false);
                  }}
                >
                  Utforska på egen hand
                </button>
              )}
            </>
          )
        )}
      </div>
    </section>
  );
}

/** Högst sju rader överst i I natt. Resten nås från respektive vy. */
export const ATTENTION_SHOWN = 7;

/**
 * Det som kräver svar av rollen, med närmaste svarstid först. Varje rad leder till rätt vy och flik.
 * En läsmarkering påverkar inte listan; bara ett svar gör det.
 */
export function AttentionPanel(props: { items: AttentionItem[]; onOpen: (i: AttentionItem) => void }) {
  if (props.items.length === 0) return null;
  return (
    <section aria-labelledby="attention-heading" style={{ marginTop: 32, maxWidth: 640 }}>
      <h2 id="attention-heading" className="overline" style={{ margin: 0 }}>
        <Icon name="bell" className="heading-icon" />
        Kräver svar · {props.items.length}
      </h2>
      <ul className="mk-col" style={{ gap: 8, padding: 0, listStyle: "none", marginTop: 8 }}>
        {props.items.slice(0, ATTENTION_SHOWN).map((i) => (
          <li key={i.key} className="mk-card attention-item">
            <div className="t-ui-label">{i.title}</div>
            {i.detail && (
              <p className="t-prose-small" style={{ margin: "4px 0" }}>
                {i.detail}
              </p>
            )}
            <div className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <span className="t-ui-caption t-amber">
                {i.due_at ? `Svara senast ${when(i.due_at)}` : "Väntar på ditt svar"}
              </span>
              <button className="btn" onClick={() => props.onOpen(i)}>
                {OPEN_LABEL[i.kind] ?? "Öppna"}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {props.items.length > ATTENTION_SHOWN && (
        <p className="t-ui-caption muted">Och {props.items.length - ATTENTION_SHOWN} till.</p>
      )}
    </section>
  );
}

const OPEN_LABEL: Record<string, string> = {
  summons: "Öppna kallelsen",
  boon_proposed: "Öppna förslaget",
  boon_invoked: "Öppna tjänsten",
  boon_witness: "Öppna tjänsten",
  window: "Gå till scenen",
  event: "Öppna inbjudan",
  offer: "Öppna erbjudandet",
  request: "Öppna begäran",
  salon: "Öppna inbjudan",
};

/** Vägledningen är på som förval. Valet sparas per rollperson i webbläsaren. */
function readGuided(characterId: string): boolean {
  try {
    return window.localStorage.getItem(`mk.guided.${characterId}`) !== "off";
  } catch {
    return true;
  }
}

function writeGuided(characterId: string, on: boolean) {
  try {
    window.localStorage.setItem(`mk.guided.${characterId}`, on ? "on" : "off");
  } catch {
    // Utan lagring gäller valet bara tills sidan laddas om.
  }
}

/** Senaste gången rollen hade med bifiguren att göra, för att visa de senaste först. */
function latest(n: KnownNpc): string {
  return n.history.reduce((m, h) => (h.at > m ? h.at : m), "");
}
