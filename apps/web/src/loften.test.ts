import { describe, expect, it } from "vitest";
import { dueTonight, promiseStatus } from "./views/Manniskan.tsx";

describe("löftet från ord till följd (korrigeringsplanen 12 dec)", () => {
  it("läget kommer från servern, och ett äldre svar läses som väntande eller hållet", () => {
    expect(promiseStatus({ kept: false, status: "omforhandlat" })).toBe("omforhandlat");
    expect(promiseStatus({ kept: false, status: "brutet" })).toBe("brutet");
    expect(promiseStatus({ kept: true })).toBe("hallet");
    expect(promiseStatus({ kept: false })).toBe("vantar");
  });

  it("ett löfte som förfaller inom ett dygn förfaller i natt", () => {
    const now = new Date("2026-12-12T20:00:00Z");
    expect(dueTonight("2026-12-13T05:00:00Z", now)).toBe(true);
    expect(dueTonight("2026-12-14T05:00:00Z", now)).toBe(false);
    expect(dueTonight("2026-12-12T05:00:00Z", now)).toBe(false);
  });
});
