import { describe, expect, it } from "vitest";
import {
  circleLine,
  deedsFromEffects,
  DEEDS,
  EPITHETS,
  epithetNotice,
  epithetStep,
  reputation,
  rumors,
  statuses,
  type DeedEntry,
  type EpithetRecord,
} from "../src/index.ts";

const log = (...e: [DeedEntry["deed"], number][]): DeedEntry[] => e.map(([deed, night]) => ({ deed, night }));

describe("rykteslinjer (12 dec)", () => {
  it("en handling når bara sina kretsar, och bleknar med tiden", () => {
    const l = log(["holl-ord", 0]);
    expect(reputation(l, 0).hovet.ord).toBe(1);
    expect(reputation(l, 0).gatan.ord).toBe(0);
    expect(reputation(l, 14).hovet.ord).toBe(0.5);
  });

  it("hovet ser inte grymhet mot människor, gatan gör det", () => {
    const l: DeedEntry[] = [{ deed: "skadade-manniska", night: 0, circles: ["hovet", "gatan"] }];
    expect(reputation(l, 0).hovet.omsorg).toBe(0);
    expect(reputation(l, 0).gatan.omsorg).toBe(-2);
  });

  it("upprättelse lindrar men tar aldrig linjen över noll", () => {
    const l = log(["skadade-manniska", 0], ["gottgjorde", 1], ["gottgjorde", 2], ["gottgjorde", 3]);
    expect(reputation(l, 3).manniskorna.omsorg).toBe(0);
    expect(reputation(log(["skadade-manniska", 0], ["gottgjorde", 1]), 1).manniskorna.omsorg).toBeLessThan(0);
  });

  it("klanen väger det klanen håller viktigt dubbelt", () => {
    const l: DeedEntry[] = [{ deed: "holl-tyst", night: 0 }];
    expect(reputation(l, 0, "nosferatu").klanen.diskretion).toBe(2);
    expect(reputation(l, 0, "brujah").klanen.diskretion).toBe(1);
  });

  it("spelaren läser ord, inte tal", () => {
    const l = log(["holl-ord", 0], ["talade-sanning", 1]);
    expect(circleLine("hovet", reputation(l, 1), true)).toBe("Hovet håller dig för pålitlig och modig.");
    expect(circleLine("gatan", reputation(l, 1), false)).toContain("ingen där har en mening");
  });
});

describe("epitet: viskat, fäst, buret, blekt, borta, förlorat", () => {
  it("en handling viskar, två nätter fäster, och den som ger det har ett namn", () => {
    let recs: EpithetRecord[] = [];
    const l1 = log(["holl-ord", 0], ["holl-ord", 0]);
    let step = epithetStep(recs, l1, 0);
    expect(step.records.find((r) => r.id === "haller-ord")?.state).toBe("viskat");
    recs = step.records;
    step = epithetStep(recs, log(["holl-ord", 0], ["holl-ord", 0], ["holl-ord", 1]), 1);
    const r = step.records.find((x) => x.id === "haller-ord")!;
    expect(r.state).toBe("fast");
    const ev = step.events.find((e) => e.id === "haller-ord")!;
    expect(epithetNotice(ev)).toBe("En harpya kallar dig ”Den som håller sitt ord”, och det har fäst.");
  });

  it("utan förstärkning bleknar det, och sedan är det borta", () => {
    const recs: EpithetRecord[] = [{ id: "haller-ord", state: "fast", since: 0, reinforced: 0 }];
    const l = log(["holl-ord", 0]);
    const a = epithetStep(recs, l, 15);
    expect(a.records[0]!.state).toBe("blekt");
    const b = epithetStep(a.records, l, 29);
    expect(b.records.find((r) => r.id === "haller-ord")).toBeUndefined();
    expect(b.events[0]!.kind).toBe("borta");
  });

  it("en handling rakt emot tar det, och ett ärr kan fästa efter en enda tung handling", () => {
    const recs: EpithetRecord[] = [{ id: "haller-ord", state: "buret", since: 0, reinforced: 2 }];
    const l = log(["holl-ord", 0], ["holl-ord", 2], ["vagrade-betala", 3], ["vagrade-betala", 3]);
    const s = epithetStep(recs, l, 3);
    expect(s.records.find((r) => r.id === "haller-ord")?.state).toBe("forlorat");
    const scar = epithetStep([], log(["vagrade-betala", 0], ["brot-lofte", 0]), 0, {});
    expect(scar.records.find((r) => r.id === "ordbrytaren")?.state).toBe("fast");
  });

  it("varje epitet har en text för kvinna och man, en givare och något som tar det", () => {
    for (const e of Object.values(EPITHETS)) {
      expect(e.text.kvinna.length).toBeGreaterThan(3);
      expect(e.giver.length).toBeGreaterThan(3);
      expect(e.lostBy.length).toBeGreaterThan(0);
    }
  });
});

describe("statusar har ett slut", () => {
  it("i ropet efter tre offentliga handlingar, med hur det tar slut", () => {
    const s = statuses({
      now: 3,
      log: log(["holl-ord", 1], ["talade-sanning", 2], ["sedd-i-salongen", 3]),
      standing: "guest",
      markers: { positive: 0, negative: 0 },
    });
    expect(s.map((x) => x.id)).toEqual(expect.arrayContaining(["gast", "i-ropet"]));
    expect(s.find((x) => x.id === "i-ropet")!.left).toBe("om 3 nätter utan något offentligt");
  });

  it("onåd, favorit, skuld, misstanke och bortglömd", () => {
    const s = statuses({
      now: 20,
      log: log(["brot-maskeraden", 18], ["holl-ord", 1]),
      standing: "recognized",
      markers: { positive: 0, negative: 2 },
      favorites: [{ name: "Henrietta Löwe", attitude: 3 }],
      debts: ["Carl Holm"],
    });
    const ids = s.map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["erkand", "i-onad", "favorit", "skuldsatt", "misstankt"]));
    expect(ids).not.toContain("bortglomd");
    const quiet = statuses({
      now: 30,
      log: log(["holl-ord", 1]),
      standing: "recognized",
      markers: { positive: 0, negative: 0 },
    });
    expect(quiet.map((x) => x.id)).toContain("bortglomd");
  });
});

describe("rykten sprids, växer, matas, motsägs och dör", () => {
  it("ett offentligt rykte når nästa krets och växer på vägen", () => {
    const r = rumors(log(["jagade-bland-utsatta", 0], ["jagade-bland-utsatta", 1]), 2);
    expect(r).toHaveLength(1);
    expect(r[0]!.circles.length).toBeGreaterThan(1);
    expect(r[0]!.claim).not.toBe(DEEDS["jagade-bland-utsatta"].rumor[0]);
  });

  it("en handling som går emot ryktet sänker det, och utan näring dör det", () => {
    const fed = rumors(log(["skyddade-manniska", 0]), 1);
    expect(fed[0]!.strength).toBe(2);
    expect(rumors(log(["skyddade-manniska", 0], ["skadade-manniska", 1]), 1)).toHaveLength(0);
    expect(rumors(log(["skyddade-manniska", 0]), 6)).toHaveLength(0);
  });

  it("privata handlingar föder inga rykten", () => {
    expect(rumors(log(["holl-tyst", 0]), 1)).toEqual([]);
  });
});

describe("handlingar ur berättelsernas effekter", () => {
  it("statusmarkörer, följder och uttryckliga handlingar blir handlingar", () => {
    const d = deedsFromEffects([
      { type: "standing", label: "Ärlig inför hovet", positive: true, event: "x" },
      { type: "affected", key: "brodet.granden", kind: "skada" },
      { type: "affected", key: "hassan.kaffet", kind: "hjalp" },
      { type: "affected", key: "hassan.svek.tog-emot", kind: "hjalp" },
      { type: "deed", deed: "gav-gava" },
    ]).map((x) => x.deed);
    expect(d).toEqual([
      "talade-sanning",
      "jagade-bland-utsatta",
      "skyddade-manniska",
      "gottgjorde",
      "gav-gava",
    ]);
  });
});
