import { GAME_FEATURES, GAME_WORDS, type GameId, hungerStage, humanityWord } from "@maskeraden/rules-engine";
import { ClanMark, type Clan, DELENS_IKON, Ikon } from "@maskeraden/ui";
import { BUILD_ID } from "../lib/bygg.ts";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useProfile, viewAllowed } from "../lib/moduler.ts";

export type ViewId =
  | "tonight"
  | "phone"
  | "map"
  | "scenes"
  | "inbox"
  | "haven"
  | "businesses"
  | "court"
  | "contacts"
  | "sheet"
  | "inner"
  | "staff";

const HOURS = 6;

/**
 * Nattbokens fyra delar (designsystemets Navigation.md). Varje del har en eller flera sidor; vyerna i appen är sidor.
 */
/** Bokens delar heter något annat i Giovannikrönikan, där det inte finns någon stad att gå runt i. */
/** Delarnas namn som skiljer sig mellan spelen: Staden i Vinterhamn är Scenen i Giovannikrönikan. */
const partLabel = (id: string, label: string, game: GameId) =>
  id === "staden" ? GAME_WORDS[game].scene : label;

export const PARTS: { id: string; label: string; pages: { view: ViewId; label: string }[] }[] = [
  { id: "natten", label: "Natten", pages: [{ view: "tonight", label: "I natt" }] },
  {
    id: "manniskorna",
    label: "Människorna",
    pages: [
      { view: "contacts", label: "Registret" },
      { view: "phone", label: "Telefonen" },
      { view: "inbox", label: "Brev och kalender" },
    ],
  },
  {
    id: "staden",
    label: "Staden",
    pages: [
      { view: "map", label: "Kartan" },
      { view: "scenes", label: "Platser" },
      { view: "court", label: "Hovet" },
    ],
  },
  {
    id: "du",
    label: "Du",
    pages: [
      { view: "sheet", label: "Rollformuläret" },
      { view: "inner", label: "Det inre livet" },
      { view: "haven", label: "Tillhållet" },
      { view: "businesses", label: "Tillgångar" },
    ],
  },
];

/** Delen som en sida hör till. Personalens sida hör till Du. */
export function partOf(view: ViewId) {
  return PARTS.find((p) => p.pages.some((x) => x.view === view)) ?? PARTS[3]!;
}

export interface ShellCharacter {
  name: string;
  clan?: Clan;
  blood?: { current: number; max: number };
  /** Kapitalet i K, så att spelaren alltid ser vad hon har att handla för. */
  capital?: number;
  /** Platsen rollen står på just nu, om hon står någonstans. */
  here?: string | null;
  /** Giovannikrönikan: platsen och året i stället för Vinterhamns natträkning, t.ex. "Boston, hösten 1959". */
  when?: string | null;
  /** En människa före förvandlingen: inget blod och ingen klan att visa. */
  mortal?: boolean;
  /** Giovannikrönikan: delens nummer, för delens tecken i sidhuvudet. */
  part?: 1 | 2 | 3 | 4 | null;
  /** Mänskligheten, alltid synlig i sidhuvudet i båda spelen: frågan är vad som finns kvar. */
  humanity?: number | null;
  /** Spelet rollen hör till. Utan: Vinterhamn. */
  game?: GameId;
}

/**
 * Mänskligheten i sidhuvudet: ett ljus, siffran och stegets namn. När den sjunker slocknar ljuset en stund, så att
 * förlusten syns där spelaren tittar (ritytan Mänskligheten, 14 december).
 */
function HumanityMark(props: { value: number }) {
  const prev = useRef(props.value);
  const [lost, setLost] = useState(false);
  useEffect(() => {
    if (props.value < prev.current) {
      setLost(true);
      const t = setTimeout(() => setLost(false), 2600);
      prev.current = props.value;
      return () => clearTimeout(t);
    }
    prev.current = props.value;
  }, [props.value]);
  const w = humanityWord(props.value);
  return (
    <span
      className={`huvud-manniskan${lost ? " slocknar" : ""}`}
      title={`Mänskligheten: ${w.word}. Det som skulle sänka den nu: ${w.sin.toLowerCase()}`}
    >
      <Ikon namn="manniskan" storlek={15} /> Mänsklighet {props.value}
      <span className="huvud-steg"> · {w.word.toLowerCase()}</span>
      {lost && <span className="visually-hidden"> Mänskligheten sjönk.</span>}
    </span>
  );
}

/**
 * Nattbokens ram (designsystemets AppShell): sidhuvudet med bokens fyra delar och nattens läge, undersidornas rad,
 * sidan och en rad med det som hör till utanför fiktionen. På mobil står läget överst och delarna längst ned.
 */
export function AppShell(props: {
  character: ShellCharacter | null;
  view: ViewId;
  onNavigate: (v: ViewId) => void;
  onSignOut: () => void;
  /** Till startsidan, där spelaren väljer spel och spelomgång. */
  onHome?: () => void;
  /** Andel av natten som gått, 0–1. */
  nightProgress: number;
  /** Nattens timmar som är kvar. */
  hoursLeft?: number | null;
  /** Nattens längd: sex timmar, eller mer eller mindre i en egen stad efter hunger och Vilja. */
  hoursMax?: number | null;
  /** Kapitlets natt, till exempel 3 av 7, när den är känd. */
  chapterNight?: { night: number; nights: number } | null;
  /** Servern har inte bekräftat rollens läge efter den senaste handlingen än. */
  syncing?: boolean;
  /** Öppna lotsen. */
  onLots?: () => void;
  /** Rapportera ett fel. */
  onBug?: () => void;
  aside?: ReactNode;
  /** Räknare, bara för det som kräver svar av spelaren. */
  badges?: Partial<Record<ViewId, number>>;
  /** Vyer med något nytt som spelaren inte har sett. Visas som ordet "nytt", aldrig som en siffra. */
  fresh?: Partial<Record<ViewId, boolean>>;
  /** Visar länken till spelledningen för den som har en roll där. */
  staff?: boolean;
  /** Spelledningens egen adress. */
  adminHref?: string;
  children: ReactNode;
}) {
  const { character, view, onNavigate } = props;
  const part = partOf(view);
  const game: GameId = props.character?.game ?? "vinterhamn";
  const features = GAME_FEATURES[game];
  const pages = part.pages;
  // Sidor vars modul är avstängd i krönikans epok (telefonen, rörelserna, hovet) syns inte.
  const { modules } = useProfile();
  // Spelledningen ligger inte under Du längre: den har en egen ingång utanför spelet (sidfoten, ?spelledning).
  const subPages = pages.filter((x) => viewAllowed(x.view, modules));
  const count = (p: (typeof PARTS)[number]) =>
    p.pages
      .filter((x) => viewAllowed(x.view, modules))
      .reduce((n, x) => n + (props.badges?.[x.view] ?? 0), 0);
  const isFresh = (p: (typeof PARTS)[number]) => p.pages.some((x) => props.fresh?.[x.view]);
  const partLink = (p: (typeof PARTS)[number], where: "head" | "tabs") => {
    const on = p.id === part.id;
    const n = count(p);
    return (
      <button
        key={p.id}
        type="button"
        data-lots={`del-${p.id}`}
        className={`bok-del${on ? " on" : ""}`}
        aria-current={on ? "page" : undefined}
        onClick={() => onNavigate(p.pages[0]!.view)}
      >
        {partLabel(p.id, p.label, game)}
        {n > 0 && (
          <span className="pill" aria-label={`${n} väntar på svar`}>
            {n}
          </span>
        )}
        {n === 0 && isFresh(p) && <span className="fresh">nytt</span>}
        {where === "tabs" && <span className="visually-hidden">, del av spelet</span>}
      </button>
    );
  };
  const hours =
    props.hoursLeft != null
      ? props.hoursLeft > 0
        ? `${props.hoursLeft} av ${props.hoursMax ?? HOURS} timmar kvar`
        : "Natten är förbrukad"
      : null;
  const status = (
    <div
      className={`bok-status${props.syncing ? " syncing" : ""}`}
      role="group"
      aria-label="Nattens läge"
      aria-busy={props.syncing}
      data-lots="natten"
    >
      {character && (
        <button
          type="button"
          data-lots="rollperson"
          className="bok-who"
          onClick={() => onNavigate("sheet")}
          title="Öppna rollformuläret"
        >
          {character.mortal ? null : <ClanMark clan={character.clan} />}
          <span>{character.name}</span>
          {character.mortal && <span className="muted"> · människa</span>}
        </button>
      )}
      {character?.when && (
        <span className="huvud-tid">
          {character.part && <Ikon namn={DELENS_IKON[character.part]} storlek={15} />}
          {character.when}
        </span>
      )}
      {features.humanityCandles && typeof character?.humanity === "number" && (
        <HumanityMark value={character.humanity} />
      )}
      {props.chapterNight && (
        <span>
          Natt {props.chapterNight.night} av {props.chapterNight.nights}
        </span>
      )}
      {character?.blood && (
        <span>
          <span className="t-blood" aria-hidden="true">
            ●
          </span>{" "}
          Blod {character.blood.current} av {character.blood.max}
          {/* Hungern i ord (det inre livet): bara när den märks, så att raden förblir lugn när rollen är mätt. */}
          {hungerStage(character.blood.current, character.blood.max).level <= 7 && (
            <span className="muted"> · {hungerStage(character.blood.current, character.blood.max).name}</span>
          )}
        </span>
      )}
      {hours && <span>{hours}</span>}
      {character?.here && <span className="bok-here">◇ {character.here}</span>}
      {props.syncing && <span className="muted">Staden uppdateras …</span>}
    </div>
  );
  return (
    <div className="bok">
      <a className="skip-link" href="#sidan">
        Hoppa till sidan
      </a>
      <header className="bok-huvud">
        <div className="bok-marke" aria-hidden="true">
          MASKERADEN · {GAME_WORDS[game].brand.toUpperCase()}
        </div>
        <nav className="bok-delar" aria-label="Bokens delar">
          {PARTS.map((p) => partLink(p, "head"))}
        </nav>
        {status}
      </header>
      {subPages.length > 1 && !(!features.city && part.id === "staden") && (
        <nav className="bok-sidor" aria-label={`Sidor i ${part.label}`}>
          {subPages.map((x) => (
            <button
              key={x.view}
              type="button"
              data-lots={`nav-${x.view}`}
              className={`bok-sida${x.view === view ? " on" : ""}`}
              aria-current={x.view === view ? "page" : undefined}
              onClick={() => onNavigate(x.view)}
            >
              {x.label}
              {(props.badges?.[x.view] ?? 0) > 0 && (
                <span className="pill" aria-label={`${props.badges?.[x.view]} väntar på svar`}>
                  {props.badges?.[x.view]}
                </span>
              )}
              {!(props.badges?.[x.view] ?? 0) && props.fresh?.[x.view] && <span className="fresh">nytt</span>}
            </button>
          ))}
        </nav>
      )}
      <div className={`bok-uppslag${props.aside ? " med-marginal" : ""}`}>
        <main className="main" id="sidan" tabIndex={-1}>
          {props.children}
        </main>
        {props.aside && <aside className="aside">{props.aside}</aside>}
      </div>
      <footer className="bok-ooc" aria-label="Utanför spelet">
        <span className="chip">OOC</span>
        {props.onLots && (
          <button type="button" className="btn btn-quiet" data-lots="lotsen" onClick={props.onLots}>
            Lotsen
          </button>
        )}
        {props.onBug && (
          <button type="button" className="btn btn-quiet" onClick={props.onBug}>
            Rapportera ett fel
          </button>
        )}
        {props.onHome && (
          <button type="button" className="btn btn-quiet" onClick={props.onHome}>
            Startsidan
          </button>
        )}
        {props.staff && props.adminHref && (
          <a className="btn btn-quiet" href={props.adminHref}>
            Spelledningen
          </a>
        )}
        <button type="button" className="btn btn-quiet" onClick={props.onSignOut}>
          Logga ut
        </button>
        <span className="t-ui-caption muted bok-bygg" data-bygg={BUILD_ID}>
          Version {BUILD_ID}
        </span>
      </footer>
      <nav className="bok-flikar" aria-label="Bokens delar, mobil">
        {PARTS.map((p) => partLink(p, "tabs"))}
      </nav>
    </div>
  );
}
