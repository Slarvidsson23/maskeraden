import { describe, expect, it } from "vitest";
import {
  approachesFor,
  approachesUsing,
  npcReply,
  npcTopicReply,
  resolveApproach,
  sequenceRng,
  type ApproachContext,
  type NpcProfile,
  type Sheet,
} from "../src/index.ts";

function sheet(abilities: Record<string, number>): Sheet {
  return {
    kind: "vampire",
    attributes: {
      strength: 2,
      dexterity: 2,
      stamina: 2,
      charisma: 3,
      manipulation: 3,
      appearance: 2,
      perception: 3,
      intelligence: 2,
      wits: 2,
    },
    abilities,
    disciplines: {},
    willpowerPerm: 5,
    willpowerCur: 5,
    bloodCur: 8,
    humanity: 7,
    generation: 12,
  };
}
const ctx = (abilities: Record<string, number>, over: Partial<ApproachContext> = {}): ApproachContext => ({
  sheet: sheet(abilities),
  virtues: { conscience: 2, self_control: 3, courage: 2 },
  elysium: false,
  target: { kind: "npc", name: "Tove", mortal: false },
  ...over,
});
const profile: NpcProfile = {
  slug: "t",
  role: "",
  voice: { tone: "", phrases: [], mannerisms: [] },
  values: [],
  opinions: [],
  goals: ["Att ingen bryter freden."],
  memories: [],
  scars: [],
  traits: [
    { text: "Kall", duration: "kronisk" },
    { text: "Trött i natt", duration: "tillfällig" },
  ],
  relations: [],
  presence: [],
  replies: {},
  topics: [{ words: ["x"], replies: ["svaret"], mark: "frågade om x" }],
};

describe("svarsförslag formade av färdigheter och dygder", () => {
  it("den som saknar färdigheter får ändå ett förslag", () => {
    expect(approachesFor(ctx({})).map((a) => a.id)).toEqual(["plain.talk"]);
  });

  it("färdigheten avgör om förslaget finns, och nivån hörs i repliken", () => {
    const low = approachesFor(ctx({ etiquette: 1 })).find((a) => a.id === "etiquette.greet")!;
    const high = approachesFor(ctx({ etiquette: 4 })).find((a) => a.id === "etiquette.greet")!;
    expect(low.line).not.toBe(high.line);
    expect(high.line).toContain("Tove");
  });

  it("i Elysium är Etikett lättare, och den som saknar Etikett har svårare med allt socialt", () => {
    const out = approachesFor(ctx({ etiquette: 2 })).find((a) => a.id === "etiquette.greet")!;
    const inside = approachesFor(ctx({ etiquette: 2 }, { elysium: true })).find(
      (a) => a.id === "etiquette.greet",
    )!;
    expect(inside.roll!.difficulty).toBe(out.roll!.difficulty - 1);
    const rude = approachesFor(ctx({ empathy: 2 }, { elysium: true })).find((a) => a.id === "empathy.read")!;
    const polite = approachesFor(ctx({ empathy: 2, etiquette: 1 }, { elysium: true })).find(
      (a) => a.id === "empathy.read",
    )!;
    expect(rude.roll!.difficulty).toBe(polite.roll!.difficulty + 1);
    expect(rude.why).toContain("Utan Etikett");
  });

  it("gatans språk finns inte i Elysium, och hot där har en egen risk", () => {
    expect(
      approachesFor(ctx({ streetwise: 3 }, { elysium: true })).some((a) => a.id === "streetwise.talk"),
    ).toBe(false);
    expect(
      approachesFor(ctx({ intimidation: 2 }, { elysium: true })).find((a) => a.id === "intimidation.press")!
        .risk,
    ).toContain("freden");
  });

  it("dygderna ger egna förslag: starkt samvete medkänsla, svag självbehärskning vrede", () => {
    const kind = approachesFor(ctx({}, { virtues: { conscience: 4, self_control: 3, courage: 2 } }));
    expect(kind.some((a) => a.id === "conscience.kind")).toBe(true);
    const angry = approachesFor(ctx({}, { virtues: { conscience: 2, self_control: 1, courage: 2 } }));
    expect(angry.some((a) => a.id === "self_control.anger")).toBe(true);
  });

  it("mot en annan spelare är förslaget ett utkast utan slag", () => {
    const a = approachesFor(ctx({ etiquette: 3 }, { target: { kind: "player", name: "Bo Ek" } }));
    expect(a.every((x) => x.roll === undefined)).toBe(true);
  });

  it("ett lyckat slag med Empati visar ett tillfälligt drag hos bifiguren", () => {
    const r = resolveApproach("empathy.read", ctx({ empathy: 3 }), profile, sequenceRng([9, 9, 9, 9, 9, 9]))!;
    expect(r.success).toBe(true);
    expect(r.insight).toContain("trött i natt");
  });

  it("ett förslag rollen inte har går inte att slå för", () => {
    expect(resolveApproach("etiquette.greet", ctx({}), profile, sequenceRng([10]))).toBeNull();
  });

  it("förklaringen i rollbladet säger vilka förslag en förmåga ger och hur Elysium påverkar", () => {
    expect(approachesUsing("etiquette")).toEqual([{ label: "Hälsa enligt sed", elysium: "lättare" }]);
    expect(approachesUsing("streetwise")[0]!.elysium).toBe("går inte");
  });

  it("ett ämne som rollen har fått bifiguren att ta upp är ett hon inte redan har hört", () => {
    expect(npcTopicReply(profile, { attitude: -2, marks: [] }, 0)?.text).toBe("svaret");
  });
});

describe("svarsförslag formade av läget, Naturen och det rollen vet", () => {
  const topics = [
    { ask: { label: "Fråga om kortet", line: "”Var är kortet?”" } },
    { ask: { label: "Fråga om mannen", line: "”Vem var mannen?”", needs: "kaj4.kortparti" } },
  ];
  it("en fråga som kräver kunskap föreslås bara för den som vet något", () => {
    const blind = approachesFor(ctx({}, { topics, state: { blood: 1, willpowerCur: 5, knows: [] } }));
    expect(blind.map((a) => a.label)).toContain("Fråga om kortet");
    expect(blind.map((a) => a.label)).not.toContain("Fråga om mannen");
    const knowing = approachesFor(
      ctx({}, { topics, state: { blood: 1, willpowerCur: 5, knows: ["kaj4.kortparti"] } }),
    );
    expect(knowing.map((a) => a.label)).toContain("Fråga om mannen");
    expect(knowing.find((a) => a.label === "Fråga om mannen")!.roll).toBeUndefined();
  });
  it("hungern gör det sociala svårare och ger ett eget förslag", () => {
    const fed = approachesFor(ctx({ empathy: 2 }, { state: { blood: 0.9, willpowerCur: 5 } }));
    const hungry = approachesFor(ctx({ empathy: 2 }, { state: { blood: 0.3, willpowerCur: 5 } }));
    const d = (l: typeof fed) => l.find((a) => a.id === "empathy.read")!.roll!.difficulty;
    expect(d(hungry)).toBe(d(fed) + 1);
    expect(hungry.some((a) => a.id === "hunger.show")).toBe(true);
  });
  it("stressen tar bort Stå på dig och gör det sociala svårare", () => {
    const v = { conscience: 2, self_control: 3, courage: 5 };
    expect(
      approachesFor(ctx({}, { virtues: v, state: { blood: 1, willpowerCur: 5 } })).some(
        (a) => a.id === "courage.stand",
      ),
    ).toBe(true);
    expect(
      approachesFor(ctx({}, { virtues: v, state: { blood: 1, willpowerCur: 1 } })).some(
        (a) => a.id === "courage.stand",
      ),
    ).toBe(false);
  });
  it("Naturen ger ett eget förslag: en vårdare erbjuder hjälp, en livsnjutare bjuder", () => {
    expect(
      approachesFor(ctx({}, { state: { blood: 1, willpowerCur: 5, nature: "Caregiver" } })).some(
        (a) => a.id === "nature.help",
      ),
    ).toBe(true);
    expect(
      approachesFor(ctx({}, { state: { blood: 1, willpowerCur: 5, nature: "Bon Vivant" } })).some(
        (a) => a.id === "nature.treat",
      ),
    ).toBe(true);
    expect(
      approachesFor(ctx({}, { state: { blood: 1, willpowerCur: 5, nature: "Judge" } })).some(
        (a) => a.id === "nature.help",
      ),
    ).toBe(false);
  });
});

describe("samtalet går framåt", () => {
  const abilities = { etiquette: 2, empathy: 2, intimidation: 1, subterfuge: 1 };
  const topics = [
    { mark: "frågade om porten", ask: { label: "Fråga om porten", line: "”Porten?”" } },
    {
      mark: "frågade om kameran",
      ask: { label: "Fråga om kameran", line: "”Kameran?”", needs: "frågade om porten" },
    },
  ];

  it("det rollen redan har prövat i natt föreslås inte igen", () => {
    const before = approachesFor(ctx(abilities)).map((a) => a.id);
    expect(before).toContain("etiquette.greet");
    const after = approachesFor(
      ctx(abilities, { memory: { marks: ["förslag:etiquette.greet@2026-12-06"], gameDate: "2026-12-06" } }),
    ).map((a) => a.id);
    expect(after).not.toContain("etiquette.greet");
    // En ny natt går det att försöka igen.
    const nextNight = approachesFor(
      ctx(abilities, { memory: { marks: ["förslag:etiquette.greet@2026-12-06"], gameDate: "2026-12-07" } }),
    ).map((a) => a.id);
    expect(nextNight).toContain("etiquette.greet");
  });

  it("en besvarad fråga försvinner och följdfrågan kommer fram", () => {
    const first = approachesFor(ctx(abilities, { topics })).map((a) => a.label);
    expect(first).toContain("Fråga om porten");
    expect(first).not.toContain("Fråga om kameran");
    const then = approachesFor(
      ctx(abilities, { topics, memory: { marks: ["frågade om porten"], gameDate: "2026-12-06" } }),
    ).map((a) => a.label);
    expect(then).not.toContain("Fråga om porten");
    expect(then).toContain("Fråga om kameran");
  });

  it("ordningen varierar med fröet, och att säga som det är står alltid sist", () => {
    const orders = new Set(
      [1, 2, 3, 4, 5, 6].map((seed) =>
        approachesFor(ctx(abilities, { seed }))
          .map((a) => a.id)
          .join(","),
      ),
    );
    expect(orders.size).toBeGreaterThan(1);
    for (const seed of [1, 2, 3])
      expect(approachesFor(ctx(abilities, { seed })).at(-1)!.id).toBe("plain.talk");
  });

  it("när flera ämnen passar svarar bifiguren på det rollen inte redan har hört", () => {
    const p: NpcProfile = {
      ...profile,
      topics: [
        { words: ["porten"], replies: ["om porten"], mark: "frågade om porten" },
        { words: ["kameror"], replies: ["om kamerorna"], mark: "frågade om kamerorna" },
      ],
    };
    const r = npcReply(
      p,
      "question",
      { attitude: 0, marks: ["frågade om porten"] },
      { said: "Kamerorna vid porten?", gameDate: "2026-12-06", seed: 1 },
    );
    expect(r?.text).toContain("om kamerorna");
  });
});

describe("sms till bifigurer", () => {
  it("den som har mobil svarar i sin ton, utan gester och citattecken", async () => {
    const { textMessageReply } = await import("../src/index.ts");
    const p: NpcProfile = {
      ...profile,
      phone: "mobil",
      replies: { addressed: ["”Mm. Fortsätt.”"], question: ["”Kanske.”"], greeting: ["”Vem är det?”"] },
    };
    const r = textMessageReply(
      p,
      { attitude: 0, marks: ["träffat"] },
      { said: "Är du vaken?", gameDate: "2026-12-07", seed: 1 },
    );
    expect(r).toEqual({ kind: "text", text: "Kanske.", mark: undefined, delta: undefined });
  });

  it("den äldre har ingen telefon", async () => {
    const { textMessageReply } = await import("../src/index.ts");
    const r = textMessageReply(
      { ...profile, phone: "ingen" },
      { attitude: 0, marks: [] },
      { said: "Hej", gameDate: "x", seed: 1 },
    );
    expect(r.kind).toBe("none");
  });
});

describe("samtal och brev", () => {
  it("den som bara har fast telefon går att ringa, och den äldre nås med brev", async () => {
    const { textMessageReply } = await import("../src/index.ts");
    const fixed: NpcProfile = { ...profile, phone: "fast", replies: { addressed: ["”Museet. Vem söker?”"] } };
    expect(
      textMessageReply(fixed, { attitude: 0, marks: ["träffat"] }, { said: "Hej", gameDate: "x", seed: 1 })
        .kind,
    ).toBe("none");
    expect(
      textMessageReply(
        fixed,
        { attitude: 0, marks: ["träffat"] },
        { said: "Hej", gameDate: "x", seed: 1, via: "call" },
      ),
    ).toEqual({ kind: "text", text: "Museet. Vem söker?", mark: undefined, delta: undefined });
    const elder: NpcProfile = { ...profile, phone: "ingen", replies: { addressed: ["”Vi får se.”"] } };
    expect(
      textMessageReply(
        elder,
        { attitude: 0, marks: ["träffat"] },
        { said: "Ers nåd", gameDate: "x", seed: 1, via: "call" },
      ).kind,
    ).toBe("none");
    expect(
      textMessageReply(
        elder,
        { attitude: 0, marks: ["träffat"] },
        { said: "Ers nåd", gameDate: "x", seed: 1, via: "letter" },
      ),
    ).toEqual({ kind: "text", text: "Vi får se.", mark: undefined, delta: undefined });
  });
});
