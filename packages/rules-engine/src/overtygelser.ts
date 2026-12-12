/**
 * Det du fortfarande tror på (Björn, 12 december: en egen mekanik, en webbregel utöver V20). Rollen bär två eller tre
 * övertygelser från Säsong noll eller från sitt koncept. Det hon gör prövar dem: en handling som går emot en
 * övertygelse får den att svikta och sedan brista; en handling som håller den ger Vilja tillbaka och kan laga det som
 * sviktade. En brusten övertygelse står kvar, i dåtid. Inget av det köps; allt kommer av det rollen gör.
 */
import type { DeedEntry, DeedId } from "./rykte.ts";

export type ConvictionState = "lever" | "sviktar" | "brusten";

export const CONVICTION_STATE_LABEL: Record<ConvictionState, string> = {
  lever: "håller",
  sviktar: "sviktar",
  brusten: "brusten",
};

export interface ConvictionInfo {
  text: string;
  /** Handlingar som går emot övertygelsen. */
  betrayedBy: readonly DeedId[];
  /** Handlingar som håller den. */
  keptBy: readonly DeedId[];
  /** Hur den låter när den har brustit. */
  broken: string;
}

export const CONVICTIONS: Readonly<Record<string, ConvictionInfo>> = {
  "ingen-ska-do": {
    text: "Ingen människa ska behöva dö för att jag ska leva.",
    betrayedBy: ["skadade-manniska", "sog-ut", "lat-nykomling-do", "offrade-tjanare"],
    keptBy: ["skyddade-manniska", "gottgjorde"],
    broken: "Du trodde en gång att ingen skulle behöva dö för att du skulle leva.",
  },
  "aldrig-mot-bandet": {
    text: "Jag ska aldrig använda mina förmågor på {band}.",
    betrayedBy: ["svek-bandet"],
    keptBy: ["stod-vid-bandet"],
    broken: "Du lovade dig själv att aldrig göra {band} illa. Du minns inte när du slutade lova det.",
  },
  "halla-ord": {
    text: "Det jag lovar håller jag, vad det än kostar.",
    betrayedBy: ["brot-lofte"],
    keptBy: ["holl-ord"],
    broken: "Ditt ord brukade vara värt något. Det vet du, för det var du som sa det.",
  },
  "inte-de-svaga": {
    text: "Jag tar aldrig från den som redan har minst.",
    betrayedBy: ["jagade-bland-utsatta", "pressade"],
    keptBy: ["generos-mot-folket", "skyddade-manniska"],
    broken: "Det var lättare att ta från dem som ingen saknar. Du hade en regel om det, en gång.",
  },
  sanningen: {
    text: "Jag ska få veta varför det blev jag.",
    betrayedBy: [],
    keptBy: ["avslojade-logn"],
    broken: "Du ville veta varför det blev du. Det spelar mindre roll nu.",
  },
  "ingen-ager-mig": {
    text: "Ingen ska äga mig igen.",
    betrayedBy: ["betalade-tjanst"],
    keptBy: ["trotsade"],
    broken: "Ingen skulle äga dig. Nu är det mest en fråga om vem.",
  },
  "staden-ar-min": {
    text: "Den här staden är min, och jag lämnar den inte.",
    betrayedBy: ["brot-maskeraden"],
    keptBy: ["stod-bakom", "generos-mot-folket"],
    broken: "Staden var din. Nu är du bara någon som bor i den.",
  },
  "fortfarande-jag": {
    text: "Jag är fortfarande den jag var. Jag ska bevisa det.",
    betrayedBy: ["skadade-manniska", "sog-ut", "offrade-tjanare", "svek-bandet"],
    keptBy: ["gottgjorde", "skyddade-manniska", "gav-gava"],
    broken: "Du skulle bevisa att du fortfarande var du. Du vet inte längre vem du skulle bevisa det för.",
  },
};

export const isConviction = (k: string): boolean => k in CONVICTIONS;

/** Övertygelserna för den som inte har spelat Säsong noll: två per koncept. */
export const CONCEPT_CONVICTIONS: Readonly<Record<string, readonly string[]>> = {
  hamnarbetaren: ["inte-de-svaga", "staden-ar-min"],
  konststaderskan: ["fortfarande-jag", "sanningen"],
  lakarstudenten: ["ingen-ska-do", "aldrig-mot-bandet"],
  polisen: ["halla-ord", "inte-de-svaga"],
  influencern: ["fortfarande-jag", "ingen-ager-mig"],
  arvtagaren: ["halla-ord", "staden-ar-min"],
  sjukskoterskan: ["ingen-ska-do", "fortfarande-jag"],
  journalisten: ["sanningen", "ingen-ager-mig"],
};

export interface Conviction {
  key: string;
  state: ConvictionState;
  /** Senaste natten som är prövad, som dagnummer. */
  checked: number;
}

export interface ConvictionEvent {
  key: string;
  kind: "sviktar" | "brast" | "lagad" | "holl";
  text: string;
}

const STEP_DOWN: Record<ConvictionState, ConvictionState> = {
  lever: "sviktar",
  sviktar: "brusten",
  brusten: "brusten",
};

/**
 * Pröva övertygelserna mot det rollen har gjort sedan de prövades senast. Ett steg ned per prövning om något gick
 * emot dem; annars ett steg upp om något höll dem, ur sviktar (en brusten lagas inte av en handling). Vilja kommer
 * tillbaka, högst en gång per prövning, när en hel övertygelse hölls.
 */
export function convictionStep(
  convictions: readonly Conviction[],
  log: readonly DeedEntry[],
  now: number,
  personalize: (s: string) => string = (s) => s,
): { convictions: Conviction[]; events: ConvictionEvent[]; willpower: number } {
  const events: ConvictionEvent[] = [];
  let willpower = 0;
  const out = convictions.map((c) => {
    const info = CONVICTIONS[c.key];
    if (!info) return { ...c, checked: now };
    const since = log.filter((e) => e.night > c.checked && e.night <= now);
    const betrayed = since.some((e) => info.betrayedBy.includes(e.deed));
    const kept = since.some((e) => info.keptBy.includes(e.deed));
    const text = personalize(info.text);
    if (betrayed) {
      const next = STEP_DOWN[c.state];
      if (next !== c.state)
        events.push({
          key: c.key,
          kind: next === "brusten" ? "brast" : "sviktar",
          text:
            next === "brusten"
              ? `Något har gått sönder. ${personalize(info.broken)}`
              : `Du sa en gång: ”${text}” Du säger det inte lika säkert nu.`,
        });
      return { key: c.key, state: next, checked: now };
    }
    if (kept && c.state === "sviktar") {
      events.push({
        key: c.key,
        kind: "lagad",
        text: `Det du gjorde i natt höll. ”${text}” Du kan säga det igen.`,
      });
      return { key: c.key, state: "lever" as const, checked: now };
    }
    if (kept && c.state === "lever" && willpower === 0) {
      willpower = 1;
      events.push({
        key: c.key,
        kind: "holl",
        text: `Du höll fast vid det du tror på: ”${text}” Det ger dig kraft.`,
      });
    }
    return { ...c, checked: now };
  });
  return { convictions: out, events, willpower };
}

/** Raden att visa för en övertygelse i sitt läge. */
export function convictionLine(
  c: { key: string; state: ConvictionState },
  personalize: (s: string) => string = (s) => s,
): string {
  const info = CONVICTIONS[c.key];
  if (!info) return c.key;
  return personalize(c.state === "brusten" ? info.broken : info.text);
}
