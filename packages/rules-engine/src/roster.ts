/**
 * De inre rösterna: sju perspektiv som tävlar om ordet i en scen, vägda efter rollens läge. Greppet kommer från
 * Förvaltningen. Rösterna säger aldrig något rollen inte vet, och de avgör ingenting. De visar vad som drar.

 */
import { AMBITIONS } from "./manniskan.ts";
import type { StoryContext } from "./story.ts";
import { isHungry } from "./story.ts";

export interface Voice {
  id: string;
  name: string;
  line: string;
}

interface VoiceDef {
  name: string;
  weight: (ctx: StoryContext) => number;
  lines: (ctx: StoryContext) => readonly string[];
}

const tieName = (ctx: StoryContext) => ctx.tie?.name ?? null;

const VOICES: Readonly<Record<string, VoiceDef>> = {
  odjuret: {
    name: "Odjuret",
    weight: (c) => Math.max(0, 8 - c.sheet.humanity) + (isHungry(c) ? 2 : 0),
    lines: () => [
      "De är så varma. De vet inte ens om det.",
      "Varför be om lov? Du är det som väntar i mörkret.",
      "Ta det du behöver. Imorgon minns ingen.",
      "De är rädda för dig. Det är det enda ärliga med dem.",
    ],
  },
  samvetet: {
    name: "Samvetet",
    weight: (c) => (c.virtues?.conscience ?? 1) + (c.sheet.humanity >= 7 ? 2 : 0),
    lines: (c) => [
      "Någon kommer att få betala för det här. Det blir inte du.",
      "Du vet vad som är rätt. Du vet bara inte vad det kostar.",
      tieName(c) ? `Vad skulle ${tieName(c)} säga om hen såg dig nu?` : "Vem var du innan det här?",
      "Det finns alltid ett val till. Det är bara dyrare.",
    ],
  },
  hungern: {
    name: "Hungern",
    weight: (c) => (isHungry(c) ? 6 : 0) + Math.max(0, 4 - c.sheet.bloodCur),
    lines: (c) => [
      `${c.sheet.bloodCur} blod kvar. Det räcker inte till gryningen om något går fel.`,
      "Du hör pulsen innan du hör orden.",
      "Allt luktar järn i kväll.",
    ],
  },
  strategen: {
    name: "Strategen",
    weight: (c) => (c.ambition ? 3 : 1) + (c.ambition === "hovet" || c.ambition === "doman" ? 2 : 0),
    lines: (c) => [
      c.ambition
        ? `${AMBITIONS[c.ambition]?.label ?? "Det du vill"}. Kom ihåg varför du är här.`
        : "Vem vinner på det här? Ta reda på det först.",
      "Den som vet något har något att byta.",
      "Ett löfte är en valuta. Spendera det inte i onödan.",
      "Fursten minns vem som stod var.",
    ],
  },
  minnet: {
    name: "Minnet",
    weight: (c) =>
      (c.tie && c.tie.state !== "forlorat" ? 4 : 0) +
      (c.sheet.humanity >= 6 ? 1 : 0) +
      Math.min(2, (c.insights ?? []).length),
    lines: (c) => [
      tieName(c)
        ? `${tieName(c)} brukade ringa på söndagar. Du svarade alltid förut.`
        : "Du minns doften av kaffe på morgonen. Inte smaken.",
      "Det fanns en tid när solen inte var en fiende.",
      "Du hade ett jobb. Kollegor. En säng du sov i på natten.",
      (c.insights ?? []).length > 0
        ? "Du har valt det mänskliga förut, när det kostade. Du minns hur det kändes."
        : "Det du gör i natt är det enda som blir kvar av dig.",
    ],
  },
  klanen: {
    name: "Klanen",
    weight: (c) => (c.clan ? 2 : 0),
    lines: (c) => CLAN_LINES[c.clan] ?? ["Blodet minns det du har glömt."],
  },
  oron: {
    name: "Oron",
    weight: (c) =>
      (c.tie?.state === "hotat" ? 5 : c.tie?.state === "oroligt" ? 2 : 0) +
      (c.sheet.willpowerCur <= 1 ? 3 : 0),
    lines: (c) => [
      "Någon har sett dig. Du vet bara inte vem än.",
      tieName(c) ? `Vet de var ${tieName(c)} bor?` : "Vem skulle sakna dig om du inte kom hem?",
      "Det här kommer att komma tillbaka. Det gör det alltid.",
    ],
  },
};

const CLAN_LINES: Readonly<Record<string, readonly string[]>> = {
  brujah: ["Varför ska du lyda dem? De har aldrig frågat dig.", "Vreden är ärlig. Använd den."],
  nosferatu: ["Ingen ser dig. Det är din styrka.", "Den som vet mest behöver aldrig synas."],
  toreador: ["Det finns något vackert här, om du ser efter.", "Hur ser det ut för de andra?"],
  ventrue: ["Någon måste bestämma. Varför inte du?", "Ordning är en form av omsorg."],
  malkavian: [
    "Det finns ett mönster här. Du ser det, ingen annan.",
    "Någon har redan sagt det du tänker säga.",
  ],
  tremere: ["Regenten vill veta.", "Varje tjänst är ett band. Räkna dem."],
  gangrel: ["Staden är en bur. Kom ihåg vägen ut.", "Djuret i dig vet vad det vill."],
};

/** En liten, stabil hash, så att samma scen ger samma röst. */
function hash(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Den röst som tar ordet i den här scenen. Samma frö ger samma röst. */
export function innerVoice(ctx: StoryContext, seed: string): Voice | null {
  const entries = Object.entries(VOICES)
    .map(([id, v]) => ({ id, v, w: Math.max(0, v.weight(ctx)) }))
    .filter((e) => e.w > 0);
  const total = entries.reduce((s, e) => s + e.w, 0);
  if (total <= 0) return null;
  let pick = ((hash(seed) % 1000) / 1000) * total;
  for (const e of entries) {
    pick -= e.w;
    if (pick < 0) {
      const lines = e.v.lines(ctx).filter(Boolean);
      const line = lines[hash(seed + e.id) % lines.length]!;
      return { id: e.id, name: e.v.name, line };
    }
  }
  return null;
}
