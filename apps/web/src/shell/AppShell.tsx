import { ClanMark, Icon, type Clan, type IconName } from "@maskeraden/ui";
import { useEffect, useState, type ReactNode } from "react";

export type ViewId =
  "tonight" | "map" | "scenes" | "inbox" | "haven" | "court" | "contacts" | "sheet" | "staff";

const PRIMARY: readonly ViewId[] = ["tonight", "scenes", "inbox"];

const NAV: { id: ViewId; label: string; icon: IconName | "court" }[] = [
  { id: "tonight", label: "I natt", icon: "moon" },
  { id: "map", label: "Karta", icon: "place" },
  { id: "scenes", label: "Scener", icon: "scene" },
  { id: "inbox", label: "Inkorg", icon: "letter" },
  { id: "haven", label: "Tillhåll", icon: "haven" },
  { id: "court", label: "Hov", icon: "court" },
  { id: "contacts", label: "Kontakter", icon: "eye" },
  { id: "sheet", label: "Rollblad", icon: "lore" },
];

export interface ShellCharacter {
  name: string;
  clan?: Clan;
  blood?: { current: number; max: number };
}

/**
 * Ramen runt spelet (designsystemets AppShell): rollpersonsväljaren, nattlinjen,
 * huvudnavigationen och kontextpanelen.
 */
export function AppShell(props: {
  character: ShellCharacter | null;
  view: ViewId;
  onNavigate: (v: ViewId) => void;
  onSignOut: () => void;
  /** Andel av natten som gått, 0–1. */
  nightProgress: number;
  aside?: ReactNode;
  /** Räknare, bara för det som kräver svar av spelaren. */
  badges?: Partial<Record<ViewId, number>>;
  /** Vyer med något nytt som spelaren inte har sett. Visas som ordet "nytt", aldrig som en siffra. */
  fresh?: Partial<Record<ViewId, boolean>>;
  /** Visar Personal för den som har en roll i spelledningen. */
  staff?: boolean;
  children: ReactNode;
}) {
  const { character, view, onNavigate } = props;
  // På mobil: fyra fasta ingångar (I natt, Scener, Inkorg och Mer). Resten ligger under Mer.
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (!more) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [more]);
  const go = (v: ViewId) => {
    setMore(false);
    onNavigate(v);
  };
  const secondaryBadge = NAV.filter((n) => !PRIMARY.includes(n.id)).reduce(
    (sum, n) => sum + (props.badges?.[n.id] ?? 0),
    0,
  );
  const navButton = (n: (typeof NAV)[number]) => (
    <button
      key={n.id}
      className={`nav${view === n.id ? " on" : ""}`}
      aria-current={view === n.id ? "page" : undefined}
      onClick={() => go(n.id)}
    >
      {n.icon === "court" ? (
        <span className="piece nav-piece" aria-hidden="true">
          ♔
        </span>
      ) : (
        <Icon name={n.icon} />
      )}
      {n.label}
      {(props.badges?.[n.id] ?? 0) > 0 && (
        <span className="pill" aria-label={`${props.badges?.[n.id]} väntar på svar`}>
          {props.badges?.[n.id]}
        </span>
      )}
      {props.fresh?.[n.id] && !(props.badges?.[n.id] ?? 0) && <span className="fresh">nytt</span>}
    </button>
  );
  return (
    <div className="shell">
      <nav className={`rail${more ? " more-open" : ""}`} aria-label="Huvudnavigation">
        {character ? (
          <button
            type="button"
            className={`who who-link${view === "sheet" ? " on" : ""}`}
            onClick={() => onNavigate("sheet")}
            title="Öppna rollbladet"
          >
            <ClanMark clan={character.clan} />
            <div>
              <div className="who-name">{character.name}</div>
              {character.blood && (
                <div className="t-mono-small t-blood">
                  ● {character.blood.current}/{character.blood.max} blod
                </div>
              )}
              <span className="visually-hidden">, öppna rollbladet</span>
            </div>
          </button>
        ) : (
          <div className="who">
            <div className="muted t-ui-body">Ingen rollperson vald</div>
          </div>
        )}
        <div
          className="night"
          role="meter"
          aria-label="Natten"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(props.nightProgress * 100)}
        >
          <b style={{ width: `${Math.round(props.nightProgress * 100)}%` }} />
        </div>
        {NAV.filter((n) => PRIMARY.includes(n.id)).map(navButton)}
        <button
          className={`nav more-toggle${more ? " on" : ""}`}
          aria-expanded={more}
          aria-controls="more-menu"
          onClick={() => setMore((m) => !m)}
        >
          <Icon name="lore" />
          Mer
          {secondaryBadge > 0 && (
            <span className="pill" aria-label={`${secondaryBadge} väntar på svar`}>
              {secondaryBadge}
            </span>
          )}
        </button>
        <div id="more-menu" className="more-menu">
          {NAV.filter((n) => !PRIMARY.includes(n.id)).map(navButton)}
          <div className="rail-spacer" />
          {props.staff && (
            <button
              className={`nav ooc${view === "staff" ? " on" : ""}`}
              aria-current={view === "staff" ? "page" : undefined}
              onClick={() => go("staff")}
            >
              <span className="chip">OOC</span>Personal
            </button>
          )}
          <button className="nav ooc" onClick={props.onSignOut}>
            <span className="chip">OOC</span>Logga ut
          </button>
        </div>
      </nav>
      <main className="main">{props.children}</main>
      {props.aside && <aside className="aside">{props.aside}</aside>}
    </div>
  );
}
