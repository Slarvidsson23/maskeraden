// Spelledningens förhandsgranskning av stories: så ser ett läge ut för olika sorters roller.
//
//   POST /staff/stories                                  Alla stories med lägen och tråd
//   POST /staff/stories/preview { storyId, nodeId, profile, flags?, knowledge? }
//   POST /staff/playtest { storyId, role, picks?, seed? }  Provspela ett helt förlopp med en provroll
//   POST /staff/warnings                                   Provspelets varningar över alla berättelser
//
// Profilerna är påhittade rollpersoner. Ingen riktig rollperson läses, och inget skrivs.
import {
  EMPTY_WORLD,
  playthrough,
  storyWarnings,
  TEST_ROLES,
  storyAvailable,
  validateStory,
  viewNode,
  type Condition,
  type Sheet,
  type StoryContext,
} from "../../../packages/rules-engine/src/index.ts";
import { STORIES, storyById } from "../../../packages/content/src/index.ts";
import { json, problem } from "../_shared/http.ts";

const BASE: Sheet = {
  kind: "vampire",
  attributes: {
    strength: 2,
    dexterity: 2,
    stamina: 2,
    charisma: 2,
    manipulation: 2,
    appearance: 2,
    perception: 2,
    intelligence: 2,
    wits: 2,
  },
  abilities: { alertness: 1, empathy: 1, streetwise: 1, subterfuge: 1, investigation: 1 },
  disciplines: {},
  willpowerPerm: 4,
  willpowerCur: 4,
  bloodCur: 7,
  humanity: 7,
  generation: 13,
};

/** Påhittade roller som visar hur valen ser ut från olika håll. */
export const PROFILES: Record<string, { label: string; clan: string; sheet: Sheet }> = {
  ny: { label: "Ny Brujah utan Disciplines", clan: "brujah", sheet: BASE },
  hungrig: { label: "Hungrig ny Brujah (2 blod)", clan: "brujah", sheet: { ...BASE, bloodCur: 2 } },
  auspex: {
    label: "Toreador med Auspex 3",
    clan: "toreador",
    sheet: { ...BASE, disciplines: { auspex: 3, presence: 1, celerity: 1 } },
  },
  dominate: {
    label: "Ventrue med Dominate 3",
    clan: "ventrue",
    sheet: { ...BASE, disciplines: { dominate: 3, fortitude: 1, presence: 1 } },
  },
};

const describe = (c: Condition): string => {
  switch (c.type) {
    case "trait":
      return `${c.ref} ≥ ${c.min}`;
    case "flag":
      return `flagga ${c.key}${c.value === false ? " saknas" : ""}`;
    case "knows":
      return `vet ${c.key}${c.value === false ? " inte" : ""}`;
    case "holds":
      return `har beviset ${c.key}${c.value === false ? " inte" : ""}`;
    case "npc":
      return `${c.npc}${c.min !== undefined ? ` ≥ ${c.min}` : ""}${c.max !== undefined ? ` ≤ ${c.max}` : ""}${c.mark ? ` minns ${c.mark}` : ""}`;
    case "scenario":
      return `${c.scenario}${c.status ? ` är ${c.status.join("/")}` : ""}${c.turned ? ` efter vändpunkten ${c.turned}` : ""}`;
    case "season":
      return `säsong${c.min ? ` ≥ ${c.min}` : ""}${c.legacy ? ` med arvet ${c.legacy}` : ""}`;
    case "office":
      return `${c.office}: ${c.holder.join("/")}`;
    case "business":
      return `äger ${c.slug}${c.minLoyalty !== undefined ? `, lojalitet ≥ ${c.minLoyalty}` : ""}${c.maxLoyalty !== undefined ? `, lojalitet ≤ ${c.maxLoyalty}` : ""}`;
    default:
      return c.type;
  }
};

export function previewRoutes(path: string, b: Record<string, unknown>): Response | null {
  if (path === "/playtest") {
    const story = typeof b.storyId === "string" ? storyById(b.storyId) : undefined;
    if (!story) return problem("NOT_FOUND", "Storyn finns inte.");
    const role = TEST_ROLES.find((r) => r.id === b.role) ?? TEST_ROLES[0]!;
    const picks: Record<number, string> = {};
    if (b.picks && typeof b.picks === "object")
      for (const [k, v] of Object.entries(b.picks as Record<string, unknown>))
        if (/^\d+$/.test(k) && typeof v === "string") picks[Number(k)] = v.slice(0, 60);
    const seed = Number.isInteger(b.seed) ? Number(b.seed) : 1;
    return json({
      roles: TEST_ROLES.map((r) => ({ id: r.id, label: r.label, tests: r.tests })),
      role: role.id,
      ...playthrough(story, role, picks, seed),
      warnings: storyWarnings([story]),
    });
  }
  if (path === "/warnings") return json(storyWarnings(STORIES));
  if (path === "/stories") {
    return json(
      STORIES.map((s) => ({
        id: s.id,
        title: s.title,
        area: s.area,
        hours: s.hours,
        thread: s.thread ?? null,
        scenario: s.scenario ?? null,
        requires: (s.requires ?? []).map(describe),
        nodes: Object.keys(s.nodes),
        problems: validateStory(s),
      })),
    );
  }
  if (path === "/stories/preview") {
    const story = typeof b.storyId === "string" ? storyById(b.storyId) : undefined;
    if (!story) return problem("NOT_FOUND", "Storyn finns inte.");
    const nodeId = typeof b.nodeId === "string" && story.nodes[b.nodeId] ? b.nodeId : story.entry;
    const profile = PROFILES[String(b.profile)] ?? PROFILES.ny!;
    const list = (v: unknown) =>
      typeof v === "string"
        ? v
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean)
        : [];
    const ctx: StoryContext = {
      sheet: profile.sheet,
      clan: profile.clan,
      selfControl: 3,
      flags: Object.fromEntries(list(b.flags).map((f) => [f, true])),
      world: {
        ...EMPTY_WORLD,
        knowledge: list(b.knowledge),
        scenarios: story.scenario ? { [story.scenario]: { status: "active", clocks: {} } } : {},
      },
    };
    const node = story.nodes[nodeId]!;
    return json({
      profile: profile.label,
      available: storyAvailable(story, ctx),
      view: viewNode(story, nodeId, ctx),
      // Alla texter i läget, med villkor, så att spelledningen ser varianterna som ingen profil når.
      variants: (node.variants ?? []).map((v) => ({ when: v.when.map(describe), text: v.text })),
      choices: node.choices.map((c) => ({
        id: c.id,
        label: c.label,
        requires: (c.requires ?? []).map(describe),
        themes: c.themes ?? [],
        roll: c.roll ? `${c.roll.pool.join(" + ")} mot ${c.roll.difficulty}` : null,
        outcomes: Object.entries(c.outcomes).map(([k, o]) => ({
          kind: k,
          next: o?.next,
          text: o?.text ?? null,
          effects: (o?.effects ?? []).map((e) => e.type),
        })),
      })),
      profiles: Object.entries(PROFILES).map(([id, p]) => ({ id, label: p.label })),
    });
  }
  return null;
}
