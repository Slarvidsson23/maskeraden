/**
 * Spelets ikoner: linjeikoner på 24-rutnät, linjebredd 1,5, ritade med currentColor.
 * Se designsystemets komponent Ikoner för funktion och färgroll per ikon.
 */
import type { ReactNode, SVGProps } from "react";

export const ICONS = {
  blood: <path d="M12 3c3 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6.5 6-11z" />,
  reserve: (
    <>
      <path d="M9 3h6M10 3v4l-3 4v9h10v-9l-3-4V3" />
      <path d="M7 14h10" />
    </>
  ),
  capital: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M9 12h6" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  seal: (
    <>
      <circle cx="12" cy="10" r="6" />
      <path d="M9 15l-2 6 5-2 5 2-2-6" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  heat: <path d="M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0zM12 9v8" />,
  hunt: (
    <>
      <circle cx="7" cy="9" r="1.6" />
      <circle cx="12" cy="7" r="1.6" />
      <circle cx="17" cy="9" r="1.6" />
      <path d="M8 16c0-3 2-5 4-5s4 2 4 5-2 3-4 3-4 0-4-3z" />
    </>
  ),
  humanity: (
    <>
      <rect x="9" y="10" width="6" height="11" />
      <path d="M12 3c1.5 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .5-2 2-4z" />
    </>
  ),
  anchor: (
    <>
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v14M5 13a7 7 0 0 0 14 0M8 11h8" />
    </>
  ),
  age: (
    <>
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="9" />
    </>
  ),
  epithet: <path d="M4 8h16v6H4zM4 14l-2 3h4M20 14l2 3h-4" />,
  hourglass: <path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9" />,
  letter: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="1" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
  scene: (
    <>
      <path d="M3 6c3 1 6 1 9 0 3 1 6 1 9 0v4c0 5-4 8-9 9-5-1-9-4-9-9z" />
      <path d="M7 10h3M14 10h3" />
    </>
  ),
  place: (
    <>
      <path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z" />
      <circle cx="12" cy="10" r="2" />
    </>
  ),
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <circle cx="9" cy="9" r="1" />
      <circle cx="15" cy="15" r="1" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  conflict: <path d="M12 2l2 4v9h-4V6zM8 15h8M12 15v6" />,
  case: <path d="M12 4v16M7 20h10M4 7h16M4 7l-2 6h6zM20 7l-2 6h6z" />,
  rumor: <path d="M4 5h16v11H9l-5 4z" />,
  lore: <path d="M5 4h13v15H6a1 1 0 0 0-1 1zM5 4v16" />,
  haven: <path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5" />,
  right: (
    <>
      <circle cx="8" cy="12" r="4" />
      <path d="M12 12h9M18 12v3M21 12v2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v.01M12 11v5" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICONS;

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  name: IconName;
  /** Text för skärmläsare. Utelämna bara när ikonen står bredvid en synlig etikett. */
  label?: string;
  size?: number;
}

export function Icon({ name, label, size = 20, className, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={["ico", className].filter(Boolean).join(" ")}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
    >
      {ICONS[name]}
    </svg>
  );
}
