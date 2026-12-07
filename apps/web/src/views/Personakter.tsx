/**
 * Personakterna: människorna rollen har mött, vad de minns av henne och vad hon själv har tagit reda på om dem. Varje
 * akt fylls i rad för rad: fråga runt (en timme) eller skugga (två timmar), en gång per person och natt. En hemlighet
 * kan hon pressa personen med, eller sälja vidare. Båda går att göra en gång, och båda kan slå tillbaka.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { callFn } from "../lib/api.ts";
import { rpc } from "../lib/rpc.ts";
import type { KnownNpc } from "../lib/staden.ts";
import { Icon } from "@maskeraden/ui";

interface DossierFact {
  field: "home" | "routine" | "income" | "hunts" | "secret";
  key: string | null;
  body: string;
  value: 1 | 2 | 3 | null;
  gives: "betalar" | "berättar" | "tjänst" | null;
  used: "pressed" | "sold" | null;
}

export interface Dossier {
  slug: string;
  name: string;
  short_desc: string;
  kind: string;
  attitude: number;
  trust: number;
  beliefs: string[];
  looked_into_tonight: boolean;
  facts: DossierFact[];
}

const FIELD: Record<DossierFact["field"], string> = {
  home: "Bor",
  routine: "Nätterna",
  income: "Lever av",
  hunts: "Jagar",
  secret: "Hemlighet",
};

const WEIGHT = ["", "obehaglig om den kommer ut", "skadlig om den kommer ut", "förödande om den kommer ut"];
const GIVES: Record<NonNullable<DossierFact["gives"]>, string> = {
  betalar: "hen skulle hellre betala",
  berättar: "hen skulle hellre berätta något",
  tjänst: "hen skulle hellre stå i skuld",
};

function attitudeWord(a: number): string {
  return a >= 2
    ? "tycker om dig"
    : a === 1
      ? "vänligt inställd"
      : a === 0
        ? "avvaktande"
        : a === -1
          ? "misstänksam"
          : "fientlig";
}

function trustWord(t: number): string {
  return t >= 2
    ? "litar på dig"
    : t === 1
      ? "tror dig för det mesta"
      : t === 0
        ? "vet inte om hen kan lita på dig"
        : "litar inte på dig";
}

function when(at: string): string {
  return new Date(at).toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
}

export function useDossiers(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "my_dossiers", { p_character: characterId }).then(({ data }) =>
      setDossiers(((data ?? []) as unknown as Dossier[]) ?? []),
    );
  }, [client, characterId, refresh]);
  return dossiers;
}

export function PeopleSection(props: {
  client: SupabaseClient;
  characterId: string;
  npcs: KnownNpc[];
  onChanged: () => void;
}) {
  const [tick, setTick] = useState(0);
  const dossiers = useDossiers(props.client, props.characterId, tick);
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ slug: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const history = new Map(props.npcs.map((n) => [n.name, n.history]));

  const act = async (slug: string, path: string, body: Record<string, unknown>) => {
    setBusy(true);
    const r = await callFn<Record<string, unknown>>(props.client, `characters/dossier/${path}`, body, {
      characterId: props.characterId,
    });
    setBusy(false);
    if (!r.ok) return setMsg({ slug, text: r.error.detail });
    const d = r.data;
    let text = "";
    if (path === "investigate") {
      const l = d.learned as { field: DossierFact["field"]; body: string } | null;
      text = l
        ? l.field === "secret"
          ? "Du fick veta något hen inte vill att någon ska veta."
          : `Du fick veta mer: ${FIELD[l.field].toLowerCase()}.`
        : "Natten gav inget du inte redan visste.";
    } else if (path === "press") {
      text = d.yields
        ? d.gives === "betalar"
          ? `Hen gav efter och betalade ${String(d.paysK)} K.`
          : d.gives === "berättar"
            ? `Hen gav efter och berättade: ${(d.tells as { text: string } | null)?.text ?? ""}`
            : "Hen gav efter. Hen står i skuld till dig nu."
        : d.retaliates
          ? "Hen vägrade, och du såg i hens ögon att det inte är över."
          : "Hen vägrade. Hemligheten är inte värd lika mycket nu.";
    } else {
      text = d.found
        ? `Du fick ${String(d.priceK)} K. Hemligheten var för tung för att stanna anonym: hen vet vem som sålde den.`
        : `Du fick ${String(d.priceK)} K, och ingen vet var det kom ifrån.`;
    }
    setMsg({ slug, text });
    setTick((t) => t + 1);
    props.onChanged();
  };

  return (
    <section aria-labelledby="npcs-heading">
      <h2 id="npcs-heading" className="t-ui-heading">
        <Icon name="person" className="heading-icon" />
        Människor du har mött
      </h2>
      {dossiers.length === 0 && <p className="t-prose-small muted">Ingen i staden minns dig ännu.</p>}
      {dossiers.map((n) => {
        const isOpen = open === n.slug;
        const h = history.get(n.name) ?? [];
        const secrets = n.facts.filter((f) => f.field === "secret");
        const rest = n.facts.filter((f) => f.field !== "secret");
        return (
          <article key={n.slug} className="mk-card dossier">
            <button
              type="button"
              className="dossier-head"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : n.slug)}
            >
              <span className="t-ui-label">{n.name}</span>
              <span className="t-ui-caption muted"> · {n.short_desc}</span>
              <span className="t-ui-caption dossier-mood">
                {attitudeWord(n.attitude)}, {trustWord(n.trust)}
              </span>
            </button>
            {h.length > 0 && !isOpen && (
              <p className="t-prose-small" style={{ margin: "4px 0 0" }}>
                <span className="t-ui-caption muted">{when(h[h.length - 1]!.at)}: </span>
                {h[h.length - 1]!.note}
              </p>
            )}
            {isOpen && (
              <div className="mk-col" style={{ gap: 8, marginTop: 8 }}>
                {n.beliefs.length > 0 && (
                  <p className="t-ui-caption">Hen tror att du är: {n.beliefs.join(", ")}.</p>
                )}
                <dl className="dossier-facts t-prose-small">
                  {rest.map((f) => (
                    <div key={f.field}>
                      <dt className="t-ui-caption muted">{FIELD[f.field]}</dt>
                      <dd>{f.body}</dd>
                    </div>
                  ))}
                  {rest.length === 0 && secrets.length === 0 && (
                    <p className="muted">Akten är tom. Du vet bara det hen själv har visat dig.</p>
                  )}
                </dl>
                {secrets.map((f) => (
                  <div key={f.key} className="dossier-secret">
                    <div className="t-ui-caption muted">
                      {FIELD.secret}, {WEIGHT[f.value ?? 1]}; {GIVES[f.gives ?? "betalar"]}
                    </div>
                    <p className="t-prose-small" style={{ margin: "2px 0 6px" }}>
                      {f.body}
                    </p>
                    {f.used ? (
                      <div className="t-ui-caption muted">
                        {f.used === "pressed"
                          ? "Du har redan pressat hen med det."
                          : "Du har sålt det vidare."}
                      </div>
                    ) : (
                      <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn"
                          disabled={busy}
                          onClick={() => act(n.slug, "press", { npc: n.slug, secret: f.key })}
                        >
                          Pressa hen med det · 1 h
                        </button>
                        <button
                          type="button"
                          className="btn btn-quiet"
                          disabled={busy}
                          onClick={() => act(n.slug, "sell", { npc: n.slug, secret: f.key })}
                        >
                          Sälj det vidare · {f.value ?? 1} K
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy || n.looked_into_tonight}
                    onClick={() => act(n.slug, "investigate", { npc: n.slug, method: "ask" })}
                  >
                    Fråga runt om hen · 1 h
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy || n.looked_into_tonight}
                    onClick={() => act(n.slug, "investigate", { npc: n.slug, method: "shadow" })}
                  >
                    Skugga hen · 2 h
                  </button>
                </div>
                {n.looked_into_tonight && (
                  <p className="t-ui-caption muted">Du har redan tagit reda på något om hen i natt.</p>
                )}
                {h.length > 0 && (
                  <>
                    <div className="t-ui-caption muted">Vad hen minns</div>
                    <ul className="t-prose-small" style={{ margin: 0 }}>
                      {h
                        .slice(-5)
                        .reverse()
                        .filter((x) => x.note)
                        .map((x) => (
                          <li key={x.at}>
                            <span className="t-ui-caption muted">{when(x.at)}: </span>
                            {x.note}
                          </li>
                        ))}
                    </ul>
                  </>
                )}
              </div>
            )}
            {msg?.slug === n.slug && (
              <p className="t-prose-small" role="status" style={{ marginTop: 6 }}>
                {msg.text}
              </p>
            )}
          </article>
        );
      })}
    </section>
  );
}
