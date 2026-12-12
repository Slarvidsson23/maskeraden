import { describe, expect, it } from "vitest";
import { PREMADE } from "@maskeraden/rules-engine";
import { timeFor } from "./views/DinTid.tsx";

describe("din tid (Perspektiv och vampyrålder, 12 dec)", () => {
  it("varje färdig roll har förvandlingen skild från livet i staden", () => {
    for (const p of PREMADE) {
      expect(p.time.embraced.length).toBeGreaterThan(20);
      expect(p.time.city).not.toBe(p.time.embraced);
    }
  });

  it("den färdiga rollen känns igen på begreppet eller namnet, en egen roll har ingen tid i förväg", () => {
    expect(timeFor("brujah", "hamnarbetaren")).not.toBeNull();
    expect(timeFor("nosferatu", null, "Isak Saar")).not.toBeNull();
    expect(timeFor("nosferatu", "egen", "Någon Annan")).toBeNull();
  });
});
