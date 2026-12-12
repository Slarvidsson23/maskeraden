import { describe, expect, it } from "vitest";
import type { StoryListItem } from "./lib/city.ts";
import { byRelevance, placesNow } from "./lib/platslage.ts";

const st = (o: Partial<StoryListItem> & { id: string; slug: string }): StoryListItem =>
  ({
    title: o.id,
    teaser: "",
    area: "",
    hours: 1,
    thread: null,
    status: "open",
    place: { slug: o.slug, name: o.slug, here: false },
    ...o,
  }) as StoryListItem;

describe("platsens läge i natt (genomspelningarna 12 dec)", () => {
  const slugs = ["varvet", "kaj-4", "sista-skiftet", "stadsarkivet"];
  const stories = [
    st({
      id: "nadja",
      slug: "sista-skiftet",
      thread: { id: "fn", title: "Första natten", step: 1, invitation: "" },
    }),
    st({
      id: "hund",
      title: "Hamnens hund",
      slug: "kaj-4",
      thread: { id: "fn", title: "Första natten", step: 6, invitation: "" },
    }),
    st({ id: "kranen", slug: "varvet" }),
    st({ id: "tove", slug: "stadsarkivet", conversation: { npc: "Tove Svarte", here: false }, hours: 0 }),
  ];
  const now = placesNow(slugs, stories);
  it("trådens senare steg går före öppningen som står kvar", () => {
    expect(now["kaj-4"]!.state).toBe("trad");
    expect(now["kaj-4"]!.reason).toBe("Nästa i Första natten: Hamnens hund.");
    expect(now["sista-skiftet"]!.state).toBe("berattelser");
  });
  it("någon att tala med, och billigaste kostnaden", () => {
    expect(now["stadsarkivet"]!.state).toBe("vantar");
    expect(now["stadsarkivet"]!.cheapest).toBe(0);
  });
  it("listan sorteras efter läget", () => {
    const sorted = byRelevance(
      slugs.map((slug) => ({ slug })),
      now,
    ).map((p) => p.slug);
    expect(sorted).toEqual(["kaj-4", "stadsarkivet", "varvet", "sista-skiftet"]);
  });
  it("en plats utan något i natt säger det", () => {
    expect(placesNow(["vantsalen"], stories)["vantsalen"]).toMatchObject({ state: "tyst", count: 0 });
  });
});
