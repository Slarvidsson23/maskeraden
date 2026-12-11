import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { Contact } from "../lib/game.ts";
import {
  useBoard,
  usePlaceHints,
  type Clue,
  type KnowledgeEntry,
  type Link,
  type MyPersona,
  type PublicScenario,
  type Sanction,
} from "../lib/pilot.ts";
import { when } from "../lib/templates.ts";

const who = (c: Contact) => c.nickname ?? c.display_name ?? c.short_desc;

/* ---------- På platsen: undersöka, bjuda in och anslagstavlan ---------- */

export function ScenePanel(props: {
  client: SupabaseClient;
  characterId: string;
  sceneId: string;
  placeId: string;
  contacts: Contact[];
  onChanged: () => void;
}) {
  const [tick, setTick] = useState(0);
  const hints = usePlaceHints(props.client, props.characterId, props.placeId, tick);
  const board = useBoard(props.client, props.characterId, props.placeId, tick);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState("");
  const [note, setNote] = useState("");
  const call = async (path: string, body: unknown) => {
    setBusy(true);
    const r = await callFn<Record<string, unknown>>(props.client, path, body, {
      characterId: props.characterId,
    });
    setBusy(false);
    setTick((t) => t + 1);
    if (r.ok) props.onChanged();
    return r;
  };
  return (
    <section className="mk-col" style={{ gap: 16, marginTop: 24 }}>
      <div className="mk-card mk-col">
        <h2 className="t-ui-heading">Undersök platsen</h2>
        {hints.map((h) => (
          <p key={h} className="t-prose-small" style={{ margin: 0 }}>
            {h}
          </p>
        ))}
        <p className="t-ui-caption muted">En timme. Du vet inte i förväg om det finns något att hitta.</p>
        <button
          className="btn btn-quiet"
          disabled={busy}
          onClick={async () => {
            const r = await call("city/search", { sceneId: props.sceneId });
            if (!r.ok) return setMsg(r.error.detail);
            const found = (r.data.found ?? []) as { title: string; body: string }[];
            setMsg(
              found.length
                ? found.map((f) => `${f.title}: ${f.body}`).join("\n\n")
                : ((r.data.lead as string | null) ?? "Du letar en timme utan att hitta något."),
            );
          }}
        >
          Undersök
        </button>
        {msg && (
          <p className="t-prose-small" role="status" style={{ whiteSpace: "pre-wrap" }}>
            {msg}
          </p>
        )}
      </div>

      <div className="mk-card mk-col">
        <h2 className="t-ui-heading">Bjud in hit</h2>
        <div className="mk-row">
          <select
            className="field"
            value={invite}
            onChange={(e) => setInvite(e.target.value)}
            aria-label="Vem"
          >
            <option value="">Vem …</option>
            {props.contacts
              .filter((c) => c.name_known)
              .map((c) => (
                <option key={c.persona_id} value={c.persona_id}>
                  {who(c)}
                </option>
              ))}
          </select>
          <button
            className="btn btn-quiet"
            disabled={!invite || busy}
            onClick={async () => {
              const r = await call("scenes/invite", { sceneId: props.sceneId, personaId: invite });
              setMsg(r.ok ? "Inbjudan är skickad. Hen får veta var du är." : r.error.detail);
            }}
          >
            Skicka bud
          </button>
        </div>
      </div>

      <div className="mk-card mk-col">
        <h2 className="t-ui-heading">Anslagstavlan</h2>
        <div className="mk-row">
          <input
            className="field grow"
            maxLength={1000}
            placeholder="En lapp under det namn du bär nu"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button
            className="btn btn-quiet"
            disabled={note.trim().length < 3 || busy}
            onClick={async () => {
              const r = await call("messages/board/post", { placeId: props.placeId, body: note });
              if (r.ok) setNote("");
              else setMsg(r.error.detail);
            }}
          >
            Sätt upp
          </button>
        </div>
        {board.length === 0 && <p className="t-prose-small muted">Tavlan är tom.</p>}
        {board.map((b) => (
          <div key={b.id} className="mk-row" style={{ justifyContent: "space-between" }}>
            <span className="t-prose-small">
              ”{b.body}”{" "}
              <span className="muted">
                {b.mine ? "du" : b.author}, {when(b.created_at)}
              </span>
            </span>
            {b.mine && (
              <button
                className="btn btn-quiet"
                onClick={() => call("messages/board/remove", { postId: b.id })}
              >
                Ta ned
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Personas: alias, förklädnad och mask ---------- */

const KIND_TEXT: Record<string, string> = {
  base: "eget ansikte",
  mundane_disguise: "förklädnad",
  obfuscate_mask: "Obfuscate-mask",
};

export function PersonasPanel(props: {
  client: SupabaseClient;
  characterId: string;
  personas: MyPersona[];
  canMask: boolean;
  onChanged: () => void;
}) {
  const [f, setF] = useState({
    name: "",
    shortDesc: "",
    description: "",
    cover: "none" as "none" | "disguise" | "mask",
  });
  const [msg, setMsg] = useState<string | null>(null);
  const call = async (path: string, body: unknown) => {
    const r = await callFn<Record<string, unknown>>(props.client, path, body, {
      characterId: props.characterId,
    });
    if (r.ok) props.onChanged();
    return r;
  };
  return (
    <section style={{ marginTop: 40 }}>
      <h2 className="t-display-l" style={{ fontSize: 28 }}>
        Namn och ansikten
      </h2>
      <p className="t-prose-small muted" style={{ maxWidth: 600 }}>
        Ett alias med ditt eget ansikte känns igen av den som sett dig förut: hen får en misstanke om att ni
        är samma person. En förklädnad gör det svårare. Bara Obfuscate 3 hindrar igenkänning helt, och bara
        Auspex ser igenom den. Man byter inte namn mitt i en scen.
      </p>
      {msg && (
        <p className="t-prose-small" role="status">
          {msg}
        </p>
      )}
      {props.personas.map((p) => (
        <div
          key={p.id}
          className="mk-card mk-row"
          style={{ justifyContent: "space-between", flexWrap: "wrap" }}
        >
          <span>
            <b>{p.display_name}</b> <span className="muted">{p.short_desc}</span>{" "}
            <span className="t-ui-caption">· {p.is_primary ? "ditt namn" : KIND_TEXT[p.kind]}</span>
          </span>
          {p.active ? (
            <span className="chip chip-brass">Bärs nu</span>
          ) : (
            <button
              className="btn btn-quiet"
              onClick={async () => {
                const r = await call("characters/persona", { personaId: p.is_primary ? null : p.id });
                setMsg(r.ok ? null : r.error.detail);
              }}
            >
              Bär
            </button>
          )}
        </div>
      ))}
      <div className="mk-card mk-col" style={{ maxWidth: 560 }}>
        <div className="t-ui-label">Nytt alias</div>
        <input
          className="field"
          placeholder="Namn"
          maxLength={60}
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
        <input
          className="field"
          placeholder="Det andra ser innan de vet namnet"
          maxLength={140}
          value={f.shortDesc}
          onChange={(e) => setF({ ...f, shortDesc: e.target.value })}
        />
        <select
          className="field"
          value={f.cover}
          onChange={(e) => setF({ ...f, cover: e.target.value as "none" | "disguise" | "mask" })}
          aria-label="Ansikte"
        >
          <option value="none">Med mitt eget ansikte</option>
          <option value="disguise">Förklädd (Manipulation + Performance)</option>
          {props.canMask && <option value="mask">Obfuscate 3: ett annat ansikte</option>}
        </select>
        {f.cover !== "none" && (
          <textarea
            className="field"
            rows={2}
            placeholder="Hur du ser ut"
            maxLength={1000}
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
          />
        )}
        <button
          className="btn"
          disabled={f.name.trim().length < 2 || f.shortDesc.trim().length < 3}
          onClick={async () => {
            const r = await call("characters/alias", f);
            if (!r.ok) return setMsg(r.error.detail);
            setMsg(
              r.data.quality
                ? `Aliaset finns. Förklädnaden är ${String(r.data.quality)}.`
                : "Aliaset finns. Välj Bär när du vill använda det.",
            );
            setF({ name: "", shortDesc: "", description: "", cover: "none" });
          }}
        >
          Skapa
        </button>
      </div>
    </section>
  );
}

/* ---------- Kontaktbokens uppgifter och misstankar ---------- */

const CERTAINTY: Record<string, string> = {
  confirmed: "bekräftat",
  claimed: "påstått",
  suspicion: "misstanke",
};

export function KnowledgeList(props: {
  client: SupabaseClient;
  characterId: string;
  personaId: string;
  entries: KnowledgeEntry[];
  links: Link[];
  onChanged: () => void;
}) {
  const mine = props.entries.filter((e) => e.persona_id === props.personaId);
  const links = props.links.filter((l) => l.a === props.personaId || l.b === props.personaId);
  const [f, setF] = useState({ field: "namn", value: "" });
  return (
    <div className="mk-col" style={{ gap: 4, marginTop: 6 }}>
      {mine.map((e, i) => (
        <div key={i} className="t-prose-small">
          {e.field[0]!.toUpperCase() + e.field.slice(1)}: {e.value}{" "}
          <span className="muted">
            ({CERTAINTY[e.certainty]}, {e.source})
          </span>
        </div>
      ))}
      {links.map((l, i) => (
        <div key={i} className="t-prose-small">
          {l.certainty === "confirmed" ? "Samma person som " : "Kan vara samma person som "}
          {l.a === props.personaId ? l.b_label : l.a_label} <span className="muted">({l.source})</span>
        </div>
      ))}
      <div className="mk-row">
        <select
          className="field"
          value={f.field}
          onChange={(e) => setF({ ...f, field: e.target.value })}
          aria-label="Fält"
        >
          {[
            "namn",
            "klan",
            "sekt",
            "ämbete",
            "tillhåll",
            "sire",
            "generation",
            "väsen",
            "alias",
            "övrigt",
          ].map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
        <input
          className="field grow"
          placeholder="Det du tror"
          maxLength={200}
          value={f.value}
          onChange={(e) => setF({ ...f, value: e.target.value })}
        />
        <button
          className="btn btn-quiet"
          disabled={!f.value.trim()}
          onClick={async () => {
            const r = await callFn(
              props.client,
              "characters/knowledge",
              { personaId: props.personaId, field: f.field, value: f.value, certainty: "suspicion" },
              { characterId: props.characterId },
            );
            if (r.ok) {
              setF({ ...f, value: "" });
              props.onChanged();
            }
          }}
        >
          Anteckna
        </button>
      </div>
    </div>
  );
}

/* ---------- I natt: scenarier, ledtrådar och sanktioner ---------- */

export function ScenarioCards(props: { scenarios: PublicScenario[]; clues: Clue[] }) {
  if (props.scenarios.length === 0 && props.clues.length === 0) return null;
  return (
    <>
      <div className="overline" style={{ marginTop: 32 }}>
        I staden
      </div>
      <div className="mk-col" style={{ maxWidth: 640, marginTop: 8 }}>
        {props.scenarios.map((s) => (
          <article key={s.id} className="mk-card">
            <div className="t-title" style={{ fontSize: 22 }}>
              {s.title}
            </div>
            <p className="t-prose-small">{s.summary}</p>
            {s.question && <p className="t-prose-small muted">{s.question}</p>}
            {s.clocks.map((c) => (
              <div key={c.label} className="mk-row" style={{ gap: 8 }}>
                <span className="t-ui-label">{c.label}</span>
                <progress max={c.steps} value={c.value} aria-label={`${c.value} av ${c.steps}`} />
              </div>
            ))}
            {s.status !== "active" && <div className="t-ui-caption muted">Avgjort</div>}
          </article>
        ))}
        {props.clues.length > 0 && (
          <div className="mk-card">
            <div className="t-ui-label">Det du har hittat</div>
            {props.clues.map((c) => (
              <p key={c.title} className="t-prose-small">
                <b>{c.title}</b> ({c.place}): {c.body}
              </p>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function SanctionBanner(props: { sanctions: Sanction[] }) {
  if (props.sanctions.length === 0) return null;
  return (
    <div className="mk-ooc" role="alert" style={{ marginBottom: 16 }}>
      {props.sanctions.map((s, i) => (
        <p key={i} style={{ margin: 0 }}>
          {s.kind === "warning"
            ? "Varning från spelledningen: "
            : s.kind === "ban"
              ? "Ditt konto är avstängt: "
              : `Ditt konto är avstängt till ${when(s.until ?? "")}: `}
          {s.reason}
        </p>
      ))}
    </div>
  );
}
