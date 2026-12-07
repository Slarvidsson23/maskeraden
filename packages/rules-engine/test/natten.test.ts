import { describe, expect, it } from "vitest";
import { nightBudget } from "../src/index.ts";

describe("natten som ork", () => {
  it("är sex timmar för den som varken är hungrig, tom eller mätt", () => {
    expect(nightBudget({ blood: 5, bloodMax: 10, willpower: 3, willpowerPerm: 5 })).toBe(6);
  });
  it("blir kortare av hunger och tom Vilja", () => {
    expect(nightBudget({ blood: 2, bloodMax: 10, willpower: 3, willpowerPerm: 5 })).toBe(5);
    expect(nightBudget({ blood: 1, bloodMax: 10, willpower: 0, willpowerPerm: 5 })).toBe(4);
  });
  it("blir längre för den som är mätt och hel", () => {
    expect(nightBudget({ blood: 9, bloodMax: 10, willpower: 5, willpowerPerm: 5 })).toBe(7);
  });
});
