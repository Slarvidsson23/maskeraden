import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { CourtCase, CourtSeat, Edict, MyCourt } from "../lib/game.ts";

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

/** Hovets bräde: ämbeten som schackpjäser i mässing. Tomma ämbeten är tomma rutor. */
export function CourtBoard({ seats }: { seats: CourtSeat[] }) {
  return (
    <div className="board" role="list" aria-label="Hovets bräde">
      {seats.map((s, i) => (
        <div
          key={s.office_id}
          role="listitem"
          className={`sq${(i + Math.floor(i / 4)) % 2 ? " dark" : ""}${s.holder_name ? "" : " vacant"}`}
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
        </div>
      ))}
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
  onChanged: () => void;
}) {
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
          <CourtBoard seats={props.board} />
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
            <div className="mk-float">
              <div className="overline">Presentera dig vid hovet</div>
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
        <h2 className="t-ui-heading">Påbud</h2>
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
