import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Q } from "../lib/queries.ts";
import type { Lore } from "../lib/city.ts";
import { callFn } from "../lib/api.ts";
import type { CourtCase, CourtSeat, Edict, MyCourt } from "../lib/game.ts";
import { Icon, Tag } from "@maskeraden/ui";
import { CLAN_NAME, clanTone } from "../lib/taggar.ts";
import { courtSteps, type CourtPath } from "../lib/hovsteg.ts";

const STANDING: Record<string, { label: string; cls: string; text: string }> = {
  newcomer: {
    label: "Nykomling",
    cls: "chip-amber",
    text: "Du har inte presenterat dig vid hovet. Gästfriheten kräver att du gör det inom tre nätter.",
  },
  guest: {
    label: "Gästpass",
    cls: "chip-amber",
    text: "Din presentation väntar på hovets beslut. Under tiden är du gäst.",
  },
  recognized: { label: "Erkänd", cls: "chip-brass", text: "Hovet har erkänt dig som invånare i Vinterhamn." },
  denied: { label: "Avvisad", cls: "chip-blood", text: "Hovet har avvisat dig." },
};

/** Vad varje ämbete gör, hur man får det, och vad en vanlig invånare kan göra med det. */
export const OFFICE_INFO: Record<
  string,
  { does: string; earned: string; actions: { label: string; to: string }[] }
> = {
  prince: {
    does: "Fursten styr Vinterhamn. Hon ger domäner, erkänner nykomlingar, utfärdar påbud och dömer i sista hand.",
    earned:
      "Ingen utses till furste. Man tar ämbetet, ärver det när den förra faller, eller får det av Camarillan utifrån.",
    actions: [
      { label: "Begär audiens hos fursten", to: "audiens" },
      { label: "Läs påbuden", to: "pabud" },
    ],
  },
  seneschal: {
    does: "Seneschalen är furstens högra hand. Hon tar emot ärenden, för hovets protokoll och talar för fursten när fursten tiger.",
    earned: "Utses av fursten, oftast bland dem som redan sköter hovets ärenden väl och diskret.",
    actions: [{ label: "Lämna ett ärende till hovet", to: "audiens" }],
  },
  primogen: {
    does: "Primogen är sin klans röst vid hovet. Hon för klanens talan och kan hålla fursten ansvarig inför klanerna.",
    earned:
      "Utses inom klanen, oftast den äldsta eller den med högst anseende. Fursten erkänner valet men gör det inte.",
    actions: [{ label: "Skriv ett brev", to: "inbox:letters" }],
  },
  harpy: {
    does: "Harpyan håller räkningen på anseende och skulder. Ett ord från henne höjer eller sänker någons ställning vid hovet.",
    earned:
      "Utses av fursten bland dem som syns och hörs på Elysium. Den som vill bli harpya behöver många som minns hennes ord.",
    actions: [
      { label: "Se din ställning", to: "tab:standing" },
      { label: "Dina tjänster och skulder", to: "tab:boons" },
    ],
  },
  sheriff: {
    does: "Sheriffen håller maskeraden. Hon tar emot tips, undersöker brott, kallar till förhör och lägger fram bevis inför fursten.",
    earned: "Utses av fursten, och mister ämbetet när fursten drar in mandatet.",
    actions: [{ label: "Ge sheriffen ett tips", to: "tips" }],
  },
  keeper: {
    does: "Elysiums väktare håller freden på Elysium. Där jagar ingen, och där slåss ingen.",
    earned: "Utses av fursten, oftast någon som andra litar på att inte ta parti.",
    actions: [{ label: "Gå till Elysium på kartan", to: "view:map" }],
  },
  herald: {
    does: "Härolden presenterar de nya vid hovet och säger deras namn så att alla hör det. Den som presenteras av härolden står i skuld till henne.",
    earned:
      "Ämbetet är ledigt och avgörs i ett lopp: den som får flest av hovets röster bakom sig när loppet stänger blir härold. Stödet kostar tjänster.",
    actions: [{ label: "Till loppet", to: "valet" }],
  },
};

/** Hovets bräde: ämbeten som schackpjäser i mässing. Varje ruta går att öppna. Tomma ämbeten är tomma rutor. */
export function CourtBoard(props: {
  seats: CourtSeat[];
  selected?: string | null;
  onSelect?: (id: string) => void;
}) {
  return (
    <div className="board" role="list" aria-label="Hovets bräde">
      {props.seats.map((s, i) => (
        <div key={s.office_id} role="listitem" className="board-cell">
          <button
            type="button"
            aria-expanded={props.selected === s.office_id}
            aria-controls="office-card"
            className={`sq${(i + Math.floor(i / 4)) % 2 ? " dark" : ""}${s.holder_name ? "" : " vacant"}${props.selected === s.office_id ? " on" : ""}`}
            onClick={() => props.onSelect?.(s.office_id)}
          >
            <span className="piece board-piece" aria-hidden="true">
              {s.holder_name ? s.piece : "?"}
            </span>
            <span className="t-ui-label">{s.name}</span>
            <span className="t-ui-caption muted">{s.holder_name ?? "Vakant"}</span>
            {s.holder_epithet && (
              <span className="t-epithet muted" style={{ fontSize: 13 }}>
                {s.holder_epithet}
              </span>
            )}
          </button>
        </div>
      ))}
    </div>
  );
}

/**
 * Camarillans lagar, så som rollen har hört dem läsas. Den som inte har hört dem får veta var de läses.
 * Texterna kommer från rollens egna kunskapsfragment, inte från katalogen, så att ingen läser det hon inte hört.
 */
// Ordningen bara, inte texterna: berättelserna stannar på servern, och rollen läser det hon själv har hört.
const LAG_ORDER = [
  "lag.maskeraden",
  "lag.domanen",
  "lag.avkomman",
  "lag.ansvaret",
  "lag.gastfriheten",
  "lag.forintelsen",
];

function Lagarna(props: { client: SupabaseClient; characterId: string; onGo: (to: string) => void }) {
  const [heard, setHeard] = useState<Lore[] | null>(null);
  useEffect(() => {
    void props.client
      .from("lore_fragment")
      .select(Q.lore)
      .eq("character_id", props.characterId)
      .like("lore_id", "lag.%")
      .then(({ data }) => setHeard((data ?? []) as Lore[]));
  }, [props.client, props.characterId]);
  if (!heard) return null;
  const order = (id: string) => LAG_ORDER.indexOf(id);
  const sorted = [...heard].sort((a, b) => order(a.lore_id) - order(b.lore_id));
  return (
    <section aria-labelledby="lagarna-heading" className="mk-card mk-col official lagarna" style={{ gap: 8 }}>
      <h2 id="lagarna-heading" className="t-ui-heading" style={{ margin: 0 }}>
        <Icon name="law" className="heading-icon" />
        Camarillans lagar
      </h2>
      {sorted.length === 0 ? (
        <>
          <p className="t-prose-small" style={{ margin: 0 }}>
            Du har inte hört lagarna läsas. Seneschalen läser dem i trapphallen på Stadsmuseet, för den som
            lyssnar.
          </p>
          <div>
            <button className="btn" onClick={() => props.onGo("view:map#story-lagarna-i-trapphallen")}>
              Visa scenkort: Lagarna i trapphallen
              <Icon name="arrow" />
            </button>
          </div>
        </>
      ) : (
        <>
          <ol className="lagarna-lista">
            {sorted.map((l) => (
              <li key={l.lore_id}>
                <div className="t-ui-label">{l.title}</div>
                <p className="t-prose-small" style={{ margin: "2px 0 0" }}>
                  {l.body}
                </p>
              </li>
            ))}
          </ol>
          {sorted.length < LAG_ORDER.length && (
            <p className="t-ui-caption muted" style={{ margin: 0 }}>
              Du hörde {sorted.length} av {LAG_ORDER.length}. Seneschalen läser dem igen för den som
              återvänder.
            </p>
          )}
        </>
      )}
    </section>
  );
}

/** Kortet för ett ämbete: vad det gör, vem som har det och vart man går härifrån. */
function OfficeCard(props: { seat: CourtSeat; onGo: (to: string) => void; onClose: () => void }) {
  const info = OFFICE_INFO[props.seat.kind];
  return (
    <div
      id="office-card"
      className="mk-card mk-col office-card"
      style={{ gap: 8 }}
      role="region"
      aria-label={props.seat.name}
    >
      <div className="mk-row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
        <span className="t-title" style={{ fontSize: 22 }}>
          <span className="piece" aria-hidden="true">
            {props.seat.piece}
          </span>{" "}
          {props.seat.name}
        </span>
        <button className="btn btn-quiet" onClick={props.onClose}>
          Stäng
        </button>
      </div>
      <div className="tags">
        {props.seat.holder_name ? (
          <Tag tone="brass" icon="crown">
            {props.seat.holder_name}
          </Tag>
        ) : (
          <Tag tone="muted" icon="info">
            Vakant
          </Tag>
        )}
        {props.seat.scope_clan && (
          <Tag tone={clanTone(props.seat.scope_clan)}>
            {CLAN_NAME[props.seat.scope_clan] ?? props.seat.scope_clan}
          </Tag>
        )}
      </div>
      {info && (
        <>
          <p className="t-prose-small" style={{ margin: 0 }}>
            {info.does}
          </p>
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            <span className="t-ui-label">Hur man får ämbetet: </span>
            {info.earned}
          </p>
          <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
            {info.actions.map((a) => (
              <button key={a.to} className="btn" onClick={() => props.onGo(a.to)}>
                {a.label}
                <Icon name="arrow" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function CourtView(props: {
  client: SupabaseClient;
  characterId: string;
  board: CourtSeat[];
  edicts: Edict[];
  mine: MyCourt | null;
  inbox: CourtCase[];
  /** Toves bok och Alvas presentation, ur berättelserna. */
  path?: CourtPath | null;
  onChanged: () => void;
  /** Gå vidare från ett ämbete: en annan flik i Hovet, eller en annan vy. */
  onGo?: (to: string) => void;
}) {
  const [office, setOffice] = useState<string | null>(null);
  const seat = props.board.find((s) => s.office_id === office) ?? null;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const standing = props.mine ? STANDING[props.mine.standing] : null;
  const canPresent =
    props.mine &&
    (props.mine.standing === "newcomer" || props.mine.standing === "denied") &&
    props.mine.case?.status !== "open";

  async function present() {
    setBusy(true);
    setError(null);
    const r = await callFn(props.client, "court/present", { text }, { characterId: props.characterId });
    setBusy(false);
    if (r.ok) {
      setText("");
      props.onChanged();
    } else setError(r.error.detail);
  }

  async function decide(caseId: string, decision: string) {
    setBusy(true);
    const r = await callFn(
      props.client,
      "court/decide",
      { caseId, decision, note: notes[caseId] ?? "" },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (r.ok) props.onChanged();
    else setError(r.error.detail);
  }

  return (
    <section>
      <div className="overline">Camarillan i Vinterhamn</div>
      <h1 className="t-display-l" style={{ margin: "6px 0 16px" }}>
        Hovet
      </h1>

      <div className="court-grid">
        <div>
          <CourtBoard
            seats={props.board}
            selected={office}
            onSelect={(id) => setOffice(office === id ? null : id)}
          />
          {seat && <OfficeCard seat={seat} onGo={(to) => props.onGo?.(to)} onClose={() => setOffice(null)} />}
        </div>
        <div className="mk-col" style={{ gap: 16 }}>
          {standing && (
            <div className="mk-card">
              <div className="mk-row" style={{ justifyContent: "space-between" }}>
                <span className="overline">Din ställning</span>
                <span className={`chip ${standing.cls}`}>{standing.label}</span>
              </div>
              <p className="t-prose-small" style={{ marginBottom: 0 }}>
                {standing.text}
                {props.mine?.guest_until && props.mine.standing === "guest"
                  ? ` Gästpasset gäller till ${new Date(props.mine.guest_until).toLocaleString("sv-SE", { weekday: "long", hour: "2-digit", minute: "2-digit" })}.`
                  : ""}
              </p>
              <ol className="hov-steg t-ui-caption" aria-label="Vägen in i hovet">
                {courtSteps(props.mine?.standing, props.path).map((x) => (
                  <li key={x.label} className={x.done ? "klar" : "kvar"}>
                    <span aria-hidden="true">{x.done ? "✓" : "○"}</span> {x.label}
                    <span className="visually-hidden">{x.done ? " (klart)" : " (återstår)"}</span>
                  </li>
                ))}
              </ol>
              {props.mine?.case?.decision && (
                <p className="t-prose-small protocol">
                  <span className="protocol-mark" aria-hidden="true">
                    ♔
                  </span>
                  <span className="t-ui-caption muted">Ur hovets protokoll: </span>”{props.mine.case.decision}
                  ” – {props.mine.case.decided_by}
                </p>
              )}
            </div>
          )}
          {canPresent && (
            <div className="mk-float" id="mal-presentation" tabIndex={-1} style={{ scrollMarginTop: 16 }}>
              <h2 className="overline" style={{ margin: 0 }}>
                Presentera dig vid hovet
              </h2>
              <p className="t-prose-small">
                Berätta vem du är, vem din sire är och varför du kommit till Vinterhamn. Det du säger sparas
                och kan prövas senare.
              </p>
              <textarea
                className="field t-prose"
                aria-label="Din presentation"
                rows={4}
                value={text}
                maxLength={2000}
                onChange={(e) => setText(e.target.value)}
                style={{ width: "100%" }}
              />
              {error && (
                <p role="alert" className="t-blood">
                  {error}
                </p>
              )}
              <button
                className="btn btn-primary"
                disabled={busy || text.trim().length < 10}
                onClick={present}
              >
                Begär audiens
              </button>
            </div>
          )}
        </div>
      </div>

      {props.inbox.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <h2 className="t-ui-heading">Väntar på ditt beslut</h2>
          <div className="mk-col" style={{ gap: 12, maxWidth: 720 }}>
            {props.inbox.map((c) => (
              <div key={c.case_id} className="mk-card official">
                <div className="t-title" style={{ fontSize: 22 }}>
                  {c.name}
                </div>
                <div className="t-prose-small muted">
                  {c.kind === "domain" ? `Söker domän: ${c.claim.area ?? ""}` : c.short_desc}
                </div>
                {c.claim.text && <p className="t-prose">”{c.claim.text}”</p>}
                <input
                  className="field"
                  placeholder="Villkor eller kommentar (visas för personen)"
                  value={notes[c.case_id] ?? ""}
                  onChange={(e) => setNotes((n) => ({ ...n, [c.case_id]: e.target.value }))}
                  style={{ width: "100%" }}
                />
                <div className="mk-row" style={{ marginTop: 8 }}>
                  <button
                    className="btn btn-brass"
                    disabled={busy}
                    onClick={() => decide(c.case_id, "recognized")}
                  >
                    Erkänn
                  </button>
                  <button className="btn" disabled={busy} onClick={() => decide(c.case_id, "conditions")}>
                    Erkänn med villkor
                  </button>
                  <button
                    className="btn btn-quiet"
                    disabled={busy}
                    onClick={() => decide(c.case_id, "denied")}
                  >
                    Avvisa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: 32 }}>
        <Lagarna client={props.client} characterId={props.characterId} onGo={(to) => props.onGo?.(to)} />
        <h2 id="pabud" className="t-ui-heading" tabIndex={-1}>
          Påbud
        </h2>
        <div className="mk-col" style={{ gap: 12, maxWidth: 720 }}>
          {props.edicts.map((e) => (
            <article key={e.id} className="mk-card official">
              <div className="overline">{e.issuer_label}</div>
              <h3 className="t-title" style={{ fontSize: 22, margin: "4px 0" }}>
                {e.title}
              </h3>
              <p className="t-prose" style={{ margin: 0 }}>
                {e.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
