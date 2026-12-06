import { describe, expect, it } from "vitest";
import { layoutMap } from "./lib/kartlayout.ts";
import type { CityMapData } from "./lib/del2.ts";
import type { Place } from "./lib/game.ts";

const area = (id: string, district_id: string, x: number | null = null, y: number | null = null) =>
  ({
    id,
    district_id,
    name: id,
    description: "",
    status: "commons",
    x,
    y,
    holder: null,
    mine: false,
    rights: "commons",
  }) as CityMapData["areas"][number];
const place = (
  id: string,
  area_id: string | null,
  map_x: number | null = null,
  map_y: number | null = null,
) =>
  ({
    id,
    slug: id,
    name: id,
    kind: "",
    is_elysium: false,
    mood: "",
    rules: {},
    area_id,
    map_x,
    map_y,
  }) as Place;

describe("kartans läge", () => {
  it("använder koordinaterna från startdatan när de finns", () => {
    const m = { districts: [{ id: "d", name: "D", description: "" }], areas: [area("a", "d", 20, 30)] };
    const l = layoutMap(m, [place("p", "a", 22, 33)]);
    expect(l.areas.get("a")).toEqual({ x: 20, y: 30 });
    expect(l.places.get("p")).toEqual({ x: 22, y: 33 });
  });

  it("ritar ändå varje område och plats när koordinaterna saknas", () => {
    const m = {
      districts: [
        { id: "d1", name: "D1", description: "" },
        { id: "d2", name: "D2", description: "" },
      ],
      areas: [area("a", "d1"), area("b", "d1"), area("c", "d2")],
    };
    const l = layoutMap(m, [place("p", "a"), place("q", "c"), place("utan", null)]);
    expect(l.areas.size).toBe(3);
    for (const pt of l.areas.values()) {
      expect(pt.x).toBeGreaterThan(0);
      expect(pt.x).toBeLessThan(100);
      expect(pt.y).toBeGreaterThan(0);
      expect(pt.y).toBeLessThan(100);
    }
    expect(l.areas.get("a")!.x).toBeLessThan(l.areas.get("c")!.x);
    expect(l.places.has("p")).toBe(true);
    expect(l.places.has("q")).toBe(true);
    expect(l.places.has("utan")).toBe(false);
  });
});
