import { describe, expect, it } from "vitest";
import { fromHash, type NavOrigin, parseTarget, rememberOrigin, restoreOrigin, toHash } from "./lib/route.ts";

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

// Omtestet 7 december, NG1: Tillbaka ger fokus åt genvägen som skickade spelaren vidare.
describe("NG1 fokus vid Tillbaka", () => {
  it("sparar genvägen och hittar den igen när vyn har ritats om", async () => {
    document.body.innerHTML = "<main><h1>I natt</h1><button>Snön på kajen · visa scenkort</button></main>";
    window.history.replaceState(null, "", "#/i-natt");
    document.querySelector("button")!.focus();
    rememberOrigin();
    const origin = window.history.state as NavOrigin;
    expect(origin.text).toBe("Snön på kajen · visa scenkort");
    // Vyn ritas om: en ny knapp med samma namn.
    document.body.innerHTML = "<main><h1>I natt</h1><button>Snön på kajen · visa scenkort</button></main>";
    restoreOrigin(origin);
    await new Promise((r) => setTimeout(r, 150));
    expect(document.activeElement?.textContent).toBe("Snön på kajen · visa scenkort");
  });
  it("faller tillbaka på vyns rubrik när genvägen inte finns kvar", async () => {
    document.body.innerHTML = "<main><h1>I natt</h1></main>";
    restoreOrigin({ text: "Något som är borta" });
    await new Promise((r) => setTimeout(r, 1700));
    expect(document.activeElement?.tagName).toBe("H1");
  });
  it("ett namngivet mål i en vy (mal-*) går att landa på (genomspelningen 12 dec)", () => {
    expect(parseTarget("view:haven#mal-tillhall")).toEqual({
      kind: "view",
      view: "haven",
      item: "mal-tillhall",
    });
    expect(fromHash("#/hov/mal-presentation").item).toBe("mal-presentation");
  });
  it("Tillbaka återger läsläget i listan", async () => {
    document.body.innerHTML = "<main><h1>Staden</h1></main>";
    window.history.replaceState(null, "", "#/karta");
    (document.activeElement as HTMLElement | null)?.blur();
    Object.defineProperty(window, "scrollY", { value: 640, configurable: true });
    rememberOrigin();
    expect((window.history.state as NavOrigin).y).toBe(640);
  });
});

describe("scenens sista sida har en egen adress (genomspelningarna 12 dec)", () => {
  it("slut-<id> står i adressen och läses tillbaka", () => {
    expect(toHash("map", undefined, "slut-kaffe-at-nattvakten")).toBe("#/karta/slut-kaffe-at-nattvakten");
    expect(fromHash("#/karta/slut-kaffe-at-nattvakten")).toEqual({
      view: "map",
      item: "slut-kaffe-at-nattvakten",
    });
  });
});
