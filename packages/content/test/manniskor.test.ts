import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { CLAN_START, isPresent, npcReply, profileProblems } from "../../rules-engine/src/index.ts";
import { NPCS, PEOPLE, SAMTAL, STORIES } from "../src/index.ts";

const PLACES = ["kaj-4", "sista-skiftet", "stadsmuseet"];
const seed = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");

describe("människorna på platserna", () => {
  it("varje bifigur har svar för det spelaren kan göra, drag och en plats", () => {
    for (const p of PEOPLE) expect(profileProblems(p)).toEqual([]);
  });

  it("varje bifigur finns i registret och i startdatan, med en rollperson att använda förmågor på", () => {
    const slugs = new Set(NPCS.map((n) => n.slug));
    for (const p of PEOPLE) {
      expect(slugs.has(p.slug), p.slug).toBe(true);
      expect(seed).toContain(`'${p.slug}'`);
      for (const r of p.relations) expect(slugs.has(r.npc), `${p.slug} → ${r.npc}`).toBe(true);
    }
    expect(seed).toMatch(/insert into public\.npc_presence/);
  });

  it("någon finns alltid att tala med på Kaj 4, Sista Skiftet och Stadsmuseet", () => {
    for (const place of PLACES)
      for (let h = 0; h < 24; h++)
        expect(
          PEOPLE.some((p) => isPresent(p, place, h)),
          `${place} kl ${h}`,
        ).toBe(true);
  });

  it("varje samtal förs med någon som faktiskt finns på platsen, och ligger i platsens område", () => {
    const areaOf: Record<string, string> = {
      "sista-skiftet": "soderport",
      "kaj-4": "kajerna",
      stadsmuseet: "gamla-stan",
    };
    for (const s of SAMTAL) {
      const c = s.conversation!;
      const p = PEOPLE.find((x) => x.slug === c.npc);
      expect(p, s.id).toBeDefined();
      expect(
        p!.presence.some((x) => x.place === c.place),
        s.id,
      ).toBe(true);
      expect(s.area).toBe(areaOf[c.place]);
      expect(STORIES.map((x) => x.id)).toContain(s.id);
    }
  });

  it("en fråga om ett ämne hon kan något om ger ett riktigt svar och ett minne", () => {
    const bo = PEOPLE.find((p) => p.slug === "bo-vik")!;
    const r = npcReply(
      bo,
      "question",
      { attitude: 0, marks: ["träffat"] },
      {
        said: "Var är ditt passerkort?",
        gameDate: "2026-12-06",
        seed: 1,
      },
    );
    expect(r?.mark).toBe("frågade om kortet");
  });

  it("det hon bara säger till den hon litar på får andra inte höra", () => {
    const bo = PEOPLE.find((p) => p.slug === "bo-vik")!;
    const r = npcReply(
      bo,
      "question",
      { attitude: 0, marks: ["träffat"] },
      {
        said: "Vem var mannen i grå rock?",
        gameDate: "2026-12-06",
        seed: 2,
      },
    );
    expect(r?.text).not.toContain("luktade gammalt");
  });
});

describe("bifigurernas inre", () => {
  it("varje bifigur har vilja, behov, lögn och sår", () => {
    for (const p of PEOPLE) {
      expect(p.inner, p.slug).toBeDefined();
      for (const k of ["want", "need", "lie", "ghost"] as const)
        expect(p.inner![k].length, `${p.slug}.${k}`).toBeGreaterThan(10);
    }
  });
});

describe("bifigurernas vecka", () => {
  it("Ruth, Viktor och Annika har mål, gräns, press och drag som finns i startdatan", async () => {
    const { NPC_WEEKS } = await import("../src/index.ts");
    expect(NPC_WEEKS.map((w) => w.npc).sort()).toEqual(["annika-salo", "ruth", "viktor"]);
    for (const w of NPC_WEEKS) {
      expect(NPCS.some((n) => n.slug === w.npc)).toBe(true);
      expect(w.goal && w.limit && w.pressure).toBeTruthy();
      for (const m of w.moves) {
        expect(seed).toContain(`'${m.key}')`);
        expect(seed).toContain(`'${w.npc}', ${m.quietNights}, '${m.key}'`);
      }
    }
  });
});

describe("fjärde omtestet: gamla kontakter minns rollen", () => {
  it("varje bifigur som kände rollen innan, och har repliker, hälsar som en gammal bekant", () => {
    for (const start of Object.values(CLAN_START))
      for (const k of start.knows) {
        const profile = PEOPLE.find((x) => x.slug === k.npc);
        if (profile) expect(profile.replies.known?.length ?? 0, k.npc).toBeGreaterThan(0);
      }
  });
});
