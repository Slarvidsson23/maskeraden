import { describe, expect, it } from "vitest";
import { CLAN_CHOICES, CLAN_LINES } from "../src/klan.ts";
import { storyById } from "../src/stories.ts";

describe("klanen i berättelserna", () => {
  it("varje rad hör till en scen som finns, och varje klan har sin egen rad i varje", () => {
    for (const [id, node, lines] of CLAN_LINES) {
      const s = storyById(id);
      expect(s, id).toBeDefined();
      expect(s!.nodes[node], `${id}/${node}`).toBeDefined();
      expect(Object.keys(lines).sort(), id).toEqual(["brujah", "nosferatu", "toreador", "ventrue"]);
      const texts = (s!.nodes[node]!.notices ?? []).map((n) => n.text);
      for (const t of Object.values(lines)) expect(texts).toContain(t);
    }
  });

  it("klanens egna val finns i berättelsen och kräver klanen", () => {
    const clans = new Set<string>();
    for (const [id, node, choice] of CLAN_CHOICES) {
      const c = storyById(id)!.nodes[node]!.choices.find((x) => x.id === choice.id);
      expect(c, `${id}/${choice.id}`).toBeDefined();
      const req = (c!.requires ?? []).find((r) => r.type === "clan");
      expect(req, choice.id).toBeDefined();
      if (req && req.type === "clan") req.clans.forEach((k) => clans.add(k));
    }
    expect([...clans].sort()).toEqual(["brujah", "nosferatu", "toreador", "ventrue"]);
  });
});
