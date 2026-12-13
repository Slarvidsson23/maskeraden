/**
 * Mellanspelen och början av del II (G8). Varje svar ska ge arvsnycklar som databasen tar emot, språk som
 * rollformuläret tar emot och punkter som finns i 1666. Grundarnas mottagande har tre lägen efter arvet.
 */
import { describe, expect, it } from "vitest";
import {
  applyInterlude,
  grantPoints,
  checkInterludeAnswers,
  interludeOptions,
  questionAsked,
  nodeText,
  type SheetPoints,
  type StoryContext,
} from "../../rules-engine/src/index.ts";
import {
  DEL_I_TILL_II,
  EUROPA_OPEN_CLANS,
  EUROPA_CLAN_HINT,
  NY_I_DEL_II,
} from "../src/giovanni/mellanspel.ts";
import { KALLELSEN } from "../src/giovanni/rom.ts";
import { SPARET } from "../src/giovanni/spaaret.ts";
import { KLOSTRET } from "../src/giovanni/klostret.ts";
import { VAGEN_TILL_KLOSTRET } from "../src/giovanni/basel.ts";
import { OVERFARTEN } from "../src/giovanni/overfarten.ts";
import { LONDON } from "../src/giovanni/london.ts";
import { BRANDEN } from "../src/giovanni/branden.ts";

const sheet = (): SheetPoints => ({
  attributes: {
    strength: 2,
    dexterity: 2,
    stamina: 2,
    charisma: 2,
    manipulation: 2,
    appearance: 2,
    perception: 2,
    intelligence: 2,
    wits: 2,
  },
  abilities: {},
  disciplines: {},
  backgrounds: {},
  virtues: { conscience: 2, self_control: 2, courage: 2 },
  humanity: 5,
  willpower: 3,
});

describe("mellanspelen", () => {
  for (const i of [DEL_I_TILL_II, NY_I_DEL_II])
    it(`${i.id}: nycklar, språk och punkter håller`, () => {
      for (const q of i.questions) {
        expect(q.options.length).toBeGreaterThan(1);
        for (const o of q.options) {
          for (const k of o.legacy ?? []) expect(k).toMatch(/^giovanni-2:[a-z0-9][a-z0-9.:-]{0,79}$/);
          for (const l of o.languages ?? []) expect(l).toMatch(/^[a-z]{2,24}$/);
          const before = sheet();
          const after = grantPoints(before, o.grants ?? [], {
            freebies: 0,
            moveLimit: 0,
            era: "1666",
            clan: "brujah",
          });
          // Varje punkt ett svar ger ska faktiskt hamna på formuläret.
          const sum = (s: SheetPoints) =>
            [s.attributes, s.abilities, s.virtues].flatMap(Object.values).reduce((a, b) => a + b, 0) +
            s.willpower;
          expect(sum(after) - sum(before), `${q.id}/${o.id}`).toBe(
            (o.grants ?? []).reduce((a, g) => a + g.dots, 0),
          );
        }
      }
    });

  it("frågan om svepningen ställs bara till den som fick den (provspelet 13 december)", () => {
    const q = DEL_I_TILL_II.questions.find((x) => x.id === "svepningen")!;
    expect(questionAsked(q, [])).toBe(false);
    expect(questionAsked(q, ["giovanni-1:svepningen"])).toBe(true);
    expect(checkInterludeAnswers(DEL_I_TILL_II, { var: "italien", vem: "ingen", vad: "vapen" }, []).ok).toBe(
      true,
    );
  });

  it("varje fråga har ett svar för den som saknar arv och för den som har det", () => {
    for (const q of DEL_I_TILL_II.questions) {
      if (questionAsked(q, [])) expect(interludeOptions(q, []).length, q.id).toBeGreaterThan(0);
      expect(
        interludeOptions(q, ["giovanni-1:svepningen", "giovanni-1:sag-marianna"]).length,
        q.id,
      ).toBeGreaterThan(0);
    }
  });

  it("trettio fripoäng räcker till en disciplinpunkt och lite till, men inte till allt", () => {
    const r = applyInterlude(sheet(), [{ kind: "discipline", key: "potence", dots: 4 }], [], {
      freebies: DEL_I_TILL_II.freebies,
      moveLimit: DEL_I_TILL_II.moveLimit,
      era: "1666",
      clan: "brujah",
    });
    expect(r.spent).toBe(28);
    expect(r.ok).toBe(true);
  });

  it("alla tretton klaner går att välja i del II, med en mening var", () => {
    expect(EUROPA_OPEN_CLANS).toHaveLength(13);
    for (const c of EUROPA_OPEN_CLANS) expect(EUROPA_CLAN_HINT[c]).toBeTruthy();
  });
});

describe("Kallelsen", () => {
  const ctx = (legacy: string[]): StoryContext => ({
    sheet: {
      kind: "vampire",
      attributes: sheet().attributes as never,
      abilities: {},
      disciplines: {},
      willpowerPerm: 4,
      willpowerCur: 4,
      bloodCur: 8,
      humanity: 7,
    },
    clan: "brujah",
    selfControl: 3,
    flags: {},
    legacy,
  });
  const node = KALLELSEN.nodes.gravkammaren!;

  it("Grundarna tar emot gamla allierade, gamla fiender och nya bönder olika", () => {
    const ny = nodeText(node, ctx([]));
    const allierad = nodeText(node, ctx(["giovanni-1:sida:grundarna"]));
    const fiende = nodeText(node, ctx(["giovanni-1:sida:konspiratorerna"]));
    expect(new Set([ny, allierad, fiende]).size).toBe(3);
    expect(fiende).toMatch(/Frankrike/);
    expect(allierad).toMatch(/Fanchon reser sig/);
  });

  it("slutar med att uppdraget ges och låset släpps", () => {
    const end = KALLELSEN.nodes.camilla!.choices[0]!.outcomes.auto!.effects!;
    expect(end).toContainEqual({ type: "release" });
    expect(end).toContainEqual({ type: "flag", key: "europa.kallelsen", value: true });
  });
});

describe("Spåret i Rom", () => {
  it("navet har alltid en väg ut, och avresan slutar akt I i Basel", () => {
    const hub = SPARET.nodes.staden!;
    expect(hub.choices.some((c) => !c.requires?.length)).toBe(true);
    const lamna = hub.choices.find((c) => c.id === "lamna")!;
    expect(lamna.requires).toEqual([
      { type: "flag", key: "europa.spar-basel" },
      { type: "flag", key: "europa.spar-mal" },
    ]);
    for (const c of SPARET.nodes.avresan!.choices) {
      const fx = c.outcomes.auto!.effects!;
      expect(fx).toContainEqual(expect.objectContaining({ type: "move", place: "basel" }));
      expect(fx).toContainEqual({ type: "release" });
    }
  });

  it("varje plats rollen kan besöka går att besöka en gång", () => {
    for (const c of SPARET.nodes.staden!.choices.filter((x) => !["lamna", "grundarna"].includes(x.id)))
      expect(
        (c.requires ?? []).some(
          (r) => r.type === "flag" && r.key.startsWith("europa.r-") && r.value === false,
        ),
        c.id,
      ).toBe(true);
  });
});

describe("Svarta klostret", () => {
  it("varje klan prövas av sin äldste, och de utan en egen av Lord Alexandre", () => {
    const node = KLOSTRET.nodes.provningen!;
    expect(node.exclusive).toBe(true);
    const last = node.choices.at(-1)!;
    expect(last.id).toBe("alexandre");
    expect(last.requires ?? []).toEqual([]);
    const byClan = (clan: string) =>
      node.choices.find((c) =>
        (c.requires ?? []).every((r) => r.type === "clan" && (r.clans as readonly string[]).includes(clan)),
      )!.id;
    expect(byClan("ventrue")).toBe("frazier");
    expect(byClan("lasombra")).toBe("alexandre");
    expect(byClan("giovanni")).toBe("vadislava");
    for (const c of EUROPA_OPEN_CLANS) expect(byClan(c), c).toBeTruthy();
  });

  it("vägen till London öppnas av namnet Mallotte, och det namnet går alltid att få", () => {
    const hub = KLOSTRET.nodes.veckan!;
    expect(hub.choices.find((c) => c.id === "london")!.requires).toEqual([
      { type: "flag", key: "europa.mallotte" },
    ]);
    const fraga = hub.choices.find((c) => c.id === "fraga")!;
    expect(fraga.requires ?? []).toEqual([]);
    expect(fraga.outcomes.auto!.effects).toContainEqual({
      type: "flag",
      key: "europa.mallotte",
      value: true,
    });
  });

  it("Basel leder alltid upp till klostret", () => {
    for (const c of VAGEN_TILL_KLOSTRET.nodes.ankomsten!.choices)
      expect(c.outcomes.auto!.effects).toContainEqual(
        expect.objectContaining({ type: "move", place: "svarta-klostret" }),
      );
  });
});

describe("Gnistan", () => {
  it("överfarten slutar i London, på Rosewood", () => {
    const fx = OVERFARTEN.nodes.londonvagen!.choices[0]!.outcomes.auto!.effects!;
    expect(fx).toContainEqual(expect.objectContaining({ type: "move", place: "rosewood" }));
    expect(fx).toContainEqual({ type: "release" });
  });

  it("London har alltid en väg till finalen", () => {
    const vidare = LONDON.nodes.staden!.choices.find((c) => c.id === "vidare")!;
    expect(vidare.requires ?? []).toEqual([]);
    expect(vidare.outcomes.auto!.effects).toContainEqual({
      type: "flag",
      key: "europa.akt3-finalen",
      value: true,
    });
  });

  it("elden kommer ändå: den som släcker Mallottes hus ser branden börja på Pudding Lane", () => {
    for (const c of BRANDEN.nodes.elden!.choices) {
      const outs = Object.values(c.outcomes).filter(Boolean);
      for (const o of outs) expect(["pudding-lane", "branden"]).toContain(o!.next);
    }
    expect(BRANDEN.nodes["pudding-lane"]!.choices[0]!.outcomes.auto!.next).toBe("branden");
  });

  it("varje slut på del II skriver och förseglar arvet", () => {
    for (const c of BRANDEN.nodes.slutet!.choices) {
      const fx = c.outcomes.auto!.effects!;
      expect(fx).toContainEqual({ type: "legacy", key: "giovanni-2:del-ii-slut" });
      expect(fx).toContainEqual({ type: "legacy_seal", part: 2 });
      expect(fx).toContainEqual({ type: "release" });
    }
  });

  it("svepningen kan bara bäras in i elden av den som har den", () => {
    const c = BRANDEN.nodes.uppstigningen!.choices.find((x) => x.id === "svepningen")!;
    expect(c.requires).toEqual([{ type: "item", key: "svepningen" }]);
  });
});

describe("rivalen i Rom", () => {
  const ctx = (flags: Record<string, boolean>) =>
    ({
      sheet: {
        kind: "vampire",
        attributes: {},
        abilities: {},
        disciplines: {},
        willpowerPerm: 4,
        willpowerCur: 4,
        bloodCur: 8,
        humanity: 7,
      },
      clan: "brujah",
      selfControl: 3,
      flags,
    }) as unknown as StoryContext;
  it("den som kommer till Toby först hör ingenting om henne, den som kommer senare gör det", () => {
    const node = SPARET.nodes.toby!;
    expect(nodeText(node, ctx({ "europa.r-lejonen": true }))).not.toMatch(/den andra som frågar/);
    expect(nodeText(node, ctx({ "europa.r-bok": true, "europa.r-lejonen": true }))).toMatch(
      /den andra som frågar/,
    );
  });
  it("Mario har haft besök när rollen har varit på fyra andra ställen först", () => {
    const node = SPARET.nodes.mario!;
    const fyra = {
      "europa.r-bok": true,
      "europa.r-lejonen": true,
      "europa.r-adonijah": true,
      "europa.r-cloaca": true,
    };
    expect(nodeText(node, ctx({ ...fyra, "europa.r-mario": true }))).toMatch(/inte de första/);
    expect(nodeText(node, ctx({ "europa.r-mario": true }))).not.toMatch(/inte de första/);
  });
});
