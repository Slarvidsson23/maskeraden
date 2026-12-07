import { describe, expect, it } from "vitest";
import type { Sheet } from "../src/index.ts";
import { DEFAULT_PROFILE, disciplines, isDenied, sequenceRng } from "../src/index.ts";

const { preview, resolve, respond } = disciplines;
type UseState = disciplines.UseState;
type UseOutcome = disciplines.UseOutcome;

function sheet(over: Partial<Sheet> = {}): Sheet {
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
    abilities: { intimidation: 2, performance: 2, empathy: 2 },
    disciplines: { dominate: 1, presence: 1, auspex: 2 },
    willpowerPerm: 5,
    willpowerCur: 5,
    bloodCur: 8,
    humanity: 7,
    generation: 12,
    ...over,
  };
}

function state(over: Partial<UseState> = {}): UseState {
  return {
    actor: { characterId: "c-mira", personaId: "p-mira", sheet: sheet() },
    target: {
      characterId: "c-henrik",
      personaId: "p-henrik",
      sheet: sheet({ disciplines: {}, willpowerCur: 4 }),
      aura: { mood: "blekt guld", diablerist: true, thaumaturge: false },
    },
    actorPerceivesTarget: true,
    eyeContact: true,
    observers: [
      {
        characterId: "c-ruth",
        personaId: "p-ruth",
        sheet: sheet({ disciplines: {} }),
        perceivesActor: true,
        perceivesTarget: true,
      },
    ],
    scene: { sceneId: "s1", pace: "live", isElysium: false },
    profile: DEFAULT_PROFILE,
    ...over,
  };
}

const ok = (x: ReturnType<typeof resolve>): UseOutcome => {
  if (isDenied(x)) throw new Error(`Nekad: ${x.reason}`);
  return x;
};

describe("Dominate ● Befallning", () => {
  it("kräver ögonkontakt", () => {
    const r = resolve(
      state({ eyeContact: false }),
      { powerId: "dominate.command", text: "Stanna" },
      sequenceRng([]),
    );
    expect(isDenied(r) && r.reason).toBe("Ögonkontakt krävs.");
  });

  it("avvisar för långa befallningar och självskada", () => {
    const long = preview(state(), { powerId: "dominate.command", text: "gå hem och sov nu" });
    expect(isDenied(long) && long.code).toBe("INVALID");
    const harm = preview(state(), { powerId: "dominate.command", text: "Döda dig" });
    expect(isDenied(harm) && harm.code).toBe("CONTENT");
  });

  it("förhandsvisningen avslöjar inte målets Vilja", () => {
    const p = preview(state(), { powerId: "dominate.command", text: "Stanna" });
    if (isDenied(p)) throw new Error(p.reason);
    expect(p.difficulty).toBeNull();
    expect(p.chance).toBeNull();
    expect(p.pool).toBe(5);
    expect(JSON.stringify(p)).not.toContain('"4"');
  });

  it("lyckad befallning ger svarsfönster för målet och en observation per mottagare", () => {
    // Pott 5 mot Vilja 4: [8, 7, 5, 2, 3] = 2 framgångar
    const out = ok(
      resolve(state(), { powerId: "dominate.command", text: "Stanna" }, sequenceRng([8, 7, 5, 2, 3])),
    );
    expect(out.took).toBe(true);
    expect(out.responseWindows).toHaveLength(1);
    expect(out.responseWindows[0]).toMatchObject({
      characterId: "c-henrik",
      seconds: 60,
      defaultChoice: "play",
    });
    const recipients = out.observations.map((o) => o.recipientCharacterId).sort();
    expect(recipients).toEqual(["c-henrik", "c-mira", "c-ruth"]);
    expect(out.observations.find((o) => o.recipientCharacterId === "c-ruth")?.template).toBe(
      "discipline.dominate.witnessed",
    );
  });

  it("T43: mot ett mål med lägre generationstal blir det ingen verkan; användaren ser ett misslyckande, målet ser försöket", () => {
    const s = state();
    s.target = { ...s.target, sheet: sheet({ generation: 9 }) };
    const out = ok(
      resolve(s, { powerId: "dominate.command", text: "Stanna" }, sequenceRng([10, 10, 10, 10, 10])),
    );
    expect(out.took).toBe(false);
    expect(out.internalReason).toBe("generation_shield");
    expect(out.responseWindows).toHaveLength(0);
    const mine = out.observations.find((o) => o.recipientCharacterId === "c-mira");
    expect(mine?.template).toBe("discipline.dominate.failed");
    expect(JSON.stringify(mine)).not.toContain("generation");
    expect(out.observations.find((o) => o.recipientCharacterId === "c-henrik")?.template).toBe(
      "discipline.dominate.attempt_felt",
    );
  });

  it("T43: ett generationsskydd ser för utövaren, målet och en åskådare exakt ut som ett vanligt misslyckande", () => {
    // Samma tärningar som misslyckas: 2:or mot svårighet 6. Enda skillnaden är målets generation.
    const dice = [2, 2, 2, 2, 2, 2, 2, 2];
    const ordinary = state();
    const shielded = state();
    shielded.target = { ...shielded.target, sheet: sheet({ generation: 9 }) };
    const a = ok(resolve(ordinary, { powerId: "dominate.command", text: "Stanna" }, sequenceRng(dice)));
    const b = ok(resolve(shielded, { powerId: "dominate.command", text: "Stanna" }, sequenceRng(dice)));
    expect(a.internalReason).toBe("failure");
    expect(b.internalReason).toBe("generation_shield");
    expect(b.observations).toEqual(a.observations);
    expect(b.observations.map((o) => o.recipientCharacterId).sort()).toEqual(
      a.observations.map((o) => o.recipientCharacterId).sort(),
    );
    expect(b.cost).toEqual(a.cost);
  });

  it("ögonkontakt kräver att båda ser varandra", () => {
    expect(disciplines.hasEyeContact(true, true)).toBe(true);
    expect(disciplines.hasEyeContact(true, false)).toBe(false);
    expect(disciplines.hasEyeContact(false, true)).toBe(false);
  });

  it("en ghoul går alltid att påverka, oavsett generation", () => {
    const s = state();
    s.target = { ...s.target, sheet: sheet({ kind: "ghoul", generation: undefined, willpowerCur: 3 }) };
    const out = ok(resolve(s, { powerId: "dominate.command", text: "Stanna" }, sequenceRng([8, 8, 2, 2, 2])));
    expect(out.took).toBe(true);
  });

  it("en blodsbunden ghoul har lättare att påverkas", () => {
    const s = state();
    s.target = {
      ...s.target,
      bondedTo: ["c-mira"],
      sheet: sheet({ kind: "ghoul", generation: undefined, willpowerCur: 8 }),
    };
    // Svårighet 8 − 2 = 6
    const out = ok(resolve(s, { powerId: "dominate.command", text: "Stanna" }, sequenceRng([6, 2, 2, 2, 2])));
    expect(out.roll.difficulty).toBe(6);
    expect(out.took).toBe(true);
  });

  it("T44: befallning i Elysium som en åskådare uppfattar skapar ett spår", () => {
    const s = state({ scene: { sceneId: "s-elysium", pace: "live", isElysium: true } });
    const out = ok(resolve(s, { powerId: "dominate.command", text: "Stanna" }, sequenceRng([9, 9, 2, 2, 2])));
    expect(out.traces).toEqual([
      {
        kind: "elysium_peace_breach",
        sceneId: "s-elysium",
        offenderPersonaId: "p-mira",
        victimPersonaId: "p-henrik",
        witnessCharacterIds: ["c-ruth"],
      },
    ]);
  });

  it("i Elysium utan åskådare blir det inget spår", () => {
    const s = state({ scene: { sceneId: "s", pace: "live", isElysium: true }, observers: [] });
    const out = ok(resolve(s, { powerId: "dominate.command", text: "Stanna" }, sequenceRng([9, 9, 2, 2, 2])));
    expect(out.traces).toHaveLength(0);
  });

  it("åskådare med Auspex kan se tvånget", () => {
    const s = state();
    s.observers = [{ ...s.observers[0]!, sheet: sheet({ disciplines: { auspex: 2 } }) }];
    // Användaren: 5 tärningar. Åskådarens Aurasyn: Perception 3 + Empathy 2 = 5 tärningar mot 8.
    const out = ok(
      resolve(
        s,
        { powerId: "dominate.command", text: "Stanna" },
        sequenceRng([8, 8, 2, 2, 2, 9, 2, 2, 2, 2]),
      ),
    );
    const ruth = out.observations.filter((o) => o.recipientCharacterId === "c-ruth").map((o) => o.template);
    expect(ruth).toContain("discipline.auspex.sees_compulsion");
  });
});

describe("målets svar", () => {
  const window: disciplines.ResponseWindowDraft = {
    characterId: "c-henrik",
    choices: ["play", "struggle", "content_limit"],
    defaultChoice: "play",
    seconds: 60,
    pendingEffect: {
      characterId: "c-henrik",
      kind: "commanded",
      sourcePersonaId: "p-mira",
      duration: "turn",
      params: { text: "Stanna" },
    },
  };

  it("T46: inget svar ger standardvalet och markeras för notis i efterhand", () => {
    const r = respond(window, null, sheet());
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.choice).toBe("play");
    expect(r.timedOut).toBe(true);
    expect(r.effect?.kind).toBe("commanded");
  });

  it("T47: innehållsgräns ersätter verkan med en likvärdig och loggas", () => {
    const r = respond(window, "content_limit", sheet());
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.contentLimitUsed).toBe(true);
    expect(r.effect).toMatchObject({ kind: "lose_next_action", duration: "turn" });
  });

  it("ett val som inte finns nekas", () => {
    expect(isDenied(respond(window, "spend_willpower", sheet()))).toBe(true);
  });
});

describe("Presence ● Vördnad", () => {
  it("antalet framgångar styr hur många som dras till personen", () => {
    // Pott Charisma 3 + Performance 2 = 5 mot 7: [7, 2, 2, 2, 2] = 1 framgång → bara målet
    const out = ok(resolve(state(), { powerId: "presence.awe" }, sequenceRng([7, 2, 2, 2, 2])));
    expect(out.responseWindows.map((w) => w.characterId)).toEqual(["c-henrik"]);
    expect(out.responseWindows[0]?.choices).toContain("spend_willpower");
    const two = ok(resolve(state(), { powerId: "presence.awe" }, sequenceRng([7, 8, 2, 2, 2])));
    expect(two.responseWindows.map((w) => w.characterId)).toEqual(["c-henrik", "c-ruth"]);
  });

  it("förhandsvisningen visar chansen eftersom svårigheten är känd", () => {
    const p = preview(state(), { powerId: "presence.awe" });
    if (isDenied(p)) throw new Error(p.reason);
    expect(p.difficulty).toBe(7);
    expect(p.chance?.success).toBeGreaterThan(0);
  });

  it("att spendera Vilja kostar 1 Vilja och ger ingen verkan", () => {
    const out = ok(resolve(state(), { powerId: "presence.awe" }, sequenceRng([7, 2, 2, 2, 2])));
    const r = respond(out.responseWindows[0]!, "spend_willpower", sheet({ willpowerCur: 2 }));
    if (isDenied(r)) throw new Error(r.reason);
    expect(r.effect).toBeNull();
    expect(r.cost.willpower).toBe(1);
  });
});

describe("Auspex ●● Aurasyn", () => {
  it("T45: skapar ingen observation för målet eller åskådarna", () => {
    const out = ok(resolve(state(), { powerId: "auspex.aura_perception" }, sequenceRng([9, 8, 10, 2, 2])));
    expect(out.observations.map((o) => o.recipientCharacterId)).toEqual(["c-mira"]);
    expect(out.responseWindows).toHaveLength(0);
  });

  it("fler framgångar ger fler lager", () => {
    const one = ok(resolve(state(), { powerId: "auspex.aura_perception" }, sequenceRng([9, 2, 2, 2, 2])));
    expect(one.observations[0]?.params).toEqual({ successes: 1, mood: "blekt guld" });
    const three = ok(resolve(state(), { powerId: "auspex.aura_perception" }, sequenceRng([9, 8, 10, 2, 2])));
    expect(three.observations[0]?.params).toMatchObject({ being: "vampire", diablerie: true });
  });

  it("kräver att man ser målet", () => {
    const r = resolve(
      state({ actorPerceivesTarget: false }),
      { powerId: "auspex.aura_perception" },
      sequenceRng([]),
    );
    expect(isDenied(r) && r.code).toBe("NOT_PRESENT");
  });
});

describe("profil och rollblad", () => {
  it("en förmåga som inte är öppnad nekas", () => {
    const s = state({ profile: { ...DEFAULT_PROFILE, enabledPowers: [] } });
    expect(isDenied(preview(s, { powerId: "presence.awe" }))).toBe(true);
  });

  it("en förmåga man inte har nekas", () => {
    const s = state();
    s.actor = { ...s.actor, sheet: sheet({ disciplines: {} }) };
    const r = preview(s, { powerId: "presence.awe" });
    expect(isDenied(r) && r.reason).toBe("Du behärskar inte den förmågan.");
  });
});

describe("Säsong II: Animalism, Dementation och Thaumaturgy", () => {
  const s2 = (disc: Partial<Sheet["disciplines"]>) =>
    state({
      actor: {
        characterId: "c-mira",
        personaId: "p-mira",
        sheet: sheet({
          disciplines: disc,
          abilities: { intimidation: 2, empathy: 2, subterfuge: 2, occult: 2 },
        }),
      },
    });

  it("kräver förmågans nivå", () => {
    const r = preview(s2({ dementation: 1 }), { powerId: "dementation.haunting" });
    expect(isDenied(r) && r.code).toBe("REQUIREMENT");
  });

  it("Passion: svårigheten är målets Humanity och syns inte", () => {
    const p = preview(s2({ dementation: 1 }), { powerId: "dementation.passion" });
    if (isDenied(p)) throw new Error(p.reason);
    expect(p.difficulty).toBeNull();
    const out = ok(
      resolve(s2({ dementation: 1 }), { powerId: "dementation.passion" }, sequenceRng([9, 9, 9, 9, 9])),
    );
    expect(out.took).toBe(true);
    expect(out.responseWindows[0]?.pendingEffect.kind).toBe("passion");
    // Åskådarna ser ingenting.
    expect(out.observations.find((o) => o.recipientCharacterId === "c-ruth")?.template).toBe(
      "discipline.awe.nothing",
    );
  });

  it("Tämj odjuret: verkan för scenen, och den som ser det märker att målet blir stilla", () => {
    const out = ok(
      resolve(s2({ animalism: 3 }), { powerId: "animalism.quell" }, sequenceRng([9, 9, 9, 9, 9])),
    );
    expect(out.responseWindows[0]?.pendingEffect).toMatchObject({ kind: "quelled", duration: "scene" });
    expect(out.observations.find((o) => o.recipientCharacterId === "c-ruth")?.template).toBe(
      "discipline.quell.witnessed",
    );
  });

  it("Kaosets ögon visar målets Nature, och märks inte", () => {
    const st = s2({ dementation: 3 });
    const out = ok(
      resolve(
        { ...st, target: { ...st.target, nature: "Martyr" } },
        { powerId: "dementation.eyes_of_chaos" },
        sequenceRng([9, 9, 9, 9, 9]),
      ),
    );
    expect(out.observations).toHaveLength(1);
    expect(out.observations[0]?.params.nature).toBe("Martyr");
  });

  it("Blodets smak: potten är Vilja, kostar blod, och fler framgångar säger mer", () => {
    const st = s2({ thaumaturgy: 1 });
    const p = preview(st, { powerId: "thaumaturgy.taste" });
    if (isDenied(p)) throw new Error(p.reason);
    expect(p.pool).toBe(5);
    expect(p.cost.blood).toBe(1);
    const out = ok(resolve(st, { powerId: "thaumaturgy.taste" }, sequenceRng([9, 9, 9, 2, 2])));
    expect(out.observations[0]?.params).toMatchObject({ blood: 8, generation: "ungt", diablerie: true });
  });

  it("Blodets vrede tvingar målet att spendera ett blod per framgång", () => {
    const out = ok(
      resolve(s2({ thaumaturgy: 2 }), { powerId: "thaumaturgy.blood_rage" }, sequenceRng([9, 9, 2, 2, 2])),
    );
    expect(out.drain).toEqual([{ characterId: "c-henrik", amount: 2 }]);
    expect(out.cost.blood).toBe(1);
  });

  it("utan blod går Thaumaturgy inte", () => {
    const st = s2({ thaumaturgy: 1 });
    const r = preview(
      { ...st, actor: { ...st.actor, sheet: { ...st.actor.sheet, bloodCur: 0 } } },
      {
        powerId: "thaumaturgy.taste",
      },
    );
    expect(isDenied(r) && r.code).toBe("INSUFFICIENT_BLOOD");
  });
});
