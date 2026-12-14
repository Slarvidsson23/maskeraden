/**
 * Mänsklighetens ljus (ritytan Mänskligheten, 14 december). Mänskligheten visas som en rad ljus och ett namngivet
 * steg, aldrig som en siffra ensam. Gemensamt för båda spelen.
 */
import { humanityWord } from "@maskeraden/rules-engine";
import { Ikon } from "@maskeraden/ui";

/** Tio ljus, tända upp till värdet, med stegets namn och nästa synd som kostar. */
export function HumanityCandles(props: { value: number; showSin?: boolean }) {
  const v = Math.max(0, Math.min(10, Math.round(props.value)));
  const w = humanityWord(Math.max(1, v));
  return (
    <div className="ljus">
      <div className="ljus-rubrik">
        <span>Mänskligheten</span>
        <span className="ljus-varde">
          {w.word} · {v} av 10
        </span>
      </div>
      <div className="ljus-rad" role="img" aria-label={`Mänsklighet ${v} av 10: ${w.word.toLowerCase()}`}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={i < v ? "ljus-tant" : "ljus-slackt"}>
            <Ikon namn="manniskan" storlek={18} />
          </span>
        ))}
      </div>
      {props.showSin !== false && v > 0 && (
        <p className="ljus-synd">Det som skulle sänka den nu: {w.sin.toLowerCase()}</p>
      )}
    </div>
  );
}

const STEG = [10, 8, 6, 4, 2, 1] as const;

/** Skalan med namngivna steg. Lågan blir mindre för varje steg; rollens steg är markerat. */
export function HumanityScale(props: { value: number }) {
  const v = Math.max(0, Math.min(10, Math.round(props.value)));
  const here = STEG.find((s) => v >= s) ?? 1;
  return (
    <ol className="ljus-skala" aria-label="Mänsklighetens steg">
      {STEG.map((s) => (
        <li key={s} className={s === here ? "har" : undefined} aria-current={s === here ? "step" : undefined}>
          <span className="ljus-skala-laga" style={{ opacity: 0.3 + s * 0.07 }} aria-hidden="true">
            <Ikon namn="manniskan" storlek={16 + s * 2} />
          </span>
          <span className="ljus-skala-tal">{s}</span>
          <span className="ljus-skala-namn">{humanityWord(s).word}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * De inre rösternas färg (ritytan Mänskligheten): människans röster i varma och kalla toner, vampyrens i blod.
 * Gäller båda spelens röster: Giovannikrönikans Empatin och Skarpsynen, Vinterhamns färdigheter och Hungern.
 */
const TONES: Record<string, "empati" | "samvete" | "skarpsyn" | "hunger" | "odjur"> = {
  Empatin: "empati",
  Empati: "empati",
  Samvetet: "samvete",
  Samvete: "samvete",
  Kvalet: "samvete",
  Skarpsynen: "skarpsyn",
  Misstanken: "skarpsyn",
  Hungern: "hunger",
  Odjuret: "odjur",
};

export function voiceTone(name: string): string {
  return `ton-${TONES[name] ?? "skarpsyn"}`;
}
