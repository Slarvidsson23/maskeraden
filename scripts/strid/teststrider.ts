/**
 * Teststrider: fyra klaner i tre styrkor, var och en mot alla, tusen gånger. Skriver en tabell i markdown.
 *
 *   node --experimental-strip-types scripts/strid/teststrider.ts > scripts/strid/resultat.md
 *
 * Slumpen är fröad, så att samma kod ger samma tabell. Striderna går till utslagen eller högst 30 turer.
 */
import {
  fight,
  WEAPONS,
  type Fighter,
  type Rng,
  type Sheet,
  type Tactic,
} from "../../packages/rules-engine/src/index.ts";

function seeded(seed: number): Rng {
  let s = seed >>> 0;
  return {
    d10() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (((t ^ (t >>> 14)) >>> 0) % 10) + 1;
    },
  };
}

type Level = "Ny" | "Erfaren" | "Äldre";
const LEVELS: Level[] = ["Ny", "Erfaren", "Äldre"];
const GEN: Record<Level, number> = { Ny: 13, Erfaren: 11, Äldre: 9 };
const BLOOD: Record<Level, number> = { Ny: 10, Erfaren: 12, Äldre: 14 };
const UP: Record<Level, number> = { Ny: 0, Erfaren: 1, Äldre: 2 };

interface Archetype {
  clan: string;
  who: string;
  attrs: { strength: number; dexterity: number; stamina: number; wits: number };
  abilities: Record<string, number>;
  /** Disciplinerna per nivå. */
  disc: Record<Level, Record<string, number>>;
  weapon: Record<Level, keyof typeof WEAPONS>;
  tactic: Tactic;
}

const ARCHETYPES: Archetype[] = [
  {
    clan: "Brujah",
    who: "slagskämpen från hamnen",
    attrs: { strength: 3, dexterity: 3, stamina: 3, wits: 2 },
    abilities: { brawl: 3, athletics: 2, melee: 1 },
    disc: {
      Ny: { potence: 1, celerity: 1 },
      Erfaren: { potence: 3, celerity: 2 },
      Äldre: { potence: 4, celerity: 3 },
    },
    weapon: { Ny: "hand", Erfaren: "hand", Äldre: "hand" },
    tactic: "anfall",
  },
  {
    clan: "Ventrue",
    who: "affärsmannen med käppsvärd",
    attrs: { strength: 2, dexterity: 2, stamina: 3, wits: 3 },
    abilities: { melee: 2, brawl: 1, athletics: 1 },
    disc: { Ny: { fortitude: 2 }, Erfaren: { fortitude: 3 }, Äldre: { fortitude: 5 } },
    weapon: { Ny: "kniv", Erfaren: "svard", Äldre: "svard" },
    tactic: "anfall",
  },
  {
    clan: "Toreador",
    who: "konstnären med kniv",
    attrs: { strength: 2, dexterity: 4, stamina: 2, wits: 3 },
    abilities: { melee: 2, athletics: 3, brawl: 1 },
    disc: { Ny: { celerity: 2 }, Erfaren: { celerity: 3 }, Äldre: { celerity: 5 } },
    weapon: { Ny: "kniv", Erfaren: "kniv", Äldre: "svard" },
    tactic: "forsiktig",
  },
  {
    clan: "Nosferatu",
    who: "den som väntar i tunneln",
    attrs: { strength: 3, dexterity: 3, stamina: 3, wits: 2 },
    abilities: { brawl: 3, athletics: 2, melee: 1 },
    disc: { Ny: { potence: 2 }, Erfaren: { potence: 3 }, Äldre: { potence: 4 } },
    weapon: { Ny: "hand", Erfaren: "kniv", Äldre: "kniv" },
    tactic: "vanta",
  },
];

function fighter(a: Archetype, level: Level, suffix: string): Fighter {
  const up = UP[level];
  const abilities = Object.fromEntries(Object.entries(a.abilities).map(([k, v]) => [k, Math.min(5, v + up)]));
  const sheet: Sheet = {
    kind: "vampire",
    attributes: {
      strength: Math.min(5, a.attrs.strength + (up > 1 ? 1 : 0)),
      dexterity: Math.min(5, a.attrs.dexterity + (up > 0 ? 1 : 0)),
      stamina: Math.min(5, a.attrs.stamina + (up > 1 ? 1 : 0)),
      charisma: 2,
      manipulation: 2,
      appearance: 2,
      perception: 2,
      intelligence: 2,
      wits: a.attrs.wits,
    },
    abilities,
    disciplines: a.disc[level],
    willpowerPerm: 5,
    willpowerCur: 5,
    bloodCur: BLOOD[level],
    humanity: 7,
    generation: GEN[level],
  };
  return {
    name: `${a.clan} ${level}${suffix}`,
    sheet,
    weapon: WEAPONS[a.weapon[level]]!,
    tactic: a.tactic,
    useBlood: true,
  };
}

const N = 1000;
function series(x: () => Fighter, y: () => Fighter) {
  let wx = 0;
  let wy = 0;
  let turns = 0;
  for (let i = 0; i < N; i++) {
    const r = fight(x(), y(), seeded(i * 7919 + 1));
    if (r.winner === x().name) wx += 1;
    else if (r.winner === y().name) wy += 1;
    turns += r.turns;
  }
  return { wx, wy, draw: N - wx - wy, turns: turns / N };
}
const pct = (n: number) => `${Math.round((n / N) * 100)} %`;

const out: string[] = [];
out.push("# Teststrider", "");
out.push(
  `Fyra klaner i tre styrkor, ${N} strider per möte, till utslagen eller högst 30 turer. ` +
    "Siffran är andelen segrar för raden mot kolumnen. Resten är förluster och oavgjorda.",
  "",
);
out.push(
  "| Klan | Vem | Vapen (Ny/Erfaren/Äldre) | Taktik | Discipliner (Ny → Äldre) |",
  "|---|---|---|---|---|",
);
for (const a of ARCHETYPES)
  out.push(
    `| ${a.clan} | ${a.who} | ${LEVELS.map((l) => WEAPONS[a.weapon[l]]!.name).join(" / ")} | ${a.tactic} | ${Object.entries(
      a.disc.Ny,
    )
      .map(([k, v]) => `${k} ${v}`)
      .join(", ")} → ${Object.entries(a.disc.Äldre)
      .map(([k, v]) => `${k} ${v}`)
      .join(", ")} |`,
  );
out.push("");

for (const level of LEVELS) {
  out.push(`## ${level} mot ${level.toLowerCase()} (generation ${GEN[level]})`, "");
  out.push(
    `| | ${ARCHETYPES.map((a) => a.clan).join(" | ")} |`,
    `|---|${ARCHETYPES.map(() => "---").join("|")}|`,
  );
  for (const a of ARCHETYPES) {
    const cells = ARCHETYPES.map((b) => {
      if (a === b) return "–";
      const r = series(
        () => fighter(a, level, ""),
        () => fighter(b, level, " (2)"),
      );
      return `${pct(r.wx)} (${r.turns.toFixed(1)} t)`;
    });
    out.push(`| **${a.clan}** | ${cells.join(" | ")} |`);
  }
  out.push("");
}

out.push("## Styrka mot styrka, samma klan", "");
out.push("| Klan | Erfaren mot ny | Äldre mot erfaren | Äldre mot ny |", "|---|---|---|---|");
for (const a of ARCHETYPES) {
  const m = (x: Level, y: Level) => {
    const r = series(
      () => fighter(a, x, ""),
      () => fighter(a, y, " (2)"),
    );
    return `${pct(r.wx)} (oavgjort ${pct(r.draw)})`;
  };
  out.push(`| ${a.clan} | ${m("Erfaren", "Ny")} | ${m("Äldre", "Erfaren")} | ${m("Äldre", "Ny")} |`);
}
out.push("");
console.log(out.join("\n"));
