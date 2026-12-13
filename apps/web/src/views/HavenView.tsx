import type React from "react";
import { RetainersPanel } from "./Tjanare.tsx";
import {
  eraAbilities,
  HUNT_METHODS,
  TRAIT_LABEL,
  type HuntMethodId,
  hoursWord,
} from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useState } from "react";
import { callFn } from "../lib/api.ts";
import type { Haven, Lore, Routine, Training } from "../lib/city.ts";
import type { HuntingGround } from "../lib/game.ts";
import { untilNextNightText } from "../lib/natten.ts";
import { Toast, type ToastMessage } from "../shell/Toast.tsx";
import { useProfile } from "../lib/moduler.ts";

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
/** Förmågorna som går att öva i krönikans epok. */
const useAbilities = () => eraAbilities(useProfile().era);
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
  /** Provstriden i övningsrummet. */
  sparring?: React.ReactNode;
}) {
  const [msg, setMsg] = useState<ToastMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const closeMsg = useCallback(() => setMsg(null), []);
  const say = (text: string, tone?: ToastMessage["tone"]) => setMsg({ key: Date.now(), text, tone });
  const areaName = props.grounds.find((g) => g.area_id === props.haven?.area_id)?.name;
  const call = async (path: string, body: unknown, ok?: (d: Record<string, unknown>) => string) => {
    setBusy(true);
    const r = await callFn<Record<string, unknown>>(props.client, path, body, {
      characterId: props.characterId,
    });
    setBusy(false);
    if (r.ok) {
      if (ok) say(ok(r.data));
      props.onChanged();
    } else say(r.error.detail, "denied");
  };

  return (
    <section>
      <div className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <div>
          <div className="overline">Tillhåll och rutiner</div>
          <h1 id="mal-tillhall" tabIndex={-1} className="t-display-l" style={{ margin: "6px 0 16px" }}>
            {props.haven ? props.haven.name : "Där du sover"}
          </h1>
        </div>
        {props.hoursLeft !== null && (
          <span className="chip chip-amber">{hoursWord(props.hoursLeft)} kvar i natt</span>
        )}
      </div>
      <Toast message={msg} onClose={closeMsg} />

      {props.haven === undefined && <p className="muted">Hämtar…</p>}
      {props.haven === null && (
        <CreateHaven grounds={props.grounds} hoursLeft={props.hoursLeft} busy={busy} call={call} />
      )}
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

      {props.haven && <OfficialHaven haven={props.haven} grounds={props.grounds} busy={busy} call={call} />}
      {/* Människorna som arbetar för rollen kommer före övningsrummet: de är en del av motorn (genomspelningen 12 dec). */}
      <RetainersPanel client={props.client} characterId={props.characterId} onChanged={props.onChanged} />
      <Routines routines={props.routines} grounds={props.grounds} busy={busy} call={call} />
      <Train training={props.training} hoursLeft={props.hoursLeft} busy={busy} call={call} />
      {props.sparring}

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

/**
 * Det officiella tillhållet: det som står i hovets protokoll. Den som vill rollen illa letar där. Är det inte där hon
 * sover letar hen på fel ställe, men lögnen kan upptäckas.
 */
function OfficialHaven(props: { haven: Haven; grounds: HuntingGround[]; busy: boolean; call: Call }) {
  const [areaId, setAreaId] = useState("");
  const [title, setTitle] = useState("");
  const lying = !!props.haven.official_area_id && props.haven.official_area_id !== props.haven.area_id;
  const officialArea = props.grounds.find((g) => g.area_id === props.haven.official_area_id)?.name;
  const areas = props.grounds.filter((g) => g.rights !== "forbidden" && g.area_id !== props.haven.area_id);
  return (
    <section className="mk-card mk-col" style={{ gap: 8, marginTop: 16 }} aria-labelledby="official-haven">
      <h2 id="official-haven" className="t-ui-heading">
        I hovets protokoll
      </h2>
      {lying ? (
        <p className="t-prose-small">
          Hovet tror att du sover i {props.haven.official_name}, i {officialArea ?? "ett annat område"}. Den
          som vill dig illa letar där. Varje natt finns en liten risk att någon ser var du verkligen sover.
        </p>
      ) : (
        <p className="t-prose-small">
          Protokollet säger sanningen: {props.haven.name}.{" "}
          {props.haven.lie_found_at ? "Förra gången du ljög om det blev du påkommen. Sheriffen minns." : ""}{" "}
          Du kan uppge ett annat tillhåll, så att den som letar efter dig letar på fel ställe.
        </p>
      )}
      {lying ? (
        <button
          type="button"
          className="btn btn-quiet"
          disabled={props.busy}
          onClick={() =>
            void props.call(
              "characters/haven/official",
              { areaId: null },
              () => "Protokollet säger sanningen igen.",
            )
          }
        >
          Låt protokollet säga sanningen · 1 h
        </button>
      ) : (
        <div className="mk-row" style={{ gap: 8, flexWrap: "wrap", alignItems: "end" }}>
          <label className="t-ui-caption">
            Område{" "}
            <select className="field" value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">Välj</option>
              {areas.map((g) => (
                <option key={g.area_id} value={g.area_id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label className="t-ui-caption">
            Vad det heter i protokollet{" "}
            <input
              className="field"
              value={title}
              maxLength={60}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn"
            disabled={props.busy || !areaId || title.trim().length < 2}
            onClick={() =>
              void props.call(
                "characters/haven/official",
                { areaId, name: title.trim() },
                () => "Seneschalen skriver in det. Han frågar inte.",
              )
            }
          >
            Uppge det för hovet · 1 h
          </button>
        </div>
      )}
    </section>
  );
}

function CreateHaven(props: {
  grounds: HuntingGround[];
  hoursLeft: number | null;
  busy: boolean;
  call: Call;
}) {
  const [areaId, setAreaId] = useState("");
  const [title, setTitle] = useState("");
  // Elysium och förbjudna områden går inte att sova i. hunting_grounds visar båda som "forbidden".
  const areas = props.grounds.filter((g) => g.rights !== "forbidden");
  const noHours = props.hoursLeft !== null && props.hoursLeft < 1;
  const missing = noHours
    ? `Natten räcker inte till mer. Nya timmar ${untilNextNightText()}.`
    : !areaId
      ? "Välj ett område ovan."
      : title.trim().length < 2
        ? "Ge platsen ett namn, minst två tecken."
        : null;
  return (
    <div className="mk-card mk-col" style={{ maxWidth: 720, gap: 12 }} data-lots="tillhall">
      <p className="t-prose">
        Du har ingenstans att sova. Välj ett område och ge platsen ett namn som bara du ser. Det tar en timme.
      </p>
      {areas.length === 0 ? (
        <p className="muted">Hämtar områdena…</p>
      ) : (
        <div className="choice-grid" role="group" aria-label="Område">
          {areas.map((g) => (
            <button
              key={g.area_id}
              type="button"
              className="choice-card"
              aria-pressed={areaId === g.area_id}
              onClick={() => setAreaId(g.area_id)}
            >
              <div className="t-ui-label">{g.name}</div>
              <div className="t-ui-caption muted">{g.district}</div>
            </button>
          ))}
        </div>
      )}
      <label className="mk-col" style={{ gap: 4 }}>
        <span className="t-ui-label">Vad är det för ställe?</span>
        <input
          className="field"
          placeholder="Till exempel: källaren under antikvariatet"
          maxLength={60}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <div className="mk-row" style={{ gap: 12, flexWrap: "wrap" }}>
        <button
          className="btn"
          disabled={props.busy || missing !== null}
          onClick={() =>
            props.call("city/haven/create", { areaId, name: title }, () => "Du har ett tillhåll.")
          }
        >
          Gör det till ditt (1 timme)
        </button>
        {missing && <span className="t-ui-caption muted">{missing}</span>}
      </div>
    </div>
  );
}

function Train(props: { training: Training[]; hoursLeft: number | null; busy: boolean; call: Call }) {
  const ABILITIES = useAbilities();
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
          disabled={props.busy || !ability || (props.hoursLeft !== null && props.hoursLeft < 2)}
          onClick={() => props.call("city/train", { ability }, (d) => trainingText(name(ability), d))}
        >
          Öva i två timmar
        </button>
      </div>
      {props.hoursLeft !== null && props.hoursLeft < 2 && (
        <p className="t-ui-caption muted">Ett pass tar två timmar och natten räcker inte till det.</p>
      )}
    </>
  );
}

/** Vad ett övningspass gav, i ord. Slaget, hur långt du har kommit och vad som återstår. */
export function trainingText(label: string, d: Record<string, unknown>): string {
  const roll = d.roll as { dice?: number[]; result?: { successes?: number } } | undefined;
  const dice = roll?.dice?.length ? `Tärningarna: ${roll.dice.join(", ")}. ` : "";
  const progress = Number(d.progress ?? 0);
  const threshold = Number(d.threshold ?? 0);
  if (d.met)
    return `${dice}Du har övat färdigt i ${label}. Nästa punkt kan köpas för erfarenhet i rollformuläret.`;
  const left = threshold > progress ? ` ${threshold - progress} kvar.` : "";
  if (Number(d.gained) > 0)
    return `${dice}Passet gav ${String(d.gained)} steg i ${label}. Du är på ${progress} av ${threshold}.${left}`;
  return `${dice}Passet gav ingenting i natt. ${label}: ${progress} av ${threshold}.${left}`;
}

function Routines(props: { routines: Routine[]; grounds: HuntingGround[]; busy: boolean; call: Call }) {
  const ABILITIES = useAbilities();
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
