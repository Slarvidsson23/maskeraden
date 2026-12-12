import { describe, expect, it } from "vitest";
import { latestByPlace, TRACE_LABEL, type PersonTrace } from "./lib/foljder.ts";

const row = (place: string, note: string, at: string, kind: PersonTrace["kind"] = "skada"): PersonTrace => ({
  person: "Hassan",
  place,
  kind,
  note,
  created_at: at,
});

describe("platsens senaste iakttagelse (korrigeringsplanen 12 dec)", () => {
  it("visar den senaste följden per plats", () => {
    const got = latestByPlace([
      row("nattkliniken", "muggen", "2026-12-12T01:00:00Z", "hjalp"),
      row("nattkliniken", "pallen", "2026-12-12T03:00:00Z"),
      row("kaj-4", "trucken", "2026-12-12T02:00:00Z"),
    ]);
    expect(got["nattkliniken"]!.note).toBe("pallen");
    expect(got["kaj-4"]!.note).toBe("trucken");
  });

  it("varje slags följd har ord, inte bara färg", () => {
    for (const label of Object.values(TRACE_LABEL)) expect(label.length).toBeGreaterThan(3);
  });
});
