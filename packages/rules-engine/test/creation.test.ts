import { describe, expect, it } from "vitest";
import type { CreationDraft } from "../src/index.ts";
import {
  CONCEPTS,
  DEFAULT_CREATION_RULES,
  playableClans,
  quickstart,
  validateCreation,
} from "../src/index.ts";

describe("snabbstart", () => {
  const clans = playableClans(1).map((c) => c.id);

  it("piloten har fyra klaner", () => {
    expect(clans.sort()).toEqual(["brujah", "nosferatu", "toreador", "ventrue"]);
  });

  for (const concept of CONCEPTS)
    for (const clan of ["brujah", "nosferatu", "toreador", "ventrue"] as const)
      it(`${concept.name} som ${clan} är giltig utan freebies`, () => {
        const r = validateCreation(quickstart(concept.id, clan));
        expect(r.issues).toEqual([]);
        expect(r.freebies.spent).toBe(0);
      });
});

describe("validering vid skapande", () => {
  const base = (): CreationDraft => quickstart("polisen", "ventrue");

  it("härledda värden: Humanity, Vilja, generation och halv blodpool avrundat uppåt", () => {
    const r = validateCreation(base());
    expect(r.derived).toMatchObject({
      generation: 13,
      humanity: 6,
      willpower: 4,
      bloodMax: 10,
      bloodStart: 5,
    });
  });

  it("Background Generation 2 ger generation 11 och 12 blod, start 6", () => {
    const d = base();
    d.backgrounds = { generation: 2, contacts: 3 };
    const r = validateCreation(d);
    expect(r.derived).toMatchObject({ generation: 11, bloodMax: 12, bloodStart: 6 });
    expect(r.valid).toBe(true);
  });

  it("Generation 3 vid start nekas", () => {
    const d = base();
    d.backgrounds = { generation: 3, contacts: 2 };
    expect(validateCreation(d).issues.map((i) => i.field)).toContain("backgrounds.generation");
  });

  it("prioriteterna väljs så att freebies blir så få som möjligt", () => {
    const d = base();
    // Flytta fördelningen: 7 i Mental, 5 i Physical, 3 i Social. Fortfarande 0 freebies.
    d.attributes = {
      strength: 2,
      dexterity: 3,
      stamina: 3,
      charisma: 2,
      manipulation: 2,
      appearance: 2,
      perception: 4,
      intelligence: 3,
      wits: 3,
    };
    const r = validateCreation(d);
    expect(r.freebies.spent).toBe(0);
    expect(r.attributes.mental.budget).toBe(7);
  });

  it("en extra Attribute-punkt kostar 5 freebies", () => {
    const d = base();
    d.attributes.wits += 1;
    const r = validateCreation(d);
    expect(r.freebies.breakdown.attribute).toBe(5);
    expect(r.valid).toBe(true);
  });

  it("en Ability över 3 kostar freebies även om gruppens punkter räcker", () => {
    const d = base();
    const k = Object.keys(d.abilities).find((x) => d.abilities[x] === 3)!;
    d.abilities[k] = 4;
    const r = validateCreation(d);
    expect(r.freebies.breakdown.ability).toBe(2);
  });

  it("för många freebies nekas", () => {
    const d = base();
    d.humanity = 10; // 4 över basen = 8
    d.willpower = 10; // 6 över basen = 6
    d.disciplines = { dominate: 2, presence: 2 }; // 7
    const r = validateCreation(d);
    expect(r.freebies.spent).toBe(21);
    expect(r.issues.map((i) => i.field)).toContain("freebies");
  });

  it("oanvända punkter syns som ett problem", () => {
    const d = base();
    d.disciplines = { dominate: 1 };
    expect(validateCreation(d).issues).toContainEqual({
      field: "disciplines",
      message: "2 punkter kvar att fördela på discipliner.",
    });
  });

  it("Disciplines utanför klanen nekas", () => {
    const d = base();
    d.disciplines = { dominate: 2, celerity: 1 };
    expect(validateCreation(d).issues.map((i) => i.field)).toContain("disciplines.celerity");
  });

  it("Nosferatu har Appearance 0", () => {
    const d = quickstart("journalisten", "nosferatu");
    expect(d.attributes.appearance).toBe(0);
    d.attributes.appearance = 1;
    expect(validateCreation(d).issues.map((i) => i.field)).toContain("attributes.appearance");
  });

  it("klaner utanför piloten nekas", () => {
    const d = base();
    d.clan = "tremere";
    d.disciplines = { auspex: 1, dominate: 1, thaumaturgy: 1 };
    expect(validateCreation(d).issues.map((i) => i.field)).toContain("clan");
  });

  it("Status kan inte köpas vid start", () => {
    const d = base();
    d.backgrounds = { status: 1, contacts: 4 };
    expect(validateCreation(d).issues.map((i) => i.field)).toContain("backgrounds.status");
  });

  it("specialitet kräver 4", () => {
    const d = base();
    d.specialties = { wits: "Snabba repliker" };
    expect(validateCreation(d).issues.map((i) => i.field)).toContain("specialties.wits");
  });
});

describe("Merits och Flaws", () => {
  const base = (): CreationDraft => quickstart("polisen", "ventrue");

  it("en Merit kostar freebies och en Flaw ger fler", () => {
    const d = base();
    d.merits = ["iron_will"];
    d.flaws = ["nightmares", "shy"];
    const r = validateCreation(d);
    expect(r.freebies.available).toBe(17);
    expect(r.freebies.breakdown.merits).toBe(3);
    expect(r.valid).toBe(true);
    expect(r.stRequired).toEqual(["iron_will", "nightmares", "shy"]);
  });

  it("Flaws ger högst 7 freebies", () => {
    const d = base();
    d.flaws = ["hunted", "notoriety", "short_fuse"];
    const r = validateCreation(d);
    expect(r.freebies.available).toBe(22);
    expect(r.issues.map((i) => i.field)).toContain("flaws");
  });

  it("Blush of Health går inte för Nosferatu", () => {
    const d = quickstart("journalisten", "nosferatu");
    d.merits = ["blush_of_health"];
    expect(validateCreation(d).issues.map((i) => i.field)).toContain("merits.blush_of_health");
  });

  it("okända val nekas", () => {
    const d = base();
    d.merits = ["flight"];
    expect(validateCreation(d).valid).toBe(false);
  });
});

describe("säsong II: klanerna som öppnas", () => {
  it("en klan går att välja när krönikan har öppnat den, och inte annars", () => {
    const d = quickstart("polisen", "gangrel");
    const stängd = validateCreation(d, {
      ...DEFAULT_CREATION_RULES,
      openClans: ["brujah", "nosferatu", "toreador", "ventrue"],
    });
    expect(stängd.issues.some((i) => i.field === "clan")).toBe(true);
    const öppen = validateCreation(d, {
      ...DEFAULT_CREATION_RULES,
      openClans: ["brujah", "nosferatu", "toreador", "ventrue", "gangrel"],
    });
    expect(öppen.issues.filter((i) => i.field === "clan")).toEqual([]);
  });
});
