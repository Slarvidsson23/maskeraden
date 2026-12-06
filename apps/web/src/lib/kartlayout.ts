import type { CityMapData } from "./del2.ts";
import type { Place } from "./game.ts";

export interface Pt {
  x: number;
  y: number;
}

/**
 * Var områden och platser ritas, på en skala 0–100. Har startdatan koordinater används de. Saknas de,
 * till exempel när en ny plats har lagts till utan läge, får områdena en plats i ett rutnät per stadsdel
 * och platserna hamnar bredvid sitt område. Kartan blir aldrig tom bara för att data saknas.
 */
export function layoutMap(
  map: CityMapData,
  places: Place[],
): { areas: Map<string, Pt>; places: Map<string, Pt> } {
  const areas = new Map<string, Pt>();
  for (const a of map.areas) if (a.x != null && a.y != null) areas.set(a.id, { x: a.x, y: a.y });

  const missing = map.areas.filter((a) => !areas.has(a.id));
  if (missing.length > 0) {
    const ds = map.districts.filter((d) => missing.some((a) => a.district_id === d.id));
    ds.forEach((d, di) => {
      const own = missing.filter((a) => a.district_id === d.id);
      // Stadsdelarna delar bredden, områdena staplas inom sin kolumn.
      const colW = 100 / ds.length;
      own.forEach((a, i) => {
        const rows = Math.max(own.length, 1);
        areas.set(a.id, {
          x: colW * di + colW / 2 + (i % 2 === 0 ? -6 : 6),
          y: 15 + (70 * (i + 0.5)) / rows,
        });
      });
    });
  }

  const placed = new Map<string, Pt>();
  const perArea = new Map<string, number>();
  for (const p of places) {
    if (p.map_x != null && p.map_y != null) {
      placed.set(p.id, { x: p.map_x, y: p.map_y });
      continue;
    }
    const at = p.area_id ? areas.get(p.area_id) : undefined;
    if (!at) continue;
    const n = perArea.get(p.area_id!) ?? 0;
    perArea.set(p.area_id!, n + 1);
    placed.set(p.id, { x: Math.min(96, at.x + 5 + n * 2), y: Math.min(96, at.y - 6 + n * 6) });
  }
  return { areas, places: placed };
}
