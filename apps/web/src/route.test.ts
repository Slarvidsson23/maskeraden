import { describe, expect, it } from "vitest";
import { fromHash, parseTarget, toHash } from "./lib/route.ts";

describe("adresser", () => {
  it("vy och flik åt båda hållen", () => {
    expect(toHash("inbox", "calendar")).toBe("#/inkorg/kalender");
    expect(fromHash("#/inkorg/kalender")).toEqual({ view: "inbox", tab: "calendar" });
    expect(toHash("tonight")).toBe("#/i-natt");
    expect(fromHash("#/i-natt")).toEqual({ view: "tonight", tab: undefined });
  });

  it("en okänd adress ger ingen vy", () => {
    expect(fromHash("#/hemligt/rum")).toEqual({ view: undefined, tab: undefined });
    expect(fromHash("")).toEqual({ view: undefined, tab: undefined });
  });
});

describe("mål för genvägar (M1)", () => {
  it("ett ställe i vyn står i adressen och läses tillbaka", () => {
    expect(toHash("map", undefined, "story-fn-nadja")).toBe("#/karta/story-fn-nadja");
    expect(fromHash("#/karta/story-fn-nadja")).toEqual({
      view: "map",
      tab: undefined,
      item: "story-fn-nadja",
    });
    expect(toHash("inbox", "calendar", "event-abc")).toBe("#/inkorg/kalender/event-abc");
    expect(fromHash("#/inkorg/kalender/event-abc")).toEqual({
      view: "inbox",
      tab: "calendar",
      item: "event-abc",
    });
  });

  it("ett ställe som inte ser ut som ett ställe släpps", () => {
    expect(toHash("map", undefined, "<script>")).toBe("#/karta");
    expect(fromHash("#/karta/..%2F")).toEqual({ view: "map", tab: undefined });
  });

  it("genvägar läses som mål", () => {
    expect(parseTarget("view:map#story-x")).toEqual({ kind: "view", view: "map", item: "story-x" });
    expect(parseTarget("inbox:calendar")).toEqual({ kind: "inbox", tab: "calendar" });
    expect(parseTarget("person:nadja")).toEqual({ kind: "person", slug: "nadja" });
    expect(parseTarget("view:finnsinte")).toEqual({ kind: "view", view: "tonight" });
  });
});
