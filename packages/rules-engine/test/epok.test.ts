import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ABILITY_GROUPS,
  abilityInEra,
  abilityName,
  ERA_IDS,
  ERAS,
  eraAbilities,
  eraOf,
  MODULE_KEYS,
  moduleOn,
  modulesFor,
  type Story,
  storyEraProblems,
  TRAIT_LABEL,
  TRAIT_V20,
} from "../src/index.ts";

describe("epoker", () => {
  it("Vinterhamn (nutid) har exakt de förmågor rollformuläret alltid haft, och alla moduler på", () => {
    expect(ERAS.nutid.abilities).toEqual(ABILITY_GROUPS);
    for (const key of MODULE_KEYS) expect(moduleOn(ERAS.nutid.modules, key)).toBe(true);
  });

  it("1444 har ridning, bågskytte, teologi och språk men inte körning, skjutvapen, datorer eller teknik", () => {
    for (const k of ["ride", "archery", "theology", "linguistics"])
      expect(abilityInEra(k, "1444")).toBe(true);
    for (const k of ["drive", "firearms", "computer", "technology"])
      expect(abilityInEra(k, "1444")).toBe(false);
  });

  it("1666 har skjutvapen och körning igen, men fortfarande inga datorer", () => {
    expect(abilityInEra("firearms", "1666")).toBe(true);
    expect(abilityInEra("drive", "1666")).toBe(true);
    expect(abilityInEra("computer", "1666")).toBe(false);
  });

  it("varje epok har minst tio förmågor per grupp utan dubbletter, och alla har namn på svenska och i V20", () => {
    for (const era of ERA_IDS) {
      for (const list of Object.values(ERAS[era].abilities)) expect(list.length).toBeGreaterThanOrEqual(10);
      const all = eraAbilities(era);
      expect(new Set(all).size).toBe(all.length);
      for (const k of all) {
        expect(TRAIT_LABEL[k], k).toBeTruthy();
        expect(TRAIT_V20[k], k).toBeTruthy();
      }
    }
    expect(abilityName("ride", "1444")).toBe("Ridning");
  });

  it("en okänd epok blir nutid, så att gamla krönikor fungerar som förut", () => {
    expect(eraOf(null).id).toBe("nutid");
    expect(eraOf("1999").id).toBe("nutid");
    expect(eraOf("1444").id).toBe("1444");
  });

  it("krönikans profil ändrar epokens moduler, men värden av fel typ och okända nycklar ignoreras", () => {
    expect(modulesFor("1444", { phone: true }).phone).toBe(true);
    expect(modulesFor("1444", { phone: "ja", businesses: 1, okänd: true })).toEqual(ERAS["1444"].modules);
    expect(modulesFor("nutid", { news: false }).news).toBe(false);
    expect(modulesFor("nutid", null)).toEqual(ERAS.nutid.modules);
  });

  it("databasens epoker har samma moduler som regelmotorn (migrationen epoker_och_mallar)", () => {
    const sql = readFileSync(
      new URL("../../../supabase/migrations/20261231170000_epoker_och_mallar.sql", import.meta.url),
      "utf8",
    );
    for (const era of ERA_IDS) {
      const m = sql.match(new RegExp(`\\('${era}', '[^']+', \\d+,\\s*'(\\{[^']+\\})'\\)`));
      expect(m, era).toBeTruthy();
      expect(JSON.parse(m![1]!)).toEqual(ERAS[era].modules);
    }
  });
});

describe("berättelser per epok", () => {
  const story = (pool: string[], requires?: unknown): Story =>
    ({
      id: "prov",
      title: "Prov",
      entry: "a",
      requires: [],
      nodes: {
        a: {
          text: "",
          choices: [
            {
              id: "slå",
              label: "Slå",
              roll: { pool, difficulty: 6 },
              ...(requires ? { requires } : {}),
            },
          ],
        },
      },
    }) as unknown as Story;

  it("en berättelse i 1444 som slår Datorer ger ett problem, men inte i nutid", () => {
    const s = story(["attributes.intelligence", "abilities.computer"]);
    expect(storyEraProblems(s, "nutid")).toEqual([]);
    const problems = storyEraProblems(s, "1444");
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("Datorer");
    expect(problems[0]).toContain("prov/a/slå");
  });

  it("villkor på förmågor kontrolleras också, och egenskaper och discipliner är desamma i alla epoker", () => {
    const s = story(
      ["attributes.dexterity", "disciplines.celerity"],
      [{ type: "trait", ref: "abilities.firearms", min: 2 }],
    );
    expect(storyEraProblems(s, "1444")).toHaveLength(1);
    expect(storyEraProblems(s, "1666")).toEqual([]);
  });
});
