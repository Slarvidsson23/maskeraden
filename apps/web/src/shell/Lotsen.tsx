import { TIME_RULE } from "@maskeraden/rules-engine";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CLOSE_PHONE } from "../views/Telefonen.tsx";
import type { ViewId } from "./AppShell.tsx";

/**
 * Lotsen: en handledning i steg som tar spelaren till platserna i gränssnittet och pekar ut vad som finns
 * där. Varje steg kan byta vy och markera ett element med attributet data-lots. Lotsen är inte modal:
 * spelaren kan klicka på det som pekas ut medan rutan står kvar.
 */
export interface LotsStep {
  view?: ViewId;
  /** Värdet på data-lots för det som pekas ut. Utan mål står rutan i hörnet. */
  target?: string;
  title: string;
  text: string;
}

export type TourId = "valkommen" | "jakt" | "tillhall" | "hovet" | "scen" | "rollblad";

export const TOURS: Record<TourId, { title: string; steps: LotsStep[] }> = {
  valkommen: {
    title: "Välkommen till Vinterhamn",
    steps: [
      {
        view: "tonight",
        target: "rollperson",
        title: "Det här är du",
        text: "Namnet och blodet du har kvar. Klicka här när du vill se ditt rollformulär: vad du kan, och vad varje förmåga betyder.",
      },
      {
        view: "tonight",
        target: "natten",
        title: "Nattens timmar",
        text: `Timmarna i natt står här. ${TIME_RULE}`,
      },
      {
        view: "tonight",
        target: "nasta-drag",
        title: "Det som står på spel",
        text: "Här står det som är värt din tid just nu, och varför. Klicka på Visa mig så tar lotsen dig dit.",
      },
      {
        view: "map",
        target: "karta",
        title: "Staden",
        text: "Kartan visar stadsdelarna och platserna. Klicka på en plats för att gå dit. Kartan visar aldrig var någon annan är.",
      },
      {
        view: "map",
        target: "platser",
        title: "Platserna",
        text: "Sista Skiftet, Kaj 4 och Stadsmuseet har alltid någon att tala med. Stadsmuseet är Elysium: där skadar ingen någon, och Etikett gör skillnad.",
      },
      {
        view: "map",
        target: "jakt",
        title: "Blodet",
        text: "Här jagar du. Allmänningarna är öppna för alla. Ta inte mer än du behöver: Exponeringen stiger om staden märker något.",
      },
      {
        view: "haven",
        target: "tillhall",
        title: "Där du sover",
        text: "Innan gryningen behöver du ett tillhåll. Välj ett område och ge platsen ett namn. Det tar en timme.",
      },
      {
        view: "tonight",
        target: "del-staden",
        title: "Hovet",
        text: "Fursten, sheriffen och tjänsterna mellan er. Presentera dig vid hovet på Stadsmuseet innan någon annan berättar om dig.",
      },
      {
        view: "tonight",
        target: "lotsen",
        title: "Lotsen finns kvar",
        text: "Du kan alltid be lotsen visa vägen igen härifrån. Lycka till i natt.",
      },
    ],
  },
  jakt: {
    title: "Att jaga",
    steps: [
      {
        view: "map",
        target: "jakt",
        title: "Jaktmarkerna",
        text: "Välj ett område där du får jaga: en allmänning eller din egen domän. Bytet och lugnet står på kortet. Jakten kostar en timme.",
      },
    ],
  },
  tillhall: {
    title: "Ett tillhåll",
    steps: [
      {
        view: "haven",
        target: "tillhall",
        title: "Välj var du sover",
        text: "Välj ett område, skriv vad det är för ställe och tryck på Gör det till ditt. Det tar en timme. Ingen annan ser var du sover.",
      },
    ],
  },
  hovet: {
    title: "Hovet",
    steps: [
      {
        view: "map",
        target: "plats-stadsmuseet",
        title: "Stadsmuseet",
        text: "Hovet håller till här, i Elysium. Gå in och tala med Tove Svarte vid trapphallen. Med Etikett är det lättare att göra ett gott intryck.",
      },
      {
        view: "court",
        target: "del-staden",
        title: "Hov",
        text: "Här begär du presentation och ser din ställning och dina tjänster.",
      },
    ],
  },
  scen: {
    title: "I en scen",
    steps: [
      {
        view: "scenes",
        target: "personer",
        title: "Vem är här",
        text: "Ögat visar hur väl du känner igen någon. Klicka på en person för att tala, viska eller använda en förmåga.",
      },
      {
        view: "scenes",
        target: "skrivfalt",
        title: "Dina förslag",
        text: "När du har valt vem du talar till ser du förslag här, formade av dina färdigheter och dygder. Mot en bifigur avgör ett slag hur hen tar det. Du kan alltid skriva själv.",
      },
    ],
  },
  rollblad: {
    title: "Rollformuläret",
    steps: [
      {
        view: "sheet",
        target: "matare",
        title: "Blod, Vilja och Mänsklighet",
        text: "Håll muspekaren över ett namn för att se vad det betyder och vad ditt värde säger. Samma sak gäller varje förmåga och disciplin.",
      },
    ],
  },
};

const DONE_KEY = (characterId: string) => `mk.lots.${characterId}`;

export function lotsSeen(characterId: string): boolean {
  try {
    return localStorage.getItem(DONE_KEY(characterId)) === "1";
  } catch {
    return false;
  }
}

export function markLotsSeen(characterId: string) {
  try {
    localStorage.setItem(DONE_KEY(characterId), "1");
  } catch {
    /* Lagringen kan saknas. Då visas erbjudandet igen, och det gör inget. */
  }
}

interface Box {
  top: number;
  left: number;
  place: "below" | "above" | "corner";
}

export function Lotsen(props: {
  tour: TourId;
  view: ViewId;
  onNavigate: (v: ViewId) => void;
  onClose: () => void;
}) {
  const tour = TOURS[props.tour];
  const [i, setI] = useState(0);
  const step = tour.steps[i]!;
  const [box, setBox] = useState<Box>({ top: 0, left: 0, place: "corner" });
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const { onNavigate, onClose } = props;
  // Medan spelaren trycker på en knapp i rutan flyttas den inte: annars kunde ett klick på Nästa landa bredvid
  // knappen när rutan hoppade till nästa mål (omtestet 7 december, steg 6 till 7).
  const pressing = useRef(false);

  useEffect(() => {
    if (step.view && step.view !== props.view) onNavigate(step.view);
  }, [step, props.view, onNavigate]);

  // Telefonen är en egen låda; lotsen visar resten av staden, så den stängs när lotsen går vidare.
  useEffect(() => {
    window.dispatchEvent(new Event(CLOSE_PHONE));
  }, [step]);

  const place = useCallback(() => {
    if (pressing.current) return;
    const el = step.target ? document.querySelector<HTMLElement>(`[data-lots="${step.target}"]`) : null;
    document.querySelectorAll(".lots-mark").forEach((e) => e.classList.remove("lots-mark"));
    if (!el || window.innerWidth < 720) {
      setBox({ top: 0, left: 0, place: "corner" });
      el?.classList.add("lots-mark");
      return;
    }
    el.classList.add("lots-mark");
    const r = el.getBoundingClientRect();
    const w = card.current?.offsetWidth ?? 340;
    const h = card.current?.offsetHeight ?? 180;
    const left = Math.min(Math.max(12, r.left), window.innerWidth - w - 12);
    if (r.bottom + h + 16 < window.innerHeight) setBox({ top: r.bottom + 10, left, place: "below" });
    else if (r.top - h - 16 > 0) setBox({ top: r.top - h - 10, left, place: "above" });
    else setBox({ top: 0, left: 0, place: "corner" });
  }, [step]);

  useLayoutEffect(() => {
    // Vänta en bildruta så att vyn hinner byta innan målet söks.
    const t = window.setTimeout(() => {
      const el = step.target ? document.querySelector<HTMLElement>(`[data-lots="${step.target}"]`) : null;
      el?.scrollIntoView?.({ block: "center", behavior: "smooth" });
      window.setTimeout(place, 350);
    }, 60);
    next.current?.focus({ preventScroll: true });
    return () => window.clearTimeout(t);
  }, [step, place, props.view]);

  useEffect(() => {
    const on = () => place();
    window.addEventListener("resize", on);
    window.addEventListener("scroll", on, true);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("resize", on);
      window.removeEventListener("scroll", on, true);
      window.removeEventListener("keydown", esc);
      document.querySelectorAll(".lots-mark").forEach((e) => e.classList.remove("lots-mark"));
    };
  }, [place, onClose]);

  const last = i === tour.steps.length - 1;
  return (
    <div
      ref={card}
      className={`lots lots-${box.place}`}
      style={box.place === "corner" ? undefined : { top: box.top, left: box.left }}
      role="dialog"
      aria-modal="false"
      aria-labelledby="lots-title"
      onPointerDown={() => {
        pressing.current = true;
      }}
      onPointerUp={() => {
        window.setTimeout(() => {
          pressing.current = false;
        }, 0);
      }}
      onPointerCancel={() => {
        pressing.current = false;
      }}
    >
      <div className="lots-head">
        <span className="overline">
          Lotsen · {tour.title} · {i + 1} av {tour.steps.length}
        </span>
        <button className="btn btn-quiet lots-close" onClick={onClose} aria-label="Stäng lotsen">
          ×
        </button>
      </div>
      <h2 id="lots-title" className="lots-title">
        {step.title}
      </h2>
      <p className="t-prose-small lots-text">{step.text}</p>
      <div className="lots-dots" aria-hidden="true">
        {tour.steps.map((_, n) => (
          <i key={n} className={n === i ? "on" : n < i ? "done" : ""} />
        ))}
      </div>
      <div className="mk-row lots-buttons">
        {i > 0 && (
          <button className="btn btn-quiet" onClick={() => setI(i - 1)}>
            Tillbaka
          </button>
        )}
        <span style={{ flex: 1 }} />
        {!last && (
          <button className="btn btn-quiet" onClick={onClose}>
            Hoppa över
          </button>
        )}
        <button ref={next} className="btn btn-primary" onClick={() => (last ? onClose() : setI(i + 1))}>
          {last ? "Klart" : "Nästa"}
        </button>
      </div>
    </div>
  );
}
