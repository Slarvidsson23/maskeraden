import { describe, expect, it } from "vitest";
import { CLAN_START, PREMADE, premadeDraft, validateCreation } from "../src/index.ts";

describe("de fyra färdiga rollpersonerna", () => {
  it("finns för Ventrue, Brujah, Toreador och Nosferatu, och är giltiga utan freebies", () => {
    expect(PREMADE.map((p) => p.clan).sort()).toEqual(["brujah", "nosferatu", "toreador", "ventrue"]);
    for (const p of PREMADE) {
      const r = validateCreation(premadeDraft(p));
      expect(r.issues, p.clan).toEqual([]);
      expect(r.freebies.spent).toBe(0);
    }
  });
  it("har namn och beskrivning som kvinna och som man", () => {
    for (const p of PREMADE)
      for (const g of ["kvinna", "man"] as const) {
        expect(p.name[g].length).toBeGreaterThan(3);
        expect(p.shortDesc[g].length).toBeGreaterThan(10);
      }
  });
  it("varje klan har ett råd, någon som redan känner rollen och något hon vet", () => {
    for (const p of PREMADE) {
      const s = CLAN_START[p.clan]!;
      expect(s.advice.length).toBeGreaterThan(20);
      expect(s.knows.length).toBeGreaterThan(0);
      expect(s.facts.length).toBeGreaterThan(0);
      for (const k of s.knows) expect(Math.abs(k.attitude) <= 2 && Math.abs(k.trust) <= 2).toBe(true);
    }
  });
});
