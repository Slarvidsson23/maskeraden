import { RECOGNITION_HELP, RECOGNITION_LEVELS } from "@maskeraden/rules-engine";
import { useMultiplayer } from "../lib/mode.ts";
import { useProfile } from "../lib/moduler.ts";
import { Term } from "../shell/Term.tsx";
import { RecognitionEye, Tag } from "@maskeraden/ui";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { Contact } from "../lib/game.ts";
import type { KnowledgeEntry, Link } from "../lib/pilot.ts";
import { KnowledgeList } from "./PilotPanels.tsx";
import { BlackmailPanel, SecretsActions } from "./Hemligheter.tsx";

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
  const giovanni = useProfile().era !== "nutid";
  const [editing, setEditing] = useState<string | null>(null);
  const multiplayer = useMultiplayer();
  const [nickname, setNickname] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Med många kontakter: sök och ordning. Sökningen gäller bara det du själv ser och har skrivit.
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<"recent" | "known">("recent");
  const [kind, setKind] = useState<"all" | "named" | "face" | "noted">("all");
  const q = query.trim().toLowerCase();
  const KINDS = [
    { id: "all", label: "Alla" },
    { id: "named", label: "Vet namnet" },
    { id: "face", label: "Bara ansiktet" },
    { id: "noted", label: "Med anteckning" },
  ] as const;
  const shown = props.contacts
    ?.filter((c) =>
      kind === "named" ? c.name_known : kind === "face" ? !c.name_known : kind === "noted" ? !!c.note : true,
    )
    .filter(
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
      <p className="t-prose-small muted" style={{ maxWidth: 680, marginTop: 0 }}>
        {giovanni
          ? "Det du vet om andra står under varje person. Det växer för varje gång ni möts: första gången ser du hur de ser ut, sedan lär du dig vad de vill och vad de döljer."
          : "Det du vet om andra står under varje person. Mer får du veta genom att skugga dem: var de jagar, var de bor, vad de äger och vem bland de levande de håller av. Det du vet kan du pressa dem med, eller sälja, eller ge till hovet som bevis."}
      </p>
      {multiplayer && (
        <BlackmailPanel client={props.client} characterId={props.characterId} onChanged={props.onChanged} />
      )}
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
      {(props.contacts?.length ?? 0) > 0 && (
        <div className="tags" role="group" aria-label="Visa kontakter" style={{ marginBottom: 12 }}>
          {KINDS.map((k) => (
            <button
              key={k.id}
              className={`btn btn-quiet filter-chip${kind === k.id ? " on" : ""}`}
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
            >
              {k.label}
            </button>
          ))}
        </div>
      )}
      <ul className="contacts">
        {shown?.map((c) => {
          const name = c.name_known ? c.display_name : null;
          // Ett namn rollen tror sig veta, ur hennes egna kunskapsposter.
          const guessed = name
            ? null
            : ((props.entries ?? []).find((e) => e.persona_id === c.persona_id && e.field === "namn")
                ?.value ?? null);
          return (
            <li key={c.persona_id} className={`mk-card lift edge accent-${c.name_known ? "brass" : "muted"}`}>
              <div className="mk-row" style={{ justifyContent: "space-between" }}>
                <div>
                  <div className="tags" style={{ marginBottom: 4 }}>
                    {c.name_known ? (
                      <Tag tone="brass" icon="epithet">
                        Vet namnet
                      </Tag>
                    ) : (
                      <Tag tone="muted" icon="eye">
                        Bara ansiktet
                      </Tag>
                    )}
                    {c.level >= 4 && (
                      <Tag tone="frost" icon="handshake">
                        Ni har gjort saker ihop
                      </Tag>
                    )}
                    {c.note && (
                      <Tag tone="moon" icon="lore">
                        Din anteckning
                      </Tag>
                    )}
                    {(props.entries ?? []).some((e) => e.persona_id === c.persona_id) && (
                      <Tag tone="amber" icon="rumor">
                        Du vet något
                      </Tag>
                    )}
                  </div>
                  <div className="t-title" style={{ fontSize: 22 }}>
                    {c.nickname ? `${c.nickname}` : (name ?? cap(c.short_desc))}
                  </div>
                  {c.nickname && (name || c.short_desc) && (
                    <div className="t-ui-caption muted">{name ?? c.short_desc}</div>
                  )}
                  {guessed && <div className="t-ui-caption">Du tror att hen heter {guessed}.</div>}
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
              <SecretsActions
                client={props.client}
                characterId={props.characterId}
                personaId={c.persona_id}
                name={c.nickname ?? name ?? c.short_desc}
                entries={props.entries ?? []}
                canPress={multiplayer}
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
