/**
 * Vägen in i hovet i tre steg (fjärde omtestet): namnet i Toves bok, Alva Hed som presenterar rollen, och den
 * formella presentationen som hovet avgör. Bara det sista ger erkännandet. Nattsidan och hovets sida läser samma
 * rad, så att de aldrig säger olika saker.
 */
export type Standing = "newcomer" | "guest" | "recognized" | "denied";

export interface CourtPath {
  /** Tove Svarte har skrivit rollens namn i boken. */
  book: boolean;
  /** Alva Hed har lovat att säga rollens namn i trapphallen. */
  herald: boolean;
}

export interface CourtStep {
  label: string;
  done: boolean;
  /** Vem som avgör, vad spelaren gör härnäst och vad steget öppnar (genomspelningen 12 dec). */
  help: string;
}

export function courtSteps(standing: Standing | undefined, path: CourtPath | null | undefined): CourtStep[] {
  const s = standing ?? "newcomer";
  const steps: CourtStep[] = [
    {
      label: "Inskriven hos Tove",
      done: !!path?.book,
      help: path?.book
        ? "Tove vet vem du är. Det är inget erkännande, men hovet har hört ditt namn."
        : "Tala med Tove Svarte vid dörren till trapphallen på Stadsmuseet. Det kostar ingen tid.",
    },
    {
      label: "Alva presenterar dig",
      done: !!path?.herald,
      help: "Alva Hed säger ditt namn i trapphallen. Det väger när hovet avgör.",
    },
  ];
  if (s === "recognized")
    steps.push({
      label: "Erkänd av hovet",
      done: true,
      help: "Du får jaga där fursten tillåter, söka erkännande för ett område och ställa upp i ämbetsval.",
    });
  else if (s === "guest")
    steps.push(
      {
        label: "Presentation begärd",
        done: true,
        help: "Din presentation ligger hos hovet. Till dess är du gäst och får jaga på allmänningarna.",
      },
      {
        label: "Beslut väntar",
        done: false,
        help: "Fursten avgör när hovet sammanträder i slutet av kapitlet.",
      },
    );
  else if (s === "denied")
    steps.push({
      label: "Avvisad, du kan begära igen",
      done: false,
      help: "Tala med Tove och Alva först, och begär sedan presentationen igen på hovets sida.",
    });
  else
    steps.push({
      label: "Presentation inte begärd",
      done: false,
      help: "Skriv vem du är på hovets sida. Gästfriheten kräver att det sker inom tre nätter, och hovet avgör när det sammanträder.",
    });
  // Alvas steg är frivilligt: det visas bara när det har hänt.
  return steps.filter((x) => x.label !== "Alva presenterar dig" || x.done);
}

/** Raden som visas: det som är gjort, och sist det som återstår. "Inskriven hos Tove · Presentation begärd · Beslut väntar". */
export function courtLine(standing: Standing | undefined, path: CourtPath | null | undefined): string {
  const steps = courtSteps(standing, path);
  const last = steps[steps.length - 1]!;
  return [...steps.filter((x) => x.done && x !== last), last].map((x) => x.label).join(" · ");
}
