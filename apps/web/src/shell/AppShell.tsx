import { ClanMark, Icon, type Clan, type IconName } from "@maskeraden/ui";
import { useEffect, useState, type ReactNode } from "react";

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
  | "staff";

const PRIMARY: readonly ViewId[] = ["tonight", "phone", "map"];

const NAV: { id: ViewId; label: string; icon: IconName | "court"; group: string }[] = [
  { id: "tonight", label: "I natt", icon: "moon", group: "Natten" },
  { id: "phone", label: "Telefonen", icon: "phone", group: "Natten" },
  { id: "map", label: "Karta", icon: "place", group: "Natten" },
  { id: "scenes", label: "Scener", icon: "scene", group: "Natten" },
  { id: "inbox", label: "Inkorg", icon: "letter", group: "Staden" },
  { id: "contacts", label: "Kontaktbok", icon: "people", group: "Staden" },
  { id: "court", label: "Hov", icon: "court", group: "Staden" },
  { id: "haven", label: "Tillhåll", icon: "haven", group: "Du" },
  { id: "businesses", label: "Rörelser", icon: "business", group: "Du" },
  { id: "sheet", label: "Rollformulär", icon: "lore", group: "Du" },
];
const HOURS = 6;
const GROUPS = ["Natten", "Staden", "Du"] as const;

export interface ShellCharacter {
  name: string;
  clan?: Clan;
  blood?: { current: number; max: number };
  /** Kapitalet i K, så att spelaren alltid ser vad hon har att handla för. */
  capital?: number;
  /** Platsen rollen står på just nu, om hon står någonstans. */
  here?: string | null;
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
  /** Nattens timmar som är kvar. Visas som sex markeringar under rollpersonen. */
  hoursLeft?: number | null;
  /** Nattens längd: sex timmar, eller mer eller mindre i en egen stad efter hunger och Vilja. */
  hoursMax?: number | null;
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
      data-lots={`nav-${n.id}`}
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
            data-lots="rollperson"
            className={`who who-link${view === "sheet" ? " on" : ""}`}
            onClick={() => onNavigate("sheet")}
            title="Öppna rollformuläret"
          >
            <ClanMark clan={character.clan} />
            <div className={props.syncing ? "syncing" : undefined} aria-busy={props.syncing}>
              <div className="who-name">{character.name}</div>
              {character.here && <div className="t-mono-small who-here">◇ {character.here}</div>}
              {character.blood && (
                <div className="t-mono-small t-blood">
                  ● {character.blood.current}/{character.blood.max} blod
                </div>
              )}
              {character.capital !== undefined && (
                <div className="t-mono-small who-capital">
                  ◆ {character.capital.toLocaleString("sv-SE")} K kapital
                </div>
              )}
              {props.syncing && <div className="t-mono-small muted">Staden uppdateras …</div>}
              <span className="visually-hidden">, öppna rollformuläret</span>
            </div>
          </button>
        ) : (
          <div className="who">
            <div className="muted t-ui-body">Ingen rollperson vald</div>
          </div>
        )}
        <div className="brand" aria-hidden="true">
          Vinterhamn
        </div>
        <div
          className={`night${props.syncing ? " syncing" : ""}`}
          data-lots="natten"
          aria-busy={props.syncing}
          role="meter"
          aria-label={
            props.hoursLeft != null
              ? `Natten: ${props.hoursLeft} av ${props.hoursMax ?? HOURS} timmar`
              : "Natten"
          }
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(props.nightProgress * 100)}
        >
          {props.hoursLeft != null ? (
            <>
              <span className="night-pips">
                {Array.from({ length: props.hoursMax ?? HOURS }, (_, i) => (
                  <i key={i} className={i < (props.hoursLeft ?? 0) ? "f" : ""} />
                ))}
              </span>
              <span className="night-label">
                {props.hoursLeft > 0
                  ? `${props.hoursLeft} av ${props.hoursMax ?? HOURS} timmar`
                  : "Natten förbrukad"}
              </span>
            </>
          ) : (
            <b style={{ width: `${Math.round(props.nightProgress * 100)}%` }} />
          )}
        </div>
        {/* Datorn: alla val i tre grupper. Mobilen: fyra fasta ingångar och Mer. */}
        <div className="nav-desktop">
          {GROUPS.map((g) => (
            <div key={g} className="nav-group" role="group" aria-label={g}>
              <div className="nav-group-label" aria-hidden="true">
                {g}
              </div>
              {NAV.filter((n) => n.group === g).map(navButton)}
            </div>
          ))}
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
          {props.onLots && (
            <button className="nav ooc" data-lots="lotsen" onClick={props.onLots}>
              <span className="chip">?</span>Lotsen
            </button>
          )}
          {props.onBug && (
            <button className="nav ooc" onClick={props.onBug}>
              <span className="chip">!</span>Rapportera ett fel
            </button>
          )}
          <button className="nav ooc" onClick={props.onSignOut}>
            <span className="chip">OOC</span>Logga ut
          </button>
        </div>
        <div className="nav-mobile">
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
            {props.staff && (
              <button
                className={`nav ooc${view === "staff" ? " on" : ""}`}
                aria-current={view === "staff" ? "page" : undefined}
                onClick={() => go("staff")}
              >
                <span className="chip">OOC</span>Personal
              </button>
            )}
            {props.onLots && (
              <button className="nav ooc" data-lots="lotsen" onClick={props.onLots}>
                <span className="chip">?</span>Lotsen
              </button>
            )}
            {props.onBug && (
              <button className="nav ooc" onClick={props.onBug}>
                <span className="chip">!</span>Rapportera ett fel
              </button>
            )}
            <button className="nav ooc" onClick={props.onSignOut}>
              <span className="chip">OOC</span>Logga ut
            </button>
          </div>
        </div>
      </nav>
      <main className="main">{props.children}</main>
      {props.aside && <aside className="aside">{props.aside}</aside>}
    </div>
  );
}
