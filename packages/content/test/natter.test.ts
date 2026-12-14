/**
 * Nätterna i staden (en modigare krönika, 14 december). Mellan huvudscenerna ligger fönster med färre nätter än
 * det finns scener. Varje sidoscen tar en natt när den tar slut, erbjuds bara en gång och bara medan fönstret är
 * öppet. Huvudscenen finns kvar hela tiden.
 */
import { describe, expect, it } from "vitest";
import {
  choose,
  isDenied,
  type Sheet,
  type Story,
  type StoryContext,
  storyAvailable,
  validateStory,
  viewNode,
} from "../../rules-engine/src/index.ts";
import { NIGHT_WINDOWS, nightsUsed, rumorWord } from "../src/giovanni/natter.ts";
import { KARPATERNA_NATTER } from "../src/giovanni/karpaterna-natter.ts";
import { VALET } from "../src/giovanni/valet.ts";
import { STORIES } from "../src/index.ts";

const sheet = (): Sheet =>
  ({
    kind: "vampire",
    attributes: {
      strength: 3,
      dexterity: 3,
      stamina: 2,
      charisma: 3,
      manipulation: 3,
      appearance: 2,
      perception: 3,
      intelligence: 2,
      wits: 3,
    },
    abilities: { stealth: 2, empathy: 2, alertness: 2, brawl: 2, subterfuge: 2 },
    disciplines: { dominate: 3 },
    virtues: { conscience: 3, self_control: 3, courage: 3 },
    willpowerPerm: 4,
    willpowerCur: 4,
    bloodCur: 7,
    humanity: 7,
  }) as Sheet;

const ctxWith = (flags: Record<string, boolean>, legacy: string[] = []): StoryContext => ({
  sheet: sheet(),
  clan: "ventrue",
  selfControl: 3,
  flags,
  legacy,
  era: "1444",
});

/** Spelar en scen med första tillgängliga val i varje nod, och samlar flaggorna. */
function playFirst(story: Story, ctx: StoryContext) {
  let node = story.entry;
  const flags = { ...ctx.flags };
  for (let i = 0; i < 20 && node !== "END"; i++) {
    const view = viewNode(story, node, { ...ctx, flags })!;
    const pick = view.choices.find((c) => c.available)!;
    const r = choose(story, node, pick.id, { ...ctx, flags }, { d10: () => 8 });
    if (isDenied(r)) throw new Error(`${story.id}/${node}: ${r.reason}`);
    for (const e of r.effects) if (e.type === "flag") flags[e.key] = e.value;
    node = r.next;
  }
  return { ended: node === "END", flags };
}

/** Alla nätter i krönikan, i alla delar. */
const NIGHTS = STORIES.filter((s) => s.night);

const veckan = { "karpaterna.akt2-borgen": true, "karpaterna.akt2-klostret": true };

describe("nätterna i staden", () => {
  it("varje natt hänger ihop och hör till ett fönster", () => {
    expect(NIGHTS.length).toBeGreaterThanOrEqual(KARPATERNA_NATTER.length);
    for (const s of NIGHTS) {
      expect(validateStory(s), s.id).toEqual([]);
      expect(s.night && NIGHT_WINDOWS[s.night], s.id).toBeTruthy();
      expect(s.locked, s.id).toBeFalsy();
      expect(
        STORIES.some((x) => x.id === s.id),
        s.id,
      ).toBe(true);
    }
  });

  it("varje slut tar en natt i sitt fönster", () => {
    for (const s of NIGHTS) {
      const w = NIGHT_WINDOWS[s.night!]!;
      for (const n of Object.values(s.nodes))
        for (const c of n.choices)
          for (const o of Object.values(c.outcomes))
            if (o?.next === "END")
              expect(
                (o.effects ?? []).some((e) => e.type === "flag" && e.key === `${w.prefix}${s.id}`),
                `${s.id}/${n.id}/${c.id}`,
              ).toBe(true);
    }
  });

  it("veckans nätter erbjuds bara medan veckan pågår", () => {
    const hemma = KARPATERNA_NATTER.find((s) => s.id === "hemma")!;
    expect(storyAvailable(hemma, ctxWith({ "karpaterna.akt2-borgen": true }))).toBe(false);
    expect(storyAvailable(hemma, ctxWith(veckan))).toBe(true);
    expect(storyAvailable(hemma, ctxWith({ ...veckan, "karpaterna.del1-slut": true }))).toBe(false);
  });

  it("nätterna tar slut, men huvudscenen finns kvar", () => {
    const w = NIGHT_WINDOWS.veckan!;
    const used = Object.fromEntries(
      ["a", "b", "c", "d"].slice(0, w.nights).map((k) => [`${w.prefix}${k}`, true]),
    );
    const flags = { ...veckan, ...used };
    expect(nightsUsed(w, flags)).toBe(w.nights);
    const open = KARPATERNA_NATTER.filter((s) => s.night === "veckan" && storyAvailable(s, ctxWith(flags)));
    expect(open).toEqual([]);
    expect(storyAvailable(VALET, ctxWith(flags))).toBe(true);
  });

  it("en spelad natt erbjuds inte igen, och räknas", () => {
    const durga = KARPATERNA_NATTER.find((s) => s.id === "durgas-lager")!;
    const { ended, flags } = playFirst(durga, ctxWith(veckan));
    expect(ended).toBe(true);
    expect(nightsUsed(NIGHT_WINDOWS.veckan!, flags)).toBe(1);
    expect(storyAvailable(durga, ctxWith(flags))).toBe(false);
  });

  it("dominikanerna kommer först när det har viskats om rollen två gånger", () => {
    const ink = KARPATERNA_NATTER.find((s) => s.id === "inkvisitionen")!;
    expect(storyAvailable(ink, ctxWith(veckan))).toBe(false);
    const viskat = { ...veckan, "karpaterna.rykte.anca": true, "karpaterna.rykte.lothar": true };
    expect(storyAvailable(ink, ctxWith(viskat))).toBe(true);
    expect(rumorWord(NIGHT_WINDOWS.veckan!, viskat)).toBe("Det viskas om dig.");
  });

  it("Paul finns i stallet bara för den som höll löftet till honom", () => {
    const paul = KARPATERNA_NATTER.find((s) => s.id === "paul-i-roda-lammet")!;
    expect(storyAvailable(paul, ctxWith(veckan))).toBe(false);
    expect(storyAvailable(paul, ctxWith(veckan, ["giovanni-1:holl-loftet-till-paul"]))).toBe(true);
  });

  it("den som vet vad duvan är kan vända den i Maelströmmen", () => {
    const utan = viewNode(VALET, "maelstrommen", ctxWith(veckan))!;
    expect(utan.choices.find((c) => c.id === "duvan")).toBeUndefined();
    const med = viewNode(VALET, "maelstrommen", ctxWith(veckan, ["giovanni-1:visste-om-duvan"]))!;
    expect(med.choices.find((c) => c.id === "duvan")?.available).toBe(true);
  });
});
