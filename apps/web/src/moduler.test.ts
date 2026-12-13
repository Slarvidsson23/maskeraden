import { describe, expect, it } from "vitest";
import { NUTID, profileFrom, viewAllowed } from "./lib/moduler.ts";
import { PARTS } from "./shell/AppShell.tsx";

describe("krönikans moduler i appen", () => {
  it("Vinterhamn (nutid) visar alla sidor som förut", () => {
    for (const p of PARTS)
      for (const page of p.pages) expect(viewAllowed(page.view, NUTID.modules)).toBe(true);
  });

  it("1444 döljer telefonen, rörelserna och hovet men inte kartan eller rollformuläret", () => {
    const p = profileFrom({ era: "1444", eraName: "Senmedeltid", year: 1444, modules: {} });
    expect(p.era).toBe("1444");
    expect(viewAllowed("phone", p.modules)).toBe(false);
    expect(viewAllowed("businesses", p.modules)).toBe(false);
    expect(viewAllowed("court", p.modules)).toBe(false);
    expect(viewAllowed("map", p.modules)).toBe(true);
    expect(viewAllowed("sheet", p.modules)).toBe(true);
  });

  it("krönikans egna ändringar gäller, och ett trasigt svar blir nutid", () => {
    expect(profileFrom({ era: "1444", modules: { court: true } }).modules.court).toBe(true);
    expect(profileFrom(null)).toEqual(NUTID);
    expect(profileFrom({ era: "okänd" }).era).toBe("nutid");
  });
});
