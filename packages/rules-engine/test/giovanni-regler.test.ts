/**
 * Regler för Giovannikrönikan (G5): testfallen T48–T61 i den tekniska specifikationen, med numret i testnamnet.
 */
import { describe, expect, it } from "vitest";
import {
  bondStep,
  choose,
  defyBond,
  diablerie,
  drinkFromElder,
  embrace,
  extendedChance,
  extendedRoll,
  fireDamage,
  freebiesAllowed,
  isDenied,
  meets,
  nearFirePenalty,
  pathCheck,
  PATHS,
  rotschreck,
  sequenceRng,
  type Sheet,
  type Story,
  type StoryContext,
  storyEraProblems,
} from "../src/index.ts";

const sheet = (over: Partial<Sheet> = {}): Sheet =>
  ({
    kind: "vampire",
    attributes: {
      strength: 3,
      dexterity: 2,
      stamina: 2,
      charisma: 2,
      manipulation: 2,
      appearance: 2,
      perception: 2,
      intelligence: 2,
      wits: 2,
    },
    abilities: { athletics: 2 },
    disciplines: {},
    willpowerPerm: 4,
    willpowerCur: 4,
    bloodCur: 8,
    humanity: 7,
    ...over,
  }) as Sheet;

describe("förlängda slag", () => {
  it("T48: 8 framgångar på 3 slag med en botch i andra slaget ger 0 och misslyckande", () => {
    // Första slaget: 3 framgångar. Andra: bara ettor, en botch.
    const rng = sequenceRng([8, 9, 10, 1, 1, 1]);
    const r = extendedRoll({ pool: 3, difficulty: 6, target: 8, maxRolls: 3 }, rng);
    expect(r.rolls).toHaveLength(2);
    expect(r.successes).toBe(0);
    expect(r.result).toBe("botch");
  });

  it("T49: Potence ger en automatisk framgång per punkt och slag", () => {
    // Tre slag med bara blanka tärningar ger ändå 2 framgångar per slag med Potence 2: 6, och målet 6 nås.
    const rng = sequenceRng([3, 4, 5, 3, 4, 5, 3, 4, 5]);
    const r = extendedRoll({ pool: 3, difficulty: 6, target: 6, maxRolls: 3, autoSuccesses: 2 }, rng);
    expect(r.successes).toBe(6);
    expect(r.result).toBe("success");
  });

  it("chansen att nå målet räknas exakt och växer med fler slag", () => {
    const few = extendedChance({ pool: 5, difficulty: 6, target: 8, maxRolls: 3 });
    const many = extendedChance({ pool: 5, difficulty: 6, target: 8, maxRolls: 6 });
    expect(few.success + few.botch + few.failure).toBeCloseTo(1, 9);
    expect(many.success).toBeGreaterThan(few.success);
  });
});

describe("blodsband", () => {
  it("T50: tre klunkar på två nätter ger steg 2, inte 3", () => {
    expect(bondStep([{ night: "1444-04-04" }, { night: "1444-04-04" }, { night: "1444-04-05" }])).toBe(2);
    expect(bondStep([{ night: "1444-04-04" }, { night: "1444-04-05" }, { night: "1444-04-06" }])).toBe(3);
  });

  it("T51: att handla mot den man är bunden till kostar 1 Vilja och lyckas", () => {
    expect(defyBond(3, 4)).toEqual({ ok: true, willpowerCost: 1 });
    expect(defyBond(3, 0).ok).toBe(false);
  });
});

describe("diableri", () => {
  it("T52: diableri på lägre generation sänker generationen ett steg och kräver samvetsslag", () => {
    expect(diablerie(10, 8)).toMatchObject({ generation: 9, conscienceCheck: true });
    expect(diablerie(10, 12).generation).toBe(10);
  });

  it("T53: diableri på Cappadocius i Maelströmmen kräver ett Humanity-slag per blodpoäng", () => {
    // Humanity 2: två tärningar per slag. Två lyckade slag, sedan ett misslyckat.
    const r = drinkFromElder(5, 2, sequenceRng([9, 9, 8, 3, 2, 3]));
    expect(r.rolls).toHaveLength(3);
    expect(r.drunk).toBe(2);
    expect(r.overwhelmed).toBe(true);
  });
});

describe("eld", () => {
  it("T54: Rötschreck slås med Mod mot svårighet efter eldens storlek; misslyckande ger flykt", () => {
    expect(rotschreck(2, "husbrand", sequenceRng([5, 6])).result).toBe("flees");
    expect(rotschreck(2, "fackla", sequenceRng([5, 6])).result).toBe("held");
  });

  it("T55: eld ger aggraverad skada och -2 tärningar nära stor eld", () => {
    expect(fireDamage("brasa").kind).toBe("aggravated");
    expect(nearFirePenalty("husbrand")).toBe(-2);
    expect(nearFirePenalty("fackla")).toBe(0);
  });
});

describe("den mänskliga fasen och förvandlingen", () => {
  it("T56: mortal_pc kan inte använda fripoäng före embrace", () => {
    expect(freebiesAllowed("mortal_pc")).toBe(false);
    expect(freebiesAllowed("vampire")).toBe(true);
  });

  it("T57: embrace ger 2 blod och låser disciplinerna", () => {
    const e = embrace(sheet({ kind: "mortal_pc", bloodCur: 7 }), 7);
    expect(e.sheet.kind).toBe("vampire");
    expect(e.sheet.bloodCur).toBe(2);
    expect(e.sheet.generation).toBe(7);
    expect(e.disciplinesLocked).toBe(true);
  });
});

describe("berättelser i epoken", () => {
  const ctx = (over: Partial<StoryContext> = {}): StoryContext => ({
    sheet: sheet(),
    clan: "ventrue",
    selfControl: 3,
    flags: {},
    era: "1444",
    ...over,
  });

  it("T58: en berättelse som slår Datorer stoppas i epoken 1444", () => {
    const s = {
      id: "s",
      title: "S",
      entry: "a",
      nodes: {
        a: {
          id: "a",
          text: "",
          choices: [
            {
              id: "c",
              label: "x",
              roll: { pool: ["abilities.computer"], difficulty: 6 },
              outcomes: { success: { next: "END" }, failure: { next: "END" } },
            },
          ],
        },
      },
    } as unknown as Story;
    expect(storyEraProblems(s, "1444")).toHaveLength(1);
  });

  it("T59: ett val med always_caught lyckas aldrig, oavsett tärningar", () => {
    const s = {
      id: "spion",
      title: "Spionen",
      entry: "a",
      nodes: {
        a: {
          id: "a",
          text: "",
          choices: [
            {
              id: "smyg",
              label: "Smyg förbi vakterna",
              alwaysCaught: true,
              roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 4 },
              outcomes: { success: { next: "fri" }, failure: { next: "gripen" } },
            },
          ],
        },
        fri: { id: "fri", text: "", choices: [] },
        gripen: { id: "gripen", text: "", choices: [] },
      },
    } as unknown as Story;
    const step = choose(s, "a", "smyg", ctx(), { d10: () => 10 });
    if (isDenied(step)) throw new Error(step.reason);
    expect(step.next).toBe("gripen");
  });

  it("T60: en roll som var dominerad vid middagen kan inte ge upp när Grundarna anfaller", () => {
    const c = { type: "condition", kind: "dominated", value: false } as const;
    expect(meets(ctx({ conditions: [{ kind: "dominated", by: "Lady Jadviga" }] }), c)).toBe(false);
    expect(meets(ctx(), c)).toBe(true);
  });

  it("T61: en Väg med egna dygder ger samvetsslag enligt Vägens dygd", () => {
    const night = PATHS.night!;
    expect(night.virtues[0]).toBe("conviction");
    // Övertygelse 3: tre tärningar. Samvete 1 skulle bara ge en.
    const r = pathCheck(night, { conviction: 3, conscience: 1 }, sequenceRng([9, 2, 3]));
    expect(r.virtue).toBe("conviction");
    expect(r.roll.dice).toHaveLength(3);
    expect(r.result).toBe("held");
    expect(PATHS.humanity!.virtues[0]).toBe("conscience");
  });
});
