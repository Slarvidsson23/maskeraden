/**
 * Kartbilden: Vinterhamn ritad som en gammal stadskarta, på samma rutnät som områdena (800 × 480, där 0–100 i
 * databasen blir hela bredden och höjden). Staden ligger väster om ån och hamnbassängen, Gamla stan inom sina
 * gamla vallar, järnvägen kommer från sydväst till Centralstationen och fortsätter ut på kajerna, och färjan går
 * från Färjeläget ut genom Sundet.
 *
 * Allt ritas med designsystemets färger, så att kartan fungerar i både natt och pergament. Bilden är bara
 * bakgrund: den visar aldrig var någon befinner sig.
 */

const WATER = "color-mix(in srgb, var(--frost) 16%, var(--surface-1))";
const WATER_DEEP = "color-mix(in srgb, var(--frost) 26%, var(--surface-1))";
const LAND = "var(--surface-1)";
const BLOCK = "color-mix(in srgb, var(--ink) 7%, var(--surface-1))";
const STREET = "color-mix(in srgb, var(--ink) 22%, transparent)";
const INK = "var(--ink-muted)";

/** Kvarter: små rektanglar i ett lätt vridet rutnät. */
function blocks(
  x0: number,
  y0: number,
  cols: number,
  rows: number,
  w: number,
  h: number,
  gap: number,
  rot: number,
) {
  const out: { x: number; y: number }[] = [];
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) out.push({ x: x0 + c * (w + gap), y: y0 + r * (h + gap) });
  return (
    <g transform={`rotate(${rot} ${x0} ${y0})`}>
      {out.map((b) => (
        <rect key={`${b.x}-${b.y}`} x={b.x} y={b.y} width={w} height={h} rx={1.5} fill={BLOCK} />
      ))}
    </g>
  );
}

export function KartBild() {
  return (
    <g className="kartbild" aria-hidden="true">
      {/* Land och vatten */}
      <rect x={0} y={0} width={800} height={480} fill={LAND} />
      {/* Sundet i öster och söder, med hamnbassängen inskuren i land. */}
      <path
        d="M660 0 C 650 70, 668 140, 650 205 C 638 240, 585 238, 556 258 C 540 272, 560 292, 610 292
           C 660 292, 700 300, 706 335 C 712 370, 670 410, 640 440 C 615 462, 600 472, 590 480 L 800 480 L 800 0 Z"
        fill={WATER}
      />
      <path
        d="M700 0 C 690 120, 720 250, 690 360 C 670 420, 640 455, 620 480 L 800 480 L 800 0 Z"
        fill={WATER_DEEP}
      />
      {/* Ån från norr, förbi Gamla stan och ut i hamnbassängen. */}
      <path
        d="M300 0 C 310 50, 345 90, 340 130 C 336 165, 300 190, 318 220 C 340 255, 420 245, 470 240
           C 510 245, 535 255, 556 262"
        fill="none"
        stroke={WATER}
        strokeWidth={22}
        strokeLinecap="round"
      />
      <path
        d="M300 0 C 310 50, 345 90, 340 130 C 336 165, 300 190, 318 220 C 340 255, 420 245, 470 240
           C 510 245, 535 255, 556 262"
        fill="none"
        stroke={STREET}
        strokeWidth={0.8}
        strokeDasharray="2 5"
      />
      {/* Holmar i Sundet */}
      <ellipse cx={752} cy={95} rx={22} ry={12} fill={BLOCK} stroke={STREET} />
      <ellipse cx={770} cy={250} rx={14} ry={8} fill={BLOCK} stroke={STREET} />
      <ellipse cx={752} cy={420} rx={22} ry={9} fill={BLOCK} stroke={STREET} />

      {/* Kvarter: Gamla stan tätt och snett, Söderport och stationen i rutnät, hamnens magasin stora. */}
      {blocks(190, 125, 6, 5, 11, 9, 4, -8)}
      {blocks(120, 250, 7, 6, 14, 11, 6, 4)}
      {blocks(360, 270, 6, 4, 16, 12, 7, 0)}
      {blocks(430, 120, 4, 4, 18, 12, 8, -4)}
      {blocks(560, 120, 3, 4, 20, 12, 6, 0)}
      {blocks(40, 120, 4, 3, 16, 12, 7, 2)}
      {blocks(60, 360, 5, 3, 16, 12, 7, -3)}

      {/* Gamla stans vallar: en stjärnformad befästning från 1600-talet. */}
      <path
        d="M175 128 L 205 108 L 230 122 L 262 104 L 290 128 L 310 160 L 296 196 L 304 222 L 268 230
           L 240 248 L 214 228 L 182 230 L 170 200 L 150 176 Z"
        fill="none"
        stroke={INK}
        strokeWidth={1.4}
        strokeDasharray="6 3"
      />

      {/* Gator */}
      <g stroke={STREET} strokeWidth={2.2} fill="none" strokeLinecap="round">
        <path d="M240 175 C 300 215, 330 250, 360 265" />
        <path d="M360 265 C 300 280, 230 290, 176 298" />
        <path d="M360 265 C 440 245, 520 215, 576 192" />
        <path d="M360 265 C 430 300, 560 315, 672 318" />
        <path d="M176 298 C 150 340, 120 400, 100 480" />
        <path d="M240 175 C 200 120, 160 70, 120 0" />
        <path d="M360 265 L 380 480" />
      </g>
      {/* Broar över ån */}
      <g stroke={INK} strokeWidth={3}>
        <path d="M322 198 L 340 212" />
        <path d="M430 232 L 432 256" />
      </g>

      {/* Järnvägen från sydväst till Centralstationen och ut på kajerna. */}
      <g fill="none">
        <path
          d="M0 440 C 120 400, 260 300, 360 268 C 450 240, 520 215, 600 175"
          stroke={INK}
          strokeWidth={2.4}
        />
        <path
          d="M0 440 C 120 400, 260 300, 360 268 C 450 240, 520 215, 600 175"
          stroke="var(--surface-1)"
          strokeWidth={1}
          strokeDasharray="4 6"
        />
      </g>

      {/* Kajerna och pirarna */}
      <g fill={LAND} stroke={INK} strokeWidth={1}>
        <rect x={648} y={120} width={44} height={9} />
        <rect x={652} y={158} width={48} height={9} />
        <rect x={646} y={196} width={40} height={9} />
        <rect x={700} y={322} width={40} height={11} transform="rotate(25 700 322)" />
      </g>
      {/* Kranar på kaj 4 */}
      <g stroke={INK} strokeWidth={1.2} fill="none">
        <path d="M660 158 l 0 -16 l 12 0" />
        <path d="M680 158 l 0 -16 l 12 0" />
      </g>

      {/* Färjans väg ut genom Sundet */}
      <path
        d="M736 342 C 750 380, 770 420, 795 470"
        fill="none"
        stroke={INK}
        strokeWidth={1.4}
        strokeDasharray="5 6"
      />
      <text x={752} y={372} className="kart-vatten" textAnchor="middle" transform="rotate(62 752 372)">
        till fastlandet
      </text>

      {/* Skogen i norr */}
      <g fill="none" stroke={STREET} strokeWidth={1}>
        {[
          [60, 40],
          [90, 30],
          [120, 55],
          [40, 70],
          [160, 30],
          [200, 50],
          [240, 25],
          [80, 85],
          [440, 30],
          [480, 50],
          [520, 25],
          [560, 60],
          [400, 60],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={6} />
        ))}
      </g>

      {/* Namn på vatten och terräng */}
      <text x={735} y={250} className="kart-vatten" transform="rotate(-84 735 250)">
        SUNDET
      </text>
      <text x={588} y={282} className="kart-vatten">
        Inre hamnen
      </text>
      <text x={352} y={95} className="kart-vatten" transform="rotate(70 352 95)">
        Ån
      </text>
      <text x={110} y={18} className="kart-terrang">
        Norrmark
      </text>

      {/* Vindros */}
      <g transform="translate(60 420)" className="kart-ros">
        <circle r={22} fill="none" stroke={INK} strokeWidth={0.8} />
        <path d="M0 -28 L 5 0 L 0 28 L -5 0 Z" fill={INK} />
        <path d="M-28 0 L 0 4 L 28 0 L 0 -4 Z" fill="none" stroke={INK} strokeWidth={0.8} />
        <text y={-32} textAnchor="middle" className="kart-terrang">
          N
        </text>
      </g>

      {/* Kartusch */}
      <g transform="translate(560 18)">
        <text className="kart-titel" textAnchor="middle" x={0} y={18}>
          VINTERHAMN
        </text>
        <text className="kart-terrang" textAnchor="middle" x={0} y={34}>
          hamnstad vid Sundet
        </text>
      </g>
    </g>
  );
}
