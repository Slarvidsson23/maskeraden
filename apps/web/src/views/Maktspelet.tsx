import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { Icon, Tag, type TagTone } from "@maskeraden/ui";
import { callFn } from "../lib/api.ts";

interface FactionCard {
  slug: string;
  name: string;
  kind: "hov" | "krets" | "nätverk" | "ställe";
  level: 1 | 2 | 3;
  said: string;
  members: string[];
  meets: string | null;
  suspicion: string | null;
  truth: string | null;
}
interface BondRow {
  from: string;
  to: string;
  said: string;
  truth: string | null;
}
interface ClanCard {
  slug: string;
  name: string;
  epithet: string;
  own: boolean;
  step: 1 | 2 | 3;
  steps: string[];
}

const LEVEL: Record<1 | 2 | 3, { label: string; tone: TagTone }> = {
  1: { label: "Anar", tone: "muted" },
  2: { label: "Misstänker", tone: "amber" },
  3: { label: "Vet", tone: "moon" },
};
const KIND: Record<FactionCard["kind"], string> = {
  hov: "Hov",
  krets: "Krets",
  nätverk: "Nätverk",
  ställe: "Ställe",
};
const CLAN_STEP = ["", "Det alla vet", "Det man hör", "Det klanen vet om sig själv"];

/**
 * Grupperingarna: det som sägs och det som är, och vad de mäktiga tycker om varandra. Bara det rollen har sett
 * eller fått veta kommer hit; resten finns inte i klienten.
 */
export function FactionsPanel(props: { client: SupabaseClient; characterId: string }) {
  const [data, setData] = useState<{ factions: FactionCard[]; bonds: BondRow[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void callFn<{ factions: FactionCard[]; bonds: BondRow[] }>(
      props.client,
      "characters/factions",
      {},
      { characterId: props.characterId },
    ).then((r) => (r.ok ? setData(r.data) : setError(r.error.detail)));
  }, [props.client, props.characterId]);
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p className="muted">Hämtar…</p>;
  return (
    <div className="mk-col" style={{ gap: 16 }}>
      <p className="t-prose-small muted" style={{ margin: 0, maxWidth: 680 }}>
        Varje gruppering har det som sägs om den och det som är sant. Du ser det som sägs när du har mött
        någon i den. Det verkliga får du veta genom det du ser, hör och tar reda på, och kunskap som berättas
        vidare blir mindre säker på vägen.
      </p>
      {data.factions.length === 0 ? (
        <p className="t-prose muted">Du har inte mött någon som hör till något ännu.</p>
      ) : (
        <div className="card-grid">
          {data.factions.map((f) => (
            <article
              key={f.slug}
              className={`mk-card mk-col lift edge accent-${LEVEL[f.level].tone}`}
              style={{ gap: 6 }}
            >
              <div className="tags">
                <Tag tone={LEVEL[f.level].tone} icon="eye">
                  {LEVEL[f.level].label}
                </Tag>
                <Tag tone="brass" icon="people">
                  {KIND[f.kind]}
                </Tag>
              </div>
              <h3 className="t-title" style={{ fontSize: 20, margin: 0 }}>
                {f.name}
              </h3>
              <div>
                <div className="t-ui-label">Det som sägs</div>
                <p className="t-prose-small" style={{ margin: 0 }}>
                  {f.said}
                </p>
              </div>
              <div>
                <div className="t-ui-label">Det som är</div>
                <p className="t-prose-small" style={{ margin: 0 }}>
                  {f.truth ?? (f.suspicion ? `Du misstänker: ${f.suspicion}` : "Det vet du inte än.")}
                </p>
              </div>
              <p className="t-ui-caption muted" style={{ margin: 0 }}>
                Du har mött: {f.members.length ? f.members.join(", ") : "ingen av dem själv"}.
                {f.meets ? ` De möts: ${f.meets}.` : ""}
              </p>
            </article>
          ))}
        </div>
      )}

      <section className="mk-col" style={{ gap: 8 }} aria-labelledby="banden">
        <h2 id="banden" className="t-ui-heading" style={{ margin: 0 }}>
          <Icon name="handshake" className="heading-icon" />
          Vem om vem
        </h2>
        {data.bonds.length === 0 ? (
          <p className="t-ui-caption muted" style={{ margin: 0 }}>
            När du har mött två som har något med varandra att göra ser du det här.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="bond-table">
              <thead>
                <tr>
                  <th scope="col">Vem</th>
                  <th scope="col">Om vem</th>
                  <th scope="col">Det som syns</th>
                  <th scope="col">Det du vet</th>
                </tr>
              </thead>
              <tbody>
                {data.bonds.map((b) => (
                  <tr key={`${b.from}-${b.to}`}>
                    <td>{b.from}</td>
                    <td>{b.to}</td>
                    <td>{b.said}</td>
                    <td className={b.truth ? "" : "muted"}>{b.truth ?? "Inget mer än så."}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

/** Klanerna, steg för steg: det alla vet, det man hör och det klanen vet om sig själv. */
export function ClansPanel(props: { client: SupabaseClient; characterId: string }) {
  const [clans, setClans] = useState<ClanCard[] | null>(null);
  const [mortal, setMortal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void callFn<{ clans: ClanCard[]; mortal?: boolean }>(
      props.client,
      "characters/clans",
      {},
      { characterId: props.characterId },
    ).then((r) => {
      if (!r.ok) return setError(r.error.detail);
      setClans(r.data.clans);
      setMortal(!!r.data.mortal);
    });
  }, [props.client, props.characterId]);
  if (error) return <p role="alert">{error}</p>;
  if (!clans) return <p className="muted">Hämtar…</p>;
  // En människa vet inte att klanerna finns (feedbacken 13 december).
  if (mortal && clans.length === 0)
    return (
      <p className="t-prose-small muted" style={{ margin: 0, maxWidth: 680 }}>
        Du har hört sägner om dem som inte dör: i krogarna, i kyrkan, från gamla kvinnor vid elden. Mer än så
        vet du inte. Ännu.
      </p>
    );
  return (
    <div className="mk-col" style={{ gap: 16 }}>
      <p className="t-prose-small muted" style={{ margin: 0, maxWidth: 680 }}>
        {mortal
          ? "Det du har hört om dem som inte dör. Mer får du veta om du överlever."
          : "Din egen klan känner du inifrån. De andra lär du känna genom dem du möter: när du har noterat vilken klan två personer hör till hör du mer om den. Klaner du aldrig har mött finns inte här än."}
      </p>
      <div className="card-grid">
        {clans.map((c) => (
          <article
            key={c.slug}
            className={`mk-card mk-col lift edge accent-${c.own ? "brass" : "moon"}`}
            style={{ gap: 6 }}
          >
            <div className="tags">
              {c.own && (
                <Tag tone="brass" icon="key">
                  Din klan
                </Tag>
              )}
              <Tag tone="moon" icon="lore">
                {c.step} av 3
              </Tag>
            </div>
            <h3 className="t-title" style={{ fontSize: 20, margin: 0 }}>
              {c.name}
            </h3>
            <div className="t-epithet muted">{c.epithet}</div>
            {c.steps.map((text, i) => (
              <div key={i}>
                <div className="t-ui-label">{CLAN_STEP[i + 1]}</div>
                <p className="t-prose-small" style={{ margin: 0 }}>
                  {text}
                </p>
              </div>
            ))}
            {c.step < 3 && (
              <p className="t-ui-caption muted" style={{ margin: 0 }}>
                {c.step === 1
                  ? "Mer får du höra när du har lärt känna fler av dem."
                  : "Det sista vet bara klanen själv."}
              </p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
