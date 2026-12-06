/**
 * Sinnesbeskrivningar, enligt regelmotorspecifikationen avsnittet Sinnesbeskrivningar.
 * Lager som observatören uppfattar av en annan persona. Kort = de två första, utfällt = resten.
 * Generationsjämförelsen visar bara tre lägen och avslöjar aldrig ett exakt värde.
 */
import type { Sheet } from "./sheet.ts";

export interface SenseTarget {
  shortDesc: string;
  appearance: string;
  sheet: Sheet;
  /** Merit: Blush of Health. */
  blush: boolean;
  /** Obfuscate i scenen: null = syns inte alls för observatören. */
  obfuscated: "no" | "unseen" | "detected";
  presenceActive: boolean;
}

export interface SenseLayer {
  sense: "syn" | "ljud" | "närvaro" | "blod" | "aning";
  text: string;
}

const humanityFeel = (h: number) =>
  h >= 7
    ? "Det finns en värme i hur hen rör sig, nästan som hos en levande."
    : h >= 5
      ? "Hen är stilla på ett sätt som levande sällan är."
      : h >= 3
        ? "Något kallt vilar över hen. Människor i närheten drar sig undan utan att veta varför."
        : "Det är som att stå bredvid ett rovdjur som ännu inte bestämt sig.";

export function describe(
  observer: Sheet,
  t: SenseTarget,
): { short: SenseLayer[]; more: SenseLayer[] } | null {
  if (t.obfuscated === "unseen") return null;
  const auspex = observer.disciplines.auspex ?? 0;
  const layers: SenseLayer[] = [
    { sense: "syn", text: [t.shortDesc, t.appearance].filter(Boolean).join(". ") || t.shortDesc },
    {
      sense: "ljud",
      text:
        t.sheet.kind === "vampire" && !t.blush
          ? auspex >= 1
            ? "Inga andetag, och inget hjärta som slår."
            : "Rösten är låg. Hen andas när hen talar, men sällan annars."
          : "Andetag, ett hjärta som slår.",
    },
  ];
  if (t.sheet.kind === "vampire")
    layers.push({
      sense: "närvaro",
      text: t.blush ? "Kinderna har färg. Hen ser levande ut." : humanityFeel(t.sheet.humanity),
    });
  if (auspex >= 1 && t.sheet.kind === "vampire" && observer.kind === "vampire") {
    const mine = observer.tempGeneration ?? observer.generation ?? 13;
    const theirs = t.sheet.tempGeneration ?? t.sheet.generation ?? 13;
    layers.push({
      sense: "blod",
      text:
        theirs < mine
          ? "Blodet i hen känns äldre och tyngre än ditt."
          : theirs > mine
            ? "Blodet i hen känns tunnare än ditt."
            : "Blodet i hen känns som ditt eget.",
    });
  }
  if (t.presenceActive) layers.push({ sense: "aning", text: "Blicken söker sig till hen, om och om igen." });
  if (t.obfuscated === "detected")
    layers.push({ sense: "aning", text: "Något i rummet saknas när du inte ser efter. Det är hen." });
  return { short: layers.slice(0, 2), more: layers.slice(2) };
}
