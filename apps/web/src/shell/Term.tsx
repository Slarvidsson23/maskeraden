import { approachesUsing, TRAIT_HELP, TRAIT_LABEL, TRAIT_V20 } from "@maskeraden/rules-engine";
import { useId, type ReactNode } from "react";

/**
 * Ett begrepp med en förklaring som visas när muspekaren är över det, när det har fokus från tangentbordet
 * och när man trycker på det på en pekskärm. Förklaringen är kopplad med aria-describedby, så att
 * skärmläsare läser den.
 */
export function Term(props: {
  /** Nyckel i TRAIT_HELP, till exempel "strength". Ger namn och förklaring om inget annat anges. */
  k?: string;
  /** Vad som står i texten. Annars det svenska namnet. */
  children?: ReactNode;
  /** Rubrik i förklaringen. Annars det svenska namnet. */
  title?: string;
  /** Förklaringen. Annars TRAIT_HELP. */
  text?: ReactNode;
  /** En rad till, till exempel vad värdet betyder just nu. */
  extra?: ReactNode;
}) {
  const id = useId();
  const help = props.k ? TRAIT_HELP[props.k] : undefined;
  const label = props.k ? (TRAIT_LABEL[props.k] ?? props.k) : "";
  const v20 = props.k ? TRAIT_V20[props.k] : undefined;
  const text = props.text ?? help?.text;
  // Vad egenskapen ger i ett samtal: svarsförslagen den öppnar, och hur Elysium påverkar dem.
  const inScenes = props.k
    ? approachesUsing(props.k)
        .map((a) =>
          a.elysium === "lättare"
            ? `${a.label} (lättare i Elysium)`
            : a.elysium === "går inte"
              ? `${a.label} (inte i Elysium)`
              : a.label,
        )
        .join(", ")
    : "";
  if (!text && !props.extra) return <>{props.children ?? label}</>;
  return (
    <span className="term" tabIndex={0} aria-describedby={id}>
      {props.children ?? label}
      <span className="term-tip" role="tooltip" id={id}>
        <span className="t-ui-label">{props.title ?? label}</span>
        {v20 && v20 !== (props.title ?? label) && <span className="term-v20"> · {v20}</span>}
        <span className="term-line">{text}</span>
        {help?.inGame && !props.text && <span className="term-line term-game">I spelet: {help.inGame}</span>}
        {inScenes && <span className="term-line term-game">I samtal: {inScenes}.</span>}
        {props.extra && <span className="term-line term-game">{props.extra}</span>}
      </span>
    </span>
  );
}
