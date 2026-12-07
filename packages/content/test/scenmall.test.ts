/**
 * Scenmallen (M6 efter granskningen). Varje val som spelaren gör ska säga vad rollen försöker uppnå (avsikt), och
 * en berättelse ska ha något som startar den. De val som saknade avsikt när kontrollen infördes står i en
 * baslinje: den får bara krympa. Ett nytt val utan avsikt stoppas.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STORIES } from "../src/stories.ts";

const baseline = new Set<string>(
  JSON.parse(readFileSync(new URL("./scenmall-baslinje.json", import.meta.url), "utf8")) as string[],
);

function missingIntent(): string[] {
  const out: string[] = [];
  for (const s of STORIES)
    for (const n of Object.values(s.nodes))
      for (const c of n.choices) {
        // Ett ensamt "gå vidare" utan följd behöver ingen avsikt.
        const bare =
          n.choices.length === 1 && Object.values(c.outcomes).every((o) => !o || !(o.effects ?? []).length);
        if (!bare && !c.intent) out.push(`${s.id}/${n.id}/${c.id}`);
      }
  return out;
}

describe("scenmallen (M6)", () => {
  it("inga nya val utan avsikt", () => {
    expect(missingIntent().filter((k) => !baseline.has(k))).toEqual([]);
  });

  it("baslinjen krymper: det som har fått en avsikt tas bort ur listan", () => {
    const now = new Set(missingIntent());
    expect([...baseline].filter((k) => !now.has(k))).toEqual([]);
  });
});
