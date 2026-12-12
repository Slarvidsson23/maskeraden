import { describe, expect, it } from "vitest";
import {
  hasMark,
  KNOWN_BEFORE,
  isPresent,
  npcReply,
  seedOf,
  situationOf,
  temporaryMark,
  type NpcProfile,
} from "../src/index.ts";

const p: NpcProfile = {
  slug: "test",
  role: "",
  voice: { tone: "", phrases: [], mannerisms: [] },
  values: [],
  opinions: [],
  goals: [],
  memories: [],
  scars: [],
  traits: [{ text: "Envis", duration: "kronisk" }],
  relations: [],
  presence: [{ place: "kaj-4", from: 22, to: 3 }],
  replies: {
    greeting: ["hej"],
    addressed: ["ja"],
    cold: ["gå"],
    warm: ["kul"],
    afraid: ["backar"],
    obeys: ["lyder"],
    awed: ["stirrar"],
    terrified: ["flyr"],
    resisted: ["märker"],
  },
  topics: [{ words: ["kortet"], replies: ["kortet är borta"], mark: "frågade om kortet" }],
};
const opts = (said = "") => ({ said, gameDate: "2026-12-06", seed: 7 });

describe("bifigurernas motor", () => {
  it("hälsar första gången och minns att ni har träffats", () => {
    expect(npcReply(p, "addressed", { attitude: 0, marks: [] }, opts())).toMatchObject({
      text: "hej",
      mark: "träffat",
    });
  });
  it("svarar kallt till den hon ogillar och varmt till den hon gillar", () => {
    expect(npcReply(p, "addressed", { attitude: -1, marks: ["träffat"] }, opts())?.text).toBe("gå");
    expect(npcReply(p, "addressed", { attitude: 2, marks: ["träffat"] }, opts())?.text).toBe("kul");
  });
  it("skräcken är tillfällig: hon är rädd resten av natten, inte nästa", () => {
    const r = npcReply(p, "terrified", { attitude: 0, marks: ["träffat"] }, opts());
    expect(r).toMatchObject({
      mode: "emote",
      text: "flyr",
      delta: -1,
      mark: temporaryMark("rädd", "2026-12-06"),
    });
    const mood = { attitude: -1, marks: ["träffat", r!.mark!] };
    expect(npcReply(p, "addressed", mood, opts())?.text).toBe("backar");
    expect(hasMark(mood, "rädd", "2026-12-07")).toBe(false);
  });
  it("ett ämne hon kan något om går före vanligt prat", () => {
    expect(npcReply(p, "question", { attitude: 0, marks: ["träffat"] }, opts("Var är kortet?"))?.mark).toBe(
      "frågade om kortet",
    );
  });
  it("finns på platsen över midnatt", () => {
    expect(isPresent(p, "kaj-4", 23)).toBe(true);
    expect(isPresent(p, "kaj-4", 2)).toBe(true);
    expect(isPresent(p, "kaj-4", 12)).toBe(false);
    expect(isPresent(p, "stadsmuseet", 23)).toBe(false);
  });
  it("samma indata ger samma svar", () => {
    expect(seedOf("abc")).toBe(seedOf("abc"));
    expect(situationOf("say", "Vem är du?")).toBe("question");
    expect(situationOf("introduce", "")).toBe("greeting");
  });
});

describe("fjärde omtestet: den som kände rollen innan", () => {
  const known: NpcProfile = { ...p, replies: { ...p.replies, known: ["du igen"] } };
  it("hälsar som en gammal bekant första gången", () => {
    expect(npcReply(known, "greeting", { attitude: 2, marks: [KNOWN_BEFORE] }, opts())).toMatchObject({
      text: "du igen",
      mark: "träffat",
    });
  });
  it("hälsar som vanligt utan minnet, och efter första mötet", () => {
    expect(npcReply(known, "greeting", { attitude: 2, marks: [] }, opts())?.text).toBe("hej");
    expect(
      npcReply(known, "greeting", { attitude: 2, marks: [KNOWN_BEFORE, "träffat"] }, opts())?.text,
    ).not.toBe("du igen");
  });
});

describe("ett ämne vid första mötet (Björns speltest 12 december)", () => {
  it("är också ett möte, så nästa replik är ingen hälsning", () => {
    const r = npcReply(p, "question", { attitude: 0, marks: [] }, opts("var är kortet?"));
    expect(r).toMatchObject({ text: "kortet är borta", mark: "frågade om kortet", met: true });
    const next = npcReply(
      p,
      "addressed",
      { attitude: 0, marks: ["frågade om kortet", "träffat"] },
      opts("hm"),
    );
    expect(next?.text).not.toBe("hej");
  });
  it("ett ämne utan eget minne sparar mötet direkt", () => {
    const q = { ...p, topics: [{ words: ["boken"], replies: ["boken är min"] }] };
    expect(npcReply(q, "question", { attitude: 0, marks: [] }, opts("boken?"))).toMatchObject({
      mark: "träffat",
    });
  });
});
