import { describe, expect, it } from "vitest";
import { untilNextNight, untilNextNightText } from "./lib/natten.ts";

describe("nattens klocka", () => {
  it("nästa natt börjar kl. 06.00 svensk tid", () => {
    // 10.09 svensk vintertid är 09.09 UTC.
    expect(untilNextNight(new Date("2026-12-06T09:09:00Z"))).toEqual({ hours: 19, minutes: 51 });
    // 05.30 svensk tid: en halvtimme kvar.
    expect(untilNextNight(new Date("2026-12-06T04:30:00Z"))).toEqual({ hours: 0, minutes: 30 });
    // Precis 06.00: en hel natt kvar.
    expect(untilNextNight(new Date("2026-12-06T05:00:00Z"))).toEqual({ hours: 24, minutes: 0 });
  });

  it("i ord", () => {
    expect(untilNextNightText(new Date("2026-12-06T09:09:00Z"))).toBe("om 19 timmar och 51 minuter");
    expect(untilNextNightText(new Date("2026-12-06T04:30:00Z"))).toBe("om 30 minuter");
  });
});
