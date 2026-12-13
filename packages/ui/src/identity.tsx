/** Identitetsmärken: klaner, ämbeten (schackpjäser) och igenkänning. */
import type { ReactNode } from "react";

export type Clan =
  | "brujah"
  | "toreador"
  | "ventrue"
  | "nosferatu"
  | "malkavian"
  | "tremere"
  | "gangrel"
  | "assamite"
  | "followers_of_set"
  | "giovanni"
  | "lasombra"
  | "ravnos"
  | "tzimisce"
  | "cappadocian";

/** Alla klaner som har ett märke. */
export const CLAN_IDS: readonly Clan[] = [
  "brujah",
  "toreador",
  "ventrue",
  "nosferatu",
  "malkavian",
  "tremere",
  "gangrel",
  "assamite",
  "followers_of_set",
  "giovanni",
  "lasombra",
  "ravnos",
  "tzimisce",
  "cappadocian",
];

const CLAN_SYMBOL: Record<Clan, ReactNode> = {
  brujah: <path d="M9 7H6a4 4 0 0 0 0 8h3M15 7h3a4 4 0 0 1 0 8h-3M9 11h1.5M13.5 11H15" />,
  toreador: <path d="M12 3c4 4 4 10 0 18-4-8-4-14 0-18z" />,
  ventrue: (
    <>
      <circle cx="8" cy="8" r="4" />
      <path d="M11 11l9 9M17 17l2-2M15 15l2-2" />
    </>
  ),
  nosferatu: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M7 8h10M5 12h14M7 16h10" />
    </>
  ),
  malkavian: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M10 4l3 6-3 3 4 7" />
    </>
  ),
  tremere: (
    <>
      <path d="M12 2l8 5v10l-8 5-8-5V7z" />
      <path d="M12 8c2 3 3 4.5 3 6a3 3 0 0 1-6 0c0-1.5 1-3 3-6z" />
    </>
  ),
  gangrel: <path d="M6 4l4 16M11 4l3 16M16 4l2 16" />,
  // Klanerna utanför Camarillan (Giovannikrönikan). De har ingen egen färg i designsystemet och tecknas i bläck.
  assamite: <path d="M12 3v13M9 13h6M12 16v5" />,
  followers_of_set: <path d="M5 18c3 0 3-4 6-4s3 4 6 4M8 10c0-3 2-5 4-5s4 2 4 5" />,
  giovanni: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 6v12M9 9h6" />
    </>
  ),
  lasombra: <path d="M15 4a8 8 0 1 0 0 16 6 6 0 1 1 0-16z" />,
  ravnos: (
    <>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 5v14M5 12h14" />
    </>
  ),
  tzimisce: <path d="M6 18c0-6 12-6 12-12M6 6c0 6 12 6 12 12" />,
  cappadocian: <path d="M7 4h10l-5 8 5 8H7l5-8z" />,
};

export const CLAN_NAME: Record<Clan, string> = {
  brujah: "Brujah",
  toreador: "Toreador",
  ventrue: "Ventrue",
  nosferatu: "Nosferatu",
  malkavian: "Malkavian",
  tremere: "Tremere",
  gangrel: "Gangrel",
  assamite: "Assamit",
  followers_of_set: "Setit",
  giovanni: "Giovanni",
  lasombra: "Lasombra",
  ravnos: "Ravnos",
  tzimisce: "Tzimisce",
  cappadocian: "Kappadocier",
};

/**
 * Klanmärke i sigillring. certainty: "confirmed" = heldragen ring, "claimed" = streckad,
 * "unknown" = frågetecken. Visa bara klanen när betraktaren vet den.
 */
export function ClanMark({
  clan,
  certainty = "confirmed",
}: {
  clan?: Clan;
  certainty?: "confirmed" | "claimed" | "unknown";
}) {
  if (!clan || certainty === "unknown")
    return (
      <span
        className="clan"
        role="img"
        style={{ color: "var(--ink-faint)", borderStyle: "dashed" }}
        aria-label="Okänd klan"
      >
        ?
      </span>
    );
  return (
    <span
      className={`clan c-${clan}`}
      role="img"
      style={certainty === "claimed" ? { borderStyle: "dashed" } : undefined}
      aria-label={certainty === "claimed" ? `Påstår sig vara ${CLAN_NAME[clan]}` : CLAN_NAME[clan]}
      title={CLAN_NAME[clan]}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {CLAN_SYMBOL[clan]}
      </svg>
    </span>
  );
}

export type Office = "prince" | "seneschal" | "primogen" | "harpy" | "sheriff" | "neonate" | "fledgling";

const PIECE: Record<Office, { glyph: string; name: string }> = {
  prince: { glyph: "♔", name: "Furste" },
  seneschal: { glyph: "♕", name: "Seneschal" },
  primogen: { glyph: "♖", name: "Primogen" },
  harpy: { glyph: "♗", name: "Harpya" },
  sheriff: { glyph: "♘", name: "Sheriff" },
  neonate: { glyph: "♙", name: "Neonat" },
  fledgling: { glyph: "♙", name: "Fledgling" },
};

/** Ämbete som schackpjäs i mässing. */
export function OfficeBadge({ office }: { office: Office }) {
  const p = PIECE[office];
  return (
    <span className="office">
      <span
        className="piece"
        aria-hidden="true"
        style={
          office === "fledgling" ? { color: "transparent", WebkitTextStroke: "1px var(--brass)" } : undefined
        }
      >
        {p.glyph}
      </span>
      {p.name}
    </span>
  );
}

const RECOGNITION_LABEL = ["Okänd", "Sedd", "Sedd igen", "Pratat", "Interagerat", "Känd"] as const;

/** Igenkänningsögat i fem steg. */
export function RecognitionEye({ level }: { level: 0 | 1 | 2 | 3 | 4 | 5 }) {
  return (
    <span
      className="eye"
      role="img"
      aria-label={`Igenkänning: ${RECOGNITION_LABEL[level]}`}
      title={RECOGNITION_LABEL[level]}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={i <= level ? "on" : undefined} />
      ))}
    </span>
  );
}
