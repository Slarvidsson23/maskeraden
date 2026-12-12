/**
 * Platsens läge i natt: varför en plats är aktuell. Kartan, platslistan och fliken Platser läser samma läge, så att
 * spelaren ser vad som väntar var utan att själv föra ihop berättelselistan med kartan (genomspelningarna
 * 12 december: "låt kartan visa vad spelaren känner till och varför en plats spelar roll i natt").
 */
import type { StoryListItem } from "./city.ts";

export type PlaceState = "trad" | "vantar" | "berattelser" | "tyst";

export interface PlaceNow {
  state: PlaceState;
  /** En mening om varför platsen ligger där den ligger. */
  reason: string;
  /** Hur många berättelser som är öppna här i natt. */
  count: number;
  /** Det billigaste att göra här, i timmar, eller null. */
  cheapest: number | null;
}

const RANK: Record<PlaceState, number> = { trad: 0, vantar: 1, berattelser: 2, tyst: 3 };

/** Läget för varje plats, nyckel = platsens slug. */
export function placesNow(
  slugs: readonly string[],
  stories: readonly StoryListItem[] | null | undefined,
): Record<string, PlaceNow> {
  const open = (stories ?? []).filter((s) => s.status === "open" && s.place?.slug);
  // Trådens nästa steg: det öppna steget med lägst nummer.
  const thread = open
    .filter((s) => s.thread)
    .sort((a, b) => (a.thread!.step ?? 0) - (b.thread!.step ?? 0))
    .find((s) => !(s.thread!.step === 1 && open.some((o) => o.thread && o.thread.step > 1)));
  const out: Record<string, PlaceNow> = {};
  for (const slug of slugs) {
    const here = open.filter((s) => s.place!.slug === slug);
    const talk = here.find((s) => s.conversation);
    const tales = here.filter((s) => !s.conversation);
    const cheapest = here.length ? Math.min(...here.map((s) => s.hours)) : null;
    if (thread && thread.place!.slug === slug)
      out[slug] = {
        state: "trad",
        reason: `Nästa i ${thread.thread!.title}: ${thread.title}.`,
        count: here.length,
        cheapest,
      };
    else if (talk)
      out[slug] = {
        state: "vantar",
        reason: `${talk.conversation!.npc} går att tala med här.`,
        count: here.length,
        cheapest,
      };
    else if (tales.length)
      out[slug] = {
        state: "berattelser",
        reason:
          tales.length === 1
            ? `${tales[0]!.title} utspelar sig här.`
            : `${tales.length} berättelser utspelar sig här i natt.`,
        count: here.length,
        cheapest,
      };
    else out[slug] = { state: "tyst", reason: "Inget som väntar här i natt.", count: 0, cheapest: null };
  }
  return out;
}

/** Ordningen i listan: tråden först, sedan där någon väntar, sedan flest berättelser. Stabil inom samma läge. */
export function byRelevance<T extends { slug: string }>(
  places: readonly T[],
  now: Record<string, PlaceNow>,
): T[] {
  return [...places]
    .map((p, i) => ({ p, i }))
    .sort((a, b) => {
      const x = now[a.p.slug];
      const y = now[b.p.slug];
      return (
        RANK[x?.state ?? "tyst"] - RANK[y?.state ?? "tyst"] || (y?.count ?? 0) - (x?.count ?? 0) || a.i - b.i
      );
    })
    .map(({ p }) => p);
}

export const STATE_LABEL: Record<PlaceState, string> = {
  trad: "Din tråd",
  vantar: "Någon här",
  berattelser: "I natt",
  tyst: "Lugnt",
};
