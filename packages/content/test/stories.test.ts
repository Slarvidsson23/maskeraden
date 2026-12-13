import { describe, expect, it } from "vitest";
import {
  choose,
  EMPTY_WORLD,
  nodeText,
  isDenied,
  sequenceRng,
  flatConditions,
  storyAvailable,
  threadBecause,
  validateStory,
  viewNode,
  PREMADE,
  type Sheet,
  type StoryContext,
} from "../../rules-engine/src/index.ts";
import { readFileSync } from "node:fs";
import {
  EFTER_HAMNENS_HUND,
  FODELSEDAGEN,
  KLANERNA_II,
  kaj4Receipt,
  FORSTA_NATTEN,
  INGANGAR,
  MANNEN_PA_POLLAREN,
  NPCS,
  PLACES,
  recruitByKey,
  STORIES,
  TRILOGI_S2_STORIES,
  TRILOGI_STORIES,
} from "../src/index.ts";
import { KARPATERNA_PLACES } from "../src/giovanni/karpaterna.ts";
import { EUROPA_PLACES } from "../src/giovanni/europa.ts";
import { VIKTORIANSK_PLACES } from "../src/giovanni/viktoriansk.ts";
import { BOSTON_PLACES } from "../src/giovanni/boston.ts";

const sheet = (over: Partial<Sheet> = {}): Sheet => ({
  kind: "vampire",
  attributes: {
    strength: 2,
    dexterity: 2,
    stamina: 2,
    charisma: 3,
    manipulation: 2,
    appearance: 2,
    perception: 2,
    intelligence: 2,
    wits: 2,
  },
  abilities: { intimidation: 2 },
  disciplines: {},
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 8,
  humanity: 7,
  ...over,
});
const ctx = (over: Partial<StoryContext> = {}): StoryContext => ({
  sheet: sheet(),
  clan: "brujah",
  selfControl: 3,
  flags: {},
  ...over,
});

describe("stories", () => {
  it.each(STORIES.map((s) => [s.id, s] as const))("%s hänger ihop", (_id, s) => {
    expect(validateStory(s)).toEqual([]);
  });

  it("val utan krav visas, val med krav döljs eller tonas ned", () => {
    const v = viewNode(MANNEN_PA_POLLAREN, "start", ctx())!;
    expect(v.choices.map((c) => [c.id, c.available])).toEqual([
      ["step-in", true],
      ["watch", false],
      ["leave", true],
    ]);
    expect(v.choices[0]!.chance).not.toBeNull();
  });

  it("hungerns val syns bara för den som är hungrig", () => {
    const v = viewNode(MANNEN_PA_POLLAREN, "start", ctx({ sheet: sheet({ bloodCur: 2 }) }))!;
    expect(v.choices.some((c) => c.id === "hunger")).toBe(true);
  });

  it("ett slag avgör vart storyn går", () => {
    const ok = choose(MANNEN_PA_POLLAREN, "start", "step-in", ctx(), sequenceRng([8, 9, 2, 2, 2]));
    if (isDenied(ok)) throw new Error(ok.reason);
    expect(ok.next).toBe("thanks");
    const fail = choose(MANNEN_PA_POLLAREN, "start", "step-in", ctx(), sequenceRng([2, 3, 4, 5, 5]));
    if (isDenied(fail)) throw new Error(fail.reason);
    expect(fail.next).toBe("brawl");
  });

  it("ett val man inte uppfyller nekas", () => {
    expect(isDenied(choose(MANNEN_PA_POLLAREN, "start", "watch", ctx(), sequenceRng([])))).toBe(true);
  });

  it("förlorad kontroll i hunger ger blod, spår och ett samvetsprov", () => {
    const r = choose(MANNEN_PA_POLLAREN, "frenzy", "after", ctx(), sequenceRng([]));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.effects.map((e) => e.type)).toEqual(["blood", "exposure", "trace", "humanity_check"]);
  });
});

describe("trilogins kortberättelser", () => {
  const slugs = new Set(NPCS.map((n) => n.slug));
  const effects = (s: (typeof TRILOGI_STORIES)[number]) =>
    Object.values(s.nodes).flatMap((n) =>
      n.choices.flatMap((c) => Object.values(c.outcomes).flatMap((o) => o?.effects ?? [])),
    );

  it.each(TRILOGI_STORIES.map((s) => [s.id, s] as const))(
    "%s hör till kaj 4 och lämnar något ut i staden",
    (_id, s) => {
      expect(s.scenario).toBe("vittnet-fran-kaj-4");
      const outward = effects(s).filter((e) =>
        ["knowledge", "evidence", "npc", "opening", "contribution", "ripple"].includes(e.type),
      );
      expect(outward.length).toBeGreaterThan(0);
    },
  );

  it("alla bifigurer som nämns finns i registret och i startdatan", () => {
    const seed = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");
    for (const s of [...TRILOGI_STORIES, ...TRILOGI_S2_STORIES, ...FORSTA_NATTEN, ...EFTER_HAMNENS_HUND])
      for (const e of effects(s)) {
        const npc =
          e.type === "npc"
            ? e.npc
            : e.type === "opening"
              ? e.npc
              : e.type === "evidence"
                ? e.pointsTo
                : undefined;
        if (!npc) continue;
        expect(slugs.has(npc), npc).toBe(true);
        expect(seed.includes(`'${npc}'`), `${npc} i seed.sql`).toBe(true);
      }
  });

  it("varje ring som en story sätter finns i scenariot i startdatan", () => {
    const seed = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");
    const keys = TRILOGI_STORIES.flatMap((s) => effects(s)).flatMap((e) =>
      e.type === "ripple" ? [e.key] : [],
    );
    expect(keys.length).toBeGreaterThan(0);
    for (const k of keys) expect(seed.includes(`'${k}'`), `${k} i seed.sql`).toBe(true);
  });

  it("säsong II:s stories kräver säsong II, och läser arvet från kaj 4", () => {
    for (const s of TRILOGI_S2_STORIES) {
      expect(s.requires).toContainEqual({ type: "season", min: 2 });
      const legacy = Object.values(s.nodes).flatMap((n) => n.variants ?? []);
      expect(legacy.length).toBeGreaterThan(0);
    }
  });
});

describe("Första natten i Vinterhamn", () => {
  const ends = (s: (typeof FORSTA_NATTEN)[number]) =>
    Object.values(s.nodes).flatMap((n) =>
      n.choices.flatMap((c) => Object.values(c.outcomes).filter((o) => o?.next === "END")),
    );

  it("är sex steg i ordning i samma tråd, med en inbjudan för varje", () => {
    expect(FORSTA_NATTEN.map((s) => s.thread?.step)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const s of FORSTA_NATTEN) {
      expect(s.thread?.id).toBe("forsta-natten");
      expect(s.thread!.invitation.length).toBeGreaterThan(20);
      expect(s.scenario).toBeUndefined();
    }
  });

  it.each(FORSTA_NATTEN.map((s) => [s.id, s] as const))(
    "%s: varje slut för tråden vidare, och steget kräver ett tidigare steg",
    (_id, s) => {
      const k = s.thread!.step;
      for (const o of ends(s))
        expect(o!.effects).toContainEqual({ type: "flag", key: `fn.${k}`, value: true });
      // Efter jakten finns två vägar: Alva i trapphallen eller Viktor på bänken (tredje omtestet).
      if (k > 1)
        expect(
          flatConditions(s.requires ?? []).some(
            (r) => r.type === "flag" && /^fn\.\d+$/.test(r.key) && Number(r.key.slice(3)) < k,
          ),
        ).toBe(true);
    },
  );

  it("varje steg har flera lägen och verkliga val", () => {
    for (const s of FORSTA_NATTEN) {
      expect(Object.keys(s.nodes).length, s.id).toBeGreaterThanOrEqual(3);
      expect(Object.values(s.nodes).flatMap((n) => n.choices).length, s.id).toBeGreaterThanOrEqual(6);
    }
  });

  it("det sista steget sätter igång kaj 4, vad spelaren än väljer", () => {
    const last = FORSTA_NATTEN.at(-1)!;
    for (const o of ends(last))
      expect(o!.effects).toContainEqual({ type: "scenario_start", scenario: "vittnet-fran-kaj-4" });
  });
});

describe("regler och innehållsgränser i stories", () => {
  const choices = STORIES.flatMap((s) =>
    Object.values(s.nodes).flatMap((n) => n.choices.map((c) => [s.id, c] as const)),
  );

  it("sinneskontroll är märkt så att innehållsgränsen gäller", () => {
    for (const [id, c] of choices)
      if ((c.requires ?? []).some((r) => r.type === "trait" && r.ref === "disciplines.dominate"))
        expect(c.themes ?? [], `${id}/${c.id}`).toContain("compulsion");
  });

  it("att ta bort ett minne kräver Dominate 3, som The Forgetful Mind i regelmotorspecifikationen", () => {
    for (const [id, c] of choices)
      if (
        /minne/.test(c.label) &&
        (c.requires ?? []).some((r) => r.type === "trait" && r.ref === "disciplines.dominate")
      )
        expect(
          (c.requires ?? []).find((r) => r.type === "trait" && r.ref === "disciplines.dominate"),
          `${id}/${c.id}`,
        ).toMatchObject({ min: 3 });
  });
});

describe("Efter Hamnens hund", () => {
  const ends = (s: (typeof EFTER_HAMNENS_HUND)[number]) =>
    Object.values(s.nodes).flatMap((n) =>
      n.choices.flatMap((c) => Object.values(c.outcomes).filter((o) => o?.next === "END")),
    );

  it.each(EFTER_HAMNENS_HUND.map((s) => [s.id, s] as const))(
    "%s: varje slut för tråden vidare, och steget kräver det förra",
    (_id, s) => {
      const k = s.thread!.step;
      for (const o of ends(s))
        expect(o!.effects).toContainEqual({ type: "flag", key: `fe.${k}`, value: true });
      if (k === 1 || k === 4) expect(s.requires).toContainEqual({ type: "flag", key: "fn.6" });
      else expect(s.requires).toContainEqual({ type: "flag", key: `fe.${k - 1}` });
    },
  );

  it("varje slut hos Ruth har ett eget första steg", () => {
    const step1 = EFTER_HAMNENS_HUND.filter((s) => s.thread!.step === 1).map((s) => s.requires);
    expect(step1).toContainEqual(expect.arrayContaining([{ type: "flag", key: "fn.hjalper-ruth" }]));
    expect(step1).toContainEqual(expect.arrayContaining([{ type: "flag", key: "fn.mot-ruth" }]));
    expect(step1).toContainEqual(
      expect.arrayContaining([
        { type: "flag", key: "fn.hjalper-ruth", value: false },
        { type: "flag", key: "fn.mot-ruth", value: false },
      ]),
    );
  });

  it("stegen erbjuds medan kaj 4 pågår, och epilogen när det är avgjort", () => {
    for (const s of EFTER_HAMNENS_HUND.filter((x) => x.thread!.step < 4))
      expect(s.scenario).toBe("vittnet-fran-kaj-4");
    const epilog = EFTER_HAMNENS_HUND.find((x) => x.thread!.step === 4)!;
    expect(epilog.scenario).toBeUndefined();
    expect(epilog.requires).toContainEqual({
      type: "scenario",
      scenario: "vittnet-fran-kaj-4",
      status: ["epilogue", "archived"],
    });
  });
});

describe("epilogen till kaj 4", () => {
  const epilog = STORIES.find((s) => s.id === "fe-efter-avgorandet")!;
  const after = (outcome: string | null, sheriff: "npc" | "vacant" = "npc") =>
    nodeText(
      epilog.nodes.start!,
      ctx({
        world: {
          ...EMPTY_WORLD,
          scenarios: { "vittnet-fran-kaj-4": { status: "epilogue", clocks: {}, outcome } },
          offices: { sheriff },
        },
      }),
    );
  it("återger det som faktiskt hände", () => {
    expect(after("nobody")).toContain("Viktor åkte");
    expect(after("nobody")).not.toContain("borgen för mig");
    expect(after("keep")).toContain("gick i borgen för mig");
    expect(after("neutral")).toContain("förvaltare");
    expect(after("revoke", "vacant")).toContain("Fursten tog den");
    expect(after(null)).not.toContain("borgen");
  });
});

describe("kvällen vid färjan", () => {
  const farjan = STORIES.find((x) => x.id === "fe-farjan")!;
  const tie = { name: "Elin", relation: "syster", state: "tryggt" as const };
  const base = { flags: { "fe.1": true, "fn.viktor-reser": true } as Record<string, boolean>, tie };
  const ids = (node: string, over: Partial<StoryContext> = {}) =>
    viewNode(farjan, node, ctx({ ...base, ...over }))!
      .choices.filter((c) => c.available)
      .map((c) => c.id);

  it("Presence i Födelsedagen lämnar ett minne hos människan", () => {
    const r = choose(
      FODELSEDAGEN,
      "talk",
      "presence",
      ctx({ tie, sheet: sheet({ disciplines: { presence: 1 } }) }),
      sequenceRng([10]),
    );
    expect(isDenied(r)).toBe(false);
    if (!isDenied(r)) expect(r.effects).toContainEqual({ type: "flag", key: "band.tvivlar", value: true });
  });

  it("människan minns, och vill höra det från Viktor", () => {
    const v = viewNode(farjan, "band", ctx({ ...base, flags: { ...base.flags, "band.tvivlar": true } }))!;
    expect(v.text).toContain("höra det från Viktor");
    expect(v.choices.find((c) => c.id === "viktor-talar")?.available).toBe(true);
    expect(ids("band")).not.toContain("viktor-talar");
  });

  it("ambitionen öppnar borgen inför hovet, och bara den", () => {
    expect(ids("viktor", { ambition: "hovet" })).toContain("borgen");
    expect(ids("viktor", { ambition: "doman" })).not.toContain("borgen");
    const borgen = viewNode(farjan, "viktor", ctx({ ...base, ambition: "hovet" }))!.choices.find(
      (c) => c.id === "borgen",
    )!;
    expect(borgen.binding?.confirm).toBe("Gå i borgen för Viktor inför hovet");
  });

  it("ett misslyckat slag ger ett val om vad som skyddas först", () => {
    const r = choose(farjan, "viktor", "both-closed", ctx(base), sequenceRng([2, 2, 3]));
    expect(isDenied(r)).toBe(false);
    if (!isDenied(r)) expect(r.next).toBe("valet");
    expect(ids("valet")).toEqual(["gate", "skap"]);
  });

  it("den som höll färjan får det lättare, och färjan ligger kvar för andra", () => {
    const held = { ...base, flags: { ...base.flags, "fe.holl-farjan": true } };
    expect(ids("viktor", held)).toContain("both");
    expect(ids("viktor", held)).not.toContain("both-closed");
    const r = choose(farjan, "start", "hold", ctx(base), sequenceRng([9, 9, 9]));
    if (!isDenied(r))
      expect(r.effects).toContainEqual({
        type: "clock",
        scenario: "vittnet-fran-kaj-4",
        key: "farjan",
        by: 1,
      });
  });

  it("bandets namn står i det som sparas", () => {
    const r = choose(farjan, "band", "behov", ctx(base), sequenceRng([]));
    expect(isDenied(r)).toBe(false);
    if (!isDenied(r)) {
      const ev = r.effects.find((e) => e.type === "evidence");
      expect(ev && "text" in ev ? ev.text : "").toContain("Elin");
      expect(JSON.stringify(r.effects)).not.toContain("{band}");
    }
  });
});

describe("lagarna i trapphallen", () => {
  const lagarna = STORIES.find((x) => x.id === "lagarna-i-trapphallen")!;
  it("den som lyssnar till slutet får alla sex, den som går får två", () => {
    const all = choose(lagarna, "lagarna", "thank", ctx(), sequenceRng([]));
    const early = choose(lagarna, "start", "leave", ctx(), sequenceRng([]));
    if (!isDenied(all)) expect(all.effects.filter((e) => e.type === "lore")).toHaveLength(6);
    if (!isDenied(early)) expect(early.effects.filter((e) => e.type === "lore")).toHaveLength(2);
  });
});

describe("hovet sammanträder", () => {
  const hovet = STORIES.find((x) => x.id === "hovet-sammantrader")!;
  const world = (npc: Record<string, { attitude: number; marks: string[] }>) => ({ ...EMPTY_WORLD, npc });
  it("två spelare läser samma rum olika", () => {
    const knowsRuth = viewNode(hovet, "start", ctx({ world: world({ ruth: { attitude: 1, marks: [] } }) }))!;
    const knowsTove = viewNode(
      hovet,
      "start",
      ctx({ world: world({ "tove-svarte": { attitude: 0, marks: [] } }) }),
    )!;
    const stranger = viewNode(hovet, "start", ctx())!;
    expect(knowsRuth.text).toBe(knowsTove.text);
    expect(knowsRuth.notices.join(" ")).toContain("fru Salo");
    expect(knowsTove.notices.join(" ")).toContain("tjugo minuter");
    expect(stranger.notices).toEqual([]);
    const open = (v: typeof stranger) => v.choices.filter((c) => c.available).map((c) => c.id);
    expect(open(knowsRuth)).toContain("salo");
    expect(open(knowsTove)).toContain("door");
    // Den som inte känner Ruth ser repliken låst, med skälet, men kan inte säga den.
    expect(open(stranger)).not.toContain("salo");
    expect(stranger.choices.find((c) => c.id === "salo")?.locked).toContain("Ruth");
  });
  it("valen visar vem som hör dem, och löftet är bindande med vittnen", () => {
    const v = viewNode(hovet, "start", ctx())!;
    expect(v.present).toContain("Ruth, sheriff");
    expect(v.choices.find((c) => c.id === "public")?.audience).toBe("public");
    expect(v.choices.find((c) => c.id === "private")?.audience).toBe("private");
    expect(v.choices.find((c) => c.id === "promise")?.binding?.witnesses).toContain("Tove");
  });
});

describe("kaj 4 som kapitel", () => {
  const byId = (id: string) => STORIES.find((x) => x.id === id)!;
  const endEffects = (id: string) =>
    Object.values(byId(id).nodes).flatMap((n) =>
      n.choices.flatMap((c) =>
        Object.values(c.outcomes)
          .filter((o) => o && o.next === "END")
          .map((o) => o!.effects ?? []),
      ),
    );
  it("varje väg lämnar ett motdrag till nästa natt", () => {
    for (const [story, flag] of [
      ["kap-fristad", "kap.a.motdrag"],
      ["kap-tre-versioner", "kap.b.motdrag"],
      ["kap-ett-byte", "kap.c.motdrag"],
    ] as const)
      for (const effects of endEffects(story)) expect(JSON.stringify(effects), story).toContain(flag);
  });
  it("varje motdrag har ett eget slut, också när det går dåligt", () => {
    for (const story of ["kap-ruth-vill-ha-honom", "kap-gra-rocken-koper", "kap-harpyan-provar"])
      for (const effects of endEffects(story)) expect(JSON.stringify(effects), story).toMatch(/kap\.slut\./);
  });
  it("tidigare val märks", () => {
    const ruth = viewNode(
      byId("kap-ruth-vill-ha-honom"),
      "start",
      ctx({ world: { ...EMPTY_WORLD, npc: { ruth: { attitude: 0, marks: ["ljog"] } } } }),
    )!;
    expect(ruth.text).toContain("Det var en lögn");
    const fristad = viewNode(byId("kap-fristad"), "start", ctx({ flags: { "fn.viktor-glomde": true } }))!;
    expect(fristad.text).toContain("utan att känna igen dig");
  });
});

describe("kapitlets kvitto", () => {
  it("säger vad rollen ville, gjorde, vad det kostade och vem som minns", () => {
    const r = kaj4Receipt({
      flags: {
        "kap.vag.skydda": true,
        "kap.a.kyrkan": true,
        "kap.slut.a.skyddad": true,
        "kap.forh.tyst": true,
      },
      world: {
        npc: { viktor: { attitude: 2, marks: [] }, ruth: { attitude: -1, marks: [] } },
        scenarios: { "vittnet-fran-kaj-4": { status: "epilogue", outcome: "neutral" } },
      },
    })!;
    expect(r.wanted).toContain("skydda Viktor");
    expect(r.did).toContain("Du gav Viktor en säng i Sjömanskyrkan.");
    expect(r.cost).toContain("Hovet minns att du sa nej till sheriffen.");
    expect(r.remembers).toContainEqual({ name: "Viktor Ed", word: "litar på dig" });
    expect(r.city).toContain("förvaltare");
  });
  it("finns inte förrän kaj 4 är avgjort", () => {
    expect(
      kaj4Receipt({
        flags: { "kap.vag.skydda": true },
        world: { npc: {}, scenarios: { "vittnet-fran-kaj-4": { status: "active" } } },
      }),
    ).toBeNull();
  });
});

describe("säsong II: klanernas berättelser", () => {
  it("varje berättelse väntar tills klanen har kommit till staden", () => {
    for (const s of KLANERNA_II) {
      expect(validateStory(s), s.id).toEqual([]);
      expect(
        s.requires?.some((c) => c.type === "clan_open"),
        s.id,
      ).toBe(true);
    }
  });
});

describe("tidningen natt för natt", () => {
  it("ger nyheter som inte redan har stått i tidningen", async () => {
    const { DAILY_NEWS, newsForNight } = await import("../src/index.ts");
    const first = newsForNight(3, []);
    expect(first).toHaveLength(2);
    const next = newsForNight(
      3,
      first.map((n) => n.headline),
    );
    expect(next.some((n) => first.includes(n))).toBe(false);
    expect(
      newsForNight(
        1,
        DAILY_NEWS.map((n) => n.headline),
      ),
    ).toEqual([]);
  });
});

describe("tredje omtestet: nästa scen minns hur du kom dit", () => {
  const story = (id: string) => FORSTA_NATTEN.find((s) => s.id === id)!;
  const nextOf = (id: string, node: string, choice: string) => {
    const c = story(id).nodes[node]!.choices.find((x) => x.id === choice)!;
    return Object.values(c.outcomes).map((o) => o!.next);
  };

  it("den som drack ur väskan möter Nadja när hon räknar fem", () => {
    expect(nextOf("fn-nattkliniken", "cold", "drink")).toEqual(["back-fem"]);
    for (const c of ["ask", "go"]) expect(nextOf("fn-nattkliniken", "back-fem", c)).toEqual(["nadja-fem"]);
    expect(story("fn-nattkliniken").nodes["nadja-fem"]!.text).toContain("Fem.");
  });

  it("den som inte drack lämnar väskan hos Nadja, sex påsar", () => {
    for (const c of ["ask", "go"]) expect(nextOf("fn-nattkliniken", "back", c)).toEqual(["nadja"]);
    for (const c of ["sorry", "lie"])
      expect(new Set(nextOf("fn-nattkliniken", "caught", c))).toEqual(new Set(["nadja"]));
    expect(story("fn-nattkliniken").nodes["nadja"]!.text).toContain("Sex.");
  });

  it("efter en tjänst frågar rollen inte vad Alva gör med det hon har fått veta", () => {
    expect(nextOf("fn-alva", "start", "boon")).toEqual(["pleased-skuld"]);
    const labels = story("fn-alva").nodes["pleased-skuld"]!.choices.map((c) => c.label);
    expect(labels.join(" ")).not.toContain("berättat");
    expect(labels).toContain("Fråga vad hon kan komma att begära av dig.");
  });
});

describe("tredje omtestet: nästa steg säger varför", () => {
  const story = (id: string) => FORSTA_NATTEN.find((s) => s.id === id)!;

  it("efter Elin väntar Viktor på bänken, utan att Alva behöver komma först", () => {
    const flags = { "fn.1": true, "fn.2": true, "fn.3": true };
    const world = { ...EMPTY_WORLD, knowledge: ["fn.viktor-banken"] };
    const c = ctx({ flags, world });
    expect(storyAvailable(story("fn-banken"), c)).toBe(true);
    expect(storyAvailable(story("fn-alva"), c)).toBe(true);
    expect(threadBecause(story("fn-banken"), c)).toContain("Elin");
  });

  it("varje steg efter det första har en rad om vad som ledde dit", () => {
    for (const s of FORSTA_NATTEN.filter((x) => x.thread!.step > 1))
      expect(s.thread!.because?.length ?? 0, s.id).toBeGreaterThan(0);
  });
});

describe("tredje omtestet: flera vägar in till kaj 4", () => {
  const banken = FORSTA_NATTEN.find((s) => s.id === "fn-banken")!;
  const nadja = FORSTA_NATTEN.find((s) => s.id === "fn-nadja")!;

  it.each(["ventrue", "brujah", "toreador", "nosferatu"])("%s har en egen början bredvid Nadja", (clan) => {
    const c = ctx({ clan });
    const mine = INGANGAR.filter((s) => storyAvailable(s, c));
    expect(mine).toHaveLength(1);
    expect(storyAvailable(nadja, c)).toBe(true);
    expect(mine[0]!.thread).toMatchObject({ id: nadja.thread!.id, step: 1 });
  });

  it("varje slut i en klans början leder till Viktor vid reservporten", () => {
    for (const s of INGANGAR)
      for (const n of Object.values(s.nodes))
        for (const ch of n.choices)
          for (const o of Object.values(ch.outcomes)) {
            if (o?.next !== "END") continue;
            expect(o.effects, `${s.id}/${ch.id}`).toContainEqual({
              type: "flag",
              key: "fn.ingang",
              value: true,
            });
          }
  });

  it("bänken öppnas av en klans början, utan Nadja, kliniken och jakten", () => {
    const c = ctx({
      clan: "ventrue",
      flags: { "fn.ingang": true },
      world: { ...EMPTY_WORLD, knowledge: ["fn.viktor-ingang"] },
    });
    expect(storyAvailable(banken, c)).toBe(true);
    expect(threadBecause(banken, c)).toContain("egen väg");
    // Nadja är inte mött: Viktor kan inte tas till Sista Skiftet.
    const take = banken.nodes["story"]!.choices.find((x) => x.id === "nadja")!;
    expect(take.requires).toContainEqual({ type: "npc", npc: "nadja", met: true });
  });
});

describe("Kaj 4-kedjan: bänken minns vägen dit (genomspelningarna 12 dec)", () => {
  const banken = FORSTA_NATTEN.find((s) => s.id === "fn-banken")!;
  const start = banken.nodes["start"]!;
  const base = nodeText(start, ctx({ clan: "ventrue" }));

  it("journalen i fickan, uppsägningen och ansiktet ger var sin början", () => {
    const journal = nodeText(start, ctx({ clan: "ventrue", flags: { "in.journalen": true } }));
    const brev = nodeText(
      start,
      ctx({ clan: "ventrue", world: { ...EMPTY_WORLD, knowledge: ["in.uppsagningen"] } }),
    );
    const nos = nodeText(start, ctx({ clan: "nosferatu" }));
    expect(journal).toContain("journal");
    expect(brev).toContain("kuvertet");
    expect(nos).toContain("ännu en sådan sak");
    expect(new Set([base, journal, brev, nos]).size).toBe(4);
  });

  it("det Viktor redan vet går före vägen dit", () => {
    const told = nodeText(start, ctx({ clan: "nosferatu", flags: { "fn.gav-viktor": true } }));
    expect(told).toContain("Det var du som gav dem hans namn");
  });

  it("kopian i salen kostar pengar, och journalen märks av", () => {
    const kopian =
      STORIES.find((s) => s.id === "kopian-i-salen") ?? STORIES.find((s) => s.title === "Kopian i salen")!;
    const kop = Object.values(kopian.nodes)
      .flatMap((n) => n.choices)
      .find((c) => c.id === "kop")!;
    expect(kop.outcomes.auto!.effects).toContainEqual({
      type: "capital",
      amount: -200,
      note: "Du köpte kopian av Saga",
    });
    const journalen = INGANGAR.flatMap((s) => Object.values(s.nodes))
      .flatMap((n) => n.choices)
      .find((c) => c.id === "journalen")!;
    expect(journalen.outcomes.auto!.effects).toContainEqual({
      type: "flag",
      key: "in.journalen",
      value: true,
    });
  });
});

describe("följden för den som drabbades (korrigeringsplanen 12 dec)", () => {
  const all = STORIES.flatMap((s) =>
    Object.values(s.nodes).flatMap((n) =>
      n.choices.flatMap((c) =>
        Object.values(c.outcomes).flatMap((o) => (o?.effects ?? []).map((e) => ({ s, c, e }))),
      ),
    ),
  );

  it("varje följd hör till en plats i platskatalogen, eller till rollens hem", () => {
    for (const { s, c, e } of all)
      if (e.type === "affected" && e.place !== "hemma")
        expect(
          PLACES[e.place] ??
            KARPATERNA_PLACES[e.place] ??
            EUROPA_PLACES[e.place] ??
            VIKTORIANSK_PLACES[e.place] ??
            BOSTON_PLACES[e.place],
          `${s.id}/${c.id}`,
        ).toBeDefined();
  });

  it("jakt i kön, sveket mot Hassan, Jonas och matkön sparar vem som drabbades", () => {
    const keys = all
      .filter((x) => x.e.type === "affected" && x.e.kind === "skada")
      .map((x) => (x.e as { key: string }).key);
    for (const k of ["brodet.granden", "hassan.svek", "jonas.drack", "kenneth.kon"])
      expect(keys).toContain(k);
  });

  it("Kylrummet och återbesöken minns kaffet och sveket", () => {
    const kyl = STORIES.find((s) => s.id === "kylrummet")!.nodes["start"]!;
    const svek = nodeText(kyl, ctx({ flags: { "hassan.svek": true } }));
    const kaffe = nodeText(kyl, ctx({ flags: { "hassan.kaffet": true } }));
    expect(new Set([nodeText(kyl, ctx()), svek, kaffe]).size).toBe(3);
    const mugg = STORIES.find((s) => s.id === "den-andra-muggen")!;
    expect(storyAvailable(mugg, ctx())).toBe(false);
    expect(storyAvailable(mugg, ctx({ flags: { "hassan.svek": true } }))).toBe(true);
    expect(mugg.place).toBe("nattkliniken");
  });

  it("hjälp och utnyttjande av Jonas är två händelser, och utnyttjandet prövar samvetet", () => {
    const drink = STORIES.find((s) => s.id === "mannen-pa-pollaren")!.nodes["thanks"]!.choices.find(
      (c) => c.id === "drink",
    )!;
    expect(drink.sin?.level).toBe(7);
  });
});

describe("löftet till Elsa har en livscykel (korrigeringsplanen 12 dec)", () => {
  const grannen = STORIES.find((s) => s.id === "grannen-i-trapphuset")!;
  const lucia = STORIES.find((s) => s.id === "lucia-i-skolan")!;
  const dorr = STORIES.find((s) => s.id === "majas-dorr")!;

  it("löftet leder till scenen och går att omförhandla", () => {
    const later = grannen.nodes["start"]!.choices.find(
      (c) => c.id === "promise",
    )!.outcomes.auto!.effects!.find((e) => e.type === "later")!;
    expect(later.type === "later" && later.effects[0]).toMatchObject({
      type: "unless",
      scene: "lucia-i-skolan",
      renegotiated: "ogonblick.elsa-omforhandlat",
    });
  });

  it("dagen och fristen säger samma sak", () => {
    expect(grannen.nodes["start"]!.text).not.toContain("fredag");
    expect(grannen.nodes["start"]!.text).toContain("fyra kvällar");
  });

  it("omförhandlat stänger Lucia, och dörren finns bara medan löftet väntar", () => {
    const lovat = { "ogonblick.elsa-lovat": true };
    expect(storyAvailable(dorr, ctx({ flags: lovat }))).toBe(true);
    expect(storyAvailable(lucia, ctx({ flags: { ...lovat, "ogonblick.elsa-omforhandlat": true } }))).toBe(
      false,
    );
    expect(storyAvailable(dorr, ctx({ flags: { ...lovat, "ogonblick.elsa-hallet": true } }))).toBe(false);
  });
});

describe("människorna märker förändringen (Perspektiv och vampyrålder, 12 dec)", () => {
  const fodelsedagen = STORIES.find((s) => s.id === "fodelsedagen")!;

  it("bandet svarar med egen röst efter Födelsedagen, olika efter det hen såg", () => {
    const notes = Object.values(fodelsedagen.nodes)
      .flatMap((n) => n.choices)
      .flatMap((c) => Object.values(c.outcomes))
      .flatMap((o) => o?.effects ?? [])
      .flatMap((e) => (e.type === "later" && e.effects.length === 0 ? [e.note] : []));
    expect(notes.length).toBeGreaterThanOrEqual(5);
    expect(new Set(notes).size).toBe(notes.length);
    expect(notes.some((n) => n.includes("beställa åt två"))).toBe(true);
  });

  it("namnet på bandet sätts in i följden", () => {
    const step = choose(
      fodelsedagen,
      "start",
      "lie",
      ctx({ tie: { name: "Liv", relation: "syster", state: "tryggt" } }),
      sequenceRng([]),
    );
    if (isDenied(step)) throw new Error(step.reason);
    const aff = step.effects.find((e) => e.type === "affected");
    expect(aff && aff.type === "affected" && aff.person).toBe("Liv");
  });
});

describe("hovets samtal, startresurser och Tomas pengar (12 dec)", () => {
  it("det rollen gör inför hovet ger en statusmarkör", () => {
    const publicChoices = STORIES.flatMap((s) =>
      Object.values(s.nodes).flatMap((n) =>
        n.choices.filter((c) => c.audience === "public").map((c) => ({ s, c })),
      ),
    ).filter(({ s }) => s.id.startsWith("kap") || s.id === "hovet-sammantrader");
    const withStanding = publicChoices.filter(({ c }) =>
      Object.values(c.outcomes).some((o) => (o?.effects ?? []).some((e) => e.type === "standing")),
    );
    expect(withStanding.length).toBeGreaterThanOrEqual(10);
  });

  it("varje färdig roll börjar med någon som redan arbetar för henne", () => {
    for (const p of PREMADE) expect(recruitByKey(p.retainer), p.clan).toBeDefined();
  });

  it("fyrahundra kronor till Tomas kommer ur kapitalet", () => {
    const bilen = STORIES.find((s) => s.id === "den-som-inte-kom")!;
    const pengar = bilen.nodes["start"]!.choices.find((c) => c.id === "pengar")!;
    expect(pengar.outcomes.auto!.effects).toContainEqual({
      type: "capital",
      amount: -40,
      note: "Fyrahundra kronor till Tomas",
    });
  });
});

describe("upprättelse (korrigeringsplanen 12 dec, P2)", () => {
  const hassan = STORIES.find((s) => s.id === "upprattelse-hassan-svek")!;

  it("öppnas av skadan och stängs när den är försökt", () => {
    expect(storyAvailable(hassan, ctx())).toBe(false);
    expect(storyAvailable(hassan, ctx({ flags: { "hassan.svek": true } }))).toBe(true);
    expect(
      storyAvailable(hassan, ctx({ flags: { "hassan.svek": true, "hassan.svek.upprattelse": true } })),
    ).toBe(false);
  });

  it("den drabbade kan säga nej, och det som hände nollställs inte", () => {
    const view = (flags: Record<string, boolean>) =>
      viewNode(hassan, "start", ctx({ flags: { "hassan.svek": true, ...flags } }))!.choices.map((c) => c.id);
    expect(view({})).toContain("gottgor");
    expect(view({ "hassan.anvand": true })).toContain("gottgor-nej");
    expect(view({ "hassan.anvand": true })).not.toContain("gottgor");
    const all = Object.values(hassan.nodes)
      .flatMap((n) => n.choices)
      .flatMap((c) => Object.values(c.outcomes))
      .flatMap((o) => o?.effects ?? []);
    expect(all.some((e) => e.type === "humanity")).toBe(false);
  });

  it("efter långt förfall hör rollen sin egen röst", () => {
    expect(nodeText(hassan.nodes["start"]!, ctx({ flags: { "forfall.kall": true } }))).toContain(
      "någon annans röst",
    );
  });
});

describe("harpyorna har egna scener (12 dec)", () => {
  it("salongen ger en statusmarkör och möten med alla fyra", () => {
    const s = STORIES.find((x) => x.id === "salongen-pa-torsdag")!;
    const eff = s.nodes["start"]!.choices.find((c) => c.id === "presentera")!.outcomes.auto!.effects!;
    expect(eff.some((e) => e.type === "standing")).toBe(true);
    const met = eff.flatMap((e) => (e.type === "npc" ? [e.npc] : []));
    expect(met).toEqual(
      expect.arrayContaining(["henrietta-lowe", "felix-ahlgren", "oscar-rehn", "margit-sjoo"]),
    );
  });

  it("Margits verkliga klan kan anas först när rollen har mött henne, och ses med Auspex", () => {
    const d = STORIES.find((x) => x.id === "margits-dikt")!;
    expect(d.requires).toContainEqual({ type: "npc", npc: "margit-sjoo", met: true });
    const se = d.nodes["start"]!.choices.find((c) => c.id === "se")!;
    expect(se.outcomes.success!.effects).toContainEqual(
      expect.objectContaining({ key: "margit.klanen", certainty: "säker" }),
    );
  });
});
