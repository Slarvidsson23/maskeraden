import {
  ASSETS,
  BOON_LABEL,
  NEGATIVE_MARKERS,
  POSITIVE_MARKERS,
  SPHERE_LABEL,
  type AssetKind,
  type Sphere,
} from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useFraga } from "../shell/Fraga.tsx";
import { useState } from "react";
import { callFn } from "../lib/api.ts";
import type { Contact, Place } from "../lib/game.ts";
import type { Boon, ClanMember, DomainRow, HarpyLedger, LedgerRow, Purse, Standing } from "../lib/pilot.ts";
import { money, when } from "../lib/templates.ts";
import { RyktePanel } from "./Rykte.tsx";

type Call = (path: string, body: unknown) => Promise<string | null>;
const who = (c: Contact) => c.nickname ?? c.display_name ?? c.short_desc;

function useCall(client: SupabaseClient, characterId: string, onChanged: () => void) {
  const [msg, setMsg] = useState<string | null>(null);
  const call: Call = async (path, body) => {
    const r = await callFn(client, path, body, { characterId });
    if (r.ok) {
      onChanged();
      setMsg(null);
      return null;
    }
    setMsg(r.error.detail);
    return r.error.detail;
  };
  return { call, msg, setMsg };
}

/* ---------- Ställning: Status, prestige, Harpyans och primogens verktyg ---------- */

export function StandingTab(props: {
  client: SupabaseClient;
  characterId: string;
  standing: Standing | null;
  ledger: HarpyLedger | null;
  clan: ClanMember[];
  contacts: Contact[];
  places: Place[];
  onChanged: () => void;
}) {
  const [fraga, fragaRuta] = useFraga();
  const { call, msg, setMsg } = useCall(props.client, props.characterId, props.onChanged);
  const known = props.contacts.filter((c) => c.name_known);
  const [m, setM] = useState({
    personaId: "",
    positive: true,
    label: POSITIVE_MARKERS[0] as string,
    event: "",
  });
  const [council, setCouncil] = useState({ placeId: "", startsAt: "", topic: "" });
  const s = props.standing;
  const isPrimogen = s?.offices.some((o) => o.startsWith("Primogen")) ?? false;
  return (
    <div className="mk-col" style={{ gap: 20, marginTop: 16 }}>
      {fragaRuta}
      <RyktePanel client={props.client} characterId={props.characterId} />
      {msg && (
        <p className="t-blood" role="alert">
          {msg}
        </p>
      )}
      {s && (
        <div className="mk-row" style={{ gap: 12, flexWrap: "wrap" }}>
          <span className="chip chip-brass">Status {s.status}</span>
          <span className="chip">Klanprestige {s.prestige}</span>
          {s.offices.map((o) => (
            <span key={o} className="chip chip-brass">
              {o}
            </span>
          ))}
        </div>
      )}
      <p className="t-prose-small muted" style={{ maxWidth: 600 }}>
        Status ändras när en Harpya kopplar ett yttrande till en bestämd händelse. Tre markörer av samma slag
        flyttar Status ett steg. Prestige inom klanen ges av klanens primogen.
      </p>
      {s?.markers.map((x, i) => (
        <div key={i} className="mk-card">
          <span className={`chip ${x.positive ? "chip-brass" : "chip-blood"}`}>{x.label}</span>{" "}
          <span className="t-prose-small">{x.event}</span>
          <div className="t-ui-caption muted">
            {x.issuer}
            {x.status === "contested" && " · bestridd"}
          </div>
        </div>
      ))}

      {props.ledger && (
        <section className="mk-card mk-col">
          <h2 className="t-ui-heading">Harpyans register</h2>
          <div className="mk-row" style={{ flexWrap: "wrap" }}>
            <select
              className="field"
              value={m.personaId}
              onChange={(e) => setM({ ...m, personaId: e.target.value })}
              aria-label="Om vem"
            >
              <option value="">Om vem …</option>
              {known.map((c) => (
                <option key={c.persona_id} value={c.persona_id}>
                  {who(c)}
                </option>
              ))}
            </select>
            <select
              className="field"
              value={`${m.positive ? "+" : "-"}${m.label}`}
              onChange={(e) =>
                setM({ ...m, positive: e.target.value.startsWith("+"), label: e.target.value.slice(1) })
              }
              aria-label="Markör"
            >
              {POSITIVE_MARKERS.map((l) => (
                <option key={l} value={`+${l}`}>
                  {l}
                </option>
              ))}
              {NEGATIVE_MARKERS.map((l) => (
                <option key={l} value={`-${l}`}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <input
            className="field"
            placeholder="Händelsen: vad hände, var och när?"
            maxLength={300}
            value={m.event}
            onChange={(e) => setM({ ...m, event: e.target.value })}
          />
          <button
            className="btn"
            disabled={!m.personaId || m.event.trim().length < 3}
            onClick={async () => {
              if (!(await call("social/marker", m))) setM({ ...m, event: "" });
            }}
          >
            Uttala inför hovet
          </button>
          {props.ledger.markers.map((x) => (
            <div key={x.id} className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
              <span className="t-prose-small">
                {x.subject}: {x.label}. {x.event} <span className="muted">({x.issuer})</span>
              </span>
              {!x.mine && x.status === "active" && (
                <button
                  className="btn btn-quiet"
                  onClick={async () => {
                    const reason = await fraga({
                      title: "Bestrid tolkningen",
                      terms:
                        "Harpyan prövar invändningen. Den som bestrider utan grund förlorar själv anseende.",
                      label: "Varför bestrider du tolkningen?",
                      confirm: "Bestrid",
                    });
                    if (reason) void call("social/marker/contest", { markerId: x.id, reason });
                  }}
                >
                  Bestrid
                </button>
              )}
            </div>
          ))}
          {props.ledger.boons.length > 0 && <div className="t-ui-label">Skulder du bevittnar</div>}
          {props.ledger.boons.map((bn) => (
            <div key={bn.id} className="mk-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
              <span className="t-prose-small">
                {bn.debtor} är skyldig {bn.creditor}: {bn.terms} <span className="muted">({bn.status})</span>
              </span>
              {bn.witness_status === "pending" && (
                <span className="mk-row">
                  <button
                    className="btn btn-quiet"
                    onClick={() => call("social/boon/witness", { boonId: bn.id, accept: true })}
                  >
                    Bevittna
                  </button>
                  <button
                    className="btn btn-quiet"
                    onClick={() => call("social/boon/witness", { boonId: bn.id, accept: false })}
                  >
                    Avböj
                  </button>
                </span>
              )}
            </div>
          ))}
        </section>
      )}

      {props.clan.length > 0 && (
        <section className="mk-card mk-col">
          <h2 className="t-ui-heading">Klanens medlemmar</h2>
          {props.clan.map((c) => (
            <div key={c.persona_id} className="mk-row" style={{ justifyContent: "space-between" }}>
              <span>
                {c.label} <span className="muted">prestige {c.prestige}</span>
              </span>
              <span className="mk-row">
                <button
                  className="btn btn-quiet"
                  onClick={() => call("social/prestige", { personaId: c.persona_id, delta: 1 })}
                >
                  Ge förtroende
                </button>
                <button
                  className="btn btn-quiet"
                  onClick={() => call("social/prestige", { personaId: c.persona_id, delta: -1 })}
                >
                  Dra tillbaka
                </button>
              </span>
            </div>
          ))}
        </section>
      )}

      {(isPrimogen || s?.offices.includes("Furste")) && (
        <section className="mk-card mk-col">
          <h2 className="t-ui-heading">Kalla till rådsmöte</h2>
          <select
            className="field"
            value={council.placeId}
            onChange={(e) => setCouncil({ ...council, placeId: e.target.value })}
          >
            <option value="">Var …</option>
            {props.places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            className="field"
            type="datetime-local"
            value={council.startsAt}
            onChange={(e) => setCouncil({ ...council, startsAt: e.target.value })}
          />
          <input
            className="field"
            placeholder="Ämnet"
            maxLength={500}
            value={council.topic}
            onChange={(e) => setCouncil({ ...council, topic: e.target.value })}
          />
          <button
            className="btn"
            disabled={!council.placeId || !council.startsAt || council.topic.trim().length < 3}
            onClick={async () => {
              const e = await call("social/council", {
                ...council,
                startsAt: new Date(council.startsAt).toISOString(),
              });
              if (!e) setMsg("Rådet är kallat. Inbjudan har gått till furste, seneschal och primogen.");
            }}
          >
            Kalla rådet
          </button>
        </section>
      )}
    </div>
  );
}

/* ---------- Tjänsteskulder ---------- */

const STATUS_TEXT: Record<string, string> = {
  proposed: "föreslagen",
  active: "gäller",
  invoked: "åberopad",
  disputed: "hos hovet",
  paid: "betald",
  settled: "förlikt",
  forgiven: "efterskänkt",
  broken: "bruten",
  declined: "avböjd",
};

export function BoonsTab(props: {
  client: SupabaseClient;
  characterId: string;
  boons: Boon[];
  contacts: Contact[];
  onChanged: () => void;
}) {
  const [fraga, fragaRuta] = useFraga();
  const { call, msg } = useCall(props.client, props.characterId, props.onChanged);
  const known = props.contacts.filter((c) => c.name_known);
  const [f, setF] = useState({
    personaId: "",
    myRole: "debtor" as "debtor" | "creditor",
    level: "minor",
    terms: "",
    trigger: "",
    transferable: false,
    witnessPersonaId: "",
  });
  const act = async (b: Boon, action: string, needText = false) => {
    const text = needText
      ? await fraga(
          action === "invoke"
            ? {
                title: "Kräv in tjänsten",
                terms:
                  "Den som är skyldig får frågan och svarar. Vägrar hen inför en harpya förlorar hen anseende.",
                label: "Vad begär du?",
                confirm: "Kräv in",
              }
            : { title: "Svara", label: "Ditt svar", confirm: "Skicka" },
        )
      : "";
    if (needText && !text) return;
    void call("social/boon/act", { boonId: b.id, action, text });
  };
  return (
    <div className="mk-col" style={{ gap: 16, marginTop: 16 }}>
      {fragaRuta}
      {msg && (
        <p className="t-blood" role="alert">
          {msg}
        </p>
      )}
      <p className="t-prose-small muted" style={{ maxWidth: 600 }}>
        En tjänsteskuld är ett löfte som andra i Camarillan har intresse av att se hållet. Med en Harpya som
        vittne erkänns den av hovet, och den som vägrar infria den förlorar anseende.
      </p>
      {props.boons.map((b) => {
        const proposedByMe = b.proposed_by === b.my_role;
        return (
          <article key={b.id} className="mk-card">
            <div className="t-ui-caption muted">
              {b.my_role === "debtor" ? `Du är skyldig ${b.other_label}` : `${b.other_label} är skyldig dig`}{" "}
              · {BOON_LABEL[b.level]} · {STATUS_TEXT[b.status] ?? b.status}
              {b.witness_label &&
                ` · vittne: ${b.witness_label}${b.witness_status === "pending" ? " (väntar)" : ""}`}
            </div>
            <p className="t-prose" style={{ margin: "4px 0" }}>
              {b.terms}
            </p>
            {b.request && <p className="t-prose-small">Begäran: ”{b.request}”</p>}
            {b.response && <p className="t-prose-small">Svar: ”{b.response}”</p>}
            {b.deadline && <div className="t-ui-caption t-amber">Svara senast {when(b.deadline)}</div>}
            <div className="mk-row" style={{ flexWrap: "wrap" }}>
              {b.status === "proposed" && !proposedByMe && (
                <>
                  <button className="btn" onClick={() => act(b, "accept")}>
                    Bekräfta
                  </button>
                  <button className="btn btn-quiet" onClick={() => act(b, "decline")}>
                    Avböj
                  </button>
                </>
              )}
              {b.status === "active" && b.my_role === "creditor" && (
                <>
                  <button className="btn" onClick={() => act(b, "invoke", true)}>
                    Åberopa
                  </button>
                  <button className="btn btn-quiet" onClick={() => act(b, "forgive")}>
                    Efterskänk
                  </button>
                </>
              )}
              {b.status === "invoked" && b.my_role === "debtor" && (
                <>
                  <button className="btn" onClick={() => act(b, "fulfil", true)}>
                    Infria
                  </button>
                  <button className="btn btn-quiet" onClick={() => act(b, "offer_equivalent", true)}>
                    Föreslå annat
                  </button>
                  <button className="btn btn-quiet" onClick={() => act(b, "dispute", true)}>
                    Bestrid
                  </button>
                  <button className="btn btn-quiet" onClick={() => act(b, "refuse", true)}>
                    Vägra
                  </button>
                </>
              )}
              {b.status === "invoked" && b.my_role === "creditor" && (
                <button className="btn" onClick={() => act(b, "confirm_paid")}>
                  Skulden är betald
                </button>
              )}
            </div>
          </article>
        );
      })}
      <section className="mk-card mk-col">
        <h2 className="t-ui-heading">Gör upp om en tjänst</h2>
        {known.length === 0 ? (
          <p className="t-prose-small muted">Du kan bara göra upp med den du vet vem det är.</p>
        ) : (
          <>
            <div className="mk-row" style={{ flexWrap: "wrap" }}>
              <select
                className="field"
                value={f.personaId}
                onChange={(e) => setF({ ...f, personaId: e.target.value })}
                aria-label="Med vem"
              >
                <option value="">Med vem …</option>
                {known.map((c) => (
                  <option key={c.persona_id} value={c.persona_id}>
                    {who(c)}
                  </option>
                ))}
              </select>
              <select
                className="field"
                value={f.myRole}
                onChange={(e) => setF({ ...f, myRole: e.target.value as "debtor" | "creditor" })}
                aria-label="Vem är skyldig"
              >
                <option value="debtor">Jag blir skyldig</option>
                <option value="creditor">Hen blir skyldig mig</option>
              </select>
              <select
                className="field"
                value={f.level}
                onChange={(e) => setF({ ...f, level: e.target.value })}
                aria-label="Nivå"
              >
                {Object.entries(BOON_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              className="field"
              rows={2}
              placeholder="Vad tjänsten gäller"
              maxLength={1000}
              value={f.terms}
              onChange={(e) => setF({ ...f, terms: e.target.value })}
            />
            <input
              className="field"
              placeholder="Vad som utlöser den (valfritt)"
              maxLength={300}
              value={f.trigger}
              onChange={(e) => setF({ ...f, trigger: e.target.value })}
            />
            <div className="mk-row" style={{ flexWrap: "wrap" }}>
              <select
                className="field"
                value={f.witnessPersonaId}
                onChange={(e) => setF({ ...f, witnessPersonaId: e.target.value })}
                aria-label="Vittne"
              >
                <option value="">Inget vittne</option>
                {known.map((c) => (
                  <option key={c.persona_id} value={c.persona_id}>
                    Harpya som vittne: {who(c)}
                  </option>
                ))}
              </select>
              <label className="mk-row">
                <input
                  type="checkbox"
                  checked={f.transferable}
                  onChange={(e) => setF({ ...f, transferable: e.target.checked })}
                />
                Får överlåtas
              </label>
            </div>
            <button
              className="btn"
              disabled={!f.personaId || f.terms.trim().length < 3}
              onClick={async () => {
                const e = await call("social/boon/propose", {
                  ...f,
                  witnessPersonaId: f.witnessPersonaId || null,
                });
                if (!e) setF({ ...f, terms: "", trigger: "" });
              }}
            >
              Föreslå
            </button>
          </>
        )}
      </section>
    </div>
  );
}

/* ---------- Domäner och kapital ---------- */

const LEDGER_TEXT: Record<string, string> = {
  yield: "Avkastning",
  tithe_paid: "Furstens tionde",
  tithe_received: "Tionde",
  income: "Inkomst",
  upkeep: "Underhåll",
  spoiled: "Förlorat",
  gift: "Gåva",
  start: "Start",
};

export function DomainsTab(props: {
  client: SupabaseClient;
  characterId: string;
  domains: DomainRow[];
  purse: Purse | null;
  economy: LedgerRow[];
  contacts: Contact[];
  onChanged: () => void;
  /** Kapitalet står redan överst bland tillgångarna. */
  hidePurse?: boolean;
}) {
  const [fraga, fragaRuta] = useFraga();
  const { call, msg, setMsg } = useCall(props.client, props.characterId, props.onChanged);
  const [gift, setGift] = useState({ personaId: "", amount: 1 });
  const p = props.purse;
  const statusText: Record<string, string> = {
    prince: "Furstens mark",
    commons: "Allmänning",
    domain: "Erkänd domän",
    vacant: "Ledigt",
    contested: "Omstritt",
    elysium: "Elysium",
    forbidden: "Förbjudet",
  };
  return (
    <div className="mk-col" style={{ gap: 16, marginTop: 16 }}>
      {fragaRuta}
      {msg && (
        <p className="t-prose-small" role="status">
          {msg}
        </p>
      )}
      {p && (
        <section className="mk-card mk-col">
          {!props.hidePurse && (
            <div className="mk-row" style={{ gap: 12, flexWrap: "wrap" }}>
              <span className="chip chip-brass">Kapital {money(p.capital)} K</span>
              <span className="chip">Underrättelser {money(p.intel)} U</span>
              {Object.entries(p.influence)
                .filter(([, v]) => v > 0)
                .map(([k, v]) => (
                  <span key={k} className="chip">
                    {SPHERE_LABEL[k as Sphere] ?? k} {money(v)} I
                  </span>
                ))}
            </div>
          )}
          {p.upkeep_warned && (
            <p className="t-blood">
              Underhållet räckte inte förra kapitlet. Nästa gång förfaller förvaltningen.
            </p>
          )}
          <label className="mk-row">
            <span className="t-ui-label">Inflytandet går till</span>
            <select
              className="field"
              value={p.home_sphere}
              onChange={(e) => call("economy/sphere", { sphere: e.target.value })}
            >
              {Object.entries(SPHERE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <p className="t-ui-caption muted">
            Avkastning, inkomst och underhåll avräknas vid kapitelskiftet. Inflytande och underrättelser över
            3 förloras.
          </p>
        </section>
      )}
      <table className="staff-table">
        <thead>
          <tr>
            <th>Område</th>
            <th>Status</th>
            <th>Innehavare</th>
            <th>Tillgångar</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {props.domains.map((d) => (
            <tr key={d.area_id}>
              <td>
                {d.area} <span className="muted">{d.district}</span>
              </td>
              <td>{statusText[d.status] ?? d.status}</td>
              <td>{d.mine ? "du" : (d.holder ?? "")}</td>
              <td className="t-ui-caption">
                {d.assets
                  .map((a) => `${a.name} (${ASSETS[a.kind as AssetKind]?.name ?? a.kind} ${a.level})`)
                  .join(", ")}
              </td>
              <td>
                {d.status === "vacant" && (
                  <button
                    className="btn btn-quiet"
                    onClick={async () => {
                      const text = await fraga({
                        title: `Sök erkännande för ${d.area}`,
                        terms:
                          "Ansökan går till hovet och syns för fursten och seneschalen, som avgör den vid nästa hov. Blir området ditt får du jakträtt där och svarar för Maskeraden i det; tillgångarna i området följer inte med.",
                        label: "Vad säger du till fursten? Varför ska området bli ditt?",
                        confirm: "Lämna in ansökan",
                      });
                      if (text === null) return;
                      if (!(await call("economy/domain", { areaId: d.area_id, text })))
                        setMsg("Ärendet ligger hos hovet. Fursten eller seneschalen avgör.");
                    }}
                  >
                    Sök erkännande
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <section className="mk-card mk-col">
        <h2 className="t-ui-heading">Ge kapital</h2>
        <div className="mk-row" style={{ flexWrap: "wrap" }}>
          <select
            className="field"
            aria-label="Mottagare"
            value={gift.personaId}
            onChange={(e) => setGift({ ...gift, personaId: e.target.value })}
          >
            <option value="">Till …</option>
            {props.contacts
              .filter((c) => c.name_known)
              .map((c) => (
                <option key={c.persona_id} value={c.persona_id}>
                  {who(c)}
                </option>
              ))}
          </select>
          <input
            className="field"
            type="number"
            min={1}
            value={gift.amount}
            onChange={(e) => setGift({ ...gift, amount: Number(e.target.value) })}
            aria-label="Belopp i K"
          />
          <button
            className="btn"
            disabled={!gift.personaId || gift.amount < 1}
            onClick={() => call("economy/give", gift)}
          >
            Ge
          </button>
        </div>
      </section>
      {props.economy.length > 0 && (
        <section>
          <div className="t-ui-label">Senaste rörelser</div>
          {props.economy.map((r, i) => (
            <div key={i} className="t-prose-small">
              {LEDGER_TEXT[r.kind] ?? r.kind}: {r.capital ? `${money(r.capital)} K ` : ""}
              {r.influence ? `${money(r.influence)} I ` : ""}
              {r.intel ? `${money(r.intel)} U ` : ""}
              <span className="muted">{r.note}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
