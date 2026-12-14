import { describe, expect, it } from "vitest";
import { simulateStory } from "@maskeraden/rules-engine";
import { STORIES } from "../src/index.ts";

// Simulerade genomspelningar (14 december): regelmotorns förväntan mot utfallet, på riktiga berättelser.
describe("simulerade genomspelningar", () => {
  const rolled = STORIES.filter((s) =>
    Object.values(s.nodes).some((n) => n.choices.some((c) => c.roll)),
  ).slice(0, 6);

  it("når berättelsens början varje gång och räknar valen", () => {
    for (const story of rolled) {
      const sim = simulateStory(story, undefined, 10);
      expect(sim.reached[story.entry]).toBe(sim.plays);
      const picked = Object.values(sim.choices).reduce((a, c) => a + c.picked, 0);
      expect(picked).toBeGreaterThan(0);
    }
  });

  it("är deterministisk för samma frö", () => {
    const story = rolled[0]!;
    expect(simulateStory(story, undefined, 5)).toEqual(simulateStory(story, undefined, 5));
  });

  it("utfallet följer regelmotorns förväntan när slagen är många", () => {
    let rolls = 0;
    let success = 0;
    let expected = 0;
    for (const story of STORIES) {
      const sim = simulateStory(story, undefined, 15);
      for (const c of Object.values(sim.choices))
        if (c.expected != null) {
          rolls += c.rolled;
          success += c.success;
          expected += c.expected * c.rolled;
        }
    }
    expect(rolls).toBeGreaterThan(500);
    // Tärningarna i berättelserna kan få hjälp av specialiteter och Vilja, så utfallet får ligga något över.
    expect(Math.abs(success / rolls - expected / rolls)).toBeLessThan(0.08);
  });
});
