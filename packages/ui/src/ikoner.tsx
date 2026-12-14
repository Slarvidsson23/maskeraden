/**
 * Ikonerna i Maskeraden (designgenomgången 14 december). Egna ritningar, enkla linjer i 24 × 24 som tar färg från
 * texten runt dem (currentColor). De bär innebörd, inte dekor: varje ikon står bredvid ett ord som säger samma sak,
 * så att ingenting bygger på ikonen ensam.
 *
 * Familjen: tunna linjer (1,5), rundade ändar, ett enda fyllt element där det betyder något (bloddroppen,
 * ljuslågan). Ritade för att läsas på 14–20 px.
 */
import type { ReactNode, SVGProps } from "react";

export type IkonNamn =
  | "tarning"
  | "blod"
  | "vilja"
  | "manniskan"
  | "sigill"
  | "oga"
  | "mask"
  | "plats"
  | "person"
  | "rost"
  | "nyckel"
  | "sol"
  | "maane"
  | "bok"
  | "kalk"
  | "eld"
  | "ankh"
  | "telefon"
  | "ros"
  | "hjarta"
  | "kedja";

const PATHS: Record<IkonNamn, ReactNode> = {
  // Ett slag: en tärning snett från sidan, tre prickar.
  tarning: (
    <>
      <path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z" />
      <path d="M4 7.5 12 12l8-4.5M12 12v9" />
      <circle cx="12" cy="7.4" r=".9" fill="currentColor" stroke="none" />
      <circle cx="8" cy="13.3" r=".9" fill="currentColor" stroke="none" />
      <circle cx="16" cy="15.6" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  // Blod: en droppe, fylld.
  blod: (
    <path
      d="M12 3c3.2 4.4 6 7.7 6 11a6 6 0 0 1-12 0c0-3.3 2.8-6.6 6-11z"
      fill="currentColor"
      fillOpacity=".85"
    />
  ),
  // Vilja: en rak ryggrad av tre led.
  vilja: (
    <>
      <path d="M12 3v18" />
      <path d="M8.5 7h7M7.5 12h9M8.5 17h7" />
    </>
  ),
  // Människan: ett stearinljus med låga, samma tecken som mätaren på rollformuläret.
  manniskan: (
    <>
      <path d="M9 11h6v10H9z" />
      <path d="M12 11V9" />
      <path
        d="M12 3c1.6 1.8 2.2 3 2.2 4.1A2.2 2.2 0 0 1 12 9.3a2.2 2.2 0 0 1-2.2-2.2c0-1.1.6-2.3 2.2-4.1z"
        fill="currentColor"
        fillOpacity=".9"
      />
    </>
  ),
  // Ett bindande val: ett vaxsigill med en droppe i mitten.
  sigill: (
    <>
      <path d="M12 3.5 14 5l2.4-.3.9 2.3 2.2 1-.3 2.4 1.3 1.6-1.3 1.6.3 2.4-2.2 1-.9 2.3L14 19l-2 1.5L10 19l-2.4.3-.9-2.3-2.2-1 .3-2.4L3.5 12l1.3-1.6-.3-2.4 2.2-1 .9-2.3L10 5z" />
      <path
        d="M12 9c1.3 1.6 2 2.6 2 3.4a2 2 0 0 1-4 0c0-.8.7-1.8 2-3.4z"
        fill="currentColor"
        fillOpacity=".8"
      />
    </>
  ),
  // Att se: ett öga, pupillen fylld. Auspex, Uppfattning, läsningar.
  oga: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.6" fill="currentColor" fillOpacity=".8" />
    </>
  ),
  // Maskeraden: en halvmask med band.
  mask: (
    <>
      <path d="M3 8c3-1.5 6-1.5 9 0 3-1.5 6-1.5 9 0-.3 4.6-2.6 7-5.2 7-1.8 0-2.8-1.4-3.8-2.6-1 1.2-2 2.6-3.8 2.6C5.6 15 3.3 12.6 3 8z" />
      <path d="M7 10.5h2.2M14.8 10.5H17" />
    </>
  ),
  // Platsen: ett valv med en tröskel.
  plats: (
    <>
      <path d="M5 21V10a7 7 0 0 1 14 0v11" />
      <path d="M3 21h18M9.5 21v-6a2.5 2.5 0 0 1 5 0v6" />
    </>
  ),
  // En person: huvud och axlar, tunt.
  person: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20.5c.8-4 3.8-6.5 7.5-6.5s6.7 2.5 7.5 6.5" />
    </>
  ),
  // En inre röst: en pratbubbla som går inåt, mot hjärtat.
  rost: (
    <>
      <path d="M4 5h16v10h-8l-4 4v-4H4z" />
      <path d="M8 9.5h8M8 12h5" />
    </>
  ),
  // Något låst, eller något som öppnar.
  nyckel: (
    <>
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H21M17.5 12v3M20 12v2" />
    </>
  ),
  // Solen: det som dödar. Gryningen.
  sol: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
    </>
  ),
  // Natten: en skära.
  maane: <path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.6A7 7 0 0 1 15.5 3.5z" />,
  // Krönikan: en uppslagen bok.
  bok: (
    <>
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5z" />
      <path d="M12 6.5v13" />
    </>
  ),
  // Del I: kalken vid middagen.
  kalk: (
    <>
      <path d="M6 3.5h12c0 5-2.7 8-6 8s-6-3-6-8z" />
      <path d="M12 11.5v6M8 20.5h8M9.5 17.5h5" />
    </>
  ),
  // Del II: London brinner.
  eld: (
    <path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5 3.4-8.3 1.6 1.2 2.3 2.7 2.4 4 1.4-1.3 2.2-4.4 1.9-7.5 3.6 2.4 5.3 6.8 5.3 11.6 0 3.8-2.6 6.4-6.5 6.4z" />
  ),
  // Del III: Egypten, livets tecken.
  ankh: (
    <>
      <path d="M12 10.5c-2.2-1.4-3.3-3.1-3.3-4.8a3.3 3.3 0 0 1 6.6 0c0 1.7-1.1 3.4-3.3 4.8z" />
      <path d="M6 11h12M12 10.5V21" />
    </>
  ),
  // Del IV: Boston, telefonen som ringer före ritualen.
  telefon: (
    <>
      <path d="M5 8.5C5 6 7 4 12 4s7 2 7 4.5v1.5h-4V8.5h-6V10H5z" />
      <path d="M7.5 10 6 19.5h12L16.5 10" />
      <circle cx="12" cy="15" r="2" />
    </>
  ),
  // Toreador, skönheten, men också löften: en ros med torn.
  ros: (
    <>
      <path d="M12 9.5c-2.5 0-4-1.6-4-3.6C8 4.3 9.8 3 12 3s4 1.3 4 2.9c0 2-1.5 3.6-4 3.6z" />
      <path d="M10 5.5c1 .8 3 .8 4 0M12 9.5V21M12 14c-2 0-3.5-1-4-2.5M12 16.5c2 0 3.5-1 4-2.5" />
    </>
  ),
  // Ett band till en människa.
  hjarta: <path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
  // Blodsband, fångenskap: två länkar.
  kedja: (
    <>
      <rect x="3" y="9" width="10" height="6" rx="3" transform="rotate(-30 8 12)" />
      <rect x="11" y="9" width="10" height="6" rx="3" transform="rotate(-30 16 12)" />
    </>
  ),
};

export function Ikon(
  props: { namn: IkonNamn; storlek?: number; titel?: string } & Omit<SVGProps<SVGSVGElement>, "children">,
) {
  const { namn, storlek = 18, titel, ...rest } = props;
  return (
    <svg
      viewBox="0 0 24 24"
      width={storlek}
      height={storlek}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={titel ? "img" : undefined}
      aria-hidden={titel ? undefined : true}
      aria-label={titel}
      focusable="false"
      {...rest}
    >
      {titel && <title>{titel}</title>}
      {PATHS[namn]}
    </svg>
  );
}

/** Delarnas tecken: kalken, elden, ankh och telefonen. */
export const DELENS_IKON: Record<1 | 2 | 3 | 4, IkonNamn> = { 1: "kalk", 2: "eld", 3: "ankh", 4: "telefon" };

/** En tärning med sitt utfall: fylld för en lyckad, ihålig för en miss, korsad för en etta. */
export function Tarning(props: { varde: number; svarighet: number }) {
  const lyckad = props.varde >= props.svarighet;
  const etta = props.varde === 1;
  return (
    <span
      className={`tarning ${lyckad ? "tarning-lyckad" : etta ? "tarning-etta" : "tarning-miss"}`}
      title={lyckad ? `${props.varde}: lyckad` : etta ? "1: tar bort en lyckad" : `${props.varde}: miss`}
    >
      {props.varde}
    </span>
  );
}
