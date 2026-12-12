import { describe, expect, it } from "vitest";
import {
  CLANS,
  S0_CLANS,
  S0_START_CLANS,
  DEFAULT_CREATION_RULES,
  s0Character,
  s0Run,
  validateCreation,
  validateSeasonZero,
  type ClanId,
} from "../../rules-engine/src/index.ts";
import { SEASON_ZERO } from "../src/sasong-noll.ts";

/** En liten, stabil slump för att gå många vägar genom säsongen. */
function walk(seed: number, clans?: readonly ClanId[]): string[] {
  let x = Math.imul(seed, 2654435761) >>> 0;
  const next = () => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return x >>> 8;
  };
  const choices: string[] = [];
  for (let i = 0; i < 40; i++) {
    const r = s0Run(SEASON_ZERO, choices, { name: "Isak", tieName: "Liv", clans });
    if (r.done || !r.scene) break;
    const opts = r.scene.choices;
    choices.push(opts[next() % opts.length]!.id);
  }
  return choices;
}

describe("Säsong noll", () => {
  it("säsongen håller: alla scener finns och varje skapare finns", () => {
    expect(validateSeasonZero(SEASON_ZERO)).toEqual([]);
  });

  it("varje väg slutar i Vinterhamn med en giltig rollperson, för 600 slumpvisa vägar", () => {
    const seen = new Set<ClanId>();
    for (let i = 0; i < 600; i++) {
      const choices = walk(i + 1);
      const r = s0Run(SEASON_ZERO, choices);
      expect(r.error, `väg ${i}: ${choices.join(" ")}`).toBeUndefined();
      expect(r.done, `väg ${i}`).toBe(true);
      const c = s0Character(SEASON_ZERO, r.state, { tieName: "Liv" });
      const report = validateCreation(c.draft);
      expect(report.valid, `väg ${i}: ${report.issues.map((x) => x.message).join(" ")}`).toBe(true);
      expect(c.reason).not.toBeNull();
      expect(c.convictions.length).toBeGreaterThanOrEqual(2);
      seen.add(c.draft.clan);
    }
    expect([...seen].sort()).toEqual([...S0_START_CLANS].sort());
  });

  it("när säsong II har öppnat klanerna nås alla sju skapare, och varje roll är giltig", () => {
    const seen = new Set<ClanId>();
    for (let i = 0; i < 1200; i++) {
      const choices = walk(i + 7, S0_CLANS);
      const r = s0Run(SEASON_ZERO, choices, { clans: S0_CLANS });
      expect(r.done, `väg ${i}`).toBe(true);
      const c = s0Character(SEASON_ZERO, r.state, { tieName: "Liv", clans: S0_CLANS });
      const report = validateCreation(c.draft, { ...DEFAULT_CREATION_RULES, openClans: S0_CLANS });
      expect(report.valid, `väg ${i}: ${report.issues.map((x) => x.message).join(" ")}`).toBe(true);
      seen.add(c.draft.clan);
    }
    expect([...seen].sort()).toEqual([...S0_CLANS].sort());
  });

  it("valen som människa avgör skaparen: den som ställer sig i trappan får en Brujah", () => {
    const r = s0Run(SEASON_ZERO, ["kranen", "syster", "stalla", "inte-de-svaga", "fortfarande-jag"]);
    expect(r.state.sire).toBe("brujah");
    expect(r.scene?.text).toContain("Edvin");
  });

  it("varje skapare har val i varje scen", () => {
    const starts: Record<ClanId, string[]> = {
      brujah: ["kranen", "syster", "stalla", "inte-de-svaga", "fortfarande-jag"],
      ventrue: ["huset", "syster", "losa", "halla-ord", "fortfarande-jag"],
      nosferatu: ["jouren", "syster", "ta-reda", "staden-ar-min", "fortfarande-jag"],
      toreador: ["museet", "syster", "stanna", "ingen-ska-do", "fortfarande-jag"],
    } as Record<ClanId, string[]>;
    for (const clan of S0_START_CLANS) {
      let choices = starts[clan]!;
      for (let i = 0; i < 20; i++) {
        const r = s0Run(SEASON_ZERO, choices, { tieName: "Liv" });
        expect(r.state.sire).toBe(clan);
        if (r.done) break;
        expect(r.scene!.choices.length, `${clan} i ${r.scene!.id}`).toBeGreaterThan(0);
        choices = [...choices, r.scene!.choices[0]!.id];
      }
    }
  });

  it("rollformuläret följer valen: disciplin, dygd, natur och band", () => {
    const choices = [
      "jouren",
      "syster",
      "stanna",
      "aldrig-mot-bandet",
      "ingen-ska-do",
      "tala",
      "vack",
      "be",
      "pasen",
      "vaka",
      "auspex",
      "kontakterna",
      "skickad",
    ];
    const r = s0Run(SEASON_ZERO, choices, { tieName: "Liv" });
    expect(r.done).toBe(true);
    const c = s0Character(SEASON_ZERO, r.state, { tieName: "Liv" });
    expect(c.draft.clan).toBe("toreador");
    expect(c.draft.disciplines.auspex).toBe(2);
    expect(c.draft.virtues.conscience).toBe(4);
    expect(c.draft.nature).toBe("Caregiver");
    expect(c.tie).toEqual({ relation: "syster", state: "oroligt" });
    expect(c.ambition).toBe("skydda");
    expect(c.sire.name).toBe("Rafael Sand");
    expect(c.reason?.text).toContain("Rafael Sand");
    expect(c.memories.find((m) => m.key === "s0.forvandlingen")?.title).toBe("Livs namn");
    expect(
      Object.keys(c.draft.disciplines).every((d) => CLANS.toreador.disciplines.includes(d as never)),
    ).toBe(true);
  });

  it("ett val som inte finns i scenen stoppar uppspelningen", () => {
    const r = s0Run(SEASON_ZERO, ["kranen", "hittepå"]);
    expect(r.error?.at).toBe(1);
    expect(r.done).toBe(false);
  });

  it("samma val ger samma roll", () => {
    const a = s0Run(SEASON_ZERO, walk(7));
    const b = s0Run(SEASON_ZERO, walk(7));
    expect(s0Character(SEASON_ZERO, a.state)).toEqual(s0Character(SEASON_ZERO, b.state));
  });
});
