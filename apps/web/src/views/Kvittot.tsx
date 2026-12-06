/**
 * Kapitlets kvitto: vad rollen ville, vad hon gjorde, vad det kostade och vem som minns. Står i I natt när
 * kapitlet är avgjort, tills spelaren har läst det.
 */
import { Icon, Tag } from "@maskeraden/ui";
import { useState } from "react";
import type { ChapterReceipt } from "../lib/city.ts";

export function Kvittot(props: { receipt: ChapterReceipt | null; characterId: string }) {
  const key = `mk.kvitto.${props.characterId}.${props.receipt?.title ?? ""}`;
  const [closed, setClosed] = useState(() => {
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });
  const r = props.receipt;
  if (!r || closed) return null;
  const close = () => {
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* utan lagring visas kvittot igen nästa gång */
    }
    setClosed(true);
  };
  return (
    <section
      className="mk-card mk-col kvitto official"
      style={{ gap: 10, marginTop: 24, maxWidth: 640 }}
      aria-labelledby="kvitto-heading"
    >
      <h2 id="kvitto-heading" className="t-title" style={{ fontSize: 22, margin: 0 }}>
        <Icon name="seal" className="heading-icon" />
        {r.title}
      </h2>
      <p className="t-prose" style={{ margin: 0 }}>
        {r.wanted}
      </p>
      {r.did.length > 0 && (
        <div>
          <h3 className="t-ui-label" style={{ margin: 0 }}>
            Det du gjorde
          </h3>
          <ul className="kvitto-lista">
            {r.did.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      )}
      {r.cost.length > 0 && (
        <div>
          <h3 className="t-ui-label" style={{ margin: 0 }}>
            Vad det kostade
          </h3>
          <ul className="kvitto-lista">
            {r.cost.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      )}
      {r.remembers.length > 0 && (
        <div>
          <h3 className="t-ui-label" style={{ margin: 0 }}>
            Vem som minns
          </h3>
          <div className="tags" style={{ marginTop: 4 }}>
            {r.remembers.map((m) => (
              <Tag
                key={m.name}
                tone={
                  m.word.startsWith("kommer inte") || m.word.includes("kallt")
                    ? "blood"
                    : m.word === "minns dig"
                      ? "muted"
                      : "frost"
                }
                icon="person"
              >
                {m.name} {m.word}
              </Tag>
            ))}
          </div>
        </div>
      )}
      {r.city && (
        <p className="t-ui-caption" style={{ margin: 0 }}>
          <span className="t-ui-label">Det staden fick veta: </span>
          {r.city}
        </p>
      )}
      <div>
        <button className="btn btn-quiet" onClick={close}>
          Lägg kvittot i dagboken
        </button>
      </div>
    </section>
  );
}
