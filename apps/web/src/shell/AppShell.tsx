import { ClanMark, Icon, type Clan, type IconName } from "@maskeraden/ui";
import type { ReactNode } from "react";

export type ViewId =
  "tonight" | "map" | "scenes" | "inbox" | "haven" | "court" | "contacts" | "sheet" | "staff";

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
  /** Visar Personal för den som har en roll i spelledningen. */
  staff?: boolean;
  children: ReactNode;
}) {
  const { character, view, onNavigate } = props;
  return (
    <div className="shell">
      <nav className="rail" aria-label="Huvudnavigation">
        <div className="who">
          {character ? (
            <>
              <ClanMark clan={character.clan} />
              <div>
                <div className="who-name">{character.name}</div>
                {character.blood && (
                  <div className="t-mono-small t-blood">
                    ● {character.blood.current}/{character.blood.max} blod
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="muted t-ui-body">Ingen rollperson vald</div>
          )}
        </div>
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
        {NAV.map((n) => (
          <button
            key={n.id}
            className={`nav${view === n.id ? " on" : ""}`}
            aria-current={view === n.id ? "page" : undefined}
            onClick={() => onNavigate(n.id)}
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
          </button>
        ))}
        <div style={{ flex: 1 }} />
        {props.staff && (
          <button
            className={`nav ooc${view === "staff" ? " on" : ""}`}
            aria-current={view === "staff" ? "page" : undefined}
            onClick={() => onNavigate("staff")}
          >
            <span className="chip">OOC</span>Personal
          </button>
        )}
        <button className="nav ooc" onClick={props.onSignOut}>
          <span className="chip">OOC</span>Logga ut
        </button>
      </nav>
      <main className="main">{props.children}</main>
      {props.aside && <aside className="aside">{props.aside}</aside>}
    </div>
  );
}
