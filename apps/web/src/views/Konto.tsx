import type { SupabaseClient } from "@supabase/supabase-js";
import { BUILD_ID } from "../lib/bygg.ts";
import { useEffect, useRef, useState } from "react";
import { callFn } from "../lib/api.ts";
import { askForNotifications, notificationsWanted } from "../lib/notiser.ts";

/** Kontot: registerutdraget och radering. Står på rollbladet, utanför rollen. */
export function AccountCard(props: { client: SupabaseClient; signum: string | null; onDeleted: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [notify, setNotify] = useState(notificationsWanted);

  async function exportData() {
    setBusy(true);
    const r = await callFn<Record<string, unknown>>(props.client, "account/export", {});
    setBusy(false);
    if (!r.ok) return setMsg(r.error.detail);
    const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "maskeraden-mina-uppgifter.json";
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Dina uppgifter är nedladdade.");
  }

  async function remove() {
    setBusy(true);
    const r = await callFn(props.client, "account/delete", { confirm });
    setBusy(false);
    if (!r.ok) return setMsg(r.error.detail);
    props.onDeleted();
  }

  return (
    <section className="mk-card mk-col" style={{ gap: 8, marginTop: 12 }} aria-labelledby="konto-heading">
      <h2 id="konto-heading" className="t-title" style={{ fontSize: 20, margin: 0 }}>
        Ditt konto
      </h2>
      <p className="t-prose-small" style={{ margin: 0 }}>
        Utanför rollen. Du kan ladda ner det du har gett och skrivit i spelet, eller radera kontot och allt
        som hör till det.
      </p>
      <p className="t-ui-caption muted" style={{ margin: 0 }}>
        Valen du gör i berättelserna sparas också utan namn, så att spelledningen kan se vad som är för svårt,
        vad ingen väljer och var spelare fastnar. De går inte att föra tillbaka till ditt konto, och de
        raderas med det.
      </p>
      <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button className="btn" disabled={busy} onClick={() => void exportData()}>
          Ladda ner mina uppgifter
        </button>
        <button
          className="btn btn-quiet"
          disabled={busy}
          aria-expanded={asking}
          onClick={() => setAsking(!asking)}
        >
          Radera mitt konto
        </button>
      </div>
      <label className="mk-row" style={{ gap: 8, alignItems: "center" }}>
        <input
          type="checkbox"
          checked={notify}
          onChange={(e) => void askForNotifications(e.target.checked).then(setNotify)}
        />
        <span className="t-prose-small">
          Säg till när något väntar på svar medan fliken ligger i bakgrunden.
        </span>
      </label>
      {asking && (
        <div className="mk-col" role="group" aria-label="Radera kontot" style={{ gap: 6 }}>
          <p className="t-ui-caption t-blood" style={{ margin: 0 }}>
            Det går inte att ångra. Dina rollpersoner, deras städer och det du har skrivit försvinner. Skriv
            ditt signum, {props.signum ?? "som det står"}, för att bekräfta.
          </p>
          <label className="mk-col" style={{ gap: 4 }}>
            <span className="t-ui-caption">Signum</span>
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
          </label>
          <div className="mk-row" style={{ gap: 8 }}>
            <button
              className="btn btn-primary"
              disabled={busy || !props.signum || confirm !== props.signum}
              onClick={() => void remove()}
            >
              Radera kontot för alltid
            </button>
            <button className="btn btn-quiet" onClick={() => setAsking(false)}>
              Inte nu
            </button>
          </div>
        </div>
      )}
      {msg && (
        <p className="t-ui-caption" role="status" style={{ margin: 0 }}>
          {msg}
        </p>
      )}
    </section>
  );
}

/** Rapportera ett fel: vad som hände, i vilken vy. Ingen rollspelstext skickas med. */
export function BugDialog(props: { client: SupabaseClient; view: string; onClose: () => void }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const { onClose } = props;
  // En dialog i taget: fokus i textfältet när den öppnas, Escape stänger, och fokus går tillbaka till knappen som
  // öppnade den (omtestet 7 december).
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    field.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [onClose]);
  async function send() {
    setBusy(true);
    const r = await callFn(props.client, "account/bug", { view: props.view, body, build: BUILD_ID });
    setBusy(false);
    if (!r.ok) return setMsg(r.error.detail);
    setMsg("Tack. Rapporten är skickad.");
    setBody("");
  }
  return (
    <div
      className="mk-float bug-dialog"
      id="bug-dialog"
      role="dialog"
      aria-modal="false"
      aria-labelledby="bug-heading"
    >
      <h2 id="bug-heading" className="t-ui-heading" style={{ margin: 0 }}>
        Rapportera ett fel
      </h2>
      <p className="t-ui-caption muted" style={{ margin: "4px 0 8px" }}>
        Vad gjorde du, och vad hände? Vyn du är i skickas med.
      </p>
      <textarea
        ref={field}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={5}
        aria-label="Vad hände?"
      />
      <div className="mk-row" style={{ gap: 8, marginTop: 8 }}>
        <button
          className="btn btn-primary"
          disabled={busy || body.trim().length < 3}
          onClick={() => void send()}
        >
          Skicka
        </button>
        <button className="btn btn-quiet" onClick={props.onClose}>
          Stäng
        </button>
      </div>
      {msg && (
        <p className="t-ui-caption" role="status" style={{ margin: "6px 0 0" }}>
          {msg}
        </p>
      )}
    </div>
  );
}
