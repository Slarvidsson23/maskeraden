/**
 * En fråga i spelets egen form i stället för webbläsarens prompt(): rubrik, villkor, ett textfält och två knappar.
 * Fokus står i fältet när den öppnas och går tillbaka till knappen som öppnade den när den stängs
 * (genomspelningen 12 december: domänanspråket öppnade en webbläsardialog utan villkor eller följder).
 */
import { useCallback, useEffect, useRef, useState } from "react";

export interface FragaOpts {
  title: string;
  /** Vad som gäller: vem som avgör, vad det kostar, vad det öppnar. */
  terms?: string;
  label: string;
  confirm: string;
  placeholder?: string;
  /** Får svaret vara tomt? */
  optional?: boolean;
}

interface Open extends FragaOpts {
  resolve: (v: string | null) => void;
}

/** Ger en funktion som frågar och väntar på svaret, och elementet som ska ritas någonstans i vyn. */
export function useFraga(): [(o: FragaOpts) => Promise<string | null>, React.ReactNode] {
  const [open, setOpen] = useState<Open | null>(null);
  const origin = useRef<HTMLElement | null>(null);
  const ask = useCallback(
    (o: FragaOpts) =>
      new Promise<string | null>((resolve) => {
        origin.current = document.activeElement as HTMLElement | null;
        setOpen({ ...o, resolve });
      }),
    [],
  );
  const close = (v: string | null) => {
    open?.resolve(v);
    setOpen(null);
    window.setTimeout(() => origin.current?.focus(), 0);
  };
  return [ask, open ? <FragaRuta key={open.title} o={open} onClose={close} /> : null];
}

function FragaRuta(props: { o: Open; onClose: (v: string | null) => void }) {
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    field.current?.focus();
  }, []);
  const ok = props.o.optional || text.trim().length > 0;
  return (
    <div
      className="mk-card mk-col fraga"
      role="dialog"
      aria-modal="false"
      aria-labelledby="fraga-rubrik"
      style={{ gap: 8, marginTop: 12 }}
      onKeyDown={(e) => {
        if (e.key === "Escape") props.onClose(null);
      }}
    >
      <h3 id="fraga-rubrik" className="t-ui-heading" style={{ margin: 0 }}>
        {props.o.title}
      </h3>
      {props.o.terms && (
        <p className="t-prose-small" style={{ margin: 0 }}>
          {props.o.terms}
        </p>
      )}
      <label className="t-ui-label" htmlFor="fraga-falt">
        {props.o.label}
      </label>
      <textarea
        id="fraga-falt"
        ref={field}
        className="field t-prose"
        rows={3}
        value={text}
        placeholder={props.o.placeholder}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!ok}
          onClick={() => props.onClose(text.trim())}
        >
          {props.o.confirm}
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => props.onClose(null)}>
          Avbryt
        </button>
      </div>
    </div>
  );
}
