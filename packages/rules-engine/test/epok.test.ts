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
  ESTATE_LABEL,
  ESTATES,
  extraLanguageSlots,
  languageProblems,
  literacyFor,
  meets,
  MODULE_KEYS,
  moduleOn,
  modulesFor,
  type Story,
  type StoryContext,
  storyAvailable,
  storyEraProblems,
  TRAIT_LABEL,
  TRAIT_V20,
  viewNode,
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
    // Senare ändringar: provspelet 13 december stängde av jakten och hovet i Giovannikrönikans epoker.
    const later = readFileSync(
      new URL("../../../supabase/migrations/20261231260000_giovanni_utan_jakt.sql", import.meta.url),
      "utf8",
    );
    const patch = JSON.parse(later.match(/default_modules \|\| '(\{[^']+\})'/)![1]!) as Record<
      string,
      unknown
    >;
    const patched = (later.match(/slug in \(([^)]+)\)/)![1]!.match(/'([^']+)'/g) ?? []).map((x) =>
      x.slice(1, -1),
    );
    // Del III och del IV lade till 1848 och 1929 i egna migrationer.
    const del3 =
      readFileSync(
        new URL("../../../supabase/migrations/20261231270000_del_iii.sql", import.meta.url),
        "utf8",
      ) +
      readFileSync(
        new URL("../../../supabase/migrations/20261231300000_del_iv.sql", import.meta.url),
        "utf8",
      );
    for (const era of ERA_IDS) {
      const m = (sql + del3).match(new RegExp(`\\('${era}', '[^']+', \\d+,\\s*'(\\{[^']+\\})'\\)`));
      expect(m, era).toBeTruthy();
      const db = { ...JSON.parse(m![1]!), ...(patched.includes(era) ? patch : {}) };
      expect(db).toEqual(ERAS[era].modules);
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

describe("språk, läskunnighet och stånd", () => {
  const ctx = (extra: Partial<StoryContext>): StoryContext =>
    ({ sheet: {}, clan: "", selfControl: 3, flags: {}, ...extra }) as unknown as StoryContext;

  it("villkoret language läser rollens språk", () => {
    const c = { type: "language", lang: "italienska" } as const;
    expect(meets(ctx({ languages: ["ungerska", "italienska"] }), c)).toBe(true);
    expect(meets(ctx({ languages: ["svenska"] }), c)).toBe(false);
    expect(meets(ctx({}), c)).toBe(false);
  });

  it("den som inte vet om sin läskunnighet kan läsa, som i nutid; ståndet kräver ett stånd", () => {
    expect(meets(ctx({}), { type: "literate" })).toBe(true);
    expect(meets(ctx({ literate: false }), { type: "literate" })).toBe(false);
    expect(meets(ctx({ literate: false }), { type: "literate", value: false })).toBe(true);
    expect(meets(ctx({ estate: "adel" }), { type: "estate", estates: ["adel", "prast"] })).toBe(true);
    expect(meets(ctx({ estate: null }), { type: "estate", estates: ["adel"] })).toBe(false);
  });

  it("Språk 1 ger läskunnighet på modersmålet och varje punkt därefter ett språk; i nutid kan alla läsa", () => {
    expect(literacyFor("nutid", 0)).toBe(true);
    expect(literacyFor("1444", 0)).toBe(false);
    expect(literacyFor("1444", 1)).toBe(true);
    expect(extraLanguageSlots("1444", 1)).toBe(0);
    expect(extraLanguageSlots("1444", 3)).toBe(2);
    expect(languageProblems("1444", 3, ["italienska", "latin", "ungerska"])).toEqual([]);
    expect(languageProblems("1444", 1, ["italienska", "latin"])).toHaveLength(1);
    expect(languageProblems("1444", 2, ["latin", "latin"])).toContain("Samma språk två gånger.");
    expect(languageProblems("nutid", 0, ["svenska", "engelska", "tyska"])).toEqual([]);
    expect(languageProblems("1444", 2, [])).toContain("Rollen behöver ett modersmål.");
  });

  it("ett låst val förklarar språkkravet på svenska", () => {
    const s = {
      id: "lapp",
      title: "Lappen",
      entry: "a",
      nodes: {
        a: {
          text: "",
          choices: [
            {
              id: "läs",
              label: "Läs lappen",
              showWhenUnavailable: true,
              requires: [{ type: "language", lang: "italienska" }],
              outcomes: { success: { text: "", next: null } },
            },
          ],
        },
      },
    } as unknown as Story;
    const view = viewNode(
      s,
      "a",
      ctx({ languages: ["svenska"], sheet: { attributes: {}, abilities: {}, disciplines: {} } as never }),
    );
    expect(view?.choices[0]?.locked).toBe("Kräver att du talar italienska.");
  });

  it("ståndets namn finns för alla stånd", () => {
    for (const e of ESTATES) expect(ESTATE_LABEL[e]).toBeTruthy();
  });
});

describe("berättelser hör till sin epok (G3)", () => {
  const base = { sheet: {}, clan: "", selfControl: 3, flags: {} } as unknown as StoryContext;
  const story = (era?: "1444") =>
    ({ id: "s", title: "S", entry: "a", nodes: {}, ...(era ? { era } : {}) }) as unknown as Story;

  it("en berättelse från 1444 erbjuds inte i Vinterhamn, och Vinterhamns inte i Karpaterna", () => {
    expect(storyAvailable(story("1444"), base)).toBe(false);
    expect(storyAvailable(story("1444"), { ...base, era: "1444" })).toBe(true);
    expect(storyAvailable(story(), base)).toBe(true);
    expect(storyAvailable(story(), { ...base, era: "1444" })).toBe(false);
  });
});
