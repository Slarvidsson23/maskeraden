import { RECOGNITION_HELP, RECOGNITION_LEVELS } from "@maskeraden/rules-engine";
import { Term } from "../shell/Term.tsx";
import { RecognitionEye } from "@maskeraden/ui";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { Contact } from "../lib/game.ts";
import type { KnowledgeEntry, Link } from "../lib/pilot.ts";
import { KnowledgeList } from "./PilotPanels.tsx";

const LEVEL_TEXT = ["Okänd", "Sedd", "Sedd igen", "Pratat", "Interagerat", "Känd"];

/** Kontaktboken: de personas rollpersonen känner igen, med egna smeknamn och anteckningar. */
export function ContactsView(props: {
  client: SupabaseClient;
  characterId: string;
  contacts: Contact[] | null;
  entries?: KnowledgeEntry[];
  links?: Link[];
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Med många kontakter: sök och ordning. Sökningen gäller bara det du själv ser och har skrivit.
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<"recent" | "known">("recent");
  const q = query.trim().toLowerCase();
  const shown = props.contacts
    ?.filter(
      (c) =>
        !q ||
        [c.name_known ? c.display_name : "", c.short_desc, c.nickname ?? "", c.note ?? "", c.epithet ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q),
    )
    .sort((a, b) =>
      order === "known"
        ? b.level - a.level
        : String(b.last_seen_at ?? "").localeCompare(String(a.last_seen_at ?? "")),
    );

  async function save(personaId: string) {
    // Den enda skrivning klienten gör själv: egna anteckningar i den egna kontaktboken (RLS släpper bara dessa kolumner).
    const { error: e } = await props.client
      .from("recognition")
      .update({ nickname: nickname.trim() || null, note: note.trim() || null, noted: !!note.trim() })
      .eq("observer_character_id", props.characterId)
      .eq("persona_id", personaId);
    if (e) setError("Det gick inte att spara.");
    else {
      setEditing(null);
      props.onChanged();
    }
  }

  return (
    <section>
      <div className="overline">Kontaktbok</div>
      <h1 className="t-display-l" style={{ margin: "6px 0 16px" }}>
        De du känner igen
      </h1>
      {props.contacts === null && <p className="muted">Hämtar…</p>}
      {props.contacts?.length === 0 && (
        <p className="t-prose muted">
          Ingen än. Gå ut i natten och möt någon. Den som presenterar sig blir ihågkommen.
        </p>
      )}
      {(props.contacts?.length ?? 0) > 6 && (
        <div className="mk-row" style={{ gap: 8, margin: "0 0 12px", flexWrap: "wrap" }}>
          <input
            className="field"
            type="search"
            placeholder="Sök på namn, beskrivning eller anteckning"
            aria-label="Sök i kontaktboken"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ minWidth: 280 }}
          />
          <select
            className="field"
            aria-label="Ordning"
            value={order}
            onChange={(e) => setOrder(e.target.value as "recent" | "known")}
          >
            <option value="recent">Senast sedda först</option>
            <option value="known">Bäst kända först</option>
          </select>
        </div>
      )}
      <ul className="contacts">
        {shown?.map((c) => {
          const name = c.name_known ? c.display_name : null;
          return (
            <li key={c.persona_id} className="mk-card">
              <div className="mk-row" style={{ justifyContent: "space-between" }}>
                <div>
                  <div className="t-title" style={{ fontSize: 22 }}>
                    {c.nickname ? `${c.nickname}` : (name ?? cap(c.short_desc))}
                  </div>
                  {c.nickname && (name || c.short_desc) && (
                    <div className="t-ui-caption muted">{name ?? c.short_desc}</div>
                  )}
                  {name && c.epithet && <div className="t-epithet muted">{c.epithet}</div>}
                  {name && <div className="t-prose-small muted">{c.short_desc}</div>}
                </div>
                <span className="mk-col" style={{ alignItems: "flex-end", gap: 4 }}>
                  <Term
                    title={`Igenkänning: ${RECOGNITION_LEVELS[Math.min(5, Math.max(0, c.level))]!.name}`}
                    text={RECOGNITION_HELP}
                    extra={RECOGNITION_LEVELS[Math.min(5, Math.max(0, c.level))]!.text}
                  >
                    <RecognitionEye level={Math.min(5, Math.max(0, c.level)) as 0 | 1 | 2 | 3 | 4 | 5} />
                  </Term>
                  <span className="t-ui-caption muted">{LEVEL_TEXT[c.level] ?? ""}</span>
                </span>
              </div>
              {c.note && editing !== c.persona_id && <p className="t-prose-small">{c.note}</p>}
              <KnowledgeList
                client={props.client}
                characterId={props.characterId}
                personaId={c.persona_id}
                entries={props.entries ?? []}
                links={props.links ?? []}
                onChanged={props.onChanged}
              />
              {editing === c.persona_id ? (
                <div className="mk-col" style={{ marginTop: 8 }}>
                  <label className="mk-col">
                    <span className="t-ui-label">Ditt namn på personen</span>
                    <input
                      className="field"
                      value={nickname}
                      maxLength={40}
                      onChange={(e) => setNickname(e.target.value)}
                    />
                  </label>
                  <label className="mk-col">
                    <span className="t-ui-label">Anteckning</span>
                    <textarea
                      className="field"
                      rows={3}
                      value={note}
                      maxLength={1000}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </label>
                  {error && (
                    <p role="alert" className="t-blood">
                      {error}
                    </p>
                  )}
                  <div className="mk-row">
                    <button className="btn btn-quiet" onClick={() => setEditing(null)}>
                      Avbryt
                    </button>
                    <button className="btn" onClick={() => save(c.persona_id)}>
                      Spara
                    </button>
                  </div>
                </div>
              ) : (
                <span className="mk-row">
                  <button
                    className="btn btn-quiet"
                    onClick={async () => {
                      if (
                        !window.confirm(
                          "Blockera? Det gäller alla rollpersoner på samma konto, utan att avslöja vilka.",
                        )
                      )
                        return;
                      const r = await callFn(
                        props.client,
                        "characters/block",
                        { personaId: c.persona_id, block: true },
                        { characterId: props.characterId },
                      );
                      setError(r.ok ? null : r.error.detail);
                      if (r.ok) props.onChanged();
                    }}
                  >
                    Blockera
                  </button>
                  <button
                    className="btn btn-quiet"
                    onClick={() => {
                      setEditing(c.persona_id);
                      setNickname(c.nickname ?? "");
                      setNote(c.note ?? "");
                    }}
                  >
                    Anteckna
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const cap = (t: string) => (t ? t[0]!.toUpperCase() + t.slice(1) : t);
