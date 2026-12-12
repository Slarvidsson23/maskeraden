/**
 * Tjänare och ghouls, i tillhållet. Rollens egna människor: vad de gör i natt, vad de rapporterade sist, och vem
 * som kan börja arbeta för henne. En ghoul behöver blod minst en gång i veckan.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  GHOUL_HUNGER_NIGHTS,
  ownerLine,
  STANCE_DOES,
  STANCE_LABEL,
  stanceOf,
  type PersonState,
} from "@maskeraden/rules-engine";
import { Icon } from "@maskeraden/ui";
import { useEffect, useState } from "react";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";
import { useDossiers } from "./Personakter.tsx";

type Task = "spana" | "tjana" | "vakta" | "blod";

interface Retainer {
  id: string;
  key: string;
  name: string;
  who: string;
  kind: "servant" | "ghoul";
  approved: boolean;
  loyalty: number;
  skills: Record<Task, number>;
  task: Task | null;
  target: string | null;
  status: "active" | "lost";
  unfed_nights: number | null;
  last_report: string | null;
}

interface Candidate {
  key: string;
  name: string;
  who: string;
  skills: Record<Task, number>;
  wageK: number;
  /** Vad hen minns av rollen från berättelserna. */
  memory?: string | null;
  /** Hen vill inte arbeta åt rollen. */
  refuses?: boolean;
}

const TASKS: { id: Task; label: string; ghoulOnly?: boolean }[] = [
  { id: "spana", label: "Spana på någon" },
  { id: "tjana", label: "Tjäna pengar" },
  { id: "vakta", label: "Vakta medan du sover" },
  { id: "blod", label: "Skaffa blod", ghoulOnly: true },
];

const SKILL: Record<Task, string> = { spana: "spana", tjana: "pengar", vakta: "vakta", blod: "blod" };

/** Tjänaren som människa i folk-biblioteket: hen vet vem hen tjänar, och en ghoul utan blod blir rädd. */
function retainerPerson(r: Retainer): PersonState {
  return {
    kind: r.kind === "ghoul" ? "ghoul" : "tjanare",
    temperament: r.kind === "ghoul" ? "radd" : "plikttrogen",
    loyalty: r.loyalty,
    fear: 0,
    trust: r.loyalty >= 3 ? 2 : 1,
    knows: "vet",
    unfed: r.unfed_nights ?? 0,
  };
}

function loyaltyWord(l: number): string {
  return l >= 4 ? "trogen" : l >= 3 ? "lojal" : l === 2 ? "tveksam" : l === 1 ? "på väg bort" : "borta";
}

/** Vad uppdraget ger när det lyckas, så att spelaren vet det innan hon väljer. */
const TASK_EFFECT: Record<Task | "", string> = {
  "": "Utan uppdrag väntar hen på besked.",
  spana: "Lyckas det står något nytt i akten om den du väljer.",
  tjana: "Lyckas det får du 1 K när du vaknar.",
  vakta: "Håller undan den som vill slå tillbaka medan du sover.",
  blod: "Lyckas det har du 2 blod till när du vaknar.",
};

/** Hur länge en ghoul klarar sig utan blod, i nätter. */
export function ghoulDeadline(name: string, unfedNights: number): string {
  const first = name.split(" ")[0];
  const left = GHOUL_HUNGER_NIGHTS - unfedNights;
  if (left <= 0)
    return `${first} har inte fått blod på en vecka. Lojaliteten sjunker varje natt tills hen får.`;
  if (left === 1) return `${first} behöver blod senast i natt.`;
  return `${first} behöver blod inom ${left} nätter.`;
}

export function RetainersPanel(props: {
  client: SupabaseClient;
  characterId: string;
  onChanged: () => void;
}) {
  const [tick, setTick] = useState(0);
  const [mine, setMine] = useState<Retainer[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hiring, setHiring] = useState(false);
  const dossiers = useDossiers(props.client, props.characterId, tick);

  useEffect(() => {
    rpc(props.client, "my_retainers", { p_character: props.characterId }).then(({ data }) =>
      setMine(((data ?? []) as unknown as Retainer[]) ?? []),
    );
  }, [props.client, props.characterId, tick]);
  useEffect(() => {
    if (!hiring) return;
    void callFn<{ candidates: Candidate[] }>(
      props.client,
      "characters/retainers/candidates",
      {},
      {
        characterId: props.characterId,
      },
    ).then((r) => r.ok && setCandidates(r.data.candidates));
  }, [props.client, props.characterId, hiring, tick]);

  const call = async (
    path: string,
    body: Record<string, unknown>,
    ok: (d: Record<string, unknown>) => string,
  ) => {
    setBusy(true);
    const r = await callFn<Record<string, unknown>>(props.client, `characters/retainers/${path}`, body, {
      characterId: props.characterId,
    });
    setBusy(false);
    setMsg(r.ok ? ok(r.data) : r.error.detail);
    if (r.ok) {
      setTick((t) => t + 1);
      props.onChanged();
    }
  };

  const active = mine.filter((r) => r.status === "active");
  const lost = mine.filter((r) => r.status === "lost");

  return (
    <section aria-labelledby="retainers-heading" style={{ marginTop: 32 }}>
      <h2 id="retainers-heading" className="t-ui-heading">
        <span id="mal-manniskor" tabIndex={-1} />
        <Icon name="people" className="heading-icon" />
        Dina människor
      </h2>
      <p className="t-prose-small muted">
        Det du ger dem i uppdrag gör de medan du sover. En tjänare arbetar för lön. En ghoul har druckit ditt
        blod och behöver det igen inom en vecka.
      </p>
      {msg && (
        <p className="t-prose-small" role="status">
          {msg}
        </p>
      )}
      {active.length === 0 && <p className="t-prose-small muted">Ingen arbetar för dig ännu.</p>}
      {active.map((r) => (
        <article key={r.id} className="mk-card">
          <div className="t-ui-label">
            {r.name}{" "}
            <span className="t-ui-caption muted">
              · {r.kind === "ghoul" ? (r.approved ? "ghoul, godkänd av hovet" : "ghoul, hemlig") : "tjänare"}{" "}
              · {loyaltyWord(r.loyalty)}
            </span>
          </div>
          <p className="t-prose-small" style={{ margin: "4px 0" }}>
            {r.who}
          </p>
          <p className="t-prose-small" style={{ margin: "4px 0" }}>
            {ownerLine(r.name, retainerPerson(r))}{" "}
            <span className="t-ui-caption muted">
              {STANCE_LABEL[stanceOf(retainerPerson(r))]}. {STANCE_DOES[stanceOf(retainerPerson(r))]}
            </span>
          </p>
          {r.last_report && (
            <p className="t-prose-small wait-event">
              <span className="t-ui-caption muted">Senast: </span>
              {r.last_report}
            </p>
          )}
          {/* En ghoul behöver blod inom en vecka; fristen står alltid här, i spelets nätter (genomspelningen 12 dec). */}
          {r.kind === "ghoul" && (
            <p className="t-ui-caption" role={(r.unfed_nights ?? 0) >= 5 ? "status" : undefined}>
              {ghoulDeadline(r.name, r.unfed_nights ?? 0)}
            </p>
          )}
          <div className="mk-row" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <label className="t-ui-caption">
              I natt{" "}
              <select
                className="field"
                value={r.task ?? ""}
                disabled={busy}
                onChange={(e) => {
                  const task = (e.target.value || null) as Task | null;
                  const target = task === "spana" ? (dossiers[0]?.slug ?? null) : null;
                  if (task === "spana" && !target) return setMsg("Du har inte mött någon att spana på än.");
                  void call("assign", { id: r.id, task, target }, () => "Uppdraget gäller från i natt.");
                }}
              >
                <option value="">Inget</option>
                {TASKS.filter((t) => !t.ghoulOnly || r.kind === "ghoul").map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({SKILL[t.id]} {r.skills[t.id] ?? 1})
                  </option>
                ))}
              </select>
            </label>
            <span className="t-ui-caption muted">{TASK_EFFECT[(r.task ?? "") as Task | ""]}</span>
            {r.task === "spana" && (
              <label className="t-ui-caption">
                på{" "}
                <select
                  className="field"
                  value={r.target ?? ""}
                  disabled={busy}
                  onChange={(e) =>
                    void call(
                      "assign",
                      { id: r.id, task: "spana", target: e.target.value },
                      () => "Hen vet vem.",
                    )
                  }
                >
                  {dossiers.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {r.kind === "ghoul" && (
              <button
                type="button"
                className="btn btn-quiet"
                disabled={busy}
                onClick={() =>
                  void call(
                    "feed",
                    { id: r.id },
                    () => `${r.name.split(" ")[0]} dricker. Hen är din en vecka till.`,
                  )
                }
              >
                Ge blod · 1 blod
              </button>
            )}
          </div>
        </article>
      ))}
      {lost.length > 0 && (
        <p className="t-ui-caption muted">Har slutat arbeta för dig: {lost.map((r) => r.name).join(", ")}.</p>
      )}
      {active.length < 3 && (
        <button type="button" className="btn" onClick={() => setHiring(!hiring)} aria-expanded={hiring}>
          {hiring ? "Stäng" : "Någon som kan arbeta för dig"}
        </button>
      )}
      {hiring &&
        // Den som redan arbetar för rollen står inte kvar bland dem som kan börja.
        candidates
          .filter((c) => !active.some((r) => r.name === c.name))
          .map((c) => (
            <article key={c.key} className="mk-card">
              <div className="t-ui-label">{c.name}</div>
              <p className="t-prose-small" style={{ margin: "4px 0" }}>
                {c.who}
              </p>
              <div className="t-ui-caption muted">
                Spana {c.skills.spana} · pengar {c.skills.tjana} · vakta {c.skills.vakta} · blod{" "}
                {c.skills.blod}
              </div>
              {c.memory && (
                <p className="t-prose-small" style={{ margin: "6px 0 0" }}>
                  <span className="t-ui-label">Hen minns dig. </span>
                  {c.memory}
                </p>
              )}
              {!c.refuses && (
                <div className="mk-row" style={{ gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={() =>
                      void call("recruit", { key: c.key, kind: "servant" }, (d) =>
                        String(d.yes ?? "Hen tackar ja."),
                      )
                    }
                  >
                    Anställ · {c.wageK} K, 1 h
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    disabled={busy}
                    onClick={() =>
                      void call(
                        "recruit",
                        { key: c.key, kind: "ghoul", approved: true },
                        (d) =>
                          `${String(d.yes ?? "")} Seneschalen skriver in hen. Du står i skuld till honom.`,
                      )
                    }
                  >
                    Gör till ghoul, med hovets godkännande · 1 blod, en tjänst
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    disabled={busy}
                    onClick={() =>
                      void call(
                        "recruit",
                        { key: c.key, kind: "ghoul", approved: false },
                        (d) => `${String(d.yes ?? "")} Ingen vid hovet vet om det. Än.`,
                      )
                    }
                  >
                    Gör till ghoul i hemlighet · 1 blod
                  </button>
                </div>
              )}
            </article>
          ))}
    </section>
  );
}
