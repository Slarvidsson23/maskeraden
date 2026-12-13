import { calibrate } from "@maskeraden/rules-engine";
import { describe, expect, it } from "vitest";
import { KARPATERNA_OPEN_CLANS, KARPATERNA_PROLOGUE } from "../src/index.ts";

describe("förberättelsens klanförslag (feedbacken 13 december)", () => {
  it("varje öppen klan föreslås av minst fyra av de 256 svarskombinationerna", () => {
    const count: Record<string, number> = {};
    const [a, b, c, d] = KARPATERNA_PROLOGUE.map((q) => q.options.map((o) => o.id));
    for (const x of a!)
      for (const y of b!)
        for (const z of c!)
          for (const w of d!) {
            const r = calibrate(KARPATERNA_PROLOGUE, [x, y, z, w], KARPATERNA_OPEN_CLANS);
            count[r.clan!] = (count[r.clan!] ?? 0) + 1;
          }
    for (const k of KARPATERNA_OPEN_CLANS)
      expect(count[k] ?? 0, `${k}: ${JSON.stringify(count)}`).toBeGreaterThanOrEqual(4);
  });
});
