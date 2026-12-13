import { describe, expect, it } from "vitest";
import { render as renderObs } from "./lib/templates.ts";
import { routeLength } from "./views/Vagar.tsx";

describe("vägar och flyttar (G3)", () => {
  it("resans längd i spelets ord", () => {
    expect(routeLength({ hours: 2, nights: 0 })).toContain("2");
    expect(routeLength({ hours: 0, nights: 1 })).toBe("en natt och en dag");
    expect(routeLength({ hours: 0, nights: 4 })).toBe("4 nätter");
  });

  it("Sedan sist säger hur rollen kom till platsen", () => {
    const obs = (reason: string) => ({
      id: "1",
      scene_id: null,
      template: "travel.moved",
      params: { place: "Herresätet", reason, note: "Du minns vinet." },
      channel: "notice",
      observed_at: "2026-12-13T00:00:00Z",
      shown_persona_ids: [],
    });
    expect(renderObs(obs("kidnapped")).text).toBe(
      "Du vaknar på Herresätet. Någon har fört dig hit. Du minns vinet.",
    );
    expect(renderObs(obs("travel")).text).toContain("framme vid Herresätet");
    expect(renderObs(obs("okänt")).text).toContain("Du är på Herresätet.");
  });
});
