import { ABILITY_GROUPS, HUNT_METHODS, TRAIT_LABEL, type HuntMethodId } from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { Haven, Lore, Routine, Training } from "../lib/city.ts";
import type { HuntingGround } from "../lib/game.ts";

const FIELDS: {
  id: "security" | "discretion" | "daylight" | "storage";
  label: string;
  max: number;
  help: string;
}[] = [
  { id: "security", label: "Säkerhet", max: 5, help: "Lås, larm och den som vaktar dörren." },
  { id: "discretion", label: "Diskretion", max: 5, help: "Hur lätt det är att hitta dit." },
  { id: "daylight", label: "Dagsljusskydd", max: 3, help: "Mörkläggning och reservrum." },
  { id: "storage", label: "Förråd", max: 3, help: "Plats för det du inte vill bära med dig." },
];
const ROOMS: { id: "training" | "library"; label: string; help: string }[] = [
  { id: "training", label: "Övningsrum", help: "+1 tärning när du övar färdigheter och talanger." },
  { id: "library", label: "Bibliotek", help: "+1 tärning när du studerar kunskaper." },
];
const ABILITIES = Object.values(ABILITY_GROUPS).flat() as string[];
const name = (k: string) => TRAIT_LABEL[k] ?? k;

/** Tillhållet, träningen, rutinerna och det du har lärt dig om staden. */
export function HavenView(props: {
  client: SupabaseClient;
  characterId: string;
  haven: Haven | null | undefined;
  routines: Routine[];
  training: Training[];
  lore: Lore[];
  grounds: HuntingGround[];
  hoursLeft: number | null;
  onChanged: () => void;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const areaName = props.grounds.find((g) => g.area_id === props.haven?.area_id)?.name;
  const call = async (path: string, body: unknown, ok?: (d: Record<string, unknown>) => string) => {
    setBusy(true);
    const r = await callFn<Record<string, unknown>>(props.client, path, body, {
      characterId: props.characterId,
    });
    setBusy(false);
    if (r.ok) {
      setMsg(ok ? ok(r.data) : null);
      props.onChanged();
    } else setMsg(r.error.detail);
  };

  return (
    <section>
      <div className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <div>
          <div className="overline">Tillhåll och rutiner</div>
          <h1 className="t-display-l" style={{ margin: "6px 0 16px" }}>
            {props.haven ? props.haven.name : "Där du sover"}
          </h1>
        </div>
        {props.hoursLeft !== null && (
          <span className="chip chip-amber">{props.hoursLeft} timmar kvar i natt</span>
        )}
      </div>
      {msg && (
        <p className="t-prose-small" role="status">
          {msg}
        </p>
      )}

      {props.haven === undefined && <p className="muted">Hämtar…</p>}
      {props.haven === null && <CreateHaven grounds={props.grounds} busy={busy} call={call} />}
      {props.haven && (
        <div className="mk-col" style={{ gap: 12 }}>
          <p className="t-prose-small muted">
            {areaName ? `I ${areaName}. ` : ""}Ingen annan ser var du sover. Varje förbättring tar två timmar
            och ett slag.
          </p>
          <div className="card-grid">
            {FIELDS.map((f) => {
              const v = props.haven![f.id];
              return (
                <div key={f.id} className="mk-card mk-col">
                  <div className="mk-row" style={{ justifyContent: "space-between" }}>
                    <span className="t-ui-label">{f.label}</span>
                    <span className="dots" aria-label={`${v} av ${f.max}`}>
                      {"●".repeat(v)}
                      {"○".repeat(f.max - v)}
                    </span>
                  </div>
                  <span className="t-ui-caption muted">{f.help}</span>
                  <button
                    className="btn btn-quiet"
                    disabled={busy || v >= f.max}
                    onClick={() =>
                      call("city/haven/improve", { field: f.id }, (d) =>
                        d.success
                          ? `${f.label} är nu ${String(d.value)}.`
                          : "Arbetet gav inget den här gången.",
                      )
                    }
                  >
                    Arbeta på det
                  </button>
                </div>
              );
            })}
            {ROOMS.map((r) => {
              const has = props.haven!.rooms.includes(r.id);
              return (
                <div key={r.id} className="mk-card mk-col">
                  <span className="t-ui-label">{r.label}</span>
                  <span className="t-ui-caption muted">{r.help}</span>
                  {has ? (
                    <span className="chip chip-brass">Finns</span>
                  ) : (
                    <button
                      className="btn btn-quiet"
                      disabled={busy}
                      onClick={() => call("city/haven/room", { room: r.id }, () => `${r.label} är inrett.`)}
                    >
                      Inred (2 timmar)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Train training={props.training} busy={busy} call={call} />
      <Routines routines={props.routines} grounds={props.grounds} busy={busy} call={call} />

      {props.lore.length > 0 && (
        <>
          <h2 className="t-display-l" style={{ fontSize: 28, marginTop: 40 }}>
            Det du vet
          </h2>
          {props.lore.map((l) => (
            <article key={l.lore_id} className="mk-card">
              <div className="t-title" style={{ fontSize: 20 }}>
                {l.title}
              </div>
              <p className="t-prose-small">{l.body}</p>
            </article>
          ))}
        </>
      )}
    </section>
  );
}

type Call = (path: string, body: unknown, ok?: (d: Record<string, unknown>) => string) => Promise<void>;

function CreateHaven(props: { grounds: HuntingGround[]; busy: boolean; call: Call }) {
  const [areaId, setAreaId] = useState("");
  const [title, setTitle] = useState("");
  const areas = props.grounds.filter((g) => g.rights !== "forbidden");
  return (
    <div className="mk-card mk-col" style={{ maxWidth: 520 }}>
      <p className="t-prose">
        Du har ingenstans att sova. Välj ett område och ge platsen ett namn som bara du ser. Det tar en timme.
      </p>
      <select
        className="field"
        value={areaId}
        onChange={(e) => setAreaId(e.target.value)}
        aria-label="Område"
      >
        <option value="">Var i staden …</option>
        {areas.map((g) => (
          <option key={g.area_id} value={g.area_id}>
            {g.name}
          </option>
        ))}
      </select>
      <input
        className="field"
        placeholder="Till exempel: källaren under antikvariatet"
        maxLength={60}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <button
        className="btn"
        disabled={props.busy || !areaId || title.trim().length < 2}
        onClick={() => props.call("city/haven/create", { areaId, name: title }, () => "Du har ett tillhåll.")}
      >
        Gör det till ditt
      </button>
    </div>
  );
}

function Train(props: { training: Training[]; busy: boolean; call: Call }) {
  const [ability, setAbility] = useState("");
  return (
    <>
      <h2 className="t-display-l" style={{ fontSize: 28, marginTop: 40 }}>
        Öva och studera
      </h2>
      <p className="t-prose-small muted" style={{ maxWidth: 560 }}>
        Övning ger inga erfarenhetspoäng, men den som aldrig har lärt sig något behöver öva innan hen kan köpa
        den första punkten. Ett pass tar två timmar.
      </p>
      {props.training.map((t) => (
        <div key={`${t.ability}-${t.target_level}`} className="mk-row" style={{ gap: 12 }}>
          <span className="t-ui-label" style={{ minWidth: 140 }}>
            {name(t.ability)} {t.target_level}
          </span>
          <progress max={t.threshold} value={t.progress} aria-label={`${t.progress} av ${t.threshold}`} />
          <span className="t-ui-caption muted">
            {t.progress}/{t.threshold}
          </span>
        </div>
      ))}
      <div className="mk-row" style={{ marginTop: 12 }}>
        <select
          className="field"
          value={ability}
          onChange={(e) => setAbility(e.target.value)}
          aria-label="Förmåga"
        >
          <option value="">Vad vill du öva?</option>
          {ABILITIES.map((a) => (
            <option key={a} value={a}>
              {name(a)}
            </option>
          ))}
        </select>
        <button
          className="btn"
          disabled={props.busy || !ability}
          onClick={() =>
            props.call("city/train", { ability }, (d) =>
              d.met
                ? `Du kan nu köpa nästa punkt i ${name(ability)} för XP.`
                : Number(d.gained) > 0
                  ? `Du kom ${String(d.gained)} steg närmare.`
                  : "Passet gav ingenting i natt.",
            )
          }
        >
          Öva i två timmar
        </button>
      </div>
    </>
  );
}

function Routines(props: { routines: Routine[]; grounds: HuntingGround[]; busy: boolean; call: Call }) {
  const [kind, setKind] = useState<"hunt" | "train" | "business">("hunt");
  const [areaId, setAreaId] = useState("");
  const [method, setMethod] = useState<HuntMethodId>("streetwise");
  const [ability, setAbility] = useState("");
  const areaName = (id?: string) => props.grounds.find((g) => g.area_id === id)?.name ?? "ett område";
  const describe = (r: Routine) =>
    r.kind === "hunt"
      ? `Jaga i ${areaName(r.params.areaId)} (${HUNT_METHODS[r.params.method as HuntMethodId]?.name ?? ""})`
      : r.kind === "business"
        ? "Sköta affärer"
        : `Öva ${name(r.params.ability ?? "")}`;
  return (
    <>
      <h2 className="t-display-l" style={{ fontSize: 28, marginTop: 40 }}>
        Rutiner
      </h2>
      <p className="t-prose-small muted" style={{ maxWidth: 560 }}>
        Timmar du inte använder går till dina rutiner, i den ordning de står här. Du får en rapport när du
        vaknar nästa natt. Går något fel pausas rutinen tills du har sett över den. Högst tre.
      </p>
      <ul className="mk-col" style={{ listStyle: "none", padding: 0, gap: 8 }}>
        {props.routines.map((r) => (
          <li
            key={r.id}
            className="mk-card mk-row"
            style={{ justifyContent: "space-between", flexWrap: "wrap" }}
          >
            <span>
              {describe(r)}
              {!r.active && <span className="t-ui-caption t-blood"> · pausad: {r.paused_reason}</span>}
            </span>
            <span className="mk-row">
              {!r.active && (
                <button
                  className="btn btn-quiet"
                  disabled={props.busy}
                  onClick={() => props.call("city/routines/resume", { routineId: r.id })}
                >
                  Återuppta
                </button>
              )}
              <button
                className="btn btn-quiet"
                disabled={props.busy}
                onClick={() => props.call("city/routines/delete", { routineId: r.id })}
              >
                Ta bort
              </button>
            </span>
          </li>
        ))}
      </ul>
      {props.routines.length < 3 && (
        <div className="mk-row" style={{ flexWrap: "wrap", marginTop: 8 }}>
          <select
            className="field"
            value={kind}
            onChange={(e) => setKind(e.target.value as "hunt" | "train" | "business")}
            aria-label="Rutin"
          >
            <option value="hunt">Jaga (1 timme)</option>
            <option value="train">Öva (2 timmar)</option>
            <option value="business">Affärer (2 timmar)</option>
          </select>
          {kind === "hunt" ? (
            <>
              <select
                className="field"
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
                aria-label="Område"
              >
                <option value="">Var …</option>
                {props.grounds
                  .filter((g) => g.rights !== "forbidden")
                  .map((g) => (
                    <option key={g.area_id} value={g.area_id}>
                      {g.name}
                    </option>
                  ))}
              </select>
              <select
                className="field"
                value={method}
                onChange={(e) => setMethod(e.target.value as HuntMethodId)}
                aria-label="Sätt"
              >
                {Object.entries(HUNT_METHODS).map(([id, m]) => (
                  <option key={id} value={id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <select
              className="field"
              value={ability}
              onChange={(e) => setAbility(e.target.value)}
              aria-label="Förmåga"
            >
              <option value="">Vad …</option>
              {ABILITIES.map((a) => (
                <option key={a} value={a}>
                  {name(a)}
                </option>
              ))}
            </select>
          )}
          <button
            className="btn"
            disabled={props.busy || (kind === "hunt" ? !areaId : kind === "train" ? !ability : false)}
            onClick={() =>
              props.call("city/routines/save", {
                kind,
                params:
                  kind === "hunt"
                    ? { areaId, method }
                    : kind === "business"
                      ? { style: "intelligence" }
                      : { ability },
              })
            }
          >
            Lägg till
          </button>
        </div>
      )}
    </>
  );
}
