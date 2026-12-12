import { describe, expect, it } from "vitest";
import { firstSceneDone } from "./lib/city.ts";

describe("ambitionen frågas efter första avslutade scenen (genomspelningarna 12 dec)", () => {
  it("inte medan listan laddas", () => {
    expect(firstSceneDone(null)).toBe(false);
  });
  it("inte innan någon scen är gjord", () => {
    expect(firstSceneDone([{ status: "open" }, { status: "active" }])).toBe(false);
  });
  it("efter klanens egen början, också när Nadja står kvar öppen", () => {
    expect(firstSceneDone([{ status: "open" }, { status: "resting" }])).toBe(true);
  });
});
