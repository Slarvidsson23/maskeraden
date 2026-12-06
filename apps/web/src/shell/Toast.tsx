import { useEffect } from "react";

export interface ToastMessage {
  /** Ny nyckel för varje svar, så att samma text två gånger i rad ändå visas på nytt. */
  key: number;
  text: string;
  tone?: "ok" | "denied";
}

/**
 * Svaret på något du just gjorde, fäst längst ner i fönstret så att det syns var du än har skrollat.
 * Det försvinner av sig självt efter en stund, eller när du stänger det.
 */
export function Toast(props: { message: ToastMessage | null; onClose: () => void; ms?: number }) {
  const { message, onClose, ms = 9000 } = props;
  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(onClose, ms);
    return () => window.clearTimeout(t);
  }, [message, onClose, ms]);
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {message && (
        <div key={message.key} className={`toast ${message.tone === "denied" ? "toast-denied" : ""}`}>
          <span className="t-prose-small">{message.text}</span>
          <button className="btn btn-quiet toast-close" onClick={onClose} aria-label="Stäng">
            ×
          </button>
        </div>
      )}
    </div>
  );
}
