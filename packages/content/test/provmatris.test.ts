import { describe, expect, it } from "vitest";
import type { Choice, Story } from "../../rules-engine/src/index.ts";
import { STORIES } from "../src/index.ts";

/**
 * Provmatrisen ur den redaktionella genomgången 13 december: vid varje avgörande beslut ska en roll utan rätt klan,
 * disciplin, språk eller föremål ändå ha tre ärliga sätt att agera. Ett tidigare val (en flagga eller ett arv) får
 * öppna ett av dem, för det har spelaren själv gjort. Två val räknas som samma mål om de leder till samma nod med
 * samma följder; "samma mål med extra tärningar räknas fortfarande som samma utväg".
 *
 * Transport, omställning och korta berättelsepassager räknas inte. Listan nedan är krönikans vändpunkter, del I–IV.
 */
const VANDPUNKTER: readonly string[] = [
  // Del I
  "vagen-till-borgen/passet",
  "vagen-till-borgen/bakhallet",
  "middagen/middagen",
  "middagen/uppenbarelsen",
  "middagen/striden",
  "borgen/forhoret",
  "lejonet/konspiratorerna",
  "lejonet/planen",
  "valet/grundarna",
  "valet/jadviga",
  "valet/japheth",
  "valet/tradgarden",
  "valet/kyssen",
  // Del II
  "kallelsen/uppdraget",
  "spaaret-i-rom/toby",
  "spaaret-i-rom/cloaca-saljer",
  "spaaret-i-rom/mario-kartan",
  "vagen-till-klostret/byn",
  "vagen-till-klostret/vagen",
  "vagen-till-klostret/kvittot",
  "svarta-klostret/reglerna",
  "svarta-klostret/marianna",
  "overfarten/dimman",
  "overfarten/segern",
  "london-1666/buren",
  "london-1666/sangen",
  "branden/branden",
  "branden/ludgate",
  // Del III
  "justitiarien/marcel",
  "kammarherren/samtalet",
  "viskgalleriet/konservatoriet",
  "rattslottet/teatern",
  "bryggeriet/kontoret",
  "bryggeriet/tradgarden",
  "bryggeriet/huvudboken",
  "festen/dunlop",
  "anfallet/natten",
  "kryptan/nedgangen",
  "kryptan/oppna",
  "stjarnkartan/aren",
  "stjarnkartan/kartan",
  "kairo/huset",
  "kairo/rossellini",
  "alexandria/lilim",
  "vagen-till-luxor/oknen",
  "vagen-till-luxor/luxor",
  "eldhovet/forsta",
  "eldhovet/schacket",
  "lasarus-grav/blodet",
  // Del IV
  "sjukhuset/avdelningen",
  "sjukhuset/vaknar",
  "massan/kyrkan",
  "massan/trappan",
  "roda-mattan/klubben",
  "roda-mattan/razzian",
  "banken/natten",
  "banken/kvallen",
  "trettio-ar/teresa",
  "trettio-ar/kriget",
  "hamnen/kajen",
  "hamnen/efter",
  "rattegangen/aren",
  "rattegangen/ladan",
  "kyrkan/kyrkan",
  "kyrkan/kyssen",
  "genevra/aren",
  "genevra/sanningen",
  "kulten/tunneln",
  "kulten/planen",
  "kulten/lagerhuset",
  "till-var-och-en-som-segrar/kriget",
  "till-var-och-en-som-segrar/ritualen",
  "till-var-och-en-som-segrar/slutet",
];

/** Krav som rollen bär med sig från skapandet, inte från sina val: klan och discipliner, språk, gods och föremål. */
const MEDFODDA = new Set(["trait", "language", "estate", "item"]);

const grundval = (c: Choice): boolean => !(c.requires ?? []).some((r) => MEDFODDA.has(r.type));

/** Vart valet leder och vad det lämnar efter sig. Text, flytt och frisläppning räknas inte. */
const mal = (c: Choice): string =>
  JSON.stringify(
    Object.entries(c.outcomes)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, o]) => [
        k,
        o.next,
        o.sin ?? null,
        (o.effects ?? []).filter((e) => e.type !== "move" && e.type !== "release"),
      ]),
  );

const nod = (ref: string): { story: Story; choices: readonly Choice[] } => {
  const [sid, nid] = ref.split("/");
  const story = STORIES.find((s) => s.id === sid);
  const n = story?.nodes[nid!];
  if (!story || !n) throw new Error(`Vändpunkten ${ref} finns inte`);
  return { story, choices: n.choices };
};

describe("provmatrisen: tre mål vid varje vändpunkt", () => {
  it("alla vändpunkter finns", () => {
    for (const ref of VANDPUNKTER) expect(() => nod(ref), ref).not.toThrow();
  });

  it("varje vändpunkt har minst tre grundval med olika mål", () => {
    const fel: string[] = [];
    for (const ref of VANDPUNKTER) {
      const { choices } = nod(ref);
      const mål = new Set(choices.filter(grundval).map(mal));
      if (mål.size < 3) fel.push(`${ref}: ${mål.size} mål (${choices.map((c) => c.id).join(", ")})`);
    }
    expect(fel).toEqual([]);
  });

  it("varje vändpunkt har ett val som inte kräver något tidigare", () => {
    for (const ref of VANDPUNKTER) {
      const { choices } = nod(ref);
      expect(
        choices.some((c) => !(c.requires ?? []).length),
        ref,
      ).toBe(true);
    }
  });
});
