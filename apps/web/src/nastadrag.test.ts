import { describe, expect, it } from "vitest";
import { nextMoves } from "./views/NastaDrag.tsx";
import { threadSteps, type StoryListItem } from "./lib/city.ts";
import { courtLine, courtSteps } from "./lib/hovsteg.ts";

const base = { blood: { current: 8, max: 10 }, hasHaven: true, xp: 0, hoursLeft: 6, conversations: [] };

describe("det som står på spel", () => {
  it("föreslår bara det rollen behöver, med varför", () => {
    expect(nextMoves(base)).toEqual([]);
    const m = nextMoves({
      ...base,
      blood: { current: 3, max: 10 },
      hasHaven: false,
      courtStanding: "newcomer",
    });
    expect(m.map((x) => x.key)).toEqual(["blod", "tillhall", "hovet"]);
    expect(m[0]!.why).toContain("3 av 10");
  });
  it("föreslår inget som kostar tid när natten är slut, men hovet kostar ingen tid", () => {
    const m = nextMoves({
      ...base,
      blood: { current: 2, max: 10 },
      hasHaven: false,
      courtStanding: "guest",
      hoursLeft: 0,
    });
    expect(m.map((x) => x.key)).toEqual(["hovet"]);
  });
  it("vet inte spelet om rollen har ett tillhåll föreslås det inte", () => {
    expect(nextMoves({ ...base, hasHaven: undefined })).toEqual([]);
  });
});

describe("tredje omtestet: vart nästa steg leder", () => {
  it("hovet föreslås som presentationen på hovets sida, och skiljs från Alvas scen", () => {
    const m = nextMoves({ ...base, courtStanding: "newcomer" });
    expect(m[0]!.view).toBe("court");
    expect(m[0]!.action).toBe("Presentera dig vid hovet");
    expect(m[0]!.why).toContain("Alva Hed");
  });

  const step = (id: string, step: number, status: StoryListItem["status"] = "open"): StoryListItem => ({
    id,
    title: id,
    teaser: "",
    area: "Kajerna",
    hours: 2,
    status,
    thread: { id: "forsta-natten", title: "Första natten", step, invitation: "", because: null },
  });

  it("två vägar i samma tråd visas båda, närmast först", () => {
    expect(threadSteps([step("fn-banken", 5), step("fn-alva", 4)]).map((s) => s.id)).toEqual([
      "fn-alva",
      "fn-banken",
    ]);
  });

  it("ett påbörjat steg står ensamt", () => {
    expect(threadSteps([step("fn-alva", 4), step("fn-banken", 5, "paused")]).map((s) => s.id)).toEqual([
      "fn-banken",
    ]);
  });
});

describe("fjärde omtestet: vägen in i hovet", () => {
  it("nattsidan och hovets sida säger samma sak efter en formell begäran", () => {
    expect(courtLine("guest", { book: true, herald: false })).toBe(
      "Inskriven hos Tove · Presentation begärd · Beslut väntar",
    );
    const m = nextMoves({ ...base, courtStanding: "guest", courtPath: { book: true, herald: false } });
    expect(m[0]!.stake).toBe("Din presentation väntar på hovets beslut.");
    expect(m[0]!.why).toContain("Beslut väntar");
  });

  it("namnet i boken är inte erkännandet", () => {
    const m = nextMoves({ ...base, courtStanding: "newcomer", courtPath: { book: true, herald: true } });
    expect(m[0]!.stake).toContain("Tove har ditt namn i boken");
    expect(courtLine("newcomer", { book: true, herald: true })).toBe(
      "Inskriven hos Tove · Alva presenterar dig · Presentation inte begärd",
    );
    expect(courtSteps("recognized", null).at(-1)).toMatchObject({ label: "Erkänd av hovet", done: true });
    // Varje steg säger vem som avgör eller vad som är nästa steg (genomspelningen 12 dec).
    for (const s of ["newcomer", "guest", "recognized", "denied"] as const)
      for (const x of courtSteps(s, { book: false, herald: true })) expect(x.help.length).toBeGreaterThan(20);
  });
});
