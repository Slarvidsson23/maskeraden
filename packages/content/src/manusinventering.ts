/**
 * Manusinventeringen (korrigeringsplanen 12 december): en rad per val i varje nod, med det som går att läsa ur
 * manuset. Handlingen, vem som berörs, vad rollen riskerar, vilka fakta som sparas, var det syns nästa gång och hur
 * grenen prövas. Det som inte går att läsa ur koden (vad den berörda själv vill) står i följderna, när författaren
 * har skrivit dem; saknas en följd för den som drabbas av en synd säger raden det.
 *
 * Inventeringen skrivs till docs/manusinventering.md med `pnpm manus`. Ett test håller filen i takt med manuset.
 */
import type { Condition, Effect, Story } from "../../rules-engine/src/index.ts";
import { wantOf } from "./vill.ts";

export interface ManusRow {
  story: string;
  title: string;
  node: string;
  choice: string;
  /** Handlingen, som spelaren ser den. */
  action: string;
  /** Vem som berörs: följdernas personer, bifigurer och de som står i scenen. */
  affected: string[];
  /** Vad de berörda själva vill, där det är skrivet (vill.ts). */
  wants: string[];
  /** Vad rollen riskerar: valets risk och synden. */
  risk: string;
  /** Vilka fakta som sparas: flaggor, kunskaper, följder, löften. */
  saved: string[];
  /** Var det syns nästa gång: berättelser vars krav eller varianter läser det som sparas. */
  next: string[];
  /** Hur grenen prövas: samvete, slag, eller bara val. */
  test: string;
  /** En synd utan följd för den som drabbas. */
  gap: boolean;
}

function flatten(effects: readonly Effect[]): Effect[] {
  return effects.flatMap((e) => (e.type === "later" ? [e, ...flatten(e.effects)] : [e]));
}

function keysOf(e: Effect): string[] {
  switch (e.type) {
    case "flag":
      return [e.key];
    case "affected":
      return [e.key];
    case "knowledge":
    case "evidence":
    case "insight":
      return [e.key];
    case "lore":
      return [e.id];
    case "unless":
      return [e.flag, ...(e.renegotiated ? [e.renegotiated] : [])];
    default:
      return [];
  }
}

function conditionKeys(c: Condition): string[] {
  switch (c.type) {
    case "flag":
    case "knows":
      return [c.key];
    case "any":
      return c.of.flatMap(conditionKeys);
    default:
      return [];
  }
}

/** Vilka nycklar varje berättelse läser, i krav på berättelsen, valen eller texternas varianter. */
function readers(stories: readonly Story[]): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const add = (key: string, story: string) => {
    if (!out.has(key)) out.set(key, new Set());
    out.get(key)!.add(story);
  };
  for (const s of stories) {
    for (const c of s.requires ?? []) for (const k of conditionKeys(c)) add(k, s.id);
    for (const n of Object.values(s.nodes)) {
      for (const v of n.variants ?? [])
        for (const c of v.when) for (const k of conditionKeys(c)) add(k, s.id);
      for (const ch of n.choices)
        for (const c of ch.requires ?? []) for (const k of conditionKeys(c)) add(k, s.id);
    }
  }
  return out;
}

export function manusRows(stories: readonly Story[]): ManusRow[] {
  const read = readers(stories);
  const rows: ManusRow[] = [];
  for (const s of stories)
    for (const n of Object.values(s.nodes))
      for (const c of n.choices) {
        const effects = flatten(Object.values(c.outcomes).flatMap((o) => o?.effects ?? []));
        const persons = new Set<string>();
        for (const e of effects) {
          if (e.type === "affected") persons.add(e.person);
          if (e.type === "npc" || e.type === "relation") persons.add(e.npc);
        }
        for (const p of n.present ?? []) persons.add(p);
        const saved = [...new Set(effects.flatMap(keysOf))];
        const next = [
          ...new Set(saved.flatMap((k) => [...(read.get(k) ?? [])]).filter((id) => id !== s.id)),
        ].sort();
        const sin = c.sin ?? Object.values(c.outcomes).find((o) => o?.sin)?.sin ?? null;
        const risk = [c.risk, sin ? `Synd ${sin.level}: ${sin.act}` : null].filter(Boolean).join(" ");
        rows.push({
          story: s.id,
          title: s.title,
          node: n.id,
          choice: c.id,
          action: c.label,
          affected: [...persons],
          wants: [...new Set([...persons].flatMap((p) => wantOf(p) ?? []))],
          risk,
          saved,
          next,
          test: sin ? "samvete" : c.roll ? "slag" : "val",
          gap: !!sin && !effects.some((e) => e.type === "affected"),
        });
      }
  return rows;
}

const cell = (t: string) => t.replace(/\|/g, "/").replace(/\s+/g, " ").trim() || "–";

/** Inventeringen som ett dokument: en tabell per berättelse, och överst en sammanfattning av luckorna. */
export function manusMarkdown(stories: readonly Story[]): string {
  const rows = manusRows(stories);
  const gaps = rows.filter((r) => r.gap);
  const out: string[] = [
    "# Manusinventering",
    "",
    "Genererad ur manuset med `pnpm manus`. Ändra inte för hand. En rad per val: handlingen, vem som berörs och vad de själva vill (utkast i packages/content/src/vill.ts), vad rollen riskerar, vilka fakta som sparas, var det syns nästa gång och hur grenen prövas.",
    "",
    `${stories.length} berättelser, ${rows.length} val. ${rows.filter((r) => r.test === "samvete").length} val prövar samvetet; ${gaps.length} av dem saknar en följd för den som drabbas.`,
    "",
    `${rows.filter((r) => r.affected.length > 0 && r.wants.length === 0).length} val berör någon vars vilja inte är skriven.`,
    "",
    "## Synder utan följd för den drabbade",
    "",
    ...(gaps.length
      ? gaps.map((g) => `- ${g.title} (${g.story}/${g.node}/${g.choice}): ${cell(g.action)}`)
      : ["Inga."]),
    "",
  ];
  for (const s of stories) {
    const mine = rows.filter((r) => r.story === s.id);
    if (mine.length === 0) continue;
    out.push(
      `## ${s.title} (${s.id})`,
      "",
      "| Nod | Handling | Berörd | Vill | Risk | Sparas | Syns nästa gång | Prövas |",
      "|---|---|---|---|---|---|---|---|",
    );
    for (const r of mine)
      out.push(
        `| ${r.node} | ${cell(r.action)} | ${cell(r.affected.join(", "))} | ${cell(r.wants.join(" "))} | ${cell(r.risk)} | ${cell(r.saved.join(", "))} | ${cell(r.next.join(", "))} | ${r.test}${r.gap ? " (saknar följd)" : ""} |`,
      );
    out.push("");
  }
  return out.join("\n");
}
