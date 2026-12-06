import { describe, expect, it } from "vitest";
import {
  BONDS,
  CLAN_LORE,
  clanStep,
  FACTIONS,
  factionLevel,
  bondLevel,
  NPCS,
  STORIES,
} from "../src/index.ts";

/** Alla kunskapsnycklar som någon berättelse kan ge. */
function knowledgeKeys(): Set<string> {
  const keys = new Set<string>();
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (o.type === "knowledge" && typeof o.key === "string") keys.add(o.key);
      Object.values(o).forEach(walk);
    }
  };
  walk(STORIES);
  return keys;
}

describe("grupperingarna", () => {
  const npcs = new Set(NPCS.map((n) => n.slug));
  const keys = knowledgeKeys();

  it("har bara bifigurer som finns", () => {
    for (const f of FACTIONS) for (const m of f.members) expect(npcs, `${f.slug}: ${m}`).toContain(m);
    for (const b of BONDS) {
      expect(npcs).toContain(b.from);
      expect(npcs).toContain(b.to);
    }
  });

  it("går att låsa upp: varje nyckel ges av någon berättelse", () => {
    for (const f of FACTIONS)
      for (const k of [...f.hints, ...f.truthKeys]) expect(keys, `${f.slug}: ${k}`).toContain(k);
    for (const b of BONDS) for (const k of b.truthKeys) expect(keys, `${b.from}→${b.to}: ${k}`).toContain(k);
  });

  it("visar inget för den som inte har mött någon, och sanningen bara för den som vet säkert", () => {
    const hovet = FACTIONS.find((f) => f.slug === "hovet")!;
    expect(factionLevel(hovet, new Set(), new Map())).toBe(0);
    expect(factionLevel(hovet, new Set(["ruth"]), new Map())).toBe(1);
    expect(factionLevel(hovet, new Set(["ruth", "carl-holm"]), new Map())).toBe(2);
    expect(factionLevel(hovet, new Set(["ruth"]), new Map([["faktion.hovet", "hörsägen"]]))).toBe(2);
    expect(factionLevel(hovet, new Set(["ruth"]), new Map([["faktion.hovet", "säker"]]))).toBe(3);
  });

  it("visar ett band först när båda är mötta", () => {
    const b = BONDS.find((x) => x.from === "ruth" && x.to === "annika-salo")!;
    expect(bondLevel(b, new Set(["ruth"]), new Map())).toBe(0);
    expect(bondLevel(b, new Set(["ruth", "annika-salo"]), new Map())).toBe(1);
    expect(
      bondLevel(b, new Set(["ruth", "annika-salo"]), new Map([["hovet.ruth-och-annika", "säker"]])),
    ).toBe(2);
  });
});

describe("klanerna", () => {
  const brujah = CLAN_LORE.find((c) => c.slug === "brujah")!;
  const tremere = CLAN_LORE.find((c) => c.slug === "tremere")!;
  it("den egna klanen helt, pilotklanerna från början, de andra när man har mött dem", () => {
    expect(clanStep(brujah, "brujah", 0, false)).toBe(3);
    expect(clanStep(brujah, "ventrue", 0, false)).toBe(1);
    expect(clanStep(brujah, "ventrue", 2, false)).toBe(2);
    expect(clanStep(tremere, "ventrue", 0, false)).toBe(0);
    expect(clanStep(tremere, "ventrue", 1, false)).toBe(1);
  });
  it("har tre steg för varje klan", () => {
    for (const c of CLAN_LORE) expect(c.steps.every((s) => s.length > 80)).toBe(true);
  });
});
