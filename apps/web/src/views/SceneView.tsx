import { RecognitionEye } from "@maskeraden/ui";
import { useMultiplayer } from "../lib/mode.ts";
import { useProfile } from "../lib/moduler.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { RECOGNITION_HELP, RECOGNITION_LEVELS } from "@maskeraden/rules-engine";
import { callFn } from "../lib/api.ts";
import { Term } from "../shell/Term.tsx";
import { rpc } from "../lib/rpc.ts";
import { ConflictPanel, ConflictStart } from "./Konflikt.tsx";
import type { Place, ResponseWindow, SceneInfo, SceneParticipant } from "../lib/game.ts";
import type { StoryListItem } from "../lib/city.ts";
import { byRelevance, placesNow, STATE_LABEL } from "../lib/platslage.ts";
import { TRACE_LABEL, type PersonTrace } from "../lib/foljder.ts";
import { CHOICE_LABEL, POWER_LABEL, render, type Observation } from "../lib/templates.ts";

type Mode = "say" | "emote" | "whisper" | "rumor";
const MODE_LABEL: Record<Mode, string> = { say: "Säg", emote: "Gestalta", whisper: "Viska", rumor: "Rykte" };
/** Vad varje sätt att tala gör. Visas när du håller muspekaren över fliken och under fältet. */
export const MODE_HELP: Record<Mode, string> = {
  say: "Det din rollperson säger högt. Alla som uppfattar dig hör det. Välj någon för att rikta orden till hen.",
  emote:
    "Det din rollperson gör, skrivet som en scenanvisning: ”tänder en cigarett och ser bort mot dörren”. Alla som ser dig ser det.",
  whisper: "Bara den du viskar till hör orden. Andra i rummet kan se att du viskar, men inte vad.",
  rumor: "Något du för vidare som hörsägen. Det står inte i scenens logg men kan spridas i staden.",
};

/**
 * Platser att gå till, med det som är aktuellt i natt först: trådens nästa steg, där någon går att tala med, där
 * berättelser väntar (genomspelningarna 12 dec).
 */
export function PlacesView(props: {
  places: Place[];
  onEnter: (placeId: string, hidden?: boolean) => void;
  busy: boolean;
  /** Obfuscate 2: kan gå in osedd. */
  canHide?: boolean;
  /** Berättelserna i natt, för platsens läge. */
  stories?: StoryListItem[] | null;
  /** Det rollen senast såg hända med någon på platsen. */
  traces?: Record<string, PersonTrace>;
}) {
  const now = placesNow(
    props.places.map((p) => p.slug),
    props.stories,
  );
  const ordered = byRelevance(props.places, now);
  const profile = useProfile();
  return (
    <section id="mal-platser" tabIndex={-1} style={{ scrollMarginTop: 16 }}>
      <div className="overline">{profile.era === "nutid" ? "Vinterhamn" : profile.eraName}</div>
      <h2 className="t-display-l" style={{ margin: "6px 0 16px" }}>
        Vart går du i natt?
      </h2>
      <div className="card-grid">
        {ordered.map((p) => (
          <div
            key={p.id}
            data-lots={`plats-${p.slug}`}
            className={`mk-card place card-with-foot place-now-${now[p.slug]?.state ?? "tyst"}${p.is_elysium ? " elysium" : ""}`}
          >
            <div className="mk-row" style={{ justifyContent: "space-between", gap: 8 }}>
              <span className="overline">
                {p.is_elysium ? "Elysium" : p.kind === "club" ? "Klubb" : "Plats"}
              </span>
              {now[p.slug] && now[p.slug]!.state !== "tyst" && (
                <span className={`chip place-now-chip place-now-chip-${now[p.slug]!.state}`}>
                  {STATE_LABEL[now[p.slug]!.state]}
                </span>
              )}
            </div>
            <h3 className="t-display-l" style={{ fontSize: 26, lineHeight: "30px", margin: 0 }}>
              {p.name}
            </h3>
            <div className="t-prose-emote muted" style={{ fontSize: 15 }}>
              {p.mood}
            </div>
            {now[p.slug] && (
              <p className="t-ui-body place-now-reason" style={{ margin: "8px 0 0" }}>
                {now[p.slug]!.reason}
                {now[p.slug]!.cheapest !== null &&
                  (now[p.slug]!.cheapest === 0
                    ? " Något här kostar ingen tid."
                    : ` Från ${now[p.slug]!.cheapest} ${now[p.slug]!.cheapest === 1 ? "timme" : "timmar"}.`)}
              </p>
            )}
            {props.traces?.[p.slug] && (
              <p
                className={`t-ui-body place-trace place-trace-${props.traces[p.slug]!.kind}`}
                style={{ margin: "8px 0 0" }}
              >
                <span className="place-trace-label">Senast du var här: </span>
                {props.traces[p.slug]!.person} {TRACE_LABEL[props.traces[p.slug]!.kind]}.{" "}
                {props.traces[p.slug]!.note}
              </p>
            )}
            {p.description && (
              <p className="t-prose-small muted" style={{ margin: "8px 0 0" }}>
                {p.description}
              </p>
            )}
            {/* Det ofredade är det vanliga och behöver ingen röd etikett; det fredade är undantaget (genomspelningen 12 dec). */}
            {p.is_elysium && (
              <div className="mk-row" style={{ flexWrap: "wrap", gap: 6, margin: "10px 0" }}>
                <span className="chip chip-brass">Fredat</span>
              </div>
            )}
            <span className="card-foot">
              <button
                className="btn"
                disabled={props.busy}
                aria-label={`Gå in på ${p.name}`}
                onClick={() => props.onEnter(p.id)}
              >
                Gå in
              </button>
              {props.canHide && (
                <button
                  className="btn btn-quiet"
                  disabled={props.busy}
                  aria-label={`Gå in osedd på ${p.name}`}
                  onClick={() => props.onEnter(p.id, true)}
                >
                  Gå in osedd
                </button>
              )}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Countdown({ deadline }: { deadline: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.round((new Date(deadline).getTime() - now) / 1000));
  return (
    <span className="t-mono t-amber" aria-label={`${left} sekunder kvar`}>
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </span>
  );
}

/** Svarskortet: något griper tag i dig. Bara giltiga val visas. */
export function ResponseCard(props: {
  window: ResponseWindow;
  onAnswer: (choice: string) => void;
  busy: boolean;
}) {
  const w = props.window;
  return (
    <div className="mk-float mk-urgent response" role="alertdialog" aria-labelledby={`rw-${w.id}`}>
      <div className="mk-row" style={{ justifyContent: "space-between" }}>
        <span id={`rw-${w.id}`} className="overline">
          Något griper tag i dig
        </span>
        <Countdown deadline={w.deadline} />
      </div>
      <p className="t-prose" style={{ margin: "8px 0" }}>
        {w.view.power === "presence.awe"
          ? `Du kan inte låta bli att se på ${w.view.from}.`
          : `${w.view.from} möter din blick och säger: ”${w.view.text ?? ""}”.`}
      </p>
      {w.choices.map((c) => (
        <button
          key={c}
          className={`btn opt${c === "content_limit" ? " btn-quiet" : ""}`}
          disabled={props.busy}
          onClick={() => props.onAnswer(c)}
        >
          {CHOICE_LABEL[c]?.label ?? c}
          <small>{CHOICE_LABEL[c]?.help}</small>
        </button>
      ))}
      <p className="t-ui-caption muted" style={{ marginBottom: 0 }}>
        Svarar du inte gäller ”{CHOICE_LABEL[w.default_choice]?.label}”.
      </p>
    </div>
  );
}

interface PreviewData {
  name: string;
  poolLabel: string;
  difficulty: number | null;
  chance: { success: number; label: string } | null;
  seenBy: string;
  risks: string[];
  cost: { willpower: number; blood?: number };
}

const POWERS: { id: string; discipline: string; level: number }[] = [
  { id: "dominate.command", discipline: "dominate", level: 1 },
  { id: "dominate.mesmerize", discipline: "dominate", level: 2 },
  { id: "presence.awe", discipline: "presence", level: 1 },
  { id: "presence.dread_gaze", discipline: "presence", level: 2 },
  { id: "auspex.aura_perception", discipline: "auspex", level: 2 },
  { id: "animalism.quell", discipline: "animalism", level: 3 },
  { id: "dementation.passion", discipline: "dementation", level: 1 },
  { id: "dementation.haunting", discipline: "dementation", level: 2 },
  { id: "dementation.eyes_of_chaos", discipline: "dementation", level: 3 },
  { id: "thaumaturgy.taste", discipline: "thaumaturgy", level: 1 },
  { id: "thaumaturgy.blood_rage", discipline: "thaumaturgy", level: 2 },
];

/** Handlingskortet för en Discipline mot en annan persona i scenen. */
export function DisciplineCard(props: {
  client: SupabaseClient;
  characterId: string;
  sceneId: string;
  target: SceneParticipant;
  disciplines: Record<string, number>;
  onClose: () => void;
  onDone: (result: ActionResult) => void;
}) {
  const usable = POWERS.filter((p) => (props.disciplines[p.discipline] ?? 0) >= p.level);
  const [powerId, setPowerId] = useState(usable[0]?.id ?? "");
  const [text, setText] = useState("");
  const [willpower, setWillpower] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const key = useRef(crypto.randomUUID());

  const body = useMemo(
    () => ({
      sceneId: props.sceneId,
      targetPersonaId: props.target.persona_id,
      powerId,
      text: powerId.startsWith("dominate.") ? text : undefined,
      willpower,
    }),
    [props.sceneId, props.target.persona_id, powerId, text, willpower],
  );

  useEffect(() => {
    if (!powerId || (powerId.startsWith("dominate.") && !text.trim())) {
      setPreview(null);
      return;
    }
    let live = true;
    const t = setTimeout(async () => {
      const r = await callFn<PreviewData>(props.client, "actions/preview", body, {
        characterId: props.characterId,
      });
      if (!live) return;
      if (r.ok) {
        setPreview(r.data);
        setError(null);
      } else {
        setPreview(null);
        setError(r.error.detail);
      }
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [body, powerId, text, props.client, props.characterId]);

  async function use() {
    setBusy(true);
    const r = await callFn(props.client, "actions", body, {
      characterId: props.characterId,
      idempotencyKey: key.current,
    });
    setBusy(false);
    if (r.ok) props.onDone(r.data as ActionResult);
    else setError(r.error.detail);
  }

  if (usable.length === 0)
    return (
      <div className="mk-float action-card">
        <p>Du har ingen förmåga som går att använda på {props.target.label} än.</p>
        <p className="t-ui-caption muted">
          Det som går att använda på någon i en scen just nu:{" "}
          {POWERS.map(
            (p) => `${POWER_LABEL[p.id]} (${DISC_NAME[p.discipline] ?? p.discipline} ${p.level})`,
          ).join(", ")}
          . Du kan alltid tala till hen, viska eller gestalta.
        </p>
        <button className="btn btn-quiet" onClick={props.onClose}>
          Stäng
        </button>
      </div>
    );

  return (
    <div className="mk-float action-card" role="dialog" aria-label="Använd förmåga">
      <div className="overline">Använd förmåga</div>
      <div className="mk-row" style={{ flexWrap: "wrap", gap: 6, margin: "8px 0" }}>
        {usable.map((p) => (
          <button
            key={p.id}
            className={`chip${p.id === powerId ? " chip-brass" : ""}`}
            onClick={() => setPowerId(p.id)}
            aria-pressed={p.id === powerId}
          >
            {POWER_LABEL[p.id]}
          </button>
        ))}
      </div>
      <div className="t-ui-body">
        Mål: <b>{props.target.label}</b>
      </div>
      {powerId === "dominate.command" && (
        <label className="mk-col" style={{ marginTop: 8 }}>
          <span className="t-ui-label">Befallningen</span>
          <input
            className="field t-prose-emote"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={40}
            placeholder="Stanna."
          />
          <span className="t-ui-caption muted">Högst tre ord. Aldrig något som skadar målet självt.</span>
        </label>
      )}
      {powerId === "dominate.mesmerize" && (
        <label className="mk-col" style={{ marginTop: 8 }}>
          <span className="t-ui-label">Kommandot, med utlösare</span>
          <textarea
            className="field t-prose-emote"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={400}
            placeholder="När klockan slår tolv går du till kaj 4 och väntar."
          />
          <span className="t-ui-caption muted">
            Högst 40 ord. Gäller tills utlösaren inträffat eller scenen tar slut. Aldrig något som skadar
            målet självt.
          </span>
        </label>
      )}
      {preview && (
        <dl className="kv">
          <dt>Pott</dt>
          <dd className="t-mono">{preview.poolLabel}</dd>
          <dt>Svårighet</dt>
          <dd className="t-mono">{preview.difficulty ?? "okänd för dig"}</dd>
          <dt>Chans</dt>
          <dd>{preview.chance ? preview.chance.label : "Okänd"}</dd>
          <dt>Ser det</dt>
          <dd>{preview.seenBy}</dd>
          {preview.risks.map((r) => (
            <dd key={r} className="t-amber" style={{ gridColumn: "1 / -1" }}>
              {r}
            </dd>
          ))}
        </dl>
      )}
      <label className="mk-row" style={{ margin: "8px 0" }}>
        <input type="checkbox" checked={willpower} onChange={(e) => setWillpower(e.target.checked)} />
        <span>Spendera 1 Vilja för en säker framgång</span>
      </label>
      {error && (
        <p role="alert" className="t-blood" style={{ margin: "4px 0" }}>
          {error}
        </p>
      )}
      <div className="mk-row" style={{ justifyContent: "flex-end" }}>
        <button className="btn btn-quiet" onClick={props.onClose}>
          Avbryt
        </button>
        <button className="btn btn-primary" disabled={busy || !preview} onClick={use}>
          {busy ? "…" : powerId.startsWith("dominate.") ? "Säg det" : "Använd"}
        </button>
      </div>
    </div>
  );
}

const DISC_NAME: Record<string, string> = {
  auspex: "Auspex",
  dominate: "Dominate",
  presence: "Presence",
  animalism: "Animalism",
  dementation: "Dementation",
  thaumaturgy: "Thaumaturgy",
};

export interface ActionResult {
  action_id: string;
  result?: { power: string; took: boolean; roll?: { dice?: number[]; result?: string } };
}

/** Vad som just hände när du använde en förmåga, och vad du kan göra härnäst. */
function Outcome(props: {
  outcome: { result: ActionResult; target: SceneParticipant };
  feed: Observation[];
  onSay: () => void;
  onWhisper: () => void;
  onAgain: () => void;
  onClose: () => void;
}) {
  const { result, target } = props.outcome;
  const line = props.feed.find((o) => o.params.action_id === result.action_id);
  const took = result.result?.took;
  const dice = result.result?.roll?.dice;
  return (
    <div className={`mk-card outcome ${took ? "outcome-took" : "outcome-failed"}`} role="status">
      <div className="mk-row" style={{ justifyContent: "space-between" }}>
        <span className="overline">
          {POWER_LABEL[result.result?.power ?? ""] ?? "Förmåga"} · {took ? "det tog" : "det tog inte"}
        </span>
        <button className="btn btn-quiet" onClick={props.onClose} aria-label="Stäng">
          ×
        </button>
      </div>
      <p className="t-prose" style={{ margin: "6px 0" }}>
        {line ? render(line).text : "Scenen svarar …"}
      </p>
      {dice && dice.length > 0 && (
        <div className="t-mono t-ui-caption muted">Tärningar: {dice.join(" · ")}</div>
      )}
      <div className="mk-row" style={{ gap: 8, flexWrap: "wrap", marginTop: 8 }}>
        <span className="t-ui-caption muted">Härnäst:</span>
        <button className="btn btn-quiet" onClick={props.onSay}>
          Säg något till {target.label}
        </button>
        <button className="btn btn-quiet" onClick={props.onWhisper}>
          Viska
        </button>
        <button className="btn btn-quiet" onClick={props.onAgain}>
          Använd en förmåga till
        </button>
      </div>
    </div>
  );
}

interface ApproachView {
  id: string;
  label: string;
  line: string;
  mode: "say" | "emote";
  why: string;
  roll?: { pool: number; poolLabel: string; difficulty: number; chance: "Små" | "Rimliga" | "Goda" };
  risk?: string;
  tags: string[];
}
interface ApproachDone {
  label: string;
  success: boolean;
  dice: number[];
  difficulty: number | null;
  insight: string | null;
}
const CHANCE_CHIP: Record<string, string> = { Små: "chip-blood", Rimliga: "chip-amber", Goda: "chip-brass" };

/**
 * Dina förslag mot den du har valt, formade av dina färdigheter och dygder. Mot en bifigur är förslaget
 * en handling med ett slag. Mot en annan spelare är det ett utkast som hamnar i skrivfältet.
 */
export function Approaches(props: {
  client: SupabaseClient;
  characterId: string;
  sceneId: string;
  target: SceneParticipant;
  /** Ändras när något har hänt i scenen: förslagen hämtas igen, så att det redan gjorda försvinner. */
  refresh?: unknown;
  onDraft: (mode: "say" | "emote", text: string) => void;
  onDone: (r: ApproachDone) => void;
}) {
  const [list, setList] = useState<ApproachView[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { client, characterId, sceneId, target, refresh } = props;
  useEffect(() => {
    let live = true;
    setError(null);
    void callFn<{ approaches: ApproachView[] }>(
      client,
      "scenes/approaches",
      { sceneId, personaId: target.persona_id },
      { characterId },
    ).then((r) => {
      if (live && r.ok) setList(r.data.approaches);
    });
    return () => {
      live = false;
    };
  }, [client, characterId, sceneId, target.persona_id, refresh]);

  async function act(a: ApproachView) {
    if (!a.roll) {
      props.onDraft(a.mode, a.line);
      return;
    }
    setBusy(true);
    setError(null);
    const r = await callFn<ApproachDone>(
      client,
      "scenes/approach",
      { sceneId, personaId: target.persona_id, approachId: a.id },
      { characterId },
    );
    setBusy(false);
    if (r.ok) props.onDone(r.data);
    else setError(r.error.detail);
  }

  if (!list) return null;
  return (
    <div className="approaches" aria-label={`Dina förslag mot ${target.label}`} role="group">
      <div className="t-ui-caption muted approaches-head">
        Dina förslag mot {target.label}
        {list.some((a) => a.roll)
          ? " · ett slag avgör hur hen tar det, en fråga hamnar i skrivfältet"
          : " · ett utkast du kan skriva om"}
      </div>
      <div className="approach-row">
        {list.map((a) => (
          <button
            key={a.id}
            type="button"
            className="approach"
            disabled={busy}
            onClick={() => act(a)}
            aria-describedby={`appr-${a.id}`}
          >
            <span className="approach-label">{a.label}</span>
            {a.roll && <span className={`chip ${CHANCE_CHIP[a.roll.chance]}`}>{a.roll.chance}</span>}
            <span className="approach-why" id={`appr-${a.id}`}>
              <span className="approach-line">{a.mode === "emote" ? `(${a.line})` : a.line}</span>
              <span>{a.why}</span>
              {a.roll && (
                <span className="t-mono">
                  {a.roll.poolLabel} mot {a.roll.difficulty}
                </span>
              )}
              {a.risk && <span className="t-amber">Risk: {a.risk}</span>}
            </span>
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="t-blood" style={{ margin: "6px 0 0" }}>
          {error}
        </p>
      )}
    </div>
  );
}

function ApproachOutcome(props: { r: ApproachDone; onClose: () => void }) {
  return (
    <div className={`mk-card outcome ${props.r.success ? "outcome-took" : "outcome-failed"}`} role="status">
      <div className="mk-row" style={{ justifyContent: "space-between" }}>
        <span className="overline">
          {props.r.label} · {props.r.success ? "det gick" : "det gick inte"}
        </span>
        <button className="btn btn-quiet" onClick={props.onClose} aria-label="Stäng">
          ×
        </button>
      </div>
      {props.r.insight && (
        <p className="t-prose" style={{ margin: "6px 0" }}>
          {props.r.insight}
        </p>
      )}
      <div className="t-mono t-ui-caption muted">
        Tärningar: {props.r.dice.join(" · ")}
        {props.r.difficulty ? ` mot ${props.r.difficulty}` : ""}. Svaret står i scenen.
      </div>
    </div>
  );
}

interface SideRoomInvite {
  id: string;
  room: string;
  from_label: string;
}

/** Inbjudningar till ett sidorum som väntar på ditt ja eller nej. */
function SideRoomInvites(props: {
  client: SupabaseClient;
  characterId: string;
  refresh: unknown;
  onMoved: () => void;
}) {
  const [list, setList] = useState<SideRoomInvite[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { client, characterId, refresh } = props;
  useEffect(() => {
    void rpc(client, "my_side_room_invites", { p_character: characterId }).then(({ data }) =>
      setList((data ?? []) as SideRoomInvite[]),
    );
  }, [client, characterId, refresh]);
  async function answer(id: string, accept: boolean) {
    setBusy(true);
    const r = await callFn(client, "scenes/side-room/answer", { inviteId: id, accept }, { characterId });
    setBusy(false);
    if (!r.ok) setError(r.error.detail);
    setList((l) => l.filter((x) => x.id !== id));
    if (r.ok && accept) props.onMoved();
  }
  if (list.length === 0 && !error) return null;
  return (
    <div className="mk-col" style={{ gap: 8, margin: "8px 0" }}>
      {list.map((i) => (
        <div key={i.id} className="mk-card response-card" role="group" aria-label={`Inbjudan till ${i.room}`}>
          <p className="t-prose" style={{ margin: "0 0 8px" }}>
            {cap(i.from_label)} vill dra sig undan med dig till <b>{i.room}</b>. De som stannar ser er gå men
            hör inte vad ni säger.
          </p>
          <div className="mk-row" style={{ gap: 8 }}>
            <button className="btn btn-primary" disabled={busy} onClick={() => answer(i.id, true)}>
              Följ med
            </button>
            <button className="btn btn-quiet" disabled={busy} onClick={() => answer(i.id, false)}>
              Stanna här
            </button>
          </div>
        </div>
      ))}
      {error && (
        <p role="alert" className="t-blood">
          {error}
        </p>
      )}
    </div>
  );
}

/** Det du kan göra mot en person i rummet. */
function PersonMenu(props: {
  person: SceneParticipant;
  onSay: () => void;
  onWhisper: () => void;
  onPower: () => void;
  onName: () => void;
  /** Saknas i enspelarläget: strid finns bara mellan spelare. */
  onAttack?: () => void;
  onClose: () => void;
}) {
  return (
    <div className="mk-col person-menu" role="menu" aria-label={`Vad gör du med ${props.person.label}?`}>
      <button role="menuitem" className="btn btn-quiet" onClick={props.onSay}>
        Tala till hen
      </button>
      <button role="menuitem" className="btn btn-quiet" onClick={props.onWhisper}>
        Viska till hen
      </button>
      <button role="menuitem" className="btn btn-quiet" onClick={props.onPower}>
        Använd en förmåga
      </button>
      <button role="menuitem" className="btn btn-quiet" onClick={props.onName}>
        Ge hen ett namn
      </button>
      {props.onAttack && (
        <button role="menuitem" className="btn btn-quiet" onClick={props.onAttack}>
          Anfall hen
        </button>
      )}
      <button role="menuitem" className="btn btn-quiet muted" onClick={props.onClose}>
        Inget
      </button>
    </div>
  );
}

function FeedLine({ o, onReport }: { o: Observation; onReport?: (o: Observation) => void }) {
  const l = render(o);
  const report = onReport && (l.kind === "say" || l.kind === "emote" || l.kind === "whisper") && (
    <button
      className="report"
      onClick={() => onReport(o)}
      aria-label="Anmäl till moderator"
      title="Anmäl till moderator (OOC)"
    >
      ⚑
    </button>
  );
  if (l.kind === "say")
    return (
      <div className="line">
        <div className="line-who">
          {cap(l.who)}
          {l.to && <span className="muted"> till {l.to}</span>}
          {report}
        </div>
        <div className="say">{quoted(l.text)}</div>
      </div>
    );
  if (l.kind === "emote")
    return (
      <div className="line">
        <div className="line-who">
          {cap(l.who)}
          {report}
        </div>
        <div className="emote">{l.text}</div>
      </div>
    );
  if (l.kind === "whisper")
    return (
      <div className="line whisper">
        <span className="overline">
          Viskning · {cap(l.who)} till {l.to}
          {report}
        </span>
        <div>{l.text}</div>
      </div>
    );
  return <div className={`line sys ${l.kind}`}>{l.text}</div>;
}

const cap = (t?: string) => (t ? t[0]!.toUpperCase() + t.slice(1) : "");

/** Scenen: scenhuvud, logg, inmatning och de som rollpersonen uppfattar. */
/**
 * Vänta och se: en timme på platsen, och något händer som rollen inte har sett här förut. Bara i en egen stad, där
 * staden inte rör sig av andra spelare.
 */
function WaitHere(props: { client: SupabaseClient; characterId: string; onChanged: () => void }) {
  const [seen, setSeen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const wait = async () => {
    setBusy(true);
    setErr(null);
    const r = await callFn<{ text: string; seen: boolean }>(
      props.client,
      "stories/wait",
      {},
      {
        characterId: props.characterId,
      },
    );
    setBusy(false);
    if (!r.ok) return setErr(r.error.detail);
    setSeen((s) => [...s, r.data.text]);
    if (!r.data.seen) props.onChanged();
  };
  return (
    <div className="wait-here">
      {seen.map((t, i) => (
        <p key={i} className="t-prose wait-event">
          {t}
        </p>
      ))}
      {err && (
        <p className="t-ui-caption" role="status">
          {err}
        </p>
      )}
      <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => void wait()}>
        Vänta och se · 1 h
      </button>
    </div>
  );
}

export function SceneView(props: {
  client: SupabaseClient;
  characterId: string;
  scene: SceneInfo;
  feed: Observation[];
  /** Det finns äldre rader i scenen än de som visas. */
  hasOlder?: boolean;
  onLoadOlder?: () => Promise<void>;
  windows: ResponseWindow[];
  disciplines: Record<string, number>;
  onChanged: () => void;
  /** Rollen har lämnat platsen. Appen går tillbaka till kartan. */
  onLeft?: () => void;
}) {
  const { scene, client, characterId } = props;
  const [mode, setMode] = useState<Mode>("say");
  const [text, setText] = useState("");
  const [to, setTo] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<SceneParticipant | null>(null);
  const [reporting, setReporting] = useState<Observation | null>(null);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const multiplayer = useMultiplayer();
  const [naming, setNaming] = useState<string | null>(null);
  const [attacking, setAttacking] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [outcome, setOutcome] = useState<{ result: ActionResult; target: SceneParticipant } | null>(null);
  const [approachDone, setApproachDone] = useState<ApproachDone | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const speakTo = (p: SceneParticipant, m: "say" | "whisper") => {
    setMode(m);
    setTo(p.persona_id);
    setMenuFor(null);
    input.current?.focus();
  };
  const canHide = (props.disciplines.obfuscate ?? 0) >= 1;
  const logEnd = useRef<HTMLDivElement>(null);
  const others = scene.participants.filter((p) => !p.is_me);
  const me = scene.participants.find((p) => p.is_me);

  // Rulla ned när något nytt kommer sist, men inte när äldre rader läggs till överst.
  const lastId = props.feed[props.feed.length - 1]?.id;
  useEffect(() => {
    logEnd.current?.scrollIntoView?.({ block: "end" });
  }, [lastId]);
  const [loadingOlder, setLoadingOlder] = useState(false);

  async function send(e?: FormEvent, modeOverride?: "introduce") {
    e?.preventDefault();
    const m = modeOverride ?? mode;
    if (m !== "introduce" && !text.trim()) return;
    setBusy(true);
    setError(null);
    // Ett rykte hörs av alla som uppfattar dig i rummet, men står inte i scenens logg.
    const r =
      m === "rumor"
        ? await callFn(client, "city/rumors/tell", { sceneId: scene.scene_id, claim: text }, { characterId })
        : await callFn(
            client,
            "scenes/post",
            {
              sceneId: scene.scene_id,
              mode: m,
              body: m === "introduce" ? "" : text,
              toPersonaId: to || null,
            },
            { characterId },
          );
    setBusy(false);
    if (r.ok) {
      if (m !== "introduce") setText("");
    } else setError(r.error.detail);
  }

  async function answer(windowId: string, choice: string) {
    setBusy(true);
    const r = await callFn(client, "actions/respond", { windowId, choice }, { characterId });
    setBusy(false);
    if (!r.ok) setError(r.error.detail);
    props.onChanged();
  }

  async function toggleHidden() {
    setBusy(true);
    const r = await callFn(
      client,
      scene.hidden ? "scenes/reveal" : "scenes/hide",
      { sceneId: scene.scene_id },
      { characterId },
    );
    setBusy(false);
    if (!r.ok) setError(r.error.detail);
    props.onChanged();
  }

  async function sendReport() {
    if (!reporting) return;
    const r = await callFn(client, "account/report", { observationId: reporting.id, reason });
    if (r.ok) {
      setReporting(null);
      setReason("");
      setNotice("Tack. En moderator tittar på det. Ingen annan får veta att du anmält.");
    } else setError(r.error.detail);
  }

  async function leave() {
    const r = await callFn(client, "scenes/leave", { sceneId: scene.scene_id }, { characterId });
    if (!r.ok) {
      setError(r.error.detail);
      return;
    }
    props.onChanged();
    props.onLeft?.();
  }

  return (
    <div className="scene">
      <section className="scene-main">
        <header className="scene-head">
          <div className="overline">
            {scene.place.is_elysium ? "Elysium · fredat" : "Plats"}
            {scene.hidden && (
              <span className="chip chip-frost" style={{ marginLeft: 8 }}>
                Du är dold
              </span>
            )}
          </div>
          <h1 id="mal-platsen" tabIndex={-1} className="t-display-l" style={{ margin: 0 }}>
            {scene.place.name}
          </h1>
          <div className="t-prose-emote muted" style={{ fontSize: 15 }}>
            {scene.place.mood}
          </div>
          {!multiplayer && <WaitHere client={client} characterId={characterId} onChanged={props.onChanged} />}
        </header>
        {notice && (
          <div className="mk-ooc" role="status" style={{ margin: "8px 0" }}>
            <span className="chip">OOC</span> {notice}
          </div>
        )}
        {reporting && (
          <div
            className="mk-ooc mk-col"
            role="dialog"
            aria-label="Anmäl till moderator"
            style={{ margin: "8px 0" }}
          >
            <span>
              <span className="chip">OOC</span> Anmäl till moderator
            </span>
            <span className="muted t-ui-caption">{render(reporting).text}</span>
            <textarea
              className="field"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Vad hände?"
            />
            <span className="mk-row">
              <button className="btn btn-quiet" onClick={() => setReporting(null)}>
                Avbryt
              </button>
              <button className="btn" disabled={reason.trim().length < 3} onClick={sendReport}>
                Skicka
              </button>
            </span>
          </div>
        )}
        {props.windows.map((w) => (
          <ResponseCard key={w.id} window={w} busy={busy} onAnswer={(c) => answer(w.id, c)} />
        ))}
        <SideRoomInvites
          client={client}
          characterId={characterId}
          refresh={props.feed.length}
          onMoved={props.onChanged}
        />
        {multiplayer && (
          <ConflictPanel
            client={client}
            characterId={characterId}
            refresh={props.feed.length}
            onChanged={props.onChanged}
          />
        )}
        {approachDone && <ApproachOutcome r={approachDone} onClose={() => setApproachDone(null)} />}
        {outcome && (
          <Outcome
            outcome={outcome}
            feed={props.feed}
            onSay={() => speakTo(outcome.target, "say")}
            onWhisper={() => speakTo(outcome.target, "whisper")}
            onAgain={() => setTarget(outcome.target)}
            onClose={() => setOutcome(null)}
          />
        )}
        <div className="log" aria-live="polite" aria-label="Scenen">
          {props.hasOlder && props.onLoadOlder && (
            <button
              className="btn btn-quiet"
              disabled={loadingOlder}
              onClick={async () => {
                setLoadingOlder(true);
                await props.onLoadOlder?.();
                setLoadingOlder(false);
              }}
            >
              {loadingOlder ? "Hämtar…" : "Läs det som hände tidigare"}
            </button>
          )}
          {props.feed.map((o) => (
            <FeedLine key={o.id} o={o} onReport={setReporting} />
          ))}
          <div ref={logEnd} />
        </div>
        <form className="scene-input" onSubmit={send} data-lots="skrivfalt">
          {to && others.find((p) => p.persona_id === to) ? (
            <Approaches
              client={client}
              characterId={characterId}
              sceneId={scene.scene_id}
              target={others.find((p) => p.persona_id === to)!}
              refresh={props.feed.length}
              onDraft={(m, line) => {
                setMode(m);
                setText(line);
                input.current?.focus();
              }}
              onDone={(r) => {
                setApproachDone(r);
                props.onChanged();
              }}
            />
          ) : (
            others.length > 0 && (
              <p className="t-ui-caption muted" style={{ margin: "0 0 8px" }}>
                Välj vem du talar till, så ser du dina förslag. De formas av dina färdigheter och dygder.
              </p>
            )
          )}
          <div className="mk-row" style={{ gap: 4, marginBottom: 8 }}>
            <div className="mk-row" role="tablist" aria-label="Sätt att tala" style={{ gap: 4 }}>
              {(Object.keys(MODE_LABEL) as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  className={`mode${mode === m ? " on" : ""}`}
                  title={MODE_HELP[m]}
                  onClick={() => setMode(m)}
                >
                  {MODE_LABEL[m]}
                </button>
              ))}
            </div>
            <span style={{ flex: 1 }} />
            <button
              type="button"
              className="btn btn-quiet"
              disabled={busy}
              onClick={() => send(undefined, "introduce")}
            >
              Presentera dig
            </button>
          </div>
          {(mode === "whisper" || mode === "say") && others.length > 0 && (
            <label className="mk-row t-ui-caption" style={{ marginBottom: 6 }}>
              <span className="muted">{mode === "whisper" ? "Till" : "Riktat till"}</span>
              <select
                className="field"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                style={{ padding: "4px 8px" }}
              >
                {mode === "say" && <option value="">alla</option>}
                {mode === "whisper" && <option value="">välj …</option>}
                {others.map((p) => (
                  <option key={p.persona_id} value={p.persona_id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="mk-row" style={{ alignItems: "stretch" }}>
            <textarea
              ref={input}
              className={`field grow ${mode === "emote" ? "t-prose-emote" : "t-prose"}`}
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) void send(e);
              }}
              placeholder={
                mode === "emote"
                  ? "vänder sig långsamt mot honom …"
                  : mode === "rumor"
                    ? "Det sägs att …"
                    : "Skriv …"
              }
              aria-label={MODE_LABEL[mode]}
            />
            <button className="btn btn-primary" disabled={busy || (mode === "whisper" && !to)}>
              Skicka
            </button>
          </div>
          <p className="t-ui-caption muted" style={{ margin: "6px 0 0" }}>
            {MODE_HELP[mode]}
          </p>
          {error && (
            <p role="alert" className="t-blood" style={{ margin: "6px 0 0" }}>
              {error}
            </p>
          )}
        </form>
      </section>
      <aside className="scene-side">
        <div className="overline">Du uppfattar</div>
        <ul className="people" data-lots="personer">
          {me && (
            <li>
              <span className="muted">Du: {me.label}</span>
            </li>
          )}
          {others.map((p) => (
            <li key={p.persona_id}>
              <Term
                title={`Igenkänning: ${RECOGNITION_LEVELS[Math.min(5, Math.max(0, p.level))]!.name}`}
                text={RECOGNITION_HELP}
                extra={RECOGNITION_LEVELS[Math.min(5, Math.max(0, p.level))]!.text}
              >
                <RecognitionEye level={Math.min(5, Math.max(0, p.level)) as 0 | 1 | 2 | 3 | 4 | 5} />
              </Term>
              <button
                className="grow person-name"
                aria-expanded={menuFor === p.persona_id}
                onClick={() => setMenuFor(menuFor === p.persona_id ? null : p.persona_id)}
                title="Tala, viska eller använd en förmåga"
              >
                {cap(p.label)}
                {p.seen_through && (
                  <span className="t-frost t-ui-caption" title="Dold för andra. Du ser igenom.">
                    {" "}
                    · i skuggan
                  </span>
                )}
              </button>
              <button
                className="btn btn-quiet"
                onClick={() => setTarget(p)}
                aria-label={`Använd förmåga på ${p.label}`}
                title="Använd en förmåga"
              >
                ◆
              </button>
              {menuFor === p.persona_id && (
                <PersonMenu
                  person={p}
                  onSay={() => speakTo(p, "say")}
                  onWhisper={() => speakTo(p, "whisper")}
                  onPower={() => {
                    setMenuFor(null);
                    setTarget(p);
                  }}
                  onName={() => {
                    setMenuFor(null);
                    setNaming(p.persona_id);
                    setNameDraft("");
                  }}
                  onAttack={
                    multiplayer
                      ? () => {
                          setMenuFor(null);
                          setAttacking(p.persona_id);
                        }
                      : undefined
                  }
                  onClose={() => setMenuFor(null)}
                />
              )}
              {attacking === p.persona_id && (
                <ConflictStart
                  client={client}
                  characterId={characterId}
                  sceneId={scene.scene_id}
                  target={p}
                  elysium={scene.place.is_elysium}
                  onClose={() => setAttacking(null)}
                  onStarted={() => {
                    setAttacking(null);
                    props.onChanged();
                  }}
                />
              )}
              {naming === p.persona_id && (
                <form
                  className="mk-col person-menu"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    // Ditt eget namn på hen, i din kontaktbok. Visas inom citattecken tills du vet vad hen heter.
                    await client
                      .from("recognition")
                      .update({ nickname: nameDraft.trim() || null })
                      .eq("observer_character_id", characterId)
                      .eq("persona_id", p.persona_id);
                    setNaming(null);
                    props.onChanged();
                  }}
                >
                  <label className="t-ui-caption muted">
                    Vad kallar du hen? Bara du ser namnet, inom citattecken, tills du vet vad hen heter.
                    <input
                      className="field"
                      value={nameDraft}
                      maxLength={40}
                      onChange={(e) => setNameDraft(e.target.value)}
                      placeholder="Till exempel: Krögaren"
                    />
                  </label>
                  <span className="mk-row" style={{ gap: 6 }}>
                    <button className="btn btn-quiet">Spara</button>
                    <button type="button" className="btn btn-quiet" onClick={() => setNaming(null)}>
                      Avbryt
                    </button>
                  </span>
                </form>
              )}
            </li>
          ))}
          {others.length === 0 && <li className="muted t-prose-small">Ingen annan är här just nu.</li>}
          {others.length > 0 && (
            <li className="t-ui-caption muted">
              Klicka på någon för att tala, viska, använda en förmåga eller anfalla.
            </li>
          )}
        </ul>
        <hr className="mk-rule" />
        {(canHide || scene.hidden) && (
          <button className="btn btn-quiet" disabled={busy} onClick={toggleHidden}>
            {scene.hidden ? "Träd fram" : "Göm dig (Obfuscate)"}
          </button>
        )}
        <button className="btn btn-quiet" onClick={leave}>
          Lämna platsen
        </button>
        {target && (
          <DisciplineCard
            client={client}
            characterId={characterId}
            sceneId={scene.scene_id}
            target={target}
            disciplines={props.disciplines}
            onClose={() => setTarget(null)}
            onDone={(result) => {
              setOutcome({ result, target });
              setTarget(null);
              props.onChanged();
            }}
          />
        )}
      </aside>
    </div>
  );
}

/** En replik inom citattecken, utan att dubbla dem när repliken redan har egna. */
export function quoted(text: string): string {
  const t = text.trim();
  return t.startsWith("”") ? t : `”${t}”`;
}
